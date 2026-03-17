import type {
  User,
  Lead,
  Client,
  Deal,
  Conversation,
  Message,
  WhatsAppAccount,
  AIAgent,
  Call,
  Activity,
  DashboardStats,
} from './types'

// Users (password: "password123" hashed would be stored here in production)
export const users: User[] = [
  {
    id: 'user_1',
    email: 'admin@crm.kz',
    password: 'admin123',
    name: 'Администратор',
    role: 'admin',
    avatar: '/avatars/admin.jpg',
    phone: '+77001234567',
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'user_2',
    email: 'manager@crm.kz',
    password: 'manager123',
    name: 'Алия Сериккызы',
    role: 'manager',
    avatar: '/avatars/manager1.jpg',
    phone: '+77001234568',
    createdAt: '2024-01-15T00:00:00Z',
  },
  {
    id: 'user_3',
    email: 'ivan@crm.kz',
    password: 'ivan123',
    name: 'Иван Петров',
    role: 'manager',
    avatar: '/avatars/manager2.jpg',
    phone: '+77001234569',
    createdAt: '2024-02-01T00:00:00Z',
  },
  {
    id: 'user_4',
    email: 'supervisor@crm.kz',
    password: 'super123',
    name: 'Руководитель отдела',
    role: 'supervisor',
    avatar: '/avatars/supervisor.jpg',
    phone: '+77001234570',
    createdAt: '2024-01-10T00:00:00Z',
  },
]

// Leads
export const leads: Lead[] = [
  {
    id: 'lead_1',
    name: 'Асан Турсынов',
    phone: '+77771234567',
    email: 'asan@mail.kz',
    company: 'ТОО "Казахстан Инвест"',
    source: 'whatsapp',
    status: 'new',
    assignedTo: 'user_2',
    value: 500000,
    notes: [
      {
        id: 'note_1',
        content: 'Интересуется банкетом на 50 персон',
        authorId: 'user_2',
        authorName: 'Алия Сериккызы',
        createdAt: '2024-03-15T10:30:00Z',
      },
    ],
    tags: ['банкет', 'vip', 'корпоратив'],
    createdAt: '2024-03-15T10:00:00Z',
    updatedAt: '2024-03-15T10:30:00Z',
  },
  {
    id: 'lead_2',
    name: 'Мария Иванова',
    phone: '+77772345678',
    email: 'maria@gmail.com',
    source: 'phone',
    status: 'contacted',
    assignedTo: 'user_3',
    value: 150000,
    notes: [],
    tags: ['свадьба'],
    createdAt: '2024-03-14T14:00:00Z',
    updatedAt: '2024-03-14T16:00:00Z',
  },
  {
    id: 'lead_3',
    name: 'Болат Нурланов',
    phone: '+77773456789',
    email: 'bolat@business.kz',
    company: 'АО "Нефтегаз"',
    source: 'referral',
    status: 'qualified',
    assignedTo: 'user_2',
    value: 2000000,
    notes: [
      {
        id: 'note_2',
        content: 'Планирует корпоратив на 200 человек',
        authorId: 'user_2',
        authorName: 'Алия Сериккызы',
        createdAt: '2024-03-13T11:00:00Z',
      },
    ],
    tags: ['корпоратив', 'vip', 'крупный клиент'],
    createdAt: '2024-03-10T09:00:00Z',
    updatedAt: '2024-03-13T11:00:00Z',
  },
  {
    id: 'lead_4',
    name: 'Айгуль Касымова',
    phone: '+77774567890',
    source: 'website',
    status: 'proposal',
    assignedTo: 'user_3',
    value: 300000,
    notes: [],
    tags: ['день рождения'],
    createdAt: '2024-03-12T16:00:00Z',
    updatedAt: '2024-03-14T10:00:00Z',
  },
  {
    id: 'lead_5',
    name: 'Сергей Ким',
    phone: '+77775678901',
    email: 'sergey.kim@company.kz',
    company: 'ИП Ким',
    source: 'whatsapp',
    status: 'negotiation',
    assignedTo: 'user_2',
    value: 750000,
    notes: [],
    tags: ['юбилей', 'премиум'],
    createdAt: '2024-03-08T11:00:00Z',
    updatedAt: '2024-03-15T09:00:00Z',
  },
]

