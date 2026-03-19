'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { 
  Phone, 
  PhoneIncoming, 
  PhoneOutgoing, 
  RefreshCw,
  Search,
  User,
  Clock,
  Play,
  Loader2
} from 'lucide-react'
import { calls as api, kcell as kcellApi } from '@/lib/api'
import { toast } from 'sonner'
import type { Call } from '@/lib/types'
import { cn } from '@/lib/utils'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

export default function CallsPage() {
  const [items, setItems] = useState<Call[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCall, setSelectedCall] = useState<Call | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await api.list()
      setItems(data.data || [])
    } catch (err: any) {
      toast.error('Ошибка загрузки: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleSync = async () => {
    try {
      setSyncing(true)
      const res = await kcellApi.syncHistory('today')
      toast.success(res.message + ` (${res.synced_count} новых)`)
      loadData()
    } catch (err: any) {
      toast.error('Ошибка синхронизации: ' + err.message)
    } finally {
      setSyncing(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ended': return <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-none rounded-full px-2.5 font-bold uppercase text-[9px] tracking-wider">Завершен</Badge>
      case 'missed': return <Badge variant="secondary" className="bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400 border-none rounded-full px-2.5 font-bold uppercase text-[9px] tracking-wider">Пропущен</Badge>
      case 'active': return <Badge variant="secondary" className="bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-none rounded-full px-2.5 font-bold uppercase text-[9px] tracking-wider animate-pulse">Разговор</Badge>
      default: return <Badge variant="outline" className="rounded-full px-2.5 font-bold uppercase text-[9px] tracking-wider">{status}</Badge>
    }
  }

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '0:00'
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const filteredItems = items.filter(item => 
    item.phone?.includes(searchQuery) || 
    item.clientName?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <Header title="Журнал звонков" />
      
      <div className="flex-1 p-6 overflow-hidden flex flex-col gap-6">
        <div className="flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">История вызовов</h2>
            <p className="text-muted-foreground text-sm font-medium italic">Общий список звонков через Kcell VATS.</p>
          </div>
          <Button 
            onClick={handleSync} 
            disabled={syncing}
            className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-500/10 font-bold"
          >
            {syncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            {syncing ? 'Синхронизация...' : 'Синхронизировать'}
          </Button>
        </div>

        <Card className="flex-1 overflow-hidden flex flex-col dark:bg-slate-950 dark:border-slate-800 shadow-sm border-slate-200/60">
          <CardHeader className="py-4 px-6 border-b dark:border-slate-900/50 flex flex-row items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Поиск по номеру или имени..." 
                className="pl-9 h-10 dark:bg-slate-900 dark:border-slate-800"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-4 text-xs font-bold text-muted-foreground uppercase tracking-widest px-2">
               <span>Всего: {filteredItems.length}</span>
            </div>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-hidden">
            <div className="h-full overflow-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
              <Table>
                <TableHeader className="sticky top-0 bg-background dark:bg-slate-950 z-10 shadow-sm">
                  <TableRow className="border-b dark:border-slate-800 hover:bg-transparent">
                    <TableHead className="w-[180px] font-bold text-[10px] uppercase tracking-[0.2em] h-12">Дата и время</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase tracking-[0.2em] h-12">Направление</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase tracking-[0.2em] h-12">Клиент</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase tracking-[0.2em] h-12">Менеджер</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase tracking-[0.2em] h-12">Статус</TableHead>
                    <TableHead className="font-bold text-[10px] uppercase tracking-[0.2em] h-12">Длительность</TableHead>
                    <TableHead className="text-right font-bold text-[10px] uppercase tracking-[0.2em] h-12">Действие</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-48 text-center text-muted-foreground">
                        <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 opacity-20" />
                        <span className="text-sm font-medium italic">Загрузка данных...</span>
                      </TableCell>
                    </TableRow>
                  ) : filteredItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-48 text-center text-muted-foreground">
                        <Phone className="w-10 h-10 mx-auto mb-3 opacity-10" />
                        <span className="text-sm font-medium italic">Вызовов не обнаружено</span>
                      </TableCell>
                    </TableRow>
                  ) : filteredItems.map((item) => (
                    <TableRow key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors border-b dark:border-slate-900/50">
                      <TableCell className="font-medium text-sm">
                        <div className="flex flex-col">
                          <span className="text-slate-900 dark:text-white font-bold">{new Date(item.startedAt).toLocaleDateString('ru-KZ')}</span>
                          <span className="text-xs text-muted-foreground font-medium">{new Date(item.startedAt).toLocaleTimeString('ru-KZ', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {item.direction === 'inbound' ? (
                            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"><PhoneIncoming className="w-3.5 h-3.5" /></div>
                          ) : (
                            <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400"><PhoneOutgoing className="w-3.5 h-3.5" /></div>
                          )}
                          <span className="text-[10px] font-black uppercase tracking-wider">{item.direction === 'inbound' ? 'Входящий' : 'Исходящий'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{item.clientName || 'Неизвестно'}</span>
                          <span className="text-[11px] text-muted-foreground font-mono font-medium">{item.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400 shrink-0"><User className="w-3.5 h-3.5" /></div>
                          <span className="text-xs font-bold text-slate-600 dark:text-slate-400 truncate max-w-[120px]">{item.managerName || 'Система'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(item.status)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDuration(item.duration)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          disabled={!item.recordingUrl}
                          className="h-8 gap-2 text-[10px] font-black uppercase tracking-wider text-indigo-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/10 rounded-lg px-3"
                          onClick={() => setSelectedCall(item)}
                        >
                          <Play className="w-3.5 h-3.5" />
                          Слушать
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Sheet open={!!selectedCall} onOpenChange={() => setSelectedCall(null)}>
        <SheetContent className="sm:max-w-md dark:bg-slate-950 dark:border-slate-800">
          <SheetHeader className="mb-8">
            <SheetTitle className="text-xl font-bold">Запись звонка</SheetTitle>
            <SheetDescription className="font-medium">Прослушивание телефонного разговора Kcell VATS.</SheetDescription>
          </SheetHeader>
          {selectedCall && (
            <div className="space-y-8">
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-white/5 flex flex-col items-center gap-4 text-center">
                 <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-500 shadow-inner">
                    <Phone className="w-8 h-8" />
                 </div>
                 <div>
                    <p className="text-lg font-bold text-slate-900 dark:text-white">{selectedCall.clientName || 'Клиент'}</p>
                    <p className="text-sm text-muted-foreground font-mono font-medium">{selectedCall.phone}</p>
                 </div>
                 <Badge variant="outline" className="rounded-full px-4 py-1 font-bold uppercase text-[9px] tracking-widest">{selectedCall.direction === 'inbound' ? 'ВХОДЯЩИЙ' : 'ИСХОДЯЩИЙ'}</Badge>
              </div>

              <div className="space-y-3">
                <Label className="text-xs font-black uppercase tracking-widest text-muted-foreground px-1">Аудиоплеер</Label>
                <div className="p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border dark:border-slate-800">
                  <audio 
                    controls 
                    className="w-full h-11"
                    src={selectedCall.recordingUrl}
                    autoPlay
                  >
                    Ваш браузер не поддерживает аудио.
                  </audio>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div className="p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-950 shadow-sm">
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-wider mb-2">Дата вызова</p>
                    <p className="text-sm font-bold">{new Date(selectedCall.startedAt).toLocaleDateString('ru-KZ')}</p>
                 </div>
                 <div className="p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-950 shadow-sm">
                    <p className="text-[9px] font-black text-muted-foreground uppercase tracking-wider mb-2">Длительность</p>
                    <p className="text-sm font-bold">{formatDuration(selectedCall.duration)}</p>
                 </div>
              </div>

              <div className="flex flex-col gap-2 pt-6">
                 <Button className="w-full h-12 font-bold" onClick={() => setSelectedCall(null)}>Закрыть записи</Button>
                 {selectedCall.clientId && (
                   <Button className="w-full h-12" variant="outline">Перейти в карточку</Button>
                 )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
