'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Phone, PhoneOff, X, User, Clock, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'

interface IncomingCall {
  id: string
  phone: string
  clientName?: string
  clientId?: string
  lastContact?: string
  status?: string
  lastTopic?: string
}

// Simulated incoming call for demo
const demoCall: IncomingCall = {
  id: 'call_demo',
  phone: '+7 (777) 123-45-67',
  clientName: 'Асан Турсынов',
  clientId: 'client_1',
  lastContact: '5 дней назад',
  status: 'Лид',
  lastTopic: 'Интересовался банкетом на 50 персон',
}

export function CallPopup() {
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null)
  const [callDuration, setCallDuration] = useState(0)
  const [isCallActive, setIsCallActive] = useState(false)

  // Demo: simulate incoming call after 30 seconds (можно убрать в продакшене)
  useEffect(() => {
    const timer = setTimeout(() => {
      // setIncomingCall(demoCall) // Раскомментировать для демо входящего звонка
    }, 30000)
    return () => clearTimeout(timer)
  }, [])

  // Call duration timer
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isCallActive) {
      interval = setInterval(() => {
        setCallDuration((d) => d + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [isCallActive])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const handleAnswer = () => {
    setIsCallActive(true)
    setCallDuration(0)
  }

  const handleReject = () => {
    setIncomingCall(null)
    setIsCallActive(false)
    setCallDuration(0)
  }

  const handleEndCall = () => {
    setIncomingCall(null)
    setIsCallActive(false)
    setCallDuration(0)
  }

  // Trigger demo call manually (for testing)
  const triggerDemoCall = () => {
    setIncomingCall(demoCall)
  }

  if (!incomingCall) {
    // Hidden trigger for demo - можно убрать в продакшене
    return (
      <button
        onClick={triggerDemoCall}
        className="fixed bottom-4 right-4 opacity-0 hover:opacity-100 transition-opacity text-xs text-muted-foreground"
        title="Симулировать входящий звонок"
      >
        Demo Call
      </button>
    )
  }

  const initials = incomingCall.clientName
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || '?'

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <Card className={cn(
        'w-80 shadow-2xl border-2',
        isCallActive ? 'border-primary' : 'border-green-500 animate-pulse-ring'
      )}>
        <CardContent className="p-4">
          {/* Header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Phone className={cn(
                'w-4 h-4',
                isCallActive ? 'text-primary' : 'text-green-500'
              )} />
              <span className="text-sm font-medium">
                {isCallActive ? 'Активный звонок' : 'Входящий звонок'}
              </span>
            </div>
            {isCallActive && (
              <Badge variant="secondary" className="font-mono">
                {formatDuration(callDuration)}
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="w-6 h-6"
              onClick={handleReject}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Caller info */}
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="w-14 h-14">
              <AvatarFallback className="bg-primary/10 text-primary text-lg">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-lg truncate">
                {incomingCall.clientName || 'Неизвестный'}
              </p>
              <p className="text-sm text-muted-foreground font-mono">
                {incomingCall.phone}
              </p>
            </div>
          </div>

          {/* Client details */}
          <div className="space-y-2 mb-4 p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-sm">
              <User className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">Статус:</span>
              <Badge variant="outline" className="text-xs">
                {incomingCall.status}
              </Badge>
            </div>
            {incomingCall.lastContact && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="w-4 h-4 text-muted-foreground" />
                <span className="text-muted-foreground">Последний контакт:</span>
                <span>{incomingCall.lastContact}</span>
              </div>
            )}
            {incomingCall.lastTopic && (
              <div className="flex items-start gap-2 text-sm">
                <MessageSquare className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                <span className="text-muted-foreground line-clamp-2">
                  {incomingCall.lastTopic}
                </span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            {!isCallActive ? (
              <>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={handleReject}
                >
                  <PhoneOff className="w-4 h-4 mr-2" />
                  Отклонить
                </Button>
                <Button
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  onClick={handleAnswer}
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Принять
                </Button>
              </>
            ) : (
              <Button
                variant="destructive"
                className="w-full"
                onClick={handleEndCall}
              >
                <PhoneOff className="w-4 h-4 mr-2" />
                Завершить ({formatDuration(callDuration)})
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
