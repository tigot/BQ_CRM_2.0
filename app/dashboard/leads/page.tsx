'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { LeadsTable } from '@/components/leads/leads-table'
import { LeadForm } from '@/components/leads/lead-form'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Plus, Loader2 } from 'lucide-react'
import { leads as api } from '@/lib/api'
import type { Lead } from '@/lib/types'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  
  const { user } = useAuth()
  const canDelete = user?.role === 'super_admin' || user?.role === 'administrator'

  const fetchLeads = async () => {
    try {
      setIsLoading(true)
      const response = await api.list()
      setLeads(response.data)
    } catch (error) {
      console.error('Failed to fetch leads:', error)
      toast.error('Не удалось загрузить список лидов')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchLeads()
  }, [])

  const handleCreateLead = async (data: Partial<Lead>) => {
    try {
      await api.create(data)
      toast.success('Лид успешно создан')
      setIsFormOpen(false)
      fetchLeads()
    } catch (error) {
      console.error('Failed to create lead:', error)
      toast.error('Ошибка при создании лида')
    }
  }

  const handleUpdateLead = async (data: Partial<Lead>) => {
    if (!editingLead) return
    try {
      await api.update(editingLead.id, data)
      toast.success('Лид обновлен')
      setEditingLead(null)
      fetchLeads()
    } catch (error) {
      console.error('Failed to update lead:', error)
      toast.error('Ошибка при обновлении лида')
    }
  }

  const handleDeleteLead = async (id: string) => {
    if (!confirm('Вы уверены, что хотите удалить этого лида?')) return
    try {
      await api.delete(id)
      toast.success('Лид удален')
      fetchLeads()
    } catch (error) {
      console.error('Failed to delete lead:', error)
      toast.error('Ошибка при удалении лида')
    }
  }

  const handleEditLead = (lead: Lead) => {
    setEditingLead(lead)
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Лиды" />
      <div className="flex-1 overflow-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">Управление лидами</h2>
            <p className="text-muted-foreground">
              {isLoading ? 'Загрузка...' : `Всего лидов: ${leads.length}`}
            </p>
          </div>
          <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Добавить лида
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Новый лид</DialogTitle>
              </DialogHeader>
              <LeadForm
                onSubmit={handleCreateLead}
                onCancel={() => setIsFormOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <LeadsTable
            leads={leads}
            onEdit={handleEditLead}
            onDelete={handleDeleteLead}
            canDelete={canDelete}
          />
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingLead} onOpenChange={() => setEditingLead(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Редактировать лида</DialogTitle>
          </DialogHeader>
          {editingLead && (
            <LeadForm
              lead={editingLead}
              onSubmit={handleUpdateLead}
              onCancel={() => setEditingLead(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
