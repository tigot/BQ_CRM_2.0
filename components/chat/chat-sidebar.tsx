'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Search, Bot, User, Maximize2, MessageCircle, Camera, Phone } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Conversation } from '@/lib/types'
import { Loader2 } from 'lucide-react'
import Link from 'next/link'

interface ChatSidebarProps {
  conversations: Conversation[]
  selectedId?: string
  onSelect: (conversation: Conversation) => void
  loading?: boolean
}

type FilterType = 'all' | 'ai' | 'manager' | 'unread'

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return 'сейчас'
  if (diffMins < 60) return `${diffMins} мин`
  if (diffHours < 24) return `${diffHours} ч`
  if (diffDays < 7) return `${diffDays} дн`
  
  return date.toLocaleDateString('ru-KZ', {
    day: 'numeric',
    month: 'short',
  })
}

export function ChatSidebar({ conversations, selectedId, onSelect, loading }: ChatSidebarProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterType>('all')

  const filteredConversations = conversations.filter((conv) => {
    const matchesSearch =
      conv.clientName?.toLowerCase().includes(search.toLowerCase()) ||
      conv.clientPhone.includes(search)
    
    const matchesFilter =
      filter === 'all' ||
      (filter === 'ai' && conv.handledBy === 'ai') ||
      (filter === 'manager' && conv.handledBy === 'manager') ||
      (filter === 'unread' && conv.unreadCount > 0)

    return matchesSearch && matchesFilter
  })

  // Sort by last message time
  const sortedConversations = [...filteredConversations].sort(
    (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
  )

  return (
    <div className="w-[350px] flex flex-col min-h-0 border-r border-border bg-card shrink-0">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Чаты</h2>
          <Button variant="ghost" size="icon" asChild title="Полноэкранный режим">
            <Link href="/dashboard/chat/fullscreen">
              <Maximize2 className="w-4 h-4" />
            </Link>
          </Button>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Поиск чатов..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-muted/50"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="px-4 py-2 border-b border-border">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="all" className="text-xs">Все</TabsTrigger>
            <TabsTrigger value="ai" className="text-xs">
              <Bot className="w-3 h-3 mr-1" />
              AI
            </TabsTrigger>
            <TabsTrigger value="manager" className="text-xs">
              <User className="w-3 h-3 mr-1" />
              Я
            </TabsTrigger>
            <TabsTrigger value="unread" className="text-xs">Новые</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Conversations list */}
      <ScrollArea className="flex-1 min-h-0">
        <div className="py-1">
          {loading && conversations.length === 0 && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          )}
          {sortedConversations.map((conv) => {
            const isSelected = conv.id === selectedId
            const initials = conv.clientName
              ?.split(' ')
              .map((n) => n[0])
              .join('')
              .toUpperCase() || '?'

            return (
              <button
                key={conv.id}
                onClick={() => onSelect(conv)}
                className={cn(
                  'w-full flex items-start gap-3 p-3 text-left transition-colors hover:bg-muted/50 overflow-hidden',
                  isSelected && 'bg-muted'
                )}
              >
                <div className="relative shrink-0">
                  <Avatar className="w-12 h-12">
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {initials}
                    </AvatarFallback>
                  </Avatar>

                  {/* Channel indicator (top-left) */}
                  <div className={cn(
                      'absolute -top-1 -left-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-card',
                      conv.instagramAccountId ? 'bg-pink-500' : 'bg-green-500'
                    )}
                    title={conv.instagramAccountId ? 'Instagram' : 'WhatsApp'}
                  >
                    {conv.instagramAccountId ? (
                      <Camera className="w-2.5 h-2.5 text-white shrink-0" />
                    ) : (
                      <MessageCircle className="w-2.5 h-2.5 text-white shrink-0" />
                    )}
                  </div>

                  {/* AI/Manager indicator (bottom-right) */}
                  <div
                    className={cn(
                      'absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center border-2 border-card',
                      conv.handledBy === 'ai' ? 'bg-primary' : 'bg-blue-500'
                    )}
                  >
                    {conv.handledBy === 'ai' ? (
                      <Bot className="w-3 h-3 text-primary-foreground shrink-0" />
                    ) : (
                      <User className="w-3 h-3 text-white shrink-0" />
                    )}
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 overflow-hidden">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate flex-1 min-w-0 text-left">
                      {conv.clientName || conv.clientPhone}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0 whitespace-nowrap">
                      {formatTimeAgo(conv.lastMessageAt)}
                    </span>
                  </div>
                  
                  {/* Номер телефона */}
                  {conv.clientName && (
                    <p className="text-xs text-muted-foreground font-mono truncate">
                      {conv.clientPhone}
                    </p>
                  )}

                  <div className="flex items-center gap-1 mt-0.5">
                    {conv.handledBy === 'ai' ? (
                      <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4 shrink-0">
                        <Bot className="w-2.5 h-2.5 mr-0.5" />
                        AI
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0">
                        <User className="w-2.5 h-2.5 mr-0.5" />
                        Менеджер
                      </Badge>
                    )}
                    {conv.whatsappAccount && (
                      <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 min-w-0 flex items-center bg-muted/30" title={conv.whatsappAccount.name}>
                        <Phone className="w-2.5 h-2.5 mr-0.5 shrink-0" />
                        <span className="truncate">{conv.whatsappAccount.name || conv.whatsappAccount.phone}</span>
                      </Badge>
                    )}
                  </div>

                  <p className="text-sm text-muted-foreground truncate mt-1">
                    {conv.lastMessage}
                  </p>
                </div>

                {/* Unread badge */}
                {conv.unreadCount > 0 && (
                  <Badge className="bg-primary text-primary-foreground shrink-0">
                    {conv.unreadCount}
                  </Badge>
                )}
              </button>
            )
          })}

          {sortedConversations.length === 0 && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              Чаты не найдены
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
