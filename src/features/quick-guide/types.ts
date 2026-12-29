import type { UserRole } from '@/stores/authStore'

export interface GuideStep {
  /** Giá trị `data-guide` của phần tử được làm sáng. Bỏ trống thì hiện ở giữa màn hình. */
  target?: string
  /** Vắng mặt là chuyện bình thường (tùy quyền hoặc trang đang tạo/sửa), nên không chờ phần tử này tải. */
  optional?: boolean
  /** Chỉ hiện với các loại tài khoản này. Bỏ trống là mọi loại. */
  roles?: UserRole[]
  title: string
  text: string
}

export interface Guide {
  key: string
  path?: RegExp
  steps: GuideStep[]
}
