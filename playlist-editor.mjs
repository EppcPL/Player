import { MAX_EPISODES, MAX_PLAYLISTS, validId, normalizeParams, readSeries, playerLink, episodeName, embedCode } from './playlist-model.mjs';
const $ = s => document.querySelector(s);
const fieldMap = {v:'gV',t:'gT',e:'gE',op:'gOp',ed:'gEd',next:'gN',p:'gP',o:'gO'};
const fields = [...Object.values(fieldMap),'gS','gF','gC','gAuto','gNoTitle'];
const lines = id => $('#'+id).value.split('\n').map(s=>s.trim()).filter(Boolean);
export function formParams() {
  const p = new URLSearchParams();
  for (const [k,id] of Object.entries(fieldMap)) {
    const value = $('#'+id).value.trim();
    if (value) p.set(k,['op','ed'].includes(k) ? value.replace(/\s/g,'') : value);
  }
  for(const line of lines('gS')) {
    const i=line.indexOf(' | ');
    p.append('s',i>0?line.slice(i+3).trim():line); p.append('sl',i>0?line.slice(0,i).trim():'');
  }
  for(const f of lines('gF')) p.append('f',f);
  const c=$('#gC').value.split(/[,\s]+/).map(x=>x.replace(/[^0-9a-f]/gi,'')).filter(Boolean);
  if(c[0]) p.set('c',c[0]); if(c[1]) p.set('c2',c[1]);
  if($('#gAuto').checked) p.set('autoplay','1');
  if($('#gNoTitle').checked) p.set('notitle','1');
  return p;
}
function loadForm(params) {
  const p = new URLSearchParams(params);
  Object.entries(fieldMap).forEach(([k,id])=>$('#'+id).value=p.get(k)||'');
  const labels=p.getAll('sl');
  $('#gS').value=p.getAll('s').map((s,i)=>labels[i]?labels[i]+' | '+s:s).join('\n');
  $('#gF').value=p.getAll('f').join('\n');
  $('#gC').value=[p.get('c'),p.get('c2')].filter(Boolean).join(', ');
  $('#gAuto').checked=p.get('autoplay')==='1'; $('#gNoTitle').checked=p.get('notitle')==='1';
  $('#gC').dispatchEvent(new Event('input'));
}
function output(link, editLink) {
  $('#gLink').value=link; $('#gCode').value=embedCode(link); $('#gPrev').src=link;
  $('#gOut').hidden=false;
  $('#gEditRow').hidden=!editLink; $('#gEditLink').value=editLink||'';
  $('#gOut').scrollIntoView({behavior:'smooth',block:'start'});
}
function playlistOutput(seriesId, playlists, activeId, editLink, startId='') {
  const select=$('#gStart'), pick=$('#gPlaylistStart');
  pick.replaceChildren(...playlists.map(pl=>new Option(pl.title||'Playlista',pl.id))); pick.value=activeId; pick.hidden=false;
  const updateEpisodes=()=>{const pl=playlists.find(x=>x.id===pick.value)||playlists[0];select.replaceChildren(new Option('Pierwszy odcinek',''));pl.episodes.forEach((ep,i)=>select.add(new Option((i+1)+'. '+episodeName(ep,i),ep.id)));select.value=startId;};
  updateEpisodes(); select.hidden=false;
  const update=()=>{const link=playerLink('series',seriesId,select.value||null,false,location.href,pick.value);$('#gLink').value=link;$('#gCode').value=embedCode(link);$('#gPrev').src=link;};
  pick.onchange=()=>{startId='';updateEpisodes();update();};
  select.onchange=update;
  output(playerLink('series',seriesId,select.value||null,false,location.href,pick.value),editLink);
}
async function copyField(id, button) {
  try {
    await navigator.clipboard.writeText($('#'+id).value);
    const old=button.textContent; button.textContent='Skopiowano'; setTimeout(()=>button.textContent=old,1400);
  } catch { $('#'+id).focus(); $('#'+id).select(); }
}
export function initEditor(query, backendPromise = import('./firebase-client.mjs')) {
  const editId=query.get('edit');
  let backend, user, seriesId=editId, playlists=[], active=0, episodes=[], selected=0, allowed=!editId, busy=false, loadingEdit=!!editId, authReady=false, dirty=false;
  const status=(msg,err=false)=>{ for(const selector of ['#plStatus','#plSaveStatus']) { $(selector).textContent=msg; $(selector).classList.toggle('error',err); } };
  const id=()=>crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const newEpisode=()=>({id:id(),params:''});
  playlists=[{id:id(),title:'Playlista 1',episodes:[newEpisode()]}]; episodes=playlists[0].episodes;
  if(query.get('import')==='1') { loadForm(query); dirty=true; }
  function stash() { if (allowed && episodes[selected]) episodes[selected].params=formParams().toString(); playlists[active].title=$('#plTitle').value; }
  function syncPlaylists(){ const s=$('#plSelect'); if(!s)return; s.replaceChildren(...playlists.map((p,i)=>new Option(p.title||'Playlista '+(i+1),String(i))));s.value=String(active); }
  function switchPlaylist(i){stash();active=i;episodes=playlists[i].episodes;selected=0;$('#plTitle').value=playlists[i].title;loadForm(episodes[0].params);syncPlaylists();render(); }
  function choose(i) { stash(); selected=i; loadForm(episodes[i].params); render(); }
  function move(i,delta) {
    stash();
    const j=i+delta; if(j<0||j>=episodes.length) return;
    const active=episodes[selected].id;
    [episodes[i],episodes[j]]=[episodes[j],episodes[i]];
    selected=episodes.findIndex(e=>e.id===active); dirty=true; render();
  }
  function remove(i) {
    if(episodes.length===1)return;
    stash(); const active=episodes[selected].id; episodes.splice(i,1);
    selected=Math.max(0,episodes.findIndex(e=>e.id===active));
    if(active!==episodes[selected].id) loadForm(episodes[selected].params);
    dirty=true; render();
  }
  const action=(label,title,fn,disabled=false)=>{
    const b=document.createElement('button'); b.type='button'; b.className='plMini'; b.textContent=label; b.title=title; b.setAttribute('aria-label',title); b.disabled=disabled; b.onclick=fn; return b;
  };
  function render() {
    $('#plList').replaceChildren();
    episodes.forEach((ep,i)=>{
      const row=document.createElement('div'); row.className='plEditRow'+(i===selected?' selected':'');
      const name=document.createElement('button'); name.type='button'; name.className='plEditName';
      name.textContent=(i+1)+'. '+episodeName(ep,i); name.disabled=!allowed||busy; name.onclick=()=>choose(i);
      if(i===selected) name.setAttribute('aria-current','true');
      row.append(name,action('↑','Przesuń odcinek w górę',()=>move(i,-1),!allowed||busy||i===0),action('↓','Przesuń odcinek w dół',()=>move(i,1),!allowed||busy||i===episodes.length-1),action('×','Usuń odcinek z wersji roboczej',()=>remove(i),!allowed||busy||episodes.length===1));
      $('#plList').append(row);
    });
    $('#plAdd').disabled=!allowed||busy||episodes.length>=MAX_EPISODES;
    $('#plAddList').disabled=!allowed||busy||playlists.length>=MAX_PLAYLISTS;
    $('#plSelect').disabled=!allowed||busy;
    $('#plSave').disabled=!backend||!user||!allowed||busy||loadingEdit;
    $('#plSave').textContent=seriesId?'Zapisz zmiany':'Zapisz player i utwórz stałe linki';
    $('#plAccount').hidden=!user; $('#plLoginForm').hidden=!!user;
    $('#plAccountLabel').textContent=user?.email||'Zalogowano';
    $('#plTitle').disabled=!allowed||busy;
    fields.forEach(id=>$('#'+id).disabled=!allowed||busy);
    $('#gGo').disabled=!allowed||busy; $('#plLogout').disabled=busy;
    $('#plCurrent').textContent='Edytujesz odcinek '+(selected+1)+' z '+episodes.length;
    $('#plAuthActions').querySelectorAll('button').forEach(b=>b.disabled=!backend||!authReady||busy);
  }
  async function loadEdit() {
    if(!editId||!user||allowed||loadingEdit==='working') return;
    loadingEdit='working'; render();
    try {
      if(!validId(editId)) throw new Error('Nieprawidłowy link edycji.');
      const current=user.uid, result=readSeries(await backend.fetchSeries(editId));
      if(user?.uid!==current)return;
      if(result.ownerUid!==current) throw new Error('Ten player należy do innego konta. Nie masz uprawnień do edycji.');
      allowed=true; playlists=result.playlists; active=0; episodes=playlists[0].episodes; selected=0; $('#plTitle').value=playlists[0].title;syncPlaylists();
      loadForm(episodes[0].params);
      status('Wczytano player. Zapis zachowa dotychczasowy link.');
      const editLink=playerLink('edit',seriesId);
      playlistOutput(seriesId,playlists,playlists[active].id,editLink);
    } catch(e) { status(e.message||'Nie udało się wczytać playera.',true); }
    finally { loadingEdit=false; render(); }
  }
  $('#plSelect').onchange=()=>switchPlaylist(+$('#plSelect').value);
  $('#plAddList').onclick=()=>{stash();if(playlists.length>=MAX_PLAYLISTS)return;const pl={id:id(),title:'Playlista '+(playlists.length+1),episodes:[newEpisode()]};playlists.push(pl);active=playlists.length-1;episodes=pl.episodes;selected=0;$('#plTitle').value=pl.title;loadForm('');dirty=true;syncPlaylists();render();};
  $('#plAdd').onclick=()=>{ stash(); episodes.push(newEpisode()); selected=episodes.length-1; loadForm(''); dirty=true; render(); $('#gV').focus(); };
  fields.forEach(id=>$('#'+id).addEventListener('input',()=>{ if(allowed){stash();dirty=true;render();} }));
  $('#plTitle').oninput=()=>{if(allowed)dirty=true;};
  $('#plSave').onclick=async()=>{
    if(!allowed||!user||busy||!backend)return;
    stash();
    try {
      const data={ownerUid:user.uid,playlists:playlists.map((pl,pi)=>{const title=pl.title.trim()||'Playlista '+(pi+1);if(title.length>200)throw new Error('Nazwa playlisty może mieć maksymalnie 200 znaków.');return{id:pl.id,title,episodes:pl.episodes.map((ep,i)=>{try{return{id:ep.id,params:normalizeParams(ep.params,undefined,{strict:true}).toString()};}catch(e){throw new Error('Playlista '+(pi+1)+', odcinek '+(i+1)+': '+e.message);}})};})};
      busy=true; render(); status('Zapisywanie…');
      seriesId=await backend.saveSeries(seriesId,data); playlists=data.playlists;episodes=playlists[active].episodes; dirty=false;
      const editLink=playerLink('edit',seriesId);
      history.replaceState(null,'',editLink);
      playlistOutput(seriesId,playlists,playlists[active].id,editLink);
      status('Zapisano. Link do oglądania jest stały.');
    } catch(e) { status('Nie zapisano: '+(e.message||e),true); }
    finally {busy=false;render();}
  };
  const authAction=async mode=>{
    if(!backend||busy)return;
    const email=$('#plEmail').value.trim(), password=$('#plPassword').value;
    if(!email||!$('#plEmail').validity.valid|| (mode!=='reset'&&!password)){status('Podaj poprawny e-mail i hasło.',true);return;}
    busy=true; render();
    try {
      if(mode==='register') await backend.register(email,password);
      else if(mode==='login') await backend.login(email,password);
      else {await backend.resetPassword(email);status('Jeśli konto istnieje, otrzymasz wiadomość z resetem hasła.');}
      $('#plPassword').value='';
    } catch(e){const messages={'auth/invalid-credential':'Niepoprawny e-mail lub hasło.','auth/email-already-in-use':'Konto z tym adresem już istnieje.','auth/weak-password':'Hasło musi mieć co najmniej 6 znaków.','auth/invalid-email':'Niepoprawny adres e-mail.','auth/network-request-failed':'Brak połączenia z Firebase.','auth/too-many-requests':'Za dużo prób. Spróbuj ponownie później.'};status(messages[e.code]||('Operacja nie powiodła się: '+(e.code||e.message)),true);}
    finally{busy=false;render();}
  };
  $('#plLoginForm').onsubmit=e=>{e.preventDefault();authAction('login');};
  $('#plRegister').onclick=()=>authAction('register');
  $('#plReset').onclick=()=>authAction('reset');
  $('#plLogout').onclick=async()=>{if(dirty&&!confirm('Wylogować się bez zapisania zmian?'))return;try{await backend.logout();}catch(e){status(e.message,true);}};
  $('#gCopyEdit').onclick=e=>copyField('gEditLink',e.currentTarget);
  $('#gOpenEdit').onclick=()=>location.assign($('#gEditLink').value);
  // Preserve the original URL-based generator without a Firebase account.
  $('#gStart').hidden=true;
  $('#gGo').onclick=()=>{try{
    const p=normalizeParams(formParams(),undefined,{strict:true}), url=new URL(location.href);
    url.search=p.toString(); url.hash='';
    output(url.href,null); status('Utworzono tradycyjny link. Aby mieć edytowalny player, zapisz playlistę.');
  }catch(e){status(e.message,true);$('#gV').focus();}};
  $('#gCopy').onclick=e=>copyField('gCode',e.currentTarget); $('#gCopyL').onclick=e=>copyField('gLink',e.currentTarget);
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
  render();
  backendPromise.then(api=>{
    backend=api;
    api.watchAuth(async current=>{
      authReady=true;
      const previous=user?.uid; user=current;
      if(seriesId&&previous&&previous!==current?.uid) { allowed=false; dirty=false; location.assign(playerLink('edit',seriesId)); return; }
      if(!current) status(editId?'Zaloguj się na konto właściciela, aby edytować.':'Zaloguj się lub utwórz konto, aby zapisać player.');
      else if(editId&&!allowed) await loadEdit();
      else status('Zalogowano. Możesz zapisać playlistę.');
      render();
    });
  }).catch(()=>{status('Firebase niedostępny. Tradycyjny generator nadal działa.',true);render();});
}
