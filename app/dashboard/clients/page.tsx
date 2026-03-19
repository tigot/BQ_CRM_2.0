'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { ClientsTable } from '@/components/clients/clients-table'
import { ClientForm } from '@/components/clients/client-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Search,
  Plus,
  Loader2,
  Download,
  Filter
} from 'lucide-react'
import { clients as api } from '@/lib/api'
import type { Client } from '@/lib/types'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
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

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [sortFilter, setSortFilter] = useState('newest')
  
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)

  const { user } = useAuth()
  const canDelete = user?.role === 'super_admin' || user?.role === 'administrator'

  const fetchClients = async () => {
    try {
      setIsLoading(true)
      const response = await api.list()
      setClients(response.data || [])
    } catch (error) {
      console.error('Failed to fetch clients:', error)
      toast.error('Не удалось загрузить список клиентов')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchClients()
  }, [])

  // CRUD Actions
  const handleCreateClient = async (data: Partial<Client>) => {
    try {
      await api.create(data)
      toast.success('Клиент успешно добавлен')
      setIsFormOpen(false)
      fetchClients()
    } catch (error) {
      console.error('Failed to create client:', error)
      toast.error('Ошибка при добавлении клиента')
    }
  }

  const handleUpdateClient = async (data: Partial<Client>) => {
    if (!editingClient) return
    try {
      await api.update(editingClient.id, data)
      toast.success('Данные клиента обновлены')
      setEditingClient(null)
      fetchClients()
    } catch (error) {
      console.error('Failed to update client:', error)
      toast.error('Ошибка при обновлении клиента')
    }
  }

  const handleDeleteClient = async (id: string) => {
    if (!confirm('Вы уверены, что хотите удалить этого клиента из базы? Отменить действие нельзя.')) return
    try {
      await api.delete(id)
      toast.success('Клиент удален')
      fetchClients()
    } catch (error) {
      console.error('Failed to delete client:', error)
      toast.error('Ошибка при удалении клиента')
    }
  }

  // Frontend Filtering
  const filteredClients = clients
    .filter((client) => {
      // Имя, телефон, почта, компания
      const matchesSearch = 
        client.name.toLowerCase().includes(search.toLowerCase()) ||
        client.phone.includes(search) ||
        client.email?.toLowerCase().includes(search.toLowerCase()) ||
        client.company?.toLowerCase().includes(search.toLowerCase())
      
      // Тип клиента (юрлицо/физлицо)
      let matchesType = true
      if (typeFilter === 'b2b') matchesType = !!client.company
      if (typeFilter === 'b2c') matchesType = !client.company

      return matchesSearch && matchesType
    })
    .sort((a, b) => {
      // Сортировка
      if (sortFilter === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      if (sortFilter === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      if (sortFilter === 'valueDesc') return (b.totalValue || 0) - (a.totalValue || 0)
      if (sortFilter === 'valueAsc') return (a.totalValue || 0) - (b.totalValue || 0)
      return 0
    })

  // Export to CSV
  const handleExportCSV = () => {
    if (clients.length === 0) {
      toast.error('Нет данных для экспорта')
      return
    }

    const headers = ['ID', 'Имя', 'Телефон', 'Email', 'Компания', 'Сделки', 'Сумма', 'Адрес', 'Теги']
    const csvContent = [
      headers.join(','),
      ...filteredClients.map(c => [
        c.id,
        `"${c.name.replace(/"/g, '""')}"`,
        c.phone,
        c.email || '',
        `"${(c.company || '').replace(/"/g, '""')}"`,
        c.totalDeals || 0,
        c.totalValue || 0,
        `"${(c.address || '').replace(/"/g, '""')}"`,
        `"${(c.tags || []).join(';')}"`
      ].join(','))
    ].join('\n')

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `clients_export_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Экспорт завершен')
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Клиенты" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex flex-col lg:flex-row items-center justify-between mb-8 gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">База клиентов</h2>
            <p className="text-muted-foreground mt-1 text-sm font-medium">
              {isLoading ? 'Синхронизация данных...' : `Всего в базе: ${clients.length}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
             <DropdownMenu>
               <DropdownMenuTrigger asChild>
                 <Button variant="outline" className="shadow-sm">
                   <Download className="w-4 h-4 mr-2" />
                   Экспорт
                 </Button>
               </DropdownMenuTrigger>
               <DropdownMenuContent align="end" className="w-[200px] shadow-lg">
                 <DropdownMenuItem className="cursor-pointer" onClick={handleExportCSV}>
                   BSE/CSV Файл (.csv)
                 </DropdownMenuItem>
                 <DropdownMenuItem className="cursor-pointer" disabled>
                   Excel Файл (.xlsx) — Pro
                 </DropdownMenuItem>
               </DropdownMenuContent>
             </DropdownMenu>

            <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
              <DialogTrigger asChild>
                 <Button className="shadow-sm">
                   <Plus className="w-4 h-4 mr-2" />
                   Новый клиент
                 </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Добавление клиента</DialogTitle>
                </DialogHeader>
                <ClientForm
                  onSubmit={handleCreateClient}
                  onCancel={() => setIsFormOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters Array */}
        <div className="flex flex-col md:flex-row items-center gap-4 mb-6">
          <div className="relative flex-1 w-full max-w-sm">
            <Search className="absolute left-3 w-4 h-4 text-muted-foreground/60 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Поиск по базе..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-10 bg-background/50 border-muted-foreground/20"
            />
          </div>
          <div className="flex items-center gap-2">
             <div className="flex items-center gap-2 border-l pl-4 dark:border-slate-800">
               <Filter className="w-4 h-4 text-muted-foreground hidden lg:block" />
               <Select value={typeFilter} onValueChange={setTypeFilter}>
                 <SelectTrigger className="w-[140px] h-10">
                   <SelectValue placeholder="Тип сегмента" />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="all">Все форматы</SelectItem>
                   <SelectItem value="b2c">Физ. лица</SelectItem>
                   <SelectItem value="b2b">Юр. лица (Компании)</SelectItem>
                 </SelectContent>
               </Select>
               
               <Select value={sortFilter} onValueChange={setSortFilter}>
                 <SelectTrigger className="w-[170px] h-10">
                   <SelectValue placeholder="Сортировка" />
                 </SelectTrigger>
                 <SelectContent>
                   <SelectItem value="newest">Сначала новые</SelectItem>
                   <SelectItem value="oldest">Сначала старые</SelectItem>
                   <SelectItem value="valueDesc">По объему покупок ↓</SelectItem>
                   <SelectItem value="valueAsc">По объему покупок ↑</SelectItem>
                 </SelectContent>
               </Select>
             </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center p-20 text-muted-foreground">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-4" />
            <p className="text-sm font-medium">Загрузка картотеки...</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3 text-xs text-muted-foreground font-medium px-1 uppercase tracking-wider">
               <span>Отображено: {filteredClients.length}</span>
               {search && <span className="text-primary bg-primary/10 px-2 py-0.5 rounded-sm">Активен поиск</span>}
            </div>
            <ClientsTable 
               clients={filteredClients} 
               onEdit={(client) => setEditingClient(client)}
               onDelete={handleDeleteClient}
               canDelete={canDelete}
            />
          </>
        )}
      </div>

      {/* Edit Client Modal */}
      <Dialog open={!!editingClient} onOpenChange={(open) => !open && setEditingClient(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Карточка клиента</DialogTitle>
          </DialogHeader>
          <div className="border-b -mx-6 mb-2" />
          {editingClient && (
            <ClientForm
              client={editingClient}
              onSubmit={handleUpdateClient}
              onCancel={() => setEditingClient(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
