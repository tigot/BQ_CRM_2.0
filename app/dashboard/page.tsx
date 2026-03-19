'use client'

import { useState, useEffect } from 'react'
import { Header } from '@/components/dashboard/header'
import { KPICards } from '@/components/dashboard/kpi-cards'
import { ActivityFeed } from '@/components/dashboard/activity-feed'
import { RecentDeals } from '@/components/dashboard/recent-deals'
import { ConversationPreview } from '@/components/dashboard/conversation-preview'
import { dashboard, deals as dealsApi, conversations as conversationsApi } from '@/lib/api'
import type { DashboardStats, Activity, Deal, Conversation } from '@/lib/types'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/lib/auth-context'
import { useRouter } from 'next/navigation'

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentActivities, setRecentActivities] = useState<Activity[]>([])
  const [recentDeals, setRecentDeals] = useState<Deal[]>([])
  const [recentConversations, setRecentConversations] = useState<Conversation[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Если пользователь еще не загружен или уже есть ошибка — ничего не делаем
    if (!user) return

    // Если дашборд отключен — редирект на первый доступный раздел
    const isAdmin = user.role === 'super_admin' || user.role === 'administrator' || user.role === 'admin'
    if (!isAdmin && !user.dashboard_enabled) {
      if (user.whatsapp_enabled) router.push('/dashboard/chat')
      else if (user.pipeline_enabled) router.push('/dashboard/pipeline')
      else if (user.clients_enabled) router.push('/dashboard/clients')
      else if (user.broadcast_enabled) router.push('/dashboard/broadcast')
      return
    }

    const fetchData = async () => {
      try {
        setIsLoading(true)
        const [statsData, activitiesData, dealsData, conversationsData] = await Promise.all([
          dashboard.stats(),
          dashboard.activities(),
          dealsApi.list({ per_page: 5 }),
          conversationsApi.list({ status: 'active' })
        ])
        
        setStats(statsData)
        setRecentActivities(activitiesData)
        setRecentDeals(dealsData.data)
        setRecentConversations(conversationsData.data.slice(0, 3))
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [])

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <Header title="Дашборд" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden transition-colors duration-300">
      <Header title="Дашборд" />
      <main className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scrollbar-thin scrollbar-thumb-primary/10 hover:scrollbar-thumb-primary/20">
        {/* KPI Section - Compact rows */}
        <div className="animate-in fade-in slide-in-from-top-4 duration-500">
          {stats && <KPICards stats={stats} />}
        </div>

        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 items-start">
          {/* Main Area (Left + Middle) */}
          <div className="xl:col-span-3 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Recent deals */}
              <div className="animate-in fade-in slide-in-from-left-4 duration-700 delay-100">
                <RecentDeals deals={recentDeals} />
              </div>
              
              {/* Active conversations */}
              <div className="animate-in fade-in slide-in-from-right-4 duration-700 delay-200">
                <ConversationPreview conversations={recentConversations} />
              </div>
            </div>

            {/* AI Agent Status or something extra could go here if needed later */}
          </div>
          
          {/* Side Area (Activity Feed) */}
          <div className="xl:col-span-1 h-full animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
            <ActivityFeed activities={recentActivities} />
          </div>
        </div>
      </main>
    </div>
  )
}
