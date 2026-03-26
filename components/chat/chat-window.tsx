'use client'

import React, { useState, useRef, useEffect, useCallback } from 'react'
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from '@/components/ui/tooltip'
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
  X,
  Zap,
  ShoppingBag,
  Settings2,
  Image as ImageIcon,
  Video,
  Mic,
  FileUp,
  Menu,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Conversation, Message, QuickReply, CatalogProduct } from '@/lib/types'
import { uploadMedia } from '@/lib/api'
import { ClientProfileCard } from '@/components/dashboard/client_profile_card'
import { QuickReplyMenu } from '@/components/chat/quick-reply-menu'
import { QuickReplyManager } from '@/components/chat/quick-reply-manager'
import { CatalogPanel } from '@/components/chat/catalog-panel'
import { MediaMessage } from '@/components/chat/media-message'

// ── Ключи localStorage ─────────────────────────────────────────────
const QUICK_REPLIES_KEY = 'crm_quick_replies'
const CATALOG_KEY = 'crm_catalog_products'

// ── Загрузка/сохранение из localStorage ─────────────────────────────
function loadQuickReplies(): QuickReply[] {
  if (typeof window === 'undefined') return getDefaultQuickReplies()
  try {
    const saved = localStorage.getItem(QUICK_REPLIES_KEY)
    if (saved) return JSON.parse(saved)
  } catch {}
  return getDefaultQuickReplies()
}

function saveQuickReplies(replies: QuickReply[]) {
  localStorage.setItem(QUICK_REPLIES_KEY, JSON.stringify(replies))
}

function loadCatalogProducts(): CatalogProduct[] {
  if (typeof window === 'undefined') return []
  try {
    const saved = localStorage.getItem(CATALOG_KEY)
    if (saved) return JSON.parse(saved)
  } catch {}
  return []
}

function saveCatalogProducts(products: CatalogProduct[]) {
  localStorage.setItem(CATALOG_KEY, JSON.stringify(products))
}

// ── Дефолтные быстрые ответы ────────────────────────────────────────
function getDefaultQuickReplies(): QuickReply[] {
  return [
    {
      id: 'qr_1',
      shortcode: 'привет',
      title: 'Приветствие',
      content: 'Здравствуйте! 👋 Спасибо за обращение. Чем могу вам помочь?',
      category: 'Основные',
    },
    {
      id: 'qr_2',
      shortcode: 'цена',
      title: 'Запрос цены',
      content: 'Подскажите, пожалуйста, какой именно товар/услуга вас интересует? Я подготовлю для вас актуальные цены.',
      category: 'Продажи',
    },
    {
      id: 'qr_3',
      shortcode: 'спасибо',
      title: 'Благодарность',
      content: 'Спасибо за ваше обращение! Если появятся ещё вопросы — пишите, буду рад(а) помочь! 🙏',
      category: 'Основные',
    },
    {
      id: 'qr_4',
      shortcode: 'доставка',
      title: 'Информация о доставке',
      content: 'Доставка осуществляется по всему Казахстану. Сроки: 1-3 рабочих дня по Алматы, 3-7 дней по регионам. Стоимость зависит от веса и адреса.',
      category: 'Логистика',
    },
    {
      id: 'qr_5',
      shortcode: 'оплата',
      title: 'Способы оплаты',
      content: 'Мы принимаем оплату: переводом (Kaspi/Halyk), наличными при доставке, безналичным расчётом для юр. лиц.',
      category: 'Продажи',
    },
    {
      id: 'qr_6',
      shortcode: 'подождите',
      title: 'Просьба подождать',
      content: 'Один момент, уточню информацию и сообщу вам в ближайшее время. Спасибо за ожидание! ⏳',
      category: 'Основные',
    },
  ]
}

