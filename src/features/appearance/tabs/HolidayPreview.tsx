import { useState } from 'react'
import logoKtcn from '@/assets/logo-ktcn.png'
import { Monitor, Pause, Play, RotateCcw, Smartphone } from 'lucide-react'
import { Button } from '@/shared/components/ui/button'
import { getMediaUrl } from '@/features/articles/utils/media'
import { SPECIAL_EFFECT_PRESETS, type SettingsFormValues } from './settingsFormSchema'

export function HolidayPreview({
  effect,
  color,
}: {
  effect: SettingsFormValues['special_effect']
  color: string
}) {
  const [locale, setLocale] = useState<'vi' | 'en'>('vi')
  const [mobile, setMobile] = useState(false)
  const [paused, setPaused] = useState(false)
  const [replay, setReplay] = useState(0)
  const [failedDecorationUrl, setFailedDecorationUrl] = useState<string | null>(null)
  const decorationKey = effect.logo_decorations?.[effect.effect_type]
  const decorationUrl = decorationKey ? getMediaUrl(decorationKey) : null
  const showCustomDecoration = Boolean(decorationUrl && failedDecorationUrl !== decorationUrl)
  const meta = SPECIAL_EFFECT_PRESETS[effect.effect_type]
  const title =
    (locale === 'vi' ? effect.greeting_title_vi : effect.greeting_title_en).trim() ||
    (locale === 'vi' ? meta.defaultTitleVi : meta.defaultTitleEn)
  const message =
    (locale === 'vi' ? effect.greeting_message_vi : effect.greeting_message_en).trim() ||
    (locale === 'vi' ? meta.defaultMessageVi : meta.defaultMessageEn)
  return (
    <section className="holiday-preview" aria-label="Xem thử chủ đề ngày lễ">
      <div className="holiday-preview-toolbar">
        <div>
          <span className="holiday-eyebrow">KHÔNG GIAN XEM THỬ</span>
          <h3>{meta.label}</h3>
        </div>
        <div className="flex flex-wrap gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={!mobile}
            aria-label="Xem thử máy tính"
            onClick={() => setMobile(false)}
          >
            <Monitor size={16} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={mobile}
            aria-label="Xem thử điện thoại"
            onClick={() => setMobile(true)}
          >
            <Smartphone size={16} />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Đổi ngôn ngữ xem thử"
            onClick={() => setLocale(locale === 'vi' ? 'en' : 'vi')}
          >
            {locale.toUpperCase()}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={paused ? 'Phát hiệu ứng' : 'Tạm dừng hiệu ứng'}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Phát lại hiệu ứng"
            onClick={() => {
              setReplay(replay + 1)
              setPaused(false)
            }}
          >
            <RotateCcw size={16} />
          </Button>
        </div>
      </div>
      <div className="holiday-preview-stage">
        <div
          className={`holiday-site-sample ${mobile ? 'holiday-site-mobile' : ''}`}
          data-holiday-preview={effect.effect_type}
          data-paused={paused}
          data-custom-decoration={showCustomDecoration}
        >
          {effect.show_greeting_banner && (
            <div
              className={`holiday-scene holiday-scene-${effect.effect_type}`}
              key={`greeting-${effect.effect_type}-${replay}`}
            >
              <div className="holiday-scene-copy" lang={locale}>
                <div
                  className="holiday-greeting-marquee"
                  tabIndex={0}
                  role="group"
                  aria-label={
                    locale === 'vi'
                      ? 'Lời chúc chạy. Di chuột hoặc chọn để dừng.'
                      : 'Scrolling greeting. Hover or focus to pause.'
                  }
                >
                  <div
                    className="holiday-greeting-track"
                    style={{
                      animationDuration: `${Math.max(24, (title.length + message.length) * 0.3)}s`,
                    }}
                  >
                    {[false, true].map((duplicate) => (
                      <span
                        key={String(duplicate)}
                        className="holiday-greeting-item"
                        aria-hidden={duplicate || undefined}
                      >
                        <strong>{title}</strong>
                        <span aria-hidden="true"> · </span>
                        <span>{message}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
          <div
            className="holiday-scene-sparks"
            aria-hidden="true"
            key={`particles-${effect.effect_type}-${replay}`}
          >
            {Array.from(
              {
                length:
                  effect.effect_type === 'noel'
                    ? effect.intensity === 'normal'
                      ? 26
                      : 16
                    : effect.intensity === 'normal'
                      ? 12
                      : 6,
              },
              (_, i) => (
                <i
                  key={i}
                  style={{
                    left: `${4 + ((i * 37) % 92)}%`,
                    animationDelay: `${-i * 0.7}s`,
                    animationDuration: `${6 + (i % 5)}s`,
                    fontSize: `${11 + (i % 4) * 2}px`,
                  }}
                >
                  {effect.effect_type === 'noel'
                    ? '❄'
                    : effect.effect_type === 'celebration'
                      ? '✦'
                      : '✿'}
                </i>
              )
            )}
          </div>
          <div className="holiday-sample-header">
            <span className="holiday-sample-brandmark">
              <span className="holiday-sample-seal" style={{ borderColor: color, color }}>
                <img src={logoKtcn} alt="Biểu trưng Trường Kỹ thuật và Công nghệ" />
              </span>
              {showCustomDecoration && decorationUrl ? (
                <img
                  key={decorationUrl}
                  className="holiday-sample-decoration"
                  src={decorationUrl}
                  alt=""
                  aria-hidden="true"
                  width="16"
                  height="22"
                  onError={() => setFailedDecorationUrl(decorationUrl)}
                />
              ) : (
                effect.effect_type === 'noel' && (
                  <img
                    className="holiday-sample-tree"
                    src="/holiday-art/noel-tree.svg"
                    alt=""
                    aria-hidden="true"
                    width="40"
                    height="56"
                  />
                )
              )}
            </span>
            <div>
              <small>TRƯỜNG ĐẠI HỌC VINH</small>
              <b>TRƯỜNG KỸ THUẬT VÀ CÔNG NGHỆ</b>
            </div>
          </div>
          <div className="holiday-sample-nav" style={{ background: color }}>
            <span>Trang chủ</span>
            <span>Giới thiệu</span>
            <span>Đào tạo</span>
            <span>Tin tức</span>
          </div>
          <div className="holiday-sample-content">
            <span className="holiday-eyebrow">TRI THỨC · SÁNG TẠO · KẾT NỐI</span>
            <h4>Không gian cho những khởi đầu mới.</h4>
            <p>Hiệu ứng đồng hành cùng nội dung, giữ trọn trải nghiệm đọc.</p>
            <div>
              <i />
              <i />
              <i />
            </div>
          </div>
          <div className="holiday-sample-footer" style={{ borderColor: color }}>
            Trường Kỹ thuật và Công nghệ · Đại học Vinh
          </div>
        </div>
      </div>
      <p className="holiday-preview-note">
        Bản minh họa chưa lưu. Website chỉ thay đổi sau khi bạn bấm “Lưu cấu hình”. Chuyển động tự
        giảm theo thiết lập của thiết bị.
      </p>
    </section>
  )
}