// Clients
export const clients: Client[] = [
  {
    id: 'client_1',
    name: 'Нурлан Абдуллаев',
    phone: '+77776789012',
    email: 'nurlan@bigcompany.kz',
    company: 'ТОО "Большая Компания"',
    address: 'г. Алматы, ул. Абая 150',
    assignedTo: 'user_2',
    totalDeals: 3,
    totalValue: 1500000,
    notes: [
      {
        id: 'note_3',
        content: 'Постоянный клиент, предпочитает VIP-зал',
        authorId: 'user_2',
        authorName: 'Алия Сериккызы',
        createdAt: '2024-02-01T10:00:00Z',
      },
    ],
    tags: ['vip', 'постоянный'],
    createdAt: '2023-06-15T00:00:00Z',
    updatedAt: '2024-03-10T00:00:00Z',
  },
  {
    id: 'client_2',
    name: 'Динара Жумабаева',
    phone: '+77777890123',
    email: 'dinara@mail.kz',
    assignedTo: 'user_3',
    totalDeals: 1,
    totalValue: 200000,
    notes: [],
    tags: [],
    createdAt: '2024-01-20T00:00:00Z',
    updatedAt: '2024-03-05T00:00:00Z',
  },
  {
    id: 'client_3',
    name: 'Тимур Рахимов',
    phone: '+77778901234',
    email: 'timur@enterprise.kz',
    company: 'ТОО "Энтерпрайз"',
    address: 'г. Астана, пр. Республики 89',
    assignedTo: 'user_2',
    totalDeals: 5,
    totalValue: 3200000,
    notes: [],
    tags: ['vip', 'корпоративный', 'постоянный'],
    createdAt: '2023-03-10T00:00:00Z',
    updatedAt: '2024-03-12T00:00:00Z',
  },
]

// Deals
export const deals: Deal[] = [
  {
    id: 'deal_1',
    title: 'Корпоратив ТОО "Казахстан Инвест"',
    value: 500000,
    stage: 'first_contact',
    leadId: 'lead_1',
    assignedTo: 'user_2',
    expectedCloseDate: '2024-04-15',
    notes: [],
    createdAt: '2024-03-15T10:00:00Z',
    updatedAt: '2024-03-15T10:00:00Z',
  },
  {
    id: 'deal_2',
    title: 'Свадьба Ивановой М.',
    value: 150000,
    stage: 'qualification',
    leadId: 'lead_2',
    assignedTo: 'user_3',
    expectedCloseDate: '2024-05-20',
    notes: [],
    createdAt: '2024-03-14T14:00:00Z',
    updatedAt: '2024-03-14T16:00:00Z',
  },
  {
    id: 'deal_3',
    title: 'Корпоратив АО "Нефтегаз"',
    value: 2000000,
    stage: 'proposal',
    leadId: 'lead_3',
    assignedTo: 'user_2',
    expectedCloseDate: '2024-04-01',
    notes: [],
    createdAt: '2024-03-10T09:00:00Z',
    updatedAt: '2024-03-13T11:00:00Z',
  },
  {
    id: 'deal_4',
    title: 'День рождения Касымовой А.',
    value: 300000,
    stage: 'negotiation',
    leadId: 'lead_4',
    assignedTo: 'user_3',
    expectedCloseDate: '2024-03-25',
    notes: [],
    createdAt: '2024-03-12T16:00:00Z',
    updatedAt: '2024-03-14T10:00:00Z',
  },
  {
    id: 'deal_5',
    title: 'Юбилей ИП Ким',
    value: 750000,
    stage: 'negotiation',
    leadId: 'lead_5',
    assignedTo: 'user_2',
    expectedCloseDate: '2024-03-30',
    notes: [],
    createdAt: '2024-03-08T11:00:00Z',
    updatedAt: '2024-03-15T09:00:00Z',
  },
  {
    id: 'deal_6',
    title: 'Банкет "Большая Компания"',
    value: 800000,
    stage: 'closed_won',
    clientId: 'client_1',
    assignedTo: 'user_2',
    notes: [],
    createdAt: '2024-02-15T00:00:00Z',
    updatedAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'deal_7',
    title: 'Корпоратив "Энтерпрайз"',
    value: 1200000,
    stage: 'closed_won',
    clientId: 'client_3',
    assignedTo: 'user_2',
    notes: [],
    createdAt: '2024-02-01T00:00:00Z',
    updatedAt: '2024-02-28T00:00:00Z',
  },
]

