/**
 * API клиент для Laravel backend
 */

/**
 * Автоопределение URL бекенда:
 * 1. Если задана env-переменная NEXT_PUBLIC_API_URL — используем её
 * 2. Иначе: берём хост текущей страницы (window.location.hostname) + порт 8000
 *    Это позволяет развернуть проект на любом сервере без правки конфигурации
 */
function resolveApiBase(): string {
  // Приоритет — явно заданная переменная окружения
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL
  }
  // На клиенте: динамически определяем URL бекенда по текущему хосту
  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.hostname}:8000/api/v1`
  }
  // SSR fallback — localhost подходит и для Docker (через port forward), и для локальной разработки
  return 'http://localhost:8000/api/v1'
}

const API_BASE = resolveApiBase()
const TOKEN_KEY = 'crm_token'

// ── Token helpers ──────────────────────────────────────────────────────────

export function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function removeToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

// ── Base fetch ─────────────────────────────────────────────────────────────

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })

  if (!res.ok) {
    if (res.status === 401) {
      removeToken()
      if (typeof window !== 'undefined') {
        window.location.href = '/login'
      }
    }
    const err = await res.json().catch(() => ({ message: 'Network error' }))
    throw new Error(err.message || `HTTP ${res.status}`)
  }

  return res.json()
}

// ── Upload ─────────────────────────────────────────────────────────────────

export const uploadMedia = async (file: File): Promise<{ url: string; internal_url: string; path: string }> => {
  const token = getToken()
  const formData = new FormData()
  formData.append('file', file)

  const headers: HeadersInit = {
    Accept: 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }

  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    headers,
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Upload failed' }))
    throw new Error(err.message || 'Upload failed')
  }

  return res.json()
}

// ── Auth ───────────────────────────────────────────────────────────────────

export const auth = {
  login: (email: string, password: string) =>
    apiFetch<{ user: import('./types').User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    apiFetch('/auth/logout', { method: 'POST' }),

  me: () =>
    apiFetch<import('./types').User>('/auth/me'),
}

// ── Dashboard ──────────────────────────────────────────────────────────────

export const dashboard = {
  stats: () =>
    apiFetch<import('./types').DashboardStats>('/dashboard/stats'),

  activities: () =>
    apiFetch<import('./types').Activity[]>('/dashboard/activities'),
}

// ── Leads ──────────────────────────────────────────────────────────────────

export const leads = {
  list: (params?: Record<string, string | number>) => {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return apiFetch<{ data: import('./types').Lead[]; meta: { total: number; last_page: number } }>(`/leads${qs}`)
  },

  get: (id: string) =>
    apiFetch<{ data: import('./types').Lead }>(`/leads/${id}`),

  create: (data: Partial<import('./types').Lead>) =>
    apiFetch<{ data: import('./types').Lead }>('/leads', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<import('./types').Lead>) =>
    apiFetch<{ data: import('./types').Lead }>(`/leads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateStatus: (id: string, status: string) =>
    apiFetch(`/leads/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),

  delete: (id: string) =>
    apiFetch(`/leads/${id}`, { method: 'DELETE' }),

  addNote: (id: string, content: string) =>
    apiFetch(`/leads/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),

  convert: (id: string) =>
    apiFetch(`/leads/${id}/convert`, { method: 'POST' }),
}

// ── Clients ────────────────────────────────────────────────────────────────

export const clients = {
  list: (params?: Record<string, string | number>) => {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return apiFetch<{ data: import('./types').Client[]; meta: { total: number; last_page: number } }>(`/clients${qs}`)
  },

  get: (id: string) =>
    apiFetch<{ data: import('./types').Client }>(`/clients/${id}`),

  create: (data: Partial<import('./types').Client>) =>
    apiFetch<{ data: import('./types').Client }>('/clients', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<import('./types').Client>) =>
    apiFetch<{ data: import('./types').Client }>(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    apiFetch(`/clients/${id}`, { method: 'DELETE' }),

  addNote: (id: string, content: string) =>
    apiFetch(`/clients/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
}

// ── Deals ──────────────────────────────────────────────────────────────────

export const deals = {
  list: (params?: Record<string, string | number>) => {
    const qs = params ? '?' + new URLSearchParams(params as Record<string, string>).toString() : ''
    return apiFetch<{ data: import('./types').Deal[] }>(`/deals${qs}`)
  },

  get: (id: string) =>
    apiFetch<{ data: import('./types').Deal }>(`/deals/${id}`),

  create: (data: Partial<import('./types').Deal>) =>
    apiFetch<{ data: import('./types').Deal }>('/deals', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<import('./types').Deal>) =>
    apiFetch<{ data: import('./types').Deal }>(`/deals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateStage: (id: string, stage: string) =>
    apiFetch(`/deals/${id}/stage`, {
      method: 'PUT',
      body: JSON.stringify({ stage }),
    }),

  delete: (id: string) =>
    apiFetch(`/deals/${id}`, { method: 'DELETE' }),

  addNote: (id: string, content: string) =>
    apiFetch(`/deals/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
}

// ── Conversations ──────────────────────────────────────────────────────────

export const conversations = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return apiFetch<{ data: import('./types').Conversation[] }>(`/conversations${qs}`)
  },

  unreadCount: () =>
    apiFetch<{ count: number }>('/conversations/unread-count'),

  get: (id: string) =>
    apiFetch<{ data: import('./types').Conversation }>(`/conversations/${id}`),

  messages: (id: string) =>
    apiFetch<{ data: import('./types').Message[] }>(`/conversations/${id}/messages`),

  create: (data: { client_phone: string }) =>
    apiFetch<{ data: import('./types').Conversation }>('/conversations', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  sendMessage: (id: string, content: string | null = null, mediaUrl?: string, mediaType?: string) =>
    apiFetch<{ data: import('./types').Message }>(`/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, media_url: mediaUrl, media_type: mediaType }),
    }),

  assignManager: (id: string, managerId: string) =>
    apiFetch(`/conversations/${id}/assign-manager`, {
      method: 'PUT',
      body: JSON.stringify({ manager_id: managerId }),
    }),

  handOffToAI: (id: string, agentId?: string) =>
    apiFetch(`/conversations/${id}/hand-off-ai`, {
      method: 'PUT',
      body: JSON.stringify({ agent_id: agentId }),
    }),

  markAsRead: (id: string) =>
    apiFetch(`/conversations/${id}/read`, { method: 'PUT' }),

  resolve: (id: string) =>
    apiFetch(`/conversations/${id}/resolve`, { method: 'PUT' }),
}

