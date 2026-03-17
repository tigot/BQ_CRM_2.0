require('dotenv').config();

const express = require('express');
const app = express();
const { sessionRouter } = require('./routes/sessions');
const { messageRouter } = require('./routes/messages');
const WhatsAppManager = require('./WhatsAppManager');
const axios = require('axios');

app.use(express.json());

// Middleware: проверка секрета
app.use((req, res, next) => {
  const secret = req.headers['x-secret'];
  if (secret !== process.env.WHATSAPP_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

app.use('/sessions', sessionRouter);
app.use('/sessions', messageRouter);

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    sessions: WhatsAppManager.getActiveSessions(),
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`✅ WhatsApp Service running on port ${PORT}`);

  // Авто-восстановление сессий из Laravel
  await restoreSessions();
});

/**
 * При запуске сервиса — восстановить сессии всех активных аккаунтов
 * (у которых есть сохранённая LocalAuth сессия в .wwebjs_auth/)
 */
async function restoreSessions() {
  const LARAVEL_URL = process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1';
  const WA_SECRET = process.env.WHATSAPP_SECRET || '';

  try {
    console.log('[WA] Восстановление сессий из Laravel...');

    const response = await axios.get(`${LARAVEL_URL}/whatsapp/internal/active-accounts`, {
      headers: { 'X-Secret': WA_SECRET },
      timeout: 5000,
    });

    const accounts = response.data?.accounts ?? [];
    console.log(`[WA] Найдено ${accounts.length} активных аккаунтов`);

    for (const id of accounts) {
      const sessionDir = require('path').join(
        __dirname, '..', '.wwebjs_auth', `session-${id}`
      );
      const fs = require('fs');
      if (fs.existsSync(sessionDir)) {
        console.log(`[WA] Восстанавливаем сессию ${id}...`);
        await WhatsAppManager.initSession(String(id));
      } else {
        console.log(`[WA] Нет сохранённой сессии для аккаунта ${id}, пропускаем`);
      }
    }
  } catch (err) {
    console.warn(`[WA] Не удалось восстановить сессии: ${err.message}`);
    console.warn('[WA] Сервис работает без активных сессий. Подключите аккаунты через CRM.');
  }
}
