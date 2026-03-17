'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import {
  UserPlus,
  MessageSquare,
  Phone,
  ArrowRight,
  FileText,
  Users,
} from 'lucide-react'
import type { Activity } from '@/lib/types'

interface ActivityFeedProps {
  activities: Activity[]
}

const activityIcons: Record<string, typeof UserPlus> = {
  lead_created: UserPlus,
  deal_moved: ArrowRight,
  message_sent: MessageSquare,
  call_made: Phone,
  note_added: FileText,
  client_created: Users,
}

const activityColors: Record<string, string> = {
  lead_created: 'bg-blue-500/10 text-blue-600',
  deal_moved: 'bg-amber-500/10 text-amber-600',
  message_sent: 'bg-primary/10 text-primary',
  call_made: 'bg-purple-500/10 text-purple-600',
  note_added: 'bg-slate-500/10 text-slate-600',
  client_created: 'bg-green-500/10 text-green-600',
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'только что'
  if (diffMins < 60) return `${diffMins} мин назад`
  if (diffHours < 24) return `${diffHours} ч назад`
  if (diffDays < 7) return `${diffDays} дн назад`
  
  return date.toLocaleDateString('ru-KZ', {
    day: 'numeric',
    month: 'short',
  })
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold">Последние действия</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px]">
          <div className="px-6 pb-6 space-y-4">
            {activities.map((activity) => {
              const Icon = activityIcons[activity.type] || FileText
              const colorClass = activityColors[activity.type] || 'bg-muted text-muted-foreground'
              const initials = activity.userName
                ?.split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase() || '?'

              return (
                <div key={activity.id} className="flex items-start gap-3">
                  <Avatar className="w-8 h-8 shrink-0">
                    <AvatarFallback className="text-xs bg-muted">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className={cn('p-1.5 rounded-md', colorClass)}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-sm font-medium truncate">
                        {activity.userName}
                      </p>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                      {activity.description}
                    </p>
                    <p className="text-xs text-muted-foreground/70 mt-1">
                      {formatTimeAgo(activity.createdAt)}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
