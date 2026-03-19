'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { 
  Plus, 
  Trash2, 
  Clock,
  Smartphone,
  MessageSquare,
  Loader2,
  Play,
  Pause,
  ArrowRight,
  Send
} from 'lucide-react'
import { broadcasts as api, whatsapp as waApi, leads as leadsApi, clients as clientsApi } from '@/lib/api'
import { toast } from 'sonner'
import type { Broadcast, WhatsAppAccount, Lead, Client } from '@/lib/types'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function BroadcastPage() {
  const [items, setItems] = useState<Broadcast[]>([])
  const [waAccounts, setWaAccounts] = useState<WhatsAppAccount[]>([])
  const [leads, setLeads] = useState<Lead[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  
  // New Broadcast Form
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [minInterval, setMinInterval] = useState('60')
  const [maxInterval, setMaxInterval] = useState('180')
  const [accountId, setAccountId] = useState('')
  const [phones, setPhones] = useState('')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [bData, waData, lData, cData] = await Promise.all([
        api.list(),
        waApi.list(),
        leadsApi.list({ limit: 1000 }),
        clientsApi.list({ limit: 1000 })
      ])
      
      const bItems = Array.isArray(bData) ? bData : (bData as any).data || []
      const waItems = Array.isArray(waData) ? waData : (waData as any).data || []
      const lItems = Array.isArray(lData) ? lData : (lData as any).data || []
      const cItems = Array.isArray(cData) ? cData : (cData as any).data || []

      setItems(bItems)
      setWaAccounts(waItems.filter((a: WhatsAppAccount) => a.status === 'connected'))
      setLeads(lItems)
      setClients(cItems)
    } catch (err: any) {
      console.error('Error loading broadcast data:', err)
      toast.error('Ошибка загрузки данных')
    } finally {
      setLoading(false)
    }
  }

  const importFromCRM = (type: 'leads' | 'clients') => {
    const list = type === 'leads' ? leads : clients
    const newPhones = list
      .map(item => item.phone)
      .filter(p => !!p)
      .join('\n')
    
    setPhones(prev => prev ? prev + '\n' + newPhones : newPhones)
    toast.success(`Добавлено ${list.length} номеров`)
  }

  const handleCreate = async () => {
    if (!name || !message || !accountId || !phones) {
      toast.error('Заполните все поля')
      return
    }

    const phoneList = phones.split(/[,\n]/).map(p => p.trim()).filter(p => p.length > 5)

    try {
      await (api as any).create({
        name,
        message,
        min_interval: parseInt(minInterval),
        max_interval: parseInt(maxInterval),
        whatsapp_account_id: accountId,
        phones: phoneList
      })
      toast.success('Рассылка создана')
      setOpen(false)
      loadData()
    } catch (err: any) {
      toast.error('Ошибка: ' + err.message)
    }
  }

  const handleAction = async (id: string, action: 'start' | 'pause' | 'delete') => {
    try {
      if (action === 'delete') {
        if (!confirm('Удалить рассылку?')) return
        await (api as any).delete(id)
        toast.success('Удалено')
      } else {
        await (api as any)[action](id)
        toast.success(action === 'start' ? 'Запущено' : 'Приостановлено')
      }
      loadData()
    } catch (err: any) {
      toast.error('Ошибка: ' + err.message)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Умная рассылка" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Кампании WhatsApp</h2>
            <p className="text-muted-foreground">
              {loading ? 'Загрузка...' : `Всего кампаний: ${items.length}`}
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Создать кампанию
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Новая рассылка</DialogTitle>
                <DialogDescription>Настройте параметры автоматической отправки сообщений.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid gap-2">
                  <Label>Название кампании</Label>
                  <Input 
                    placeholder="Пример: Акция Март" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>WhatsApp Аккаунт</Label>
                    <Select onValueChange={setAccountId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Выберите аккаунт" />
                      </SelectTrigger>
                      <SelectContent>
                        {waAccounts.map(a => (
                          <SelectItem key={a.id} value={a.id}>{a.name} ({a.phone})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Интервалы (сек)</Label>
                    <div className="flex items-center gap-2">
                      <Input type="number" value={minInterval} onChange={e => setMinInterval(e.target.value)} />
                      <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                      <Input type="number" value={maxInterval} onChange={e => setMaxInterval(e.target.value)} />
                    </div>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Текст сообщения</Label>
                  <Textarea 
                    placeholder="Введите текст..." 
                    className="min-h-[100px]"
                    value={message} 
                    onChange={e => setMessage(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">Поддерживается Spintax: {"{Привет|Здравствуйте}"}</p>
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label>Номера телефонов</Label>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => importFromCRM('leads')}>+Лиды</Button>
                      <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => importFromCRM('clients')}>+Клиенты</Button>
                    </div>
                  </div>
                  <Textarea 
                    placeholder={"77001112233\n77005556677"} 
                    className="min-h-[120px] font-mono text-xs"
                    value={phones} 
                    onChange={e => setPhones(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
                <Button onClick={handleCreate}>Запустить кампанию</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground border-2 border-dashed rounded-xl">
            <Send className="w-10 h-10 mx-auto mb-3 opacity-10" />
            <h3 className="text-lg font-bold mb-2">Кампаний не найдено</h3>
            <p className="text-sm mb-6">Запустите вашу первую интеллектуальную рассылку.</p>
            <Button onClick={() => setOpen(true)}>Создать</Button>
          </div>
        ) : (
          <div className="grid gap-6">
            {items.map(item => (
              <Card key={item.id} className="overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b py-4 px-6">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <CardTitle className="text-lg">{item.name}</CardTitle>
                      <Badge variant={
                        item.status === 'processing' ? 'default' : 
                        item.status === 'completed' ? 'secondary' : 'outline'
                      } className="rounded-full px-2 text-[10px] font-bold">
                        {item.status === 'processing' ? 'Активна' : 
                         item.status === 'completed' ? 'Финиш' : 
                         item.status === 'paused' ? 'Пауза' : 'Черновик'}
                      </Badge>
                    </div>
                    <CardDescription className="flex items-center gap-4 text-xs">
                      <span className="flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-primary" />{item.whatsappAccount?.name}</span>
                      <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{item.minInterval}-{item.maxInterval}с</span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    {item.status !== 'completed' && (
                      <Button size="sm" variant="ghost" className="h-8 px-3 text-xs" onClick={() => handleAction(item.id, item.status === 'processing' ? 'pause' : 'start')}>
                        {item.status === 'processing' ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
                        {item.status === 'processing' ? 'Пауза' : 'Пуск'}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive" onClick={() => handleAction(item.id, 'delete')}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="grid grid-cols-2 md:grid-cols-5 divide-x border-b">
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold">{item.stats.total}</p>
                      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Всего</p>
                    </div>
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-muted-foreground">{item.stats.sent}</p>
                      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Отправлено</p>
                    </div>
                    <div className="p-4 text-center">
                      <p className="text-2xl font-bold text-rose-500">{item.stats.failed}</p>
                      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Ошибка</p>
                    </div>
                    <div className="p-4 text-center bg-primary/5">
                      <p className="text-2xl font-bold text-primary">{item.stats.replies}</p>
                      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Ответы</p>
                    </div>
                    <div className="p-4 text-center bg-primary/5">
                      <p className="text-2xl font-bold text-primary">{item.stats.progress}%</p>
                      <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Прогресс</p>
                    </div>
                  </div>
                  <Progress value={item.stats.progress} className="h-1 rounded-none" />
                  <div className="p-4 px-6 border-t">
                    <div className="flex items-start gap-4">
                      <div className="shrink-0 w-8 h-8 rounded-lg bg-muted flex items-center justify-center">
                        <MessageSquare className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div>
                        <span className="text-xs font-semibold uppercase text-muted-foreground">Текст рассылки</span>
                        <p className="text-sm leading-relaxed line-clamp-2 mt-1">
                          &quot;{item.message}&quot;
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
