'use client'

import { useEffect, useCallback, useRef } from 'react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface HandoffPayload {
  conversationId: string
  clientName: string
  clientPhone: string
  leadId: string | null
  clientId: string | null
  message: string
}

interface UseReverbOptions {
  userId: string | null
  authToken: string | null
}

/**
 * Хук для подключения к Laravel Reverb (WebSocket/Pusher-протокол).
 * Слушает приватный канал пользователя `private-App.Models.User.{id}`.
 *
 * Поддерживаемые события:
 * - conversation.handed_off → ИИ передал диалог менеджеру (клиент готов к бронированию)
 */
export function useReverb({ userId, authToken }: UseReverbOptions) {
  const wsRef = useRef<WebSocket | null>(null)
  const pingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null)
  const router = useRouter()

  const cleanup = useCallback(() => {
    if (pingIntervalRef.current) {
      clearInterval(pingIntervalRef.current)
      pingIntervalRef.current = null
    }
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current)
      reconnectTimerRef.current = null
    }
  }, [])

  const connect = useCallback(() => {
    // Не подключаться без авторизации
    if (!userId || !authToken) return
    // Не создавать дубликат соединения
    if (wsRef.current?.readyState === WebSocket.OPEN || wsRef.current?.readyState === WebSocket.CONNECTING) return

    const reverbKey  = process.env.NEXT_PUBLIC_REVERB_APP_KEY  ?? 'vaixbo93cdl2f998sqbj'
    const reverbHost = process.env.NEXT_PUBLIC_REVERB_HOST ?? 'localhost'
    const reverbPort = process.env.NEXT_PUBLIC_REVERB_PORT ?? '8080'

    const wsUrl = `ws://${reverbHost}:${reverbPort}/app/${reverbKey}?protocol=7&client=js&version=8.0&flash=false`

    let ws: WebSocket
    try {
      ws = new WebSocket(wsUrl)
    } catch {
      return
    }
    wsRef.current = ws

    ws.onopen = () => {
      // Ping каждые 30 секунд чтобы держать alive
      pingIntervalRef.current = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ event: 'pusher:ping', data: {} }))
        }
      }, 30_000)
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string)

        // ── Pusher: соединение установлено, получаем socket_id ──────────
        if (msg.event === 'pusher:connection_established') {
          const connData = JSON.parse(msg.data)
          const socketId = connData.socket_id
          const channelName = `private-App.Models.User.${userId}`
          const baseUrl = (process.env.NEXT_PUBLIC_API_URL ?? '').replace('/api/v1', '')

          // Авторизуем канал у Laravel
          fetch(`${baseUrl}/broadcasting/auth`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ socket_id: socketId, channel_name: channelName }),
          })
            .then((r) => {
              if (!r.ok) throw new Error(`Auth failed: ${r.status}`)
              return r.json()
            })
            .then((authResp) => {
              ws.send(
                JSON.stringify({
                  event: 'pusher:subscribe',
                  data: {
                    channel: channelName,
                    auth: authResp.auth,
                  },
                })
              )
            })
            .catch((err) => {
              console.warn('[Reverb] Не удалось авторизовать канал:', err.message)
            })
        }

        // ── ИИ передал диалог менеджеру (клиент готов к бронированию) ───
        if (msg.event === 'conversation.handed_off') {
          const payload: HandoffPayload = typeof msg.data === 'string'
            ? JSON.parse(msg.data)
            : msg.data

          toast('🔔 Клиент готов к бронированию!', {
            description: `${payload.clientName} (${payload.clientPhone}) — передан вам из ИИ-чата`,
            duration: 15_000,
            action: {
              label: 'Открыть чат',
              onClick: () => router.push(`/dashboard/chat?conversation=${payload.conversationId}`),
            },
          })
        }

      } catch {
        // Игнорируем невалидные сообщения
      }
    }

    ws.onclose = () => {
      cleanup()
      // Переподключение через 5 секунд (только если всё ещё авторизованы)
      if (userId && authToken) {
        reconnectTimerRef.current = setTimeout(connect, 5_000)
      }
    }

    ws.onerror = () => {
      // onclose вызовется автоматически после onerror
    }
  }, [userId, authToken, router, cleanup])

  useEffect(() => {
    connect()
    return () => {
      cleanup()
      if (wsRef.current) {
        wsRef.current.onclose = null // отключаем авто-реконнект при размонтировании
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [connect, cleanup])
}
