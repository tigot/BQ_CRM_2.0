'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, Trash2, Link as LinkIcon, RefreshCw, Bot, Camera, Loader2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { instagram } from '@/lib/api'

interface InstagramAccount {
  id: number
  username: string
  name: string
  is_active: boolean
  is_ai_active: boolean
  status: 'connected' | 'disconnected' | 'error' | 'connecting'
}

export default function InstagramSettingsPage() {
  const [accounts, setAccounts] = useState<InstagramAccount[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', username: '', password: '' })
  const [submitting, setSubmitting] = useState(false)

  const loadData = async () => {
    try {
      const res = await instagram.list()
      // API returns the direct array because we did response()->json(InstagramAccount::all());
      setAccounts(Array.isArray(res) ? res : (res as any).data || [])
    } catch (e: any) {
      toast.error('Ошибка загрузки: ' + e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    const interval = setInterval(loadData, 5000)
    return () => clearInterval(interval)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await instagram.create({
        name: form.name,
        username: form.username,
        password: form.password,
      })
      toast.success('Аккаунт добавлен')
      setOpen(false)
      setForm({ name: '', username: '', password: '' })
      loadData()
    } catch (error: any) {
      toast.error('Ошибка: ' + error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const [actionLoading, setActionLoading] = useState<number | null>(null)

  const handleDelete = async (id: number) => {
    setActionLoading(id)
    try {
      await instagram.delete(id.toString())
      toast.success('Удалено')
      loadData()
    } catch (e: any) {
      toast.error('Ошибка: ' + e.message)
    } finally {
      setActionLoading(null)
    }
  }

  const handleConnect = async (id: number) => {
    setActionLoading(id)
    try {
      toast.info('Начинаем подключение к Instagram... Это может занять до 60 секунд', { duration: 8000 })
      await instagram.connect(id.toString())
      toast.success('Авторизация запущена успешно')
      loadData()
    } catch (e: any) {
      toast.error('Ошибка авторизации: ' + e.message)
    } finally {
      setActionLoading(null)
    }
  }

  const toggleStatus = async (id: number, key: 'is_active' | 'is_ai_active', val: boolean) => {
    try {
      await instagram.update(id.toString(), { [key]: val })
      loadData()
    } catch {}
  }

  return (
    <div className="flex flex-col h-full bg-slate-50/50 dark:bg-zinc-950">
      <Header />
      <main className="flex-1 p-6 overflow-auto">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 flex items-center gap-2">
                <Camera className="w-6 h-6 text-pink-500" /> Instagram Интеграция 
                <Badge variant="outline" className="ml-2 text-yellow-500 border-yellow-500/50 bg-yellow-500/10">Unofficial API</Badge>
              </h1>
              <p className="text-muted-foreground mt-1">
                Подключение аккаунтов Instagram через приватное API для автоматизации Direct.
                Внимание: Используйте технические аккаунты, так как есть риск блокировки со стороны Meta.
              </p>
            </div>
            
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 mr-2" /> Добавить аккаунт</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Добавить Instagram</DialogTitle>
                  <DialogDescription>
                    Введите данные для авторизации в Instagram App.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Название (для себя)</Label>
                    <Input required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Основной рабочий" />
                  </div>
                  <div className="space-y-2">
                    <Label>Логин (Username)</Label>
                    <Input required value={form.username} onChange={e => setForm(p => ({ ...p, username: e.target.value }))} placeholder="bqcrm.kz" />
                  </div>
                  <div className="space-y-2">
                    <Label>Пароль</Label>
                    <Input required type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="••••••••" />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? 'Сохранение...' : 'Сохранить аккаунт'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          {loading && accounts.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground">Загрузка...</div>
          ) : accounts.length === 0 ? (
            <Card className="p-12 text-center border-dashed">
              <Camera className="w-12 h-12 mx-auto mb-4 text-muted-foreground/30" />
              <h3 className="text-lg font-medium">Нет подключенных аккаунтов</h3>
              <p className="text-sm text-muted-foreground mt-2">
                Добавьте свой первый Instagram аккаунт, чтобы получать сообщения из Direct.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accounts.map(acc => (
                <Card key={acc.id} className={!acc.is_active ? 'opacity-50' : ''}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{acc.name || acc.username}</CardTitle>
                        <CardDescription>@{acc.username}</CardDescription>
                      </div>
                      <Badge variant={acc.status === 'connected' ? 'default' : acc.status === 'error' ? 'destructive' : 'secondary'} className="capitalize">
                        {acc.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/40">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">Аккаунт включен</span>
                          <span className="text-xs text-muted-foreground">Синхронизация сообщений</span>
                        </div>
                        <Switch checked={acc.is_active} onCheckedChange={(v) => toggleStatus(acc.id, 'is_active', v)} />
                      </div>

                      <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/40">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium flex items-center gap-1.5"><Bot className="w-4 h-4 text-primary" /> AI Автоответчик</span>
                          <span className="text-xs text-muted-foreground">ИИ отвечает клиентам 24/7</span>
                        </div>
                        <Switch checked={acc.is_ai_active} disabled={!acc.is_active} onCheckedChange={(v) => toggleStatus(acc.id, 'is_ai_active', v)} />
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2 border-t border-border">
                      {acc.status !== 'connected' && acc.status !== 'connecting' && (
                        <Button className="flex-1" size="sm" onClick={() => handleConnect(acc.id)} disabled={actionLoading === acc.id}>
                          {actionLoading === acc.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LinkIcon className="w-4 h-4 mr-2" />} 
                          {actionLoading === acc.id ? 'Подключаем...' : 'Подключить'}
                        </Button>
                      )}
                      {(acc.status === 'connected' || acc.status === 'connecting') && (
                        <Button className="flex-1" size="sm" variant="outline" disabled>
                          <RefreshCw className={`w-4 h-4 mr-2 ${acc.status === 'connecting' ? 'animate-spin' : ''}`} />
                          {acc.status === 'connecting' ? 'В процессе...' : 'Подключено'}
                        </Button>
                      )}
                      
                      <Button variant="destructive" size="icon" className="shrink-0" onClick={() => handleDelete(acc.id)} disabled={actionLoading === acc.id}>
                        {actionLoading === acc.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
