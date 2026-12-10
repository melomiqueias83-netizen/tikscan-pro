const crypto = require('crypto');
const PRICE = 00.09;

async function getAuthenticatedUser(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) throw new Error('Faça login na sua conta antes de pagar.');
  const supabaseUrl = process.env.SUPABASE_URL || process.env.SUPABASE_API_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !anonKey) throw new Error('Configuração do Supabase ausente no servidor.');
  const r = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
    headers: { apikey: anonKey, Authorization: auth }
  });
  if (!r.ok) throw new Error('Sessão inválida ou expirada. Entre novamente.');
  return r.json();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  const mpToken = process.env.MP_ACCESS_TOKEN;
  if (!mpToken) return res.status(503).json({ error: 'MP_ACCESS_TOKEN não configurado nas variáveis da Vercel.' });
  try {
    const user = await getAuthenticatedUser(req);
    const body = req.body || {};
    const metadataHandle = user.user_metadata?.tiktok_handle || user.user_metadata?.tiktok || '';
    let handle = String(body.tiktokUser || metadataHandle).trim();
    if (!handle) return res.status(400).json({ error: 'Informe seu @ do TikTok no cadastro.' });
    if (!handle.startsWith('@')) handle = `@${handle}`;
    if (!/^@[\w.]{2,24}$/.test(handle)) return res.status(400).json({ error: 'O @ do TikTok informado não é válido.' });

    const origin = (process.env.APP_URL || 'https://tikscan-pro.vercel.app').replace(/\/$/, '');
    const reference = `tsp_${crypto.randomUUID()}`;
    const metadata = { supabase_user_id: user.id, tiktok_user: handle, plan: 'TIK SCAN PRO', days: 30, amount: PRICE };
    const preference = {
      items: [{ id: 'tikscan-pro-30d', title: 'Acesso TIK SCAN PRO — 30 dias', description: 'Acesso à plataforma TIK SCAN PRO por 30 dias', quantity: 1, currency_id: 'BRL', unit_price: PRICE }],
      payer: { email: user.email },
      external_reference: reference,
      metadata,
      payment_methods: { excluded_payment_types: [], installments: 10 },
      back_urls: {
        success: `${origin}/?mp_return=success`,
        pending: `${origin}/?mp_return=pending`,
        failure: `${origin}/?mp_return=failure`
      },
      auto_return: 'approved',
      notification_url: `${origin}/api/mercadopago-webhook`,
      statement_descriptor: 'TIK SCAN PRO'
    };
    const mpRes = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${mpToken}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': reference },
      body: JSON.stringify(preference)
    });
    const data = await mpRes.json();
    if (!mpRes.ok || !data.init_point) {
      return res.status(502).json({ error: data.message || data.cause?.[0]?.description || 'Mercado Pago não conseguiu criar o checkout.' });
    }
    return res.status(200).json({ checkout_url: data.init_point, preference_id: data.id, amount: PRICE, currency: 'BRL' });
  } catch (err) {
    return res.status(401).json({ error: err.message || 'Não foi possível iniciar o checkout.' });
  }
};
