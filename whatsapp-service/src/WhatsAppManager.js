const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const axios = require('axios');
const QRCode = require('qrcode');

const LARAVEL_URL = process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1';
const WA_SECRET = process.env.WHATSAPP_SECRET || '';

/**
 * Менеджер WhatsApp сессий (multi-instance)
 */
class WhatsAppManager {
  constructor() {
    /** @type {Map<string, Client>} */
    this.clients = new Map();
  }

  /**
   * Инициализировать новую сессию
   * @param {string} accountId
   */
  async initSession(accountId) {
    if (this.clients.has(accountId)) {
      console.log(`[WA] Session ${accountId} already exists`);
      return;
    }

    console.log(`[WA] Initializing session ${accountId}`);

    let executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
    if (!executablePath) {
      try {
        // eslint-disable-next-line global-require
        executablePath = require('puppeteer').executablePath();
      } catch {
        executablePath = undefined;
      }
    }

    // Очистка lock-файлов перед запуском (фикс для Docker/Puppeteer)
    const fs = require('fs');
    const path = require('path');
    const sessionDir = path.join(process.cwd(), '.wwebjs_auth', `session-${accountId}`);
    
    // Агрессивно чистим все файлы блокировки Chromium (Singleton*)
    if (fs.existsSync(sessionDir)) {
      try {
        const findAndRemoveLocks = (dir) => {
          const files = fs.readdirSync(dir);
          files.forEach(file => {
            const fullPath = path.join(dir, file);
            if (fs.lstatSync(fullPath).isDirectory()) {
              findAndRemoveLocks(fullPath);
            } else if (file.startsWith('Singleton')) {
              fs.unlinkSync(fullPath);
              console.log(`[WA:${accountId}] REMOVED STALE LOCK: ${file}`);
            }
          });
        };
        findAndRemoveLocks(sessionDir);
      } catch (e) {
        console.warn(`[WA:${accountId}] Could not thoroughly clean locks: ${e.message}`);
      }
    }

    const client = new Client({
      authStrategy: new LocalAuth({ clientId: String(accountId) }),
      puppeteer: {
        headless: true,
        executablePath,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
          '--no-first-run',
          '--no-zygote',
          '--single-process', // Снижает потребление RAM в контейнере
          '--disable-extensions',
          '--disable-software-rasterizer',
        ],
      },
    });

    // QR Code — передать в Laravel
    client.on('qr', async (qr) => {
      console.log(`[WA:${accountId}] QR generated`);
      try {
        const qrDataUrl = await QRCode.toDataURL(qr);
        await this.notifyLaravel('status', {
          account_id: accountId,
          status: 'qr_required',
          qr_code: qrDataUrl,
        });
      } catch (err) {
        console.error(`[WA:${accountId}] QR error:`, err.message);
      }
    });

    // Успешно подключено
    client.on('ready', async () => {
      console.log(`[WA:${accountId}] Ready!`);
      await this.notifyLaravel('status', {
        account_id: accountId,
        status: 'connected',
        qr_code: null,
      });
    });

    // Входящее сообщение
    client.on('message', async (msg) => {
      // Пропустить системные сообщения
      if (msg.isStatus || msg.type === 'e2e_notification') return;

      console.log(`[WA:${accountId}] Message from ${msg.from}: ${msg.body.substring(0, 50)}`);

      try {
        const contact = await msg.getContact();
        
        // Определяем реального отправителя (автор сообщения)
        const senderId = msg.author || msg.from; // msg.author есть только в группах
        
        let rawNumber = contact.number || senderId.split('@')[0];

        // 🟢 СПЕЦИАЛЬНАЯ ЛОГИКА ДЛЯ LID
        if (senderId.endsWith('@lid')) {
            console.log(`[WA:${accountId}] Detected LID sender. Attempting to find MSISDN...`);
            
            // Если это группа, попробуем найти в участниках
            if (msg.from.endsWith('@g.us')) {
                try {
                    const chat = await msg.getChat();
                    if (chat.isGroup) {
                        const participant = chat.participants.find(p => p.id._serialized === senderId);
                        // В некоторых версиях у участника может быть телефон или мы можем попробовать getContact для них
                        console.log(`[WA:${accountId}] LID in group found? ${!!participant}`);
                    }
                } catch (e) {
                    console.log(`[WA:${accountId}] Group participants error: ${e.message}`);
                }
            }
        }

        // Логирование для отладки — ПОЛНЫЙ ОБЪЕКТ ТЕПЕРЬ
        console.log(`[WA:${accountId}] Debug: senderId=${senderId}, from=${msg.from}, number=${contact.number}`);
        // console.log(`[WA:${accountId}] Contact full detail:`, JSON.stringify(contact, null, 2));

        const chat = await msg.getChat();
        let clientPhone;
        let clientName;

        if (chat.isGroup) {
            clientPhone = msg.from; // group id e.g. "120363123456@g.us"
            clientName = chat.name + " (" + (contact.pushname || contact.name || rawNumber) + ")";
        } else {
            clientPhone = rawNumber.startsWith('+') ? rawNumber : '+' + rawNumber;
            clientName = contact.pushname || contact.name || null;
        }

        await this.notifyLaravel('message', {
          whatsapp_account_id: accountId,
          client_phone: clientPhone,
          client_name: clientName,
          content: msg.body,
          whatsapp_msg_id: msg.id._serialized,
          timestamp: msg.timestamp,
        });
      } catch (err) {
        console.error(`[WA:${accountId}] Message handling error:`, err.message);
      }
    });

