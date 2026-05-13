/**
 * SMS Gateway Backend v3 — Node.js/Express
 * ==========================================
 * Compatible avec "Simple SMS Gateway" (Pabrik Aplikasi)
 * API de l'app : POST /send-sms { phone, message }
 * Pas de login, pas de token — juste l'IP du téléphone.
 *
 * Installation : npm init -y && npm install express cors uuid && node server.js
 */

const express = require('express');
const cors    = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(cors());
app.use(express.static('.'));

// ─── Configuration ─────────────────────────────────────────────────────────────
let ANDROID_URL = process.env.ANDROID_URL || 'http://192.168.1.60:8080';
const PORT      = process.env.PORT || 3000;

// ─── Stockage mémoire ──────────────────────────────────────────────────────────
const campaigns = [];
const messages  = [];

// ══════════════════════════════════════════════════════════════════════════════
// CONFIG
// ══════════════════════════════════════════════════════════════════════════════

app.get('/api/config', (req, res) => {
  res.json({ url: ANDROID_URL });
});

app.post('/api/config', (req, res) => {
  if (req.body.url) ANDROID_URL = req.body.url.trim();
  console.log(`[CONFIG] App Android : ${ANDROID_URL}`);
  res.json({ success: true, url: ANDROID_URL });
});

// ══════════════════════════════════════════════════════════════════════════════
// ENVOI CAMPAGNE
// ══════════════════════════════════════════════════════════════════════════════

app.post('/api/send', async (req, res) => {
  const { numbers, message, campaignName } = req.body;

  if (!numbers || !Array.isArray(numbers) || numbers.length === 0)
    return res.status(400).json({ error: 'numbers doit être un tableau non vide' });
  if (!message || !message.trim())
    return res.status(400).json({ error: 'message est requis' });

  const phones = numbers.map(normalizePhone).filter(Boolean);
  if (phones.length === 0)
    return res.status(400).json({ error: 'Aucun numéro valide détecté' });

  const campaign = {
    id:        uuidv4(),
    name:      campaignName || `Campagne ${new Date().toLocaleString('fr-FR')}`,
    message:   message.trim(),
    total:     phones.length,
    sent:      0,
    failed:    0,
    createdAt: new Date().toISOString(),
  };
  campaigns.unshift(campaign);

  res.json({ success: true, campaignId: campaign.id, total: phones.length });
  sendCampaign(campaign, phones, message.trim());
});

// ══════════════════════════════════════════════════════════════════════════════
// STATS & CAMPAGNES
// ══════════════════════════════════════════════════════════════════════════════

app.get('/api/stats', (req, res) => {
  res.json({
    total:   messages.length,
    sent:    messages.filter(m => m.status === 'sent').length,
    failed:  messages.filter(m => m.status === 'failed').length,
    pending: messages.filter(m => m.status === 'pending').length,
  });
});

app.get('/api/campaigns', (req, res) => {
  res.json(campaigns);
});

app.get('/api/campaigns/:id/details', (req, res) => {
  res.json(messages.filter(m => m.campaignId === req.params.id));
});

// ══════════════════════════════════════════════════════════════════════════════
// LOGIQUE D'ENVOI
// ══════════════════════════════════════════════════════════════════════════════

async function sendCampaign(campaign, phones, message) {
  for (const phone of phones) {
    const entry = {
      id:         uuidv4(),
      campaignId: campaign.id,
      phone,
      message,
      status:     'pending',
      createdAt:  new Date().toISOString(),
      sentAt:     null,
      error:      null,
    };
    messages.push(entry);

    try {
      await sendSms(phone, message);
      entry.status = 'sent';
      entry.sentAt = new Date().toISOString();
      campaign.sent++;
      console.log(`✓ ${phone}`);
    } catch (err) {
      entry.status = 'failed';
      entry.error  = err.message;
      campaign.failed++;
      console.log(`✗ ${phone} : ${err.message}`);
    }

    await sleep(3000);
  }
  console.log(`[FIN] "${campaign.name}" : ${campaign.sent}✓ ${campaign.failed}✗`);
}

async function sendSms(phone, message) {
  const res = await fetch(`${ANDROID_URL}/send-sms`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ phone, message }),
  });

  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}${txt ? ' : ' + txt : ''}`);
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// UTILITAIRES
// ══════════════════════════════════════════════════════════════════════════════

function normalizePhone(raw) {
  if (!raw) return null;
  let n = String(raw).replace(/[\s\-\.]/g, '');
  if (n.startsWith('06') || n.startsWith('07')) n = '+33' + n.slice(1);
  return /^\+?[1-9]\d{7,14}$/.test(n) ? n : null;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n🚀 SMS Gateway v3 sur http://localhost:${PORT}`);
  console.log(`📱 App Android : ${ANDROID_URL}\n`);
});
