'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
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
    <div className="flex flex-col h-full">
      <Header title="Журнал звонков" />
      
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">История вызовов</h2>
            <p className="text-muted-foreground">
              {loading ? 'Загрузка...' : `Всего вызовов: ${items.length}`}
            </p>
          </div>
          <Button 
            onClick={handleSync} 
            disabled={syncing}
          >
            {syncing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            {syncing ? 'Синхронизация...' : 'Синхронизировать'}
          </Button>
        </div>

        {/* Поиск */}
        <div className="relative max-w-md mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Поиск по номеру или имени..." 
            className="pl-10"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Дата и время</TableHead>
                    <TableHead>Направление</TableHead>
                    <TableHead>Клиент</TableHead>
                    <TableHead>Менеджер</TableHead>
                    <TableHead>Статус</TableHead>
                    <TableHead>Длительность</TableHead>
                    <TableHead className="text-right">Действие</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredItems.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-48 text-center text-muted-foreground">
                        <Phone className="w-10 h-10 mx-auto mb-3 opacity-10" />
                        <span className="text-sm">Вызовов не обнаружено</span>
                      </TableCell>
                    </TableRow>
                  ) : filteredItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium text-sm">
                        <div className="flex flex-col">
                          <span className="font-semibold">{new Date(item.startedAt).toLocaleDateString('ru-KZ')}</span>
                          <span className="text-xs text-muted-foreground">{new Date(item.startedAt).toLocaleTimeString('ru-KZ', { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {item.direction === 'inbound' ? (
                            <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400"><PhoneIncoming className="w-3.5 h-3.5" /></div>
                          ) : (
                            <div className="p-1.5 rounded-lg bg-primary/10 text-primary"><PhoneOutgoing className="w-3.5 h-3.5" /></div>
                          )}
                          <span className="text-xs font-semibold uppercase tracking-wider">{item.direction === 'inbound' ? 'Входящий' : 'Исходящий'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold">{item.clientName || 'Неизвестно'}</span>
                          <span className="text-xs text-muted-foreground font-mono">{item.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center text-muted-foreground shrink-0"><User className="w-3.5 h-3.5" /></div>
                          <span className="text-xs font-medium truncate max-w-[120px]">{item.managerName || 'Система'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(item.status)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" />
                          {formatDuration(item.duration)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          disabled={!item.recordingUrl}
                          className="h-8 gap-2 text-xs"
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
            </CardContent>
          </Card>
        )}
      </div>

      <Sheet open={!!selectedCall} onOpenChange={() => setSelectedCall(null)}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader className="mb-8">
            <SheetTitle>Запись звонка</SheetTitle>
            <SheetDescription>Прослушивание телефонного разговора Kcell VATS.</SheetDescription>
          </SheetHeader>
          {selectedCall && (
            <div className="space-y-6">
              <div className="p-6 rounded-xl bg-muted/50 border flex flex-col items-center gap-4 text-center">
                 <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Phone className="w-8 h-8" />
                 </div>
                 <div>
                    <p className="text-lg font-bold">{selectedCall.clientName || 'Клиент'}</p>
                    <p className="text-sm text-muted-foreground font-mono">{selectedCall.phone}</p>
                 </div>
                 <Badge variant="outline" className="rounded-full px-4 py-1">{selectedCall.direction === 'inbound' ? 'ВХОДЯЩИЙ' : 'ИСХОДЯЩИЙ'}</Badge>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase text-muted-foreground px-1">Аудиоплеер</p>
                <div className="p-1 rounded-xl bg-muted border">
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
                 <div className="p-4 rounded-xl border">
                    <p className="text-xs text-muted-foreground mb-1">Дата вызова</p>
                    <p className="text-sm font-semibold">{new Date(selectedCall.startedAt).toLocaleDateString('ru-KZ')}</p>
                 </div>
                 <div className="p-4 rounded-xl border">
                    <p className="text-xs text-muted-foreground mb-1">Длительность</p>
                    <p className="text-sm font-semibold">{formatDuration(selectedCall.duration)}</p>
                 </div>
              </div>

              <Button className="w-full" onClick={() => setSelectedCall(null)}>Закрыть</Button>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
