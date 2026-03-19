'use client'

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react'
import { conversations as convApi } from '@/lib/api'
import { Conversation } from '@/lib/types'
import { useAuth } from './auth-context'

interface ChatContextType {
  conversations: Conversation[]
  totalUnreadCount: number
  loading: boolean
  refreshConversations: () => Promise<void>
  updateConversation: (id: string, data: Partial<Conversation>) => void
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [loading, setLoading] = useState(true)

  const refreshConversations = useCallback(async () => {
    if (!user) return
    try {
      const res = await convApi.list()
      const list: Conversation[] = Array.isArray(res)
        ? res
        : (res as { data: Conversation[] }).data ?? []
      
      setConversations(list)
    } catch (error) {
      console.error('Failed to fetch conversations:', error)
    } finally {
      setLoading(false)
    }
  }, [user])

  const updateConversation = useCallback((id: string, data: Partial<Conversation>) => {
    setConversations(prev => prev.map(c => c.id === id ? { ...c, ...data } : c))
  }, [])

  // Poll every 3 seconds for global unread count
  useEffect(() => {
    if (user) {
      refreshConversations()
      const interval = setInterval(refreshConversations, 3000)
      return () => clearInterval(interval)
    }
  }, [user, refreshConversations])

  const totalUnreadCount = conversations.reduce((acc, conv) => acc + (conv.unreadCount || 0), 0)

  return (
    <ChatContext.Provider value={{ conversations, totalUnreadCount, loading, refreshConversations, updateConversation }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider')
  }
  return context
}
