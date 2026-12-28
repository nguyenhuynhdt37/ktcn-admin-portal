/**
 * Cấu hình SEO tập trung cho toàn hệ thống CMS.
 * Tránh hard-code và giúp dễ dàng thay đổi hậu tố, thương hiệu sau này.
 */
export const SEO_CONFIG = {
  // Hậu tố cũ còn trong dữ liệu, chỉ dùng để gỡ khi mở bài
  SUFFIX: ' | Trường Kỹ Thuật Và Công Nghệ - Trường Đại Học Vinh',
  
  // Chiều dài SEO Title nên dùng; dài hơn thì chỉ cảnh báo, không cắt
  MAX_TOTAL_TITLE_LENGTH: 60,
  
  // Giới hạn chiều dài tối đa của SEO Description
  MAX_DESCRIPTION_LENGTH: 160,
} as const
