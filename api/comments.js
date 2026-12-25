module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  const apiKey = process.env.JSONBIN_API_KEY || process.env.JSONBIN_KEY;
  const binId = process.env.JSONBIN_BIN_ID || process.env.JSONBIN_ID;
  if (!apiKey || !binId) return res.status(500).json({ error: 'Config missing' });

  const baseUrl = `https://api.jsonbin.io/v3/b/${binId}`;
  const headers = { 'X-Master-Key': apiKey, 'Content-Type': 'application/json' };

  // GET — visible comments
  if (req.method === 'GET') {
    try {
      const r = await fetch(`${baseUrl}/latest`, { headers });
      const d = await r.json();
      let comments = [];
      if (d.record && Array.isArray(d.record)) comments = d.record;
      else if (d.record && d.record.comments) comments = d.record.comments;

      const visible = comments.filter(c => !c.hidden);
      return res.status(200).json({ success: true, comments: visible.slice(-50) });
    } catch (e) {
      return res.status(500).json({ error: 'Server error', details: e.message });
    }
  }

  // POST — add comment + Telegram alert
  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch (e) { body = {}; }
    }

    const name = (body.name || '').toString().trim().substring(0, 30) || 'Anonymous';
    const message = (body.message || '').toString().trim().substring(0, 300);
    if (!message) return res.status(400).json({ error: 'Message required' });

    try {
      const r = await fetch(`${baseUrl}/latest`, { headers });
      const d = await r.json();
      let comments = [];
      if (d.record && Array.isArray(d.record)) comments = d.record;
      else if (d.record && d.record.comments) comments = d.record.comments;

      const newComment = {
        id: 'c_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8),
        name: name,
        message: message,
        timestamp: Date.now()
      };
      comments.push(newComment);
      if (comments.length > 100) comments = comments.slice(-100);

      const saveRes = await fetch(baseUrl, {
        method: 'PUT', headers, body: JSON.stringify(comments)
      });
      if (!saveRes.ok) return res.status(500).json({ error: 'Save failed' });

      // ✅ Telegram notification
      const botToken = process.env.TELEGRAM_BOT_TOKEN;
      const chatId = process.env.TELEGRAM_CHAT_ID;
      if (botToken && chatId) {
        try {
          const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'Unknown';
          const ua = req.headers['user-agent'] || '';
          const referrer = req.headers['referer'] || body.page || 'Direct';

          let device = 'Desktop';
          if (/Mobi|Android|iPhone|iPod/i.test(ua)) device = 'Mobile';
          else if (/Tablet|iPad/i.test(ua)) device = 'Tablet';

          let browser = 'Other';
          if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome';
          else if (ua.includes('Firefox')) browser = 'Firefox';
          else if (ua.includes('Safari')) browser = 'Safari';
          else if (ua.includes('Edg')) browser = 'Edge';

          let page = 'Direct';
          if (referrer !== 'Direct') {
            const parts = referrer.split('/');
            page = parts[parts.length - 1] || 'index.html';
          }

          const safeName = name.replace(/[*_`\[\]]/g, '');
          const safeMsg = message.replace(/[*_`\[\]]/g, '');
          const time = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

          const text = `💬 *New Comment on Nexus*\n\n👤 *Name:* ${safeName}\n📄 *Page:* ${page}\n💻 *Device:* ${device} (${browser})\n🌐 *IP:* \`${ip}\`\n🕐 *Time:* ${time}\n\n📝 *Comment:*\n${safeMsg}`;

          const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'Markdown' })
          });

          // Fallback plain text agar Markdown fail ho
          if (!tgRes.ok) {
            await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ chat_id: chatId, text: text.replace(/[*_`]/g, '') })
            }).catch(() => {});
          }
        } catch (e) {
          // Telegram fail ho jaye to bhi comment save rahe
        }
      }

      return res.status(200).json({ success: true, comment: newComment });
    } catch (e) {
      return res.status(500).json({ error: 'Server error', details: e.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
};