'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Phone, PhoneOff, X, User, Clock, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSip } from '@/components/sip/sip-provider'

export function CallPopup() {
  const { activeCall, answerCall, rejectCall, endCall, callState } = useSip()
  const [callDuration, setCallDuration] = useState(0)

  const isCallActive = callState === 'active'
  const isIncoming = callState === 'ringing' && activeCall?.direction === 'incoming'

  // Call duration timer
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isCallActive) {
      interval = setInterval(() => {
        setCallDuration((d) => d + 1)
      }, 1000)
    } else {
      setCallDuration(0)
    }
    return () => clearInterval(interval)
  }, [isCallActive])

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  if (!activeCall) {
    return null
  }

  const phone = activeCall.remote_identity.uri.user
  const clientName = activeCall.remote_identity.display_name

  const initials = (clientName || phone)
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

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
              onClick={rejectCall}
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
                {clientName || 'Неизвестный'}
              </p>
              <p className="text-sm text-muted-foreground font-mono">
                {phone}
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-2">
            {!isCallActive ? (
              <>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={rejectCall}
                >
                  <PhoneOff className="w-4 h-4 mr-2" />
                  Отклонить
                </Button>
                <Button
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  onClick={answerCall}
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Принять
                </Button>
              </>
            ) : (
              <Button
                variant="destructive"
                className="w-full"
                onClick={endCall}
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
