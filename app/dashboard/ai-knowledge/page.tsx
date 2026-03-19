'use client'

import { useState, useEffect } from 'react'
import { aiKnowledge } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Brain, Check, Trash2, Send, Plus, Sparkles, BookOpen } from 'lucide-react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'

export default function AIKnowledgePage() {
  const [memories, setMemories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [newFact, setNewFact] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchKnowledge = async () => {
    try {
      const data = await aiKnowledge.list()
      setMemories(data)
    } catch (error) {
      console.error('Failed to fetch knowledge:', error)
      toast.error('Не удалось загрузить базу знаний')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchKnowledge()
  }, [])

  const handleAddFact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFact.trim()) return

    setSubmitting(true)
    try {
      await aiKnowledge.create({ content: newFact, category: 'manual' })
      setNewFact('')
      fetchKnowledge()
      toast.success('Факт успешно добавлен в базу знаний')
    } catch (error) {
      toast.error('Ошибка при сохранении')
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerify = async (id: number) => {
    try {
      await aiKnowledge.verify(id)
      setMemories(memories.map(m => m.id === id ? { ...m, is_verified: true } : m))
      toast.success('Факт подтвержден')
    } catch (error) {
      toast.error('Ошибка подтверждения')
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Вы уверены?')) return
    try {
      await aiKnowledge.delete(id)
      setMemories(memories.filter(m => m.id !== id))
      toast.success('Удалено')
    } catch (error) {
      toast.error('Ошибка удаления')
    }
  }

  return (
    <div className="p-6 space-y-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">База знаний AI</h1>
          <p className="text-muted-foreground">Управление обучением ИИ и контроль за извлеченными фактами.</p>
        </div>
        <div className="bg-primary/10 p-2 rounded-full">
          <Brain className="w-8 h-8 text-primary animate-pulse" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col: Training & News */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                Обучить ИИ
              </CardTitle>
              <CardDescription>
                Добавьте новости, акции или новые правила. ИИ мгновенно запомнит их.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddFact} className="space-y-4">
                <textarea
                  className="w-full min-h-[120px] p-3 rounded-md bg-background border border-border focus:ring-2 focus:ring-primary outline-none text-sm transition-all"
                  placeholder="Пример: Акция на выходных! Скидка 20% на 7-й сруб при бронировании от 2-х суток."
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                />
                <Button className="w-full gap-2" disabled={submitting || !newFact.trim()}>
                  {submitting ? 'Запоминаю...' : <><Plus className="w-4 h-4" /> Добавить в память</>}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Как это работает?</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-2">
              <p>1. **Авто-обучение**: ИИ читает чаты. Если менеджер отвечает на вопрос фактом, ИИ извлекает его и кладет в "черновики".</p>
              <p>2. **Проверка**: Вы подтверждаете правильность факта здесь, и ИИ начинает использовать его уверенно.</p>
              <p>3. **Приоритет**: Ваши ручные записи имеют высший приоритет.</p>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Knowledge List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Архив знаний
            </h2>
            <Badge variant="outline">{memories.length} фактов</Badge>
          </div>

          <ScrollArea className="h-[calc(100vh-250px)] rounded-md">
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
              </div>
            ) : memories.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-muted-foreground bg-accent/20 rounded-lg border-2 border-dashed">
                <Brain className="w-12 h-12 mb-2 opacity-20" />
                <p>Память ИИ пока пуста. Напишите что-нибудь слева!</p>
              </div>
            ) : (
              <div className="space-y-4 pr-4">
                {memories.map((m) => (
                  <Card key={m.id} className={m.is_verified ? 'border-l-4 border-l-green-500' : 'border-l-4 border-l-yellow-500'}>
                    <CardContent className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant={m.category === 'manual' ? 'default' : 'secondary'} className="text-[10px] uppercase">
                            {m.category}
                          </Badge>
                          {!m.is_verified && (
                            <Badge variant="outline" className="text-[10px] text-yellow-600 border-yellow-600 bg-yellow-50">
                              Черновик
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm leading-relaxed">{m.content}</p>
                        <p className="text-[10px] text-muted-foreground pt-1">
                          Обновлено: {new Date(m.updated_at).toLocaleString('ru-RU')}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!m.is_verified && (
                          <Button 
                            variant="outline" 
                            size="icon" 
                            className="h-8 w-8 text-green-600 hover:bg-green-50"
                            onClick={() => handleVerify(m.id)}
                            title="Подтвердить факт"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(m.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
