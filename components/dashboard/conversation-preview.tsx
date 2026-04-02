'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ArrowRight, Bot, User, MessageSquare, MessageCircle, Camera } from 'lucide-react'
import type { Conversation } from '@/lib/types'
import { cn } from '@/lib/utils'

interface ConversationPreviewProps {
  conversations: Conversation[]
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)

  if (diffMins < 1) return 'только что'
  if (diffMins < 60) return `${diffMins} мин`
  if (diffHours < 24) return `${diffHours} ч`
  
  return date.toLocaleDateString('ru-KZ', {
    day: 'numeric',
    month: 'short',
  })
}

export function ConversationPreview({ conversations }: ConversationPreviewProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-lg font-semibold flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Активные чаты
        </CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/chat">
            Все чаты
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {conversations.map((conv) => {
            const initials = conv.clientName
              ?.split(' ')
              .map((n) => n[0])
              .join('')
              .toUpperCase() || '?'

            return (
              <Link
                key={conv.id}
                href={`/dashboard/chat/${conv.id}`}
                className="block p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className="relative shrink-0">
                    <Avatar className="w-10 h-10">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    
                    {/* Channel indicator (top-left) */}
                    <div className={cn(
                        'absolute -top-1 -left-1 w-4 h-4 rounded-full flex items-center justify-center border-2 border-card',
                        conv.instagramAccountId ? 'bg-pink-500' : 'bg-green-500'
                      )}
                    >
                      {conv.instagramAccountId ? (
                        <Camera className="w-2 h-2 text-white" />
                      ) : (
                        <MessageCircle className="w-2 h-2 text-white" />
                      )}
                    </div>

                    {conv.handledBy === 'ai' && (
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-card bg-primary flex items-center justify-center">
                        <Bot className="w-2.5 h-2.5 text-primary-foreground" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium truncate">
                        {conv.clientName || conv.clientPhone}
                      </p>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {formatTimeAgo(conv.lastMessageAt)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate mt-0.5">
                      {conv.lastMessage}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      {conv.handledBy === 'ai' ? (
                        <Badge variant="secondary" className="text-xs">
                          <Bot className="w-3 h-3 mr-1" />
                          {conv.currentAgent?.name || 'AI'}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs">
                          <User className="w-3 h-3 mr-1" />
                          {conv.assignedManager?.name || 'Менеджер'}
                        </Badge>
                      )}
                      {conv.unreadCount > 0 && (
                        <Badge className="bg-primary text-primary-foreground text-xs">
                          {conv.unreadCount}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
