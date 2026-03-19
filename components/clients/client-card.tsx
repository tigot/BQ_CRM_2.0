'use client'

import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Eye, Edit, MessageSquare, Phone, Building2, Mail, DollarSign, MoreHorizontal } from 'lucide-react'
import type { Client } from '@/lib/types'

interface ClientCardProps {
  client: Client
  onCall: (phone: string) => void
}

export function ClientCard({ client, onCall }: ClientCardProps) {
  const initials = client.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('ru-KZ', {
      style: 'currency',
      currency: 'KZT',
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <Card className="group relative overflow-hidden border border-slate-200/60 bg-white dark:bg-slate-900/40 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-indigo-500/10 dark:border-slate-800/60">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="flex gap-4">
            <div className="relative">
              <Avatar className="h-16 w-16 border-2 border-white shadow-md transition-transform duration-300 group-hover:scale-110 dark:border-slate-800">
                <AvatarFallback className="bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold text-lg">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="absolute -bottom-1 -right-1 flex gap-1">
                <Button 
                  size="icon" 
                  className="h-6 w-6 rounded-full bg-green-500 hover:bg-green-600 text-white border-2 border-white dark:border-slate-900" 
                  asChild
                >
                  <Link href={`/dashboard/chat?phone=${client.phone}`}>
                    <MessageSquare className="h-3 w-3" />
                  </Link>
                </Button>
                <Button 
                  size="icon" 
                  className="h-6 w-6 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white border-2 border-white dark:border-slate-900"
                  onClick={() => onCall(client.phone)}
                >
                  <Phone className="h-3 w-3" />
                </Button>
              </div>
            </div>
            
            <div className="space-y-1 mt-1">
              <h3 className="font-bold text-slate-900 tracking-tight dark:text-slate-100 group-hover:text-indigo-600 transition-colors uppercase text-sm">{client.name}</h3>
              {client.company && (
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  <Building2 className="h-3 w-3" />
                  {client.company}
                </p>
              )}
            </div>
          </div>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/clients/${client.id}`}>
                  <Eye className="mr-2 h-4 w-4" />
                  Досье клиента
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Edit className="mr-2 h-4 w-4" />
                Редактировать
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-rose-500">
                Удалить
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between text-[13px]">
             <span className="text-slate-500 dark:text-slate-400 font-medium">Телефон:</span>
             <span className="font-mono text-slate-900 dark:text-slate-200 font-bold">{client.phone}</span>
          </div>
          {client.email && (
            <div className="flex items-center justify-between text-[13px]">
               <span className="text-slate-500 dark:text-slate-400 font-medium">Email:</span>
               <span className="truncate max-w-[150px] text-slate-900 dark:text-slate-200 font-semibold">{client.email}</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800/50">
          <div className="space-y-0.5">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Общий чек</span>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-black text-slate-900 dark:text-slate-100">{formatCurrency(client.totalValue || 0)}</span>
              <Badge variant="outline" className="h-4 px-1 text-[9px] border-slate-200 text-slate-400">
                {client.totalDeals || 0} сд.
              </Badge>
            </div>
          </div>
          
          <div className="flex -space-x-2">
             {client.tags?.slice(0, 3).map((tag, i) => (
               <div key={tag} className={cn(
                 "h-6 px-2 flex items-center rounded-full text-[9px] font-black uppercase tracking-tighter border-2 border-white dark:border-slate-900 shadow-sm",
                 i === 0 ? "bg-indigo-100 text-indigo-700" : i === 1 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
               )}>
                 {tag}
               </div>
             ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ')
}

