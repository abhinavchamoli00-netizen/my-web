module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }

  const password = body.password || '';
  const SECRET_CODE = process.env.UNLOCK_CODE || '07280';
  const isSuccess = password === SECRET_CODE;

  // 🔔 Telegram Alert System
  try {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    
    if (botToken && chatId) {
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'Unknown';
      const ua = req.headers['user-agent'] || '';
      
      // Device Detect
      let device = 'Desktop';
      if (/Mobi|Android|iPhone|iPod/i.test(ua)) device = 'Mobile';
      else if (/Tablet|iPad/i.test(ua)) device = 'Tablet';
      
      // Browser Detect
      let browser = 'Other';
      if (ua.includes('Chrome')) browser = 'Chrome';
      else if (ua.includes('Firefox')) browser = 'Firefox';
      else if (ua.includes('Safari')) browser = 'Safari';

      // Location Lookup
      let location = 'Unknown';
      try {
        if (ip !== 'Unknown') {
          const geoRes = await fetch(`http://ip-api.com/json/${ip}?fields=status,city,regionName,countryCode`);
          const geoData = await geoRes.json();
          if (geoData.status === 'success') {
            location = `${geoData.city}, ${geoData.regionName}, ${geoData.countryCode}`;
          }
        }
      } catch (e) {}

      const time = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      const icon = isSuccess ? '✅' : '❌';
      const statusText = isSuccess ? 'WEBSITE UNLOCKED SUCCESSFULLY' : 'WRONG UNLOCK CODE ATTEMPT';
      
      const text = `${icon} *${statusText}*\n\n🌍 Location: ${location}\n💻 Device: ${device} • ${browser}\n🌐 IP: \`${ip}\`\n🔑 Code Tried: \`${password}\`\n🕐 Time: ${time}`;

      // Send to Telegram
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'Markdown' })
      }).catch(() => {});
    }
  } catch (e) {}

  // Main Verification
  if (isSuccess) {
    return res.status(200).json({ success: true });
  } else {
    return res.status(401).json({ success: false, error: 'Invalid code' });
  }
};