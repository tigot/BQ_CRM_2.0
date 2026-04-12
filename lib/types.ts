export type UserRole = 'super_admin' | 'administrator' | 'admin' | 'manager' | 'supervisor'

export interface User {
  id: string
  email: string
  password?: string
  name: string
  role: UserRole
  avatar?: string
  phone?: string
  is_active: boolean
  sip_enabled: boolean
  whatsapp_enabled: boolean
  pipeline_enabled: boolean
  broadcast_enabled: boolean
  clients_enabled: boolean
  agents_enabled: boolean
  dashboard_enabled: boolean
  createdAt: string
}

export interface Session {
  user: Omit<User, 'password'>
  expires: string
}

// Lead Types
export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type LeadSource = 'whatsapp' | 'phone' | 'website' | 'referral' | 'other'

export interface Lead {
  id: string
  name: string
  phone: string
  email?: string
  company?: string
  source: LeadSource
  status: LeadStatus
  assignedTo?: string
  assignedUser?: {
    id: string
    name: string
  }
  value?: number
  notes: Note[]
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface Note {
  id: string
  content: string
  authorId: string
  authorName: string
  createdAt: string
}

// Client Types
export interface Client {
  id: string
  name: string
  phone: string
  email?: string
  company?: string
  address?: string
  leadId?: string
  assignedTo?: string
  totalDeals: number
  totalValue: number
  notes: Note[]
  tags: string[]
  createdAt: string
  updatedAt: string
}

// Deal / Pipeline Types
export type DealStage = 'first_contact' | 'qualification' | 'proposal' | 'negotiation' | 'closed_won' | 'closed_lost'

export interface Deal {
  id: string
  title: string
  value: number
  stage: DealStage
  clientId?: string
  leadId?: string
  client?: {
    id: string
    name: string
    phone?: string
  }
  lead?: {
    id: string
    name: string
    phone?: string
  }
  assignedTo: string
  assignedUser?: {
    id: string
    name: string
  }
  expectedCloseDate?: string
  notes: Note[]
  createdAt: string
  updatedAt: string
}

// WhatsApp & Chat Types
export type MessageSender = 'client' | 'manager' | 'ai'

export interface Message {
  id: string
  conversationId: string
  content: string
  fromMe: boolean
  sender: MessageSender
  senderName?: string
  agentId?: string
  agentName?: string
  timestamp: string
  status: 'sent' | 'delivered' | 'read' | 'failed'
  mediaUrl?: string
  mediaType?: 'image' | 'video' | 'audio' | 'document'
}

export interface Conversation {
  id: string
  whatsappAccountId?: string
  instagramAccountId?: string
  whatsappAccount?: {
    id: string
    name: string
    phone: string
  }
  clientPhone: string
  clientName?: string
  clientId?: string
  leadId?: string
  handledBy: 'ai' | 'manager'
  currentAgentId?: string
  currentAgent?: {
    id: string
    name: string
  }
  assignedManagerId?: string
  assignedManager?: {
    id: string
    name: string
  }
  lastMessage?: string
  lastMessageAt: string
  unreadCount: number
  status: 'active' | 'waiting' | 'resolved'
  createdAt: string
}

export interface WhatsAppAccount {
  id: string
  phone: string
  name: string
  status: 'connected' | 'disconnected' | 'connecting' | 'qr_required' | string
  qrCode?: string
  assignedAgentIds?: string[]
  isActive?: boolean
  isAiActive?: boolean
  createdAt: string
}

// AI Agent Types
export interface AIAgent {
  id: string
  name: string
  description: string
  role: string
  systemPrompt: string
  knowledgeBase: any
  triggers: string[]
  isActive: boolean
  assignedWhatsAppIds: string[]
  responseDelay?: number
  model?: string
  maxContextMessages?: number
  createdAt: string
  updatedAt: string
}

// SIP / Call Types
export type CallStatus = 'ringing' | 'active' | 'ended' | 'missed' | 'rejected'
export type CallDirection = 'inbound' | 'outbound'

export interface Call {
  id: string
  phone: string
  clientId?: string
  clientName?: string
  leadId?: string
  direction: CallDirection
  status: CallStatus
  duration?: number
  recordingUrl?: string
  notes?: string
  managerId: string
  managerName?: string
  startedAt: string
  endedAt?: string
  durationFormatted?: string
}

export interface SipConfig {
  id: string
  userId: string
  server: string
  username: string
  password?: string
  port: number
  transport: 'ws' | 'wss'
  isActive: boolean
}

/** @deprecated Используйте SipConfig */
export type SIPConfig = Pick<SipConfig, 'server' | 'username' | 'password' | 'port' | 'transport'>

// Activity Types
export type ActivityType = 'lead_created' | 'deal_moved' | 'message_sent' | 'call_made' | 'note_added' | 'client_created'

export interface Activity {
  id: string
  type: ActivityType
  description: string
  entityId: string
  entityType: 'lead' | 'client' | 'deal' | 'conversation' | 'call'
  userId: string
  userName: string
  createdAt: string
}

// Dashboard Stats
export interface DashboardStats {
  totalLeads: number
  newLeadsToday: number
  totalClients: number
  activeDeals: number
  totalDealValue: number
  wonDealsThisMonth: number
  wonValueThisMonth: number
  conversionRate: number
  activeConversations: number
  aiHandledChats: number
  callsToday: number
}

// Broadcast Types
export type BroadcastStatus = 'draft' | 'processing' | 'completed' | 'paused'

export interface Broadcast {
  id: string
  name: string
  message: string
  minInterval: number
  maxInterval: number
  status: BroadcastStatus
  whatsappAccountId: string
  whatsappAccount?: WhatsAppAccount
  recipients?: BroadcastRecipient[]
  stats: {
    total: number
    sent: number
    failed: number
    pending: number
    replies: number
    progress: number
  }
  createdAt: string
  updatedAt: string
}

export interface BroadcastRecipient {
  id: string
  broadcastId: string
  phone: string
  status: 'pending' | 'sent' | 'failed'
  sentAt?: string
  error?: string
}

// Quick Reply Types
export interface QuickReply {
  id: string
  shortcode: string
  title: string
  content: string
  category?: string
}

// Product Catalog Types
export interface CatalogProduct {
  id: string
  name: string
  description: string
  price: number
  currency: string
  imageUrl?: string
  inStock: boolean
  category?: string
}

// ── Вспомогательные типы для API запросов ─────────────────────────────────

export interface CreateCallPayload {
  phone: string
  direction: CallDirection
  status: CallStatus
  clientId?: string
  leadId?: string
  notes?: string
  startedAt?: string
}

export interface UpdateCallPayload {
  status?: CallStatus
  duration?: number
  recordingUrl?: string
  notes?: string
  endedAt?: string
}

export interface CreateBroadcastPayload {
  name: string
  message: string
  whatsappAccountId: string
  minInterval?: number
  maxInterval?: number
  recipients: { phone: string }[]
}

export interface CreateUserPayload {
  name: string
  email: string
  password: string
  role: UserRole
  sip_enabled?: boolean
  whatsapp_enabled?: boolean
  pipeline_enabled?: boolean
  broadcast_enabled?: boolean
  clients_enabled?: boolean
  agents_enabled?: boolean
  dashboard_enabled?: boolean
}

export type UpdateUserPayload = Partial<Omit<CreateUserPayload, 'password'>> & {
  password?: string
}