// ── WhatsApp Accounts ──────────────────────────────────────────────────────

export const whatsapp = {
  list: () =>
    apiFetch<{ data: import('./types').WhatsAppAccount[] }>('/whatsapp'),

  create: (data: { phone: string; name: string; assigned_agent_ids?: string[] }) =>
    apiFetch<{ data: import('./types').WhatsAppAccount }>('/whatsapp', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<import('./types').WhatsAppAccount> & { is_ai_active?: boolean }) =>
    apiFetch<{ data: import('./types').WhatsAppAccount }>(`/whatsapp/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  connect: (id: string) =>
    apiFetch(`/whatsapp/${id}/connect`, { method: 'POST' }),

  disconnect: (id: string) =>
    apiFetch(`/whatsapp/${id}/disconnect`, { method: 'POST' }),

  delete: (id: string) =>
    apiFetch(`/whatsapp/${id}`, { method: 'DELETE' }),

  getQR: (id: string) =>
    apiFetch<{ qrCode: string | null; status: string }>(`/whatsapp/${id}/qr`),

  sync: (id: string, limit: number = 100) =>
    apiFetch<{ message: string }>(`/whatsapp/${id}/sync`, {
      method: 'POST',
      body: JSON.stringify({ limit }),
    }),
}

// ── Instagram Accounts ──────────────────────────────────────────────────────

export const instagram = {
  list: () =>
    apiFetch<{ data: any[] }>('/instagram'),

  create: (data: { username: string; password?: string; name: string; assigned_agent_ids?: string[] }) =>
    apiFetch<{ data: any }>('/instagram', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    apiFetch<{ data: any }>(`/instagram/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  connect: (id: string) =>
    apiFetch(`/instagram/${id}/connect`, { method: 'POST' }),

  delete: (id: string) =>
    apiFetch(`/instagram/${id}`, { method: 'DELETE' }),
}

// ── AI Agents ──────────────────────────────────────────────────────────────

export const agents = {
  list: () =>
    apiFetch<{ data: import('./types').AIAgent[] }>('/agents'),

  get: (id: string) =>
    apiFetch<{ data: import('./types').AIAgent }>(`/agents/${id}`),

  create: (data: Partial<import('./types').AIAgent>) =>
    apiFetch<{ data: import('./types').AIAgent }>('/agents', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<import('./types').AIAgent>) =>
    apiFetch<{ data: import('./types').AIAgent }>(`/agents/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggle: (id: string) =>
    apiFetch(`/agents/${id}/toggle`, { method: 'PUT' }),

  test: (id: string, message: string) =>
    apiFetch<{ response: string }>(`/agents/${id}/test`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  delete: (id: string) =>
    apiFetch(`/agents/${id}`, { method: 'DELETE' }),
}

// ── AI Knowledge ───────────────────────────────────────────────────────────

export interface AIKnowledgeItem {
  id: number
  content: string
  category?: string
  is_verified: boolean
  created_at: string
}

export const aiKnowledge = {
  list: () =>
    apiFetch<AIKnowledgeItem[]>('/ai/knowledge'),

  create: (data: { content: string; category?: string }) =>
    apiFetch<AIKnowledgeItem>('/ai/knowledge', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verify: (id: number) =>
    apiFetch<AIKnowledgeItem>(`/ai/knowledge/${id}/verify`, { method: 'POST' }),

  delete: (id: number) =>
    apiFetch(`/ai/knowledge/${id}`, { method: 'DELETE' }),
}

// ── Calls ──────────────────────────────────────────────────────────────────

export const calls = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return apiFetch<{ data: import('./types').Call[] }>(`/calls${qs}`)
  },

  get: (id: string) =>
    apiFetch<{ data: import('./types').Call }>(`/calls/${id}`),

  create: (data: import('./types').CreateCallPayload) =>
    apiFetch<{ data: import('./types').Call }>('/calls', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: import('./types').UpdateCallPayload) =>
    apiFetch<{ data: import('./types').Call }>(`/calls/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
}

// ── SIP Configuration ──────────────────────────────────────────────────────

export const sip = {
  get: () =>
    apiFetch<{ data: import('./types').SipConfig | null }>('/sip/config'),

  update: (data: Partial<import('./types').SipConfig>) =>
    apiFetch<{ data: import('./types').SipConfig }>('/sip/config', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
}
// ── Kcell VATS Sync ────────────────────────────────────────────────────────

export const kcell = {
  syncHistory: (period: string = 'today') =>
    apiFetch<{ message: string; synced_count: number }>('/kcell/sync-history', {
      method: 'POST',
      body: JSON.stringify({ period }),
    }),

  syncCall: (uid: string) =>
    apiFetch<{ message: string; call: import('./types').Call }>('/kcell/sync-call', {
      method: 'POST',
      body: JSON.stringify({ uid }),
    }),
}

// ── Broadcasts ─────────────────────────────────────────────────────────────

export const broadcasts = {
  list: () =>
    apiFetch<{ data: import('./types').Broadcast[] }>('/broadcasts'),

  get: (id: string) =>
    apiFetch<{ data: import('./types').Broadcast }>(`/broadcasts/${id}`),

  create: (data: import('./types').CreateBroadcastPayload) =>
    apiFetch<{ data: import('./types').Broadcast }>('/broadcasts', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  start: (id: string) =>
    apiFetch<{ message: string; status: string }>(`/broadcasts/${id}/start`, { method: 'POST' }),

  pause: (id: string) =>
    apiFetch<{ message: string; status: string }>(`/broadcasts/${id}/pause`, { method: 'POST' }),

  delete: (id: string) =>
    apiFetch(`/broadcasts/${id}`, { method: 'DELETE' }),
}

// ── Users & Roles ──────────────────────────────────────────────────────────

export const usersArr = {
  list: () =>
    apiFetch<{ data: import('./types').User[] }>('/users'),

  create: (data: import('./types').CreateUserPayload) =>
    apiFetch<{ data: import('./types').User }>('/users', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: import('./types').UpdateUserPayload) =>
    apiFetch<{ data: import('./types').User }>(`/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  toggleBlock: (id: string) =>
    apiFetch<{ message: string }>(`/users/${id}/toggle-block`, { method: 'PUT' }),

  roles: () =>
    apiFetch<{ data: { id: number; name: string }[] }>('/roles'),
}

// ── Feedback ───────────────────────────────────────────────────────────────

export const feedback = {
  list: () =>
    apiFetch<any[]>('/feedback'),

  create: (data: { type: string; content: string }) =>
    apiFetch('/feedback', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, status: string) =>
    apiFetch(`/feedback/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    }),
}

// ── Каталог ──────────────────────────────────────────────────────
export const catalog = {
  list: (category?: string) =>
    apiFetch<any[]>(`/catalog${category ? `?category=${category}` : ''}`),

  get: (id: string) =>
    apiFetch<any>(`/catalog/${id}`),

  create: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? getToken() : null
    return fetch(`${API_BASE}/catalog`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData,
    }).then(async r => {
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || 'Ошибка API')
      return data
    })
  },

  update: (id: string, formData: FormData) => {
    formData.append('_method', 'PUT')
    const token = typeof window !== 'undefined' ? getToken() : null
    return fetch(`${API_BASE}/catalog/${id}`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData,
    }).then(async r => {
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || 'Ошибка API')
      return data
    })
  },

  delete: (id: string) =>
    apiFetch(`/catalog/${id}`, { method: 'DELETE' }),
}

// ── Быстрые ответы ──────────────────────────────────────────────
export const quickReplies = {
  list: () =>
    apiFetch<any[]>('/quick-replies'),

  create: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? getToken() : null
    return fetch(`${API_BASE}/quick-replies`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData,
    }).then(async r => {
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || 'Ошибка API')
      return data
    })
  },

  update: (id: string, formData: FormData) => {
    formData.append('_method', 'PUT')
    const token = typeof window !== 'undefined' ? getToken() : null
    return fetch(`${API_BASE}/quick-replies/${id}`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData,
    }).then(async r => {
      const data = await r.json()
      if (!r.ok) throw new Error(data.message || 'Ошибка API')
      return data
    })
  },

  delete: (id: string) =>
    apiFetch(`/quick-replies/${id}`, { method: 'DELETE' }),
}
