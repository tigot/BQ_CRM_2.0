<?php

declare(strict_types=1);

namespace Database\Seeders;

use App\Models\AIAgent;
use App\Models\Call;
use App\Models\Client;
use App\Models\Conversation;
use App\Models\Deal;
use App\Models\Lead;
use App\Models\Message;
use App\Models\SipConfig;
use App\Models\User;
use App\Models\WhatsAppAccount;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

final class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ── Users ──────────────────────────────────────────────────────
        $superAdmin = User::updateOrCreate(
            ['email' => 'admin@bqcrm.kz'],
            [
                'name' => 'Super Admin',
                'password' => Hash::make('Admin_12345!'),
                'role' => 'admin',
                'is_active' => true,
                'sip_enabled' => true,
                'whatsapp_enabled' => true,
                'pipeline_enabled' => true,
                'broadcast_enabled' => true,
                'clients_enabled' => true,
                'agents_enabled' => true,
                'dashboard_enabled' => true,
            ]
        );

        $admin = User::updateOrCreate(
            ['email' => 'admin@crm.kz'],
            [
                'name' => 'Администратор',
                'password' => Hash::make('admin123'),
                'role' => 'admin',
                'phone' => '+77001234567',
            ]
        );

        $manager1 = User::create([
            'name' => 'Алия Сериккызы',
            'email' => 'manager@crm.kz',
            'password' => Hash::make('manager123'),
            'role' => 'manager',
            'phone' => '+77001234568',
        ]);

        $manager2 = User::create([
            'name' => 'Иван Петров',
            'email' => 'ivan@crm.kz',
            'password' => Hash::make('ivan123'),
            'role' => 'manager',
            'phone' => '+77001234569',
        ]);

        $supervisor = User::create([
            'name' => 'Руководитель отдела',
            'email' => 'supervisor@crm.kz',
            'password' => Hash::make('super123'),
            'role' => 'supervisor',
            'phone' => '+77001234570',
        ]);

        // ── SIP Configs ─────────────────────────────────────────────────
        SipConfig::create([
            'user_id' => $admin->id,
            'server' => 'balqaragai.vpbx.kcell.kz',
            'username' => '101', 
            'password' => 'BqPassword123!',
            'port' => 8089, // Стандартный WSS для Kcell/Asterisk (замените если отличается)
            'transport' => 'wss',
            'is_active' => true,
        ]);

        SipConfig::create([
            'user_id' => $manager1->id,
            'server' => 'balqaragai.vpbx.kcell.kz',
            'username' => '102',
            'password' => 'BqPassword123!',
            'port' => 8089,
            'transport' => 'wss',
            'is_active' => true,
        ]);

        // ── WhatsApp Accounts ───────────────────────────────────────────
        $wa1 = WhatsAppAccount::create([
            'phone' => '+77770001111',
            'name' => 'Основной номер',
            'status' => 'disconnected',
            'assigned_agent_ids' => [1, 2],
        ]);

        $wa2 = WhatsAppAccount::create([
            'phone' => '+77770002222',
            'name' => 'Номер для бронирования',
            'status' => 'disconnected',
            'assigned_agent_ids' => [2],
        ]);

        // ── AI Agents ───────────────────────────────────────────────────
        $agent1 = AIAgent::create([
            'name' => 'Банкетный менеджер',
            'description' => 'Помогает клиентам с организацией банкетов и мероприятий',
            'role' => 'banquet_manager',
            'system_prompt' => "Ты банкетный менеджер ресторана премиум-класса в Казахстане. Твоя задача - помочь клиентам организовать банкеты и мероприятия.\n\nИнформация о залах:\n- VIP-зал \"Премиум\": до 60 человек, 15 000 тг/час, панорамный вид\n- Основной зал: до 80 человек, 10 000 тг/час\n- Малый зал: до 25 человек, 8 000 тг/час\n- Летняя терраса: до 40 человек, 12 000 тг/час (только летом)\n\nСредний чек на человека:\n- Эконом меню: 8 000 - 12 000 тг\n- Стандарт меню: 15 000 - 20 000 тг\n- Премиум меню: 25 000 - 35 000 тг\n\nПравила:\n1. Всегда здоровайся вежливо\n2. Уточняй дату, количество гостей, тип мероприятия\n3. Предлагай подходящие варианты\n4. При сложных вопросах предлагай связаться с менеджером\n5. Отвечай на казахском если клиент пишет на казахском",
            'knowledge_base' => [
                'halls' => ['VIP Премиум', 'Основной зал', 'Малый зал', 'Летняя терраса'],
                'pricePerHour' => ['vip' => 15000, 'main' => 10000, 'small' => 8000, 'terrace' => 12000],
                'menuPrices' => ['economy' => '8000-12000', 'standard' => '15000-20000', 'premium' => '25000-35000'],
            ],
            'triggers' => ['банкет', 'зал', 'праздник', 'свадьба', 'корпоратив', 'юбилей', 'меню', 'цены'],
            'is_active' => true,
            'assigned_whatsapp_ids' => [$wa1->id],
            'response_delay' => 2000,
            'model' => 'gpt-4o-mini',
        ]);

        $agent2 = AIAgent::create([
            'name' => 'Менеджер бронирования',
            'description' => 'Помогает с бронированием столиков',
            'role' => 'booking_manager',
            'system_prompt' => "Ты менеджер бронирования ресторана. Помогаешь клиентам забронировать столик.\n\nВремя работы: 11:00 - 23:00 ежедневно\nСтолики: от 2 до 8 человек\nБронь держится 15 минут\n\nПравила:\n1. Уточняй дату, время, количество гостей\n2. Проверяй доступность\n3. Подтверждай бронь\n4. Напоминай о правилах отмены (за 2 часа)",
            'knowledge_base' => ['workingHours' => '11:00 - 23:00', 'tables' => [2, 4, 6, 8]],
            'triggers' => ['бронь', 'столик', 'забронировать', 'резерв', 'свободно'],
            'is_active' => true,
            'assigned_whatsapp_ids' => [$wa1->id, $wa2->id],
            'response_delay' => 1500,
            'model' => 'gpt-4o-mini',
        ]);

        $agent3 = AIAgent::create([
            'name' => 'Менеджер по проблемам',
            'description' => 'Обрабатывает жалобы и решает проблемные ситуации',
            'role' => 'support_manager',
            'system_prompt' => "Ты менеджер по работе с клиентами. Твоя задача - решать проблемы и жалобы.\n\nПравила:\n1. Всегда извиняйся за неудобства\n2. Выслушивай проблему полностью\n3. Предлагай конкретные решения (скидка, бонус, возврат)\n4. При серьезных проблемах передавай руководителю",
            'knowledge_base' => ['compensations' => ['small' => '10% скидка', 'medium' => 'бесплатный десерт', 'large' => 'эскалация']],
            'triggers' => ['жалоба', 'проблема', 'плохо', 'недовольн', 'возврат', 'отмен'],
            'is_active' => true,
            'assigned_whatsapp_ids' => [],
            'response_delay' => 1000,
            'model' => 'gpt-4o-mini',
        ]);

        // ── Leads ───────────────────────────────────────────────────────
        $lead1 = Lead::create([
            'name' => 'Асан Турсынов', 'phone' => '+77771234567',
            'email' => 'asan@mail.kz', 'company' => 'ТОО "Казахстан Инвест"',
            'source' => 'whatsapp', 'status' => 'new',
            'assigned_to' => $manager1->id, 'value' => 500000,
            'tags' => ['банкет', 'vip', 'корпоратив'],
        ]);

        $lead2 = Lead::create([
            'name' => 'Мария Иванова', 'phone' => '+77772345678',
            'email' => 'maria@gmail.com',
            'source' => 'phone', 'status' => 'contacted',
            'assigned_to' => $manager2->id, 'value' => 150000,
            'tags' => ['свадьба'],
        ]);

        $lead3 = Lead::create([
            'name' => 'Болат Нурланов', 'phone' => '+77773456789',
            'company' => 'АО "Нефтегаз"',
            'source' => 'referral', 'status' => 'qualified',
            'assigned_to' => $manager1->id, 'value' => 2000000,
            'tags' => ['корпоратив', 'vip'],
        ]);

        // ── Clients ─────────────────────────────────────────────────────
        $client1 = Client::create([
            'name' => 'Нурлан Абдуллаев', 'phone' => '+77776789012',
            'email' => 'nurlan@bigcompany.kz', 'company' => 'ТОО "Большая Компания"',
            'address' => 'г. Алматы, ул. Абая 150',
            'assigned_to' => $manager1->id,
            'total_deals' => 3, 'total_value' => 1500000,
            'tags' => ['vip', 'постоянный'],
        ]);

        // ── Deals ───────────────────────────────────────────────────────
        Deal::create(['title' => 'Корпоратив ТОО "Казахстан Инвест"', 'value' => 500000, 'stage' => 'first_contact', 'lead_id' => $lead1->id, 'assigned_to' => $manager1->id]);
        Deal::create(['title' => 'Свадьба Ивановой М.', 'value' => 150000, 'stage' => 'qualification', 'lead_id' => $lead2->id, 'assigned_to' => $manager2->id]);
        Deal::create(['title' => 'Корпоратив АО "Нефтегаз"', 'value' => 2000000, 'stage' => 'proposal', 'lead_id' => $lead3->id, 'assigned_to' => $manager1->id]);
        Deal::create(['title' => 'Банкет "Большая Компания"', 'value' => 800000, 'stage' => 'closed_won', 'client_id' => $client1->id, 'assigned_to' => $manager1->id]);

        // ── Conversations & Messages ─────────────────────────────────────
        $conv1 = Conversation::create([
            'whatsapp_account_id' => $wa1->id,
            'client_phone' => '+77771234567',
            'client_name' => 'Асан Турсынов',
            'lead_id' => $lead1->id,
            'handled_by' => 'ai',
            'current_agent_id' => $agent1->id,
            'last_message' => 'Здравствуйте! Хочу узнать про банкеты',
            'last_message_at' => now()->subMinutes(30),
            'unread_count' => 2,
            'status' => 'active',
        ]);

        Message::create(['conversation_id' => $conv1->id, 'content' => 'Здравствуйте! Хочу узнать про банкеты', 'from_me' => false, 'sender' => 'client', 'status' => 'read', 'timestamp' => now()->subMinutes(30)]);
        Message::create(['conversation_id' => $conv1->id, 'content' => 'Здравствуйте! Добро пожаловать в наш ресторан! Я банкетный менеджер и с радостью помогу.', 'from_me' => true, 'sender' => 'ai', 'agent_id' => $agent1->id, 'sender_name' => 'Банкетный менеджер', 'status' => 'delivered', 'timestamp' => now()->subMinutes(29)]);

        $conv2 = Conversation::create([
            'whatsapp_account_id' => $wa1->id,
            'client_phone' => '+77772345678',
            'client_name' => 'Мария Иванова',
            'lead_id' => $lead2->id,
            'handled_by' => 'manager',
            'assigned_manager_id' => $manager2->id,
            'last_message' => 'Спасибо за информацию!',
            'last_message_at' => now()->subHours(2),
            'unread_count' => 0,
            'status' => 'active',
        ]);

        Message::create(['conversation_id' => $conv2->id, 'content' => 'Добрый день! Интересует проведение свадьбы', 'from_me' => false, 'sender' => 'client', 'status' => 'read', 'timestamp' => now()->subHours(3)]);
        Message::create(['conversation_id' => $conv2->id, 'content' => 'Здравствуйте, Мария! Меня зовут Иван, я ваш персональный менеджер.', 'from_me' => true, 'sender' => 'manager', 'manager_id' => $manager2->id, 'sender_name' => 'Иван Петров', 'status' => 'read', 'timestamp' => now()->subHours(2)->subMinutes(30)]);
        Message::create(['conversation_id' => $conv2->id, 'content' => 'Спасибо за информацию!', 'from_me' => false, 'sender' => 'client', 'status' => 'read', 'timestamp' => now()->subHours(2)]);

        // ── Calls ───────────────────────────────────────────────────────
        Call::create(['phone' => '+77771234567', 'client_name' => 'Асан Турсынов', 'lead_id' => $lead1->id, 'direction' => 'inbound', 'status' => 'ended', 'duration' => 180, 'notes' => 'Уточнил детали по банкету', 'manager_id' => $manager1->id, 'started_at' => now()->subHours(5), 'ended_at' => now()->subHours(5)->addMinutes(3)]);
        Call::create(['phone' => '+77776789012', 'client_id' => $client1->id, 'client_name' => 'Нурлан Абдуллаев', 'direction' => 'outbound', 'status' => 'ended', 'duration' => 300, 'manager_id' => $manager1->id, 'started_at' => now()->subHours(8), 'ended_at' => now()->subHours(8)->addMinutes(5)]);

        $this->command->info('✅ База данных заполнена тестовыми данными!');
        $this->command->info('   admin@crm.kz / admin123');
        $this->command->info('   manager@crm.kz / manager123');
        $this->command->info('   supervisor@crm.kz / super123');
    }
}
