const crypto = require('crypto');

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });

  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return res.status(500).json({ error: 'MP_ACCESS_TOKEN não configurado na Vercel' });

  try {
    const { tiktokUser, email } = req.body || {};
    let user = String(tiktokUser || '').trim();
    if (!user) return res.status(400).json({ error: 'Informe seu @ do TikTok' });
    if (!user.startsWith('@')) user = '@' + user;

    const cleanEmail = String(email || '').trim();
    const payerEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
      ? cleanEmail
      : 'cliente@tikscanpro.com';

    const idemKey = crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Idempotency-Key': idemKey
      },
      body: JSON.stringify({
        transaction_amount: 29.99,
        description: `TIK SCAN PRO (Lançamento) - ${user}`,
        payment_method_id: 'pix',
        external_reference: JSON.stringify({ user, plan: 'PRO Lançamento', days: 30 }),
        payer: { email: payerEmail }
      })
    });

    const data = await mpRes.json();
    const td = data?.point_of_interaction?.transaction_data;
    if (!mpRes.ok || !td?.qr_code) {
      return res.status(mpRes.status || 500).json({
        error: data?.message || data?.cause?.[0]?.description || 'Erro ao gerar Pix no Mercado Pago.'
      });
    }

    return res.status(200).json({
      payment_id: data.id,
      qr_code: td.qr_code,
      qr_code_base64: td.qr_code_base64
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};
