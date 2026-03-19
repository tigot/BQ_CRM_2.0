'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Phone, PhoneOff, X, User, Clock, MessageSquare, Kanban, Edit, Check, Loader2, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSip } from '@/components/sip/sip-provider'
import { Textarea } from '@/components/ui/textarea'
import { calls as callsApi } from '@/lib/api'
import { toast } from 'sonner'

export function CallPopup() {
  const { activeCall, callData, updateCallData, answerCall, rejectCall, endCall, closePopup, openProfile, callState } = useSip()
  const [callDuration, setCallDuration] = useState(0)
  const [notes, setNotes] = useState('')
  const [isSavingNotes, setIsSavingNotes] = useState(false)

  const isCallActive = callState === 'active'
  const isRinging = callState === 'ringing'
  const isEnded = callState === 'ended'
  const isIncoming = isRinging && activeCall?.direction === 'incoming'

  // Call duration timer
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isCallActive) {
      interval = setInterval(() => {
        setCallDuration((d) => d + 1)
      }, 1000)
    } else if (!isEnded) {
      setCallDuration(0)
    }
    return () => clearInterval(interval)
  }, [isCallActive, isEnded])

  // Sync notes from callData initially
  useEffect(() => {
    if (callData?.id) {
      setNotes(callData.notes || '')
    }
  }, [callData?.id])

  // Autosave notes
  useEffect(() => {
    if (!callData?.id || notes === (callData.notes || '')) return

    const timer = setTimeout(async () => {
      try {
        setIsSavingNotes(true)
        await callsApi.update(callData.id, { notes })
        updateCallData({ notes }) // Sync with context
        console.log('SIP: Заметка сохранена автоматически')
      } catch (err) {
        console.error('SIP: Ошибка автосохранения заметки', err)
      } finally {
        setIsSavingNotes(false)
      }
    }, 1500) // 1.5s debounce

    return () => clearTimeout(timer)
  }, [notes, callData?.id])

  const saveNotes = async () => {
    if (!callData?.id) return
    try {
      setIsSavingNotes(true)
      await callsApi.update(callData.id, { notes })
      updateCallData({ notes })
      toast.success('Заметка сохранена')
    } catch (err) {
      toast.error('Ошибка сохранения')
    } finally {
      setIsSavingNotes(false)
    }
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (!activeCall && !isEnded) {
    return null
  }

  const phone = activeCall?.remote_identity.uri.user || callData?.phone || ''
  const clientName = callData?.clientName || activeCall?.remote_identity.display_name || 'Неизвестный'

  const initials = clientName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?'

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-right-10 fade-in duration-300">
      <Card className={cn(
        'w-80 shadow-2xl border transition-all overflow-hidden bg-card',
        isCallActive ? 'border-primary shadow-primary/20' : 
        isRinging ? 'border-primary animate-pulse-ring' : 
        'border-border'
      )}>
        <CardContent className="p-0">
          {/* Header */}
          <div className="flex items-center justify-between p-3 border-b bg-muted/50">
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-2 h-2 rounded-full",
                isRinging ? "bg-red-500 animate-pulse" : "bg-primary"
              )} />
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {isRinging ? (isIncoming ? 'Входящий вызов' : 'Исходящий вызов...') : 
                 isCallActive ? 'Разговор' : 'Вызов завершен'}
              </span>
              {(isCallActive || isEnded) && (
                <span className="text-[10px] font-mono text-muted-foreground ml-2">
                  {formatDuration(callDuration)}
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="w-6 h-6 hover:bg-black/5 dark:hover:bg-white/10 rounded-full"
              onClick={closePopup}
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="p-4">
            {/* Caller info */}
            <div className="flex items-center gap-3 mb-4">
              <Avatar className="w-12 h-12 border border-border shadow-sm">
                <AvatarFallback className="bg-primary/10 text-primary text-base font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-base text-foreground truncate leading-tight">
                  {clientName}
                </p>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">
                  {phone}
                </p>
              </div>
            </div>

            {/* Notes Section - only shown when call is active or ended */}
            {(isCallActive || isEnded) && (
              <div className="mb-4 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-300">
                <div className="flex items-center justify-between px-0.5">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-1">
                    <Edit className="w-2.5 h-2.5" /> Заметки
                  </label>
                  {notes && (
                    <button 
                      onClick={saveNotes}
                      disabled={isSavingNotes}
                      className="text-[10px] font-bold text-primary hover:opacity-80 flex items-center gap-1 disabled:opacity-50"
                    >
                      {isSavingNotes ? <Loader2 className="w-2.5 h-2.5 animate-spin" /> : <Check className="w-2.5 h-2.5" />}
                      Сохранить
                    </button>
                  )}
                </div>
                <Textarea 
                  placeholder="О чем договорились?..." 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="min-h-[70px] text-xs resize-none border-border focus-visible:ring-primary/20 bg-muted/30"
                />
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-col gap-2">
              {isRinging && (
                <div className="flex gap-2 w-full">
                  {isIncoming ? (
                    <>
                      <Button variant="destructive" className="flex-1 h-9 text-xs shadow-none border-0" onClick={rejectCall}>
                        <PhoneOff className="w-3.5 h-3.5 mr-1.5" /> Отклонить
                      </Button>
                      <Button className="flex-1 h-9 text-xs shadow-none border-0" onClick={answerCall}>
                        <Phone className="w-3.5 h-3.5 mr-1.5" /> Принять
                      </Button>
                    </>
                  ) : (
                    <Button variant="destructive" className="w-full h-9 text-xs shadow-none border-0" onClick={endCall}>
                      <PhoneOff className="w-3.5 h-3.5 mr-1.5" /> Отменить
                    </Button>
                  )}
                </div>
              )}

              {isCallActive && (
                <Button variant="destructive" className="w-full h-10 text-sm shadow-none border-0" onClick={endCall}>
                  <PhoneOff className="w-4 h-4 mr-2" /> Завершить разговор
                </Button>
              )}

              {isEnded && (
                <Button variant="outline" className="w-full h-9 text-xs border-border hover:bg-muted/50" onClick={closePopup}>
                  Закрыть окно звонка
                </Button>
              )}

              {/* Быстрые переходы */}
              <div className="flex flex-col gap-1.5 mt-2 pt-3 border-t border-border">
                <Button 
                  variant="default" 
                  size="sm" 
                  className="h-10 w-full text-xs font-bold bg-primary hover:bg-primary/90 shadow-md shadow-primary/20"
                  onClick={() => openProfile(phone)}
                >
                  <UserPlus className="w-4 h-4 mr-2" /> 
                  Карточка клиента
                </Button>

                <div className="grid grid-cols-2 gap-1.5">
                  {callData?.leadId && (
                    <Button variant="secondary" size="sm" className="h-8 w-full justify-center text-[10px] font-bold px-1" asChild>
                      <Link href={`/dashboard/leads`}>
                        <Kanban className="w-3 h-3 mr-1 text-primary" /> Воронка
                      </Link>
                    </Button>
                  )}
                  {callData?.clientId && (
                    <Button variant="secondary" size="sm" className="h-8 w-full justify-center text-[10px] font-bold px-1" asChild>
                      <Link href={`/dashboard/clients`}>
                        <User className="w-3 h-3 mr-1 text-primary" /> Клиент
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
