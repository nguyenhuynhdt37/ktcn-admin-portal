import { BookOpen } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { Button } from '@/shared/components/ui/button'
import { canManagePrograms, useAuthStore } from '@/stores/authStore'
import { DepartmentForm } from '../components/DepartmentForm'

export default function DepartmentEditPage() {
  const { id } = useParams<{ id: string }>()
  const user = useAuthStore((state) => state.user)

  return (
    <div className="w-full">
      {id && canManagePrograms(user) && (
        <div className="mb-4 flex justify-end">
          <Button asChild variant="outline">
            <Link to={`/programs?department_id=${encodeURIComponent(id)}`}>
              <BookOpen />
              Chương trình đào tạo của đơn vị
            </Link>
          </Button>
        </div>
      )}
      <DepartmentForm departmentId={id || null} />
    </div>
  )
}
