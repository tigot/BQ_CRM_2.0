'use client'

import { useState, useEffect, useRef } from 'react'
import { aiKnowledge, agents } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Brain, Check, Trash2, Send, Plus, Sparkles, 
  BookOpen, MessageSquare, Search, Filter, 
  Bot, User, Info, Loader2, RefreshCw 
} from 'lucide-react'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { motion, AnimatePresence } from 'framer-motion'

export default function AIKnowledgePage() {
  const [memories, setMemories] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [newFact, setNewFact] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('knowledge')

  // AI Testing state
  const [allAgents, setAllAgents] = useState<any[]>([])
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'bot'; text: string }[]>([])
  const [testInput, setTestInput] = useState('')
  const [isAiThinking, setIsAiThinking] = useState(false)
  const chatScrollRef = useRef<HTMLDivElement>(null)

  const fetchKnowledge = async () => {
    try {
      const data = await aiKnowledge.list()
      setMemories(data)
    } catch (error) {
      toast.error('Не удалось загрузить базу знаний')
    } finally {
      setLoading(false)
    }
  }

  const fetchAgents = async () => {
    try {
      const { data } = await agents.list()
      setAllAgents(data)
      if (data.length > 0) {
        const active = data.find((a: any) => a.is_active)
        setSelectedAgentId(active ? String(active.id) : String(data[0].id))
      }
    } catch (error) {
      console.error('Failed to fetch agents')
    }
  }

  useEffect(() => {
    fetchKnowledge()
    fetchAgents()
  }, [])

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight
    }
  }, [chatMessages])

  const handleAddFact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFact.trim()) return

    setSubmitting(true)
    try {
      await aiKnowledge.create({ content: newFact, category: 'manual' })
      setNewFact('')
      fetchKnowledge()
      toast.success('Факт успешно добавлен в память')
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
      toast.success('Информация подтверждена')
    } catch (error) {
      toast.error('Ошибка подтверждения')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await aiKnowledge.delete(id)
      setMemories(memories.filter(m => m.id !== id))
      toast.success('Факт удален')
    } catch (error) {
      toast.error('Ошибка удаления')
    }
  }

  const handleTestChat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!testInput.trim() || !selectedAgentId || isAiThinking) return

    const userText = testInput.trim()
    setTestInput('')
    setChatMessages(prev => [...prev, { role: 'user', text: userText }])
    setIsAiThinking(true)

    try {
      const res = await agents.test(selectedAgentId, userText)
      setChatMessages(prev => [...prev, { role: 'bot', text: res.response }])
    } catch (err) {
      toast.error('Ошибка связи с ИИ')
    } finally {
      setIsAiThinking(false)
    }
  }

  const filteredMemories = memories.filter(m => 
    m.content.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden">
      {/* Header Section */}
      <div className="flex items-center justify-between p-6 border-b bg-background/50 backdrop-blur-md z-10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl font-bold tracking-tight">Интеллект станции</h1>
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 animate-pulse">
              Live Training
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground max-w-xl">
            Центр управления знаниями. Здесь вы можете обучать ИИ новым фактам и проверять его ответы в реальном времени.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => fetchKnowledge()} className="rounded-full">
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </Button>
          <div className="bg-gradient-to-tr from-primary to-indigo-500 p-2.5 rounded-xl shadow-lg shadow-primary/20">
            <Brain className="w-6 h-6 text-white" />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 h-full gap-0">
          
          {/* LEFT: Knowledge Base Management (8 columns) */}
          <div className="lg:col-span-8 border-r overflow-y-auto p-6 space-y-8 bg-accent/5">
            
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <div className="flex items-center justify-between mb-6">
                <TabsList className="bg-muted/50 p-1">
                  <TabsTrigger value="knowledge" className="gap-2 data-[state=active]:bg-background">
                    <BookOpen className="w-4 h-4" /> База знаний
                  </TabsTrigger>
                  <TabsTrigger value="add" className="gap-2 data-[state=active]:bg-background">
                    <Plus className="w-4 h-4" /> Добавить факт
                  </TabsTrigger>
                </TabsList>

                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input 
                    placeholder="Поиск по фактам..." 
                    className="pl-9 bg-background/50 h-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              <TabsContent value="add" className="m-0 focus-visible:outline-none">
                <Card className="border-primary/20 bg-primary/5 shadow-inner backdrop-blur-sm">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-primary" />
                      Новое знание
                    </CardTitle>
                    <CardDescription>
                      Внесите информацию о новой акции, правилах или особенностях. 
                      ИИ будет учитывать её при ответах клиентам.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <form onSubmit={handleAddFact} className="space-y-4">
                      <textarea
                        className="w-full min-h-[120px] p-4 rounded-xl bg-background border border-border focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm transition-all shadow-sm"
                        placeholder="Например: С 20 по 25 марта у нас праздничная программа! Плов, Наурыз-көже и игры входят в стоимость проживания."
                        value={newFact}
                        onChange={(e) => setNewFact(e.target.value)}
                      />
                      <div className="flex justify-end">
                        <Button className="rounded-full px-8 gap-2 shadow-lg shadow-primary/20" disabled={submitting || !newFact.trim()}>
                          {submitting ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <><Plus className="w-4 h-4" /> Добавить в память</>
                          )}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="knowledge" className="m-0 focus-visible:outline-none space-y-4">
                {loading ? (
                  <div className="space-y-4">
                    {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}
                  </div>
                ) : filteredMemories.length === 0 ? (
                  <div className="flex flex-col items-center justify-center p-20 text-muted-foreground border-2 border-dashed rounded-3xl bg-accent/20">
                    <div className="p-4 bg-background rounded-full mb-4 shadow-sm">
                      <Search className="w-8 h-8 opacity-20" />
                    </div>
                    <p className="font-medium">Ничего не найдено</p>
                    <p className="text-sm">Попробуйте изменить поисковый запрос или добавьте новый факт.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <AnimatePresence mode="popLayout">
                      {filteredMemories.map((m) => (
                        <motion.div
                          key={m.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                        >
                          <Card className={cn(
                            "group hover:border-primary/40 transition-all duration-300 relative overflow-hidden",
                            !m.is_verified && "bg-yellow-500/5 border-yellow-500/20"
                          )}>
                            <CardContent className="p-5">
                              <div className="flex flex-col h-full gap-3">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <Badge 
                                      variant={m.category === 'manual' ? 'default' : 'outline'} 
                                      className="text-[10px] py-0 px-2 h-5 tracking-wider font-bold"
                                    >
                                      {m.category === 'manual' ? 'MANUAL' : 'AUTO'}
                                    </Badge>
                                    {!m.is_verified && (
                                      <Badge variant="outline" className="text-[10px] text-yellow-600 border-yellow-600 bg-yellow-100/50 py-0 px-2 h-5">
                                        ПРОВЕРКА
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                    {!m.is_verified && (
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-7 w-7 text-green-600 hover:bg-green-100/50"
                                        onClick={() => handleVerify(m.id)}
                                      >
                                        <Check className="w-4 h-4" />
                                      </Button>
                                    )}
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-7 w-7 text-destructive hover:bg-destructive/10"
                                      onClick={() => handleDelete(m.id)}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                                <p className="text-sm text-balance leading-relaxed font-medium">
                                  {m.content}
                                </p>
                                <div className="mt-auto pt-2 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground uppercase tracking-widest">
                                  <span>ID: {m.id}</span>
                                  <span>{new Date(m.updated_at).toLocaleDateString('ru-RU')}</span>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </TabsContent>
            </Tabs>

            {/* Info Section */}
            {!loading && (
              <div className="flex items-start gap-4 p-5 rounded-2xl bg-primary/5 border border-primary/10">
                <div className="bg-primary/20 p-2 rounded-lg text-primary">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold mb-1">Как ИИ использует эти данные?</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Каждый подтвержденный факт становится частью "памяти" ассистента. 
                    При каждом вопросе клиента ИИ ищет наиболее релевантную информацию из этой базы
                    и формулирует ответ на её основе. Ручные записи имеют наивысший приоритет.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: AI Tester Chat (4 columns) */}
          <div className="lg:col-span-4 bg-background flex flex-col h-full shadow-2xl">
            <div className="p-4 border-b flex items-center justify-between bg-accent/20">
              <div className="flex items-center gap-2">
                <div className="bg-primary/10 p-2 rounded-lg">
                  <MessageSquare className="w-4 h-4 text-primary" />
                </div>
                <h3 className="font-semibold text-sm">Проверка ИИ</h3>
              </div>
              
              <div className="relative">
                <select 
                  className="text-[11px] bg-background border rounded-md px-2 py-1 outline-none appearance-none pr-6 cursor-pointer hover:border-primary transition-colors h-7"
                  value={selectedAgentId || ''}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                >
                  {allAgents.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Filter className="w-2.5 h-2.5 text-muted-foreground" />
                </div>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4" ref={chatScrollRef}>
              <div className="flex flex-col gap-4 min-h-full">
                {chatMessages.length === 0 && (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8 opacity-40">
                    <Bot className="w-12 h-12 mb-2" />
                    <p className="text-xs">Задайте вопрос, чтобы проверить,<br/>как ИИ усвоил новые факты.</p>
                  </div>
                )}

                {chatMessages.map((msg, idx) => (
                  <div 
                    key={idx}
                    className={cn(
                      "flex gap-2 max-w-[85%]",
                      msg.role === 'user' ? "ml-auto flex-row-reverse" : "mr-auto"
                    )}
                  >
                    <div className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-[10px] font-bold",
                      msg.role === 'user' ? "bg-primary text-white" : "bg-accent text-accent-foreground border"
                    )}>
                      {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div className={cn(
                      "p-3 rounded-2xl text-xs leading-relaxed shadow-sm",
                      msg.role === 'user' ? "bg-primary text-white" : "bg-accent/50 text-foreground border border-border"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                
                {isAiThinking && (
                  <div className="flex gap-2 mr-auto max-w-[85%]">
                    <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center flex-shrink-0 border">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="p-3 rounded-2xl bg-accent/30 text-xs border border-border flex items-center gap-2">
                      <span className="flex gap-1">
                        <span className="w-1 h-1 bg-primary rounded-full animate-bounce delay-75" />
                        <span className="w-1 h-1 bg-primary rounded-full animate-bounce [animation-delay:200ms]" />
                        <span className="w-1 h-1 bg-primary rounded-full animate-bounce [animation-delay:400ms]" />
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="p-4 border-t bg-muted/20">
              <form onSubmit={handleTestChat} className="relative">
                <Input 
                  placeholder="Задать проверочный вопрос..." 
                  value={testInput}
                  onChange={(e) => setTestInput(e.target.value)}
                  disabled={isAiThinking || !selectedAgentId}
                  className="pr-12 rounded-2xl h-11 bg-background"
                />
                <Button 
                  size="icon" 
                  disabled={isAiThinking || !testInput.trim()}
                  className="absolute right-1 top-1 h-9 w-9 rounded-xl shadow-lg"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>
              <p className="text-[10px] text-center mt-3 text-muted-foreground">
                Бот будет отвечать согласно настройкам выбранного агента.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