// WhatsApp Accounts
export const whatsappAccounts: WhatsAppAccount[] = [
  {
    id: 'wa_1',
    phone: '+77770001111',
    name: 'Основной номер',
    status: 'connected',
    assignedAgentIds: ['agent_1', 'agent_2'],
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'wa_2',
    phone: '+77770002222',
    name: 'Номер для бронирования',
    status: 'connected',
    assignedAgentIds: ['agent_2'],
    createdAt: '2024-02-01T00:00:00Z',
  },
  {
    id: 'wa_3',
    phone: '+77770003333',
    name: 'Поддержка клиентов',
    status: 'disconnected',
    assignedAgentIds: ['agent_3'],
    createdAt: '2024-03-01T00:00:00Z',
  },
]

// Conversations
export const conversations: Conversation[] = [
  {
    id: 'conv_1',
    whatsappAccountId: 'wa_1',
    clientPhone: '+77771234567',
    clientName: 'Асан Турсынов',
    leadId: 'lead_1',
    handledBy: 'ai',
    currentAgentId: 'agent_1',
    lastMessage: 'Здравствуйте! Хочу узнать про банкеты',
    lastMessageAt: '2024-03-15T10:00:00Z',
    unreadCount: 2,
    status: 'active',
    createdAt: '2024-03-15T09:55:00Z',
  },
  {
    id: 'conv_2',
    whatsappAccountId: 'wa_1',
    clientPhone: '+77772345678',
    clientName: 'Мария Иванова',
    leadId: 'lead_2',
    handledBy: 'manager',
    assignedManagerId: 'user_3',
    lastMessage: 'Спасибо за информацию!',
    lastMessageAt: '2024-03-14T16:30:00Z',
    unreadCount: 0,
    status: 'active',
    createdAt: '2024-03-14T14:00:00Z',
  },
  {
    id: 'conv_3',
    whatsappAccountId: 'wa_2',
    clientPhone: '+77773456789',
    clientName: 'Болат Нурланов',
    leadId: 'lead_3',
    handledBy: 'ai',
    currentAgentId: 'agent_2',
    lastMessage: 'Какие даты свободны в апреле?',
    lastMessageAt: '2024-03-13T11:20:00Z',
    unreadCount: 1,
    status: 'waiting',
    createdAt: '2024-03-10T09:00:00Z',
  },
  {
    id: 'conv_4',
    whatsappAccountId: 'wa_1',
    clientPhone: '+77776789012',
    clientName: 'Нурлан Абдуллаев',
    clientId: 'client_1',
    handledBy: 'manager',
    assignedManagerId: 'user_2',
    lastMessage: 'Договорились, жду счет',
    lastMessageAt: '2024-03-10T15:00:00Z',
    unreadCount: 0,
    status: 'resolved',
    createdAt: '2024-03-10T14:00:00Z',
  },
]

