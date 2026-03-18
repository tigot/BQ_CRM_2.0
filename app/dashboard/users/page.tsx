'use client'

import React, { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
    <div className="flex flex-col min-h-screen bg-slate-50/50">
      <Header title="Управление пользователями" />
      
      <main className="flex-1 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="Поиск пользователей..." 
              className="pl-9 bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button onClick={() => handleOpenModal()} className="bg-indigo-600 hover:bg-indigo-700">
            <UserPlus className="w-4 h-4 mr-2" />
            Добавить пользователя
          </Button>
        </div>

        <Card className="border-none shadow-sm overflow-hidden">
          <CardHeader className="bg-white border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-500" />
              <div>
                <CardTitle className="text-lg">Список сотрудников</CardTitle>
                <CardDescription>Управление ролями и доступом к системе</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Имя / Email</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Роль</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Телефон</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Статус</th>
                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right">Действие</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-20 text-center text-slate-500">
                        <div className="flex flex-col items-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mb-4" />
                          Загрузка пользователей...
                        </div>
                      </td>
                    </tr>
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-20 text-center text-slate-400">
                        Пользователи не найдены
                      </td>
                    </tr>
                  ) : filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{u.name}</div>
                        <div className="text-sm text-slate-500">{u.email}</div>
                      </td>
                      <td className="px-6 py-4">
                        {getRoleBadge(u.roles?.[0]?.name)}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {u.phone || '—'}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {u.is_active ? (
                            <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none px-1.5 py-0">Активен</Badge>
                          ) : (
                            <Badge variant="secondary" className="px-1.5 py-0">Блок</Badge>
                          )}
                          {u.sip_enabled && <Badge variant="outline" className="px-1 py-0 text-[10px] border-indigo-200 text-indigo-600">SIP</Badge>}
                          {u.whatsapp_enabled && <Badge variant="outline" className="px-1 py-0 text-[10px] border-green-200 text-green-600">WA</Badge>}
                          {u.pipeline_enabled && <Badge variant="outline" className="px-1 py-0 text-[10px] border-amber-200 text-amber-600">PIPE</Badge>}
                          {u.broadcast_enabled && <Badge variant="outline" className="px-1 py-0 text-[10px] border-purple-200 text-purple-600">MSG</Badge>}
                          {u.dashboard_enabled && <Badge variant="outline" className="px-1 py-0 text-[10px] border-blue-200 text-blue-600">DASH</Badge>}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-slate-600"
                          onClick={() => handleOpenModal(u)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className={u.is_active ? "text-rose-500 hover:text-rose-600" : "text-green-500 hover:text-green-600"}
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

      {/* Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle>{editingUser ? 'Изменить пользователя' : 'Создать пользователя'}</DialogTitle>
              <DialogDescription>
                Укажите данные сотрудника и назначьте роль для доступа к системе.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">ФИО</Label>
                <Input 
                  id="name" 
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  required 
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{editingUser ? 'Новый пароль (оставьте пустым чтобы не менять)' : 'Пароль'}</Label>
                <Input 
                  id="password" 
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  required={!editingUser}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Роль</Label>
                <Select 
                  value={formData.role_name}
                  onValueChange={(v) => setFormData({...formData, role_name: v})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите роль" />
                  </SelectTrigger>
                  <SelectContent>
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
              <div className="space-y-3 p-3 border rounded-lg bg-slate-50">
                <Label className="text-xs font-bold text-slate-500 uppercase">Доступы к модулям</Label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="sip_enabled" checked={formData.sip_enabled} onChange={(e) => setFormData({...formData, sip_enabled: e.target.checked})} />
                    <Label htmlFor="sip_enabled" className="text-sm cursor-pointer">SIP Звонки</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="wa_enabled" checked={formData.whatsapp_enabled} onChange={(e) => setFormData({...formData, whatsapp_enabled: e.target.checked})} />
                    <Label htmlFor="wa_enabled" className="text-sm cursor-pointer">WhatsApp</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="pipe_enabled" checked={formData.pipeline_enabled} onChange={(e) => setFormData({...formData, pipeline_enabled: e.target.checked})} />
                    <Label htmlFor="pipe_enabled" className="text-sm cursor-pointer">Воронка</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="bc_enabled" checked={formData.broadcast_enabled} onChange={(e) => setFormData({...formData, broadcast_enabled: e.target.checked})} />
                    <Label htmlFor="bc_enabled" className="text-sm cursor-pointer">Рассылки</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="cl_enabled" checked={formData.clients_enabled} onChange={(e) => setFormData({...formData, clients_enabled: e.target.checked})} />
                    <Label htmlFor="cl_enabled" className="text-sm cursor-pointer">База клиентов</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="ag_enabled" checked={formData.agents_enabled} onChange={(e) => setFormData({...formData, agents_enabled: e.target.checked})} />
                    <Label htmlFor="ag_enabled" className="text-sm cursor-pointer">AI Агенты</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="dash_enabled" checked={formData.dashboard_enabled} onChange={(e) => setFormData({...formData, dashboard_enabled: e.target.checked})} />
                    <Label htmlFor="dash_enabled" className="text-sm cursor-pointer">Дашборд</Label>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Телефон</Label>
                <Input 
                  id="phone" 
                  value={formData.phone}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Отмена</Button>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700">
                {editingUser ? 'Сохранить изменения' : 'Создать сотрудника'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
