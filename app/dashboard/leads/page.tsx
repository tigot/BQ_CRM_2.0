'use client'

import { useState } from 'react'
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
import { Plus } from 'lucide-react'
import { leads as initialLeads } from '@/lib/data'
import type { Lead } from '@/lib/types'

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>(initialLeads)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)

  const handleCreateLead = (lead: Partial<Lead>) => {
    const newLead: Lead = {
      id: `lead_${Date.now()}`,
      name: lead.name || '',
      phone: lead.phone || '',
      email: lead.email,
      company: lead.company,
      source: lead.source || 'other',
      status: 'new',
      value: lead.value,
      notes: [],
      tags: lead.tags || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    setLeads([newLead, ...leads])
    setIsFormOpen(false)
  }

  const handleUpdateLead = (updatedLead: Lead) => {
    setLeads(leads.map(l => l.id === updatedLead.id ? { ...updatedLead, updatedAt: new Date().toISOString() } : l))
    setEditingLead(null)
  }

  const handleDeleteLead = (id: string) => {
    setLeads(leads.filter(l => l.id !== id))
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
            <p className="text-muted-foreground">Всего лидов: {leads.length}</p>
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

        <LeadsTable
          leads={leads}
          onEdit={handleEditLead}
          onDelete={handleDeleteLead}
        />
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
              onSubmit={(data) => handleUpdateLead({ ...editingLead, ...data })}
              onCancel={() => setEditingLead(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
