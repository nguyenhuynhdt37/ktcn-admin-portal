import type { Guide } from '../types.ts'

export const articleGuides: Guide[] = [
  {
    key: 'articles',
    path: /^\/articles$/,
    steps: [
      {
        target: 'articles-create',
        title: 'Viết bài mới',
        text: 'Bấm vào đây để mở trang soạn bài.',
      },
      {
        target: 'articles-tabs',
        title: 'Ba nơi chứa bài',
        text: '"Bài viết chính" là bài đã đăng, lên lịch hoặc lưu trữ. "Bản nháp" là bài đang viết dở. "Thùng rác" giữ bài đã xóa để khôi phục khi cần.',
      },
      {
        target: 'articles-filters',
        title: 'Tìm và lọc',
        text: 'Tìm theo tiêu đề, hoặc lọc theo danh mục và các điều kiện khác để thu gọn danh sách.',
      },
      {
        target: 'articles-table',
        title: 'Quản lý từng bài',
        text: 'Bấm nút ba chấm ở cột "Thao tác" cuối mỗi dòng để xem trước, chỉnh sửa, lưu trữ hoặc xóa. Lưu trữ là gỡ bài khỏi website nhưng vẫn giữ lại để đăng lại sau. Bạn chỉ sửa được những bài mình có quyền.',
      },
      {
        target: 'articles-table',
        title: 'Làm nhiều bài cùng lúc',
        text: 'Đánh dấu ô vuông đầu dòng, một thanh công cụ sẽ hiện ở cuối màn hình để đăng, lưu trữ hoặc xóa hàng loạt. Trong Thùng rác, thanh này dùng để khôi phục.',
      },
    ],
  },
  {
    key: 'article-form',
    path: /^\/articles\/(create|[^/]+\/edit)$/,
    steps: [
      {
        target: 'article-languages',
        title: 'Hai ngôn ngữ',
        text: 'Mỗi bài có bản Tiếng Việt và Tiếng Anh. Khi xuất bản, cả hai đều cần tiêu đề và nội dung. Ở tab Tiếng Anh có nút dịch tự động từ bản Tiếng Việt.',
      },
      {
        target: 'article-basic',
        title: 'Tiêu đề và tóm tắt',
        text: 'Nhập tiêu đề trước. Đường dẫn là địa chỉ của bài trên website, còn tóm tắt là đoạn giới thiệu ngắn.',
      },
      {
        target: 'article-editor',
        title: 'Soạn nội dung',
        text: 'Viết bài, chèn ảnh, bảng và liên kết như trong Word.',
      },
      {
        target: 'article-publish',
        roles: ['super_admin', 'admin'],
        title: 'Danh mục và thời điểm đăng',
        text: 'Danh mục là bắt buộc khi xuất bản. Chọn trạng thái "Công khai" để đăng ngay, hoặc "Lên lịch" để hẹn giờ. Chọn "Ẩn khỏi website" nếu chưa muốn ai thấy bài. Bạn cũng có thể đặt ngày tự ẩn và ghim bài lên đầu.',
      },
      {
        target: 'article-publish',
        roles: ['faculty_admin'],
        title: 'Danh mục và thời điểm đăng',
        text: 'Danh mục là bắt buộc khi xuất bản, và danh sách chỉ gồm danh mục bạn được cấp quyền. Chọn "Công khai" để đăng ngay, hoặc "Lên lịch" để hẹn giờ. Chọn "Ẩn khỏi website" nếu chưa muốn ai thấy bài.',
      },
      {
        target: 'article-publish',
        roles: ['collaborator'],
        title: 'Danh mục và thời điểm đăng',
        text: 'Danh mục là bắt buộc khi xuất bản. Chọn trạng thái "Công khai" để đăng ngay, hoặc "Lên lịch" để hẹn giờ. Chọn "Ẩn khỏi website" nếu chưa muốn ai thấy bài.',
      },
      {
        target: 'article-media',
        title: 'Ảnh đại diện',
        text: 'Ảnh này hiện cùng bài trong danh sách tin. Đưa chuột vào khung ảnh rồi bấm "Tải ảnh lên".',
      },
      {
        target: 'article-seo',
        title: 'Hiển thị trên Google (SEO)',
        text: 'Xem trước bài sẽ trông thế nào trên Google. Tiêu đề và mô tả được điền sẵn, bạn chỉ cần sửa khi muốn khác đi.',
      },
      {
        target: 'article-drafts',
        optional: true,
        title: 'Viết nhanh hơn',
        text: '"Soạn bài bằng AI" tạo bản đầu tiên để bạn sửa lại. "Bản nháp của tôi" mở tiếp bài đang viết dở.',
      },
      {
        target: 'article-preview',
        optional: true,
        title: 'Xem trước',
        text: 'Mở bài ở tab mới để xem trước. Hãy lưu trước khi xem để thấy nội dung mới nhất.',
      },
      {
        target: 'article-actions',
        title: 'Lưu hoặc đăng bài',
        text: '"Lưu bản nháp" cất bài lại để viết tiếp, chưa ai thấy, và chỉ cần có tiêu đề Tiếng Việt. "Xuất bản bài viết" đưa bài lên website theo trạng thái đã chọn. Với bài đã đăng, nút đổi thành "Cập nhật bài viết".',
      },
    ],
  },
]
