const express = require('express');
const router = express.Router();
const WhatsAppManager = require('../WhatsAppManager');

// POST /sessions/:id/send — отправить сообщение
router.post('/:id/send', async (req, res) => {
  const { id } = req.params;
  const { chatId, message, mediaUrl } = req.body;

  if (!chatId || (!message && !mediaUrl)) {
    return res.status(400).json({ error: 'chatId and either message or mediaUrl are required' });
  }

  try {
    const result = await WhatsAppManager.sendMessage(id, chatId, message, mediaUrl);
    res.json({
      status: 'sent',
      messageId: result.id._serialized,
    });
  } catch (err) {
    console.error(`[WA:${id}] Send error:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /sessions/:id/send-image — отправить картинку по URL
router.post('/:id/send-image', async (req, res) => {
  const { id } = req.params;
  const { chatId, imageUrl, caption } = req.body;

  if (!chatId || !imageUrl) {
    return res.status(400).json({ error: 'chatId and imageUrl are required' });
  }

  try {
    const result = await WhatsAppManager.sendMessage(id, chatId, caption || '', imageUrl);
    res.json({
      status: 'sent',
      messageId: result?.id?._serialized || null,
    });
  } catch (err) {
    console.error(`[WA:${id}] Send image error:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = { messageRouter: router };
