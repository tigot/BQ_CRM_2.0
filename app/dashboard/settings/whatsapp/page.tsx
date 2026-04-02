'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { 
  Plus, 
  Trash2, 
  Smartphone,
  QrCode,
  Power,
  Loader2,
  AlertCircle,
  ShieldCheck
} from 'lucide-react'
import { whatsapp as api } from '@/lib/api'
import { toast } from 'sonner'
import type { WhatsAppAccount } from '@/lib/types'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export default function WhatsAppSettingsPage() {
  const [items, setItems] = useState<WhatsAppAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [isQrOpen, setIsQrOpen] = useState(false)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [qrLoading, setQrLoading] = useState(false)
  const [activeQrAccountId, setActiveQrAccountId] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    const handleStatus = (e: Event) => {
      const customEvent = e as CustomEvent
      const data = customEvent.detail
      
      // Обновляем список, если статус поменялся
      setItems(prev => prev.map(item => 
        item.id === data.id ? { ...item, status: data.status } : item
      ))

      // Если сейчас открыт диалог для этого аккаунта и пришел qrCode
      if (activeQrAccountId === data.id) {
        if (data.qr_code) {
          setQrCode(data.qr_code)
          setQrLoading(false)
        }
        if (data.status === 'connected') {
          toast.success('Успешное подключение!')
          setIsQrOpen(false)
        }
      }
    }

    window.addEventListener('whatsapp:status', handleStatus)
    return () => window.removeEventListener('whatsapp:status', handleStatus)
  }, [activeQrAccountId])

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await api.list()
      setItems(data.data || [])
    } catch (err: any) {
      toast.error('Ошибка загрузки: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleAdd = async () => {
    if (!newName || !newPhone) {
      toast.error('Заполните все поля')
      return
    }
    try {
      await api.create({ name: newName, phone: newPhone })
      toast.success('Аккаунт добавлен')
      setIsAdding(false)
      setNewName('')
      setNewPhone('')
      loadData()
    } catch (err: any) {
      toast.error('Ошибка добавления: ' + err.message)
    }
  }

  const handleConnect = async (id: string) => {
    try {
      setQrLoading(true)
      setQrCode(null)
      setIsQrOpen(true)
      setActiveQrAccountId(id)
      const res = await api.connect(id) as any
      if (res.qr) {
        setQrCode(res.qr)
        setQrLoading(false)
      } else if (res.status === 'connected') {
        toast.success('Уже подключено')
        setIsQrOpen(false)
        loadData()
        return
      }
      // Резервный polling: опрашиваем QR через REST, если WebSocket не доставил
      const pollQR = async () => {
        for (let i = 0; i < 20; i++) {
          await new Promise(r => setTimeout(r, 3000))
          try {
            const qrRes = await api.getQR(id) as any
            if (qrRes.status === 'connected') {
              toast.success('Успешное подключение!')
              setIsQrOpen(false)
              setActiveQrAccountId(null)
              loadData()
              return
            }
            if (qrRes.qr_code) {
              setQrCode(qrRes.qr_code)
              setQrLoading(false)
            }
          } catch { break }
        }
      }
      pollQR()
    } catch (err: any) {
      toast.error('Ошибка подключения: ' + err.message)
      setIsQrOpen(false)
      setActiveQrAccountId(null)
    }
  }

  const handleDisconnect = async (id: string) => {
    if (!confirm('Отключить аккаунт?')) return
    try {
      await api.disconnect(id)
      toast.success('Отключено')
      loadData()
    } catch (err: any) {
      toast.error('Ошибка: ' + err.message)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить аккаунт из базы?')) return
    try {
      await api.delete(id)
      toast.success('Удалено')
      loadData()
    } catch (err: any) {
      toast.error('Ошибка: ' + err.message)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Настройки WhatsApp" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Подключения WhatsApp</h2>
            <p className="text-muted-foreground">
              {loading ? 'Загрузка...' : `Всего аккаунтов: ${items.length}`}
            </p>
          </div>
          <Dialog open={isAdding} onOpenChange={setIsAdding}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Добавить номер
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Новый WhatsApp номер</DialogTitle>
                <DialogDescription>Введите название и номер телефона для идентификации.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Название (для системы)</Label>
                  <Input 
                    placeholder="Например: Отдел продаж" 
                    value={newName} 
                    onChange={e => setNewName(e.target.value)} 
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Номер телефона</Label>
                  <Input 
                    placeholder="77001234567" 
                    value={newPhone} 
                    onChange={e => setNewPhone(e.target.value)} 
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAdding(false)}>Отмена</Button>
                <Button onClick={handleAdd}>Добавить</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-muted-foreground border-2 border-dashed rounded-xl">
            <Smartphone className="w-10 h-10 mx-auto mb-3 opacity-10" />
            <h3 className="font-bold mb-2">Нет подключений</h3>
            <p className="text-sm mb-6">Добавьте ваш первый номер WhatsApp для начала работы.</p>
            <Button onClick={() => setIsAdding(true)}>Добавить номер</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map(item => (
              <Card key={item.id} className="overflow-hidden hover:shadow-md transition-shadow">
                <CardHeader className="pb-4 border-b">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center border transition-colors",
                        item.status === 'connected' 
                          ? "bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-900/20 dark:border-emerald-800 dark:text-emerald-400" 
                          : "bg-muted text-muted-foreground"
                      )}>
                        <Smartphone className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle className="text-base">{item.name}</CardTitle>
                        <CardDescription className="font-mono text-xs">{item.phone}</CardDescription>
                      </div>
                    </div>
                    <Badge 
                      variant={item.status === 'connected' ? 'secondary' : 'outline'} 
                      className={cn(
                        "rounded-full px-2",
                        item.status === 'connected' && "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 border-none"
                      )}
                    >
                      {item.status === 'connected' ? 'В сети' : 'Отключен'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                   <div className="grid grid-cols-2 gap-2">
                      <div className="p-3 rounded-lg bg-muted/50 border flex flex-col items-center gap-1 text-xs">
                         <span className="font-semibold text-sm">Active</span>
                         <span className="text-muted-foreground uppercase tracking-wider text-[10px]">Status</span>
                      </div>
                      <div className="p-3 rounded-lg border flex flex-col items-center justify-center gap-1 text-xs bg-primary/5 border-primary/20">
                         <div className="flex items-center gap-2">
                           <span className="font-semibold text-sm">Авто-ИИ</span>
                           <Switch 
                             checked={item.isAiActive ?? false}
                             onCheckedChange={async (checked) => {
                               try {
                                 await api.update(item.id, { is_ai_active: checked } as any)
                                 setItems(items.map(i => i.id === item.id ? { ...i, isAiActive: checked } : i))
                                 toast.success(checked ? 'Автоответчик включен' : 'Автоответчик выключен')
                               } catch (err: any) {
                                 console.error(err)
                                 toast.error('Ошибка: ' + (err.response?.data?.message || err.message))
                               }
                             }}
                           />
                         </div>
                         <span className="text-muted-foreground uppercase tracking-wider text-[10px]">
                           {item.isAiActive ? 'Активен' : 'Отключен'}
                         </span>
                      </div>
                   </div>

                   <div className="flex gap-2">
                      {item.status !== 'connected' ? (
                        <Button className="flex-1 gap-2" size="sm" onClick={() => handleConnect(item.id)}>
                          <QrCode className="w-4 h-4" />
                          Подключить
                        </Button>
                      ) : (
                        <Button className="flex-1 gap-2" variant="outline" size="sm" onClick={() => handleDisconnect(item.id)}>
                          <Power className="w-4 h-4" />
                          Отключить
                        </Button>
                      )}
                      <Button variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(item.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                   </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* QR Code Dialog */}
      <Dialog open={isQrOpen} onOpenChange={(v) => {
        setIsQrOpen(v)
        if (!v) setActiveQrAccountId(null)
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Подключение WhatsApp</DialogTitle>
            <DialogDescription>Отсканируйте QR-код в приложении WhatsApp на вашем телефоне.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-6 gap-6">
            <div className="relative p-4 bg-white rounded-xl border flex items-center justify-center min-h-[250px] min-w-[250px]">
              {qrLoading ? (
                <Loader2 className="w-10 h-10 animate-spin text-primary opacity-20" />
              ) : qrCode ? (
                <img src={qrCode} alt="WhatsApp QR Code" className="w-full h-full" />
              ) : (
                <div className="flex flex-col items-center text-center gap-2 text-muted-foreground">
                  <AlertCircle className="w-10 h-10 opacity-20" />
                  <p className="text-xs">Ошибка генерации кода</p>
                </div>
              )}
            </div>
            <div className="space-y-3 w-full">
               <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                  <ShieldCheck className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
                     Используйте официальный клиент WhatsApp. Ваши данные защищены сквозным шифрованием.
                  </p>
               </div>
               <Button className="w-full" variant="outline" onClick={() => setIsQrOpen(false)}>Отмена</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