// Messages
export const messages: Message[] = [
  // Conversation 1
  {
    id: 'msg_1',
    conversationId: 'conv_1',
    content: 'Здравствуйте! Хочу узнать про банкеты',
    fromMe: false,
    sender: 'client',
    timestamp: '2024-03-15T09:55:00Z',
    status: 'read',
  },
  {
    id: 'msg_2',
    conversationId: 'conv_1',
    content: 'Здравствуйте! Добро пожаловать в наш ресторан! Я банкетный менеджер и с радостью помогу вам организовать мероприятие. Какое событие вы планируете отметить?',
    fromMe: true,
    sender: 'ai',
    agentId: 'agent_1',
    agentName: 'Банкетный менеджер',
    timestamp: '2024-03-15T09:55:30Z',
    status: 'read',
  },
  {
    id: 'msg_3',
    conversationId: 'conv_1',
    content: 'Корпоратив на 50 человек, в конце апреля',
    fromMe: false,
    sender: 'client',
    timestamp: '2024-03-15T09:58:00Z',
    status: 'read',
  },
  {
    id: 'msg_4',
    conversationId: 'conv_1',
    content: 'Отлично! Для корпоратива на 50 человек у нас есть несколько вариантов:\n\n1. VIP-зал "Премиум" - до 60 человек, 15 000 тг/час\n2. Основной зал - до 80 человек, 10 000 тг/час\n\nКакой формат мероприятия планируете - фуршет или банкет с посадкой?',
    fromMe: true,
    sender: 'ai',
    agentId: 'agent_1',
    agentName: 'Банкетный менеджер',
    timestamp: '2024-03-15T09:58:45Z',
    status: 'delivered',
  },
  {
    id: 'msg_5',
    conversationId: 'conv_1',
    content: 'Банкет с посадкой, VIP зал интересен',
    fromMe: false,
    sender: 'client',
    timestamp: '2024-03-15T10:00:00Z',
    status: 'read',
  },
  // Conversation 2
  {
    id: 'msg_6',
    conversationId: 'conv_2',
    content: 'Добрый день! Интересует проведение свадьбы',
    fromMe: false,
    sender: 'client',
    timestamp: '2024-03-14T14:00:00Z',
    status: 'read',
  },
  {
    id: 'msg_7',
    conversationId: 'conv_2',
    content: 'Здравствуйте, Мария! Меня зовут Иван, я ваш персональный менеджер. Буду рад помочь с организацией свадьбы. На какую дату планируете и сколько гостей ожидается?',
    fromMe: true,
    sender: 'manager',
    senderName: 'Иван Петров',
    timestamp: '2024-03-14T14:05:00Z',
    status: 'read',
  },
  {
    id: 'msg_8',
    conversationId: 'conv_2',
    content: '20 мая, примерно 40 гостей',
    fromMe: false,
    sender: 'client',
    timestamp: '2024-03-14T14:10:00Z',
    status: 'read',
  },
  {
    id: 'msg_9',
    conversationId: 'conv_2',
    content: 'Отличная дата! У нас как раз свободен наш романтический зал с выходом на террасу. Для 40 гостей он идеально подойдет. Могу отправить вам фото и меню?',
    fromMe: true,
    sender: 'manager',
    senderName: 'Иван Петров',
    timestamp: '2024-03-14T14:15:00Z',
    status: 'read',
  },
  {
    id: 'msg_10',
    conversationId: 'conv_2',
    content: 'Да, пожалуйста! Спасибо за информацию!',
    fromMe: false,
    sender: 'client',
    timestamp: '2024-03-14T16:30:00Z',
    status: 'read',
  },
]

