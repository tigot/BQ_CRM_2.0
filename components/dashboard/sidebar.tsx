'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { conversations } from '@/lib/api'
import {
  LayoutDashboard,
  Users as UsersIcon,
  UserPlus,
  Kanban,
  MessageSquare,
  Bot,
  Phone,
  Settings,
  LogOut,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  LifeBuoy,
  BookOpen,
  Instagram,
} from 'lucide-react'

interface SidebarProps {
  collapsed: boolean
  onCollapse: (collapsed: boolean) => void
}

const navigation = [
  { name: 'Дашборд', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Лиды', href: '/dashboard/leads', icon: UserPlus },
  { name: 'Клиенты', href: '/dashboard/clients', icon: UsersIcon },
  { name: 'Воронка', href: '/dashboard/pipeline', icon: Kanban },
  { name: 'Чаты', href: '/dashboard/chat', icon: MessageSquare },
  { name: 'AI агенты', href: '/dashboard/agents', icon: Bot },
  { name: 'База знаний AI', href: '/dashboard/ai-knowledge', icon: Settings },
  { name: 'Рассылка', href: '/dashboard/broadcast', icon: MessageSquare },
  { name: 'Звонки', href: '/dashboard/calls', icon: Phone },
  { name: 'Телефония', href: '/dashboard/settings/sip', icon: Settings },
  { name: 'WhatsApp', href: '/dashboard/settings/whatsapp', icon: Smartphone },
  { name: 'Каталог', href: '/dashboard/settings/catalog', icon: BookOpen },
  { name: 'Сотрудники', href: '/dashboard/users', icon: UsersIcon },
  { name: 'Instagram', href: '/dashboard/settings/instagram', icon: Instagram },
  { name: 'Обратная связь', href: '/dashboard/feedback', icon: LifeBuoy },
]

export function Sidebar({ collapsed, onCollapse }: SidebarProps) {
  const pathname = usePathname()
  const { user, logout } = useAuth()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!user) return

    const fetchCount = async () => {
      try {
        const res = await conversations.unreadCount()
        setUnreadCount(res.count)
      } catch (error) {
        console.error('Failed to fetch unread count:', error)
      }
    }

    fetchCount()
    const interval = setInterval(fetchCount, 1000)
    return () => clearInterval(interval)
  }, [user])

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || 'U'

  return (
    <aside
      className={cn(
        'flex flex-col border-r border-border bg-sidebar transition-all duration-300',
        collapsed ? 'w-[68px]' : 'w-[240px]'
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between h-16 px-4 border-b border-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sidebar-foreground">CRM</span>
          </div>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onCollapse(!collapsed)}
          className="shrink-0"
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-4">
        <nav className="px-2 space-y-1">
          {navigation.filter(item => {
            if (!user) return false;
            // Super Admin и Admin видят всё в меню
            const isAdmin = ['super_admin', 'administrator', 'admin'].includes(user.role);
            if (isAdmin) return true;

            // Для менеджеров проверяем индивидуальные флаги
            if (item.href === '/dashboard' || item.href === '/dashboard/') return user.dashboard_enabled;
            if (item.href === '/dashboard/leads') return user.pipeline_enabled;
            if (item.href === '/dashboard/clients') return user.clients_enabled;
            if (item.href === '/dashboard/pipeline') return user.pipeline_enabled;
            if (item.href === '/dashboard/chat') return user.whatsapp_enabled;
            if (item.href === '/dashboard/agents') return user.agents_enabled;
            if (item.href === '/dashboard/broadcast') return user.broadcast_enabled;
            if (item.href === '/dashboard/calls') return user.sip_enabled;
            if (item.href === '/dashboard/settings/sip') return ['super_admin', 'administrator', 'admin'].includes(user.role as string);
            if (item.href === '/dashboard/settings/whatsapp') return ['super_admin', 'administrator', 'admin'].includes(user.role as string);
            if (item.href === '/dashboard/users') return false; // Сотрудников менеджеры не видят

            return true;
          }).map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-primary'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                )}
                title={collapsed ? item.name : undefined}
              >
                <item.icon className={cn('shrink-0', collapsed ? 'w-5 h-5' : 'w-5 h-5')} />
                {!collapsed && <span>{item.name}</span>}
                {item.href === '/dashboard/chat' && unreadCount > 0 && (
                  <span className={cn(
                    'ml-auto bg-primary text-primary-foreground text-xs font-bold rounded-full',
                    collapsed ? 'hidden' : 'px-2 py-0.5'
                  )}>
                    {unreadCount}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      {/* User profile */}
      <div className="border-t border-border p-3">
        <div
          className={cn(
            'flex items-center gap-3',
            collapsed && 'justify-center'
          )}
        >
          <Avatar className="w-9 h-9">
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {initials}
            </AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-sidebar-foreground truncate">
                {user?.name}
              </p>
              <p className="text-xs text-sidebar-foreground/60 truncate">
                {user?.role === 'admin'
                  ? 'Администратор'
                  : user?.role === 'supervisor'
                  ? 'Руководитель'
                  : 'Менеджер'}
              </p>
            </div>
          )}
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={logout}
              className="shrink-0 text-sidebar-foreground/60 hover:text-destructive"
              title="Выйти"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </aside>
  )
}
