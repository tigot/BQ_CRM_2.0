'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { 
  Users as UsersIcon, 
  UserPlus, 
  Shield, 
  Search, 
  Lock, 
  Unlock, 
  Edit2,
  Phone,
  MoreVertical,
  CheckCircle2,
  XCircle,
  ShieldAlert
} from 'lucide-react'
import { usersArr as api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState<any[]>([])
  const [roles, setRoles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<any>(null)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role_name: 'manager',
    sip_enabled: true,
    whatsapp_enabled: true,
    pipeline_enabled: true,
    broadcast_enabled: false,
    clients_enabled: true,
    agents_enabled: false,
    dashboard_enabled: true
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [uRes, rRes] = await Promise.all([
        api.list(),
        api.roles()
      ])
      setUsers(uRes.data || [])
      setRoles(rRes.data || [])
    } catch (error: any) {
      toast.error(error.message || 'Ошибка загрузки данных')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenModal = (user: any = null) => {
    if (user) {
      setEditingUser(user)
      setFormData({
        name: user.name,
        email: user.email,
        password: '',
        phone: user.phone || '',
        role_name: user.roles?.[0]?.name || 'manager',
        sip_enabled: user.sip_enabled ?? true,
        whatsapp_enabled: user.whatsapp_enabled ?? true,
        pipeline_enabled: user.pipeline_enabled ?? true,
        broadcast_enabled: user.broadcast_enabled ?? false,
        clients_enabled: user.clients_enabled ?? true,
        agents_enabled: user.agents_enabled ?? false,
        dashboard_enabled: user.dashboard_enabled ?? true
      })
    } else {
      setEditingUser(null)
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        role_name: 'manager',
        sip_enabled: true,
        whatsapp_enabled: true,
        pipeline_enabled: true,
        broadcast_enabled: false,
        clients_enabled: true,
        agents_enabled: false,
        dashboard_enabled: true
      })
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingUser) {
        const updateData: any = { ...formData }
        if (!updateData.password) {
          delete updateData.password
        }
        await api.update(editingUser.id, updateData)
        toast.success('Пользователь обновлен')
      } else {
        await api.create(formData)
        toast.success('Пользователь создан')
      }
      setIsModalOpen(false)
      fetchData()
    } catch (error: any) {
      toast.error(error.message || 'Ошибка сохранения')
    }
  }

  const handleToggleBlock = async (id: string) => {
    try {
      await api.toggleBlock(id)
      toast.success('Статус изменен')
      fetchData()
    } catch (error: any) {
      toast.error(error.message || 'Ошибка блокировки')
    }
  }

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const getRoleBadge = (roleName: string) => {
    switch (roleName) {
      case 'super_admin': return <Badge className="bg-purple-500 hover:bg-purple-600">Super Admin</Badge>
      case 'administrator': return <Badge className="bg-amber-500 hover:bg-amber-600">Administrator</Badge>
      case 'manager': return <Badge variant="secondary">Менеджер</Badge>
      default: return <Badge variant="outline">{roleName}</Badge>
    }
  }

  // Только Super Admin может назначать роль Super Admin
  const availableRoles = roles.filter(r => 
    r.name !== 'super_admin' || currentUser?.role === 'super_admin'
  )

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground transition-colors duration-300">
      <Header title="Управление пользователями" />
      
      <main className="flex-1 p-4 md:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Поиск пользователей..." 
              className="pl-9 bg-card border-border"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => handleOpenModal()} className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground">
            <UserPlus className="w-4 h-4 mr-2" />
            Добавить пользователя
          </Button>
        </div>

        <Card className="border border-border shadow-lg overflow-hidden bg-card/50 backdrop-blur-sm">
          <CardHeader className="border-b border-border bg-muted/30">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold tracking-tight">Список сотрудников</CardTitle>
                <CardDescription className="text-muted-foreground">Управление ролями и доступом к системе</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-muted/50 border-b border-border">
                    <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Имя / Email</th>
                    <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Роль</th>
                    <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Телефон</th>
                    <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">Статус</th>
                    <th className="px-6 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider text-right">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-24 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <div className="relative">
                            <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
                            <div className="absolute inset-0 flex items-center justify-center">
                              <ShieldAlert className="w-5 h-5 text-primary/40" />
                            </div>
                          </div>
                          <span className="text-muted-foreground font-medium animate-pulse">Загрузка пользователей...</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-24 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <Search className="w-8 h-8 text-muted-foreground/30" />
                          <span className="text-muted-foreground">Пользователи не найдены</span>
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-muted/30 transition-all duration-200 group">
                      <td className="px-6 py-4">
                        <div className="font-semibold text-foreground group-hover:text-primary transition-colors">{u.name}</div>
                        <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                          {u.email}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {getRoleBadge(u.roles?.[0]?.name)}
                      </td>
                      <td className="px-6 py-4 text-muted-foreground font-medium">
                        {u.phone || '—'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5 max-w-[240px]">
                          {u.is_active ? (
                            <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-emerald-500/20 px-2 py-0">Активен</Badge>
                          ) : (
                            <Badge variant="secondary" className="bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border-rose-500/20 px-2 py-0">Блок</Badge>
                          )}
                          <div className="flex gap-1">
                            {u.sip_enabled && (
                              <div className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20" title="SIP">SIP</div>
                            )}
                            {u.whatsapp_enabled && (
                              <div className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-500/10 text-green-500 border border-green-500/20" title="WhatsApp">WA</div>
                            )}
                            {u.pipeline_enabled && (
                              <div className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20" title="Pipeline">PIPE</div>
                            )}
                            {u.broadcast_enabled && (
                              <div className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-500/10 text-purple-500 border border-purple-500/20" title="Broadcast">MSG</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right space-x-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="w-8 h-8 rounded-full text-muted-foreground hover:text-primary hover:bg-primary/10"
                          onClick={() => handleOpenModal(u)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className={cn(
                            "w-8 h-8 rounded-full transition-colors",
                            u.is_active 
                              ? "text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10" 
                              : "text-muted-foreground hover:text-emerald-500 hover:bg-emerald-500/10"
                          )}
                          onClick={() => handleToggleBlock(u.id)}
                          disabled={u.roles?.[0]?.name === 'super_admin' && currentUser?.role !== 'super_admin'}
                        >
                          {u.is_active ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px] bg-card border-border">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">{editingUser ? 'Изменить пользователя' : 'Создать пользователя'}</DialogTitle>
              <DialogDescription>
                Укажите данные сотрудника и назначьте роль для доступа к системе.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-5 py-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-semibold">ФИО</Label>
                <Input 
                  id="name" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="bg-background border-border"
                  placeholder="Иван Иванов"
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold">Email</Label>
                <Input 
                  id="email" 
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="bg-background border-border"
                  placeholder="name@bq.kz"
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-semibold">
                  {editingUser ? 'Новый пароль' : 'Пароль'}
                </Label>
                <Input 
                  id="password" 
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="bg-background border-border"
                  placeholder={editingUser ? 'Оставьте пустым для сохранения' : 'Минимум 8 знаков'}
                  required={!editingUser}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role" className="text-sm font-semibold">Роль</Label>
                <Select 
                  value={formData.role_name}
                  onValueChange={(v) => setFormData({...formData, role_name: v})}
                >
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder="Выберите роль" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border">
                    {availableRoles.map(r => (
                      <SelectItem key={r.id} value={r.name}>
                        {r.name === 'super_admin' ? 'Super Admin' : 
                         r.name === 'administrator' ? 'Administrator' : 
                         r.name === 'manager' ? 'Менеджер' : r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-4 p-4 rounded-xl border border-border bg-muted/20">
                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                  <Shield className="w-4 h-4 text-primary" />
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Доступы к модулям</Label>
                </div>
                <div className="grid grid-cols-2 gap-y-3 gap-x-4">
                  {[
                    { id: 'sip_enabled', label: 'SIP Звонки' },
                    { id: 'whatsapp_enabled', label: 'WhatsApp' },
                    { id: 'pipeline_enabled', label: 'Воронка' },
                    { id: 'broadcast_enabled', label: 'Рассылки' },
                    { id: 'clients_enabled', label: 'База клиентов' },
                    { id: 'agents_enabled', label: 'AI Агенты' },
                    { id: 'dashboard_enabled', label: 'Дашборд' }
                  ].map((item) => (
                    <div key={item.id} className="flex items-center gap-2 group cursor-pointer">
                      <input 
                        type="checkbox" 
                        id={item.id} 
                        checked={(formData as any)[item.id]} 
                        onChange={(e) => setFormData({...formData, [item.id]: e.target.checked})}
                        className="w-4 h-4 rounded border-border bg-background text-primary focus:ring-primary/20 accent-primary"
                      />
                      <Label htmlFor={item.id} className="text-xs font-medium cursor-pointer group-hover:text-primary transition-colors">{item.label}</Label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-semibold">Телефон</Label>
                <Input 
                  id="phone" 
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="bg-background border-border"
                  placeholder="+7 (___) ___-__-__"
                />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:gap-0 border-t border-border pt-6">
              <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="hover:bg-muted font-medium">
                Отмена
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-md shadow-primary/20">
                {editingUser ? 'Сохранить' : 'Создать'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
