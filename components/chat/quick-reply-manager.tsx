'use client'

import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Plus,
  Trash2,
  Pencil,
  Zap,
  Save,
  X,
  MessageSquareText,
  Hash,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { QuickReply } from '@/lib/types'

interface QuickReplyManagerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  quickReplies: QuickReply[]
  onSave: (replies: QuickReply[]) => void
}

export function QuickReplyManager({
  open,
  onOpenChange,
  quickReplies,
  onSave,
}: QuickReplyManagerProps) {
  const [replies, setReplies] = useState<QuickReply[]>(quickReplies)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    shortcode: '',
    title: '',
    content: '',
    category: '',
  })

  // Синхронизация при открытии
  React.useEffect(() => {
    if (open) setReplies(quickReplies)
  }, [open, quickReplies])

  const resetForm = () => {
    setForm({ shortcode: '', title: '', content: '', category: '' })
    setEditingId(null)
  }

  const handleAdd = () => {
    if (!form.shortcode.trim() || !form.content.trim()) return

    if (editingId) {
      setReplies((prev) =>
        prev.map((r) =>
          r.id === editingId
            ? { ...r, ...form }
            : r
        )
      )
    } else {
      const newReply: QuickReply = {
        id: `qr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        shortcode: form.shortcode.replace(/^\//, '').trim(),
        title: form.title.trim() || form.shortcode.trim(),
        content: form.content.trim(),
        category: form.category.trim() || undefined,
      }
      setReplies((prev) => [...prev, newReply])
    }
    resetForm()
  }

  const handleEdit = (reply: QuickReply) => {
    setEditingId(reply.id)
    setForm({
      shortcode: reply.shortcode,
      title: reply.title,
      content: reply.content,
      category: reply.category || '',
    })
  }

  const handleDelete = (id: string) => {
    setReplies((prev) => prev.filter((r) => r.id !== id))
    if (editingId === id) resetForm()
  }

  const handleSave = () => {
    onSave(replies)
    onOpenChange(false)
  }

  const categories = [...new Set(replies.map((r) => r.category).filter(Boolean))]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border/50">
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary" />
            </div>
            Быстрые ответы
          </DialogTitle>
          <DialogDescription>
            Создайте шаблоны ответов для мгновенной отправки через /команду
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col max-h-[500px]">
          {/* Форма добавления */}
          <div className="px-6 py-4 bg-muted/30 border-b border-border/30 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Шорткод</label>
                <div className="relative">
                  <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground/40" />
                  <Input
                    placeholder="приветствие"
                    value={form.shortcode}
                    onChange={(e) => setForm({ ...form, shortcode: e.target.value.replace(/\s/g, '_') })}
                    className="pl-8 h-9 text-sm font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Название</label>
                <Input
                  placeholder="Приветствие клиента"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">Текст ответа</label>
              <Textarea
                placeholder="Здравствуйте! Рады видеть вас. Чем могу помочь?"
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                className="min-h-[60px] text-sm resize-none"
                rows={2}
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Категория (опционально)</label>
                <Input
                  placeholder="Продажи"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="h-9 text-sm"
                />
              </div>
              <Button
                onClick={handleAdd}
                disabled={!form.shortcode.trim() || !form.content.trim()}
                size="sm"
                className="self-end gap-1.5"
              >
                {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                {editingId ? 'Обновить' : 'Добавить'}
              </Button>
              {editingId && (
                <Button variant="ghost" size="sm" onClick={resetForm} className="self-end">
                  <X className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>

          {/* Список */}
          <ScrollArea className="flex-1 max-h-[280px]">
            <div className="p-3 space-y-1">
              {replies.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <MessageSquareText className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>Нет быстрых ответов</p>
                  <p className="text-xs mt-1 opacity-60">Добавьте первый шаблон выше</p>
                </div>
              ) : (
                replies.map((reply) => (
                  <div
                    key={reply.id}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border border-transparent transition-all',
                      'hover:bg-accent/30 hover:border-border/50 group',
                      editingId === reply.id && 'bg-primary/5 border-primary/20'
                    )}
                  >
                    <div className="shrink-0 w-8 h-8 rounded-md bg-muted flex items-center justify-center mt-0.5">
                      <MessageSquareText className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{reply.title}</span>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-mono">
                          /{reply.shortcode}
                        </Badge>
                        {reply.category && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">
                            {reply.category}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{reply.content}</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(reply)}>
                        <Pencil className="w-3 h-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive"
                        onClick={() => handleDelete(reply.id)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-border/50 bg-muted/20">
          <div className="flex items-center justify-between w-full">
            <span className="text-xs text-muted-foreground">
              {replies.length} {replies.length === 1 ? 'ответ' : replies.length < 5 ? 'ответа' : 'ответов'}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Отмена
              </Button>
              <Button onClick={handleSave}>
                Сохранить
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
