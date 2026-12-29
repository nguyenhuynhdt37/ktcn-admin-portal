import type { UserRole } from '@/stores/authStore'
import type { Guide } from '../types.ts'

const ADMINS: UserRole[] = ['super_admin', 'admin']
const FACULTY: UserRole[] = ['faculty_admin']
const COLLABORATOR: UserRole[] = ['collaborator']

export const introGuide: Guide = {
  key: 'intro',
  steps: [
    {
      roles: ['super_admin'],
      title: 'Chào mừng Super Admin',
      text: 'Bạn có toàn quyền: quản lý nội dung, đào tạo, giao diện, AI và mọi tài khoản. Xem nhanh các mục chính trong khoảng một phút nhé.',
    },
    {
      roles: ['admin'],
      title: 'Chào mừng Quản trị viên',
      text: 'Bạn quản lý nội dung, đào tạo, giao diện và thành viên của toàn trường. Xem nhanh các mục chính trong khoảng một phút nhé.',
    },
    {
      roles: FACULTY,
      title: 'Chào mừng tài khoản Khoa',
      text: 'Bạn quản lý nội dung trong phạm vi Khoa của mình và các đơn vị trực thuộc. Menu chỉ hiện những phần bạn được cấp quyền.',
    },
    {
      roles: COLLABORATOR,
      title: 'Chào mừng Cộng tác viên',
      text: 'Bạn viết và quản lý bài viết của mình trên website của trường. Xem nhanh các phần cần dùng nhé.',
    },

    {
      target: 'nav:/dashboard',
      optional: true,
      roles: ADMINS,
      title: 'Dashboard',
      text: 'Số liệu tổng quan của website, nơi bạn thấy đầu tiên sau khi đăng nhập.',
    },
    {
      target: 'nav:/articles',
      optional: true,
      title: 'Bài viết',
      text: 'Viết bài mới, sửa bài cũ, xem bản nháp và khôi phục bài đã xóa.',
    },
    {
      target: 'nav:/consultations',
      optional: true,
      roles: ADMINS,
      title: 'Tư vấn tuyển sinh',
      text: 'Yêu cầu tư vấn mà thí sinh và phụ huynh gửi từ website. Nhận xử lý và ghi chú tại đây.',
    },
    {
      target: 'nav:/galleries',
      optional: true,
      roles: FACULTY,
      title: 'Album ảnh',
      text: 'Đăng ảnh hoạt động của Khoa theo từng album.',
    },
    {
      target: 'nav:/menus',
      optional: true,
      roles: ADMINS,
      title: 'Menu điều hướng',
      text: 'Sắp xếp các mục trên thanh menu của website bằng cách kéo thả.',
    },
    {
      target: 'nav:/departments',
      optional: true,
      roles: FACULTY,
      title: 'Thông tin Khoa / Bộ môn',
      text: 'Cập nhật giới thiệu, liên hệ và nội dung trang của Khoa.',
    },
    {
      target: 'nav:/programs',
      optional: true,
      roles: FACULTY,
      title: 'Chương trình đào tạo',
      text: 'Quản lý phiên bản, tài liệu, chuẩn đầu ra và khung học phần.',
    },
    {
      target: 'nav:/teachers',
      optional: true,
      roles: FACULTY,
      title: 'Giảng viên',
      text: 'Thêm và cập nhật hồ sơ giảng viên của Khoa.',
    },
    {
      target: 'nav:/appearance',
      optional: true,
      roles: ADMINS,
      title: 'Giao diện & Bố cục',
      text: 'Đổi logo, màu sắc, đầu trang và chân trang của website. Trang này có hướng dẫn riêng ở nút dấu hỏi trong trang.',
    },
    {
      target: 'nav:/users',
      optional: true,
      roles: ['admin'],
      title: 'Thành viên',
      text: 'Tạo tài khoản và chọn vai trò: Quản trị viên, Tài khoản Khoa hoặc Cộng tác viên.',
    },
    {
      target: 'nav:/users',
      optional: true,
      roles: ['super_admin'],
      title: 'Thành viên và phân quyền',
      text: 'Tạo tài khoản, chọn vai trò và quyết định mỗi tài khoản Khoa được dùng chức năng nào. Bạn cũng xem được tổng quan truy cập của từng thành viên.',
    },
    {
      target: 'nav:/profile',
      optional: true,
      roles: ['faculty_admin', 'collaborator'],
      title: 'Hồ sơ cá nhân',
      text: 'Xem và cập nhật thông tin tài khoản của bạn.',
    },
    {
      target: 'notifications',
      title: 'Thông báo',
      text: 'Bấm chuông để xem các thông báo gửi đến bạn.',
    },
    {
      target: 'account-menu',
      title: 'Xem lại hướng dẫn',
      text: 'Bấm vào đây rồi chọn "Hướng dẫn trang này" hoặc "Giới thiệu chung" để xem lại bất cứ lúc nào. Lần đầu mở một trang chính, hướng dẫn của trang đó cũng tự hiện.',
    },
  ],
}
