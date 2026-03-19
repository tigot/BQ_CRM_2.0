import React from 'react'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import type { DealStage } from '@/lib/types'

interface KanbanColumnProps {
  stage: { id: DealStage; label: string; color: string }
  dealsCount: number
  stageTotalValue: number
  isDragOver: boolean
  onDragOver: (e: React.DragEvent, stageId: DealStage) => void
  onDragLeave: () => void
  onDrop: (e: React.DragEvent, stageId: DealStage) => void
  children: React.ReactNode
}

export function KanbanColumn({
  stage,
  dealsCount,
  stageTotalValue,
  isDragOver,
  onDragOver,
  onDragLeave,
  onDrop,
  children
}: KanbanColumnProps) {

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('ru-KZ', {
      style: 'currency',
      currency: 'KZT',
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <div
      className={cn(
        'flex-shrink-0 w-[320px] flex flex-col rounded-xl border bg-muted/40 backdrop-blur-md transition-all duration-300 relative',
        isDragOver && 'border-primary bg-primary/5 shadow-[0_0_20px_rgba(var(--primary),0.15)] scale-[1.01]'
      )}
      onDragOver={(e) => onDragOver(e, stage.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop(e, stage.id)}
    >
      {/* Цветная полоска-индикатор этапа */}
      <div className={cn("h-1 w-full rounded-t-xl opacity-80", stage.color)} />
      
      {/* Заголовок колонки */}
      <div className="p-4 pb-3 border-b transition-colors">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2.5">
            <h3 className="font-bold text-sm tracking-tight">{stage.label}</h3>
            <Badge variant="secondary" className="font-mono px-2 py-0 border-transparent">
              {dealsCount}
            </Badge>
          </div>
        </div>
        <p className="text-xs text-muted-foreground uppercase tracking-widest mt-1">
          {formatCurrency(stageTotalValue)}
        </p>
      </div>

      {/* Карточки */}
      <ScrollArea className="flex-1 px-3 py-4">
        <div className="h-full min-h-[150px] space-y-1">
          {children}
          
          {dealsCount === 0 && (
            <div className={cn(
              "flex flex-col items-center justify-center p-6 mt-4 text-center rounded-lg border-2 border-dashed transition-colors",
              isDragOver && "border-primary"
            )}>
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mb-3">
                <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </div>
              <p className="text-xs text-muted-foreground">
                Перетащите {isDragOver ? 'сюда' : 'сделку'}
              </p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
