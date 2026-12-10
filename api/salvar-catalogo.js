module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'Método não permitido'});
  const adminPass=process.env.ADMIN_PASS;const ghToken=process.env.GH_TOKEN;const {password,catalog}=req.body||{};
  if(!adminPass)return res.status(503).json({error:'Configure ADMIN_PASS nas variáveis da Vercel.'});
  if(!password||password!==adminPass)return res.status(401).json({error:'Senha de administrador inválida.'});
  if(!ghToken)return res.status(503).json({error:'GH_TOKEN não configurado na Vercel.'});
  if(!catalog||typeof catalog!=='object'||!Array.isArray(catalog.itens)||catalog.itens.length>500)return res.status(400).json({error:'Catálogo inválido.'});
  const body=JSON.stringify(catalog,null,2);if(Buffer.byteLength(body,'utf8')>900000)return res.status(413).json({error:'Catálogo excede o limite de tamanho.'});
  const owner=process.env.GH_OWNER||'melomiqueias83-netizen';const repo=process.env.GH_REPO||'tikscan-pro';const branch=process.env.GH_BRANCH||'main';
  const repoPath=`https://api.github.com/repos/${owner}/${repo}/contents/pack/catalogo.json`;
  const headers={Authorization:`Bearer ${ghToken}`,Accept:'application/vnd.github+json','User-Agent':'TikScan-Pro-Admin','Content-Type':'application/json'};
  try{
    const getRes=await fetch(`${repoPath}?ref=${encodeURIComponent(branch)}`,{headers});let sha;
    if(getRes.ok){const existing=await getRes.json();sha=existing.sha;}else if(getRes.status!==404){const e=await getRes.json().catch(()=>({}));return res.status(502).json({error:e.message||'Não foi possível consultar o catálogo no GitHub.'});}
    const content=Buffer.from(body,'utf8').toString('base64');
    const putRes=await fetch(repoPath,{method:'PUT',headers,body:JSON.stringify({message:'Atualiza catálogo do Pack via painel TIK SCAN PRO',content,branch,...(sha?{sha}:{})})});
    const putData=await putRes.json().catch(()=>({}));if(!putRes.ok)return res.status(502).json({error:putData.message||'GitHub recusou a atualização do catálogo.'});
    return res.status(200).json({ok:true,commit:putData.commit?.sha||null});
  }catch(err){return res.status(502).json({error:err.message||'Falha ao salvar catálogo.'});}
};
