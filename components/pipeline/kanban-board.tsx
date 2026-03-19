'use client'

import { useState } from 'react'
import { KanbanColumn } from './kanban-column'
import { KanbanCard } from './kanban-card'
import type { Deal, DealStage } from '@/lib/types'

interface KanbanBoardProps {
  deals: Deal[]
  onDealMove: (dealId: string, newStage: DealStage) => void
  onDealUpdate: (deal: Deal) => void
}

const stages: { id: DealStage; label: string; color: string }[] = [
  { id: 'first_contact', label: 'Первый контакт', color: 'bg-blue-500' },
  { id: 'qualification', label: 'Квалификация', color: 'bg-amber-500' },
  { id: 'proposal', label: 'Предложение', color: 'bg-purple-500' },
  { id: 'negotiation', label: 'Переговоры', color: 'bg-orange-500' },
  { id: 'closed_won', label: 'Закрыто (выиграно)', color: 'bg-green-500' },
  { id: 'closed_lost', label: 'Закрыто (проиграно)', color: 'bg-red-500' },
]

export function KanbanBoard({ deals, onDealMove, onDealUpdate }: KanbanBoardProps) {
  const [draggedDeal, setDraggedDeal] = useState<string | null>(null)
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null)

  const getStageDeals = (stageId: DealStage) => {
    return deals.filter((deal) => deal.stage === stageId)
  }

  const getStageTotal = (stageId: DealStage) => {
    return getStageDeals(stageId).reduce((sum, deal) => sum + deal.value, 0)
  }

  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    setDraggedDeal(dealId)
    e.dataTransfer.effectAllowed = 'move'
    
    // Set a ghost image or just let the default happen
    const target = e.currentTarget as HTMLElement
    target.style.opacity = '0.4'
  }

  const handleDragEnd = (e: React.DragEvent) => {
    const target = e.currentTarget as HTMLElement
    target.style.opacity = '1'
    setDraggedDeal(null)
    setDragOverStage(null)
  }

  const handleDragOver = (e: React.DragEvent, stageId: DealStage) => {
    e.preventDefault()
    if (dragOverStage !== stageId) {
      setDragOverStage(stageId)
    }
  }

  const handleDragLeave = () => {
    // We don't null immediately to avoid flickering when hovering between cards
  }

  const handleDrop = (e: React.DragEvent, stageId: DealStage) => {
    e.preventDefault()
    if (draggedDeal) {
      onDealMove(draggedDeal, stageId)
    }
    setDraggedDeal(null)
    setDragOverStage(null)
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-240px)] overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
      {stages.map((stage) => {
        const stageDeals = getStageDeals(stage.id)
        const stageTotal = getStageTotal(stage.id)
        const isDragOver = dragOverStage === stage.id

        return (
          <KanbanColumn
            key={stage.id}
            stage={stage}
            dealsCount={stageDeals.length}
            stageTotalValue={stageTotal}
            isDragOver={isDragOver}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            {stageDeals.map((deal) => (
              <KanbanCard
                key={deal.id}
                deal={deal}
                stages={stages}
                isDragged={draggedDeal === deal.id}
                onDragStart={handleDragStart}
                onDealMove={onDealMove}
                onEdit={onDealUpdate}
              />
            ))}
          </KanbanColumn>
        )
      })}
    </div>
  )
}
