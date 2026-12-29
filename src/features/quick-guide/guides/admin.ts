import type { Guide } from '../types.ts'

export const adminGuides: Guide[] = [
  {
    key: 'consultations',
    path: /^\/consultations$/,
    steps: [
      {
        target: 'consultations-filters',
        title: 'Tìm yêu cầu',
        text: 'Tìm theo tên, số điện thoại, email hoặc mã yêu cầu. Lọc trạng thái "Mới" để thấy các yêu cầu chưa ai liên hệ.',
      },
      {
        target: 'consultations-table',
        title: 'Xử lý từng yêu cầu',
        text: '1. Bấm "Nhận xử lý" để mọi người biết bạn phụ trách. 2. Liên hệ rồi đổi trạng thái. 3. Bấm "Ghi chú" để lưu nội dung đã trao đổi.',
      },
      {
        target: 'consultations-export',
        title: 'Xuất Excel',
        text: 'Tải danh sách về máy. Tệp có thông tin cá nhân của thí sinh, hãy giữ cẩn thận.',
      },
    ],
  },
  {
    key: 'menus',
    path: /^\/menus$/,
    steps: [
      {
        target: 'menus-create',
        title: 'Thêm mục menu',
        text: 'Tạo một mục mới. Phần nhập thông tin sẽ mở ở khung bên cạnh.',
      },
      {
        target: 'menus-tree',
        title: 'Sắp xếp bằng kéo thả',
        text: 'Kéo lên xuống để đổi thứ tự, kéo sang ngang để đổi cấp cha con. Thứ tự được lưu ngay khi thả chuột và áp dụng cho website.',
      },
      {
        target: 'menus-config',
        title: 'Sửa một mục',
        text: 'Bấm biểu tượng bánh răng ở mục cần sửa. Tên, biểu tượng và liên kết của mục sẽ hiện ở khung này.',
      },
    ],
  },
  {
    key: 'users',
    path: /^\/users$/,
    steps: [
      {
        target: 'users-create',
        title: 'Thêm thành viên',
        text: 'Tạo tài khoản mới và chọn vai trò phù hợp.',
      },
      {
        target: 'users-filters',
        title: 'Tìm và lọc',
        text: 'Lọc theo vai trò hoặc trạng thái. Chọn "Đã xóa" để tìm tài khoản cần khôi phục.',
      },
      {
        target: 'users-table',
        title: 'Quản lý tài khoản',
        text: 'Bấm nút ba chấm cuối dòng để chỉnh sửa, xem hoạt động hoặc xóa.',
      },
    ],
  },
  {
    key: 'user-form',
    path: /^\/users\/(create|[^/]+\/edit)$/,
    steps: [
      {
        target: 'user-account',
        title: 'Tài khoản và vai trò',
        text: 'Quản trị viên quản lý toàn trường. Tài khoản Khoa chỉ quản lý trong Khoa được chọn. Cộng tác viên chỉ viết bài.',
      },
      {
        target: 'user-permissions',
        optional: true,
        title: 'Quyền của tài khoản Khoa',
        text: 'Đánh dấu các chức năng tài khoản này được dùng, và giới hạn danh mục được viết bài nếu cần.',
      },
      {
        target: 'user-status',
        title: 'Trạng thái',
        text: 'Tắt để tạm khóa tài khoản mà không cần xóa.',
      },
      {
        target: 'user-save',
        title: 'Lưu',
        text: 'Bấm "Xác nhận lưu". Nếu chọn vai trò Tài khoản Khoa, phần phân quyền theo chức năng sẽ hiện thêm trước khi bạn lưu.',
      },
    ],
  },
]
