'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableHead, 
  TableRow, 
  TableCell 
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { 
  Phone, 
  PhoneIncoming, 
  PhoneOutgoing, 
  Clock, 
  User, 
  MessageSquare,
  Play, 
  Download, 
  RefreshCw,
  MoreVertical,
  X
} from 'lucide-react'
import { calls as callsApi, kcell as kcellApi } from '@/lib/api'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { Call } from '@/lib/types'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle 
} from '@/components/ui/sheet'
import { ClientProfileCard } from '@/components/dashboard/client_profile_card'

export default function CallsHistoryPage() {
  const [calls, setCalls] = useState<Call[]>([])
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null)

  useEffect(() => {
    loadCalls()
  }, [])

  const loadCalls = async () => {
    try {
      setLoading(true)
      const res = await callsApi.list()
      setCalls(res.data)
    } catch (error) {
      console.error('Ошибка при загрузке истории звонков:', error)
      toast.error('Не удалось загрузить звонки')
    } finally {
      setLoading(false)
    }
  }

  const handleSync = async () => {
    try {
      setSyncing(true)
      const res = await kcellApi.syncHistory('this_week')
      toast.success(res.message || 'Синхронизация завершена')
      await loadCalls()
    } catch (error: any) {
      toast.error('Ошибка синхронизации: ' + error.message)
    } finally {
      setSyncing(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ended': return <Badge variant="secondary" className="bg-green-100 text-green-700">Завершен</Badge>
      case 'missed': return <Badge variant="destructive">Пропущен</Badge>
      case 'rejected': return <Badge variant="outline" className="text-red-500 border-red-200">Отклонен</Badge>
      case 'active': return <Badge className="bg-blue-500 animate-pulse">Активен</Badge>
      default: return <Badge variant="outline">{status}</Badge>
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-50/30">
      <Header title="История звонков" />
      <div className="flex-1 p-6 overflow-auto">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Логи телефонии</h2>
            <p className="text-muted-foreground">История всех входящих и исходящих звонков через CRM.</p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={handleSync} 
              disabled={syncing}
              className="gap-2 border-primary/20 text-primary hover:bg-primary/5"
            >
              <RefreshCw className={cn("w-4 h-4", syncing && "animate-spin")} />
              {syncing ? 'Синхронизация...' : 'Синхронизировать с АТС'}
            </Button>
            <Button variant="outline" onClick={loadCalls}>Обновить список</Button>
          </div>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-100/50">
                <TableRow>
                  <TableHead className="w-[180px]">Дата и время</TableHead>
                  <TableHead>Тип</TableHead>
                  <TableHead>Номер телефона / Имя</TableHead>
                  <TableHead>Длительность</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead>Заметка</TableHead>
                  <TableHead>Менеджер</TableHead>
                  <TableHead className="text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10">Загрузка...</TableCell>
                  </TableRow>
                ) : calls.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">История звонков пуста</TableCell>
                  </TableRow>
                ) : (
                  calls.map((call) => (
                    <TableRow 
                      key={call.id} 
                      className="hover:bg-slate-50/50 cursor-pointer group"
                      onClick={() => setSelectedPhone(call.phone)}
                    >
                      <TableCell className="font-medium">
                        {format(new Date(call.startedAt), 'dd MMM, HH:mm', { locale: ru })}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {call.direction === 'inbound' ? (
                            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                              <PhoneIncoming className="w-4 h-4" />
                            </div>
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                              <PhoneOutgoing className="w-4 h-4" />
                            </div>
                          )}
                          <span className="text-xs uppercase font-bold text-slate-400">
                            {call.direction === 'inbound' ? 'Входящий' : 'Исходящий'}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800 group-hover:text-primary transition-colors">{call.clientName || 'Неизвестный'}</span>
                          <span className="text-xs text-muted-foreground font-mono">{call.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {call.durationFormatted}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(call.status)}
                      </TableCell>
                      <TableCell className="max-w-[200px]">
                        <p className="text-xs text-muted-foreground truncate" title={call.notes || ''}>
                          {call.notes || '—'}
                        </p>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="w-3 h-3 text-slate-400" />
                          <span className="text-sm">{call.managerName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          {call.recordingUrl && (
                            <>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                title="Прослушать"
                                onClick={() => window.open(call.recordingUrl, '_blank')}
                                className="text-primary hover:text-primary hover:bg-primary/10"
                              >
                                <Play className="w-4 h-4" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                title="Скачать"
                                asChild
                              >
                                <a href={call.recordingUrl} download target="_blank" rel="noopener noreferrer">
                                  <Download className="w-4 h-4 text-slate-400" />
                                </a>
                              </Button>
                            </>
                          )}
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Карточка клиента" 
                            onClick={() => setSelectedPhone(call.phone)}
                          >
                            <User className="w-4 h-4 text-slate-400" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Sheet open={!!selectedPhone} onOpenChange={(open) => !open && setSelectedPhone(null)}>
        <SheetContent className="p-0 sm:max-w-[500px] flex flex-col h-full">
          <SheetHeader className="p-4 border-b bg-white">
            <SheetTitle className="flex items-center gap-2">
              <User className="w-5 h-5 text-indigo-600" />
              Профиль звонившего
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto bg-slate-50">
            {selectedPhone && <ClientProfileCard phone={selectedPhone} />}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