// AI Agents
export const aiAgents: AIAgent[] = [
  {
    id: 'agent_1',
    name: 'Банкетный менеджер',
    description: 'Помогает клиентам с организацией банкетов и мероприятий',
    role: 'banquet_manager',
    systemPrompt: `Ты банкетный менеджер ресторана премиум-класса в Казахстане. Твоя задача - помочь клиентам организовать банкеты и мероприятия.

Информация о залах:
- VIP-зал "Премиум": до 60 человек, 15 000 тг/час, панорамный вид
- Основной зал: до 80 человек, 10 000 тг/час
- Малый зал: до 25 человек, 8 000 тг/час
- Летняя терраса: до 40 человек, 12 000 тг/час (только летом)

Средний чек на человека:
- Эконом меню: 8 000 - 12 000 тг
- Стандарт меню: 15 000 - 20 000 тг
- Премиум меню: 25 000 - 35 000 тг

Правила:
1. Всегда здоровайся вежливо
2. Уточняй дату, количество гостей, тип мероприятия
3. Предлагай подходящие варианты
4. При сложных вопросах предлагай связаться с менеджером
5. Отвечай на казахском если клиент пишет на казахском`,
    knowledgeBase: {
      halls: ['VIP Премиум', 'Основной зал', 'Малый зал', 'Летняя терраса'],
      pricePerHour: { vip: 15000, main: 10000, small: 8000, terrace: 12000 },
      menuPrices: { economy: '8000-12000', standard: '15000-20000', premium: '25000-35000' },
    },
    triggers: ['банкет', 'зал', 'праздник', 'свадьба', 'корпоратив', 'юбилей', 'меню', 'цены'],
    isActive: true,
    assignedWhatsAppIds: ['wa_1'],
    responseDelay: 2000,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'agent_2',
    name: 'Менеджер бронирования',
    description: 'Помогает с бронированием столиков и проверкой доступности',
    role: 'booking_manager',
    systemPrompt: `Ты менеджер бронирования ресторана. Помогаешь клиентам забронировать столик.

Время работы: 11:00 - 23:00 ежедневно
Столики: от 2 до 8 человек
Бронь держится 15 минут

Правила:
1. Уточняй дату, время, количество гостей
2. Проверяй доступность (имитируй что проверяешь систему)
3. Подтверждай бронь
4. Напоминай о правилах отмены (за 2 часа)`,
    knowledgeBase: {
      workingHours: '11:00 - 23:00',
      tables: [2, 4, 6, 8],
      holdTime: 15,
    },
    triggers: ['бронь', 'столик', 'забронировать', 'резерв', 'свободно'],
    isActive: true,
    assignedWhatsAppIds: ['wa_1', 'wa_2'],
    responseDelay: 1500,
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-03-01T00:00:00Z',
  },
  {
    id: 'agent_3',
    name: 'Менеджер по проблемам',
    description: 'Обрабатывает жалобы и решает проблемные ситуации',
    role: 'support_manager',
    systemPrompt: `Ты менеджер по работе с клиентами. Твоя задача - решать проблемы и жалобы.

Правила:
1. Всегда извиняйся за неудобства
2. Выслушивай проблему полностью
3. Предлагай конкретные решения (скидка, бонус, возврат)
4. При серьезных проблемах передавай руководителю
5. Записывай детали для последующей работы

Компенсации:
- Мелкие проблемы: скидка 10% на следующий визит
- Средние проблемы: бесплатный десерт или напиток
- Серьезные проблемы: эскалация руководителю`,
    knowledgeBase: {
      compensations: {
        small: '10% скидка',
        medium: 'бесплатный десерт',
        large: 'эскалация',
      },
    },
    triggers: ['жалоба', 'проблема', 'плохо', 'недовольн', 'возврат', 'отмен'],
    isActive: true,
    assignedWhatsAppIds: ['wa_3'],
    responseDelay: 1000,
    createdAt: '2024-02-01T00:00:00Z',
    updatedAt: '2024-03-01T00:00:00Z',
  },
]

