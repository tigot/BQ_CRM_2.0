'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { MessageSquare, AlertCircle, Sparkles, Send, Clock, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/lib/auth-context'
import { feedback as api } from '@/lib/api'
import { cn } from '@/lib/utils'

interface FeedbackEntry {
  id: string
  type: 'bug' | 'feature' | 'suggestion' | 'other'
  content: string
  status: 'new' | 'in_progress' | 'pending_review' | 'resolved' | 'closed'
  user?: {
    name: string
  }
  createdAt: string
}

export default function FeedbackPage() {
  const { user } = useAuth() as any
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([])
  const [type, setType] = useState('bug')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)

  const fetchFeedback = async () => {
    try {
      setFetching(true)
      const response = await api.list()
      const data = Array.isArray(response) ? response : (response as any).data || []
      setFeedbackList(data)
    } catch (error: any) {
      console.error('Error fetching feedback:', error)
      toast.error('Не удалось загрузить список отзывов')
      setFeedbackList([])
    } finally {
      setFetching(false)
    }
  }

  useEffect(() => {
    fetchFeedback()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!content.trim()) return

    setLoading(true)
    try {
      await api.create({ type, content })
      toast.success('Спасибо! Ваш отзыв принят.')
      setContent('')
      fetchFeedback()
    } catch (error: any) {
      toast.error('Ошибка при отправке отзыва')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (id: string, newStatus: string) => {
    try {
      await api.update(id, newStatus)
      toast.success('Статус обновлен')
      fetchFeedback()
    } catch (error: any) {
      toast.error('Ошибка при обновлении статуса')
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'bug': return <AlertCircle className="w-4 h-4 text-rose-500" />
      case 'feature': return <Sparkles className="w-4 h-4 text-amber-500" />
      case 'suggestion': return <MessageSquare className="w-4 h-4 text-blue-500" />
      default: return <MessageSquare className="w-4 h-4 text-slate-500" />
    }
  }

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'bug': return 'Ошибка'
      case 'feature': return 'Идея'
      case 'suggestion': return 'Предложение'
      default: return 'Другое'
    }
  }

  const getStatusBadge = (status: string) => {
    const labels: Record<string, string> = {
      new: 'Новое',
      in_progress: 'В работе',
      pending_review: 'На проверке',
      resolved: 'Решено',
      closed: 'Завершено'
    }
    const colors: Record<string, string> = {
      new: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
      pending_review: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
      resolved: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      closed: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400'
    }
    return (
      <Badge variant="secondary" className={cn("font-semibold border-none rounded-full px-3", colors[status] || 'bg-slate-100')}>
        {labels[status] || status}
      </Badge>
    )
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <Header title="Обратная связь" />
      
      <div className="flex-1 p-6 overflow-hidden flex flex-col gap-6">
        <div className="shrink-0">
          <h2 className="text-2xl font-bold tracking-tight">Отзывы и предложения</h2>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Помогите нам стать лучше, описывая найденные проблемы или идеи.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 overflow-hidden min-h-0">
          {/* Форма отправки */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <Card className="dark:bg-slate-950 dark:border-slate-800 flex flex-col overflow-hidden shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">Новое обращение</CardTitle>
                <CardDescription>Опишите детали вашего вопроса или идеи</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-sm">Тип обращения</Label>
                    <Select value={type} onValueChange={setType}>
                      <SelectTrigger className="dark:bg-slate-900 dark:border-slate-800">
                        <SelectValue placeholder="Выберите категорию" />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-slate-950 dark:border-slate-800">
                        <SelectItem value="bug">Баг / Ошибка</SelectItem>
                        <SelectItem value="feature">Новая функция</SelectItem>
                        <SelectItem value="suggestion">Предложение</SelectItem>
                        <SelectItem value="other">Другое</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm">Описание</Label>
                    <Textarea
                      placeholder="Детально опишите ситуацию..."
                      className="min-h-[150px] dark:bg-slate-900 dark:border-slate-800 resize-none font-medium"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={loading || !content.trim()}
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4 mr-2" />
                    )}
                    Отправить
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Список фидбека */}
          <Card className="lg:col-span-8 dark:bg-slate-950 dark:border-slate-800 flex flex-col overflow-hidden shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between border-b dark:border-slate-900/50">
              <div>
                <CardTitle className="text-lg">История обращений</CardTitle>
                <CardDescription>Статус обработки ваших запросов</CardDescription>
              </div>
              <Badge variant="outline" className="rounded-full px-2 py-0 h-6">
                {feedbackList.length}
              </Badge>
            </CardHeader>
            <CardContent className="flex-1 overflow-hidden p-0">
              <ScrollArea className="h-full">
                {fetching ? (
                  <div className="flex flex-col items-center justify-center p-20 gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                    <p className="text-sm text-muted-foreground font-medium">Загрузка данных...</p>
                  </div>
                ) : feedbackList.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-20 text-center">
                    <div className="w-12 h-12 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center mb-4 text-slate-300">
                      <MessageSquare className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-semibold mb-1">История пуста</h3>
                    <p className="text-xs text-muted-foreground">Поделитесь своим первым отзывом.</p>
                  </div>
                ) : (
                  <div className="divide-y dark:divide-slate-900/50">
                    {feedbackList.map((item) => (
                      <div key={item.id} className="p-6 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-900/20">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                             <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-900 flex items-center justify-center border border-slate-100 dark:border-slate-800">
                                {getTypeIcon(item.type)}
                             </div>
                             <div className="flex flex-col">
                                <span className="text-sm font-bold text-slate-900 dark:text-white leading-none">{getTypeLabel(item.type)}</span>
                                <span className="text-xs text-muted-foreground mt-1">от {item.user?.name || 'Пользователь'}</span>
                             </div>
                          </div>
                          
                          {user && ['admin', 'supervisor'].includes(user.role) ? (
                            <Select value={item.status} onValueChange={(val) => handleStatusUpdate(item.id, val)}>
                              <SelectTrigger className="w-[140px] h-8 text-xs font-semibold dark:bg-slate-900 dark:border-slate-800">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="dark:bg-slate-950 dark:border-slate-800">
                                <SelectItem value="new">Новое</SelectItem>
                                <SelectItem value="in_progress">В работе</SelectItem>
                                <SelectItem value="pending_review">На проверке</SelectItem>
                                <SelectItem value="resolved">Решено</SelectItem>
                                <SelectItem value="closed">Завершено</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            getStatusBadge(item.status)
                          )}
                        </div>
                        <div className="p-4 rounded-xl bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-white/5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                          {item.content}
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground font-medium px-1">
                          <Clock className="w-3.5 h-3.5" />
                          {item.createdAt ? new Date(item.createdAt).toLocaleString('ru-KZ', { 
                            day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' 
                          }) : '—'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
