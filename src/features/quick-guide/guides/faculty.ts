import type { Guide } from '../types.ts'

export const facultyGuides: Guide[] = [
  {
    key: 'galleries',
    path: /^\/galleries$/,
    steps: [
      {
        target: 'galleries-create',
        title: 'Tạo album mới',
        text: 'Mỗi album là một bộ ảnh của một hoạt động hoặc sự kiện.',
      },
      {
        target: 'galleries-filters',
        title: 'Tìm và lọc',
        text: 'Tìm theo tiêu đề album hoặc lọc theo đơn vị.',
      },
      {
        target: 'galleries-table',
        title: 'Quản lý album',
        text: 'Gạt công tắc để ẩn hoặc hiện album trên website. Bấm nút ba chấm cuối dòng để chỉnh sửa hoặc xóa.',
      },
    ],
  },
  {
    key: 'gallery-form',
    path: /^\/galleries\/(create|[^/]+\/edit)$/,
    steps: [
      {
        target: 'gallery-info',
        title: 'Tiêu đề và mô tả',
        text: 'Tiêu đề Tiếng Việt là bắt buộc. Bản Tiếng Anh có thể để trống, nhưng nếu đã nhập mô tả thì cần cả tiêu đề.',
      },
      {
        target: 'gallery-images',
        title: 'Thêm ảnh',
        text: 'Album cần ít nhất một ảnh. Kéo thả để đổi thứ tự và ghi chú thích cho từng ảnh.',
      },
      {
        target: 'gallery-settings',
        title: 'Đơn vị và hiển thị',
        text: 'Chọn đơn vị sở hữu album và đặt cách hiển thị trên website.',
      },
      {
        target: 'gallery-cover',
        title: 'Ảnh bìa',
        text: 'Ảnh đại diện của album trong danh sách. Phần này bắt buộc.',
      },
      {
        target: 'gallery-save',
        title: 'Lưu album',
        text: 'Bấm "Lưu Album" khi xong. Thông tin chưa lưu sẽ mất nếu rời trang.',
      },
    ],
  },
  {
    key: 'departments',
    path: /^\/departments$/,
    steps: [
      {
        target: 'departments-create',
        roles: ['super_admin', 'admin'],
        title: 'Thêm bộ môn mới',
        text: 'Tạo Khoa hoặc bộ môn mới. Chỉ Quản trị viên có nút này.',
      },
      {
        target: 'departments-table',
        roles: ['super_admin', 'admin'],
        title: 'Quản lý Khoa và bộ môn',
        text: 'Bấm nút ba chấm cuối dòng để chỉnh sửa hoặc xóa. Lưu ý: xóa một bộ môn sẽ xóa cả giảng viên thuộc bộ môn đó.',
      },
      {
        target: 'departments-table',
        roles: ['faculty_admin'],
        title: 'Cập nhật thông tin đơn vị',
        text: 'Danh sách gồm Khoa của bạn và các đơn vị trực thuộc. Bấm nút ba chấm cuối dòng rồi chọn "Chỉnh sửa".',
      },
    ],
  },
  {
    key: 'department-form',
    path: /^\/departments\/(create|[^/]+\/edit)$/,
    steps: [
      {
        target: 'department-info',
        title: 'Tên và bài giới thiệu',
        text: 'Nhập theo từng ngôn ngữ. Bài giới thiệu soạn tự do như một bài viết: tự đặt đầu mục (lịch sử, hướng nghiên cứu...), chèn ảnh, bảng. Toàn bộ sẽ hiện ở mục "Giới thiệu" trên trang của đơn vị.',
      },
      {
        target: 'department-content',
        optional: true,
        title: 'Sứ mệnh và tầm nhìn',
        text: 'Chỉ có ở Ban giám hiệu. Nội dung hiện trên trang giới thiệu Ban giám hiệu.',
      },
      {
        target: 'department-contact',
        title: 'Liên hệ',
        text: 'Điện thoại, email, website và văn phòng để người xem liên lạc.',
      },
      {
        target: 'department-settings',
        roles: ['super_admin', 'admin'],
        title: 'Cấu hình đơn vị',
        text: 'Đặt mã, loại đơn vị và Khoa trực thuộc.',
      },
      {
        target: 'department-settings',
        roles: ['faculty_admin'],
        title: 'Cấu hình đơn vị',
        text: 'Mã, loại đơn vị và Khoa trực thuộc do Quản trị viên đặt, bạn chỉ xem được. Cần đổi thì liên hệ Quản trị viên.',
      },
      {
        target: 'department-save',
        title: 'Lưu',
        text: 'Bấm "Lưu bộ môn" để cập nhật thông tin lên website.',
      },
    ],
  },
  {
    key: 'programs',
    path: /^\/programs$/,
    steps: [
      {
        target: 'programs-create',
        title: 'Thêm chương trình',
        text: 'Nhập đơn vị, mã ngành và tên, sau đó trang chỉnh sửa sẽ mở ra để bạn điền tiếp.',
      },
      {
        target: 'programs-search',
        title: 'Tìm chương trình',
        text: 'Tìm theo tên hoặc mã ngành.',
      },
      {
        target: 'programs-list',
        title: 'Mở để chỉnh sửa',
        text: 'Bấm vào một chương trình trong danh sách để cập nhật thông tin và hồ sơ học thuật.',
      },
    ],
  },
  {
    key: 'program-form',
    path: /^\/programs\/[^/]+\/edit$/,
    steps: [
      {
        target: 'program-tabs',
        title: 'Hai phần của hồ sơ',
        text: '"Thông tin chung" gồm mã ngành, trình độ và mô tả. "Hồ sơ học thuật" gồm các phiên bản chương trình theo từng khóa.',
      },
      {
        target: 'program-versions',
        title: 'Phiên bản',
        text: 'Mỗi khóa áp dụng một phiên bản. Bấm "Thêm phiên bản" khi có chương trình mới, và bật "Đang áp dụng" cho bản hiện hành.',
      },
      {
        target: 'program-sections',
        title: 'Nội dung phiên bản',
        text: 'Lần lượt điền Tổng quan, Tài liệu, PO / PLO (mục tiêu và chuẩn đầu ra) và Khung học phần.',
      },
      {
        target: 'program-save',
        title: 'Lưu thay đổi',
        text: 'Một nút lưu cho cả hai phần. Nhớ bấm trước khi rời trang.',
      },
    ],
  },
  {
    key: 'teachers',
    path: /^\/teachers$/,
    steps: [
      {
        target: 'teachers-create',
        title: 'Thêm giảng viên',
        text: 'Tạo hồ sơ mới. Hãy chuẩn bị sẵn ảnh đại diện vì đây là phần bắt buộc.',
      },
      {
        target: 'teachers-filters',
        title: 'Tìm và lọc',
        text: 'Lọc theo bộ môn, chức vụ, học hàm hoặc học vị.',
      },
      {
        target: 'teachers-table',
        title: 'Quản lý hồ sơ',
        text: 'Gạt công tắc để ẩn hoặc hiện giảng viên. Bấm nút ba chấm cuối dòng để xem, chỉnh sửa hoặc xóa.',
      },
      {
        target: 'teachers-table',
        title: 'Đổi thứ tự hiển thị',
        text: 'Lọc theo đúng một bộ môn và bỏ các bộ lọc khác, khi đó các mũi tên đổi vị trí mới bấm được.',
      },
    ],
  },
  {
    key: 'teacher-form',
    path: /^\/teachers\/(create|[^/]+\/edit)$/,
    steps: [
      {
        target: 'teacher-basic',
        title: 'Thông tin cơ bản',
        text: 'Họ tên, bộ môn và chức vụ chính là bắt buộc.',
      },
      {
        target: 'teacher-content',
        title: 'Hướng nghiên cứu và lý lịch',
        text: 'Nhập hướng nghiên cứu và lý lịch khoa học theo từng ngôn ngữ.',
      },
      {
        target: 'teacher-avatar',
        title: 'Ảnh đại diện',
        text: 'Bắt buộc. Nên dùng ảnh chân dung rõ mặt.',
      },
      {
        target: 'teacher-contact',
        title: 'Liên hệ',
        text: 'Những thông tin này hiện trên trang công khai, chỉ nhập phần giảng viên đồng ý công bố.',
      },
      {
        target: 'teacher-save',
        title: 'Lưu hồ sơ',
        text: 'Bấm "Lưu hồ sơ" khi hoàn tất.',
      },
    ],
  },
]
