const express = require('express');
const router = express.Router();
const WhatsAppManager = require('../WhatsAppManager');

// POST /sessions/:id/init — инициализировать сессию
router.post('/:id/init', async (req, res) => {
  const { id } = req.params;
  try {
    await WhatsAppManager.initSession(id);
    res.json({ status: 'initializing', account_id: id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /sessions/:id — завершить сессию
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await WhatsAppManager.destroySession(id);
    res.json({ status: 'disconnected' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /sessions/:id/qr — статус (QR берётся из Laravel)
router.get('/:id/status', (req, res) => {
  const { id } = req.params;
  const active = WhatsAppManager.getActiveSessions().includes(id);
  res.json({ account_id: id, active });
});

// POST /sessions/:id/sync — синхронизировать историю
router.post('/:id/sync', async (req, res) => {
  const { id } = req.params;
  const { limit } = req.body;
  try {
    const result = await WhatsAppManager.syncHistory(id, limit || 50);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { sessionRouter: router };
