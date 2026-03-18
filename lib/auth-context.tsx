'use client'

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import type { User, UserRole } from './types'
import { auth, getToken, setToken, removeToken } from './api'

interface AuthContextType {
  user: Omit<User, 'password'> | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<Omit<User, 'password'> | null>
  logout: () => void
  hasRole: (roles: UserRole[]) => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const USER_KEY = 'crm_user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Omit<User, 'password'> | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Восстановить сессию из localStorage
    const stored = localStorage.getItem(USER_KEY)
    const token = getToken()
    if (stored && token) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem(USER_KEY)
        removeToken()
      }
    }
    setIsLoading(false)
  }, [])

  const login = useCallback(async (email: string, password: string): Promise<Omit<User, 'password'> | null> => {
    try {
      const data = await auth.login(email, password)
      setToken(data.token)
      const userData = data.user as Omit<User, 'password'>
      setUser(userData)
      localStorage.setItem(USER_KEY, JSON.stringify(userData))
      return userData
    } catch (e) {
      console.error('Login failed:', e)
      return null
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await auth.logout()
    } catch { /* игнорировать ошибку */ }
    setUser(null)
    removeToken()
    localStorage.removeItem(USER_KEY)
  }, [])

  const hasRole = useCallback(
    (roles: UserRole[]): boolean => {
      if (!user) return false
      return roles.includes(user.role)
    },
    [user]
  )

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
