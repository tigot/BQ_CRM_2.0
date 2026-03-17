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
}

function KPICard({ title, value, subtitle, icon, trend, className }: KPICardProps) {
  return (
    <Card className={cn('relative overflow-hidden', className)}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold tracking-tight">{value}</p>
            {subtitle && (
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            )}
            {trend && (
              <div className={cn(
                'flex items-center gap-1 text-sm font-medium',
                trend.isPositive ? 'text-green-600' : 'text-red-600'
              )}>
                {trend.isPositive ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <span>{trend.value}%</span>
              </div>
            )}
          </div>
          <div className="p-3 rounded-xl bg-primary/10 text-primary">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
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
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <KPICard
        title="Всего лидов"
        value={stats.totalLeads}
        subtitle={`+${stats.newLeadsToday} сегодня`}
        icon={<UserPlus className="w-6 h-6" />}
        trend={{ value: 12, isPositive: true }}
      />
      <KPICard
        title="Активные сделки"
        value={stats.activeDeals}
        subtitle={formatCurrency(stats.totalDealValue)}
        icon={<DollarSign className="w-6 h-6" />}
        trend={{ value: 8, isPositive: true }}
      />
      <KPICard
        title="Конверсия"
        value={`${stats.conversionRate}%`}
        subtitle={`${stats.wonDealsThisMonth} сделок закрыто`}
        icon={<TrendingUp className="w-6 h-6" />}
        trend={{ value: 5, isPositive: true }}
      />
      <KPICard
        title="Клиенты"
        value={stats.totalClients}
        subtitle="Всего в базе"
        icon={<Users className="w-6 h-6" />}
      />
      <KPICard
        title="Активные чаты"
        value={stats.activeConversations}
        subtitle="WhatsApp диалогов"
        icon={<MessageSquare className="w-6 h-6" />}
      />
      <KPICard
        title="AI обрабатывает"
        value={stats.aiHandledChats}
        subtitle="Автоматические ответы"
        icon={<Bot className="w-6 h-6" />}
      />
      <KPICard
        title="Звонков сегодня"
        value={stats.callsToday}
        subtitle="Входящих и исходящих"
        icon={<Phone className="w-6 h-6" />}
      />
      <KPICard
        title="Выручка месяца"
        value={formatCurrency(stats.wonValueThisMonth)}
        subtitle="Закрытые сделки"
        icon={<DollarSign className="w-6 h-6" />}
        trend={{ value: 15, isPositive: true }}
      />
    </div>
  )
}
