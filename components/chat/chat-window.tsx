'use client'

import { useState, useRef, useEffect } from 'react'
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
import {
  Bot,
  User,
  Send,
  Paperclip,
  MoreVertical,
  Phone,
  Video,
  Search,
  UserPlus,
  ArrowLeftRight,
  Check,
  CheckCheck,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Conversation, Message } from '@/lib/types'
import { aiAgents, users, whatsappAccounts } from '@/lib/data'

interface ChatWindowProps {
  conversation: Conversation
  messages: Message[]
  onSendMessage: (content: string) => void
  onToggleAI: () => void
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
        {/* Sender info for outgoing AI/Manager messages */}
        {isOutgoing && (message.sender === 'ai' || message.sender === 'manager') && (
          <div className="flex items-center gap-1 mb-1">
            {message.sender === 'ai' ? (
              <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4 bg-primary/20 text-primary">
                <Bot className="w-2.5 h-2.5 mr-0.5" />
                {message.agentName || 'AI'}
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
        
        <div className={cn(
          'flex items-center justify-end gap-1 mt-1',
          isOutgoing ? 'text-muted-foreground/70' : 'text-muted-foreground/70'
        )}>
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
}: ChatWindowProps) {
  const [inputValue, setInputValue] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const agent = conversation.currentAgentId
    ? aiAgents.find((a) => a.id === conversation.currentAgentId)
    : null
  const manager = conversation.assignedManagerId
    ? users.find((u) => u.id === conversation.assignedManagerId)
    : null
  const whatsappAccount = whatsappAccounts.find(
    (wa) => wa.id === conversation.whatsappAccountId
  )

  const initials = conversation.clientName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages])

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
    <div className="flex-1 flex flex-col bg-[var(--chat-bg)] chat-pattern">
      {/* Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-border bg-card">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Avatar className="w-10 h-10">
              <AvatarFallback className="bg-primary/10 text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div
              className={cn(
                'absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full flex items-center justify-center border-2 border-card',
                conversation.handledBy === 'ai' ? 'bg-primary' : 'bg-blue-500'
              )}
            >
              {conversation.handledBy === 'ai' ? (
                <Bot className="w-2.5 h-2.5 text-primary-foreground" />
              ) : (
                <User className="w-2.5 h-2.5 text-white" />
              )}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold">
                {conversation.clientName || conversation.clientPhone}
              </h3>
              <Badge variant="outline" className="text-xs">
                {whatsappAccount?.name || 'WhatsApp'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {conversation.handledBy === 'ai'
                ? `Отвечает: ${agent?.name || 'AI агент'}`
                : `Отвечает: ${manager?.name || 'Менеджер'}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant={conversation.handledBy === 'ai' ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleAI}
            className="gap-1"
          >
            <ArrowLeftRight className="w-4 h-4" />
            {conversation.handledBy === 'ai' ? 'Взять себе' : 'Передать AI'}
          </Button>
          <Button variant="ghost" size="icon">
            <Phone className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon">
            <Search className="w-4 h-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <UserPlus className="w-4 h-4 mr-2" />
                Создать лида
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Search className="w-4 h-4 mr-2" />
                Поиск в чате
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Экспорт чата</DropdownMenuItem>
              <DropdownMenuItem>Заблокировать</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-3 max-w-3xl mx-auto">
          {/* Date separator */}
          <div className="flex items-center justify-center">
            <Badge variant="secondary" className="text-xs font-normal">
              Сегодня
            </Badge>
          </div>

          {messages.map((message) => (
            <MessageBubble key={message.id} message={message} />
          ))}
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-4 bg-card border-t border-border">
        <div className="flex items-end gap-2 max-w-3xl mx-auto">
          <Button variant="ghost" size="icon" className="shrink-0">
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
        <p className="text-xs text-center text-muted-foreground mt-2">
          {conversation.handledBy === 'ai' ? (
            <span className="flex items-center justify-center gap-1">
              <Bot className="w-3 h-3" />
              AI автоматически отвечает на сообщения
            </span>
          ) : (
            <span className="flex items-center justify-center gap-1">
              <User className="w-3 h-3" />
              Вы отвечаете вручную
            </span>
          )}
        </p>
      </div>
    </div>
  )
}
