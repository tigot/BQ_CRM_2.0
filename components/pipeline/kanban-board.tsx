'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Calendar, User, GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Deal, DealStage } from '@/lib/types'
import { users, leads, clients } from '@/lib/data'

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

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('ru-KZ', {
      style: 'currency',
      currency: 'KZT',
      maximumFractionDigits: 0,
    }).format(value)
  }

  const getStageDeals = (stageId: DealStage) => {
    return deals.filter((deal) => deal.stage === stageId)
  }

  const getStageTotal = (stageId: DealStage) => {
    return getStageDeals(stageId).reduce((sum, deal) => sum + deal.value, 0)
  }

  const handleDragStart = (e: React.DragEvent, dealId: string) => {
    setDraggedDeal(dealId)
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragOver = (e: React.DragEvent, stageId: DealStage) => {
    e.preventDefault()
    setDragOverStage(stageId)
  }

  const handleDragLeave = () => {
    setDragOverStage(null)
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
    <div className="flex gap-4 h-[calc(100vh-220px)] overflow-x-auto pb-4">
      {stages.map((stage) => {
        const stageDeals = getStageDeals(stage.id)
        const stageTotal = getStageTotal(stage.id)
        const isDragOver = dragOverStage === stage.id

        return (
          <div
            key={stage.id}
            className={cn(
              'flex-shrink-0 w-[300px] flex flex-col rounded-lg border bg-muted/30 transition-colors',
              isDragOver && 'border-primary bg-primary/5'
            )}
            onDragOver={(e) => handleDragOver(e, stage.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, stage.id)}
          >
            {/* Column header */}
            <div className="p-3 border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn('w-3 h-3 rounded-full', stage.color)} />
                  <h3 className="font-semibold text-sm">{stage.label}</h3>
                  <Badge variant="secondary" className="ml-1">
                    {stageDeals.length}
                  </Badge>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {formatCurrency(stageTotal)}
              </p>
            </div>

            {/* Cards */}
            <ScrollArea className="flex-1 p-2">
              <div className="space-y-2">
                {stageDeals.map((deal) => {
                  const assignee = users.find((u) => u.id === deal.assignedTo)
                  const lead = deal.leadId ? leads.find((l) => l.id === deal.leadId) : null
                  const client = deal.clientId ? clients.find((c) => c.id === deal.clientId) : null
                  const contactName = client?.name || lead?.name || 'Не указан'

                  return (
                    <Card
                      key={deal.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, deal.id)}
                      className={cn(
                        'cursor-grab active:cursor-grabbing transition-all hover:shadow-md',
                        draggedDeal === deal.id && 'opacity-50 scale-95'
                      )}
                    >
                      <CardContent className="p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
                            <h4 className="font-medium text-sm line-clamp-2">
                              {deal.title}
                            </h4>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0">
                                <MoreHorizontal className="w-3 h-3" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>Редактировать</DropdownMenuItem>
                              <DropdownMenuItem>Просмотр</DropdownMenuItem>
                              {stages.filter(s => s.id !== deal.stage).map(s => (
                                <DropdownMenuItem
                                  key={s.id}
                                  onClick={() => onDealMove(deal.id, s.id)}
                                >
                                  Переместить в "{s.label}"
                                </DropdownMenuItem>
                              ))}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <p className="text-lg font-bold mt-2">
                          {formatCurrency(deal.value)}
                        </p>

                        <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            <span className="truncate">{contactName}</span>
                          </div>
                          {deal.expectedCloseDate && (
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              <span>
                                до {new Date(deal.expectedCloseDate).toLocaleDateString('ru-KZ', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            </div>
                          )}
                        </div>

                        {assignee && (
                          <div className="mt-3 pt-2 border-t flex items-center gap-2">
                            <Avatar className="w-5 h-5">
                              <AvatarFallback className="text-[10px]">
                                {assignee.name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs text-muted-foreground truncate">
                              {assignee.name}
                            </span>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )
                })}

                {stageDeals.length === 0 && (
                  <div className="text-center py-8 text-sm text-muted-foreground">
                    Перетащите сделку сюда
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>
        )
      })}
    </div>
  )
}
