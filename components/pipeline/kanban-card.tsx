import React from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreHorizontal, Calendar, User, GripVertical, Briefcase, MessageCircle } from 'lucide-react'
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
        'group relative cursor-pointer active:cursor-grabbing mb-3 bg-white dark:bg-slate-900 border-slate-200/60 dark:border-slate-800/60 shadow-sm transition-all duration-200 hover:shadow-lg hover:border-indigo-300 dark:hover:border-indigo-700 select-none',
        isDragged && 'opacity-40 scale-[0.97] shadow-none ring-2 ring-indigo-500/30'
      )}
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-indigo-400 to-indigo-600 opacity-0 transition-opacity group-hover:opacity-100 rounded-l-xl" />
      
      <CardContent className="p-3.5 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 max-w-[calc(100%-24px)]">
            <GripVertical className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing" />
            <h4 className="font-semibold text-sm text-slate-800 dark:text-slate-100 line-clamp-2 leading-tight">
              {deal.title}
            </h4>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={(e) => e.stopPropagation()}
                className="h-6 w-6 shrink-0 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-100 hover:text-indigo-600 dark:hover:bg-slate-800"
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 shadow-xl">
              <DropdownMenuItem 
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation()
                  onEdit(deal)
                }}
              >
                Редактировать
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="cursor-pointer"
                onClick={(e) => e.stopPropagation()}
              >
                Просмотр профиля
              </DropdownMenuItem>
              <div className="h-px bg-slate-100 dark:bg-slate-800 my-1" />
              <div className="px-2 py-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider">Переместить</div>
              {stages.filter(s => s.id !== deal.stage).map(s => (
                <DropdownMenuItem
                  key={s.id}
                  onClick={(e) => {
                    e.stopPropagation()
                    onDealMove(deal.id, s.id)
                  }}
                  className="cursor-pointer text-sm"
                >
                  <div className={cn("w-2 h-2 rounded-full mr-2", s.color)} />
                  в "{s.label}"
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-3 bg-slate-50 dark:bg-slate-800/50 rounded-md p-2">
          <p className="text-base font-bold text-indigo-700 dark:text-indigo-400">
            {formatCurrency(deal.value)}
          </p>
        </div>

        <div className="mt-3 space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5 group/contact hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
            <User className="w-3.5 h-3.5 text-slate-400 group-hover/contact:text-indigo-500 transition-colors" />
            <span className="truncate">{contactName}</span>
          </div>
          {deal.expectedCloseDate && (
            <div className="flex items-center gap-1.5 group/date hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
              <Calendar className="w-3.5 h-3.5 text-slate-400 group-hover/date:text-amber-500 transition-colors" />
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
          <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <Avatar className="w-5 h-5 ring-1 ring-slate-200 dark:ring-slate-700">
              <AvatarFallback className="text-[10px] bg-indigo-50 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">
                {deal.assignedUser.name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
              {deal.assignedUser.name}
            </span>
          </div>
        )}

        {deal.conversationId && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Link 
              href={`/dashboard/chat?id=${deal.conversationId}`}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center gap-2 w-full py-1.5 px-3 bg-green-50 hover:bg-green-100 text-green-700 dark:bg-green-900/20 dark:hover:bg-green-900/30 dark:text-green-400 rounded-md text-xs font-semibold transition-colors border border-green-200/50 dark:border-green-800/50"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Открыть чат WhatsApp
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
