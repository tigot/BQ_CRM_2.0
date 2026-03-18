'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { FieldGroup, Field, FieldLabel, FieldError } from '@/components/ui/field'
import { MessageSquare, Phone, Bot, Users } from 'lucide-react'
import { toast } from 'sonner'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    const user = await login(email, password)

    if (user) {
      toast.success('Добро пожаловать!')
      
      const isAdmin = user.role === 'super_admin' || user.role === 'administrator' || user.role === 'admin'
      
      if (isAdmin || user.dashboard_enabled) {
        router.push('/dashboard')
      } else if (user.whatsapp_enabled) {
        router.push('/dashboard/chat')
      } else if (user.pipeline_enabled) {
        router.push('/dashboard/pipeline')
      } else if (user.clients_enabled) {
        router.push('/dashboard/clients')
      } else if (user.broadcast_enabled) {
        router.push('/dashboard/broadcast')
      } else {
        router.push('/dashboard/profile') // Профиль должен быть доступен всем
      }
    } else {
      setError('Неверный email или пароль')
      toast.error('Ошибка входа')
    }

    setIsLoading(false)
  }

  return (
    <div className="min-h-screen flex">
      {/* Left side - branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary to-primary/80" />
        <div className="relative z-10 flex flex-col justify-center p-12 text-primary-foreground">
          <h1 className="text-4xl font-bold mb-4 text-balance">
            CRM для отдела продаж
          </h1>
          <p className="text-lg opacity-90 mb-8 text-pretty">
            Управляйте клиентами, общайтесь через WhatsApp и автоматизируйте продажи с помощью AI
          </p>
          
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium">WhatsApp интеграция</p>
                <p className="text-sm opacity-75">Несколько номеров в одном месте</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium">AI агенты</p>
                <p className="text-sm opacity-75">Автоматические ответы клиентам</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium">SIP телефония</p>
                <p className="text-sm opacity-75">Звонки прямо из браузера</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="font-medium">Воронка продаж</p>
                <p className="text-sm opacity-75">Kanban доска для сделок</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - login form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="w-6 h-6 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl">Вход в систему</CardTitle>
            <CardDescription>
              Введите данные для входа в CRM
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    placeholder="admin@crm.kz"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </Field>
                
                <Field>
                  <FieldLabel htmlFor="password">Пароль</FieldLabel>
                  <Input
                    id="password"
                    type="password"
                    placeholder="Введите пароль"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                  />
                  {error && <FieldError>{error}</FieldError>}
                </Field>
              </FieldGroup>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Вход...' : 'Войти'}
              </Button>
            </form>

            <div className="mt-6 p-4 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">Тестовые аккаунты:</p>
              <div className="space-y-1 text-xs font-mono">
                <p><span className="text-muted-foreground">Админ:</span> admin@crm.kz / admin123</p>
                <p><span className="text-muted-foreground">Менеджер:</span> manager@crm.kz / manager123</p>
                <p><span className="text-muted-foreground">Руководитель:</span> supervisor@crm.kz / super123</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
