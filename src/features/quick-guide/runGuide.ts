import { driver } from 'driver.js'
import 'driver.js/dist/driver.css'
import './quick-guide.css'
import type { GuideStep } from './types.ts'

const POLL_MS = 80
/** Khi đã có phần đầu tiên, chờ thêm chừng này cho các phần còn lại tải xong rồi mới bỏ qua. */
const GRACE_MS = 2500
const GIVE_UP_MS = 15000
/** Menu điện thoại trượt ra trong khoảng nửa giây. */
const SETTLE_MS = 1500

const OPEN_LAYERS = '[role="dialog"]:not(.driver-popover), [role="alertdialog"], [role="menu"]'

const findAll = (target: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-guide="${CSS.escape(target)}"]`))
const findVisible = (target: string) =>
  findAll(target).find((element) => element.getClientRects().length > 0)

const isMenuStep = (step: GuideStep) => !!step.target?.startsWith('nav:')

/** Mục menu tính cả khi đang ẩn, vì trên điện thoại menu chỉ mở ra khi tới bước đó. */
const isAvailable = (step: GuideStep) =>
  !step.target || (isMenuStep(step) ? findAll(step.target).length > 0 : !!findVisible(step.target))

/** driver.js tạm đặt `overflow: hidden` lên khung chứa của bước trước, nên nhận cả lớp đó. */
const isScrollable = (element: HTMLElement) =>
  element.classList.contains('driver-active-element-parent-no-scroll') ||
  /auto|scroll/.test(getComputedStyle(element).overflowY)

/**
 * Chỉ cuộn vùng cuộn được gần nhất. `scrollIntoView` cuộn cả các khung `overflow-hidden` của
 * trang quản trị, đẩy thanh đầu trang ra ngoài mà người dùng không kéo về được.
 */
function scrollToTarget(element: HTMLElement) {
  let scroller = element.parentElement
  while (scroller && !isScrollable(scroller)) scroller = scroller.parentElement
  if (!scroller) return
  const box = scroller.getBoundingClientRect()
  const rect = element.getBoundingClientRect()
  if (rect.top >= box.top && rect.bottom <= box.bottom) return
  const space = Math.max(16, (box.height - rect.height) / 2)
  scroller.scrollTop += rect.top - box.top - space
}

interface RunOptions {
  steps: GuideStep[]
  setMenuOpen: (open: boolean) => void
  onStart: () => void
  onEnd: () => void
}

/** Chờ trang sẵn sàng rồi chạy hướng dẫn. Trả về hàm dừng, gọi được ở mọi thời điểm. */
export function runGuide({ steps: allSteps, setMenuOpen, onStart, onEnd }: RunOptions): () => void {
  let stopped = false
  let moving = false
  let timer = 0
  let tour: ReturnType<typeof driver> | undefined
  let layoutObserver: ResizeObserver | undefined

  const wait = () => new Promise<void>((resolve) => (timer = window.setTimeout(resolve, POLL_MS)))

  const pageReady = async () => {
    const startedAt = Date.now()
    let firstSeenAt = 0
    const targeted = allSteps.filter((step) => step.target)
    const required = targeted.filter((step) => !step.optional)
    while (!stopped && Date.now() - startedAt < GIVE_UP_MS) {
      await wait()
      if (stopped || document.querySelector(OPEN_LAYERS)) continue
      if (!targeted.some(isAvailable)) continue
      if (required.every(isAvailable)) return true
      firstSeenAt ||= Date.now()
      if (Date.now() - firstSeenAt > GRACE_MS) return true
    }
    return false
  }

  /** Mở hoặc đóng menu điện thoại nếu cần, rồi chờ phần tử hiện ra và đứng yên. */
  const prepare = async (step: GuideStep) => {
    const { target } = step
    if (!target) return setMenuOpen(false)
    if (!isMenuStep(step)) setMenuOpen(false)
    else if (!findVisible(target)) setMenuOpen(true)

    let last = ''
    const startedAt = Date.now()
    while (!stopped && Date.now() - startedAt < SETTLE_MS) {
      const rect = findVisible(target)?.getBoundingClientRect()
      const current = rect ? `${rect.x},${rect.y},${rect.width}` : ''
      if (current && current === last) break
      last = current
      await wait()
    }
    const element = findVisible(target)
    if (element && !stopped) scrollToTarget(element)
  }

  const start = async () => {
    if (!(await pageReady()) || stopped) return
    const steps = allSteps.filter(isAvailable)
    if (!steps.length) return

    // Dữ liệu hoặc khung soạn thảo tải xong muộn có thể đẩy phần đang chỉ đi chỗ khác.
    const keepInView = () => {
      if (moving || !tour?.isActive()) return
      const element = tour.getActiveElement()
      if (element instanceof HTMLElement && document.querySelector('main')?.contains(element)) {
        scrollToTarget(element)
      }
      tour.refresh()
    }

    const goTo = async (index: number) => {
      if (moving) return
      if (index >= steps.length) {
        tour?.destroy()
        return
      }
      if (index < 0) return
      moving = true
      await prepare(steps[index])
      moving = false
      if (stopped) return
      tour?.drive(index)
      keepInView()
    }

    tour = driver({
      animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      disableActiveInteraction: true,
      scrollIntoView: false,
      stagePadding: 6,
      stageRadius: 8,
      overlayOpacity: 0.6,
      showProgress: true,
      progressText: '{{current}}/{{total}}',
      nextBtnText: 'Tiếp',
      prevBtnText: 'Quay lại',
      doneBtnText: 'Xong',
      closeBtnLabel: 'Đóng hướng dẫn',
      popoverClass: 'quick-guide',
      steps: steps.map((step) => ({
        element: step.target ? () => findVisible(step.target!) as Element : undefined,
        popover: { title: step.title, description: step.text },
      })),
      onNextClick: () => void goTo((tour?.getActiveIndex() ?? 0) + 1),
      onPrevClick: () => void goTo((tour?.getActiveIndex() ?? 0) - 1),
      onDestroyed: finish,
    })

    onStart()
    const page = document.querySelector('main')?.firstElementChild
    if (page) {
      layoutObserver = new ResizeObserver(keepInView)
      layoutObserver.observe(page)
    }
    await goTo(0)
  }

  function finish() {
    if (stopped) return
    stopped = true
    window.clearTimeout(timer)
    layoutObserver?.disconnect()
    if (tour) {
      if (tour.isActive()) tour.destroy()
      onEnd()
    }
  }

  void start()
  return finish
}
