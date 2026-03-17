'use client'

import { useState } from 'react'
import { Header } from '@/components/dashboard/header'
import { KanbanBoard } from '@/components/pipeline/kanban-board'
import { deals as initialDeals } from '@/lib/data'
import type { Deal, DealStage } from '@/lib/types'

export default function PipelinePage() {
  const [deals, setDeals] = useState<Deal[]>(initialDeals)

  const handleDealMove = (dealId: string, newStage: DealStage) => {
    setDeals(deals.map(deal =>
      deal.id === dealId
        ? { ...deal, stage: newStage, updatedAt: new Date().toISOString() }
        : deal
    ))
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
        <KanbanBoard
          deals={deals}
          onDealMove={handleDealMove}
          onDealUpdate={handleDealUpdate}
        />
      </div>
    </div>
  )
}
