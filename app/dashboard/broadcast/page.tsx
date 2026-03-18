'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { 
  Plus, 
  Play, 
  Pause, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Clock,
  Send,
  Users,
  UserPlus,
  ArrowRight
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
      setItems(bData.data)
      setWaAccounts(waData.data.filter(a => a.status === 'connected'))
      setLeads(lData.data)
      setClients(cData.data)
    } catch (err: any) {
      toast.error('Ошибка загрузки: ' + err.message)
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
    toast.success(`Добавлено ${list.length} номеров из ${type === 'leads' ? 'лидов' : 'клиентов'}`)
  }

  const handleCreate = async () => {
    if (!name || !message || !accountId || !phones) {
      toast.error('Заполните все поля')
      return
    }

    const phoneList = phones.split(/[,\n]/).map(p => p.trim()).filter(p => p.length > 5)

    try {
      await api.create({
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
      toast.error('Ошибка создания: ' + err.message)
    }
  }

  const handleAction = async (id: string, action: 'start' | 'pause' | 'delete') => {
    try {
      if (action === 'delete') {
        if (!confirm('Удалить рассылку?')) return
        await api.delete(id)
        toast.success('Удалено')
      } else {
        await api[action](id)
        toast.success(action === 'start' ? 'Запущено' : 'Приостановлено')
      }
      loadData()
    } catch (err: any) {
      toast.error('Ошибка: ' + err.message)
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-50/30">
      <Header title="Умная рассылка" />
      <div className="flex-1 p-6 overflow-auto">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Кампании по WhatsApp</h2>
            <p className="text-muted-foreground">Безопасная массовая отправка с защитой от бана.</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Новая рассылка
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Создать кампанию</DialogTitle>
                <DialogDescription>
                  Настройте параметры умной рассылки.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Название кампании</Label>
                  <Input placeholder="Акция Мартовские коты" value={name} onChange={e => setName(e.target.value)} />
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
                    <Label>Интервал (сек, мин-макс)</Label>
                    <div className="flex items-center gap-2">
                      <Input type="number" value={minInterval} onChange={e => setMinInterval(e.target.value)} />
                      <span>-</span>
                      <Input type="number" value={maxInterval} onChange={e => setMaxInterval(e.target.value)} />
                    </div>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Текст сообщения (поддерживает рандомизацию)</Label>
                  <Textarea 
                    placeholder="Привет! У нас акция..." 
                    rows={4} 
                    value={message} 
                    onChange={e => setMessage(e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground">Система автоматически добавит уникальные теги к каждому сообщению.</p>
                </div>
                <div className="grid gap-2">
                  <div className="flex items-center justify-between">
                    <Label>Номера телефонов (каждый с новой строки)</Label>
                    <div className="flex gap-2">
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        className="h-7 text-[10px] text-primary" 
                        onClick={() => importFromCRM('leads')}
                      >
                        <UserPlus className="w-3 h-3 mr-1" /> Лиды ({leads.length})
                      </Button>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        className="h-7 text-[10px] text-primary" 
                        onClick={() => importFromCRM('clients')}
                      >
                        <Users className="w-3 h-3 mr-1" /> Клиенты ({clients.length})
                      </Button>
                    </div>
                  </div>
                  <Textarea 
                    placeholder="77001234567&#10;77019876543" 
                    rows={5} 
                    value={phones} 
                    onChange={e => setPhones(e.target.value)}
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Всего введено номеров: {phones.split(/[,\n]/).filter(p => p.trim().length > 5).length}
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Отмена</Button>
                <Button onClick={handleCreate}>Создать как черновик</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6">
          {items.map(item => (
            <Card key={item.id} className="overflow-hidden border-none shadow-sm group">
              <CardHeader className="bg-white border-b flex flex-row items-center justify-between py-4">
                <div className="space-y-1">
                  <CardTitle className="text-lg flex items-center gap-2">
                    {item.name}
                    <Badge variant={
                      item.status === 'processing' ? 'default' : 
                      item.status === 'completed' ? 'secondary' : 'outline'
                    }>
                      {item.status === 'draft' && 'Черновик'}
                      {item.status === 'processing' && 'В процессе'}
                      {item.status === 'completed' && 'Завершено'}
                      {item.status === 'paused' && 'Пауза'}
                    </Badge>
                  </CardTitle>
                  <CardDescription>
                    Аккаунт: {item.whatsappAccount?.name} | {item.minInterval}-{item.maxInterval} сек между сообщениями
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  {item.status !== 'completed' && (
                    <>
                      {item.status === 'processing' ? (
                        <Button size="sm" variant="outline" className="text-amber-600" onClick={() => handleAction(item.id, 'pause')}>
                          <Pause className="w-4 h-4 mr-2" /> Пауза
                        </Button>
                      ) : (
                        <Button size="sm" variant="default" className="bg-green-600 hover:bg-green-700" onClick={() => handleAction(item.id, 'start')}>
                          <Play className="w-4 h-4 mr-2" /> Запустить
                        </Button>
                      )}
                    </>
                  )}
                  <Button size="sm" variant="ghost" className="text-destructive h-8 w-8 p-0" onClick={() => handleAction(item.id, 'delete')}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0 bg-white">
                <div className="grid grid-cols-5 divide-x border-b">
                  <div className="p-4 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold">{item.stats.total}</span>
                    <span className="text-xs text-muted-foreground uppercase">Всего</span>
                  </div>
                  <div className="p-4 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-slate-600">{item.stats.sent}</span>
                    <span className="text-xs text-muted-foreground uppercase">Оправлено</span>
                  </div>
                  <div className="p-4 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold text-rose-500">{item.stats.failed}</span>
                    <span className="text-xs text-muted-foreground uppercase">Ошибки</span>
                  </div>
                  <div className="p-4 flex flex-col items-center justify-center bg-blue-50/30">
                    <span className="text-2xl font-bold text-blue-600">{item.stats.replies}</span>
                    <span className="text-xs text-muted-foreground uppercase">Отклики</span>
                  </div>
                  <div className="p-4 flex flex-col items-center justify-center bg-indigo-50/30">
                    <span className="text-2xl font-bold text-indigo-500">{item.stats.progress}%</span>
                    <span className="text-xs text-muted-foreground uppercase">Прогресс</span>
                  </div>
                </div>
                <div className="p-4 bg-slate-50/50">
                  <Progress value={item.stats.progress} className="h-2 bg-slate-200" />
                </div>
                <div className="px-4 py-3 text-sm text-slate-600 italic">
                   "{(item.message.length > 100 ? item.message.substring(0, 100) + '...' : item.message)}"
                </div>
              </CardContent>
            </Card>
          ))}

          {items.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground bg-white rounded-xl border-2 border-dashed">
              <Send className="w-12 h-12 mb-4 opacity-20" />
              <p>У вас еще нет созданных рассылок</p>
              <Button variant="link" onClick={() => setOpen(true)}>Создать первую кампанию</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
