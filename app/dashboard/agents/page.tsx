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
        {/* Info card about Gemini */}
        <Card className="mb-6 border-primary/50 bg-primary/5">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div>
                <h4 className="font-medium">Powered by Google Gemini</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  AI агенты используют Google Gemini для генерации ответов. 
                  Каждый агент имеет свою роль, промпт и базу знаний для контекстных ответов.
                  Добавьте переменную окружения GOOGLE_GEMINI_API_KEY для активации.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Agents grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        'w-12 h-12 rounded-xl flex items-center justify-center',
                        roleColor
                      )}>
                        <RoleIcon className="w-6 h-6" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{agent.name}</CardTitle>
                        <CardDescription className="text-xs">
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
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Настройки агента</SheetTitle>
            <SheetDescription>
              Редактируйте параметры и базу знаний агента
            </SheetDescription>
          </SheetHeader>
          {selectedAgent && (
            <AgentSettings
              agent={selectedAgent}
              whatsappAccounts={whatsappAccounts}
              onSave={async (updated) => {
                try {
                  // Трансформируем ключи для бэкенда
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
                  setAgents(agents.map(a => a.id === updatedAgent.id ? updatedAgent : a))
                  setSelectedAgent(null)
                  toast({ title: "Настройки сохранены" })
                } catch (err) {
                  toast({
                    variant: "destructive",
                    title: "Ошибка сохранения",
                    description: "Не удалось обновить данные на сервере"
                  })
                }
              }}
              onCancel={() => setSelectedAgent(null)}
            />
          )}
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
      knowledgeBase: {},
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
  whatsappAccounts,
  onSave,
  onCancel,
}: {
  agent: AIAgent
  whatsappAccounts: WhatsAppAccount[]
  onSave: (agent: AIAgent) => void
  onCancel: () => void
}) {
  const [editedAgent, setEditedAgent] = useState(agent)

  return (
    <div className="mt-6">
      <Tabs defaultValue="general">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">Основное</TabsTrigger>
          <TabsTrigger value="prompt">Промпт</TabsTrigger>
          <TabsTrigger value="knowledge">База знаний</TabsTrigger>
          <TabsTrigger value="whatsapp">Подключения</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4 mt-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="edit-name">Название</FieldLabel>
              <Input
                id="edit-name"
                value={editedAgent.name || ''}
                onChange={(e) => setEditedAgent({ ...editedAgent, name: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-description">Описание</FieldLabel>
              <Input
                id="edit-description"
                value={editedAgent.description || ''}
                onChange={(e) => setEditedAgent({ ...editedAgent, description: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-triggers">Триггеры</FieldLabel>
              <Input
                id="edit-triggers"
                value={(editedAgent.triggers || []).join(', ')}
                onChange={(e) => setEditedAgent({
                  ...editedAgent,
                  triggers: e.target.value.split(',').map(t => t.trim()).filter(Boolean),
                })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-delay">Задержка ответа (мс)</FieldLabel>
              <Input
                id="edit-delay"
                type="number"
                value={editedAgent.responseDelay || 1500}
                onChange={(e) => setEditedAgent({
                  ...editedAgent,
                  responseDelay: parseInt(e.target.value) || 1500,
                })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="edit-model">Модель ИИ</FieldLabel>
              <Input
                id="edit-model"
                value={editedAgent.model || 'gemini-2.5-flash'}
                onChange={(e) => setEditedAgent({ ...editedAgent, model: e.target.value })}
                placeholder="gemini-2.5-flash"
              />
            </Field>
          </FieldGroup>
        </TabsContent>

        <TabsContent value="prompt" className="mt-4">
          <Field>
            <FieldLabel htmlFor="edit-prompt">Системный промпт</FieldLabel>
            <Textarea
              id="edit-prompt"
              value={editedAgent.systemPrompt || ''}
              onChange={(e) => setEditedAgent({ ...editedAgent, systemPrompt: e.target.value })}
              className="min-h-[300px] font-mono text-sm"
            />
          </Field>
          <p className="text-xs text-muted-foreground mt-2">
            Промпт определяет поведение и знания агента. Используйте четкие инструкции.
          </p>
        </TabsContent>

        <TabsContent value="knowledge" className="mt-4">
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              База знаний позволяет добавить структурированные данные, которые агент будет использовать при ответах.
            </p>
            <Field>
              <FieldLabel htmlFor="knowledge-json">Данные (JSON)</FieldLabel>
              <Textarea
                id="knowledge-json"
                value={JSON.stringify(editedAgent.knowledgeBase || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value)
                    setEditedAgent({ ...editedAgent, knowledgeBase: parsed })
                  } catch {
                    // Invalid JSON, ignore
                  }
                }}
                className="min-h-[250px] font-mono text-sm"
              />
            </Field>
          </div>
        </TabsContent>

        <TabsContent value="whatsapp" className="mt-4">
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Выберите WhatsApp аккаунты, на которых будет работать этот агент.
            </p>
            <div className="grid gap-2">
              {whatsappAccounts.map(wa => (
                <div key={wa.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{wa.name}</p>
                    <p className="text-xs text-muted-foreground">{wa.phone}</p>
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
              ))}
            </div>
          </div>
        </TabsContent>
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
