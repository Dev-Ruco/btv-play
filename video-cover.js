/* BTV video posters: use video-specific Bunny frames, never programme artwork. */
(()=>{'use strict';
const cdn='https://vz-8d9cbe98-d49.b-cdn.net';
function id(value){try{const u=new URL(value);return u.protocol==='https:'&&['iframe.mediadelivery.net','player.mediadelivery.net'].includes(u.hostname)?u.pathname.match(/^\/embed\/827593\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})\/?$/i)?.[1]?.toLowerCase()||null:null}catch{return null}}
function base(video){const k=id(video);return k?cdn+'/'+k+'/':null}
function automatic(video){const b=base(video);return b?b+'thumbnail.jpg':null}
function candidates(video){const b=base(video);return b?[1,2,3].map(n=>b+'thumbnail_'+n+'.jpg'):[]}
function selected(video,stored){const allowed=[automatic(video),...candidates(video)];return stored&&allowed.includes(stored)?stored:null}
function poster(o){if(!o)return null;const v=o.video_url;return id(v)?selected(v,o.thumbnail_url)||automatic(v):o.thumbnail_url||null}
window.BTVCovers=Object.freeze({id,automatic,candidates,selected,poster});
})();