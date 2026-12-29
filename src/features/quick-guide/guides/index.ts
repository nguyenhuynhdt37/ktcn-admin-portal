import type { Guide } from '../types.ts'
import { adminGuides } from './admin.ts'
import { articleGuides } from './articles.ts'
import { facultyGuides } from './faculty.ts'

export { introGuide } from './intro.ts'

export const guides: Guide[] = [...articleGuides, ...facultyGuides, ...adminGuides]
