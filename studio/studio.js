(()=>{'use strict';const $=s=>document.querySelector(s),cfg=window.BTV_CONFIG;let db,user,items=[],editing=null,view="",loaded=false,loading=false,demo=false;const programs={"BTV News":{"cover":"/assets/images/btv-news.webp","category":"Notícias"},"Bom Dia Nacional":{"cover":"/assets/images/bom-dia-nacional.webp","category":"Notícias"},"Janela Informativa":{"cover":"/assets/images/janela-informativa.webp","category":"Notícias"},"Primeiro Apito":{"cover":"/assets/images/primeiro-apito.webp","category":"Desporto"},"Orientação Jurídica":{"cover":"/assets/images/orientacao-juridica.webp","category":"Sociedade"},"Estrelas":{"cover":"/assets/images/estrelas.webp","category":"Entretenimento"},"Meu Casamento":{"cover":"/assets/images/meu-casamento.webp","category":"Entretenimento"},"Artes sem Fronteira":{"cover":"/assets/images/artes-sem-fronteira.webp","category":"Cultura"}};const programme=p=>Object.prototype.hasOwnProperty.call(programs,p)?programs[p]:null;const toast=m=>{$('#toast').textContent=m;setTimeout(()=>$('#toast').textContent='',5000)};function show(id,v){$(id).hidden=!v}async function refresh(){if(demo||!db)return;const {data:{user:u}}=await db.auth.getUser();if(!u){user=null;items=[];if($('#mediaLibrary').open)$('#mediaLibrary').close();$('#mediaList').replaceChildren();videoStates.clear();if($('#videoPreview').open)$('#videoPreview').close();loaded=false;show('#loginPanel',true);show('#workspace',false);show('#logout',false);return}const a=await db.from('btv_admins').select('user_id').eq('user_id',u.id).maybeSingle();if(a.error||!a.data){videoStates.clear();await db.auth.signOut();toast('Sem permissão administrativa');return}user=u;show('#loginPanel',false);show('#workspace',true);show('#logout',true);await load()}async function load(){if(demo){render();return}if(loading)return;loading=true;$('#reload').disabled=true;$('#list').setAttribute('aria-busy','true');if(!loaded)$('#list').textContent='A carregar conteúdos…';try{const r=await db.from('btv_contents').select('*').order('sort_order').order('created_at',{ascending:false});if(r.error)throw r.error;items=r.data||[];loaded=true;const filter=$('#programFilter'),selected=filter.value;filter.replaceChildren(new Option('Todos os programas',''));[...new Set(items.map(o=>o.program).filter(Boolean))].sort().forEach(p=>filter.add(new Option(p,p)));filter.value=selected;render()}catch(e){toast(e.message);if(!loaded)$('#list').textContent='Não foi possível carregar os conteúdos. Tente actualizar.'}finally{loading=false;$('#reload').disabled=false;$('#list').removeAttribute('aria-busy')}}function render(){if(!loaded)return;const q=$('#search').value.toLowerCase(),status=$('#status').value,program=$('#programFilter').value;$('#countTotal').textContent=items.length;$('#countPublished').textContent=items.filter(o=>o.status==='published').length;$('#countDraft').textContent=items.filter(o=>o.status==='draft').length;$('#countLive').textContent=items.filter(o=>o.kind==='live'&&o.status==='published').length;const root=$('#list');root.replaceChildren();const matches=items.filter(o=>(!view||o.kind===view)&&(!status||o.status===status)&&(!program||o.program===program)&&(o.title+' '+(o.program||'')).toLowerCase().includes(q));$('#resultsCount').textContent=matches.length+' conteúdo(s)';matches.forEach(o=>{const card=document.createElement('article');card.className='item';const cover=document.createElement('div');cover.className='item-cover';cover.textContent=o.kind==='live'?'DIRECTO':'BTV';if(BTVCovers.poster(o)){try{const u=new URL(BTVCovers.poster(o),location.origin);if(['http:','https:'].includes(u.protocol)){const img=document.createElement('img');img.src=u.href;img.alt='';img.loading='lazy';img.onerror=()=>{const auto=BTVCovers.automatic(o.video_url);if(auto&&img.src!==auto){img.src=auto}else img.remove()};cover.append(img)}}catch{}}const d=document.createElement('div');d.className='details';const t=document.createElement('strong');t.textContent=o.title;const s=document.createElement('small');s.textContent=[{live:'Em directo',video:'Vídeo',episode:'Episódio'}[o.kind],o.program,o.category,o.season?'T'+o.season:null,o.episode?'Ep. '+o.episode:null].filter(Boolean).join(' · ');const badge=document.createElement('span');badge.className='state '+(o.status==='published'?'published':'draft');badge.textContent=o.status==='published'?'Publicado':'Rascunho';d.append(t,s,badge);const id=bunnyId(o.video_url);if(!demo&&o.kind!=='live'&&id){const media=document.createElement('span');media.className='media-state';media.dataset.videoState=id;d.append(media);paintVideoState(media,videoStates.get(id)?.state)}else if(!demo&&o.kind!=='live'&&!o.video_url){const media=document.createElement('span');media.className='media-state';media.textContent='Sem vídeo associado';d.append(media)}const buttons=document.createElement('div');buttons.className='item-actions';for(const [label,act] of [['Editar',()=>edit(o)],...(!demo&&id?[['Pré-visualizar',()=>previewVideo(o)]]:[]),[o.status==='published'?'Ocultar':'Publicar',()=>publish(o)],['Eliminar',()=>remove(o)]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.className=label==='Eliminar'?'danger':'';b.onclick=act;if(label==='Pré-visualizar'||(label==='Publicar'&&id&&!demo)){b.dataset.mediaAction=id;b.dataset.mediaKind=label==='Publicar'?'publish':'preview';b.disabled=label==='Pré-visualizar'&&videoStates.get(id)?.state?.ready!==true;}buttons.append(b)}card.append(cover,d,buttons);root.append(card)});if(!matches.length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent=items.length?'Nenhum conteúdo corresponde aos filtros.':'Ainda não existem conteúdos. Crie o primeiro conteúdo.';root.append(empty)}if(!demo)void refreshVideoStates()}function syncEditor(){const f=$('#contentForm'),kind=f.elements.kind.value,pr=programme(f.elements.program.value),episode=kind==='episode',live=kind==='live';f.elements.program.required=false;f.elements.episode.required=false;show('#episodeLabel',episode);show('#seasonLabel',episode);show('#categoryLabel',!pr);show('#uploadLabel',!live);show('#mediaPick',!live&&!demo);show('#videoUrlLabel',live);f.elements.video_url.disabled=!live;f.elements.video_url.required=false;$('#uploadNotice').textContent=live?'Introduza a ligação da emissão.':demo?'Demonstração: pode seleccionar um ficheiro, mas não será enviado.':'O carregamento começa automaticamente após seleccionar o vídeo. O conteúdo fica em rascunho até ser publicado.';if(pr)f.elements.category.value=pr.category;if(live){pickedMedia=null;syncPicked();f.elements.videoFile.value='';pendingUpload=null;resetProgress();syncFileDisplay()}if(!episode)f.elements.episode.required=false;refreshCoverOptions();syncEditorMonitor()}
function edit(o){if(saving)return;autoTitle='';autoProgram='';autoUploadFailed=false;pendingUpload=null;pickedMedia=null;coverChoice=null;coverSource=null;coverEpoch++;syncPicked();resetProgress();editing=o?.id||null;const f=$('#contentForm');f.reset();const sel=f.elements.program;sel.querySelectorAll('[data-legacy]').forEach(x=>x.remove());if(o?.program&&!programme(o.program)){const opt=new Option(o.program,o.program);opt.dataset.legacy='1';sel.add(opt)}f.elements.kind.value=o?.kind||view||'episode';$('#editTitle').textContent=o?'Editar conteúdo':(f.elements.kind.value==='episode'?'Novo episódio':'Novo conteúdo');if(o){for(const k of ['title','kind','category','program','season','episode','description','video_url','sort_order'])if(f.elements[k])f.elements[k].value=o[k]??'';f.elements.featured.checked=!!o.featured}show('#editorError',false);syncFileDisplay();$('#editor .editor-scroll').scrollTop=0;show('#existingVideo',!!o?.video_url&&o.kind!=='live');syncEditor();$('#editor').showModal();refreshCoverOptions(true);syncEditorMonitor()}

let coverChoice=null,coverSource=null,coverEpoch=0,coverRetry=false,coverAttempts=0,coverLast=0;
let autoTitle='',autoProgram='',autoUploadFailed=false;
let pendingUpload=null,saving=false,pickedMedia=null,mediaMode="browse",mediaPage=1,mediaBusy=false,mediaTotal=0;
const videoStates=new Map();let checkingVideos=false,videoCursor=0;

function bunnyId(value){
  try {
    const u=new URL(value);
    if(u.protocol!=='https:'||!['iframe.mediadelivery.net','player.mediadelivery.net'].includes(u.hostname))return null;
    return u.pathname.match(/^\/embed\/827593\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/i)?.[1]||null;
  }catch{return null}
}

let editorCheckBusy=false,editorCheckedAt=0,editorCheckedId=null,monitorTransfer=null;
function formatUploadBytes(value){const n=Math.max(0,Number(value)||0);return n>=1073741824?(n/1073741824).toFixed(2)+' GB':(n/1048576).toFixed(1)+' MB'}
function uploadProgress(message,percent,phase='Carregamento',sent=null,total=null,kind='pending'){
 const panel=$('#uploadProgress'),bar=$('#uploadBar'),pct=$('#uploadPercent');
 panel.hidden=false;panel.dataset.kind=kind;$('#monitorPhase').textContent=phase;
 if(Number.isFinite(percent)){bar.hidden=false;bar.value=Math.max(0,Math.min(100,percent));pct.textContent=Math.floor(bar.value)+'%'}else if(kind==='pending'){bar.hidden=false;bar.removeAttribute('value');pct.textContent=''}else{bar.hidden=true;pct.textContent=''}
 $('#uploadBytes').textContent=sent!==null&&total!==null?formatUploadBytes(sent)+' de '+formatUploadBytes(total)+' enviados':'';
 $('#uploadRemaining').textContent=sent!==null&&total!==null?'Faltam '+formatUploadBytes(Math.max(0,total-sent)):'';
 const text=$('#uploadProgressText');if(text.textContent!==message)text.textContent=message;
 $('#monitorRefresh').hidden=!!saving||!!$('#videoFileInput').files[0]||!editorVideoId();
}
function resetProgress(){$('#uploadProgress').hidden=true;$('#uploadBar').value=0;$('#uploadProgressText').textContent='';$('#uploadPercent').textContent='';$('#uploadBytes').textContent='';$('#uploadRemaining').textContent='';monitorTransfer=null}
function editorVideoId(){if(demo||$('#contentForm').elements.kind.value==='live'||$('#videoFileInput').files[0])return null;return bunnyId(pickedMedia?.embedUrl||items.find(x=>x.id===editing&&x.kind!=='live')?.video_url)}
function syncUploadButtons(){const f=$('#contentForm'),has=!!$('#videoFileInput').files[0]&&f.elements.kind.value!=='live',id=editorVideoId(),ready=id?videoStates.get(id)?.state?.ready===true:!!(f.elements.kind.value==='live'?f.elements.video_url.value:items.find(x=>x.id===editing)?.video_url);const complete=!!f.elements.title.value.trim()&&(f.elements.kind.value!=='episode'||(!!f.elements.program.value&&Number.isInteger(Number(f.elements.episode.value))&&Number(f.elements.episode.value)>0));$('#save').textContent=has?(autoUploadFailed?'Retomar envio':'A carregar…'):'Guardar rascunho';$('#save').disabled=saving||(has&&!autoUploadFailed&&!demo);$('#publishSave').textContent='Publicar';$('#publishSave').disabled=saving||(!demo&&(has||!ready||!complete));$('#editor .editor-footer-note').textContent=saving?'O envio decorre em rascunho.':has?'A publicação fica disponível após o processamento.':!complete?'Complete os dados obrigatórios para publicar.':!ready&&!demo?'Aguarde um vídeo pronto para publicar.':'Reveja os dados antes de publicar.';}
function selectedUploadMonitor(){syncUploadButtons();const file=$('#videoFileInput').files[0];if(!file||$('#contentForm').elements.kind.value==='live')return false;
 if(demo){uploadProgress('Demonstração: o vídeo não será enviado.',0,'Ficheiro seleccionado',0,file.size,'idle');return true}
 if(!autoUploadFailed)uploadProgress('O envio começa automaticamente. O conteúdo será guardado como rascunho.',0,'A iniciar carregamento',0,file.size,'idle');return true}
function showEditorVideoState(state){
 if(!$('#editor').open||saving||!editorVideoId())return;
 syncUploadButtons();const n=Number(state?.status),p=state?.encodeProgress==null?null:Number(state.encodeProgress);
 if(state?.missing||n===5||n===6){uploadProgress(videoStateLabel(state)[0],null,'Falha no processamento',null,null,'error');return}
 if(state?.error){uploadProgress('Não foi possível consultar o estado. Clique em Actualizar estado para tentar novamente.',null,'Estado indisponível',null,null,'error');return}
 if(state?.ready){uploadProgress('Carregamento e processamento concluídos. Reveja os dados, escolha a capa e publique.',100,'Vídeo pronto',null,null,'ready');if(coverRetry)refreshCoverOptions(true);return}
 if(n===0||n===1){uploadProgress('O ficheiro foi enviado. Aguarda processamento no Bunny Stream.',null,'Em fila de processamento');return}
 if(n===2||n===3||n===7){uploadProgress('O Bunny Stream está a preparar o vídeo. O progresso é actualizado automaticamente.',Number.isFinite(p)&&p>=0&&p<=100?p:null,'Processamento do vídeo');return}
 uploadProgress('A consultar o estado no Bunny Stream…',null,'A verificar vídeo');
}
async function checkEditorVideo(force=false){
 if(!$('#editor').open||saving||demo||!user||document.hidden)return;
 const id=editorVideoId();if(!id||editorCheckBusy)return;
 if(!force&&editorCheckedId===id&&Date.now()-editorCheckedAt<5000)return;
 editorCheckBusy=true;editorCheckedId=id;editorCheckedAt=Date.now();const current=user.id;
 try{let state;try{state=await videoApi({action:'status',videoId:id})}catch{state={error:true}}
 if(user?.id!==current)return;videoStates.set(id,{state,at:Date.now()});paintAllVideoStates(id,state);
 if($('#editor').open&&!saving&&editorVideoId()===id)showEditorVideoState(state);
 }finally{editorCheckBusy=false}
}
function syncEditorMonitor(){
 syncUploadButtons();if(!$('#editor').open||saving)return;
 if(selectedUploadMonitor())return;
 const id=editorVideoId();if(!id){resetProgress();return}
 showEditorVideoState(videoStates.get(id)?.state);void checkEditorVideo(true);
}
$('#monitorRefresh').onclick=()=>void checkEditorVideo(true);
setInterval(()=>{if($('#editor').open&&!saving){const id=editorVideoId();if(id&&!videoStates.get(id)?.state?.ready)void checkEditorVideo()}},6000);
async function videoApi(payload){
  const session=await db.auth.getSession();
  if(session.error||!session.data.session?.access_token)throw Error('Sessão expirada. Volte a entrar no Studio.');
  const r=await db.functions.invoke('btv-video-api',{body:payload,headers:{Authorization:'Bearer '+session.data.session.access_token}});
  if(r.error){
    let message='Não foi possível comunicar com o serviço de vídeo.';
    try{const detail=await r.error.context.json();if(typeof detail.error==='string')message=detail.error}catch{}
    throw Error(message);
  }
  if(!r.data||r.data.error)throw Error(r.data?.error||'Resposta inválida do serviço de vídeo.');
  // GET Video status differs from the webhook event enum.
  if(payload.action==='status'){const status=Number(r.data.status);return {...r.data,status,ready:!r.data.missing&&(status===4||status===8)};}
  return r.data;
}

function videoStateLabel(s){
 if(!s)return ['A consultar vídeo…','pending'];
 if(s.missing)return ['Ficheiro eliminado ou indisponível · substitua o vídeo','error'];
 if(s.error)return ['Estado indisponível · Actualizar para tentar novamente','error'];
 if(s.ready===true)return ['Vídeo pronto para publicar','ready'];
 const n=Number(s.status);
 if(n===5||n===6)return ['Falha no vídeo · substitua o ficheiro','error'];
 if(n===0||n===1)return ['Em fila de processamento','pending'];
 if(n===2||n===3||n===7){const p=Number(s.encodeProgress);return ['Em processamento'+(Number.isFinite(p)&&p>0?' · '+Math.min(100,Math.max(0,Math.round(p)))+'%':''),'pending']}
 return ['A aguardar confirmação do processamento','pending'];
}
function paintVideoState(el,state){
 const [label,kind]=videoStateLabel(state);el.textContent=label;el.dataset.state=kind;
}
function paintAllVideoStates(id,state){
 document.querySelectorAll('[data-video-state]').forEach(el=>{if(el.dataset.videoState===id)paintVideoState(el,state)});
 document.querySelectorAll('[data-media-action]').forEach(el=>{if(el.dataset.mediaAction===id&&el.dataset.mediaKind==='preview')el.disabled=state?.ready!==true});
}
async function refreshVideoStates(force=false){
 if(checkingVideos||!user||demo||document.hidden)return;
 const current=user.id;
 const ids=[...new Set([...document.querySelectorAll('[data-video-state]')].map(el=>el.dataset.videoState))];
 const due=ids.filter(id=>{const v=videoStates.get(id);return force||!v||Date.now()-v.at>(v.state.ready===true?300000:25000)});
 if(!due.length)return;
 checkingVideos=true;
 try{
  const ordered=due.slice(videoCursor%due.length).concat(due.slice(0,videoCursor%due.length));
  const batch=ordered.slice(0,12);videoCursor+=batch.length;
  for(let i=0;i<batch.length;i+=3){
   if(user?.id!==current||demo||document.hidden)break;
   await Promise.all(batch.slice(i,i+3).map(async id=>{
    let state;try{state=await videoApi({action:'status',videoId:id})}catch{state={error:true}}
    if(user?.id!==current||demo)return;
    videoStates.set(id,{state,at:Date.now()});paintAllVideoStates(id,state);
   }));
  }
 }finally{checkingVideos=false}
}
async function previewVideo(o){
 if(!user||demo)return;
 try{
  if(!(await isReady(o.video_url)))return toast('O vídeo ainda não está pronto para reprodução.');
  const id=bunnyId(o.video_url);if(!id)return;
  const frame=document.createElement('iframe');
  frame.src='https://iframe.mediadelivery.net/embed/827593/'+id+'?autoplay=false';
  frame.title=o.title;frame.allow='autoplay;fullscreen;picture-in-picture;encrypted-media';frame.allowFullscreen=true;
  $('#previewTitle').textContent=o.title;$('#previewBody').replaceChildren(frame);
  $('#videoPreview').showModal();
 }catch(e){toast(e.message)}
}
$('#closePreview').onclick=()=>$('#videoPreview').close();
$('#videoPreview').addEventListener('close',()=>$('#previewBody').replaceChildren());
setInterval(()=>{void refreshVideoStates()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshVideoStates()});

async function uploadBunny(file,title){
  if(!file.size||!file.type.startsWith('video/'))throw Error('Seleccione um ficheiro de vídeo válido (MP4 recomendado).');
  if(!window.tus?.Upload)throw Error('O serviço de carregamento não foi iniciado. Actualize a página.');
  if(!pendingUpload||pendingUpload.file!==file||pendingUpload.title!==title){
    monitorTransfer={sent:0,total:file.size};uploadProgress('A solicitar autorização segura ao Bunny Stream…',0,'A preparar carregamento',0,file.size);
    const a=await videoApi({action:'create',title});
    if(!bunnyId(a.embedUrl)||bunnyId(a.embedUrl)!==a.videoId||String(a.libraryId)!=='827593'||a.uploadEndpoint!=='https://video.bunnycdn.com/tusupload'||!a.signature||!a.expirationTime)throw Error('Autorização de carregamento inválida.');
    pendingUpload={file,title,a,url:null,complete:false,sent:0};
  }
  const p=pendingUpload;
  if(p.complete){monitorTransfer={sent:file.size,total:file.size};uploadProgress('Envio já concluído. A guardar o conteúdo.',100,'A guardar conteúdo',file.size,file.size);return p.a;}
  if(Number(p.a.expirationTime)<=Math.floor(Date.now()/1000)){pendingUpload=null;throw Error('A autorização expirou. Tente novamente para iniciar um novo carregamento.');}
  monitorTransfer={sent:p.sent||0,total:file.size};uploadProgress(p.url?'A retomar o carregamento…':'A enviar o ficheiro directamente para Bunny Stream…',file.size?100*monitorTransfer.sent/file.size:0,'Carregamento do vídeo',monitorTransfer.sent,file.size);
  await new Promise((resolve,reject)=>{
    const upload=new window.tus.Upload(file,{
      endpoint:p.a.uploadEndpoint,
      ...(p.url?{uploadUrl:p.url}:{}),
      headers:{AuthorizationSignature:p.a.signature,AuthorizationExpire:String(p.a.expirationTime),VideoId:p.a.videoId,LibraryId:String(p.a.libraryId)},
      metadata:{filetype:file.type,title},
      chunkSize:16*1024*1024,
      retryDelays:[0,1000,3000,5000,10000,20000],
      storeFingerprintForResuming:false,
      onUploadUrlAvailable:()=>{p.url=upload.url},
      onProgress:(sent,total)=>{p.sent=sent;monitorTransfer={sent,total};const pc=total?100*sent/total:0;uploadProgress('A enviar o ficheiro directamente para Bunny Stream. Não feche esta janela.',pc,'Carregamento do vídeo',sent,total)},
      onError:()=>{p.url=upload.url||p.url;reject(Error('Carregamento interrompido. Restabeleça a ligação e clique novamente em Guardar ou Publicar sem trocar o ficheiro.'))},
      onSuccess:()=>{p.complete=true;p.sent=file.size;monitorTransfer={sent:file.size,total:file.size};uploadProgress('Envio confirmado pelo Bunny Stream. A guardar o conteúdo…',100,'Carregamento concluído',file.size,file.size,'ready');resolve()}
    });
    upload.start();
  });
  return p.a;
}
async function isReady(value){
  const id=bunnyId(value);
  if(!id)return true;
  const state=await videoApi({action:'status',videoId:id});
  videoStates.set(id,{state,at:Date.now()});paintAllVideoStates(id,state);
  if(state.missing)throw Error('O ficheiro já não existe no Bunny Stream. Associe outro vídeo.');
  if(state.status===5||state.status===6)throw Error('O Bunny Stream não conseguiu processar este vídeo. Seleccione outro ficheiro.');
  return state.ready===true;
}
window.addEventListener('beforeunload',e=>{if(saving){e.preventDefault();e.returnValue=''}});
$('#editor').addEventListener('cancel',e=>{if(saving)e.preventDefault()});

function editorPayload(status){
 const f=$('#contentForm'),get=k=>f.elements[k].value,kind=get('kind'),prior=items.find(x=>x.id===editing),program=get('program').trim()||null,pr=programme(program);
 const positive=k=>{const v=get(k);if(!v)return null;const n=Number(v);if(!Number.isInteger(n)||n<1||n>2147483647)throw Error('Introduza um número válido para '+(k==='episode'?'o episódio.':'a temporada.'));return n};
 const p={title:get('title').trim(),kind,category:pr?.category||get('category')||'Notícias',program,description:get('description'),season:kind==='episode'?positive('season'):null,episode:kind==='episode'?positive('episode'):null,video_url:kind==='live'?(get('video_url').trim()||null):(pickedMedia?.embedUrl||(prior?.kind!=='live'?prior?.video_url:null)||null),thumbnail_url:null,status,featured:f.elements.featured.checked,sort_order:Number(get('sort_order'))||0};
 if(!p.title)throw Error('Introduza um título.');
 if(status==='published'&&kind==='episode'&&(!program||!p.episode))throw Error('Seleccione o programa e indique o número do episódio.');
 p.thumbnail_url=kind==='live'?null:(BTVCovers.selected(p.video_url,coverChoice)||BTVCovers.automatic(p.video_url)||(prior?.video_url===p.video_url?prior?.thumbnail_url:null)||null);
 for(const u of [p.video_url,p.thumbnail_url])if(u){const parsed=new URL(u);if(!['https:','http:'].includes(parsed.protocol))throw Error('URL inválido')}
 return p;
}
function rememberRecord(record){const i=items.findIndex(x=>x.id===record.id);if(i>=0)items[i]=record;else items.unshift(record);editing=record.id;$('#editTitle').textContent='Editar conteúdo';}
function suggestFilename(file){
 const f=$('#contentForm'),guess=BTVFilename.infer(file.name,Object.keys(programs)),oldProgram=f.elements.program.value,oldTitle=f.elements.title.value.trim();
 if(!oldTitle||oldTitle===autoTitle){f.elements.title.value=guess.title;autoTitle=guess.title}
 if(guess.program&&(!oldProgram||oldProgram===autoProgram)){f.elements.program.value=guess.program;autoProgram=guess.program;if(!editing)f.elements.kind.value='episode'}
 else if(!editing&&!oldProgram&&!guess.program&&f.elements.kind.value==='episode')f.elements.kind.value='video';
 if(guess.episode&&!f.elements.episode.value)f.elements.episode.value=String(guess.episode);
 syncEditor();
}
function lockUpload(active){
 saving=active;$('#cancel').disabled=$('#logout').disabled=active;
 const f=$('#contentForm');f.elements.kind.disabled=active;
 for(const id of ['#chooseVideo','#clearVideo','#pickExisting','#clearPicked'])$(id).disabled=active;
 syncUploadButtons();
}
async function autoUploadDraft(){
 const f=$('#contentForm'),file=f.elements.videoFile.files[0];
 if(saving||!file||demo||!user||f.elements.kind.value==='live')return;
 if(items.find(x=>x.id===editing)?.status==='published'){f.elements.videoFile.value='';syncFileDisplay();syncEditorMonitor();toast('Oculte primeiro o conteúdo publicado para substituir o vídeo em segurança.');return}
 autoUploadFailed=false;show('#editorError',false);lockUpload(true);
 try{
  // Persist a draft before creating the external video; retry reuses this same record.
  monitorTransfer={sent:0,total:file.size};uploadProgress('A guardar o rascunho inicial…',0,'A preparar carregamento',0,file.size);
  if(!editing){
   const initial=editorPayload('draft');initial.video_url=null;initial.thumbnail_url=null;
   const created=await db.from('btv_contents').insert(initial).select('*').single();if(created.error)throw created.error;
   if(!created.data?.id)throw Error('Não foi possível confirmar o rascunho.');rememberRecord(created.data);demoFilters();render();
  }
  const title=pendingUpload?.file===file?pendingUpload.title:(f.elements.title.value.trim()||file.name);
  const video=await uploadBunny(file,title);
  uploadProgress('Envio concluído. A associar o vídeo ao rascunho…',100,'A guardar rascunho',file.size,file.size,'ready');
  // Allow editorial fields to be filled during upload. Persist the association even if optional metadata is incomplete.
  const association={video_url:video.embedUrl,thumbnail_url:BTVCovers.automatic(video.embedUrl)||video.thumbnailUrl||null,status:'draft'};
  const result=await db.from('btv_contents').update(association).eq('id',editing).select('*').single();
  if(result.error)throw result.error;if(!result.data?.id)throw Error('Não foi possível confirmar a associação do vídeo.');
  rememberRecord(result.data);pendingUpload=null;f.elements.videoFile.value='';pickedMedia=null;syncPicked();syncFileDisplay();show('#existingVideo',true);
  // Persist the current editorial inputs when valid as a draft, without blocking the media association.
  try{const metadata=editorPayload('draft');const saved=await db.from('btv_contents').update(metadata).eq('id',editing).select('*').single();if(saved.error)throw saved.error;if(saved.data?.id)rememberRecord(saved.data)}catch(err){$('#editorError').textContent='Vídeo guardado. Reveja os dados e guarde o rascunho: '+err.message;show('#editorError',true)}
  demoFilters();render();toast('Vídeo guardado em rascunho. A aguardar processamento.');
 }catch(err){autoUploadFailed=true;const sent=pendingUpload?.sent||monitorTransfer?.sent||0;uploadProgress(err.message,file.size?100*sent/file.size:null,'Operação interrompida',sent,file.size,'error');$('#editorError').textContent=err.message;show('#editorError',true)}
 finally{lockUpload(false);if(!autoUploadFailed){refreshCoverOptions(true);syncEditorMonitor()}else syncUploadButtons()}
}
async function save(e){
 e.preventDefault();if(saving)return;
 const f=e.currentTarget,status=e.submitter?.value==='published'?'published':'draft';
 if(f.elements.videoFile.files[0]&&!demo){if(status==='draft')void autoUploadDraft();return}
 show('#editorError',false);lockUpload(true);
 try{
  const p=editorPayload(status);
  if(demo){rememberRecord({...p,id:editing||'demo-'+Date.now()});$('#editor').close();demoFilters();render();toast('Alteração simulada; nada foi publicado.');return}
  if(!user)throw Error('Sessão administrativa necessária');
  if(status==='published'){if(!p.video_url)throw Error('Associe um vídeo antes de publicar.');if(bunnyId(p.video_url)&&!(await isReady(p.video_url)))throw Error('O vídeo ainda está em processamento. Aguarde antes de publicar.')}
  const r=editing?await db.from('btv_contents').update(p).eq('id',editing):await db.from('btv_contents').insert(p);
  if(r.error)throw r.error;$('#editor').close();toast(status==='published'?'Conteúdo publicado.':'Rascunho guardado.');await load();
 }catch(err){$('#editorError').textContent=err.message;show('#editorError',true)}
 finally{lockUpload(false);if($('#editor').open)syncEditorMonitor()}
}
async function publish(o){const status=o.status==='published'?'draft':'published';if(demo){o.status=status;render();toast('Estado alterado apenas na demonstração.');return}if(!user)return toast('Sessão administrativa necessária');if(status==='published'&&o.kind==='episode'&&(!o.program||!Number.isInteger(Number(o.episode))||Number(o.episode)<1))return toast('Edite o conteúdo e preencha o programa e o número do episódio antes de publicar.');if(status==='published'&&!o.video_url)return toast('Associe um vídeo primeiro');if(status==='published'&&bunnyId(o.video_url)){try{if(!(await isReady(o.video_url)))return toast('O vídeo ainda está em processamento. Tente publicar mais tarde.')}catch(e){return toast(e.message)}}const r=await db.from('btv_contents').update({status}).eq('id',o.id);if(r.error)toast(r.error.message);else await load()}async function remove(o){if(!confirm('Eliminar o registo editorial de '+o.title+'? O ficheiro de vídeo será preservado no armazenamento.'))return;if(demo){items=items.filter(x=>x.id!==o.id);demoFilters();render();toast('Conteúdo de demonstração eliminado.');return}if(!user)return toast('Sessão administrativa necessária');const r=await db.from('btv_contents').delete().eq('id',o.id);if(r.error)toast(r.error.message);else await load()}$('#login').onsubmit=async e=>{e.preventDefault();if(!db)return toast('Configure o Supabase no Coolify');const v=new FormData(e.currentTarget),r=await db.auth.signInWithPassword({email:v.get('email'),password:v.get('password')});if(r.error)toast(r.error.message);else refresh()};$('#logout').onclick=async()=>{if(demo){demo=false;items=[];loaded=false;show('#demoBanner',false);show('#workspace',false);show('#loginPanel',true);show('#logout',false);if(db)refresh();return}await db.auth.signOut();refresh()};$('#new').onclick=()=>edit(null);$('#cancel').onclick=()=>{if(!saving)$('#editor').close()};$('#contentForm').onsubmit=save;$('#contentForm').addEventListener('input',syncUploadButtons);$('#contentForm').elements.program.onchange=syncEditor;
function syncFileDisplay(){
 const file=$('#videoFileInput').files[0];
 show('#selectedFile',!!file);
 $('#fileName').textContent=file?.name||'';
 $('#fileInfo').textContent=file?(file.size>=1073741824?(file.size/1073741824).toFixed(2)+' GB':(file.size/1048576).toFixed(1)+' MB')+(file.type?' · '+file.type:''):'';
 $('#chooseVideo').textContent=file?'Substituir vídeo':'Seleccionar vídeo';
}
function fileChanged(){
 const input=$('#videoFileInput'),file=input.files[0];
 if(file&&(!file.size||!file.type.startsWith('video/'))){input.value='';$('#editorError').textContent='Seleccione um ficheiro de vídeo válido.';show('#editorError',true)}else show('#editorError',false);
 if(saving)return;autoUploadFailed=false;if(input.files[0]){if(!demo&&items.find(x=>x.id===editing)?.status==='published'){input.value='';syncFileDisplay();syncEditorMonitor();toast('Oculte primeiro o conteúdo publicado para substituir o vídeo em segurança.');return}pickedMedia=null;syncPicked()}pendingUpload=null;resetProgress();syncFileDisplay();if(input.files[0])suggestFilename(input.files[0]);refreshCoverOptions(true);syncEditorMonitor();if(input.files[0]&&!demo)void autoUploadDraft();
}
$('#videoFileInput').onchange=fileChanged;
$('#chooseVideo').onclick=()=>{if(!saving)$('#videoFileInput').click()};
$('#clearVideo').onclick=()=>{if(!saving){$('#videoFileInput').value='';fileChanged()}};
const dropZone=$('#dropZone');
for(const eventName of ['dragenter','dragover'])dropZone.addEventListener(eventName,e=>{e.preventDefault();if(!saving){e.dataTransfer.dropEffect='copy';dropZone.classList.add('is-dragging')}});
dropZone.addEventListener('dragleave',e=>{if(!dropZone.contains(e.relatedTarget))dropZone.classList.remove('is-dragging')});
dropZone.addEventListener('drop',e=>{e.preventDefault();dropZone.classList.remove('is-dragging');if(saving)return;const files=e.dataTransfer.files;if(files.length!==1){$('#editorError').textContent='Seleccione apenas um vídeo de cada vez.';show('#editorError',true);return}try{$('#videoFileInput').files=files;fileChanged()}catch{toast('Utilize o botão Seleccionar vídeo neste navegador.')}});
$('#contentForm').elements.kind.onchange=()=>{syncEditor();if(!editing)$('#editTitle').textContent=$('#contentForm').elements.kind.value==='episode'?'Novo episódio':'Novo conteúdo'};$('#search').oninput=render;$('#status').onchange=render;$('#programFilter').onchange=render;$('#reload').onclick=async()=>{videoStates.clear();await load();void refreshVideoStates(true)};document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>{if(x===b)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current')});$('#viewTitle').textContent=b.textContent;$('#status').value='';$('#programFilter').value='';$('#search').value='';render()});function demoFilters(){const filter=$('#programFilter'),selected=filter.value;filter.replaceChildren(new Option('Todos os programas',''));[...new Set(items.map(o=>o.program).filter(Boolean))].sort().forEach(p=>filter.add(new Option(p,p)));filter.value=selected}
function enterDemo(){if(user)return;demo=true;loaded=true;view='';items=[{id:'demo-1',title:'Exemplo — edição informativa',kind:'episode',program:'BTV News',category:'Notícias',status:'published',season:1,episode:1},{id:'demo-2',title:'Exemplo — conversa com artistas',kind:'episode',program:'Estrelas',category:'Cultura',status:'draft',season:1,episode:2},{id:'demo-3',title:'Exemplo — bastidores da BTV',kind:'video',program:'Artes sem Fronteira',category:'Cultura',status:'published'},{id:'demo-4',title:'Exemplo — emissão em directo',kind:'live',category:'Entretenimento',status:'draft'}];$('#search').value='';$('#status').value='';$('#programFilter').value='';$('#viewTitle').textContent='Visão geral';document.querySelectorAll('[data-view]').forEach(b=>{if(b.dataset.view==='')b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});demoFilters();show('#loginPanel',false);show('#workspace',true);show('#logout',true);show('#demoBanner',true);render()}

function syncPicked(){if(pickedMedia?.videoId&&pickedMedia.ready)videoStates.set(pickedMedia.videoId,{state:pickedMedia,at:Date.now()});$('#pickedInfo').textContent=pickedMedia?'Seleccionado: '+pickedMedia.title:'';show('#clearPicked',!!pickedMedia);if($('#editor').open){refreshCoverOptions();syncEditorMonitor()}}
function bytes(n){if(n==null||!Number.isFinite(Number(n)))return '—';n=Number(n);return n>=1e9?(n/1e9).toFixed(2)+' GB':(n/1e6).toFixed(1)+' MB'}
function el(tag,cls,value){const x=document.createElement(tag);if(cls)x.className=cls;if(value!=null)x.textContent=value;return x}
function mediaButton(label,click,disabled=false){const b=el('button','',label);b.type='button';b.disabled=disabled;b.onclick=click;return b}
function openLibrary(mode){
 if(demo||!user)return toast('A biblioteca requer uma sessão administrativa real.');
 if(mediaBusy)return toast('A consulta anterior ainda está em curso.');
 mediaMode=mode;mediaPage=1;$('#mediaSearch').value='';$('#mediaStats').textContent='';
 $('#mediaHint').textContent=mode==='pick'?'Seleccione um vídeo pronto para associar ao conteúdo.':'Consulte os ficheiros, visualizações e espaço ocupado.';
 $('#mediaLibrary').showModal();void loadMedia();
}
async function loadMedia(){
 if(mediaBusy||!user||demo)return;mediaBusy=true;
 const current=user.id,root=$('#mediaList');
 root.replaceChildren(el('p','empty-state','A consultar a biblioteca…'));
 $('#mediaPrev').disabled=$('#mediaNext').disabled=true;$('#mediaSummary').textContent='';
 try{
 const d=await videoApi({action:'list',page:mediaPage,search:$('#mediaSearch').value.trim()});
 if(user?.id!==current)return;
 if(!Array.isArray(d.items))throw Error('Actualize a Edge Function para a versão 3.0.0.');
 const records=d.items.filter(v=>v&&v.videoId&&bunnyId(v.embedUrl)===v.videoId);mediaTotal=Number(d.totalItems)||0;
 $('#mediaSummary').textContent=mediaTotal+' vídeo(s) encontrados · '+bytes(records.reduce((s,v)=>s+(Number(v.storageSize)||0),0))+' nesta página (sem réplicas)';
 $('#mediaPage').textContent='Página '+mediaPage;root.replaceChildren();
 for(const v of records){
 const row=el('article','media-row'),info=el('div','media-info');
 info.append(el('strong','',v.title||v.videoId),el('small','',bytes(v.storageSize)+' · '+(v.duration??'—')+' s · '+(v.views??'—')+' visualizações'));
 const state=el('span','media-state');paintVideoState(state,v);info.append(state);
 const linked=items.filter(o=>bunnyId(o.video_url)===v.videoId);
 info.append(el('small','',linked.length?linked.length+' conteúdo(s) associado(s)':'Sem associação nos conteúdos carregados'));
 const buttons=el('div','media-actions');
 if(mediaMode==='pick'){
 buttons.append(mediaButton('Seleccionar',()=>{pickedMedia=v;$('#videoFileInput').value='';pendingUpload=null;resetProgress();syncFileDisplay();syncPicked();refreshCoverOptions(true);syncEditorMonitor();$('#mediaLibrary').close()},!v.ready));
 }else{
 buttons.append(mediaButton('Pré-visualizar',()=>previewVideo({title:v.title,video_url:v.embedUrl}),!v.ready));
 buttons.append(mediaButton('Criar conteúdo',()=>{$('#mediaLibrary').close();edit(null);$('#contentForm').elements.kind.value='video';$('#contentForm').elements.title.value=String(v.title||'').slice(0,180);pickedMedia=v;syncPicked();syncEditor()},!v.ready));
 buttons.append(mediaButton('Eliminar ficheiro',async e=>{
 if(!confirm('Eliminar definitivamente este ficheiro do Bunny Stream? Não pode ser recuperado.'))return;
 const b=e.currentTarget;b.disabled=true;
 try{await videoApi({action:'delete_orphan',videoId:v.videoId,confirm:v.videoId});toast('Ficheiro eliminado.');await loadMedia()}catch(err){toast(err.message);b.disabled=false}
 },!!linked.length||![4,5,6,8].includes(v.status)));
 }
 row.append(info,buttons);root.append(row);
 }
 if(!records.length)root.append(el('p','empty-state','Nenhum vídeo encontrado.'));
 $('#mediaPrev').disabled=mediaPage<=1;$('#mediaNext').disabled=mediaPage*25>=mediaTotal;
 if(mediaMode==='browse'){
 try{const stats=await videoApi({action:'statistics'});const values=stats.viewsChart;const sum=values&&typeof values==='object'?Object.values(values).reduce((s,x)=>s+(Number(x)||0),0):null;$('#mediaStats').textContent=sum===null?'Estatísticas ainda indisponíveis.':'Visualizações nos últimos 30 dias: '+sum.toLocaleString('pt-PT')}catch{$('#mediaStats').textContent='Estatísticas ainda indisponíveis.'}
 }
 }catch(e){root.replaceChildren(el('p','empty-state',e.message+' Verifique a versão da API no servidor.'))}finally{mediaBusy=false}
}
$('#mediaNav').onclick=()=>openLibrary('browse');
$('#pickExisting').onclick=()=>{if(!saving)openLibrary('pick')};
$('#clearPicked').onclick=()=>{if(!saving){pickedMedia=null;syncPicked()}};
$('#mediaClose').onclick=()=>$('#mediaLibrary').close();
$('#mediaSearchButton').onclick=()=>{if(!mediaBusy){mediaPage=1;void loadMedia()}};
$('#mediaSearch').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#mediaSearchButton').click()}};
$('#mediaRefresh').onclick=()=>void loadMedia();
$('#mediaPrev').onclick=()=>{if(!mediaBusy&&mediaPage>1){mediaPage--;void loadMedia()}};
$('#mediaNext').onclick=()=>{if(!mediaBusy&&mediaPage*25<mediaTotal){mediaPage++;void loadMedia()}};


function coverVideo(){const f=$('#contentForm');if(f.elements.kind.value==='live'||f.elements.videoFile.files[0])return null;return pickedMedia?.embedUrl||items.find(x=>x.id===editing&&x.kind!=='live')?.video_url||null}
function updateCoverSelection(){const auto=BTVCovers.automatic(coverVideo());$('#coverAuto').setAttribute('aria-pressed',String(!coverChoice||coverChoice===auto));$('#coverOptions').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.url===coverChoice)))}
function refreshCoverOptions(force=false){if(saving)return;
 const f=$('#contentForm'),panel=$('#videoCovers'),root=$('#coverOptions'),note=$('#coverStatus'),autoButton=$('#coverAuto');
 const visible=f.elements.kind.value!=='live';panel.hidden=!visible;
 const v=coverVideo(),source=BTVCovers.id(v);
 if(source!==coverSource){
  coverEpoch++;coverSource=source;coverAttempts=0;coverRetry=false;
  const old=items.find(x=>x.id===editing);
  coverChoice=old?.video_url===v?BTVCovers.selected(v,old.thumbnail_url):null;
  root.replaceChildren();
 }
 if(!visible||demo||!source){
  coverEpoch++;root.replaceChildren();autoButton.hidden=true;$('#coverRefresh').hidden=true;
  note.textContent=!visible?'':demo?'As capas serão extraídas do vídeo no modo real.':f.elements.videoFile.files[0]?'As três sugestões aparecem automaticamente após o carregamento e processamento.':'Associe um vídeo Bunny Stream para obter as sugestões de capa.';
  return
 }
 if(!force&&root.children.length)return;
 const epoch=++coverEpoch;coverAttempts++;coverLast=Date.now();coverRetry=false;
 root.replaceChildren();autoButton.hidden=false;$('#coverRefresh').hidden=false;
 note.textContent='A procurar imagens do próprio vídeo…';
 const urls=BTVCovers.candidates(v);let remaining=urls.length,success=0;
 function finished(ok){if(epoch!==coverEpoch)return;remaining--;if(ok)success++;if(!remaining){coverRetry=success<3;note.textContent=success===3?'Seleccione uma das três imagens ou mantenha a capa automática.':success?'Existem '+success+' sugestões disponíveis. Actualize após o processamento para obter as restantes.':'As imagens ainda não estão disponíveis. Aguarde o processamento ou actualize.'}}
 urls.forEach((url,i)=>{
  const b=document.createElement('button');b.type='button';b.className='cover-option';b.dataset.url=url;b.disabled=true;b.setAttribute('aria-pressed','false');
  const img=document.createElement('img');img.alt='Imagem '+(i+1)+' do vídeo';img.referrerPolicy='strict-origin-when-cross-origin';
  const label=document.createElement('span');label.textContent='Opção '+(i+1);b.append(img,label);
  b.onclick=()=>{if(saving||epoch!==coverEpoch)return;coverChoice=url;updateCoverSelection()};
  img.onload=()=>{if(epoch!==coverEpoch)return;b.disabled=false;finished(true);updateCoverSelection()};
  img.onerror=()=>{if(epoch!==coverEpoch)return;img.remove();label.textContent='Opção '+(i+1)+' indisponível';finished(false)};
  root.append(b);img.src=url;
 });
 updateCoverSelection();
}
$('#coverAuto').onclick=()=>{if(!saving){coverChoice=BTVCovers.automatic(coverVideo());updateCoverSelection()}};
$('#coverRefresh').onclick=()=>{if(!saving)refreshCoverOptions(true)};
setInterval(()=>{if($('#editor').open&&!saving&&coverRetry&&coverAttempts<8&&Date.now()-coverLast>=30000)refreshCoverOptions(true)},30000);
$('#editor').addEventListener('close',()=>{if($('#editor').open)return;autoUploadFailed=false;resetProgress();editorCheckedId=null;coverEpoch++;coverSource=null;coverChoice=null;coverRetry=false;$('#coverOptions').replaceChildren()});

$('#demoEnter').onclick=enterDemo;
if(!cfg?.url||!cfg?.anonKey||!window.supabase){show('#configNotice',true);$('#login').querySelector('button').disabled=true;if(new URLSearchParams(location.search).get('demo')==='1')enterDemo();return}db=window.supabase.createClient(cfg.url,cfg.anonKey);db.auth.onAuthStateChange(()=>setTimeout(refresh,0));refresh()})();