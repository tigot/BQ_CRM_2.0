'use client'

import React, { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import {
  Bot,
  User,
  Send,
  Paperclip,
  MoreVertical,
  Phone,
  Search,
  UserPlus,
  ArrowLeftRight,
  Check,
  CheckCheck,
  Loader2,
  X
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Conversation, Message } from '@/lib/types'
import { ClientProfileCard } from '@/components/dashboard/client_profile_card'

interface ChatWindowProps {
  conversation: Conversation
  messages: Message[]
  onSendMessage: (content: string) => void
  onToggleAI: () => void
  loadingMessages?: boolean
}

function MessageBubble({ message }: { message: Message }) {
  const isOutgoing = message.fromMe
  const time = new Date(message.timestamp).toLocaleTimeString('ru-KZ', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className={cn('flex', isOutgoing ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[70%] rounded-lg px-3 py-2 shadow-sm',
          isOutgoing
            ? 'bg-[var(--chat-bubble-out)] text-foreground rounded-br-none'
            : 'bg-[var(--chat-bubble-in)] text-foreground rounded-bl-none'
        )}
      >
        {isOutgoing && (message.sender === 'ai' || message.sender === 'manager') && (
          <div className="flex items-center gap-1 mb-1">
            {message.sender === 'ai' ? (
              <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4 bg-primary/20 text-primary">
                <Bot className="w-2.5 h-2.5 mr-0.5" />
                {message.agentName || 'AI Agent'}
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] px-1 py-0 h-4">
                <User className="w-2.5 h-2.5 mr-0.5" />
                {message.senderName || 'Менеджер'}
              </Badge>
            )}
          </div>
        )}

        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        
        <div className="flex items-center justify-end gap-1 mt-1 text-muted-foreground/70">
          <span className="text-[10px]">{time}</span>
          {isOutgoing && (
            message.status === 'read' ? (
              <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
            ) : message.status === 'delivered' ? (
              <CheckCheck className="w-3.5 h-3.5" />
            ) : (
              <Check className="w-3.5 h-3.5" />
            )
          )}
        </div>
      </div>
    </div>
  )
}

export function ChatWindow({
  conversation,
  messages,
  onSendMessage,
  onToggleAI,
  loadingMessages,
}: ChatWindowProps) {
  const [inputValue, setInputValue] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const initials = conversation.clientName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || conversation.clientPhone.slice(-2)

  const avatarColors = [
    'bg-violet-500', 'bg-blue-500', 'bg-emerald-500',
    'bg-orange-500', 'bg-pink-500', 'bg-cyan-500', 'bg-amber-500',
  ]
  const colorIndex = (conversation.clientName || conversation.clientPhone)
    .split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % avatarColors.length
  const avatarColor = avatarColors[colorIndex]

  const handleSend = () => {
    if (!inputValue.trim()) return
    onSendMessage(inputValue.trim())
    setInputValue('')
    textareaRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex-1 flex flex-row h-full min-h-0 bg-[var(--chat-bg)] overflow-hidden">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-full min-h-0 border-r border-border">
        {/* Header */}
        <div className="flex-none h-16 px-4 flex items-center justify-between border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <div className="relative cursor-pointer" onClick={() => setShowProfile(!showProfile)}>
              <Avatar className="w-10 h-10">
                <AvatarFallback className={cn(avatarColor, 'text-white font-semibold')}>
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div
                className={cn(
                  'absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border-2 border-card',
                  conversation.handledBy === 'ai' ? 'bg-primary' : 'bg-emerald-500'
                )}
              >
                {conversation.handledBy === 'ai' ? (
                  <Bot className="w-2.5 h-2.5 text-primary-foreground" />
                ) : (
                  <User className="w-2.5 h-2.5 text-white" />
                )}
              </div>
            </div>
            <div className="cursor-pointer" onClick={() => setShowProfile(!showProfile)}>
              <h3 className="font-semibold leading-tight hover:text-primary transition-colors">
                {conversation.clientName || conversation.clientPhone}
              </h3>
              <p className="text-xs text-muted-foreground font-mono">
                {conversation.clientName ? conversation.clientPhone : ''}
                <span className="ml-1 not-italic font-sans opacity-60">
                  {conversation.handledBy === 'ai' ? '· AI' : '· Менеджер'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant={showProfile ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setShowProfile(!showProfile)}
              className="gap-2"
            >
              <User className="w-4 h-4" />
              Профиль
            </Button>
            <Button
              variant={conversation.handledBy === 'ai' ? 'default' : 'outline'}
              size="sm"
              onClick={onToggleAI}
              className="gap-1"
            >
              <ArrowLeftRight className="w-4 h-4" />
              {conversation.handledBy === 'ai' ? 'Взять себе' : 'Передать AI'}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => toast('Экспорт чата скоро будет доступен. Вы сможете скачать историю PDF/CSV файлом.')}>
                  Экспорт чата
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer"
                  onSelect={() => toast.error('Функция блокировки контактов временно отключена для доработки безопасности.')}
                >
                  Заблокировать
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-hidden relative chat-pattern">
          <ScrollArea className="h-full w-full">
            <div className="p-4 pb-12 space-y-3 max-w-3xl mx-auto">
              {loadingMessages && messages.length === 0 ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </div>

        {/* Input */}
        <div className="flex-none p-4 bg-card border-t border-border">
          <div className="flex items-end gap-2 max-w-3xl mx-auto">
            <Button
              variant="ghost" 
              size="icon" 
              className="shrink-0"
              onClick={() => toast.info('Отправка файлов будет добавлена в ближайшем обновлении', { icon: '📎' })}
            >
              <Paperclip className="w-5 h-5" />
            </Button>
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Введите сообщение..."
                className="min-h-[44px] max-h-32 resize-none pr-12"
                rows={1}
              />
            </div>
            <Button
              onClick={handleSend}
              disabled={!inputValue.trim()}
              className="shrink-0"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Profile Sidebar */}
      {showProfile && (
        <div className="w-[450px] border-l border-border bg-background overflow-hidden flex flex-col animate-in slide-in-from-right duration-300">
           <div className="p-4 flex items-center justify-between border-b border-border bg-card">
              <h4 className="font-bold flex items-center gap-2">
                <User className="w-4 h-4 text-primary" />
                Карточка клиента
              </h4>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setShowProfile(false)}>
                <X className="w-4 h-4" />
              </Button>
           </div>
           <div className="flex-1 overflow-auto p-0 relative">
              <ClientProfileCard phone={conversation.clientPhone} />
           </div>
        </div>
      )}
    </div>
  )
}
