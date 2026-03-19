'use client'

import { useState } from 'react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Bell, Moon, Search, Sun, CheckCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

interface HeaderProps {
  title?: string
}

export function Header({ title }: HeaderProps) {
  const { theme, setTheme } = useTheme()
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      title: 'Новая сделка (AI)',
      text: 'AI "Primary Router" квалифицировал лида и создал сделку "Корпоратив АО Нефтегаз"',
      time: 'Только что',
      color: 'bg-primary',
      read: false
    },
    {
      id: 2,
      title: 'Входящий чат',
      text: 'От клиента +7 777 123 4567: "Хотим забронировать домик на выходные, какая стоимость?"',
      time: '15 мин назад',
      color: 'bg-emerald-500',
      read: false
    },
    {
      id: 3,
      title: 'Система',
      text: 'Успешная интеграция с Kcell VATS. Очередь звонков маршрутизируется.',
      time: '2 часа назад',
      color: 'bg-amber-500',
      read: true
    }
  ])

  const hasUnread = notifications.some(n => !n.read)

  const markAllAsRead = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setNotifications(notifications.map(n => ({ ...n, read: true })))
  }

  const markAsRead = (id: number) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n))
  }

  return (
    <header className="h-16 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center justify-between h-full px-6">
        {/* Title */}
        <div className="flex items-center gap-4">
          {title && <h1 className="text-xl font-semibold">{title}</h1>}
        </div>

        {/* Search */}
        <div className="flex-1 max-w-md mx-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Поиск клиентов, лидов, сделок..."
              className="pl-10 bg-muted/50"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="relative cursor-pointer">
                <Bell className="w-5 h-5" />
                {hasUnread && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-destructive border-2 border-background rounded-full" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-0 border-border/50 shadow-2xl">
              <div className="flex items-center justify-between px-4 py-3 border-b bg-muted/20">
                <span className="font-semibold text-sm">Уведомления</span>
                <Button 
                  disabled={!hasUnread}
                  onClick={markAllAsRead} 
                  variant="ghost" 
                  size="sm" 
                  className="h-auto p-0 text-xs text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
                >
                  <CheckCheck className="w-3 h-3 mr-1" />
                  Прочитать всё
                </Button>
              </div>
              <div className="flex flex-col max-h-[340px] overflow-auto">
                {notifications.map(notification => (
                  <DropdownMenuItem 
                    key={notification.id}
                    onClick={() => markAsRead(notification.id)}
                    className={cn(
                      "flex flex-col items-start p-4 border-b cursor-pointer gap-1.5 focus:bg-muted/50 rounded-none transition-colors",
                      notification.read ? "opacity-60" : "opacity-100 bg-primary/5"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        {!notification.read && <span className={cn("w-2 h-2 rounded-full", notification.color)} />}
                        <span className="font-semibold text-sm">{notification.title}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">{notification.time}</span>
                    </div>
                    <span className={cn(
                      "text-xs leading-relaxed line-clamp-2",
                      !notification.read ? "pl-4 text-foreground/80" : "text-muted-foreground"
                    )}>
                      {notification.text}
                    </span>
                  </DropdownMenuItem>
                ))}
              </div>
              <div className="p-2 border-t bg-muted/10">
                <Button variant="ghost" className="w-full text-xs h-8 text-primary font-medium hover:bg-primary/10">
                  Все уведомления
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Theme toggle */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <Sun className="h-5 w-5 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
                <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
                <span className="sr-only">Сменить тему</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setTheme('light')}>
                Светлая
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('dark')}>
                Темная
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setTheme('system')}>
                Системная
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
