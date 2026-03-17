'use client'

import { useState, useEffect } from 'react'
import { ChatSidebar } from '@/components/chat/chat-sidebar'
import { ChatWindow } from '@/components/chat/chat-window'
import { EmptyChatState } from '@/components/chat/empty-chat-state'
import { conversations, messages as allMessages, aiAgents, users } from '@/lib/data'
import type { Conversation, Message } from '@/lib/types'

export default function ChatPage() {
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null)
  const [conversationsList, setConversationsList] = useState<Conversation[]>(conversations)
  const [messagesList, setMessagesList] = useState<Message[]>(allMessages)

  // Select first conversation by default
  useEffect(() => {
    if (conversationsList.length > 0 && !selectedConversation) {
      setSelectedConversation(conversationsList[0])
    }
  }, [conversationsList, selectedConversation])

  const handleSelectConversation = (conv: Conversation) => {
    setSelectedConversation(conv)
    // Mark as read
    setConversationsList(prev =>
      prev.map(c => c.id === conv.id ? { ...c, unreadCount: 0 } : c)
    )
  }

  const handleSendMessage = (content: string) => {
    if (!selectedConversation) return

    const newMessage: Message = {
      id: `msg_${Date.now()}`,
      conversationId: selectedConversation.id,
      content,
      fromMe: true,
      sender: selectedConversation.handledBy === 'ai' ? 'ai' : 'manager',
      senderName: selectedConversation.handledBy === 'ai'
        ? aiAgents.find(a => a.id === selectedConversation.currentAgentId)?.name
        : users.find(u => u.id === selectedConversation.assignedManagerId)?.name,
      agentId: selectedConversation.handledBy === 'ai' ? selectedConversation.currentAgentId : undefined,
      agentName: selectedConversation.handledBy === 'ai'
        ? aiAgents.find(a => a.id === selectedConversation.currentAgentId)?.name
        : undefined,
      timestamp: new Date().toISOString(),
      status: 'sent',
    }

    setMessagesList(prev => [...prev, newMessage])
    setConversationsList(prev =>
      prev.map(c =>
        c.id === selectedConversation.id
          ? { ...c, lastMessage: content, lastMessageAt: new Date().toISOString() }
          : c
      )
    )
  }

  const handleToggleAI = () => {
    if (!selectedConversation) return

    const newHandledBy = selectedConversation.handledBy === 'ai' ? 'manager' : 'ai'
    
    setSelectedConversation({
      ...selectedConversation,
      handledBy: newHandledBy,
      currentAgentId: newHandledBy === 'ai' ? 'agent_1' : undefined,
      assignedManagerId: newHandledBy === 'manager' ? 'user_2' : undefined,
    })
    
    setConversationsList(prev =>
      prev.map(c =>
        c.id === selectedConversation.id
          ? {
              ...c,
              handledBy: newHandledBy,
              currentAgentId: newHandledBy === 'ai' ? 'agent_1' : undefined,
              assignedManagerId: newHandledBy === 'manager' ? 'user_2' : undefined,
            }
          : c
      )
    )
  }

  const conversationMessages = selectedConversation
    ? messagesList.filter(m => m.conversationId === selectedConversation.id)
    : []

  return (
    <div className="flex h-full">
      {/* Sidebar with conversations list */}
      <ChatSidebar
        conversations={conversationsList}
        selectedId={selectedConversation?.id}
        onSelect={handleSelectConversation}
      />

      {/* Chat window */}
      {selectedConversation ? (
        <ChatWindow
          conversation={selectedConversation}
          messages={conversationMessages}
          onSendMessage={handleSendMessage}
          onToggleAI={handleToggleAI}
        />
      ) : (
        <EmptyChatState />
      )}
    </div>
  )
}
