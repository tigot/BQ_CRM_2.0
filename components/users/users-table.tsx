'use client'

import React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Edit2, Lock, Unlock } from 'lucide-react'

interface UsersTableProps {
  loading: boolean
  users: any[]
  search: string
  currentUser: any
  onEdit: (user: any) => void
  onToggleBlock: (id: string) => void
}

export function UsersTable({
  loading,
  users,
  search,
  currentUser,
  onEdit,
  onToggleBlock
}: UsersTableProps) {
  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const getRoleBadge = (roleName: string) => {
    switch (roleName) {
      case 'super_admin': return <Badge className="bg-purple-500 text-white border-transparent hover:bg-purple-600 font-medium px-2.5 py-0.5">Super Admin</Badge>
      case 'administrator': return <Badge className="bg-amber-500 text-white border-transparent hover:bg-amber-600 font-medium px-2.5 py-0.5">Administrator</Badge>
      case 'manager': return <Badge variant="secondary" className="bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 font-medium px-2.5 py-0.5 border-transparent">Менеджер</Badge>
      default: return <Badge variant="outline" className="font-medium px-2.5 py-0.5 border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300">{roleName}</Badge>
    }
  }

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-slate-200/60 bg-white/50 backdrop-blur-sm dark:border-slate-800/60 dark:bg-slate-900/50 shadow-sm transition-all">
      <table className="w-full text-left text-sm whitespace-nowrap">
        <thead className="bg-slate-50/80 dark:bg-slate-800/50">
          <tr className="border-b border-slate-100 dark:border-slate-800">
            <th className="px-6 py-4 font-semibold text-slate-500 dark:text-slate-400 capitalize tracking-wide">Сотрудник</th>
            <th className="px-6 py-4 font-semibold text-slate-500 dark:text-slate-400 capitalize tracking-wide">Роль</th>
            <th className="px-6 py-4 font-semibold text-slate-500 dark:text-slate-400 capitalize tracking-wide">Контакты</th>
            <th className="px-6 py-4 font-semibold text-slate-500 dark:text-slate-400 capitalize tracking-wide">Статус и Модули</th>
            <th className="px-6 py-4 font-semibold text-slate-500 dark:text-slate-400 capitalize tracking-wide text-right">Действия</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {loading ? (
            <tr>
              <td colSpan={5} className="px-6 py-20 text-center text-slate-500">
                <div className="flex flex-col items-center animate-pulse">
                  <div className="rounded-full h-8 w-8 border-2 border-slate-200 border-t-indigo-600 animate-spin mb-4" />
                  <span className="font-medium">Загрузка данных...</span>
                </div>
              </td>
            </tr>
          ) : filteredUsers.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-6 py-20 text-center text-slate-400">
                <div className="flex flex-col items-center">
                  <div className="rounded-full bg-slate-50 p-3 mb-2 dark:bg-slate-800">
                    <svg className="h-6 w-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                  <span className="font-medium text-slate-500">Ничего не найдено по вашему запросу</span>
                </div>
              </td>
            </tr>
          ) : filteredUsers.map((u) => (
            <tr key={u.id} className="group hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
              <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 flex items-center justify-center rounded-full bg-indigo-50 text-indigo-700 font-bold dark:bg-indigo-900/40 dark:text-indigo-300 ring-1 ring-inset ring-indigo-500/10">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{u.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{u.email}</div>
                  </div>
                </div>
              </td>
              <td className="px-6 py-4 font-medium">
                {getRoleBadge(u.roles?.[0]?.name)}
              </td>
              <td className="px-6 py-4 font-mono text-sm text-slate-600 dark:text-slate-400">
                {u.phone || <span className="text-slate-300">—</span>}
              </td>
              <td className="px-6 py-4">
                <div className="flex flex-wrap gap-1.5 items-center max-w-[240px]">
                  {u.is_active ? (
                    <Badge className="bg-emerald-100 text-emerald-700 border-transparent hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-400 dark:hover:bg-emerald-800/60 font-medium px-2 py-0">Активен</Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-rose-100 text-rose-700 border-transparent hover:bg-rose-200 dark:bg-rose-900/40 dark:text-rose-400 dark:hover:bg-rose-800/60 px-2 py-0">Заблокирован</Badge>
                  )}
                  
                  {/* Access Modules - Minimal Badges */}
                  <div className="flex gap-1 ml-1 scale-90 origin-left">
                    {u.sip_enabled && <span className="flex h-5 items-center rounded-sm bg-slate-100 px-1.5 text-[10px] font-semibold text-indigo-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-indigo-400 dark:ring-slate-700">SIP</span>}
                    {u.whatsapp_enabled && <span className="flex h-5 items-center rounded-sm bg-slate-100 px-1.5 text-[10px] font-semibold text-green-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-green-400 dark:ring-slate-700">WA</span>}
                    {u.pipeline_enabled && <span className="flex h-5 items-center rounded-sm bg-slate-100 px-1.5 text-[10px] font-semibold text-amber-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-amber-400 dark:ring-slate-700">PIPELINE</span>}
                  </div>
                </div>
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-slate-400 opacity-60 transition-all hover:bg-slate-100 hover:text-indigo-600 hover:opacity-100 group-hover:opacity-100 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                    onClick={() => onEdit(u)}
                    title="Редактировать"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className={`h-8 w-8 transition-all hover:opacity-100 group-hover:opacity-100 ${
                      u.is_active 
                        ? "text-slate-400 opacity-60 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20 dark:hover:text-rose-400" 
                        : "text-rose-500 opacity-100 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-400"
                    }`}
                    onClick={() => onToggleBlock(u.id)}
                    disabled={u.roles?.[0]?.name === 'super_admin' && currentUser?.role !== 'super_admin'}
                    title={u.is_active ? "Заблокировать" : "Разблокировать"}
                  >
                    {u.is_active ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
