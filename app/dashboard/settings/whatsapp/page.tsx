'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { 
  Smartphone, 
  RefreshCcw, 
  Trash2, 
  Plus, 
  Link as LinkIcon, 
  Unlink, 
  QrCode, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react'
import { whatsapp as whatsappApi } from '@/lib/api'
import { WhatsAppAccount } from '@/lib/types'
import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'

export default function WhatsAppSettingsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [accounts, setAccounts] = useState<WhatsAppAccount[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [newAccount, setNewAccount] = useState({ name: '', phone: '' })
  const [connectingId, setConnectingId] = useState<string | null>(null)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [qrStatus, setQrStatus] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    const isAdmin = ['super_admin', 'administrator', 'admin'].includes(user.role as string)
    if (!isAdmin) {
      router.push('/dashboard')
      return
    }
    loadAccounts()
  }, [user])

  const loadAccounts = async () => {
    try {
      const res = await whatsappApi.list()
      setAccounts(res.data)
    } catch (err: any) {
      toast.error('Ошибка при загрузке аккаунтов WhatsApp')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await whatsappApi.create(newAccount)
      toast.success('Аккаунт WhatsApp создан')
      setShowAddForm(false)
      setNewAccount({ name: '', phone: '' })
      loadAccounts()
    } catch (err: any) {
      toast.error('Ошибка: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleConnect = async (id: string) => {
    setConnectingId(id)
    setQrCode(null)
    try {
      await whatsappApi.connect(id)
      startPollingQR(id)
    } catch (err: any) {
      toast.error('Ошибка инициализации: ' + err.message)
      setConnectingId(null)
    }
  }

  const startPollingQR = (id: string) => {
    let attempts = 0
    const interval = setInterval(async () => {
      attempts++
      try {
        const res = await whatsappApi.getQR(id)
        setQrStatus(res.status)
        if (res.qr_code) {
          setQrCode(res.qr_code)
        }
        if (res.status === 'connected') {
          clearInterval(interval)
          setConnectingId(null)
          setQrCode(null)
          toast.success('WhatsApp успешно подключен!')
          loadAccounts()
        }
        if (attempts > 60) { // 2 минуты
          clearInterval(interval)
          setConnectingId(null)
        }
      } catch (err) {
        // Игнорируем ошибки опроса
      }
    }, 2000)
  }

  const handleDisconnect = async (id: string) => {
    if (!confirm('Вы уверены, что хотите отключить WhatsApp?')) return
    try {
      await whatsappApi.disconnect(id)
      toast.info('Аккаунт отключен')
      loadAccounts()
    } catch (err: any) {
      toast.error('Ошибка при отключении: ' + err.message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить этот аккаунт WhatsApp?')) return
    try {
      await whatsappApi.delete(id)
      toast.success('Аккаунт удален')
      loadAccounts()
    } catch (err: any) {
      toast.error('Ошибка при удалении: ' + err.message)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-emerald-500 hover:bg-emerald-600"><CheckCircle2 className="w-3 h-3 mr-1" />Подключен</Badge>
      case 'disconnected':
        return <Badge variant="secondary"><Unlink className="w-3 h-3 mr-1" />Отключен</Badge>
      case 'connecting':
        return <Badge variant="outline" className="animate-pulse"><RefreshCcw className="w-3 h-3 mr-1 animate-spin" />Инициализация</Badge>
      case 'qr_required':
        return <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-200"><QrCode className="w-3 h-3 mr-1" />Ожидает сканирования</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  if (loading && accounts.length === 0) {
    return <div className="p-8">Загрузка...</div>
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Настройки WhatsApp</h1>
          <p className="text-muted-foreground mt-1">
            Подключите ваши номера WhatsApp для автоматизации и чатов.
          </p>
        </div>
        {!showAddForm && (
          <Button onClick={() => setShowAddForm(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Добавить номер
          </Button>
        )}
      </div>

      {showAddForm && (
        <Card className="border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">Новый аккаунт WhatsApp</CardTitle>
            <CardDescription>Укажите имя и номер телефона (в формате 77...</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="acc-name">Название</Label>
                <Input 
                  id="acc-name" 
                  placeholder="Отдел продаж" 
                  value={newAccount.name}
                  onChange={e => setNewAccount({...newAccount, name: e.target.value})}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="acc-phone">Номер телефона</Label>
                <Input 
                  id="acc-phone" 
                  placeholder="7707..." 
                  value={newAccount.phone}
                  onChange={e => setNewAccount({...newAccount, phone: e.target.value})}
                  required
                />
              </div>
              <div className="flex items-end gap-2">
                <Button type="submit" className="flex-1">Добавить</Button>
                <Button type="button" variant="outline" onClick={() => setShowAddForm(false)}>Отмена</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {connectingId && (
        <Card className="border-amber-500 bg-amber-50 shadow-lg animate-in fade-in slide-in-from-top-4">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              {qrCode ? (
                <>
                  <div className="bg-white p-4 rounded-xl shadow-inner border-2 border-amber-200">
                    <img src={qrCode} alt="WhatsApp QR Code" className="w-64 h-64" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-amber-900">Сканируйте QR-код</h3>
                    <p className="text-sm text-amber-700 max-w-sm">
                      Откройте WhatsApp на телефоне {'>'} Настройки {'>'} Связанные устройства {'>'} Привязка устройства
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-12 flex flex-col items-center gap-4">
                  <RefreshCcw className="w-12 h-12 text-amber-500 animate-spin" />
                  <p className="font-medium text-amber-800">Генерация QR-кода...</p>
                </div>
              )}
              <Button variant="ghost" onClick={() => setConnectingId(null)} className="text-amber-800 hover:bg-amber-100">
                Закрыть
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {accounts.length === 0 ? (
          <div className="text-center py-20 bg-muted/20 rounded-xl border-2 border-dashed">
            <Smartphone className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
            <h3 className="text-lg font-medium">Нет подключенных аккаунтов</h3>
            <p className="text-muted-foreground mt-1">Добавьте свой первый номер WhatsApp для начала работы.</p>
          </div>
        ) : (
          accounts.map(acc => (
            <Card key={acc.id} className="overflow-hidden">
              <div className="flex flex-col md:flex-row p-6 items-center gap-6">
                <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center shrink-0">
                  <Smartphone className="w-7 h-7 text-primary" />
                </div>
                <div className="flex-1 text-center md:text-left">
                  <h3 className="font-bold text-lg">{acc.name}</h3>
                  <p className="text-muted-foreground">{acc.phone}</p>
                  <div className="mt-2 flex items-center justify-center md:justify-start gap-2">
                    {getStatusBadge(acc.status)}
                  </div>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {acc.status !== 'connected' ? (
                    <Button 
                      onClick={() => handleConnect(acc.id)} 
                      className="bg-emerald-600 hover:bg-emerald-700"
                      disabled={connectingId === acc.id}
                    >
                      Подключить
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => handleDisconnect(acc.id)}>
                      Отключить
                    </Button>
                  )}
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(acc.id)} className="text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Card className="bg-blue-50 border-blue-100">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2 text-blue-800">
            <AlertCircle className="w-4 h-4" />
            Важная информация
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-blue-700">
          <ul className="list-disc pl-5 space-y-1">
            <li>Для работы системы телефон должен быть подключен к интернету (рекомендуется).</li>
            <li>Используйте только официальные версии WhatsApp.</li>
            <li>Избегайте массовых рассылок по новым контактам во избежание блокировки номера.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
