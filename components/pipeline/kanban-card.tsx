import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Calendar, User, GripVertical, MessageCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import type { Deal, DealStage } from '@/lib/types'

interface KanbanCardProps {
  deal: Deal
  stages: { id: DealStage; label: string; color: string }[]
  isDragged: boolean
  onDragStart: (e: React.DragEvent, dealId: string) => void
  onDealMove: (dealId: string, newStage: DealStage) => void
  onEdit: (deal: Deal) => void
}

export function KanbanCard({
  deal,
  stages,
  isDragged,
  onDragStart,
  onDealMove,
  onEdit
}: KanbanCardProps) {
  const contactName = deal.client?.name || deal.lead?.name || 'Не указан'
  
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('ru-KZ', {
      style: 'currency',
      currency: 'KZT',
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <Card
      draggable
      onDragStart={(e) => onDragStart(e, deal.id)}
      onClick={() => onEdit(deal)}
      className={cn(
        'group relative cursor-pointer active:cursor-grabbing mb-3 shadow-sm transition-all duration-200 hover:shadow-lg hover:border-primary/50 select-none',
        isDragged && 'opacity-40 scale-[0.97] shadow-none ring-2 ring-primary/30'
      )}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary/60 to-primary opacity-0 transition-opacity group-hover:opacity-100 rounded-l-xl" />
      
      <CardContent className="p-3.5 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 max-w-[calc(100%-24px)]">
            <GripVertical className="w-4 h-4 text-muted-foreground/40 shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing" />
            <h4 className="font-semibold text-sm line-clamp-2 leading-tight">
              {deal.title}
            </h4>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={(e) => e.stopPropagation()}
                className="h-6 w-6 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem 
                className="cursor-pointer"
                onSelect={() => onEdit(deal)}
              >
                Редактировать
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Переместить</div>
              {stages.filter(s => s.id !== deal.stage).map(s => (
                <DropdownMenuItem
                  key={s.id}
                  onSelect={() => onDealMove(deal.id, s.id)}
                  className="cursor-pointer text-sm"
                >
                  <div className={cn("w-2 h-2 rounded-full mr-2", s.color)} />
                  в &quot;{s.label}&quot;
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-3 bg-muted/50 rounded-md p-2">
          <p className="text-base font-bold text-primary">
            {formatCurrency(deal.value)}
          </p>
        </div>

        <div className="mt-3 space-y-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5 hover:text-foreground transition-colors">
            <User className="w-3.5 h-3.5" />
            <span className="truncate">{contactName}</span>
          </div>
          {deal.expectedCloseDate && (
            <div className="flex items-center gap-1.5 hover:text-foreground transition-colors">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                до {new Date(deal.expectedCloseDate).toLocaleDateString('ru-KZ', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
            </div>
          )}
        </div>

        {deal.assignedUser && (
          <div className="mt-3.5 pt-3 border-t flex items-center gap-2">
            <Avatar className="w-5 h-5 ring-1 ring-border">
              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                {deal.assignedUser.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-muted-foreground truncate">
              {deal.assignedUser.name}
            </span>
          </div>
        )}

        { (deal.client?.phone || deal.lead?.phone) && (
          <div className="mt-3 pt-3 border-t">
            <Link 
              href={`/dashboard/chat?phone=${deal.client?.phone || deal.lead?.phone}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center gap-2 w-full py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-900/20 dark:hover:bg-emerald-900/30 dark:text-emerald-400 rounded-md text-xs font-semibold transition-colors border border-emerald-200/50 dark:border-emerald-800/50"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Написать в WhatsApp
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
