'use client'

import { Header } from '@/components/dashboard/header'
import { KPICards } from '@/components/dashboard/kpi-cards'
import { ActivityFeed } from '@/components/dashboard/activity-feed'
import { RecentDeals } from '@/components/dashboard/recent-deals'
import { ConversationPreview } from '@/components/dashboard/conversation-preview'
import { dashboardStats, activities, deals, conversations } from '@/lib/data'

export default function DashboardPage() {
  const recentDeals = deals.slice(0, 5)
  const recentConversations = conversations.filter(c => c.status === 'active').slice(0, 3)

  return (
    <div className="flex flex-col h-full">
      <Header title="Дашборд" />
      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* KPI Cards */}
        <KPICards stats={dashboardStats} />

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent deals */}
          <div className="lg:col-span-2">
            <RecentDeals deals={recentDeals} />
          </div>
          
          {/* Activity feed */}
          <div>
            <ActivityFeed activities={activities} />
          </div>
        </div>

        {/* Active conversations */}
        <ConversationPreview conversations={recentConversations} />
      </div>
    </div>
  )
}
