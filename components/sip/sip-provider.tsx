'use client'

import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { UA, WebSocketInterface } from 'jssip'
import type { RTCSession } from 'jssip/lib/RTCSession'
import { sip as sipApi, calls as callsApi } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'
import type { Call } from '@/lib/types'

interface SipContextType {
  status: 'Disconnected' | 'Connecting' | 'Connected' | 'Registered' | 'Error'
  callState: 'idle' | 'ringing' | 'active' | 'ended'
  ua: UA | null
  activeCall: RTCSession | null
  callData: Call | null
  isProfileOpen: boolean
  profilePhone: string | null
  answerCall: () => void
  rejectCall: () => void
  endCall: () => void
  closePopup: () => void
  openProfile: (phone: string) => void
  closeProfile: () => void
  makeCall: (phone: string) => void
  updateCallData: (data: Partial<Call>) => void
  error: string | null
}

const SipContext = createContext<SipContextType | undefined>(undefined)

export function SipProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [status, setStatus] = useState<SipContextType['status']>('Disconnected')
  const [activeCall, setActiveCall] = useState<RTCSession | null>(null)
  const [callData, setCallData] = useState<Call | null>(null)
  const [callState, setCallState] = useState<SipContextType['callState']>('idle')
  const [error, setError] = useState<string | null>(null)
  
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [profilePhone, setProfilePhone] = useState<string | null>(null)
  
  const uaRef = useRef<UA | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null)
  const currentCallId = useRef<string | null>(null)

  // Инициализация аудио контекста и стрима
  const initMedia = async () => {
    try {
      // Проверяем, есть ли уже активный стрим
      if (localStreamRef.current && localStreamRef.current.active) {
        console.log('SIP: Используем существующий микрофон')
        return localStreamRef.current
      }

      console.log('SIP: Запрашиваем доступ к микрофону...')
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }, 
        video: false 
      })
      
      localStreamRef.current = stream
      console.log('SIP: Микрофон получен:', stream.id)
      return stream
    } catch (err: any) {
      console.error('SIP: Ошибка доступа к микрофону:', err)
      toast.error('Необходим доступ к микрофону для звонков')
      return null
    }
  }

  // Настройка удаленного аудио
  const setupRemoteAudio = (session: RTCSession) => {
    session.connection.addEventListener('track', (e) => {
      console.log('SIP: Получен удаленный аудио-трек', e.streams[0])
      if (remoteAudioRef.current && e.streams[0]) {
        remoteAudioRef.current.srcObject = e.streams[0]
        remoteAudioRef.current.play().catch(err => {
          console.error('SIP: Ошибка воспроизведения звука:', err)
        })
      }
    })
  }

  // Автоматическое подключение при загрузке
  useEffect(() => {
    if (user && user.sip_enabled) {
      connect()
    } else {
      disconnect()
    }

    return () => {
      disconnect()
    }
  }, [user, user?.sip_enabled])

  const connect = async () => {
    try {
      if (!user?.sip_enabled) {
        setStatus('Disconnected')
        return
      }
      setStatus('Connecting')
      const configRes = await sipApi.get()
      const config = configRes.data

      if (!config || !config.isActive) {
        setStatus('Disconnected')
        return
      }

      // Получаем конфиг (пароль должен приходить в декриптованном виде на бэкенде)
      // На самом деле нам нужен пароль, который мы только что сохранили или который есть в БД.
      // Но для JsSIP нам нужен WSS сервер, URI и пароль.
      
      // Очистка данных для корректного URI
      let cleanUsername = config.username.includes('@') ? config.username.split('@')[0] : config.username
      let cleanServer = config.server.replace(/^(ws|wss):\/\//, '').split('/')[0].split(':')[0]
      
      const sipUri = `sip:${cleanUsername}@${cleanServer}`
      const wsUrl = `${config.transport}://${config.server.replace(/^(ws|wss):\/\//, '')}${config.server.includes(':') ? '' : ':' + config.port}/ws`

      const socket = new WebSocketInterface(wsUrl)
      
      const ua = new UA({
        uri: sipUri,
        password: config.password,
        sockets: [socket],
        register: true,
        register_expires: 600,
        user_agent: 'BQ CRM 2.0 Agent',
        session_timers: false,
        // @ts-ignore - JsSIP property
        hack_ip_in_sdp: true,
      } as any)

      ua.on('connected', () => {
        console.log('SIP: Подключено к WebSocket')
        setStatus('Connected')
      })
      ua.on('disconnected', () => {
        console.warn('SIP: WebSocket отключен')
        setStatus('Disconnected')
      })
      ua.on('registered', () => {
        console.log('SIP: Успешная регистрация')
        setStatus('Registered')
      })
      ua.on('registrationFailed', (e: any) => {
        setStatus('Error')
        const cause = e.cause || 'Unknown error'
        setError(cause)
        
        // Подробный лог ошибки
        console.error('SIP Registration Failed:', {
          cause: cause,
          response: e.response ? {
            status_code: e.response.status_code,
            reason_phrase: e.response.reason_phrase,
          } : 'No server response'
        })
        
        toast.error(`Телефония: Ошибка регистрации (${cause})`)
      })

      ua.on('newRTCSession', async (e: any) => {
        const session = e.session
        setActiveCall(session)
        setCallState('ringing')
        setCallData(null) // Сброс данных при новом звонке

        // Настройка аудио через peerconnection (самый надежный метод)
        session.on('peerconnection', (data: any) => {
          data.peerconnection.addEventListener('track', (ev: any) => {
            console.log('SIP: [WebRTC] Получен аудио-трек:', ev.streams[0])
            if (remoteAudioRef.current && ev.streams[0]) {
              remoteAudioRef.current.srcObject = ev.streams[0]
              // Принудительное воспроизведение
              const playPromise = remoteAudioRef.current.play()
              if (playPromise !== undefined) {
                playPromise.catch(error => {
                  console.error('SIP: Ошибка автовоспроизведения:', error)
                })
              }
            }
          })
        })

        if (session.direction === 'incoming') {
          // Логируем входящий звонок на бэкенд
          const callRes = await callsApi.create({
            phone: session.remote_identity.uri.user,
            direction: 'inbound',
            status: 'ringing',
            sip_call_id: session.id,
          })
          
          if (callRes?.data) {
            currentCallId.current = callRes.data.id
            setCallData(callRes.data)
            if (callRes.data.clientName) {
              toast('Входящий звонок: ' + callRes.data.clientName)
            } else {
              toast('Входящий звонок: ' + session.remote_identity.uri.user)
            }
          }
        }

        session.on('accepted', () => {
          setCallState('active')
          if (currentCallId.current) {
            callsApi.update(currentCallId.current, { status: 'active' })
          }
        })

        session.on('confirmed', () => {
          setCallState('active')
        })

        session.on('ended', () => {
          setCallState('ended')
          if (currentCallId.current) {
            callsApi.update(currentCallId.current, { status: 'ended', ended_at: new Date().toISOString() })
            currentCallId.current = null
          }
        })

        session.on('failed', (ev: any) => {
          setCallState('ended')
          const cause = ev.cause || 'Unknown Error'
          
          // Логируем более информативно
          console.group('SIP Call Failed')
          console.log('Cause:', cause)
          console.log('Originator:', ev.originator)
          if (ev.message) {
            console.log('Status Code:', ev.message.status_code)
            console.log('Reason:', ev.message.reason_phrase)
          }
          console.groupEnd()
          
          if (currentCallId.current) {
            // Если звонок был отклонен (например, 486 Busy), ставим статус rejected, иначе missed
            const finalStatus = (cause === 'Rejected' || cause === 'Busy') ? 'rejected' : 'missed'
            callsApi.update(currentCallId.current, { status: finalStatus })
            currentCallId.current = null
          }
          
          // Не показываем ошибку если пользователь сам отменил или отклонил
          const silentCauses = ['Canceled', 'Rejected', 'Terminated', 'Busy']
          if (!silentCauses.includes(cause)) {
            toast.error(`Звонок сорвался: ${cause}`)
          }
        })
      })

      ua.start()
      uaRef.current = ua
    } catch (err: any) {
      console.error('SIP Connection Error:', err)
      setStatus('Error')
      setError(err.message)
    }
  }

  const disconnect = () => {
    if (uaRef.current) {
      uaRef.current.stop()
      uaRef.current = null
    }
    setStatus('Disconnected')
  }

  const answerCall = async () => {
    if (activeCall && activeCall.direction === 'incoming' && !activeCall.isEstablished()) {
      const stream = await initMedia()
      if (stream && stream.getAudioTracks().length > 0) {
        console.log('SIP: Ответ на звонок. Треков:', stream.getAudioTracks().length)
        
        const options = {
          mediaStream: stream,
          mediaConstraints: { audio: true, video: false },
          pcConfig: {
            iceServers: [],
            iceCandidatePoolSize: 0
          },
          // @ts-ignore
          ice_gathering_timeout: 1000
        }
        
        try {
          activeCall.answer(options)
        } catch (e) {
          console.error('SIP: Ошибка при ответе:', e)
        }
      } else {
        console.error('SIP: Нет активных аудио-треков в стриме')
        toast.error('Микрофон не захвачен')
      }
    }
  }

  const rejectCall = () => {
    if (activeCall && !activeCall.isEnded()) {
      try {
        if (activeCall.status === 2 || activeCall.status === 4) { // RINGING or WAITING_FOR_ACK
          activeCall.terminate({ status_code: 486, reason_phrase: 'Busy Here' })
        } else {
          activeCall.terminate()
        }
      } catch (e) {
        console.warn('SIP: Ошибка при отклонении звонка:', e)
      }
    }
  }

  const endCall = () => {
    if (activeCall && !activeCall.isEnded()) {
      try {
        activeCall.terminate()
      } catch (e) {
        console.warn('SIP: Ошибка при завершении звонка:', e)
      }
    }
  }

  const makeCall = async (phone: string) => {
    if (uaRef.current && uaRef.current.isRegistered()) {
      // Очистка номера от лишних символов
      const cleanPhone = phone.replace(/[^\d+]/g, '')
      console.log('SIP: Вызов номера:', cleanPhone)
      
      const stream = await initMedia()
      if (stream && stream.getAudioTracks().length > 0) {
        console.log('SIP: Исходящий звонок. Треков:', stream.getAudioTracks().length)
        
        const options = {
          mediaStream: stream,
          mediaConstraints: { audio: true, video: false },
          pcConfig: {
            iceServers: [],
            iceCandidatePoolSize: 0
          },
          // @ts-ignore
          ice_gathering_timeout: 1000
        }

        const configuration = (uaRef.current as any).configuration
        const remoteUri = `sip:${cleanPhone}@${configuration.uri.host}`
        console.log('SIP: Calling URI:', remoteUri)
        
        try {
          const session = uaRef.current.call(remoteUri, options)
          setActiveCall(session)
          setCallState('ringing')
          
          // Логируем исходящий звонок
          const callRes = await callsApi.create({
            phone: cleanPhone,
            direction: 'outbound',
            status: 'ringing',
            sip_call_id: session.id,
          })
          if (callRes?.data) {
            currentCallId.current = callRes.data.id
            setCallData(callRes.data)
          }
        } catch (e: any) {
          console.error('SIP: UA Call Error:', e)
          toast.error('Ошибка инициализации звонка: ' + e.message)
        }
      } else {
        console.error('SIP: Нет активных аудио-треков в стриме')
        toast.error('Микрофон не захвачен')
      }
    } else {
      toast.error('SIP не зарегистрирован. Дождитесь подключения.')
    }
  }

  const closePopup = () => {
    setActiveCall(null)
    setCallData(null)
    setCallState('idle')
  }

  const openProfile = (phone: string) => {
    setProfilePhone(phone)
    setIsProfileOpen(true)
  }

  const closeProfile = () => {
    setIsProfileOpen(false)
    setProfilePhone(null)
  }

  const updateCallData = (newData: Partial<Call>) => {
    setCallData(prev => prev ? { ...prev, ...newData } : (newData as any))
  }

  return (
    <SipContext.Provider value={{
      status, 
      callState,
      ua: uaRef.current, 
      activeCall, 
      callData,
      isProfileOpen,
      profilePhone,
      answerCall, 
      rejectCall, 
      endCall, 
      closePopup,
      openProfile,
      closeProfile,
      makeCall,
      updateCallData,
      error
    }}>
      {children}
      <audio ref={remoteAudioRef} hidden autoPlay />
    </SipContext.Provider>
  )
}

export const useSip = () => {
  const context = useContext(SipContext)
  if (context === undefined) {
    throw new Error('useSip must be used within a SipProvider')
  }
  return context
}
