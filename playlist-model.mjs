/** Shared serialization for the original URL generator and saved playlists. */
export const MAX_EPISODES = 200;
export const MAX_PARAMS = 24000;
const SINGLE = ['v','t','e','op','ed','next','p','o','c','c2','autoplay','notitle'];
const MULTI = ['s','sl','f'];
export const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(id);
export function safeUrl(value, base = new URL('.', location.href)) {
  if (!value || typeof value !== 'string') return '';
  try {
    const url = new URL(value.trim(), base);
    return /^(https?:)$/.test(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
export function normalizeParams(input, base, {strict = false} = {}) {
  const raw = new URLSearchParams(input), p = new URLSearchParams();
  for (const key of SINGLE) {
    const value = raw.get(key);
    if (!value) continue;
    if (['v','p','next'].includes(key) && !safeUrl(value, base)) {
      if (strict) throw new Error('Nieprawidłowy adres URL: ' + key);
      continue;
    }
    p.set(key, value);
  }
  const labels = raw.getAll('sl');
  raw.getAll('s').forEach((value,i) => {
    if (!safeUrl(value,base)) { if (strict) throw new Error('Nieprawidłowy adres napisów.'); return; }
    p.append('s',value); p.append('sl',labels[i] || '');
  });
  for (const value of raw.getAll('f')) {
    if (!safeUrl(value,base)) { if (strict) throw new Error('Nieprawidłowy adres fontu.'); continue; }
    p.append('f',value);
  }
  if (!p.get('v')) throw new Error('Podaj prawidłowy link do wideo (HTTP/HTTPS lub ścieżkę względną).');
  if (p.toString().length > MAX_PARAMS) throw new Error('Dane odcinka są zbyt długie.');
  return p;
}
export function readSeries(data, base) {
  if (!data || !validId(data.ownerUid) || typeof data.title !== 'string' || !data.episodes || typeof data.episodes !== 'object') throw new Error('Nie znaleziono playera lub jego dane są nieprawidłowe.');
  const entries = Object.entries(data.episodes);
  if (!entries.length || entries.length > MAX_EPISODES) throw new Error('Nieprawidłowa liczba odcinków.');
  if (entries.some(([key],i) => key !== String(i))) throw new Error('Nieprawidłowa kolejność playlisty.');
  const seen = new Set();
  const episodes = entries.map(([,ep]) => {
    if (!ep || !validId(ep.id) || seen.has(ep.id) || typeof ep.params !== 'string' || ep.params.length > MAX_PARAMS) throw new Error('Nieprawidłowe dane odcinka.');
    seen.add(ep.id);
    return {id:ep.id, params:normalizeParams(ep.params,base).toString()};
  });
  return {ownerUid:data.ownerUid,title:data.title,episodes};
}
export function playerLink(kind, id, episodeId, autoplay = false, page = location.href) {
  const url = new URL(page);
  url.search = ''; url.hash = '';
  url.searchParams.set(kind, id);
  if (episodeId) url.searchParams.set('episode',episodeId);
  if (autoplay) url.searchParams.set('autoplay','1');
  return url.href;
}
export function episodeName(ep, i) {
  const p = new URLSearchParams(ep.params);
  return p.get('e') || p.get('t') || 'Odcinek ' + (i+1);
}
export function embedCode(link) {
  const escaped = link.replace(/&/g,'&amp;').replace(/"/g,'&quot;');
  return `<iframe src="${escaped}" width="800" height="450" frameborder="0" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen style="max-width:100%;aspect-ratio:16/9;height:auto;border-radius:12px"></iframe>`;
}
export function nextEpisodeIndex(index, episodes) { return index+1 < episodes.length ? index+1 : -1; }
