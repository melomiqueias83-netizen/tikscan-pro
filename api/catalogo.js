const DEFAULT_PACK={comercialUrl:'pack/comercial.mp4',itens:[]};
module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store, max-age=0');
  if(req.method!=='GET')return res.status(405).json({error:'Método não permitido'});
  try{
    const owner=process.env.GH_OWNER||'melomiqueias83-netizen';const repo=process.env.GH_REPO||'tikscan-pro';const branch=process.env.GH_BRANCH||'main';
    const url=`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/pack/catalogo.json?t=${Date.now()}`;
    const r=await fetch(url,{cache:'no-store'});
    if(r.ok){const data=await r.json();if(Array.isArray(data))return res.status(200).json({comercialUrl:'pack/comercial.mp4',itens:data});if(data&&Array.isArray(data.itens))return res.status(200).json({comercialUrl:data.comercialUrl||'pack/comercial.mp4',itens:data.itens});}
  }catch{}
  return res.status(200).json(DEFAULT_PACK);
};
