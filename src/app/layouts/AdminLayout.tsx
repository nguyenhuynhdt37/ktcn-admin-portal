import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router'
import {
  ROLE_LABELS,
  canAccessCmsModule,
  cmsMenuModules,
  getUserRole,
  isAdminUser,
  isFacultyAdmin,
  useAuthStore,
  type User as AuthUser,
} from '@/stores/authStore'
import { useTheme } from '@/app/providers/ThemeProvider'
import { httpClient } from '@/services/http/client'
import { Button } from '@/shared/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/shared/components/ui/dropdown-menu'
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from '@/shared/components/ui/drawer'
import {
  LayoutDashboard,
  Users,
  LogOut,
  Menu,
  Sun,
  Moon,
  ChevronDown,
  User,
  Settings,
  FileText,
  FolderOpen,
  FileSpreadsheet,
  Search,
  HelpCircle,
  Keyboard,
  Building,
  Briefcase,
  GraduationCap,
  Images,
  GalleryHorizontal,
  Languages,
  BrainCircuit,
  Tag,
  MessageSquareText,
  BookOpen,
  BookOpenCheck,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import logoKtcn from '@/assets/logo-ktcn.png'
import { getMediaUrl } from '@/features/articles/utils/media'

// Imports cho phím tắt và Command Palette
import { useHotkeys } from '@/shared/hooks/useHotkeys'
import { CommandPalette } from '@/shared/components/CommandPalette'
import { KeyboardShortcutsHelp } from '@/shared/components/KeyboardShortcutsHelp'
import { getModifierKey, getAltKey } from '@/shared/utils/os'
import { AdminNotificationBell } from '@/features/notifications/components/AdminNotificationBell'
import { useQuickGuide } from '@/features/quick-guide/useQuickGuide'

interface NavItem {
  label: string
  href?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  icon: React.ComponentType<any>
  permission?: string | string[] | null
  children?: {
    label: string
    href: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    icon?: React.ComponentType<any>
  }[]
}

interface NavSeparator {
  type: 'separator'
}

interface NavGroupHeader {
  type: 'group'
  label: string
}

interface SidebarNavItemProps {
  item: NavItem
  onClose?: () => void
  collapsed?: boolean
}

function SidebarNavItem({ item, onClose, collapsed = false }: SidebarNavItemProps) {
  const [isOpen, setIsOpen] = useState(false)
  const hasChildren = item.children && item.children.length > 0

  if (!hasChildren || collapsed) {
    return (
      <NavLink
        to={item.href ?? item.children?.[0]?.href ?? '/'}
        end
        data-guide={item.href ? `nav:${item.href}` : undefined}
        onClick={onClose}
        title={collapsed ? item.label : undefined}
        aria-label={collapsed ? item.label : undefined}
        className={({ isActive }) =>
          cn(
            'flex items-center gap-3 rounded-lg py-2.5 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground',
            collapsed ? 'justify-center px-0' : 'px-3',
            isActive
              ? 'bg-primary text-primary-foreground hover:bg-primary/95 hover:text-primary-foreground shadow-sm'
              : 'text-muted-foreground'
          )
        }
      >
        <item.icon className="h-4.5 w-4.5 shrink-0" />
        {!collapsed && item.label}
      </NavLink>
    )
  }

  return (
    <div>
      {/* Parent toggle button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all hover:bg-accent hover:text-accent-foreground text-muted-foreground cursor-pointer bg-transparent border-none outline-hidden"
      >
        <div className="flex items-center gap-3">
          <item.icon className="h-4.5 w-4.5" />
          <span>{item.label}</span>
        </div>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 transition-transform duration-200 opacity-60",
            isOpen ? "rotate-180" : ""
          )}
        />
      </button>

      {/* Sub-items */}
      {isOpen && (
        <div className="mt-0.5 mx-2 mb-1">
          <div className="relative pl-3 border-l border-border/50">
            {item.children?.map((child) => (
              <NavLink
                key={child.href}
                to={child.href}
                onClick={onClose}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-2 rounded-md py-1.5 px-2.5 text-[13px] transition-all duration-150',
                    isActive
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'text-muted-foreground font-medium hover:bg-accent hover:text-accent-foreground'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {/* Active dot indicator */}
                    <span
                      className={cn(
                        'shrink-0 rounded-full transition-all duration-150',
                        isActive
                          ? 'w-1.5 h-1.5 bg-primary'
                          : 'w-1 h-1 bg-muted-foreground/30 group-hover:bg-muted-foreground/60'
                      )}
                    />
                    <span className="truncate">{child.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

interface SidebarContentProps {
  user: AuthUser | null
  onClose?: () => void
  collapsed?: boolean
}

function SidebarContent({ user, onClose, collapsed = false }: SidebarContentProps) {
  const isAdmin = isAdminUser(user)
  const isFaculty = isFacultyAdmin(user)
  const userRole = getUserRole(user)

  let finalNavItems: (NavItem | NavSeparator | NavGroupHeader)[]

  if (isAdmin) {
    finalNavItems = [
      { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, permission: 'menu.dashboard' },

      { type: 'group', label: 'Quản lý nội dung' },
      { label: 'Bài viết', href: '/articles', icon: FileText, permission: 'menu.article' },
      { label: 'Tư vấn tuyển sinh', href: '/consultations', icon: MessageSquareText, permission: null },
      { label: 'Danh mục', href: '/categories', icon: FolderOpen, permission: 'menu.category' },
      { label: 'Thẻ (Tag)', href: '/tags', icon: Tag, permission: null },
      { label: 'Văn bản & Tài liệu', href: '/documents', icon: FileText, permission: null },
      { label: 'Album ảnh', href: '/galleries', icon: Images, permission: null },
      { label: 'Menu điều hướng', href: '/menus', icon: Menu, permission: 'menu.menu' },

      { type: 'group', label: 'Quản lý đào tạo' },
      { label: 'Chương trình đào tạo', href: '/programs', icon: BookOpen, permission: null },
      { label: 'Khoa / Bộ môn', href: '/departments', icon: Building, permission: null },
      { label: 'Chức vụ', href: '/positions', icon: Briefcase, permission: null },
      { label: 'Giảng viên', href: '/teachers', icon: GraduationCap, permission: null },

      { type: 'group', label: 'Giao diện' },
      { label: 'Ảnh trượt trang chủ', href: '/banners', icon: GalleryHorizontal, permission: null },
      { label: 'Giao diện & Bố cục', href: '/appearance', icon: Palette, permission: null },

      { type: 'group', label: 'Hệ thống & AI' },
      { label: 'AI Management Hub', href: '/languages/ai-hub', icon: BrainCircuit, permission: null },
      { label: 'Ngôn ngữ', href: '/languages', icon: Languages, permission: null },
      { label: 'Thành viên', href: '/users', icon: Users, permission: null },
      { label: 'Nhật ký hoạt động', href: '/audit-logs', icon: FileSpreadsheet, permission: 'menu.audit' },
    ]
  } else if (isFaculty) {
    finalNavItems = [
      { type: 'group', label: 'Nội dung Khoa' },
      { label: 'Bài viết', href: '/articles', icon: FileText, permission: 'menu.article' },
      { label: 'Album ảnh', href: '/galleries', icon: Images, permission: 'menu.gallery' },

      { type: 'group', label: 'Thông tin & Đào tạo Khoa' },
      { label: 'Thông tin Khoa / Bộ môn', href: '/departments', icon: Building, permission: 'menu.department' },
      { label: 'Chương trình đào tạo', href: '/programs', icon: BookOpen, permission: 'menu.program' },
      { label: 'Giảng viên', href: '/teachers', icon: GraduationCap, permission: 'menu.teacher' },
      { label: 'Hồ sơ cá nhân', href: '/profile', icon: User },
    ]
  } else {
    finalNavItems = [
      { type: 'group', label: 'Nội dung' },
      { label: 'Bài viết', href: '/articles', icon: FileText, permission: 'menu.article' },
      { label: 'Hồ sơ cá nhân', href: '/profile', icon: User },
    ]
  }

  return (
    <div className="flex h-full flex-col border-r bg-card text-card-foreground">
      <div className={cn('flex h-16 items-center border-b', collapsed ? 'justify-center px-2' : 'px-4')}>
        <Link to="/" className="flex items-center gap-2.5 font-semibold" title="Trường Kỹ thuật và Công nghệ">
          <img src={logoKtcn} alt="Logo Trường Kỹ thuật và Công nghệ" className="h-9 w-9 object-contain" />
          <div className={cn('flex flex-col text-left', collapsed && 'hidden')}>
            <span className="text-[13px] font-bold tracking-tight text-foreground leading-tight">
              TRƯỜNG KỸ THUẬT
              <br />
              VÀ CÔNG NGHỆ
            </span>
            <span className="text-[11px] text-muted-foreground font-mono mt-0.5 leading-none">
              CMS Portal
            </span>
          </div>
        </Link>
      </div>

      <nav className={cn('flex-1 overflow-y-auto py-4 space-y-1.5', collapsed ? 'px-2' : 'px-4')}>
        {finalNavItems.map((item, idx) => {
          if ('type' in item) {
            if (item.type === 'separator') {
              return <div key={idx} className="my-2 border-t border-border/40 mx-2" />
            }
            if (item.type === 'group') {
              if (collapsed)
                return <div key={idx} className="mx-2 my-3 border-t border-border/50" aria-hidden />
              return (
                <div
                  key={idx}
                  className="pt-4 pb-1.5 px-3 text-[11px] font-bold tracking-wider text-muted-foreground/70 uppercase font-mono"
                >
                  {item.label}
                </div>
              )
            }
          }
          const navItem = item as NavItem
          const module = typeof navItem.permission === 'string' ? cmsMenuModules[navItem.permission] : undefined
          if (module && !canAccessCmsModule(user, module)) return null
          return (
            <SidebarNavItem key={navItem.label} item={navItem} onClose={onClose} collapsed={collapsed} />
          )
        })}
      </nav>

      <div className={cn('border-t', collapsed ? 'p-2' : 'p-4')}>
        <div
          className={cn('flex items-center gap-3 py-1', collapsed ? 'justify-center' : 'px-2')}
          title={collapsed ? user?.full_name || user?.username || undefined : undefined}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted border overflow-hidden shrink-0">
            {user?.avatar_url ? (
              <img src={getMediaUrl(user.avatar_url)} alt={user.full_name} className="h-full w-full object-cover" />
            ) : (
              <User className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <div className={cn('flex-1 overflow-hidden text-left', collapsed && 'hidden')}>
            <p className="truncate text-sm font-medium text-foreground">
              {user?.full_name || user?.username || 'Administrator'}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">
              {ROLE_LABELS[userRole]}
              {user?.department_name ? ` · ${user.department_name}` : ''}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

const SIDEBAR_COLLAPSED_KEY = 'ktcn-admin-sidebar-collapsed'

export function AdminLayout() {
  const { user, logout } = useAuthStore()
  const isAdmin = isAdminUser(user)
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  // Khi hướng dẫn mở menu trên điện thoại, menu không được khóa các nút của hướng dẫn.
  const [isMobileMenuModal, setIsMobileMenuModal] = useState(true)
  const setMenuOpenForGuide = useCallback((open: boolean) => {
    if (open) setIsMobileMenuModal(false)
    setMobileOpen(open)
  }, [])
  const quickGuide = useQuickGuide(setMenuOpenForGuide)
  const hotkeyOptions = { enabled: !quickGuide.active }

  // State điều khiển các phím tắt & thanh lệnh nhanh
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  // Thu gọn sidebar thành cột icon để trang rộng hơn; nhớ lựa chọn trên trình duyệt này.
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, isSidebarCollapsed ? '1' : '0')
    } catch {
      /* storage may be disabled */
    }
  }, [isSidebarCollapsed])

  const handleLogout = async () => {
    try {
      await httpClient.post('/auth/logout')
    } catch (err) {
      console.error('Logout failed:', err)
    } finally {
      logout()
      navigate('/login')
    }
  }

  // Khai báo các phím tắt toàn hệ thống
  const modKey = getModifierKey()
  const altKey = getAltKey()

  // 1. Phím tắt mở/đóng Command Palette (Cmd+K hoặc Ctrl+K)
  useHotkeys('mod+k', () => setIsCommandPaletteOpen((prev) => !prev), hotkeyOptions)

  // 2. Phím tắt ẩn/hiện Sidebar (Cmd+B hoặc Ctrl+B)
  useHotkeys('mod+b', () => setIsSidebarCollapsed((prev) => !prev), hotkeyOptions)

  // 3. Phím tắt mở bảng trợ giúp phím tắt (? hoặc Cmd+/)
  useHotkeys('shift+?', () => setIsHelpOpen((prev) => !prev), hotkeyOptions)
  useHotkeys('mod+/', () => setIsHelpOpen((prev) => !prev), hotkeyOptions)

  // 4. Phím tắt chuyển đổi Theme (Alt+T)
  useHotkeys('alt+t', () => setTheme(theme === 'light' ? 'dark' : 'light'))

  // 5. Phím tắt điều hướng nhanh (Alt+D, Alt+U, Alt+L - chỉ dành cho Admin)
  useHotkeys('alt+d', () => navigate('/dashboard'), { enabled: isAdmin })
  useHotkeys('alt+u', () => navigate('/users'), { enabled: isAdmin })
  useHotkeys('alt+l', () => navigate('/audit-logs'), { enabled: isAdmin })

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Sidebar trên Desktop có hỗ trợ co giãn mượt mà */}
      <aside
        className={cn(
          'hidden md:block flex-shrink-0 overflow-hidden transition-all duration-300 ease-in-out border-r bg-card',
          isSidebarCollapsed ? 'w-16' : 'w-64'
        )}
      >
        <div className={cn('h-full', isSidebarCollapsed ? 'w-16' : 'w-64')}>
          <SidebarContent user={user} collapsed={isSidebarCollapsed} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-4 md:px-6">
          <div className="flex items-center gap-4">
            <Drawer
              open={mobileOpen}
              onOpenChange={(open) => {
                if (open) setIsMobileMenuModal(true)
                setMobileOpen(open)
              }}
              modal={isMobileMenuModal}
              direction="left"
            >
              <DrawerTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Mở menu điều hướng</span>
                </Button>
              </DrawerTrigger>
              <DrawerContent className="p-0 w-64 h-full">
                <DrawerTitle className="sr-only">Menu điều hướng</DrawerTitle>
                <SidebarContent user={user} onClose={() => setMobileOpen(false)} />
              </DrawerContent>
            </Drawer>

            <Button
              variant="ghost"
              size="icon"
              className="hidden md:inline-flex"
              onClick={() => setIsSidebarCollapsed((prev) => !prev)}
              title={`${isSidebarCollapsed ? 'Mở rộng' : 'Thu gọn'} menu (${modKey}B)`}
              aria-label={isSidebarCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              aria-expanded={!isSidebarCollapsed}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="h-5 w-5" />
              ) : (
                <PanelLeftClose className="h-5 w-5" />
              )}
            </Button>

            <h1 className="text-sm font-medium text-muted-foreground hidden lg:block">
              Hệ thống Quản trị Nội dung (CMS)
            </h1>

            {/* Nút tìm kiếm nhanh / Command Palette Trigger (Vercel Style) */}
            <Button
              variant="outline"
              className="relative w-40 justify-start text-xs text-muted-foreground sm:w-60 sm:pr-12 bg-muted/20 hover:bg-muted/40 border-border/80 rounded-lg cursor-pointer h-9"
              onClick={() => setIsCommandPaletteOpen(true)}
              title={`Tìm kiếm nhanh (${modKey}K)`}
            >
              <Search className="mr-2 h-4 w-4 shrink-0 opacity-70" />
              <span className="inline-flex">Tìm kiếm nhanh...</span>
              <kbd className="pointer-events-none absolute right-[0.3rem] top-[0.3rem] hidden h-6 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[11px] font-medium opacity-100 sm:flex">
                <span>{modKey}</span>K
              </kbd>
            </Button>
          </div>

          <div className="flex items-center gap-4">
            {/* Nút chuyển theme sáng tối */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
              title={`Chuyển đổi giao diện sáng / tối (${altKey}T)`}
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
              <span className="sr-only">Chuyển giao diện</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="hidden sm:inline-flex"
              onClick={quickGuide.startPage ?? quickGuide.startIntro}
              title={quickGuide.startPage ? 'Hướng dẫn trang này' : 'Giới thiệu chung'}
              aria-label={quickGuide.startPage ? 'Hướng dẫn trang này' : 'Giới thiệu chung'}
            >
              <HelpCircle className="h-5 w-5" />
            </Button>

            <div data-guide="notifications">
              <AdminNotificationBell />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  data-guide="account-menu"
                  className="flex items-center gap-1.5 px-2 hover:bg-muted py-1 h-auto rounded-lg"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted border overflow-hidden shrink-0">
                    {user?.avatar_url ? (
                      <img src={getMediaUrl(user.avatar_url)} alt={user.full_name} className="h-full w-full object-cover" />
                    ) : (
                      <User className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <span className="text-sm font-medium hidden sm:inline-block max-w-[100px] truncate">
                    {user?.full_name || user?.username || 'Admin'}
                  </span>
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>Tài khoản của tôi</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Hồ sơ cá nhân</span>
                </DropdownMenuItem>
                {isAdminUser(user) && <DropdownMenuItem onClick={() => navigate('/appearance')}>
                  <Settings className="mr-2 h-4 w-4" />
                  <span>Giao diện & Bố cục</span>
                </DropdownMenuItem>}
                {quickGuide.startPage && (
                  <DropdownMenuItem onClick={quickGuide.startPage}>
                    <HelpCircle className="mr-2 h-4 w-4" />
                    <span>Hướng dẫn trang này</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={quickGuide.startIntro}>
                  <BookOpenCheck className="mr-2 h-4 w-4" />
                  <span>Giới thiệu chung</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsHelpOpen(true)}>
                  <Keyboard className="mr-2 h-4 w-4" />
                  <span>Trợ giúp phím tắt</span>
                  <DropdownMenuShortcut>?</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:bg-destructive/10">
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Đăng xuất</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-y-auto p-4 md:p-6 bg-background/50">
          <Outlet />
        </main>
      </div>

      {/* Component Command Palette hỗ trợ bàn phím */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        onLogout={handleLogout}
        onOpenHelp={() => setIsHelpOpen(true)}
      />

      {/* Component Dialog hướng dẫn phím tắt */}
      <KeyboardShortcutsHelp
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
      />
    </div>
  )
}

