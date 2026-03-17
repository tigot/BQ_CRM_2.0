'use client'

import { useState } from 'react'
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
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { FieldGroup, Field, FieldLabel } from '@/components/ui/field'
import {
  Smartphone,
  Plus,
  Wifi,
  WifiOff,
  RefreshCw,
  QrCode,
  Trash2,
  Settings,
  Bot,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { whatsappAccounts as initialAccounts, aiAgents } from '@/lib/data'
import type { WhatsAppAccount } from '@/lib/types'

export default function WhatsAppPage() {
  const [accounts, setAccounts] = useState<WhatsAppAccount[]>(initialAccounts)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [qrDialogAccount, setQrDialogAccount] = useState<WhatsAppAccount | null>(null)

  const handleReconnect = (accountId: string) => {
    setAccounts(accounts.map(acc =>
      acc.id === accountId
        ? { ...acc, status: 'connecting' }
        : acc
    ))
    // Simulate reconnection
    setTimeout(() => {
      setAccounts(prev => prev.map(acc =>
        acc.id === accountId
          ? { ...acc, status: 'connected' }
          : acc
      ))
    }, 2000)
  }

  const handleShowQR = (account: WhatsAppAccount) => {
    setQrDialogAccount({
      ...account,
      status: 'qr_required',
      qrCode: 'demo-qr-code', // In production, this would be real QR data
    })
  }

  const handleDelete = (accountId: string) => {
    setAccounts(accounts.filter(acc => acc.id !== accountId))
  }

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
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="WhatsApp номера" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Управление номерами</h2>
            <p className="text-muted-foreground">
              Подключите WhatsApp номера для общения с клиентами
            </p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Добавить номер
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Добавить WhatsApp номер</DialogTitle>
                <DialogDescription>
                  Введите данные нового номера для подключения
                </DialogDescription>
              </DialogHeader>
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="phone">Номер телефона</FieldLabel>
                  <Input
                    id="phone"
                    placeholder="+7 (777) 000-00-00"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="name">Название</FieldLabel>
                  <Input
                    id="name"
                    placeholder="Основной номер продаж"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="agent">AI агент по умолчанию</FieldLabel>
                  <Select>
                    <SelectTrigger id="agent">
                      <SelectValue placeholder="Выберите агента" />
                    </SelectTrigger>
                    <SelectContent>
                      {aiAgents.map(agent => (
                        <SelectItem key={agent.id} value={agent.id}>
                          {agent.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
              <div className="flex justify-end gap-3 mt-4">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Отмена
                </Button>
                <Button onClick={() => setIsAddDialogOpen(false)}>
                  Добавить
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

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

        {/* Accounts grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map((account) => {
            const status = statusConfig[account.status]
            const StatusIcon = status.icon
            const assignedAgents = aiAgents.filter(a => 
              account.assignedAgentIds.includes(a.id)
            )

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
                  {/* Assigned agents */}
                  <div className="mb-4">
                    <p className="text-xs text-muted-foreground mb-2">AI агенты:</p>
                    <div className="flex flex-wrap gap-1">
                      {assignedAgents.length > 0 ? (
                        assignedAgents.map(agent => (
                          <Badge key={agent.id} variant="secondary" className="text-xs">
                            <Bot className="w-3 h-3 mr-1" />
                            {agent.name}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-xs text-muted-foreground">Не назначены</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    {account.status === 'disconnected' || account.status === 'qr_required' ? (
                      <Button
                        variant="default"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleShowQR(account)}
                      >
                        <QrCode className="w-4 h-4 mr-1" />
                        Показать QR
                      </Button>
                    ) : account.status === 'connecting' ? (
                      <Button variant="outline" size="sm" className="flex-1" disabled>
                        <RefreshCw className="w-4 h-4 mr-1 animate-spin" />
                        Подключение...
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleReconnect(account.id)}
                      >
                        <RefreshCw className="w-4 h-4 mr-1" />
                        Переподключить
                      </Button>
                    )}
                    <Button variant="ghost" size="icon">
                      <Settings className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDelete(account.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {accounts.length === 0 && (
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
        )}
      </div>

      {/* QR Code Dialog */}
      <Dialog open={!!qrDialogAccount} onOpenChange={() => setQrDialogAccount(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Сканируйте QR-код</DialogTitle>
            <DialogDescription>
              Откройте WhatsApp на телефоне, перейдите в Настройки {'>'} Связанные устройства {'>'} Привязка устройства и отсканируйте код
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center py-6">
            {/* Placeholder QR code */}
            <div className="w-64 h-64 bg-white rounded-lg flex items-center justify-center border-8 border-white shadow-lg">
              <div className="w-full h-full bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyMSAyMSI+PHBhdGggZmlsbD0iIzAwMCIgZD0iTTAgMGg3djdIMHpNMTQgMGg3djdoLTd6TTAgMTRoN3Y3SDB6TTIgMmgzdjNoLTN6TTE2IDJoM3YzaC0zek0yIDE2aDN2M2gtM3pNOCA4aDV2NUg4ek0xMCA4aDFWOWgtMXpNOCAxMGgxdjFIOHpNMTIgMTBoMXYxaC0xek04IDEyaDFWMTNIOHpNMTAgMTBoM3YzaC0zek0xNCAxMGgxdjFoLTF6TTE0IDE0aDd2N2gtN3pNMTYgMTZoM3YzaC0zeiIvPjwvc3ZnPg==')] bg-contain" />
            </div>
            <p className="text-sm text-muted-foreground mt-4 text-center">
              Номер: {qrDialogAccount?.phone}
            </p>
          </div>
          <Button variant="outline" onClick={() => setQrDialogAccount(null)}>
            Закрыть
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}
