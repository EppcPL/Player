/** Shared serialization for the URL generator and saved playlists. */
export const MAX_EPISODES = 200;
export const MAX_PLAYLISTS = 50;
export const MAX_PARAMS = 24000;
const SINGLE = ['v','t','e','op','ed','next','p','o','c','c2','autoplay','notitle'];
const MULTI = ['s','sl','f'];
export const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id);
export function safeUrl(value, base = new URL('.', location.href)) {
  if (!value || typeof value !== 'string') return '';
  try { const url = new URL(value.trim(), base); return /^(https?:)$/.test(url.protocol) && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
export function normalizeParams(input, base, {strict = false} = {}) {
  const raw = new URLSearchParams(input), p = new URLSearchParams();
  for (const key of SINGLE) { const value = raw.get(key); if (!value) continue;
    if (['v','p','next'].includes(key) && !safeUrl(value, base)) { if (strict) throw new Error('Nieprawidłowy adres URL: ' + key); continue; } p.set(key,value); }
  const labels=raw.getAll('sl'); raw.getAll('s').forEach((value,i)=>{if(!safeUrl(value,base)){if(strict)throw new Error('Nieprawidłowy adres napisów.');return;}p.append('s',value);p.append('sl',labels[i]||'');});
  for(const value of raw.getAll('f')){if(!safeUrl(value,base)){if(strict)throw new Error('Nieprawidłowy adres fontu.');continue;}p.append('f',value);}
  if(!p.get('v'))throw new Error('Podaj prawidłowy link do wideo (HTTP/HTTPS lub ścieżkę względną).');
  if(p.toString().length>MAX_PARAMS)throw new Error('Dane odcinka są zbyt długie.'); return p;
}
function readEpisodes(source,base) {
  const entries=Array.isArray(source)?source:Object.entries(source||{}).map(([,v])=>v);
  if(!entries.length||entries.length>MAX_EPISODES)throw new Error('Nieprawidłowa liczba odcinków.');
  const seen=new Set(); return entries.map(ep=>{if(!ep||!validId(ep.id)||seen.has(ep.id)||typeof ep.params!=='string'||ep.params.length>MAX_PARAMS)throw new Error('Nieprawidłowe dane odcinka.');seen.add(ep.id);return{id:ep.id,params:normalizeParams(ep.params,base).toString()};});
}
export function readSeries(data,base) {
  if(!data||!validId(data.ownerUid))throw new Error('Nie znaleziono playera lub jego dane są nieprawidłowe.');
  const source=Array.isArray(data.playlists)?data.playlists:[{id:'default',title:data.title,episodes:data.episodes}];
  if(!source.length||source.length>MAX_PLAYLISTS)throw new Error('Nieprawidłowa liczba playlist.');
  const seen=new Set(); const playlists=source.map((pl,i)=>{if(!pl||!validId(pl.id)||seen.has(pl.id)||typeof pl.title!=='string')throw new Error('Nieprawidłowe dane playlisty.');seen.add(pl.id);return{id:pl.id,title:pl.title,episodes:readEpisodes(pl.episodes,base)};});
  return {ownerUid:data.ownerUid,playlists,title:playlists[0].title,episodes:playlists[0].episodes};
}
export function playerLink(kind,id,episodeId,autoplay=false,page=location.href,playlistId='') {
  const url=new URL(page);url.search='';url.hash='';url.searchParams.set(kind,id);if(playlistId)url.searchParams.set('playlist',playlistId);if(episodeId)url.searchParams.set('episode',episodeId);if(autoplay)url.searchParams.set('autoplay','1');return url.href;
}
export function episodeName(ep,i){const p=new URLSearchParams(ep.params);return p.get('e')||p.get('t')||'Odcinek '+(i+1);}
export function embedCode(link){const escaped=link.replace(/&/g,'&amp;').replace(/"/g,'&quot;');return `<iframe src="${escaped}" width="800" height="450" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="max-width:100%;aspect-ratio:16/9;height:auto;border-radius:12px"></iframe>`;}
export function nextEpisodeIndex(index,episodes){return index+1<episodes.length?index+1:-1;}
