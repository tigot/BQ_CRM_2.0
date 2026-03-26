'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Bot,
  Plus,
  Settings,
  Play,
  Pause,
  Trash2,
  Sparkles,
  MessageSquare,
  Database,
  Zap,
  Edit,
  Copy,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { agents as agentsApi, whatsapp as whatsappApi } from '@/lib/api'
import type { AIAgent, WhatsAppAccount } from '@/lib/types'
import { useToast } from '@/components/ui/use-toast'
import { Loader2 } from 'lucide-react'

export default function AgentsPage() {
  const [agents, setAgents] = useState<AIAgent[]>([])
  const [whatsappAccounts, setWhatsappAccounts] = useState<WhatsAppAccount[]>([])
  const [selectedAgent, setSelectedAgent] = useState<AIAgent | null>(null)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isProcessing, setIsProcessing] = useState<string | null>(null)
  const { toast } = useToast()

  // ── Загрузка данных ────────────────────────────────────────────────────────
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const [agentsRes, whatsappRes] = await Promise.all([
        agentsApi.list(),
        whatsappApi.list()
      ])
      
      const agentsList = Array.isArray(agentsRes) ? agentsRes : (agentsRes as any).data || []
      const whatsappList = Array.isArray(whatsappRes) ? whatsappRes : (whatsappRes as any).data || []
      
      setAgents(agentsList)
      setWhatsappAccounts(whatsappList)
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Ошибка загрузки",
        description: "Не удалось загрузить данные агентов"
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // ── Действия ────────────────────────────────────────────────────────────────
  const handleToggleActive = async (agentId: string) => {
    setIsProcessing(agentId)
    try {
      await agentsApi.toggle(agentId)
      setAgents(prev => prev.map(agent =>
        agent.id === agentId
          ? { ...agent, isActive: !agent.isActive }
          : agent
      ))
      toast({ title: "Статус обновлен" })
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: "Не удалось переключить статус агента"
      })
    } finally {
      setIsProcessing(null)
    }
  }

  const handleDelete = async (agentId: string) => {
    if (!confirm('Вы уверены, что хотите удалить этого агента?')) return
    
    setIsProcessing(agentId)
    try {
      await agentsApi.delete(agentId)
      setAgents(prev => prev.filter(agent => agent.id !== agentId))
      if (selectedAgent?.id === agentId) {
        setSelectedAgent(null)
      }
      toast({ title: "Агент удален" })
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: "Не удалось удалить агента"
      })
    } finally {
      setIsProcessing(null)
    }
  }

  const handleDuplicate = async (agent: AIAgent) => {
    setIsProcessing(agent.id)
    try {
      const data = {
        name: `${agent.name} (копия)`,
        description: agent.description,
        role: agent.role,
        system_prompt: agent.systemPrompt,
        knowledge_base: agent.knowledgeBase,
        triggers: agent.triggers,
        is_active: false, // Копия по умолчанию выключена
        assigned_whatsapp_ids: [],
        response_delay: agent.responseDelay,
      }
      const res = await agentsApi.create(data as any)
      const newAgent = (res as any).data || res
      setAgents([...agents, newAgent])
      toast({ title: "Копия создана" })
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: "Не удалось дублировать агента"
      })
    } finally {
      setIsProcessing(null)
    }
  }

  const roleIcons: Record<string, typeof Bot> = {
    banquet_manager: Sparkles,
    booking_manager: MessageSquare,
    support_manager: Zap,
  }

  const roleColors: Record<string, string> = {
    banquet_manager: 'bg-purple-500/10 text-purple-600 border-purple-200',
    booking_manager: 'bg-blue-500/10 text-blue-600 border-blue-200',
    support_manager: 'bg-amber-500/10 text-amber-600 border-amber-200',
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="AI агенты" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Управление AI агентами</h2>
            <p className="text-muted-foreground">
              Настройте агентов для автоматического общения с клиентами
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Создать агента
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Новый AI агент</DialogTitle>
                <DialogDescription>
                  Создайте нового агента для автоматизации общения
                </DialogDescription>
              </DialogHeader>
              <CreateAgentForm
                onCancel={() => setIsCreateDialogOpen(false)}
                onCreate={async (agentData) => {
                  try {
                    // Трансформируем ключи для бэкенда
                    const payload = {
                      name: agentData.name,
                      description: agentData.description,
                      role: agentData.role,
                      system_prompt: agentData.systemPrompt,
                      knowledge_base: agentData.knowledgeBase,
                      triggers: agentData.triggers,
                      is_active: agentData.isActive,
                      assigned_whatsapp_ids: agentData.assignedWhatsAppIds,
                      response_delay: agentData.responseDelay,
                      model: agentData.model || 'gemini-2.5-flash',
                    }
                    const res = await agentsApi.create(payload as any)
                    const newAgent = (res as any).data || res
                    setAgents([...agents, newAgent])
                    setIsCreateDialogOpen(false)
                    toast({ title: "Агент создан" })
                  } catch (err) {
                    toast({
                      variant: "destructive",
                      title: "Ошибка создания",
                      description: "Убедитесь, что все поля заполнены корректно"
                    })
                  }
                }}
              />
            </DialogContent>
          </Dialog>
        </div>

        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
            <p className="text-muted-foreground">Загрузка агентов...</p>
          </div>
        )}

        {!isLoading && (
        <>
        {/* Agents grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
          {agents.map((agent) => {
            const RoleIcon = roleIcons[agent.role] || Bot
            const roleColor = roleColors[agent.role] || 'bg-muted text-muted-foreground'
            const assignedWA = whatsappAccounts.filter(wa => 
              agent.assignedWhatsAppIds.includes(wa.id)
            )

            return (
              <Card key={agent.id} className={cn(
                'transition-all',
                !agent.isActive && 'opacity-60'
              )}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 min-w-0 pr-2">
                      <div className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
                        roleColor
                      )}>
                        <RoleIcon className="w-6 h-6 shrink-0" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <CardTitle className="text-sm sm:text-base leading-tight break-words">{agent.name}</CardTitle>
                          <Badge variant="outline" className="text-[9px] sm:text-[10px] font-mono opacity-50 shrink-0">ID: {agent.id}</Badge>
                        </div>
                        <CardDescription className="text-[10px] sm:text-xs leading-tight line-clamp-2">
                          {agent.description}
                        </CardDescription>
                      </div>
                    </div>
                    <Switch
                      checked={agent.isActive}
                      disabled={isProcessing === agent.id}
                      onCheckedChange={() => handleToggleActive(agent.id)}
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Triggers */}
                  <div className="mb-3">
                    <p className="text-xs text-muted-foreground mb-1.5">Триггеры:</p>
                    <div className="flex flex-wrap gap-1">
                      {agent.triggers.slice(0, 4).map(trigger => (
                        <Badge key={trigger} variant="secondary" className="text-xs">
                          {trigger}
                        </Badge>
                      ))}
                      {agent.triggers.length > 4 && (
                        <Badge variant="secondary" className="text-xs">
                          +{agent.triggers.length - 4}
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Assigned WhatsApp */}
                  <div className="mb-4">
                    <p className="text-xs text-muted-foreground mb-1.5">WhatsApp номера:</p>
                    <div className="flex flex-wrap gap-1">
                      {assignedWA.length > 0 ? (
                        assignedWA.map(wa => (
                          <Badge key={wa.id} variant="outline" className="text-xs">
                            {wa.name}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">Не назначены</span>
                      )}
                    </div>
                  </div>

                  {/* Status indicator */}
                  <div className="flex items-center gap-2 mb-4 p-2 rounded-lg bg-muted/50">
                    <div className={cn(
                      'w-2 h-2 rounded-full',
                      agent.isActive ? 'bg-green-500' : 'bg-gray-400'
                    )} />
                    <span className="text-xs">
                      {agent.isActive ? 'Активен' : 'Приостановлен'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setSelectedAgent(agent)}
                    >
                      <Settings className="w-4 h-4 mr-1" />
                      Настроить
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDuplicate(agent)}
                      title="Дублировать"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      disabled={isProcessing === agent.id}
                      onClick={() => handleDelete(agent.id)}
                      title="Удалить"
                    >
                      {isProcessing === agent.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {agents.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Bot className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Нет AI агентов</h3>
              <p className="text-muted-foreground mb-4">
                Создайте первого агента для автоматизации общения
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Создать агента
              </Button>
            </CardContent>
          </Card>
        )}
        </>
        )}
      </div>

      {/* Agent Settings Sheet */}
      <Sheet open={!!selectedAgent} onOpenChange={() => setSelectedAgent(null)}>
        <SheetContent className="w-full sm:max-w-2xl lg:max-w-3xl overflow-y-auto p-0 flex flex-col border-l border-border/50">
          <div className="p-6 border-b bg-muted/20">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-3 text-xl">
                <Bot className="w-5 h-5 text-primary" />
                Настройки агента {selectedAgent?.name}
                <Badge variant="secondary" className="font-mono text-[10px] bg-primary/10 text-primary">ID: {selectedAgent?.id}</Badge>
              </SheetTitle>
              <SheetDescription>
                Точная калибровка личности, триггеров и базы знаний искусственного интеллекта.
              </SheetDescription>
            </SheetHeader>
          </div>
          <div className="p-6 flex-1 overflow-y-auto">
            {selectedAgent && (
            <AgentSettings
              agent={selectedAgent}
              allAgents={agents} // Передаем всех агентов для справочника
              whatsappAccounts={whatsappAccounts}
              onSave={async (updated) => {
                setIsProcessing(updated.id)
                try {
                  const payload = {
                    name: updated.name,
                    description: updated.description,
                    role: updated.role,
                    system_prompt: updated.systemPrompt,
                    knowledge_base: updated.knowledgeBase,
                    triggers: updated.triggers,
                    is_active: updated.isActive,
                    assigned_whatsapp_ids: updated.assignedWhatsAppIds,
                    response_delay: updated.responseDelay,
                    model: updated.model || 'gemini-2.5-flash',
                  }
                  const res = await agentsApi.update(updated.id, payload as any)
                  const updatedAgent = (res as any).data || res
                  setAgents(prev => prev.map(a => a.id === updatedAgent.id ? updatedAgent : a))
                  setSelectedAgent(null)
                  toast({ title: "Настройки сохранены" })
                } catch (err) {
                  console.error('Save failed:', err)
                  toast({
                    variant: "destructive",
                    title: "Ошибка сохранения",
                    description: "Убедитесь, что все поля заполнены. Ошибка: " + (err as any).message
                  })
                } finally {
                  setIsProcessing(null)
                }
              }}
              onCancel={() => setSelectedAgent(null)}
            />
          )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function CreateAgentForm({
  onCancel,
  onCreate,
}: {
  onCancel: () => void
  onCreate: (agent: AIAgent) => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [role, setRole] = useState('custom')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [triggers, setTriggers] = useState('')

  const handleCreate = () => {
    const agent: AIAgent = {
      id: `agent_${Date.now()}`,
      name,
      description,
      role,
      systemPrompt,
      knowledgeBase: '',
      triggers: triggers.split(',').map(t => t.trim()).filter(Boolean),
      isActive: true,
      assignedWhatsAppIds: [],
      responseDelay: 1500,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    onCreate(agent)
  }

  return (
    <div className="space-y-4 mt-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="name">Название агента</FieldLabel>
          <Input
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Менеджер по бронированию"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="description">Описание</FieldLabel>
          <Input
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Помогает клиентам с бронированием"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="triggers">Триггеры (через запятую)</FieldLabel>
          <Input
            id="triggers"
            value={triggers}
            onChange={(e) => setTriggers(e.target.value)}
            placeholder="бронь, столик, резерв"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="systemPrompt">Системный промпт</FieldLabel>
          <Textarea
            id="systemPrompt"
            value={systemPrompt}
            onChange={(e) => setSystemPrompt(e.target.value)}
            placeholder="Опишите роль и поведение агента..."
            className="min-h-[150px]"
          />
        </Field>
      </FieldGroup>
      <div className="flex justify-end gap-3 pt-4">
        <Button variant="outline" onClick={onCancel}>
          Отмена
        </Button>
        <Button onClick={handleCreate} disabled={!name || !systemPrompt}>
          Создать агента
        </Button>
      </div>
    </div>
  )
}

function AgentSettings({
  agent,
  allAgents = [],
  whatsappAccounts,
  onSave,
  onCancel,
}: {
  agent: AIAgent
  allAgents?: AIAgent[]
  whatsappAccounts: WhatsAppAccount[]
  onSave: (agent: AIAgent) => void
  onCancel: () => void
}) {
  const [editedAgent, setEditedAgent] = useState(agent)

  return (
    <div className="mt-2 text-base">
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-4 p-1 bg-muted/50 rounded-lg mb-6">
          <TabsTrigger value="general" className="flex items-center gap-2 text-xs">
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Основное</span>
          </TabsTrigger>
          <TabsTrigger value="prompt" className="flex items-center gap-2 text-xs">
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Промпт</span>
          </TabsTrigger>
          <TabsTrigger value="knowledge" className="flex items-center gap-2 text-xs">
            <Database className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">База</span>
          </TabsTrigger>
          <TabsTrigger value="whatsapp" className="flex items-center gap-2 text-xs">
            <Bot className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Каналы</span>
          </TabsTrigger>
        </TabsList>

        <div className="p-1">
          <TabsContent value="general" className="space-y-6 mt-0">
            <div className="p-4 bg-muted/20 border border-border/50 rounded-xl space-y-5 shadow-sm">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="edit-name" className="text-muted-foreground">Имя агента</FieldLabel>
                  <Input
                    id="edit-name"
                    value={editedAgent.name || ''}
                    onChange={(e) => setEditedAgent({ ...editedAgent, name: e.target.value })}
                    className="font-medium bg-background"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-description" className="text-muted-foreground">Описание (видимо только вам)</FieldLabel>
                  <Input
                    id="edit-description"
                    value={editedAgent.description || ''}
                    onChange={(e) => setEditedAgent({ ...editedAgent, description: e.target.value })}
                    className="bg-background"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-triggers" className="text-muted-foreground">Триггерные слова (через запятую)</FieldLabel>
                  <Input
                    id="edit-triggers"
                    value={(editedAgent.triggers || []).join(', ')}
                    onChange={(e) => setEditedAgent({
                      ...editedAgent,
                      triggers: e.target.value.split(',').map(t => t.trim()).filter(Boolean),
                    })}
                    placeholder="бронь, отель, цена"
                    className="bg-background"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">Оставьте пустым, если агент должен отвечать на все</p>
                </Field>
              </FieldGroup>
            </div>

            <div className="p-4 bg-muted/20 border border-border/50 rounded-xl space-y-5 shadow-sm">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Технические параметры
              </h4>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="edit-delay" className="text-muted-foreground">Задержка печати (мс)</FieldLabel>
                  <Input
                    id="edit-delay"
                    type="number"
                    value={editedAgent.responseDelay || 1500}
                    onChange={(e) => setEditedAgent({
                      ...editedAgent,
                      responseDelay: parseInt(e.target.value) || 1500,
                    })}
                    className="font-mono bg-background"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">Имитация набора текста (1000мс = 1 секунда)</p>
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-model" className="text-muted-foreground">AI Модель</FieldLabel>
                  <Input
                    id="edit-model"
                    value={editedAgent.model || 'gemini-2.5-flash'}
                    onChange={(e) => setEditedAgent({ ...editedAgent, model: e.target.value })}
                    placeholder="gemini-2.5-flash"
                    className="font-mono text-primary bg-background"
                  />
                </Field>
              </FieldGroup>
            </div>
          </TabsContent>

          <TabsContent value="prompt" className="mt-0 space-y-4">
            <div className="flex flex-col lg:flex-row gap-4 h-full">
              {/* Левая часть: Редактор */}
              <div className="flex-1 p-4 bg-muted/20 border border-border/50 rounded-xl shadow-sm flex flex-col">
                <div className="mb-3">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-primary" />
                    Системный Промпт
                  </h4>
                  <p className="text-xs text-muted-foreground mt-1">Определяет личность и правила поведения ИИ.</p>
                </div>
                <Field className="flex-1">
                  <Textarea
                    id="edit-prompt"
                    value={editedAgent.systemPrompt || ''}
                    onChange={(e) => setEditedAgent({ ...editedAgent, systemPrompt: e.target.value })}
                    className="min-h-[450px] font-mono text-sm leading-relaxed bg-background border-primary/20 focus-visible:ring-primary/50"
                  />
                </Field>
              </div>

              {/* Правая часть: Шпаргалка команд */}
              <div className="w-full lg:w-72 p-4 bg-background border border-border/50 rounded-xl shadow-sm text-xs space-y-4">
                <h5 className="font-bold text-sm border-b pb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Библиотека команд
                </h5>
                <p className="text-[11px] text-muted-foreground leading-tight">
                  Копируйте и вставляйте эти команды в конец промпта, чтобы ИИ мог управлять CRM.
                </p>
                
                <div className="space-y-3">
                  <div className="p-2 bg-muted/30 rounded border border-border/30">
                    <p className="font-semibold text-primary mb-1">Идентификация:</p>
                    <code className="block bg-background p-1 mb-1 rounded text-[10px] select-all">SET_NAME: [Имя]</code>
                    <p className="text-[10px] opacity-70">Записывает имя клиента в CRM.</p>
                  </div>

                  <div className="p-2 bg-muted/30 rounded border border-border/30">
                    <p className="font-semibold text-primary mb-1">Воронка (Статус):</p>
                    <code className="block bg-background p-1 mb-1 rounded text-[10px] select-all">ЭТАП: qualified</code>
                    <p className="text-[10px] opacity-70 italic font-mono">Stages: new, contacted, qualified, negotiation, won, lost</p>
                  </div>

                  <div className="p-2 bg-amber-500/10 rounded border border-amber-200/50">
                    <p className="font-bold text-amber-600 mb-1 flex items-center justify-between">
                      Роутинг (IDs):
                      <span className="text-[10px] font-normal opacity-70">Copy ID to route</span>
                    </p>
                    <div className="space-y-1 mt-2">
                       {allAgents.filter(a => a.id !== agent.id).map(a => (
                         <div key={a.id} className="flex flex-col p-1.5 rounded bg-background border border-border/50 group">
                           <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold truncate">{a.name}</span>
                              <Badge variant="outline" className="text-[9px] font-mono group-hover:bg-primary group-hover:text-white transition-colors cursor-pointer" onClick={() => {
                                navigator.clipboard.writeText(`ROUTE_TO: ${a.id}`);
                              }}>ID: {a.id}</Badge>
                           </div>
                           <span className="text-[9px] text-muted-foreground truncate">{a.description}</span>
                         </div>
                       ))}
                       {allAgents.length <= 1 && <p className="text-[9px] text-muted-foreground italic">Других агентов не найдено</p>}
                    </div>
                  </div>

                  <div className="p-2 bg-muted/30 rounded border border-border/30 text-[10px]">
                    <p className="font-semibold text-red-500 mb-1">Хендовер (Менеджеру):</p>
                    <code className="block bg-background p-1 mb-1 rounded text-[10px] select-all">ПЕРЕДАТЬ</code>
                    <p className="text-[10px] opacity-70 font-medium">Отключает ИИ и зовет человека.</p>
                  </div>

                  <div className="p-2 bg-muted/30 rounded border border-border/30">
                    <p className="font-semibold text-primary mb-1">Заметки в CRM:</p>
                    <code className="block bg-background p-1 mb-1 rounded text-[10px] select-all">ЗАМЕТКА: [Текст]</code>
                    <p className="text-[10px] opacity-70">Добавляет важный факт в карточку.</p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="knowledge" className="mt-0">
            <div className="p-4 bg-muted/20 border border-border/50 rounded-xl shadow-sm">
              <div className="mb-3">
                 <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Database className="w-4 h-4 text-primary" />
                    База знаний (Простой текст)
                 </h4>
                 <p className="text-xs text-muted-foreground mt-1">
                   Впишите сюда цены, список услуг, FAQ или любую другую информацию обычными словами. ИИ будет использовать этот текст, чтобы отвечать клиентам.
                 </p>
              </div>
              <Field>
                <Textarea
                  id="knowledge-text"
                  value={typeof editedAgent.knowledgeBase === 'string' 
                    ? editedAgent.knowledgeBase 
                    : JSON.stringify(editedAgent.knowledgeBase || {}, null, 2)}
                  onChange={(e) => {
                    setEditedAgent({ ...editedAgent, knowledgeBase: e.target.value })
                  }}
                  className="min-h-[400px] font-sans text-sm bg-background border-primary/20 leading-relaxed resize-y focus-visible:ring-primary/50"
                  placeholder="Пример: 
Стоимость домика: 25 000 тг/сутки.
В стоимость входит: завтрак, бассейн, стоянка.
Заезд: 14:00, Выезд: 12:00.
Запрещено привозить своих животных."
                />
              </Field>
            </div>
          </TabsContent>

          <TabsContent value="whatsapp" className="mt-0">
            <div className="p-4 bg-muted/20 border border-border/50 rounded-xl shadow-sm">
              <div className="mb-4">
                 <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Bot className="w-4 h-4 text-primary" />
                    Маршрутизация каналов
                 </h4>
                 <p className="text-xs text-muted-foreground mt-1">
                   Привяжите агента к конкретным номерам WhatsApp. Если агент привязан, он будет отвечать на сообщения, поступающие на эти номера (если триггеры совпадают).
                 </p>
              </div>
              <div className="grid gap-3">
                {whatsappAccounts.length > 0 ? whatsappAccounts.map(wa => (
                  <div key={wa.id} className="flex items-center justify-between p-4 border rounded-xl bg-background shadow-sm hover:border-primary/30 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-semibold text-sm">{wa.name}</span>
                      <span className="text-xs text-muted-foreground font-mono mt-0.5">{wa.phone}</span>
                    </div>
                    <Switch 
                      checked={(editedAgent.assignedWhatsAppIds || []).includes(wa.id)}
                      onCheckedChange={(checked) => {
                        const ids = editedAgent.assignedWhatsAppIds || []
                        if (checked) {
                          setEditedAgent({ ...editedAgent, assignedWhatsAppIds: [...ids, wa.id] })
                        } else {
                          setEditedAgent({ ...editedAgent, assignedWhatsAppIds: ids.filter(id => id !== wa.id) })
                        }
                      }}
                    />
                  </div>
                )) : (
                  <div className="p-6 text-center border border-dashed rounded-xl">
                    <p className="text-sm text-muted-foreground">Нет подключенных номеров WhatsApp</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>

      <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
        <Button variant="outline" onClick={onCancel}>
          Отмена
        </Button>
        <Button onClick={() => onSave({
          ...editedAgent,
          updatedAt: new Date().toISOString(),
        })}>
          Сохранить
        </Button>
      </div>
    </div>
  )
}
