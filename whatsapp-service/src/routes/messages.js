const express = require('express');
const router = express.Router();
const WhatsAppManager = require('../WhatsAppManager');

// POST /sessions/:id/send — отправить сообщение
router.post('/:id/send', async (req, res) => {
  const { id } = req.params;
  const { chatId, message } = req.body;

  if (!chatId || !message) {
    return res.status(400).json({ error: 'chatId and message are required' });
  }

  try {
    const result = await WhatsAppManager.sendMessage(id, chatId, message);
    res.json({
      status: 'sent',
      messageId: result.id._serialized,
    });
  } catch (err) {
    console.error(`[WA:${id}] Send error:`, err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = { messageRouter: router };
