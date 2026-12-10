const { getAuthenticatedUser } = require('../lib/supabase');
function signClientToken(user,exp,plan){const payload=`${String(user).toLowerCase().trim()}|${exp}|${plan}|TIKSCAN_PRO_BR_2026`;let h1=0x811c9dc5,h2=0x9e3779b9;for(let i=0;i<payload.length;i++){const c=payload.charCodeAt(i);h1^=c;h1=Math.imul(h1,0x01000193);h2^=c+i;h2=Math.imul(h2,0x85ebca6b);}return((h1>>>0).toString(36)+(h2>>>0).toString(36)).slice(0,10);}
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='GET')return res.status(405).json({error:'Método não permitido'});
  const token=process.env.MP_ACCESS_TOKEN;const paymentId=req.query.payment_id||req.query.collection_id;
  if(!token)return res.status(503).json({error:'MP_ACCESS_TOKEN ausente na Vercel.'});
  if(!paymentId)return res.status(400).json({error:'Identificador do pagamento ausente.'});
  try{
    const user=await getAuthenticatedUser(req);
    const mpRes=await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(paymentId)}`,{headers:{Authorization:`Bearer ${token}`}});
    const pay=await mpRes.json();
    if(!mpRes.ok)return res.status(502).json({approved:false,error:'Não foi possível consultar o pagamento no Mercado Pago.'});
    if(pay.status!=='approved')return res.status(200).json({approved:false,status:pay.status});
    const meta=pay.metadata||{};const amount=Number(pay.transaction_amount);
    if(Math.abs(amount-99.90)>0.009||meta.supabase_user_id!==user.id||meta.plan!=='TIK SCAN PRO')return res.status(403).json({approved:false,error:'O pagamento não corresponde a esta conta ou ao valor do plano.'});
    const tiktokUser=String(meta.tiktok_user||'').trim();if(!/^@[\w.]{2,24}$/.test(tiktokUser))return res.status(422).json({approved:false,error:'O @ do TikTok não foi localizado corretamente no pagamento. Fale com o suporte.'});
    const expDate=new Date();expDate.setDate(expDate.getDate()+30);const exp=expDate.toISOString().slice(0,10);const plan='TIK SCAN PRO';
    return res.status(200).json({approved:true,user:tiktokUser,exp,plan,k:signClientToken(tiktokUser,exp,plan)});
  }catch(err){return res.status(401).json({approved:false,error:err.message||'Falha ao confirmar pagamento.'});}
};
