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
  CheckCircle2,
  Edit2,
  Save,
  X as CloseIcon,
  LogOut,
  Mail,
  Building,
  Tag,
  Loader2,
  PhoneCall
} from 'lucide-react'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { apiFetch, leads as leadsApi, clients as clientsApi } from '@/lib/api'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { Input } from '@/components/ui/input'
import { useSip } from '@/components/sip/sip-provider'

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
  const { makeCall, callState } = useSip()
  const [data, setData] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'activity' | 'deals' | 'details'>('activity')
  const [isEditing, setIsEditing] = useState(false)
  const [editedInfo, setEditedInfo] = useState<any>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchProfile()
  }, [phone, id])

  const fetchProfile = async () => {
    try {
      setLoading(true)
      const query = id ? `id=${id}&type=${type}` : `phone=${encodeURIComponent(phone || '')}`
      const response = await apiFetch<ProfileData>(`/client-profile?${query}`)
      setData(response)
      setEditedInfo(response.info)
    } catch (err) {
      console.error('Failed to fetch profile', err)
      setData(null)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveProfile = async () => {
    if (!data || !editedInfo || !editedInfo.id) return
    try {
      setSaving(true)
      const api = data.type === 'client' ? clientsApi : leadsApi
      await api.update(editedInfo.id, editedInfo)
      toast.success('Профиль обновлен')
      await fetchProfile()
      setIsEditing(false)
    } catch (err) {
      toast.error('Ошибка сохранения')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="flex flex-col items-center justify-center p-20 gap-4">
      <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      <span className="text-sm font-medium text-muted-foreground animate-pulse">Загрузка данных...</span>
    </div>
  )
  if (!data) return (
    <div className="flex flex-col items-center justify-center p-20 gap-2 opacity-60">
      <User className="w-12 h-12 text-muted-foreground mb-2" />
      <div className="text-lg font-bold">Профиль не найден</div>
      <div className="text-sm text-muted-foreground">Проверьте корректность номера</div>
    </div>
  )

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
    <div className="flex flex-col h-full bg-slate-50/30">
      {/* Header section (Brand Green Theme) */}
      <div className="bg-white border-b border-border p-6 shadow-sm relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl" />
        
        <div className="flex justify-between items-start relative z-10">
          <div className="flex gap-5 items-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary border border-primary/20 shadow-sm">
              {info.name?.[0] || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              {isEditing ? (
                <div className="space-y-2 max-w-[240px]">
                  <Input 
                    value={editedInfo?.name || ''} 
                    onChange={(e) => setEditedInfo({ ...editedInfo, name: e.target.value })}
                    className="h-10 text-lg font-bold border-primary/30 focus-visible:ring-primary/20"
                    placeholder="Имя контакта"
                  />
                  <Input 
                    value={editedInfo?.phone || ''} 
                    onChange={(e) => setEditedInfo({ ...editedInfo, phone: e.target.value })}
                    className="h-8 text-sm border-border bg-slate-50"
                    placeholder="Телефон"
                  />
                </div>
              ) : (
                <>
                  <h2 className="text-2xl font-black tracking-tight text-slate-800 truncate mb-1">
                    {info.name || 'Неизвестный'}
                  </h2>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-100 font-bold px-2 py-0">
                      {data.type === 'client' ? 'Клиент' : 'Лид'}
                    </Badge>
                    <span className="text-slate-500 text-sm font-mono tracking-tight">{info.phone}</span>
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <div className="flex gap-1.5">
              {isEditing ? (
                <>
                  <Button size="icon" variant="outline" className="h-9 w-9 border-border text-slate-500 hover:bg-slate-100" onClick={() => setIsEditing(false)}>
                    <CloseIcon className="w-4 h-4" />
                  </Button>
                  <Button size="icon" variant="default" className="h-9 w-9 shadow-md shadow-primary/10" onClick={handleSaveProfile} disabled={saving}>
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  </Button>
                </>
              ) : (
                <Button size="icon" variant="outline" className="h-9 w-9 border-primary/10 text-primary hover:bg-primary/5 shadow-sm" onClick={() => setIsEditing(true)}>
                  <Edit2 className="w-4 h-4" />
                </Button>
              )}
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 mb-1">Статус</span>
              <Badge className={cn(
                "font-bold px-3 py-1 border-0",
                info.status === 'active' ? "bg-primary text-white" : "bg-slate-200 text-slate-600"
              )}>
                {info.status || 'Active'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-3 gap-3 mt-8">
          <div className="bg-white rounded-xl p-3 border border-border shadow-sm group hover:border-primary/30 transition-colors">
            <div className="text-muted-foreground text-[10px] font-bold uppercase mb-1.5 flex items-center gap-1.5">
               <CreditCard className="w-3 h-3 text-primary" /> Оборот
            </div>
            <div className="text-lg font-black text-slate-700">{Number(stats.total_deals_value).toLocaleString()} ₸</div>
          </div>
          <div className="bg-white rounded-xl p-3 border border-border shadow-sm group hover:border-primary/30 transition-colors">
            <div className="text-muted-foreground text-[10px] font-bold uppercase mb-1.5 flex items-center gap-1.5">
               <Phone className="w-3 h-3 text-primary" /> Звонки
            </div>
            <div className="text-lg font-black text-slate-700">{stats.total_calls}</div>
          </div>
          <div className="bg-white rounded-xl p-3 border border-border shadow-sm group hover:border-primary/30 transition-colors">
            <div className="text-muted-foreground text-[10px] font-bold uppercase mb-1.5 flex items-center gap-1.5">
               <Clock className="w-3 h-3 text-primary" /> Контакт
            </div>
            <div className="text-sm font-bold text-slate-700 flex items-center h-[28px]">
              {stats.last_contact ? format(new Date(stats.last_contact), 'd MMM, HH:mm', { locale: ru }) : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Design */}
      <div className="bg-white border-b border-border sticky top-0 z-10 px-4 flex gap-1 pt-1.5">
        {[
          { id: 'activity', label: 'История', icon: History },
          { id: 'deals', label: 'Бронирования', icon: Calendar },
          { id: 'details', label: 'Данные', icon: User }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-xs font-bold transition-all relative group",
              activeTab === tab.id 
                ? "text-primary border-b-2 border-primary" 
                : "text-slate-400 hover:text-slate-600 border-b-2 border-transparent"
            )}
          >
            <tab.icon className={cn("w-3.5 h-3.5", activeTab === tab.id ? "text-primary" : "text-slate-400")} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-auto p-5 pb-24">
        {activeTab === 'activity' && (
          <div className="space-y-6 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-slate-200">
            {timeline.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 opacity-40 italic gap-2">
                <History className="w-10 h-10" />
                <span>История взаимодействий пуста</span>
              </div>
            ) : (
              timeline.map((item, idx) => (
                <div key={idx} className="relative flex gap-5 pl-10">
                  {/* Timeline Dot/Icon */}
                  <div className={cn(
                    "absolute left-0 w-10 h-10 rounded-full border-4 border-white flex items-center justify-center shadow-sm z-[1]",
                    item.timelineType === 'call' ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-primary"
                  )}>
                    {item.timelineType === 'call' ? <Phone className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5" />}
                  </div>

                  <div className="flex-1 bg-white rounded-2xl p-4 border border-border shadow-sm hover:border-primary/20 transition-all group">
                    <div className="flex justify-between items-start mb-2.5">
                       <span className={cn(
                         "text-[10px] font-black uppercase tracking-widest",
                         item.timelineType === 'call' ? "text-slate-400" : "text-primary"
                       )}>
                         {item.timelineType === 'call' ? 'Звонок' : 'WhatsApp'}
                       </span>
                       <span className="text-[10px] text-slate-400 font-mono">
                         {format(item.date, 'dd MMM yyyy, HH:mm', { locale: ru })}
                       </span>
                    </div>
                    
                    <div className="text-sm text-slate-700 leading-snug">
                      {item.timelineType === 'message' ? (
                        <div className="font-medium text-slate-600 bg-slate-50/80 p-3 rounded-xl border border-dotted border-slate-200">
                          {item.from_me || item.fromMe ? (
                            <span className="text-primary mr-1">Вы:</span>
                          ) : (
                            <span className="text-blue-500 mr-1">Клиент:</span>
                          )} 
                          "{item.content}"
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className={cn(
                                "text-xs font-black uppercase px-2 py-0.5 rounded",
                                item.direction === 'inbound' ? "bg-blue-50 text-blue-600" : "bg-slate-100 text-slate-600"
                              )}>
                                {item.direction === 'inbound' ? 'Вход.' : 'Исх.'}
                              </span> 
                              <span className="text-xs font-bold text-slate-500">
                                {item.status} ({item.duration_formatted || '00:00'})
                              </span>
                            </div>
                            {item.recording_url_full && (
                              <Button size="icon" variant="ghost" className="h-7 w-7 text-primary" onClick={() => window.open(item.recording_url_full, '_blank')}>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
                          {item.notes && (
                            <div className="text-xs text-slate-600 bg-amber-50/50 p-2.5 rounded-xl border border-amber-100/50 italic leading-relaxed">
                              “{item.notes}”
                            </div>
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
               <div className="flex flex-col items-center justify-center py-20 opacity-40 italic gap-2">
                 <Calendar className="w-10 h-10" />
                 <span>Бронирований пока нет</span>
               </div>
             ) : (
               deals.map(deal => (
                 <div key={deal.id} className="group flex items-center justify-between p-4 bg-white rounded-2xl border border-border shadow-sm hover:border-primary/30 transition-all">
                   <div className="flex gap-4 items-center">
                     <div className="w-11 h-11 rounded-xl bg-primary/5 flex items-center justify-center text-primary group-hover:bg-primary/10 transition-colors">
                       <CreditCard className="w-5 h-5" />
                     </div>
                     <div>
                       <div className="font-bold text-slate-800 leading-tight">{deal.title}</div>
                       <div className="text-[10px] text-slate-400 font-mono mt-1 uppercase tracking-wider">{format(new Date(deal.created_at), 'd MMM yyyy', { locale: ru })}</div>
                     </div>
                   </div>
                   <div className="text-right">
                     <div className="font-black text-primary text-base tracking-tight">{Number(deal.value).toLocaleString()} ₸</div>
                     <Badge variant="outline" className="text-[9px] font-black border-slate-100 text-slate-400 uppercase tracking-tighter mt-1">{deal.stage}</Badge>
                   </div>
                 </div>
               ))
             )}
          </div>
        )}

        {activeTab === 'details' && (
          <div className="grid grid-cols-1 gap-6 bg-white p-6 rounded-2xl border border-border mt-2 shadow-sm">
             <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest flex items-center gap-1.5">
                    <History className="w-3 h-3" /> Источник
                  </label>
                  <div className="text-sm font-bold text-slate-700">{info.source || 'Не указан'}</div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest flex items-center gap-1.5">
                    <Building className="w-3 h-3" /> Компания
                  </label>
                  <div className="text-sm font-bold text-slate-700">{info.company || 'Частное лицо'}</div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest flex items-center gap-1.5">
                    <Mail className="w-3 h-3" /> Email
                  </label>
                  <div className="text-sm font-bold text-slate-700 break-all">{info.email || '—'}</div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest flex items-center gap-1.5">
                    <Calendar className="w-3 h-3" /> Дата создания
                  </label>
                  <div className="text-sm font-bold text-slate-700">{format(new Date(info.created_at), 'PPP', { locale: ru })}</div>
                </div>
             </div>
             <div className="space-y-3 pt-4 border-t border-slate-50">
                <label className="text-[10px] uppercase font-black text-slate-400 tracking-widest flex items-center gap-1.5">
                   <Tag className="w-3 h-3" /> Теги и категории
                </label>
                <div className="flex flex-wrap gap-2">
                   {(info.tags || []).length > 0 ? (info.tags.map((tag: string) => (
                     <Badge key={tag} className="bg-slate-100 text-slate-600 border-0 font-bold text-[10px] py-0.5 px-2.5">{tag}</Badge>
                   ))) : (
                     <span className="text-xs text-slate-300 italic">Теги не добавлены</span>
                   )}
                </div>
             </div>
          </div>
        )}
      </div>

      {/* Footer / Fixed Action Bar */}
      <div className="absolute bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-md border-t border-border flex gap-3 z-30">
        <Button className="flex-1 h-12 rounded-xl text-sm font-bold shadow-lg shadow-primary/20">
          <MessageSquare className="w-4 h-4 mr-2" /> Написать в WhatsApp
        </Button>
        <Button 
          variant="outline" 
          className="w-14 h-12 rounded-xl border-border text-primary hover:bg-primary/5 active:scale-95 transition-all"
          onClick={() => info.phone && makeCall(info.phone)}
          disabled={!info.phone || callState !== 'idle'}
        >
          <PhoneCall className="w-5 h-5" />
        </Button>
      </div>
    </div>
  )
}
