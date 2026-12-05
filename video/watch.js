(()=>{'use strict';
const $=s=>document.querySelector(s),id=new URLSearchParams(location.search).get('id')||'';
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const covers={'BTV News':'btv-news.webp','Bom Dia Nacional':'bom-dia-nacional.webp','Janela Informativa':'janela-informativa.webp','Primeiro Apito':'primeiro-apito.webp','Orientação Jurídica':'orientacao-juridica.webp','Estrelas':'estrelas.webp','Meu Casamento':'meu-casamento.webp','Artes sem Fronteira':'artes-sem-fronteira.webp'};
const fields='id,title,description,kind,category,program,season,episode,video_url,thumbnail_url,created_at';
const node=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!=null)e.textContent=t;return e};
function safeUrl(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u:null}catch{return null}}
function link(id){return '/video/?id='+encodeURIComponent(id)}
function notice(t){$('#watchNotice').textContent=t;$('#watchNotice').hidden=false}
function setMeta(o){document.title=o.title+' — BTV Play';document.querySelector('meta[name="description"]').content=o.description||'Assiste na BTV Play.';document.querySelector('meta[property="og:title"]').content=document.title;document.querySelector('meta[property="og:description"]').content=o.description||'Assiste na BTV Play.';const canonical=node('link');canonical.rel='canonical';canonical.href=new URL(link(o.id),location.origin).href;document.head.append(canonical)}
function embedUrl(u){
 const host=u.hostname.replace(/^www\./,'');
 if(u.protocol==='https:'&&['iframe.mediadelivery.net','player.mediadelivery.net'].includes(host)&&/^\/embed\/\d+\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\/?$/i.test(u.pathname)){
  const x=new URL('https://iframe.mediadelivery.net'+u.pathname);x.searchParams.set('autoplay','false');return x.href
 }
 if(host==='youtu.be'||['youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host)){
  const v=host==='youtu.be'?u.pathname.slice(1):u.searchParams.get('v')||u.pathname.match(/\/(?:live|shorts|embed)\/([\w-]+)/)?.[1];
  if(v&&/^[\w-]{11}$/.test(v))return 'https://www.youtube-nocookie.com/embed/'+v
 }
 if(['vimeo.com','player.vimeo.com'].includes(host)){const v=u.pathname.match(/(?:^|\/)(\d+)(?:\/|$)/)?.[1];if(v)return 'https://player.vimeo.com/video/'+v}
 return null
}
function showPlayer(o){
 const root=$('#watchPlayer');root.replaceChildren();const u=safeUrl(o.video_url);
 if(!u){root.append(node('p','watch-fallback','Este vídeo não está disponível.'));return}
 const embed=embedUrl(u);
 if(embed){const f=node('iframe');f.src=embed;f.title=o.title;f.allow='accelerometer;gyroscope;autoplay;encrypted-media;picture-in-picture;fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';root.append(f);return}
 if(/\.(mp4|webm|ogg|m3u8)$/i.test(u.pathname)){const v=node('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.src=u.href;v.addEventListener('error',()=>{const p=node('p','watch-fallback','Não foi possível reproduzir este formato neste dispositivo.');root.replaceChildren(p)});root.append(v);return}
 const a=node('a','button secondary','Abrir vídeo na origem');a.href=u.href;a.rel='noopener noreferrer';root.append(a)
}
function poster(o){return Object.hasOwn(covers,o.program)?'/assets/images/'+covers[o.program]:safeUrl(o.thumbnail_url)?.href||null}
function relatedCard(o){const a=node('a','related-card');a.href=link(o.id);const p=node('div','related-cover','BTV PLAY');const src=poster(o);if(src){const img=node('img');img.src=src;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();p.append(img)}const info=node('div','related-text');info.append(node('strong','',o.title),node('small','',[o.program,o.category].filter(Boolean).join(' · ')));a.append(p,info);return a}
function copyFallback(text){const input=node('textarea');input.value=text;input.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(input);input.select();let ok=false;try{ok=document.execCommand('copy')}catch{}input.remove();return ok}
function shares(o){
 const u=new URL(link(o.id),location.origin).href,feedback=$('#shareNotice');
 $('#shareWhatsApp').href='https://wa.me/?text='+encodeURIComponent(o.title+' '+u);
 async function copy(){try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(u);feedback.textContent='Ligação copiada.';return}}catch{}feedback.textContent=copyFallback(u)?'Ligação copiada.':'Não foi possível copiar. Copia o endereço do navegador.'}
 $('#copyLink').onclick=copy;
 $('#shareVideo').onclick=async()=>{if(navigator.share){try{await navigator.share({title:o.title,text:o.title,url:u});return}catch(e){if(e.name==='AbortError')return}}await copy()};
}
async function loadRelated(db,o){
 const list=$('#relatedList'),message=$('#relatedNotice');
 const base=()=>db.from('btv_contents').select(fields).eq('status','published').neq('kind','live').neq('id',o.id).not('video_url','is',null).order('created_at',{ascending:false}).limit(8);
 const results=[],seen=new Set();
 function add(rows){for(const v of rows||[]){if(uuid.test(v.id)&&!seen.has(v.id)&&safeUrl(v.video_url)){seen.add(v.id);results.push(v)}}}
 try{if(o.program){const r=await base().eq('program',o.program);if(!r.error)add(r.data)}
 if(results.length<8&&o.category){const r=await base().eq('category',o.category);if(!r.error)add(r.data)}
 if(results.length<8){const r=await base();if(r.error&&!results.length)throw r.error;if(!r.error)add(r.data)}
 list.replaceChildren(...results.slice(0,8).map(relatedCard));message.textContent=results.length?'':'Ainda não existem outros vídeos disponíveis.';
 }catch{message.textContent='Não foi possível carregar as sugestões.'}
}
async function boot(){
 $('#year').textContent=new Date().getFullYear();
 if(!uuid.test(id)){notice('Vídeo não encontrado. Volta à biblioteca de conteúdos.');return}
 const c=window.BTV_CONFIG;if(!c?.url||!c?.anonKey||!window.supabase){notice('O serviço de vídeo está temporariamente indisponível.');return}
 try{
 const db=window.supabase.createClient(c.url,c.anonKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const r=await db.from('btv_contents').select(fields).eq('id',id).eq('status','published').neq('kind','live').maybeSingle();
 if(r.error)throw r.error;const o=r.data;
 if(!o){notice('Este vídeo não existe ou ainda não foi publicado.');return}
 $('#watchTitle').textContent=o.title;$('#watchProgram').textContent=o.program||o.category||'BTV Play';
 $('#watchMeta').textContent=[o.category,o.season?'Temporada '+o.season:null,o.episode?'Episódio '+o.episode:null].filter(Boolean).join(' · ');
 $('#watchDescription').textContent=o.description?.trim()||'Sem descrição disponível.';
 setMeta(o);showPlayer(o);shares(o);$('#watchNotice').hidden=true;$('#watchLayout').hidden=false;void loadRelated(db,o);
 }catch{notice('Não foi possível carregar o vídeo. Tenta actualizar a página.')}
}
boot();
})();