'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { sip as sipApi } from '@/lib/api'
import { toast } from 'sonner'
import { Phone, Server, User as UserIcon, Lock, Activity, ShieldCheck } from 'lucide-react'
import { useSip } from '@/components/sip/sip-provider'
import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'

export default function SipSettingsPage() {
  const { status: sipStatus } = useSip()
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [config, setConfig] = useState({
    server: '',
    username: '',
    password: '',
    port: 5060,
    transport: 'wss' as 'ws' | 'wss',
    isActive: true
  })

  useEffect(() => {
    if (!user) return
    const isAdmin = ['super_admin', 'administrator', 'admin'].includes(user.role as string)
    if (!isAdmin) {
      router.push('/dashboard')
      return
    }
    loadConfig()
  }, [user])

  const loadConfig = async () => {
    try {
      const res = await sipApi.get()
      if (res.data) {
        setConfig({
          server: res.data.server || '',
          username: res.data.username || '',
          password: '', // Не отображаем существующий пароль в целях безопасности
          port: res.data.port || 5060,
          transport: res.data.transport || 'wss',
          isActive: res.data.isActive ?? true
        })
      }
    } catch (err: any) {
      toast.error('Ошибка при загрузке настроек SIP')
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      // Если пароль пустой, не отправляем его (бэкенд должен сохранить старый)
      const payload: any = { ...config }
      if (!payload.password) delete payload.password

      await sipApi.update(payload)
      toast.success('Настройки SIP сохранены')
      // Переподключение произойдет автоматически в SipProvider из-за эффекта на user/config
      // Но в текущей реализации SipProvider лучше просто перезагрузить страницу или триггернуть реконнект
      window.location.reload() 
    } catch (err: any) {
      toast.error('Ошибка при сохранении настроек: ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="p-8">Загрузка...</div>
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Настройки телефонии</h1>
          <p className="text-muted-foreground mt-1">
            Настройте SIP-аккаунт для совершения и приема звонков прямо в браузере.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-secondary rounded-full">
          <Activity className={`w-4 h-4 ${sipStatus === 'Registered' ? 'text-green-500' : 'text-amber-500'}`} />
          <span className="text-sm font-medium">{sipStatus}</span>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5 text-primary" />
              Параметры сервера
            </CardTitle>
            <CardDescription>
              Данные вашего провайдера IP-телефонии (Kcell, Kazakhtelecom и др.)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="server">Домен / Сервер</Label>
                <Input 
                  id="server" 
                  placeholder="vpbx.kcell.kz" 
                  value={config.server}
                  onChange={e => setConfig({...config, server: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="port">Порт</Label>
                <Input 
                  id="port" 
                  type="number" 
                  value={config.port}
                  onChange={e => setConfig({...config, port: parseInt(e.target.value)})}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="transport">Протокол передачи (Transport)</Label>
              <Select 
                value={config.transport} 
                onValueChange={(v: 'ws'|'wss') => setConfig({...config, transport: v})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Выберите транспорт" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="wss">WSS (Безопасный WebSocket)</SelectItem>
                  <SelectItem value="ws">WS (Обычный WebSocket)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Браузеры требуют WSS для работы SIP через WebSocket на защищенных сайтах (HTTPS).
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Авторизация
            </CardTitle>
            <CardDescription>
              Ваши учетные данные для регистрации SIP-клиента.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="username">Логин (SIP ID)</Label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="username" 
                    className="pl-9"
                    value={config.username}
                    onChange={e => setConfig({...config, username: e.target.value})}
                    placeholder="user_123" 
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="password" 
                    type="password" 
                    className="pl-9"
                    value={config.password}
                    onChange={e => setConfig({...config, password: e.target.value})}
                    placeholder="••••••••" 
                  />
                </div>
                <p className="text-xs text-muted-foreground">Оставьте пустым, чтобы не изменять текущий пароль.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border">
          <div className="space-y-0.5">
            <Label className="text-base">Активность телефонии</Label>
            <p className="text-sm text-muted-foreground">
              Включите, чтобы разрешить входящие и исходящие звонки.
            </p>
          </div>
          <Switch 
            checked={config.isActive}
            onCheckedChange={v => setConfig({...config, isActive: v})}
          />
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" type="button" onClick={loadConfig}>
            Отменить изменения
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Сохранение...' : 'Сохранить настройки'}
          </Button>
        </div>
      </form>
    </div>
  )
}
