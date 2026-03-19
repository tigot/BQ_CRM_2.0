'use client'

import React from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'

interface UserFormModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
  formData: any
  setFormData: (data: any) => void
  editingUser: any
  availableRoles: any[]
}

const accessModules = [
  { id: 'sip_enabled', label: 'SIP Звонки' },
  { id: 'whatsapp_enabled', label: 'WhatsApp' },
  { id: 'pipeline_enabled', label: 'Воронка' },
  { id: 'broadcast_enabled', label: 'Рассылки' },
  { id: 'clients_enabled', label: 'База клиентов' },
  { id: 'agents_enabled', label: 'AI Агенты' },
  { id: 'dashboard_enabled', label: 'Дашборд' },
]

export function UserFormModal({
  isOpen,
  onClose,
  onSubmit,
  formData,
  setFormData,
  editingUser,
  availableRoles
}: UserFormModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden bg-white/95 backdrop-blur-md dark:bg-slate-900/95 border-slate-200 dark:border-slate-800">
        <form onSubmit={onSubmit} className="flex flex-col h-full">
          <div className="p-6 pb-4 bg-slate-50/50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {editingUser ? 'Изменить пользователя' : 'Создать пользователя'}
              </DialogTitle>
              <DialogDescription className="text-slate-500 mt-1.5 text-sm">
                Укажите данные сотрудника и назначьте роль для доступа к системе.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="grid gap-5 p-6 overflow-y-auto max-h-[60vh]">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium text-slate-700 dark:text-slate-300">ФИО</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                className="h-10 transition-colors focus-visible:ring-indigo-500"
                placeholder="Иванов Иван"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-slate-700 dark:text-slate-300">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="h-10 transition-colors focus-visible:ring-indigo-500"
                  placeholder="ivan@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium text-slate-700 dark:text-slate-300">Телефон</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="h-10 transition-colors focus-visible:ring-indigo-500"
                  placeholder="+7 (000) 000-0000"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {editingUser ? 'Новый пароль' : 'Пароль'}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!editingUser}
                  className="h-10 transition-colors focus-visible:ring-indigo-500"
                  placeholder={editingUser ? '(оставьте пустым чтобы не менять)' : 'Надежный пароль'}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role" className="text-sm font-medium text-slate-700 dark:text-slate-300">Роль</Label>
                <Select
                  value={formData.role_name}
                  onValueChange={(v) => setFormData({ ...formData, role_name: v })}
                >
                  <SelectTrigger className="h-10 transition-colors focus:ring-indigo-500">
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
            </div>

            <div className="mt-2 space-y-4 p-5 rounded-xl border border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/50 shadow-inner">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold tracking-widest text-slate-500 uppercase">Доступы к модулям</Label>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-3">
                {accessModules.map(({ id, label }) => (
                  <div key={id} className="flex items-center space-x-3 rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                    <Checkbox 
                      id={id} 
                      checked={formData[id]} 
                      onCheckedChange={(checked) => setFormData({ ...formData, [id]: !!checked })}
                      className="data-[state=checked]:bg-indigo-600 data-[state=checked]:border-indigo-600 h-4 w-4"
                    />
                    <Label htmlFor={id} className="text-sm font-medium text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                      {label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="p-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-800">
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="ghost" onClick={onClose} className="rounded-lg text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100">
                Отмена
              </Button>
              <Button type="submit" className="rounded-lg bg-indigo-600 px-6 text-white shadow-md transition-all hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 hover:shadow-lg hover:shadow-indigo-500/20 active:scale-95">
                {editingUser ? 'Сохранить изменения' : 'Создать сотрудника'}
              </Button>
            </DialogFooter>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