// ── Компонент пузырька сообщения ────────────────────────────────────
function MessageBubble({ message }: { message: Message }) {
  const isOutgoing = message.fromMe
  const time = new Date(message.timestamp).toLocaleTimeString('ru-KZ', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const hasMedia = !!message.mediaUrl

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
        
        {/* Медиа-контент */}
        {hasMedia && <MediaMessage message={message} />}

        {/* Текстовый контент (без медиа или если нет подписи у медиа) */}
        {!hasMedia && message.content && (
          <p className="text-[13px] sm:text-sm whitespace-pre-wrap break-words">{message.content}</p>
        )}
        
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

// ── Props ───────────────────────────────────────────────────────────
interface ChatWindowProps {
  conversation: Conversation
  messages: Message[]
  onSendMessage: (content: string, mediaUrl?: string, mediaType?: 'image' | 'video' | 'audio' | 'document') => void
  onToggleAI: () => void
  loadingMessages?: boolean
}

// ── Главный компонент ───────────────────────────────────────────────
export function ChatWindow({
  conversation,
  messages,
  onSendMessage,
  onToggleAI,
  loadingMessages,
}: ChatWindowProps) {
  const [inputValue, setInputValue] = useState('')
  const [showProfile, setShowProfile] = useState(false)
  const [showSlashMenu, setShowSlashMenu] = useState(false)
  const [showQuickReplyManager, setShowQuickReplyManager] = useState(false)
  const [showCatalog, setShowCatalog] = useState(false)
  const [showAttachMenu, setShowAttachMenu] = useState(false)
  const [quickReplies, setQuickReplies] = useState<QuickReply[]>(() => loadQuickReplies())
  const [catalogProducts, setCatalogProducts] = useState<CatalogProduct[]>(() => loadCatalogProducts())
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  // ── Отправка сообщения ───────────────────────────────────────────
  const handleSend = () => {
    if (!inputValue.trim()) return
    onSendMessage(inputValue.trim())
    setInputValue('')
    setShowSlashMenu(false)
    textareaRef.current?.focus()
  }

  // ── Обработка клавиш ─────────────────────────────────────────────
  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Не перехватываем Enter, когда slash-меню открыто (оно обрабатывает свои клавиши)
    if (showSlashMenu) return

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // ── Обработка ввода (детекция `/`) ───────────────────────────────
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value
    setInputValue(value)

    // Показать меню если первый символ — `/`
    if (value.startsWith('/')) {
      setShowSlashMenu(true)
    } else {
      setShowSlashMenu(false)
    }
  }

  // ── Выбор быстрого ответа ────────────────────────────────────────
  const handleSelectQuickReply = useCallback((reply: QuickReply) => {
    setInputValue(reply.content)
    setShowSlashMenu(false)
    textareaRef.current?.focus()
  }, [])

  // ── Управление быстрыми ответами ─────────────────────────────────
  const handleSaveQuickReplies = useCallback((replies: QuickReply[]) => {
    setQuickReplies(replies)
    saveQuickReplies(replies)
    toast.success('Быстрые ответы сохранены')
  }, [])

  // ── Управление каталогом ─────────────────────────────────────────
  const handleCatalogProductsChange = useCallback((products: CatalogProduct[]) => {
    setCatalogProducts(products)
    saveCatalogProducts(products)
  }, [])

  const handleSendCatalogProduct = useCallback((product: CatalogProduct) => {
    const msg = [
      `📦 *${product.name}*`,
      product.description ? `\n${product.description}` : '',
      `\n💰 Цена: ${new Intl.NumberFormat('ru-RU').format(product.price)} ${product.currency}`,
      product.inStock ? '\n✅ В наличии' : '\n❌ Нет в наличии',
    ].filter(Boolean).join('')

    if (product.imageUrl) {
      onSendMessage(msg, product.imageUrl, 'image')
    } else {
      onSendMessage(msg)
    }
    toast.success(`Товар «${product.name}» отправится сейчас...`)
  }, [onSendMessage])

  // ── Обработка вложений ───────────────────────────────────────────
  const handleFileSelect = useCallback((accept: string) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept
      fileInputRef.current.click()
    }
    setShowAttachMenu(false)
  }, [])

  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const loadingToast = toast.loading(`Загрузка файла «${file.name}»...`)
    
    try {
      // 1. Upload to laravel
      const result = await uploadMedia(file)
      
      // 2. Determine type
      let type: 'image' | 'video' | 'audio' | 'document' = 'document'
      if (file.type.startsWith('image/')) type = 'image'
      else if (file.type.startsWith('video/')) type = 'video'
      else if (file.type.startsWith('audio/')) type = 'audio'

      // 3. Send via websocket
      onSendMessage(inputValue.trim() || file.name, result.internal_url, type)
      setInputValue('')
      
      toast.dismiss(loadingToast)
      toast.success('Файл успешно отправлен')
    } catch (err: any) {
      toast.dismiss(loadingToast)
      toast.error(`Ошибка отправки: ${err.message}`)
    }

    // Сброс инпута для повторного выбора того же файла
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [inputValue, onSendMessage])

  return (
    <TooltipProvider delayDuration={300}>
      <div className="flex-1 flex flex-row h-full min-h-0 bg-[var(--chat-bg)] overflow-hidden">
        {/* Скрытый инпут для файлов */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* ── Основная зона чата ────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col h-full min-h-0 border-r border-border">
          {/* Header */}
          <div className="flex-none h-14 sm:h-16 px-3 sm:px-4 flex items-center justify-between border-b border-border bg-card">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="relative cursor-pointer shrink-0" onClick={() => setShowProfile(!showProfile)}>
                <Avatar className="w-8 h-8 sm:w-10 sm:h-10">
                  <AvatarFallback className={cn(avatarColor, 'text-white font-semibold text-xs sm:text-sm')}>
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div
                  className={cn(
                    'absolute -bottom-0.5 -right-0.5 w-3 h-3 sm:w-4 sm:h-4 rounded-full flex items-center justify-center border-2 border-card',
                    conversation.handledBy === 'ai' ? 'bg-primary' : 'bg-emerald-500'
                  )}
                >
                  {conversation.handledBy === 'ai' ? (
                    <Bot className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-primary-foreground" />
                  ) : (
                    <User className="w-2 h-2 sm:w-2.5 sm:h-2.5 text-white" />
                  )}
                </div>
              </div>
              <div className="cursor-pointer min-w-0" onClick={() => setShowProfile(!showProfile)}>
                <h3 className="font-semibold leading-tight hover:text-primary transition-colors text-[13px] sm:text-base truncate max-w-[150px] sm:max-w-[300px]">
                  {conversation.clientName || conversation.clientPhone}
                </h3>
                <p className="text-[10px] sm:text-xs text-muted-foreground font-mono truncate">
                  {conversation.clientName ? conversation.clientPhone : ''}
                  <span className="ml-1 not-italic font-sans opacity-60">
                    {conversation.handledBy === 'ai' ? '· AI' : '· Менеджер'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1">
              <Button
                variant={showProfile ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setShowProfile(!showProfile)}
                className="gap-2 hidden md:flex"
              >
                <User className="w-4 h-4" />
                Профиль
              </Button>
              <Button
                variant={conversation.handledBy === 'ai' ? 'default' : 'outline'}
                size="sm"
                onClick={onToggleAI}
                className="gap-1 h-8 px-2 sm:px-3 text-[11px] sm:text-sm"
              >
                <ArrowLeftRight className="w-3 h-3 sm:w-4 sm:h-4" />
                {conversation.handledBy === 'ai' ? 'Взять' : 'Передать'}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 sm:h-9 sm:w-9">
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

          {/* ── Input Area ──────────────────────────────────────────────────── */}
          <div className="flex-none p-2 sm:p-4 bg-card border-t border-border">
            <div className="max-w-3xl mx-auto space-y-2">
              {/* Тулбар: быстрые действия */}
              <div className="flex flex-wrap items-center gap-1">
                {/* Каталог */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 gap-1.5 text-[10px] sm:text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setShowCatalog(true)}
                    >
                      <ShoppingBag className="w-3.5 h-3.5 hidden sm:block" />
                      Каталог
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Открыть каталог товаров</TooltipContent>
                </Tooltip>

                {/* Управление быстрыми ответами */}
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 gap-1.5 text-[10px] sm:text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => setShowQuickReplyManager(true)}
                    >
                      <Settings2 className="w-3.5 h-3.5 hidden sm:block" />
                      Быстрые ответы
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Настроить шаблоны быстрых ответов</TooltipContent>
                </Tooltip>

                {/* Подсказка */}
                <div className="ml-auto hidden sm:block">
                  <span className="text-[10px] text-muted-foreground/40 flex items-center gap-1">
                    <Zap className="w-3 h-3" />
                    Введите <kbd className="px-1 py-0.5 rounded bg-muted text-[9px] font-mono mx-0.5">/</kbd> для быстрых ответов
                  </span>
                </div>
              </div>

              {/* Поле ввода */}
              <div className="flex items-end gap-2 relative">
                {/* Кнопка вложений */}
                <DropdownMenu open={showAttachMenu} onOpenChange={setShowAttachMenu}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost" 
                      size="icon" 
                      className="shrink-0"
                    >
                      <Paperclip className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" side="top" className="w-48">
                    <DropdownMenuItem onClick={() => handleFileSelect('image/*')} className="gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-violet-500/10 flex items-center justify-center">
                        <ImageIcon className="w-3.5 h-3.5 text-violet-500" />
                      </div>
                      <span>Фото</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleFileSelect('video/*')} className="gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-blue-500/10 flex items-center justify-center">
                        <Video className="w-3.5 h-3.5 text-blue-500" />
                      </div>
                      <span>Видео</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleFileSelect('audio/*')} className="gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-emerald-500/10 flex items-center justify-center">
                        <Mic className="w-3.5 h-3.5 text-emerald-500" />
                      </div>
                      <span>Аудио</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleFileSelect('*/*')} className="gap-2.5">
                      <div className="w-7 h-7 rounded-md bg-orange-500/10 flex items-center justify-center">
                        <FileUp className="w-3.5 h-3.5 text-orange-500" />
                      </div>
                      <span>Документ</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>

                <div className="flex-1 relative">
                  {/* Slash Menu popup */}
                  <QuickReplyMenu
                    isOpen={showSlashMenu}
                    searchQuery={inputValue}
                    quickReplies={quickReplies}
                    onSelect={handleSelectQuickReply}
                    onClose={() => {
                      setShowSlashMenu(false)
                      setInputValue('')
                    }}
                  />

                  <Textarea
                    ref={textareaRef}
                    value={inputValue}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Сообщение или / для списка..."
                    className="min-h-[40px] max-h-32 resize-none pr-12 text-[13px] sm:text-sm py-2.5"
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
        </div>

        {/* ── Profile Sidebar ──────────────────────────────────────────────── */}
        {showProfile && (
          <div className="absolute right-0 top-0 bottom-0 z-20 w-[300px] sm:relative sm:w-[400px] lg:w-[450px] border-l border-border bg-background overflow-hidden flex flex-col animate-in slide-in-from-right duration-300 shadow-2xl sm:shadow-none">
             <div className="p-3 sm:p-4 flex items-center justify-between border-b border-border bg-card">
                <h4 className="font-bold flex items-center gap-2 text-sm sm:text-base">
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

        {/* ── Модалки и панели ──────────────────────────────────────────── */}
        <QuickReplyManager
          open={showQuickReplyManager}
          onOpenChange={setShowQuickReplyManager}
          quickReplies={quickReplies}
          onSave={handleSaveQuickReplies}
        />

        <CatalogPanel
          open={showCatalog}
          onOpenChange={setShowCatalog}
          products={catalogProducts}
          onProductsChange={handleCatalogProductsChange}
          onSendProduct={handleSendCatalogProduct}
        />
      </div>
    </TooltipProvider>
  )
}
