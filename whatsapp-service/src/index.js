require('dotenv').config();

const express = require('express');
const app = express();
const { sessionRouter } = require('./routes/sessions');
const { messageRouter } = require('./routes/messages');
const WhatsAppManager = require('./WhatsAppManager');
const axios = require('axios');

app.use(express.json());

// Health check (до auth middleware — для Docker healthcheck)
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    sessions: WhatsAppManager.getActiveSessions(),
  });
});

// Middleware: проверка секрета (после /health)
app.use((req, res, next) => {
  // Пропускаем health check (уже обработан выше)
  const secret = req.headers['x-whatsapp-secret'] || req.headers['x-secret'];
  if (secret !== process.env.WHATSAPP_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

app.use('/sessions', sessionRouter);
app.use('/sessions', messageRouter);

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`✅ WhatsApp Service running on port ${PORT}`);

  // Авто-восстановление сессий из Laravel
  await restoreSessions();
});

/**
 * При запуске сервиса — восстановить сессии всех активных аккаунтов
 */
async function restoreSessions(retryWait = 5000, maxRetries = 20) {
  const LARAVEL_URL = process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1';
  const WA_SECRET = process.env.WHATSAPP_SECRET || '';
  const fs = require('fs');
  const path = require('path');

  // Глобальная очистка всех "хвостов" Chromium перед запуском
  const authDir = path.join(process.cwd(), '.wwebjs_auth');
  if (fs.existsSync(authDir)) {
    console.log('[WA] Очистка всех lock-файлов в .wwebjs_auth...');
    const sweep = (dir) => {
      try {
        const files = fs.readdirSync(dir);
        files.forEach(f => {
          const p = path.join(dir, f);
          if (fs.lstatSync(p).isDirectory()) sweep(p);
          else if (f.startsWith('Singleton')) {
            try { fs.unlinkSync(p); } catch (e) {}
          }
        });
      } catch (e) {}
    };
    sweep(authDir);
  }

  let attempt = 0;
  let accounts = [];

  while (attempt < maxRetries) {
    try {
      console.log(`[WA] Восстановление сессий из Laravel (попытка ${attempt + 1}/${maxRetries})...`);

      const response = await axios.get(`${LARAVEL_URL}/whatsapp/internal/active-accounts`, {
        headers: { 'X-WhatsApp-Secret': WA_SECRET },
        timeout: 5000,
      });

      accounts = response.data?.accounts ?? [];
      console.log(`[WA] ✅ Соединение установлено. Найдено ${accounts.length} активных аккаунтов`);
      break; // Выход из цикла при успехе
    } catch (err) {
      attempt++;
      console.warn(`[WA] ⚠️ Бэкенд не готов: ${err.message}`);
      if (attempt >= maxRetries) {
        console.error('[WA] ❌ Превышено количество попыток. Сервис запущен без активных сессий.');
        return;
      }
      await new Promise(r => setTimeout(r, retryWait));
    }
  }

  for (const id of accounts) {
    const sessionDir = path.join(process.cwd(), '.wwebjs_auth', `session-${id}`);
    if (fs.existsSync(sessionDir)) {
      console.log(`[WA] Восстанавливаем сессию ${id}...`);
      try {
        await WhatsAppManager.initSession(String(id));
        // Задержка 3с для снижения нагрузки на CPU (Chromium)
        await new Promise(resolve => setTimeout(resolve, 3000));
      } catch (e) {
        console.error(`[WA] ❌ Ошибка восстановления сессии ${id}: ${e.message}`);
      }
    } else {
      console.log(`[WA] Нет сохранённой сессии для аккаунта ${id}, пропускаем`);
    }
  }
}
