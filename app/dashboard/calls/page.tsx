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
import { Phone, PhoneIncoming, PhoneOutgoing, Clock, User, MessageSquare } from 'lucide-react'
import { calls as callsApi } from '@/lib/api'
import type { Call } from '@/lib/types'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

export default function CallsHistoryPage() {
  const [calls, setCalls] = useState<Call[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCalls()
  }, [])

  const loadCalls = async () => {
    try {
      const res = await callsApi.list()
      setCalls(res.data)
    } catch (error) {
      console.error('Ошибка при загрузке истории звонков:', error)
    } finally {
      setLoading(false)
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
          <Button variant="outline" onClick={loadCalls}>Обновить список</Button>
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
                    <TableRow key={call.id} className="hover:bg-slate-50/50">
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
                          <span className="font-semibold text-slate-800">{call.clientName || 'Неизвестный'}</span>
                          <span className="text-xs text-muted-foreground font-mono">{call.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {call.durationFormatted}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(call.status)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="w-3 h-3 text-slate-400" />
                          <span className="text-sm">{call.managerName}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" title="Добавить заметку">
                          <MessageSquare className="w-4 h-4 text-slate-400" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
