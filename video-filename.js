/* Filename-based suggestions only; never infer episode number from a date. */
(()=>{'use strict';
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function infer(name,programs){
 const raw=String(name||'').replace(/\.[a-z0-9]{2,5}$/i,'').trim();
 const clean=raw.replace(/(\d{2})[:.](\d{2})[:.](\d{4})(?!\d)/g,'$1/$2/$3').replace(/[_]+/g,' ').replace(/\s*\|+\s*/g,' — ').replace(/\s+-\s+(?=feira\b)/gi,'-').replace(/\s+/g,' ').trim();
 const norm=fold(raw),compact=norm.replace(/ /g,'');
 const program=[...programs].sort((a,b)=>b.length-a.length).find(p=>{const n=fold(p);return (' '+norm+' ').includes(' '+n+' ')||compact.startsWith(n.replace(/ /g,''))})||null;
 const match=norm.match(/(?:^| )(?:episodio|episode|ep) *0*(\d{1,6})(?!\d)(?: |$)/);
 const ep=match?Number(match[1]):null;
 return {title:(clean||'Novo vídeo').slice(0,180),program,episode:ep>0?ep:null};
}
window.BTVFilename=Object.freeze({infer});
})();