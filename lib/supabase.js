function getSupabaseConfig() {
  const raw = process.env.SUPABASE_URL || process.env.SUPABASE_API_URL;
  const key = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!raw || !key) throw new Error('Configuração do Supabase ausente na Vercel.');
  const u = new URL(String(raw).trim());
  if (u.protocol !== 'https:' || !/^[a-z0-9-]+\.supabase\.co$/i.test(u.hostname)) throw new Error('SUPABASE_URL inválida.');
  return { url: u.origin, key: String(key).trim() };
}
async function getAuthenticatedUser(req) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) throw new Error('Faça login na sua conta antes de continuar.');
  const {url,key}=getSupabaseConfig();
  const r=await fetch(`${url}/auth/v1/user`,{headers:{apikey:key,Authorization:auth}});
  if(!r.ok) throw new Error('Sessão inválida ou expirada. Entre novamente.');
  return r.json();
}
module.exports={getSupabaseConfig,getAuthenticatedUser};
