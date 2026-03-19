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
  UserPlus,
  Users,
  ArrowRight,
  Send
} from 'lucide-react'
import { broadcasts as api, whatsapp as waApi, leads as leadsApi, clients as clientsApi } from '@/lib/api'
import { toast } from 'sonner'
import type { Broadcast, WhatsAppAccount, Lead, Client } from '@/lib/types'
import { cn } from '@/lib/utils'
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
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <Header title="Умная рассылка" />
      <div className="flex-1 p-6 overflow-auto">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Кампании WhatsApp</h2>
            <p className="text-muted-foreground text-sm font-medium">Безопасная массовая отправка с защитой от бана.</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Создать кампанию
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] dark:bg-slate-950 dark:border-slate-800">
              <DialogHeader>
                <DialogTitle>Новая рассылка</DialogTitle>
                <DialogDescription>Настройте параметры автоматической отправки сообщений.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="grid gap-2">
                  <Label>Название кампании</Label>
                  <Input 
                    placeholder="Пример: Акция Март" 
                    className="dark:bg-slate-900 dark:border-slate-800"
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="grid gap-2">
                    <Label>WhatsApp Аккаунт</Label>
                    <Select onValueChange={setAccountId}>
                      <SelectTrigger className="dark:bg-slate-900">
                        <SelectValue placeholder="Выберите аккаунт" />
                      </SelectTrigger>
                      <SelectContent className="dark:bg-slate-950">
                        {waAccounts.map(a => (
                          <SelectItem key={a.id} value={a.id}>{a.name} ({a.phone})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Интервалы (сек)</Label>
                    <div className="flex items-center gap-2">
                      <Input type="number" className="dark:bg-slate-900" value={minInterval} onChange={e => setMinInterval(e.target.value)} />
                      <ArrowRight className="w-4 h-4 text-muted-foreground" />
                      <Input type="number" className="dark:bg-slate-900" value={maxInterval} onChange={e => setMaxInterval(e.target.value)} />
                    </div>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Текст сообщения</Label>
                  <Textarea 
                    placeholder="Введите текст..." 
                    className="min-h-[100px] dark:bg-slate-900"
                    value={message} 
                    onChange={e => setMessage(e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground font-medium">Поддерживается Spintax: {"{Привет|Здравствуйте}"}</p>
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
                    placeholder="77001112233&#10;77005556677" 
                    className="min-h-[120px] dark:bg-slate-900 font-mono text-xs"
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

        <div className="grid gap-6">
          {items.map(item => (
            <Card key={item.id} className="dark:bg-slate-950 dark:border-slate-800 shadow-sm border-slate-200/60 overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between border-b dark:border-slate-900/50 py-4 px-6">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <CardTitle className="text-lg font-bold">{item.name}</CardTitle>
                    <Badge variant={
                      item.status === 'processing' ? 'default' : 
                      item.status === 'completed' ? 'secondary' : 
                      item.status === 'paused' ? 'outline' : 'outline'
                    } className="rounded-full px-2 text-[10px] font-bold">
                      {item.status === 'processing' ? 'Активна' : 
                       item.status === 'completed' ? 'Финиш' : 
                       item.status === 'paused' ? 'Пауза' : 'Черновик'}
                    </Badge>
                  </div>
                  <CardDescription className="flex items-center gap-4 text-xs font-medium">
                    <span className="flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-primary" />{item.whatsappAccount?.name}</span>
                    <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{item.minInterval}-{item.maxInterval}с</span>
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {item.status !== 'completed' && (
                    <Button size="sm" variant="ghost" className="h-8 px-3 font-bold text-xs" onClick={() => handleAction(item.id, item.status === 'processing' ? 'pause' : 'start')}>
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
                <div className="grid grid-cols-2 md:grid-cols-5 divide-x dark:divide-slate-900 border-b dark:border-slate-900">
                  <div className="p-4 text-center">
                    <p className="text-2xl font-black">{item.stats.total}</p>
                    <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Всего</p>
                  </div>
                  <div className="p-4 text-center">
                    <p className="text-2xl font-black text-slate-600 dark:text-slate-400">{item.stats.sent}</p>
                    <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Отправлено</p>
                  </div>
                  <div className="p-4 text-center">
                    <p className="text-2xl font-black text-rose-500">{item.stats.failed}</p>
                    <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Ошибка</p>
                  </div>
                  <div className="p-4 text-center bg-blue-50/20 dark:bg-blue-900/10">
                    <p className="text-2xl font-black text-blue-600 dark:text-blue-400">{item.stats.replies}</p>
                    <p className="text-[10px] uppercase font-bold text-blue-500/50 tracking-wider">Ответы</p>
                  </div>
                  <div className="p-4 text-center bg-indigo-50/30 dark:bg-indigo-900/20">
                    <p className="text-2xl font-black text-indigo-500">{item.stats.progress}%</p>
                    <p className="text-[10px] uppercase font-bold text-indigo-500/50 tracking-wider">Прогресс</p>
                  </div>
                </div>
                <Progress value={item.stats.progress} className="h-1 rounded-none bg-slate-100 dark:bg-slate-900" />
                <div className="p-4 px-6 border-t dark:border-slate-900/50">
                  <div className="flex items-start gap-4">
                    <div className="shrink-0 w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
                      <MessageSquare className="w-4 h-4 text-slate-400" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-muted-foreground">Текст рассылки</span>
                      <p className="text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed line-clamp-2 mt-1">
                        "{item.message}"
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {items.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-24 text-muted-foreground bg-slate-50/50 dark:bg-slate-900/30 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800">
              <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-6 text-slate-400">
                <Send className="w-8 h-8 opacity-20" />
              </div>
              <h3 className="text-lg font-bold mb-2">Кампаний не найдено</h3>
              <p className="text-sm font-medium mb-8">Запустите вашу первую интеллектуальную рассылку.</p>
              <Button onClick={() => setOpen(true)} className="px-10 h-11">Создать</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
