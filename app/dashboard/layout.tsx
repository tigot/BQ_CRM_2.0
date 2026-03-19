'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { getToken } from '@/lib/api'
import { Sidebar } from '@/components/dashboard/sidebar'
import { CallPopup } from '@/components/calls/call-popup'
import { SipProvider, useSip } from '@/components/sip/sip-provider'
import { Spinner } from '@/components/ui/spinner'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { User as UserIcon, Phone as PhoneIcon } from 'lucide-react'
import { Dialer } from '@/components/sip/dialer'
import { Button } from '@/components/ui/button'
import { ClientProfileCard } from '@/components/dashboard/client_profile_card'
import { useReverb } from '@/hooks/use-reverb'

function DashboardContent({ children }: { children: React.ReactNode }) {
  const { isProfileOpen, profilePhone, closeProfile, callState } = useSip()
  const [isDialerOpen, setIsDialerOpen] = useState(false)

  return (
    <>
      <main className="flex-1 flex flex-col min-h-0 relative overflow-hidden">
        {children}
      </main>
      <CallPopup />
      
      {/* Dialer Overlay */}
      {isDialerOpen && (
        <div className="fixed bottom-24 right-6 z-50">
          <Dialer onClose={() => setIsDialerOpen(false)} />
        </div>
      )}

      {/* Floating Dial Button */}
      {!isDialerOpen && callState === 'idle' && (
        <Button
          onClick={() => setIsDialerOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-2xl bg-primary hover:bg-emerald-600 animate-in fade-in zoom-in duration-300 z-40 p-0"
        >
          <div className="relative">
            <PhoneIcon className="w-6 h-6 text-white fill-current" />
            <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-white rounded-full animate-ping" />
          </div>
        </Button>
      )}
      
      <Sheet open={isProfileOpen} onOpenChange={(open) => !open && closeProfile()}>
        <SheetContent className="p-0 sm:max-w-[500px] flex flex-col h-full border-l border-border shadow-2xl bg-background">
          <SheetHeader className="p-4 border-b bg-background/80 backdrop-blur-md sticky top-0 z-10">
            <SheetTitle className="flex items-center gap-2 text-primary">
              <UserIcon className="w-5 h-5 text-primary" />
              Карточка контакта
            </SheetTitle>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto bg-muted/10">
            {profilePhone && <ClientProfileCard phone={profilePhone} />}
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const { user, isLoading } = useAuth()
  const router = useRouter()

  // Realtime WebSocket: уведомления о передаче диалога от ИИ менеджеру
  // Подключаемся только если пользователь загружен и авторизован
  useReverb({
    userId: user ? user.id : null,
    authToken: user ? getToken() : null,
  })

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login')
    }
  }, [user, isLoading, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <Sidebar collapsed={sidebarCollapsed} onCollapse={setSidebarCollapsed} />
      <SipProvider>
        <DashboardContent>
          {children}
        </DashboardContent>
      </SipProvider>
    </div>
  )
}
