'use client'

import React, { useState, useEffect } from 'react'
import { 
  Card, 
  CardContent, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  Phone, 
  MessageSquare, 
  History, 
  CreditCard, 
  Calendar,
  User,
  ExternalLink,
  ChevronRight,
  Clock,
  CheckCircle2
} from 'lucide-react'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { cn } from '@/lib/utils'

interface ProfileData {
  type: 'client' | 'lead'
  info: any
  calls: any[]
  conversations: any[]
  deals: any[]
  stats: {
    total_deals_value: number
    total_calls: number
    last_contact: string
  }
}

export function ClientProfileCard({ phone, id, type }: { phone?: string, id?: string, type?: string }) {
  const [data, setData] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'activity' | 'deals' | 'details'>('activity')

  useEffect(() => {
    fetchProfile()
  }, [phone, id])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const query = id ? `id=${id}&type=${type}` : `phone=${encodeURIComponent(phone || '')}`
      const res = await fetch(`/api/v1/client-profile?${query}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('crm_token')}`
        }
      })
      if (res.ok) {
        const json = await res.json()
        setData(json)
      }
    } catch (err) {
      console.error('Failed to fetch profile', err)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div className="p-8 text-center animate-pulse">Загрузка профиля...</div>
  if (!data) return <div className="p-8 text-center text-muted-foreground">Профиль не найден</div>

  const { info, stats, calls, conversations, deals } = data

  // Merge calls and messages into a single timeline
  const timeline = [
    ...calls.map(c => ({ ...c, timelineType: 'call', date: new Date(c.startedAt || c.started_at) })),
    ...conversations.flatMap(conv => (conv.messages || []).map((m: any) => ({ 
      ...m, 
      timelineType: 'message', 
      date: new Date(m.timestamp),
      convId: conv.id 
    })))
  ].sort((a, b) => b.date.getTime() - a.date.getTime())

  return (
    <div className="flex flex-col h-full bg-white rounded-xl shadow-2xl overflow-hidden border border-slate-200">
      {/* Header section (Avant-Garde Style) */}
      <div className="relative bg-gradient-to-br from-indigo-600 to-violet-700 p-6 text-white">
        <div className="flex justify-between items-start">
          <div className="flex gap-4 items-center">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-2xl font-bold border border-white/30">
              {info.name?.[0] || '?'}
            </div>
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{info.name || 'Неизвестный'}</h2>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="outline" className="bg-white/10 text-white border-white/20">
                  {data.type === 'client' ? 'Постоянный клиент' : 'Лид / Интерес'}
                </Badge>
                <span className="text-white/70 text-sm font-mono">{info.phone}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="text-xs uppercase font-bold tracking-widest text-indigo-200">Статус</span>
            <Badge className="bg-emerald-400 text-emerald-950 font-bold px-3 py-1">
              {info.status || 'Active'}
            </Badge>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-3 gap-4 mt-8">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <div className="text-indigo-200 text-[10px] font-bold uppercase mb-1 flex items-center gap-1">
               <CreditCard className="w-3 h-3" /> Сумма бронирований
            </div>
            <div className="text-lg font-bold">{Number(stats.total_deals_value).toLocaleString()} ₸</div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <div className="text-indigo-200 text-[10px] font-bold uppercase mb-1 flex items-center gap-1">
               <Phone className="w-3 h-3" /> Всего звонков
            </div>
            <div className="text-lg font-bold">{stats.total_calls}</div>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3 border border-white/10">
            <div className="text-indigo-200 text-[10px] font-bold uppercase mb-1 flex items-center gap-1">
               <Clock className="w-3 h-3" /> Посл. контакт
            </div>
            <div className="text-sm font-bold truncate">
              {stats.last_contact ? format(new Date(stats.last_contact), 'd MMM, HH:mm', { locale: ru }) : 'Нет данных'}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Layout */}
      <div className="flex border-b border-slate-100 px-4 pt-4 bg-slate-50/50">
        {[
          { id: 'activity', label: 'Активность', icon: History },
          { id: 'deals', label: 'Бронирования', icon: Calendar },
          { id: 'details', label: 'Детали', icon: User }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all relative border-b-2",
              activeTab === tab.id 
                ? "text-indigo-600 border-indigo-600 bg-white rounded-t-lg" 
                : "text-slate-400 border-transparent hover:text-slate-600"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto p-4 bg-white">
        {activeTab === 'activity' && (
          <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
            {timeline.length === 0 ? (
              <div className="text-center py-10 text-slate-400 italic">История взаимодействий пуста</div>
            ) : (
              timeline.map((item, idx) => (
                <div key={idx} className="relative flex gap-4 pl-10 group">
                  {/* Timeline Icon */}
                  <div className={cn(
                    "absolute left-0 w-10 h-10 rounded-full border-4 border-white flex items-center justify-center transition-transform group-hover:scale-110",
                    item.timelineType === 'call' ? "bg-blue-100 text-blue-600" : "bg-emerald-100 text-emerald-600"
                  )}>
                    {item.timelineType === 'call' ? <Phone className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
                  </div>

                  <div className="flex-1 bg-slate-50 rounded-2xl p-4 border border-slate-100/50 hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-center mb-2">
                       <span className="text-xs font-bold text-slate-400 uppercase tracking-tighter">
                         {item.timelineType === 'call' ? 'Звонок' : 'WhatsApp'}
                       </span>
                       <span className="text-[10px] text-slate-400 font-mono">
                         {format(item.date, 'dd MMM yyyy, HH:mm', { locale: ru })}
                       </span>
                    </div>
                    
                    <div className="text-sm text-slate-800 leading-relaxed">
                      {item.timelineType === 'message' ? (
                        <div className="italic text-slate-600">
                          {item.from_me ? 'Вы: ' : 'Клиент: '} "{item.content}"
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div>
                            <span className={cn("font-bold capitalize", item.direction === 'inbound' ? "text-blue-500" : "text-indigo-500")}>
                              {item.direction === 'inbound' ? 'Входящий' : 'Исходящий'}
                            </span> 
                            {' • '} {item.status} ({item.duration_formatted || '00:00'})
                          </div>
                          {item.recording_url_full && (
                            <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-blue-600" onClick={() => window.open(item.recording_url_full, '_blank')}>
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'deals' && (
          <div className="space-y-3">
             {deals.length === 0 ? (
               <div className="text-center py-10 text-slate-400 italic">Сделок пока нет</div>
             ) : (
               deals.map(deal => (
                 <div key={deal.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-indigo-200 transition-colors">
                   <div className="flex gap-3 items-center">
                     <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600">
                       <CreditCard className="w-5 h-5" />
                     </div>
                     <div>
                       <div className="font-bold text-slate-800">{deal.title}</div>
                       <div className="text-xs text-slate-400">{format(new Date(deal.created_at), 'd MMMM yyyy', { locale: ru })}</div>
                     </div>
                   </div>
                   <div className="text-right">
                     <div className="font-bold text-indigo-600">{Number(deal.value).toLocaleString()} ₸</div>
                     <Badge variant="outline" className="text-[10px] border-indigo-100 text-indigo-400 uppercase">{deal.stage}</Badge>
                   </div>
                 </div>
               ))
             )}
          </div>
        )}

        {activeTab === 'details' && (
          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-1">
               <label className="text-[10px] uppercase font-bold text-slate-400">Источник</label>
               <div className="text-sm font-medium">{info.source || 'Не указан'}</div>
             </div>
             <div className="space-y-1">
               <label className="text-[10px] uppercase font-bold text-slate-400">Компания</label>
               <div className="text-sm font-medium">{info.company || 'Частное лицо'}</div>
             </div>
             <div className="space-y-1">
               <label className="text-[10px] uppercase font-bold text-slate-400">Email</label>
               <div className="text-sm font-medium">{info.email || '—'}</div>
             </div>
             <div className="space-y-1">
               <label className="text-[10px] uppercase font-bold text-slate-400">Создан</label>
               <div className="text-sm font-medium">{format(new Date(info.created_at), 'PPP', { locale: ru })}</div>
             </div>
             <div className="col-span-2 space-y-2 mt-4">
                <label className="text-[10px] uppercase font-bold text-slate-400">Теги</label>
                <div className="flex flex-wrap gap-2">
                   {(info.tags || []).map((tag: string) => (
                     <Badge key={tag} className="bg-slate-100 text-slate-600 border-none">{tag}</Badge>
                   ))}
                   <Button size="sm" variant="outline" className="h-6 text-[10px] rounded-full px-2">+ Добавить</Button>
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Footer / Quick Actions */}
      <div className="p-4 bg-slate-50 border-t border-slate-100 flex gap-2">
        <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-100">
          <MessageSquare className="w-4 h-4 mr-2" /> Написать
        </Button>
        <Button variant="outline" className="flex-1">
          <Phone className="w-4 h-4 mr-2" /> Позвонить
        </Button>
      </div>
    </div>
  )
}
