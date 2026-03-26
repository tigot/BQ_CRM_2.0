'use client'

import { useState, useEffect, useCallback, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { ChatSidebar } from '@/components/chat/chat-sidebar'
import { ChatWindow } from '@/components/chat/chat-window'
import { EmptyChatState } from '@/components/chat/empty-chat-state'
import { conversations as convApi, auth } from '@/lib/api'
import type { Conversation, Message } from '@/lib/types'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

function ChatContent() {
  const searchParams = useSearchParams()
  const initPhone = searchParams.get('phone')

  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [conversationsList, setConversationsList] = useState<Conversation[]>([])
  const [messagesList, setMessagesList] = useState<Message[]>([])
  const [loadingConvs, setLoadingConvs] = useState(true)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [currentUser, setCurrentUser] = useState<{ id: string; name: string } | null>(null)

  const selectedIdRef = useRef<string | null>(null)
  selectedIdRef.current = selectedConversation?.id ?? null

  // ── Получить текущего пользователя ─────────────────────────────────────────
  useEffect(() => {
    auth.me().then((u) => setCurrentUser({ id: String(u.id), name: u.name })).catch(() => {})
  }, [])

  // ── Загрузка списка разговоров ─────────────────────────────────────────────
  const fetchConversations = useCallback(async (isInitialLoad = false) => {
    try {
      const res = await convApi.list()
      const list: Conversation[] = Array.isArray(res)
        ? res
        : (res as { data: Conversation[] }).data ?? []

      // Обработка перехода по ?phone=...
      let startConv: Conversation | undefined
      if (isInitialLoad && initPhone) {
        // Ищем чат с этим номером
        startConv = list.find(c => c.clientPhone === initPhone || c.clientPhone.replace(/\D/g, '').includes(initPhone.replace(/\D/g, '')))
        
        if (!startConv) {
           // Если чат не найден, пытаемся создать его на лету
           try {
             const createRes = await convApi.create({ client_phone: initPhone })
             const newConv = (createRes as any).data ?? createRes
             list.unshift(newConv) // добавим в начало
             startConv = newConv
           } catch (e) {
             console.error("Не удалось создать чат с новым номером", e)
           }
        }
      }

      setConversationsList(list)

      // Автовыбор если есть startConv или просто первый
      if (isInitialLoad && !selectedIdRef.current && list.length > 0) {
        const selected = startConv || list[0]
        setSelectedConversation(selected)
        
        // Автоматически помечаем первый подгруженный чат как прочитанный
        if (selected.unreadCount > 0) {
          convApi.markAsRead(selected.id).catch(() => {})
          setConversationsList(prev => 
            prev.map(c => c.id === selected.id ? { ...c, unreadCount: 0 } : c)
          )
        }
      } else if (selectedIdRef.current) {
        // Если чат уже выбран и в нем есть новые сообщения — помечаем как прочитанные
        const currentConv = list.find(c => c.id === selectedIdRef.current)
        if (currentConv && currentConv.unreadCount > 0) {
          convApi.markAsRead(currentConv.id).catch(() => {})
          setConversationsList(prev => 
            prev.map(c => c.id === currentConv.id ? { ...c, unreadCount: 0 } : c)
          )
        }
      }
    } catch {
      // тихо
    } finally {
      if (isInitialLoad) setLoadingConvs(false)
    }
  }, [initPhone])

  // Поллинг разговоров
  useEffect(() => {
    fetchConversations(true)
    const id = setInterval(() => fetchConversations(false), 5000)
    return () => clearInterval(id)
  }, [fetchConversations])

  // ── Загрузка сообщений выбранного разговора ────────────────────────────────
  const fetchMessages = useCallback(async (convId: string) => {
    try {
      const res = await convApi.messages(convId)
      const msgs: Message[] = Array.isArray(res)
        ? res
        : (res as { data: Message[] }).data ?? []
        
      setMessagesList((prev) => {
        const optimistic = prev.filter(m => String(m.id).startsWith('opt_'))
        const ids = new Set(msgs.map(m => String(m.id)))
        const filteredOptimistic = optimistic.filter(m => !ids.has(String(m.id)))
        const merged = [...msgs, ...filteredOptimistic]
        return merged.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      })
    } catch {
      // тихо
    }
  }, [])

  // Поллинг сообщений
  useEffect(() => {
    if (!selectedConversation) {
      setMessagesList([])
      return
    }
    setLoadingMsgs(true)
    fetchMessages(selectedConversation.id).finally(() => setLoadingMsgs(false))

    const id = setInterval(() => {
      if (selectedIdRef.current) fetchMessages(selectedIdRef.current)
    }, 3000)
    return () => clearInterval(id)
  }, [selectedConversation?.id, fetchMessages])

  // ── Выбор разговора ────────────────────────────────────────────────────────
  const handleSelectConversation = useCallback(async (conv: Conversation) => {
    setSelectedConversation(conv)
    if (conv.unreadCount > 0) {
      try {
        await convApi.markAsRead(conv.id)
        setConversationsList((prev) =>
          prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
        )
      } catch {
        // тихо
      }
    }
  }, [])

  // ── Отправка сообщения ─────────────────────────────────────────────────────
  const handleSendMessage = useCallback(async (content: string, mediaUrl?: string, mediaType?: 'image' | 'video' | 'audio' | 'document') => {
    if (!selectedConversation) return

    // Оптимистичное обновление
    const optimistic: Message = {
      id: `opt_${Date.now()}`,
      conversationId: selectedConversation.id,
      content,
      fromMe: true,
      sender: 'manager',
      senderName: currentUser?.name ?? 'Менеджер',
      timestamp: new Date().toISOString(),
      status: 'sent',
      mediaUrl,
      mediaType,
    }
    setMessagesList((prev) => [...prev, optimistic])
    setConversationsList((prev) =>
      prev.map((c) =>
        c.id === selectedConversation.id
          ? { ...c, lastMessage: content || 'Медиа сообщение', lastMessageAt: new Date().toISOString() }
          : c
      )
    )

    try {
      const res = await convApi.sendMessage(selectedConversation.id, content, mediaUrl, mediaType)
      const saved: Message = (res as any).data ?? res
      // Заменяем оптимистичное на реальное
      setMessagesList((prev) =>
        prev.map((m) => (m.id === optimistic.id ? { ...saved } : m))
      )
    } catch (err: any) {
      console.error('SendMessage failed:', err)
      toast.error(`Ошибка при отправке: ${err.message}`)
      setMessagesList((prev) =>
        prev.map((m) => (m.id === optimistic.id ? { ...m, status: 'failed' } : m))
      )
    }
  }, [selectedConversation, currentUser])

  // ── Переключение AI / Менеджер ─────────────────────────────────────────────
  const handleToggleAI = useCallback(async () => {
    if (!selectedConversation) return

    try {
      if (selectedConversation.handledBy === 'ai') {
        if (currentUser) {
          await convApi.assignManager(selectedConversation.id, currentUser.id)
          const updated: Conversation = { 
            ...selectedConversation, 
            handledBy: 'manager', 
            assignedManagerId: currentUser.id, 
            currentAgentId: undefined 
          }
          setSelectedConversation(updated)
          setConversationsList((prev) =>
            prev.map((c) => (c.id === selectedConversation.id ? updated : c))
          )
        }
      } else {
        await convApi.handOffToAI(selectedConversation.id)
        const updated: Conversation = { 
          ...selectedConversation, 
          handledBy: 'ai', 
          assignedManagerId: undefined,
        }
        setSelectedConversation(updated)
        setConversationsList((prev) =>
          prev.map((c) => (c.id === selectedConversation.id ? updated : c))
        )
      }
    } catch (err) {
      console.error('Toggle AI failed:', err)
    }
  }, [selectedConversation, currentUser])

  return (
    <div className="flex flex-1 w-full h-full min-h-0 overflow-hidden bg-background">
      <ChatSidebar
        conversations={conversationsList}
        selectedId={selectedConversation?.id}
        onSelect={handleSelectConversation}
        loading={loadingConvs}
      />

      {selectedConversation ? (
        <ChatWindow
          conversation={selectedConversation}
          messages={messagesList}
          onSendMessage={handleSendMessage}
          onToggleAI={handleToggleAI}
          loadingMessages={loadingMsgs}
        />
      ) : (
        <EmptyChatState />
      )}
    </div>
  )
}

export default function ChatPage() {
  return (
    <Suspense fallback={
       <div className="flex flex-1 items-center justify-center p-12 text-muted-foreground w-full h-full">
         <Loader2 className="w-8 h-8 animate-spin text-primary" />
       </div>
    }>
      <ChatContent />
    </Suspense>
  )
}
