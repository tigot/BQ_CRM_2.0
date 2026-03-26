'use client'

import React, { useState, useEffect, useRef } from 'react'
import { Zap, MessageSquareText, Hash, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { QuickReply } from '@/lib/types'

interface QuickReplyMenuProps {
  isOpen: boolean
  searchQuery: string
  quickReplies: QuickReply[]
  onSelect: (reply: QuickReply) => void
  onClose: () => void
  anchorRef?: React.RefObject<HTMLElement | null>
}

export function QuickReplyMenu({
  isOpen,
  searchQuery,
  quickReplies,
  onSelect,
  onClose,
  anchorRef,
}: QuickReplyMenuProps) {
  const [selectedIndex, setSelectedIndex] = useState(0)
  const menuRef = useRef<HTMLDivElement>(null)

  // Фильтрация по запросу (без /)
  const query = searchQuery.startsWith('/') ? searchQuery.slice(1).toLowerCase() : searchQuery.toLowerCase()
  const filtered = quickReplies.filter(
    (r) =>
      r.shortcode.toLowerCase().includes(query) ||
      r.title.toLowerCase().includes(query) ||
      r.content.toLowerCase().includes(query)
  )

  // Сброс индекса при изменении фильтра
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  // Навигация клавишами
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setSelectedIndex((i) => (i + 1) % Math.max(filtered.length, 1))
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setSelectedIndex((i) => (i - 1 + filtered.length) % Math.max(filtered.length, 1))
      } else if (e.key === 'Enter' && filtered.length > 0) {
        e.preventDefault()
        e.stopPropagation()
        onSelect(filtered[selectedIndex])
      } else if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [isOpen, filtered, selectedIndex, onSelect, onClose])

  if (!isOpen || filtered.length === 0) return null

  // Группировка по категории
  const grouped = filtered.reduce<Record<string, QuickReply[]>>((acc, r) => {
    const cat = r.category || 'Общие'
    if (!acc[cat]) acc[cat] = []
    acc[cat].push(r)
    return acc
  }, {})

  let globalIndex = -1

  return (
    <div
      ref={menuRef}
      className={cn(
        'absolute bottom-full left-0 right-0 mb-2 z-50',
        'bg-popover/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl',
        'max-h-[320px] overflow-y-auto overflow-x-hidden',
        'animate-in slide-in-from-bottom-3 fade-in-0 duration-200'
      )}
    >
      {/* Заголовок */}
      <div className="sticky top-0 bg-popover/95 backdrop-blur-xl px-3 py-2 border-b border-border/30 flex items-center gap-2">
        <Zap className="w-3.5 h-3.5 text-primary" />
        <span className="text-xs font-medium text-muted-foreground">Быстрые ответы</span>
        {query && (
          <span className="ml-auto text-[10px] text-muted-foreground/60 font-mono">
            /{query}
          </span>
        )}
      </div>

      {/* Список */}
      <div className="p-1">
        {Object.entries(grouped).map(([category, replies]) => (
          <div key={category}>
            {Object.keys(grouped).length > 1 && (
              <div className="px-2 py-1.5 text-[10px] font-semibold text-muted-foreground/50 uppercase tracking-wider">
                {category}
              </div>
            )}
            {replies.map((reply) => {
              globalIndex++
              const idx = globalIndex
              return (
                <button
                  key={reply.id}
                  className={cn(
                    'w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all duration-150',
                    'hover:bg-accent/50',
                    idx === selectedIndex && 'bg-accent text-accent-foreground ring-1 ring-primary/20'
                  )}
                  onClick={() => onSelect(reply)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                >
                  <div className={cn(
                    'shrink-0 w-7 h-7 rounded-md flex items-center justify-center mt-0.5',
                    idx === selectedIndex 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted text-muted-foreground'
                  )}>
                    <MessageSquareText className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm truncate">{reply.title}</span>
                      <span className="text-[10px] font-mono text-primary/60 bg-primary/5 px-1.5 py-0.5 rounded-md shrink-0">
                        /{reply.shortcode}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5 leading-relaxed">
                      {reply.content.length > 80 ? reply.content.slice(0, 80) + '…' : reply.content}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        ))}
      </div>

      {/* Подсказка */}
      <div className="sticky bottom-0 bg-popover/95 backdrop-blur-xl px-3 py-1.5 border-t border-border/30 flex items-center gap-3 text-[10px] text-muted-foreground/50">
        <span>↑↓ навигация</span>
        <span>↵ выбор</span>
        <span>Esc закрыть</span>
      </div>
    </div>
  )
}
