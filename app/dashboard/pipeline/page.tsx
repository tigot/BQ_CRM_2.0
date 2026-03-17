'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { KanbanBoard } from '@/components/pipeline/kanban-board'
import { deals as api } from '@/lib/api'
import type { Deal, DealStage } from '@/lib/types'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'

export default function PipelinePage() {
  const [deals, setDeals] = useState<Deal[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const fetchDeals = async () => {
    try {
      setIsLoading(true)
      const response = await api.list()
      setDeals(response.data)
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
    setDeals(deals.map(deal =>
      deal.id === updatedDeal.id ? updatedDeal : deal
    ))
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Воронка продаж" />
      <div className="flex-1 overflow-hidden p-6">
        <div className="mb-6">
          <h2 className="text-2xl font-bold">Kanban доска</h2>
          <p className="text-muted-foreground">
            Перетаскивайте сделки между этапами
          </p>
        </div>
        
        {isLoading ? (
          <div className="flex items-center justify-center p-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <KanbanBoard
            deals={deals}
            onDealMove={handleDealMove}
            onDealUpdate={handleDealUpdate}
          />
        )}
      </div>
    </div>
  )
}
