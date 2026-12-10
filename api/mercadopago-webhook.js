// Webhook: consulta a API oficial antes de reconhecer o status; a liberação ocorre no retorno autenticado.
module.exports=async(req,res)=>{
  if(req.method!=='POST'&&req.method!=='GET')return res.status(405).end();
  const id=req.query?.['data.id']||req.query?.id||req.body?.data?.id||req.body?.id;
  if(!id)return res.status(200).json({received:true});
  const token=process.env.MP_ACCESS_TOKEN;if(!token)return res.status(503).json({error:'MP_ACCESS_TOKEN ausente'});
  try{const r=await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(id)}`,{headers:{Authorization:`Bearer ${token}`}});if(!r.ok)return res.status(502).json({received:false});const payment=await r.json();return res.status(200).json({received:true,status:payment.status});}
  catch{return res.status(500).json({received:false});}
};
