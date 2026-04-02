'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import {
  Smartphone,
  Plus,
  Wifi,
  WifiOff,
  RefreshCw,
  QrCode,
  Trash2,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { whatsapp as whatsappApi } from '@/lib/api'
import type { WhatsAppAccount } from '@/lib/types'

// ─────────────────────────────────────────────────────────────────────────────
// Status config
// ─────────────────────────────────────────────────────────────────────────────
const statusConfig = {
  connected: {
    label: 'Подключен',
    color: 'bg-green-500',
    textColor: 'text-green-600',
    icon: Wifi,
  },
  disconnected: {
    label: 'Отключен',
    color: 'bg-red-500',
    textColor: 'text-red-600',
    icon: WifiOff,
  },
  connecting: {
    label: 'Подключение...',
    color: 'bg-amber-500',
    textColor: 'text-amber-600',
    icon: RefreshCw,
  },
  qr_required: {
    label: 'Требуется QR',
    color: 'bg-blue-500',
    textColor: 'text-blue-600',
    icon: QrCode,
  },
} as const

// ─────────────────────────────────────────────────────────────────────────────
// QR Dialog
// ─────────────────────────────────────────────────────────────────────────────
function QRDialog({
  account,
  onClose,
}: {
  account: WhatsAppAccount | null
  onClose: () => void
}) {
  const [qrData, setQrData] = useState<{ qrCode: string | null; status: string } | null>(null)
  const [loading, setLoading] = useState(false)
  const [waitSeconds, setWaitSeconds] = useState(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const fetchQR = useCallback(async (id: string) => {
    try {
      const res = await whatsappApi.getQR(id)
      setQrData(res)
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    if (!account) {
      setQrData(null)
      setWaitSeconds(0)
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (timerRef.current) clearInterval(timerRef.current)
      return
    }
    setLoading(true)
    setWaitSeconds(0)
    fetchQR(account.id).finally(() => setLoading(false))

    // Polling QR каждые 3 секунды
    intervalRef.current = setInterval(() => {
      if (qrData?.status === 'connected') {
        clearInterval(intervalRef.current!)
        onClose()
        return
      }
      fetchQR(account.id)
    }, 3000)

    // Счётчик секунд ожидания
    timerRef.current = setInterval(() => {
      setWaitSeconds((s) => s + 1)
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (timerRef.current) clearInterval(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account?.id])

  return (
    <Dialog open={!!account} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Сканируйте QR-код</DialogTitle>
          <DialogDescription>
            Откройте WhatsApp → Настройки → Связанные устройства → Привязка устройства
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center py-6">
          {loading ? (
            <div className="w-64 h-64 flex items-center justify-center">
              <Loader2 className="w-10 h-10 animate-spin text-muted-foreground" />
            </div>
          ) : qrData?.qrCode ? (
            <div className="w-64 h-64 bg-white rounded-lg flex items-center justify-center border-4 border-white shadow-lg p-2">
              {qrData.qrCode.startsWith('data:') ? (
                <img src={qrData.qrCode} alt="QR код" className="w-full h-full object-contain" />
              ) : (
                <div className="text-xs text-center text-muted-foreground break-all p-2">
                  QR код получен, но не является изображением.<br />
                  Статус: {qrData.status}
                </div>
              )}
            </div>
          ) : (
            <div className="w-64 h-64 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-muted rounded-lg">
              <Loader2 className="w-10 h-10 animate-spin text-muted-foreground" />
              <p className="text-sm text-muted-foreground text-center px-4">
                Запуск WhatsApp сервиса...
              </p>
              {waitSeconds > 5 && (
                <p className="text-xs text-muted-foreground text-center px-4">
                  ⏳ {waitSeconds}с — Chrome загружается, подождите до 60с
                </p>
              )}
            </div>
          )}
          <p className="text-sm text-muted-foreground mt-4 text-center">
            Номер: {account?.phone}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Статус: {qrData?.status ?? '—'}
          </p>
        </div>
        <Button variant="outline" onClick={onClose}>
          Закрыть
        </Button>
      </DialogContent>
    </Dialog>
  )
}


// ─────────────────────────────────────────────────────────────────────────────
// Add dialog
// ─────────────────────────────────────────────────────────────────────────────
function AddDialog({
  open,
  onClose,
  onAdded,
}: {
  open: boolean
  onClose: () => void
  onAdded: (account: WhatsAppAccount) => void
}) {
  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (!phone.trim() || !name.trim()) {
      setError('Заполните все поля')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await whatsappApi.create({ phone: phone.trim(), name: name.trim() })
      // API может вернуть { data: ... } или объект напрямую
      const account = (res as { data?: WhatsAppAccount }).data ?? (res as unknown as WhatsAppAccount)
      onAdded(account)
      setPhone('')
      setName('')
      onClose()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка при создании')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Добавить WhatsApp номер</DialogTitle>
          <DialogDescription>
            Введите данные нового номера для подключения
          </DialogDescription>
        </DialogHeader>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="add-phone">Номер телефона</FieldLabel>
            <Input
              id="add-phone"
              placeholder="+7 (777) 000-00-00"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={saving}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="add-name">Название</FieldLabel>
            <Input
              id="add-name"
              placeholder="Основной номер продаж"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
            />
          </Field>
        </FieldGroup>
        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive mt-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Отмена
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
            Добавить
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────
export default function WhatsAppPage() {
  const [accounts, setAccounts] = useState<WhatsAppAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [qrDialogAccount, setQrDialogAccount] = useState<WhatsAppAccount | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [connectingId, setConnectingId] = useState<string | null>(null)

  // Загрузить список с бэкенда
  const fetchAccounts = useCallback(async () => {
    try {
      setError(null)
      const res = await whatsappApi.list()
      const raw = Array.isArray(res) ? res : (res as { data: WhatsAppAccount[] }).data
      // Нормализуем: статус и агенты могут прийти null из БД
      const arr = (raw ?? []).map((a) => ({
        ...a,
        status: a.status ?? 'disconnected',
        assignedAgentIds: a.assignedAgentIds ?? [],
      }))
      setAccounts(arr)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchAccounts()
  }, [fetchAccounts])

  // Подключить / показать QR
  const handleConnect = async (account: WhatsAppAccount) => {
    setConnectingId(account.id)
    try {
      await whatsappApi.connect(account.id)
      // Обновить статус локально и открыть QR диалог
      setAccounts((prev) =>
        prev.map((a) => (a.id === account.id ? { ...a, status: 'connecting' } : a))
      )
      setQrDialogAccount({ ...account, status: 'connecting' })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка подключения')
    } finally {
      setConnectingId(null)
    }
  }

  // Переподключить (для connected → переподключить)
  const handleReconnect = async (account: WhatsAppAccount) => {
    setConnectingId(account.id)
    try {
      await whatsappApi.disconnect(account.id)
      await whatsappApi.connect(account.id)
      setAccounts((prev) =>
        prev.map((a) => (a.id === account.id ? { ...a, status: 'connecting' } : a))
      )
      setQrDialogAccount({ ...account, status: 'connecting' })
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка переподключения')
    } finally {
      setConnectingId(null)
    }
  }

  // Удалить аккаунт
  const handleDelete = async (accountId: string) => {
    if (!confirm('Удалить этот WhatsApp номер?')) return
    setDeletingId(accountId)
    try {
      await whatsappApi.delete(accountId)
      setAccounts((prev) => prev.filter((a) => a.id !== accountId))
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка удаления')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="WhatsApp номера" />
      <div className="flex-1 overflow-auto p-6">
        {/* Заголовок */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Управление номерами</h2>
            <p className="text-muted-foreground">
              Подключите WhatsApp номера для общения с клиентами
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={fetchAccounts} disabled={loading} title="Обновить">
              <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            </Button>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Добавить номер
            </Button>
          </div>
        </div>

        {/* Ошибка */}
        {error && (
          <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg px-4 py-3 mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
            <Button variant="ghost" size="sm" className="ml-auto h-auto p-0" onClick={() => setError(null)}>
              ×
            </Button>
          </div>
        )}

        {/* Warning banner */}
        <Card className="mb-6 border-amber-500/50 bg-amber-500/5">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <h4 className="font-medium text-amber-600">Важно</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  WhatsApp Web требует активного подключения через QR-код.
                  Телефон с WhatsApp должен быть в сети для работы интеграции.
                  Для production среды рекомендуется использовать официальный WhatsApp Business API.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Загрузка */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : accounts.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Smartphone className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">Нет подключенных номеров</h3>
              <p className="text-muted-foreground mb-4">
                Добавьте WhatsApp номер для начала работы
              </p>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Добавить номер
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((account) => {
              const statusKey = (account.status as string) in statusConfig
                ? (account.status as keyof typeof statusConfig)
                : 'disconnected'
              const status = statusConfig[statusKey]
              const StatusIcon = status.icon
              const isConnecting = connectingId === account.id
              const isDeleting = deletingId === account.id

              return (
                <Card key={account.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <Smartphone className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{account.name}</CardTitle>
                          <CardDescription className="font-mono">
                            {account.phone}
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className={cn('w-2 h-2 rounded-full', status.color)} />
                        <span className={cn('text-xs font-medium', status.textColor)}>
                          {status.label}
                        </span>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {/* Назначенные агенты */}
                    <div className="mb-4">
                      <p className="text-xs text-muted-foreground mb-2">Назначенные агенты:</p>
                      <div className="flex flex-wrap gap-1">
                        {account.assignedAgentIds && account.assignedAgentIds.length > 0 ? (
                          account.assignedAgentIds.map((id) => (
                            <Badge key={id} variant="secondary" className="text-xs">
                              {id}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-muted-foreground">Не назначены</span>
                        )}
                      </div>
                    </div>

                    {/* Действия */}
                    <div className="flex gap-2">
                      {account.status === 'disconnected' || account.status === 'qr_required' ? (
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-1"
                          disabled={isConnecting}
                          onClick={() => handleConnect(account)}
                        >
                          {isConnecting ? (
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                          ) : (
                            <QrCode className="w-4 h-4 mr-1" />
                          )}
                          Показать QR
                        </Button>
                      ) : account.status === 'connecting' ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          disabled={isConnecting}
                          onClick={() => setQrDialogAccount(account)}
                        >
                          <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                          Ожидание QR...
                        </Button>
                      ) : (
                        <div className="flex flex-col gap-2 flex-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            disabled={isConnecting}
                            onClick={() => handleReconnect(account)}
                          >
                            {isConnecting ? (
                              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                            ) : (
                              <RefreshCw className="w-4 h-4 mr-1" />
                            )}
                            Переподключить
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            className="w-full text-xs"
                            onClick={async () => {
                              try {
                                await whatsappApi.sync(account.id, 100)
                                alert('Синхронизация запущена. Сообщения появятся в чате в течение нескольких минут.')
                              } catch (e: any) {
                                alert('Ошибка: ' + e.message)
                              }
                            }}
                          >
                            <RefreshCw className="w-3 h-3 mr-1" />
                            Синхронизировать историю
                          </Button>
                        </div>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:text-destructive"
                        disabled={isDeleting}
                        onClick={() => handleDelete(account.id)}
                        title="Удалить"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Диалог добавления */}
      <AddDialog
        open={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onAdded={(acc) => {
          if (!acc) return
          setAccounts((prev) => [...prev, {
            ...acc,
            status: acc.status ?? 'disconnected',
            assignedAgentIds: acc.assignedAgentIds ?? [],
          }])
        }}
      />

      {/* QR диалог */}
      <QRDialog
        account={qrDialogAccount}
        onClose={() => {
          setQrDialogAccount(null)
          fetchAccounts() // обновить статус после закрытия QR
        }}
      />
    </div>
  )
}
