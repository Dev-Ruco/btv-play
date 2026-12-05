// BTV Video API v3: server-only credentials.
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
Deno.serve(async req=>{
 const origin=req.headers.get("Origin");
 const allowed=["https://bawitotv.co.mz","https://www.bawitotv.co.mz"];
 const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"GET, POST, OPTIONS"};
 if(origin&&allowed.includes(origin))headers["Access-Control-Allow-Origin"]=origin;
 const out=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(origin&&!allowed.includes(origin))return out({error:"Origem nao autorizada"},403);
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method==="GET")return out({service:"BTV Play Video API",status:"online",version:"3.0.0"});
 if(req.method!=="POST")return out({error:"Metodo nao permitido"},405);
 try{
 const auth=req.headers.get("Authorization");
 if(!auth||!/^Bearer\s+\S+$/i.test(auth))return out({error:"Autenticacao obrigatoria"},401);
 const url=Deno.env.get("SUPABASE_URL"),anon=Deno.env.get("SUPABASE_ANON_KEY"),lib=Deno.env.get("BUNNY_LIBRARY_ID"),key=Deno.env.get("BUNNY_API_KEY"),cdn=Deno.env.get("BUNNY_CDN_HOSTNAME");
 if(!url||!anon||!lib||!key||!cdn)return out({error:"Configuracao incompleta"},503);
 const sh={Authorization:auth,apikey:anon,"Content-Type":"application/json"};
 const u=await fetch(url+"/auth/v1/user",{headers:sh});
 if(!u.ok||!(await u.json()).id)return out({error:"Sessao invalida"},401);
 const adm=await fetch(url+"/rest/v1/rpc/btv_is_admin",{method:"POST",headers:sh,body:"{}"});
 if(!adm.ok||await adm.json()!==true)return out({error:"Acesso negado"},403);
 let body;try{body=await req.json()}catch{return out({error:"Pedido invalido"},400)}
 if(!body||typeof body!=="object")return out({error:"Pedido invalido"},400);
 const base="https://video.bunnycdn.com/library/"+lib;
 const bunny=(path,opts={})=>fetch(base+path,{...opts,headers:{AccessKey:key,"Content-Type":"application/json"},signal:AbortSignal.timeout(20000)});
 const media=v=>({videoId:v.guid,title:v.title,status:v.status,ready:v.status===4||v.status===8,encodeProgress:v.encodeProgress,duration:v.length,storageSize:v.storageSize,views:v.views,resolutions:v.availableResolutions,embedUrl:"https://iframe.mediadelivery.net/embed/"+lib+"/"+v.guid,thumbnailUrl:"https://"+cdn+"/"+v.guid+"/thumbnail.jpg"});
 if(body.action==="create"){
  const title=typeof body.title==="string"?body.title.trim():"";
  if(!title||title.length>250)return out({error:"Titulo invalido"},400);
  const r=await bunny("/videos",{method:"POST",body:JSON.stringify({title})});
  if(!r.ok)return out({error:"Erro ao criar video"},502);
  const v=await r.json(),id=v.guid;if(!uuid.test(id))return out({error:"Identificador em falta"},502);
  const expirationTime=Math.floor(Date.now()/1000)+86400;
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(lib+key+expirationTime+id));
  const signature=Array.from(new Uint8Array(digest)).map(b=>b.toString(16).padStart(2,"0")).join("");
  return out({...media(v),libraryId:lib,expirationTime,signature,uploadEndpoint:"https://video.bunnycdn.com/tusupload"});
 }
 if(body.action==="list"){
  const page=Math.max(1,Math.min(100000,Math.floor(Number(body.page)||1)));
  const q=new URLSearchParams({page:String(page),itemsPerPage:"25",orderBy:"date",search:String(body.search||"").slice(0,200)});
  const r=await bunny("/videos?"+q);if(!r.ok)return out({error:"Biblioteca Bunny indisponivel"},502);
  const d=await r.json();if(!Array.isArray(d.items))return out({error:"Resposta invalida"},502);
  return out({items:d.items.filter(v=>uuid.test(v.guid)).map(media),totalItems:d.totalItems,page,itemsPerPage:25});
 }
 if(body.action==="statistics"){
  const r=await bunny("/statistics");if(!r.ok)return out({error:"Estatisticas indisponiveis"},502);
  const d=await r.json();return out({viewsChart:d.viewsChart,watchTimeChart:d.watchTimeChart,countryViewCounts:d.countryViewCounts});
 }
 const id=typeof body.videoId==="string"?body.videoId:"";
 if(!uuid.test(id))return out({error:"Video ID invalido"},400);
 if(body.action==="status"){
  const r=await bunny("/videos/"+id);
  if(r.status===404)return out({videoId:id,missing:true,ready:false,status:-1});
  if(!r.ok)return out({error:"Consulta Bunny indisponivel"},502);
  return out(media(await r.json()));
 }
 if(body.action==="delete_orphan"){
  if(body.confirm!==id)return out({error:"Confirmacao obrigatoria"},400);
  const query=new URLSearchParams({select:"id",or:"(video_url.ilike.*"+id+"*,thumbnail_url.ilike.*"+id+"*)",limit:"1"});
  const r=await fetch(url+"/rest/v1/btv_contents?"+query,{headers:sh});
  if(!r.ok)return out({error:"Nao foi possivel verificar as associacoes"},503);
  const refs=await r.json();if(!Array.isArray(refs))return out({error:"Verificacao invalida"},503);
  if(refs.length)return out({error:"Video associado a um conteudo. Remova a associacao primeiro."},409);
  const check=await bunny("/videos/"+id);
  if(check.status===404)return out({deleted:true,missing:true});
  if(!check.ok)return out({error:"Nao foi possivel verificar o video"},502);
  if(![4,5,6,8].includes((await check.json()).status))return out({error:"Video em processamento. Nao pode ser eliminado."},409);
  const del=await bunny("/videos/"+id,{method:"DELETE"});
  if(!del.ok&&del.status!==404)return out({error:"Nao foi possivel eliminar o ficheiro"},502);
  return out({deleted:true});
 }
 return out({error:"Accao invalida"},400);
 }catch{return out({error:"Erro interno ou servico indisponivel"},500)}
});