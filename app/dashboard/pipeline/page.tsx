'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { KanbanBoard } from '@/components/pipeline/kanban-board'
import { DealFormModal } from '@/components/pipeline/deal-form-modal'
import { deals as api } from '@/lib/api'
import type { Deal, DealStage } from '@/lib/types'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

export default function PipelinePage() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [editingDeal, setEditingDeal] = useState<Deal | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const fetchDeals = async () => {
    try {
      setIsLoading(true)
      const response = await api.list()
      setDeals(Array.isArray(response) ? response : (response as any).data || [])
    } catch (error) {
      console.error('Failed to fetch deals:', error)
      toast.error('Не удалось загрузить сделки')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchDeals()
  }, [])

  const handleDealMove = async (dealId: string, newStage: DealStage) => {
    try {
      // Optimistic update
      const oldDeals = [...deals]
      setDeals(deals.map(deal =>
        deal.id === dealId ? { ...deal, stage: newStage } : deal
      ))

      await api.updateStage(dealId, newStage)
      toast.success('Этап сделки изменен')
    } catch (error) {
      console.error('Failed to move deal:', error)
      toast.error('Не удалось сохранить изменения')
      fetchDeals() // Rollback
    }
  }

  const handleDealUpdate = (updatedDeal: Deal) => {
    setDeals(prevDeals => {
      const exists = prevDeals.find(d => d.id === updatedDeal.id);
      if (exists) {
        return prevDeals.map(d => d.id === updatedDeal.id ? updatedDeal : d);
      } else {
        return [...prevDeals, updatedDeal];
      }
    });
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Воронка продаж" />
      <div className="flex-1 overflow-hidden p-6">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Kanban доска</h2>
            <p className="text-muted-foreground">
              Перетаскивайте сделки между этапами
            </p>
          </div>
          <Button onClick={() => setIsCreating(true)}>
            + Создать сделку
          </Button>
        </div>
        
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <KanbanBoard
            deals={deals}
            onDealMove={handleDealMove}
            onDealUpdate={setEditingDeal}
          />
        )}
      </div>

      <DealFormModal
        deal={editingDeal}
        isOpen={!!editingDeal || isCreating}
        onClose={() => {
          setEditingDeal(null)
          setIsCreating(false)
        }}
        onUpdate={handleDealUpdate}
      />
    </div>
  )
}
