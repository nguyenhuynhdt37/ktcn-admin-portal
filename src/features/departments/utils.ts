/** Phải khớp LEADERSHIP_SLUGS của website: chỉ trang Ban giám hiệu hiện Sứ mệnh, Tầm nhìn. */
const LEADERSHIP_SLUGS = ['ban-lanh-dao-vien', 'institute-board-of-management']

export function isLeadershipUnit(slug: string | null | undefined): boolean {
  return LEADERSHIP_SLUGS.includes(slug?.trim() ?? '')
}

interface UnitContent {
  mission?: string
  vision?: string
}

/** Phần nội dung được chấm SEO: các ô không có trên form và website thì gửi rỗng để máy chủ không lấy lại dữ liệu cũ. */
export function seoContent(content: UnitContent, showMission: boolean) {
  return {
    mission: (showMission && content.mission) || '',
    vision: (showMission && content.vision) || '',
    history: '',
    research_overview: '',
  }
}

type Post = (url: string, body: object, config: { timeout: number }) => Promise<{ data: Record<string, string> }>

/** Dịch tên và bài giới thiệu; lỗi ở phần nào thì không trả về phần nào, tránh tên mới đi với bài cũ. */
export async function translateNameAndIntro(post: Post, name: string, introHtml?: string) {
  const common = { target_languages: ['en'] }
  const config = { timeout: 60000 }
  const [nameResult, introResult] = await Promise.all([
    post('/translation', { ...common, text: name, context: 'department_name' }, config),
    introHtml
      ? post('/translation/html', { ...common, html: introHtml, context: 'department_description' }, config)
      : undefined,
  ])
  if (!nameResult.data?.en || (introResult && !introResult.data?.en)) throw new Error('Bản dịch trả về rỗng')
  return { name: nameResult.data.en, description: introResult?.data.en }
}
