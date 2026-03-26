'use client'

import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import {
  TrendingUp,
  TrendingDown,
  Users,
  UserPlus,
  DollarSign,
  MessageSquare,
  Bot,
  Phone,
} from 'lucide-react'
import type { DashboardStats } from '@/lib/types'

interface KPICardsProps {
  stats: DashboardStats
}

import Link from 'next/link'

interface KPICardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ReactNode
  trend?: {
    value: number
    isPositive: boolean
  }
  className?: string
  href?: string
}

function KPICard({ title, value, subtitle, icon, trend, className, href }: KPICardProps) {
  const content = (
    <Card className={cn('relative overflow-hidden bg-card/40 backdrop-blur-md border border-border/50 shadow-sm transition-all hover:shadow-md hover:border-primary/50 group', href && 'cursor-pointer', className)}>
      <CardContent className="p-4 sm:p-5 font-sans">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 flex-1 min-w-0">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{title}</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-black text-foreground tracking-tighter truncate">{value}</span>
              {trend && (
                <div className={cn(
                  'flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-full',
                  trend.isPositive ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                )}>
                  {trend.isPositive ? '+' : ''}{trend.value}%
                </div>
              )}
            </div>
            {subtitle && (
              <p className="text-[10px] font-medium text-muted-foreground truncate opacity-80">{subtitle}</p>
            )}
          </div>
          <div className="p-2 sm:p-2.5 rounded-xl bg-primary/5 text-primary border border-primary/10 group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300 shadow-inner shrink-0">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
  
  if (href) {
    return <Link href={href} className="block">{content}</Link>
  }
  
  return content
}

export function KPICards({ stats }: KPICardsProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('ru-KZ', {
      style: 'currency',
      currency: 'KZT',
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-3 sm:gap-4">
      <KPICard
        title="Всего лидов"
        value={stats.totalLeads}
        subtitle={`+${stats.newLeadsToday} сегодня`}
        icon={<UserPlus className="w-6 h-6" />}
        trend={{ value: 12, isPositive: true }}
        href="/dashboard/leads"
      />
      <KPICard
        title="Активные сделки"
        value={stats.activeDeals}
        subtitle={formatCurrency(stats.totalDealValue)}
        icon={<DollarSign className="w-6 h-6" />}
        trend={{ value: 8, isPositive: true }}
        href="/dashboard/pipeline"
      />
      <KPICard
        title="Конверсия"
        value={`${stats.conversionRate}%`}
        subtitle={`${stats.wonDealsThisMonth} сделок закрыто`}
        icon={<TrendingUp className="w-6 h-6" />}
        trend={{ value: 5, isPositive: true }}
        href="/dashboard/pipeline"
      />
      <KPICard
        title="Клиенты"
        value={stats.totalClients}
        subtitle="Всего в базе"
        icon={<Users className="w-6 h-6" />}
        href="/dashboard/clients"
      />
      <KPICard
        title="Активные чаты"
        value={stats.activeConversations}
        subtitle="WhatsApp диалогов"
        icon={<MessageSquare className="w-6 h-6" />}
        href="/dashboard/chat"
      />
      <KPICard
        title="AI обрабатывает"
        value={stats.aiHandledChats}
        subtitle="Автоматические ответы"
        icon={<Bot className="w-6 h-6" />}
        href="/dashboard/agents"
      />
      <KPICard
        title="Звонков сегодня"
        value={stats.callsToday}
        subtitle="Входящих и исходящих"
        icon={<Phone className="w-6 h-6" />}
        href="/dashboard/calls"
      />
      <KPICard
        title="Выручка месяца"
        value={formatCurrency(stats.wonValueThisMonth)}
        subtitle="Закрытые сделки"
        icon={<DollarSign className="w-6 h-6" />}
        trend={{ value: 15, isPositive: true }}
        href="/dashboard/pipeline"
      />
    </div>
  )
}
