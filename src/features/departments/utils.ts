/** Phải khớp LEADERSHIP_SLUGS của website: chỉ trang Ban giám hiệu hiện Sứ mệnh, Tầm nhìn. */
const LEADERSHIP_SLUGS = ['ban-lanh-dao-vien', 'institute-board-of-management']

export function isLeadershipUnit(slug: string | null | undefined): boolean {
  return LEADERSHIP_SLUGS.includes(slug?.trim() ?? '')
}
