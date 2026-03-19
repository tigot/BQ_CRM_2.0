'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Plus, 
  Trash2, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Smartphone,
  QrCode,
  Link2,
  Power,
  Loader2,
  User,
  Settings,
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
  const [selectedAccount, setSelectedAccount] = useState<WhatsAppAccount | null>(null)
  const [isQrOpen, setIsQrOpen] = useState(false)
  const [qrCode, setQrCode] = useState<string | null>(null)
  const [qrLoading, setQrLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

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
      setIsQrOpen(true)
      const res = await api.connect(id) as any
      if (res.qr) {
        setQrCode(res.qr)
      } else if (res.status === 'connected') {
        toast.success('Уже подключено')
        setIsQrOpen(false)
        loadData()
      }
    } catch (err: any) {
      toast.error('Ошибка подключения: ' + err.message)
      setIsQrOpen(false)
    } finally {
      setQrLoading(false)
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
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <Header title="Настройки WhatsApp" />
      <div className="flex-1 p-6 overflow-auto">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Подключения WhatsApp</h2>
            <p className="text-muted-foreground text-sm font-medium">Управляйте вашими бизнес-номерами для автоматизации общения.</p>
          </div>
          <Dialog open={isAdding} onOpenChange={setIsAdding}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Добавить номер
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] dark:bg-slate-950 dark:border-slate-800">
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
                    className="dark:bg-slate-900"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Номер телефона</Label>
                  <Input 
                    placeholder="77001234567" 
                    value={newPhone} 
                    onChange={e => setNewPhone(e.target.value)} 
                    className="dark:bg-slate-900"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAdding(false)}>Отмена</Button>
                <Button onClick={handleAdd}>Добавить анкету</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map(item => (
            <Card key={item.id} className="dark:bg-slate-950 dark:border-slate-800 shadow-sm border-slate-200/60 overflow-hidden group">
              <CardHeader className="pb-4 border-b dark:border-slate-900/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center border transition-colors",
                      item.status === 'connected' ? "bg-emerald-50 border-emerald-100 text-emerald-600 dark:bg-emerald-900/20 dark:border-emerald-800" : "bg-slate-50 border-slate-100 text-slate-400 dark:bg-slate-900 dark:border-slate-800"
                    )}>
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold">{item.name}</CardTitle>
                      <CardDescription className="font-mono text-[11px]">{item.phone}</CardDescription>
                    </div>
                  </div>
                  <Badge variant={item.status === 'connected' ? 'secondary' : 'outline'} className={cn(
                    "rounded-full px-2 text-[10px] font-bold uppercase tracking-wider",
                    item.status === 'connected' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 border-none" : ""
                  )}>
                    {item.status === 'connected' ? 'В сети' : 'Отключен'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                 <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-muted-foreground uppercase tracking-widest">
                    <div className="p-3 rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex flex-col items-center gap-1">
                       <span className="text-slate-900 dark:text-white text-sm">Active</span>
                       <span>Status</span>
                    </div>
                    <div className="p-3 rounded-lg bg-slate-50/50 dark:bg-slate-900/50 border border-slate-100 dark:border-slate-800 flex flex-col items-center gap-1">
                       <span className="text-slate-900 dark:text-white text-sm">V.2.0</span>
                       <span>System</span>
                    </div>
                 </div>

                 <div className="flex gap-2">
                    {item.status !== 'connected' ? (
                      <Button className="flex-1 gap-2" size="sm" onClick={() => handleConnect(item.id)}>
                        <QrCode className="w-4 h-4" />
                        Подключить
                      </Button>
                    ) : (
                      <Button className="flex-1 gap-2 border-rose-200 text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-900/10" variant="outline" size="sm" onClick={() => handleDisconnect(item.id)}>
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

          {items.length === 0 && !loading && (
            <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-2 dark:bg-slate-950/50">
              <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-slate-900 flex items-center justify-center mb-4 text-slate-300">
                <Smartphone className="w-8 h-8 opacity-20" />
              </div>
              <h3 className="font-bold mb-1">Нет подключений</h3>
              <p className="text-sm text-muted-foreground mb-6">Добавьте ваш первый номер WhatsApp для начала работы.</p>
              <Button onClick={() => setIsAdding(true)}>Добавить номер</Button>
            </Card>
          )}

          {loading && (
            <div className="col-span-full py-20 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground font-medium">Загрузка данных...</p>
            </div>
          )}
        </div>
      </div>

      <Dialog open={isQrOpen} onOpenChange={setIsQrOpen}>
        <DialogContent className="sm:max-w-md dark:bg-slate-950 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">Подключение WhatsApp</DialogTitle>
            <DialogDescription>Отсканируйте QR-код в приложении WhatsApp на вашем телефоне.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center py-6 gap-6">
            <div className="relative p-4 bg-white rounded-2xl shadow-inner border border-slate-100 flex items-center justify-center min-h-[250px] min-w-[250px]">
              {qrLoading ? (
                <Loader2 className="w-10 h-10 animate-spin text-primary opacity-20" />
              ) : qrCode ? (
                <img src={qrCode} alt="WhatsApp QR Code" className="w-full h-full" />
              ) : (
                <div className="flex flex-col items-center text-center gap-2 text-muted-foreground">
                  <AlertCircle className="w-10 h-10 opacity-20" />
                  <p className="text-xs font-medium">Ошибка генерации кода</p>
                </div>
              )}
            </div>
            <div className="space-y-3 w-full">
               <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-50/50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
                  <ShieldCheck className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                  <p className="text-xs font-medium text-blue-700 dark:text-blue-300 leading-relaxed">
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