    // Статус доставки сообщения
    client.on('message_ack', async (msg, ack) => {
      // ack: 0=pending, 1=sent, 2=delivered, 3=read
      const statusMap = { 1: 'sent', 2: 'delivered', 3: 'read' };
      // TODO: обновить статус в Laravel по whatsapp_msg_id
    });

    // Отключение
    client.on('disconnected', async (reason) => {
      console.log(`[WA:${accountId}] Disconnected: ${reason}`);
      this.clients.delete(accountId);
      await this.notifyLaravel('status', {
        account_id: accountId,
        status: 'disconnected',
        qr_code: null,
      });
    });

    this.clients.set(accountId, client);
    await client.initialize();
  }

  /**
   * Синхронизация истории сообщений (чаты и их содержимое)
   * @param {string} accountId
   * @param {number} [limit=50] Лимит сообщений на каждый чат
   */
  async syncHistory(accountId, limit = 50) {
    const client = this.clients.get(accountId);
    if (!client) {
      throw new Error(`Session ${accountId} not found or not ready`);
    }

    console.log(`[WA:${accountId}] Starting full history sync...`);

    const chats = await client.getChats();
    console.log(`[WA:${accountId}] Found ${chats.length} chats`);

    for (const chat of chats) {
      // Игнорируем группы, если нужно (пока оставим только личные сообщения для простоты и точности)
      if (chat.isGroup) continue;

      try {
        const messages = await chat.fetchMessages({ limit });
        const contact = await chat.getContact();
        
        const syncData = {
          whatsapp_account_id: accountId,
          client_phone: contact.number.startsWith('+') ? contact.number : '+' + contact.number,
          client_name: contact.pushname || contact.name || null,
          messages: messages.map(msg => ({
            content: msg.body,
            whatsapp_msg_id: msg.id._serialized,
            from_me: msg.fromMe,
            timestamp: msg.timestamp,
            type: msg.type
          }))
        };

        if (syncData.messages.length > 0) {
          console.log(`[WA:${accountId}] Syncing ${syncData.messages.length} messages for ${syncData.client_phone}`);
          await this.notifyLaravel('bulk-sync', syncData);
        }

        // Небольшая пауза, чтобы не нагружать API и сеть
        await new Promise(r => setTimeout(r, 500));
      } catch (err) {
        console.error(`[WA:${accountId}] Failed to sync chat ${chat.id._serialized}:`, err.message);
      }
    }

    console.log(`[WA:${accountId}] History sync finished`);
    return { status: 'completed', chats_count: chats.length };
  }

  /**
   * Отправить сообщение
   * @param {string} accountId
   * @param {string} chatId  формат: 77001234567@c.us
   * @param {string} message
   * @param {string} [mediaUrl] Опциональный URL медиа (картинки, документа)
   */
  async sendMessage(accountId, chatId, message, mediaUrl = null) {
    const client = this.clients.get(accountId);
    if (!client) {
      throw new Error(`Session ${accountId} not found`);
    }

    if (mediaUrl) {
      try {
        console.log(`[WA:${accountId}] Downloading media from ${mediaUrl}...`);
        const media = await MessageMedia.fromUrl(mediaUrl, { unsafeMime: true });
        console.log(`[WA:${accountId}] Sending media message to ${chatId}...`);
        return await client.sendMessage(chatId, media, { caption: message || '' });
      } catch (err) {
        console.error(`[WA:${accountId}] Failed to download or send media:`, err.message);
        // Fallback to strict text message if media parsing failed
        return await client.sendMessage(chatId, message || mediaUrl);
      }
    }

    return await client.sendMessage(chatId, message);
  }

  /**
   * Завершить сессию
   * @param {string} accountId
   */
  async destroySession(accountId) {
    const client = this.clients.get(accountId);
    if (client) {
      await client.destroy();
      this.clients.delete(accountId);
    }
  }

  getActiveSessions() {
    return Array.from(this.clients.keys());
  }

  /**
   * Отправить событие в Laravel
   * @param {'status'|'message'} type
   * @param {object} data
   */
  async notifyLaravel(type, data) {
    const endpoints = {
      status: `${LARAVEL_URL}/whatsapp/webhook/status`,
      message: `${LARAVEL_URL}/whatsapp/webhook/message`,
      'bulk-sync': `${LARAVEL_URL}/whatsapp/webhook/sync`,
    };

    try {
      await axios.post(endpoints[type], data, {
        headers: { 'X-WhatsApp-Secret': process.env.WHATSAPP_SECRET },
        timeout: 10000,
      });
    } catch (err) {
      console.error(`[WA] Laravel notification failed (${type}):`, err.message);
    }
  }
}

module.exports = new WhatsAppManager();
