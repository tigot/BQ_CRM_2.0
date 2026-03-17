'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import type { Deal } from '@/lib/types'
import { users } from '@/lib/data'

interface RecentDealsProps {
  deals: Deal[]
}

const stageLabels: Record<string, string> = {
  first_contact: 'Первый контакт',
  qualification: 'Квалификация',
  proposal: 'Предложение',
  negotiation: 'Переговоры',
  closed_won: 'Закрыто (выиграно)',
  closed_lost: 'Закрыто (проиграно)',
}

const stageColors: Record<string, string> = {
  first_contact: 'bg-blue-500/10 text-blue-600 border-blue-200',
  qualification: 'bg-amber-500/10 text-amber-600 border-amber-200',
  proposal: 'bg-purple-500/10 text-purple-600 border-purple-200',
  negotiation: 'bg-orange-500/10 text-orange-600 border-orange-200',
  closed_won: 'bg-green-500/10 text-green-600 border-green-200',
  closed_lost: 'bg-red-500/10 text-red-600 border-red-200',
}

export function RecentDeals({ deals }: RecentDealsProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('ru-KZ', {
      style: 'currency',
      currency: 'KZT',
      maximumFractionDigits: 0,
    }).format(value)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-lg font-semibold">Последние сделки</CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/pipeline">
            Все сделки
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {deals.map((deal) => {
            const assignee = users.find(u => u.id === deal.assignedTo)
            return (
              <div
                key={deal.id}
                className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{deal.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm text-muted-foreground">
                      {assignee?.name || 'Не назначено'}
                    </span>
                    {deal.expectedCloseDate && (
                      <>
                        <span className="text-muted-foreground">•</span>
                        <span className="text-sm text-muted-foreground">
                          до {new Date(deal.expectedCloseDate).toLocaleDateString('ru-KZ', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm">
                    {formatCurrency(deal.value)}
                  </span>
                  <Badge variant="outline" className={stageColors[deal.stage]}>
                    {stageLabels[deal.stage]}
                  </Badge>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
