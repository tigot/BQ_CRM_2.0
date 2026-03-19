'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { ChatSidebar } from '@/components/chat/chat-sidebar'
import { ChatWindow } from '@/components/chat/chat-window'
import { EmptyChatState } from '@/components/chat/empty-chat-state'
import { conversations as convApi, auth } from '@/lib/api'
import type { Conversation, Message } from '@/lib/types'
import { toast } from 'sonner'

export default function ChatPage() {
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
  const fetchConversations = useCallback(async () => {
    try {
      const res = await convApi.list()
      const list: Conversation[] = Array.isArray(res)
        ? res
        : (res as { data: Conversation[] }).data ?? []

      setConversationsList(list)

      // Автовыбор первого если ничего не выбрано
      if (!selectedIdRef.current && list.length > 0) {
        const firstConv = list[0]
        setSelectedConversation(firstConv)
        // Автоматически помечаем первый подгруженный чат как прочитанный
        if (firstConv.unreadCount > 0) {
          convApi.markAsRead(firstConv.id).catch(() => {})
          setConversationsList(prev => 
            prev.map(c => c.id === firstConv.id ? { ...c, unreadCount: 0 } : c)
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
      setLoadingConvs(false)
    }
  }, [])

  // Polling разговоров каждые 5с
  useEffect(() => {
    fetchConversations()
    const id = setInterval(fetchConversations, 5000)
    return () => clearInterval(id)
  }, [fetchConversations])

  // ── Загрузка сообщений выбранного разговора ────────────────────────────────
  const fetchMessages = useCallback(async (convId: string) => {
    try {
      const res = await convApi.messages(convId)
      const msgs: Message[] = Array.isArray(res)
        ? res
        : (res as { data: Message[] }).data ?? []
      // Сортируем по времени ASC
      // msgs.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      // Смешиваем с локальными (оптимистичными), которых еще нет в ответе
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

  // Polling сообщений каждые 3с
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
    // Пометить как прочитанное
    try {
      await convApi.markAsRead(conv.id)
      setConversationsList((prev) =>
        prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
      )
    } catch {
      // тихо
    }
  }, [])

  // ── Отправка сообщения ─────────────────────────────────────────────────────
  const handleSendMessage = useCallback(async (content: string) => {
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
    }
    setMessagesList((prev) => [...prev, optimistic])
    setConversationsList((prev) =>
      prev.map((c) =>
        c.id === selectedConversation.id
          ? { ...c, lastMessage: content, lastMessageAt: new Date().toISOString() }
          : c
      )
    )

    try {
      const res = await convApi.sendMessage(selectedConversation.id, content)
      const saved: Message = (res as any).data ?? res
      // Заменяем оптимистичное на реальное
      setMessagesList((prev) =>
        prev.map((m) => (m.id === optimistic.id ? { ...saved } : m))
      )
    } catch (err: any) {
      console.error('SendMessage failed:', err)
      toast.error(`Ошибка при отправке: ${err.message}`)
      // Помечаем оптимистичное сообщение как ошибочное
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
        // Взять себе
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
        // Передать AI
        await convApi.handOffToAI(selectedConversation.id)
        const updated: Conversation = { 
          ...selectedConversation, 
          handledBy: 'ai', 
          assignedManagerId: undefined,
          // В реальном приложении здесь должен быть ID агента, 
          // но handOffToAI на бэкенде сам найдет подходящего если не передано.
          // Для UI просто ставим статус 'ai'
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
