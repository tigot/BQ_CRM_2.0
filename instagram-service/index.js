require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { IgApiClient, IgCheckpointError } = require('instagram-private-api');
const axios = require('axios');

const fs = require('fs');
const path = require('path');

const app = express();
app.use(express.json());
app.use(cors());

const SESSIONS_DIR = path.join(__dirname, 'sessions_data');
if (!fs.existsSync(SESSIONS_DIR)) {
    fs.mkdirSync(SESSIONS_DIR);
}

// In-memory cache for IG clients
const clients = new Map();

async function saveSession(accountId, ig) {
    const state = await ig.state.serialize();
    delete state.constants; // Avoid large constants in state file
    fs.writeFileSync(path.join(SESSIONS_DIR, `${accountId}.json`), JSON.stringify(state));
}

async function loadSession(accountId, ig) {
    const sessionPath = path.join(SESSIONS_DIR, `${accountId}.json`);
    if (fs.existsSync(sessionPath)) {
        const state = JSON.parse(fs.readFileSync(sessionPath));
        await ig.state.deserialize(state);
        return true;
    }
    return false;
}

// Endpoint to initialize session and connect
app.post('/sessions', async (req, res) => {
    const { accountId, username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
    }

    console.log(`[IG] Queueing connection for ${username}...`);
    // Return immediately to not block Laravel's php artisan serve
    res.json({ success: true, message: 'Connecting... (Background)' });

    // Run connection logic asynchronously
    setTimeout(async () => {
        try {
            console.log(`[IG] Attempting background connection for ${username}...`);
            const ig = new IgApiClient();
            ig.state.generateDevice(username);
            
            await ig.simulate.preLoginFlow();

            // Perform login
            await ig.account.login(username, password);
            
            process.nextTick(async () => {
                try {
                    await ig.simulate.postLoginFlow();
                } catch(e) {
                    console.log(`[IG] postLoginFlow error (ignored): ${e.message}`);
                }
            });
            
            clients.set(String(accountId), ig);
            await saveSession(accountId, ig);
            console.log(`[IG] Successfully connected and saved session for ${username}`);

            startPolling(accountId, ig);

            // Tell Laravel it connected
            try {
                await axios.post(`${process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1'}/instagram/webhook/status`, {
                    account_id: accountId,
                    status: 'connected'
                });
            } catch (e) {
                console.error('[IG] Could not update status in Laravel', e.message);
            }
        } catch (error) {
            console.error(`[IG] Failed to connect ${username}:`, error.message);
            
            try {
                await axios.post(`${process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1'}/instagram/webhook/status`, {
                    account_id: accountId,
                    status: 'error'
                });
            } catch (e) {}
        }
    }, 100); // 100ms delay to ensure response is sent first
});

// Endpoint to send a direct message
app.post('/send-message', async (req, res) => {
    const { accountId, username, content } = req.body;
    
    if (!accountId || !username || !content) {
        return res.status(400).json({ error: 'accountId, username, and content are required' });
    }

    console.log(`[IG] Sending message to ${username} from account ${accountId}...`);
    
    const ig = clients.get(String(accountId));
    if (!ig) {
        console.error(`[IG] FAILED: Account ${accountId} not in clients map. Session lost?`);
        return res.status(404).json({ error: 'Instagram account not connected or session lost' });
    }

    try {
        console.log(`[IG:SEND] Resolving userId for ${username}...`);
        const userId = await ig.user.getIdByUsername(username);
        console.log(`[IG:SEND] Found userId ${userId}. Creating thread...`);
        const thread = ig.entity.directThread([userId.toString()]);
        console.log(`[IG:SEND] Thread created. Broadcasting text...`);
        await thread.broadcastText(content);
        
        console.log(`[IG] Message successfully sent to ${username}`);
        res.json({ success: true });
    } catch (e) {
        console.error(`[IG:SEND] ERROR for ${username}: ${e.message}`);
        if (e instanceof IgCheckpointError) {
            console.error(`[IG:SEND] CHALLENGE DETECTED! URL: ${ig.state.checkpoint.url}`);
        }
        res.status(500).json({ error: e.message, checkpoint_url: ig.state.checkpoint ? ig.state.checkpoint.url : null });
    }
});

// Keep track of processed messages to avoid duplicates
const processedMessages = new Set();

function startPolling(accountId, ig) {
    setInterval(async () => {
        try {
            const inboxFeed = ig.feed.directInbox();
            const threads = await inboxFeed.items();
            
            for (const thread of threads) {
                // Get the latest message
                const lastItem = thread.last_permanent_item;
                if (!lastItem) continue;
                
                // Usually item_id is unique
                if (processedMessages.has(lastItem.item_id)) continue;
                
                // If it's a message from the bot itself, skip or handle as 'from_me'
                if (lastItem.user_id === ig.state.cookieUserId) {
                    processedMessages.add(lastItem.item_id);
                    continue;
                }

                processedMessages.add(lastItem.item_id);

                const text = lastItem.text || (lastItem.link ? lastItem.link.text : 'Медиа сообщение');
                const username = thread.users[0]?.username || 'IG User';
                
                console.log(`[IG] New message from ${username}: ${text}`);

                try {
                    await axios.post(`${process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1'}/instagram/webhook/message`, {
                        instagram_account_id: accountId,
                        client_username: username,
                        client_name: thread.users[0]?.full_name || username,
                        content: text,
                        ig_msg_id: lastItem.item_id,
                        timestamp: Math.floor(lastItem.timestamp / 1000)
                    }, {
                        headers: { 'X-Instagram-Secret': process.env.WHATSAPP_SECRET || 'secret' } // Using same secret logic for MVP
                    });
                } catch (webhookErr) {
                    console.error('[IG] Error sending webhook to Laravel:', webhookErr.message);
                }
            }
        } catch (e) {
            console.error(`[IG] Polling error on account ${accountId}:`, e.message);
        }
    }, 60000); // 60 seconds polling instead of 15s to reduce block risk
}

async function restoreAllSessions() {
    console.log('[IG] Restoring sessions from files...');
    try {
        const response = await axios.get(`${process.env.LARAVEL_API_URL || 'http://localhost:8000/api/v1'}/instagram/internal/accounts`);
        const accounts = response.data;

        for (const acc of accounts) {
            const ig = new IgApiClient();
            ig.state.generateDevice(acc.username);
            
            const restored = await loadSession(acc.id, ig);
            if (restored) {
                console.log(`[IG] Restored session for ${acc.username}`);
                clients.set(String(acc.id), ig);
                startPolling(acc.id, ig);
            }
        }
    } catch (e) {
        console.error('[IG] Failed to restore sessions:', e.message);
    }
}

const PORT = 3002;
app.listen(PORT, async () => {
    console.log(`🚀 Instagram Service (Unofficial API) running on port ${PORT}`);
    await restoreAllSessions();
});
