// Endpoint público: somente URL raiz e chave pública (anon/publishable). Nunca expor service role.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Método não permitido' });
  const rawUrl = process.env.SUPABASE_URL || process.env.SUPABASE_API_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!rawUrl || !key) return res.status(503).json({ error: 'Configure SUPABASE_URL e SUPABASE_ANON_KEY (ou SUPABASE_PUBLISHABLE_KEY) na Vercel.' });
  let projectUrl;
  try {
    const parsed = new URL(String(rawUrl).trim());
    if (parsed.protocol !== 'https:') throw new Error('HTTPS obrigatório');
    projectUrl = parsed.origin;
    if (!/^[a-z0-9-]+\.supabase\.co$/i.test(new URL(projectUrl).hostname)) throw new Error('Host Supabase inválido');
  } catch {
    return res.status(500).json({ error: 'SUPABASE_URL inválida. Informe a URL HTTPS raiz do projeto Supabase.' });
  }
  return res.status(200).json({ url: projectUrl, key: String(key).trim() });
};