// Calls
export const calls: Call[] = [
  {
    id: 'call_1',
    phone: '+77771234567',
    clientName: 'Асан Турсынов',
    leadId: 'lead_1',
    direction: 'inbound',
    status: 'ended',
    duration: 180,
    notes: 'Уточнил детали по банкету',
    managerId: 'user_2',
    startedAt: '2024-03-15T11:00:00Z',
    endedAt: '2024-03-15T11:03:00Z',
  },
  {
    id: 'call_2',
    phone: '+77776789012',
    clientId: 'client_1',
    clientName: 'Нурлан Абдуллаев',
    direction: 'outbound',
    status: 'ended',
    duration: 300,
    notes: 'Согласовали детали мероприятия',
    managerId: 'user_2',
    startedAt: '2024-03-14T15:00:00Z',
    endedAt: '2024-03-14T15:05:00Z',
  },
  {
    id: 'call_3',
    phone: '+77772345678',
    clientName: 'Мария Иванова',
    leadId: 'lead_2',
    direction: 'inbound',
    status: 'missed',
    managerId: 'user_3',
    startedAt: '2024-03-14T12:00:00Z',
  },
]

// Activities
export const activities: Activity[] = [
  {
    id: 'act_1',
    type: 'lead_created',
    description: 'Создан новый лид: Асан Турсынов',
    entityId: 'lead_1',
    entityType: 'lead',
    userId: 'user_2',
    userName: 'Алия Сериккызы',
    createdAt: '2024-03-15T10:00:00Z',
  },
  {
    id: 'act_2',
    type: 'message_sent',
    description: 'AI ответил клиенту Асан Турсынов',
    entityId: 'conv_1',
    entityType: 'conversation',
    userId: 'system',
    userName: 'Банкетный менеджер (AI)',
    createdAt: '2024-03-15T09:55:30Z',
  },
  {
    id: 'act_3',
    type: 'deal_moved',
    description: 'Сделка "Корпоратив АО Нефтегаз" перемещена в "Предложение"',
    entityId: 'deal_3',
    entityType: 'deal',
    userId: 'user_2',
    userName: 'Алия Сериккызы',
    createdAt: '2024-03-13T11:00:00Z',
  },
  {
    id: 'act_4',
    type: 'call_made',
    description: 'Звонок клиенту Нурлан Абдуллаев (5 мин)',
    entityId: 'call_2',
    entityType: 'call',
    userId: 'user_2',
    userName: 'Алия Сериккызы',
    createdAt: '2024-03-14T15:05:00Z',
  },
]

// Dashboard Stats
export const dashboardStats: DashboardStats = {
  totalLeads: leads.length,
  newLeadsToday: 1,
  totalClients: clients.length,
  activeDeals: deals.filter((d) => !d.stage.includes('closed')).length,
  totalDealValue: deals.filter((d) => !d.stage.includes('closed')).reduce((sum, d) => sum + d.value, 0),
  wonDealsThisMonth: 2,
  wonValueThisMonth: 2000000,
  conversionRate: 42,
  activeConversations: conversations.filter((c) => c.status === 'active').length,
  aiHandledChats: conversations.filter((c) => c.handledBy === 'ai').length,
  callsToday: 1,
}

// Helper functions
export function getLeadById(id: string): Lead | undefined {
  return leads.find((l) => l.id === id)
}

export function getClientById(id: string): Client | undefined {
  return clients.find((c) => c.id === id)
}

export function getUserById(id: string): User | undefined {
  return users.find((u) => u.id === id)
}

export function getConversationById(id: string): Conversation | undefined {
  return conversations.find((c) => c.id === id)
}

export function getMessagesByConversationId(conversationId: string): Message[] {
  return messages.filter((m) => m.conversationId === conversationId)
}

export function getAgentById(id: string): AIAgent | undefined {
  return aiAgents.find((a) => a.id === id)
}

export function getDealsByStage(stage: string): Deal[] {
  return deals.filter((d) => d.stage === stage)
}

export function getLeadsByStatus(status: string): Lead[] {
  return leads.filter((l) => l.status === status)
}
