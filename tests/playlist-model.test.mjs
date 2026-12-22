import {test} from 'node:test';
import assert from 'node:assert/strict';
import { normalizeParams, readSeries, episodeName, playerLink, embedCode, nextEpisodeIndex, safeUrl } from '../playlist-model.mjs';
const base=new URL('https://example.test/Player/');
const page=new URL('https://example.test/Player/?v=old.mp4');
const episode=(id, title)=>({id,params:new URLSearchParams({v:'ep.mp4',e:title,p:'thumb.jpg'}).toString()});
test('retains the original playback parameters including repeated subtitles and fonts',()=>{
 const raw=new URLSearchParams('v=video.mp4&s=pl.ass&s=en.ass&sl=Polski&sl=English&f=font.ttf&op=1%3A30-3%3A00&ed=20-30&o=-1&c=f0f&c2=123456&autoplay=1&notitle=1&next=next.html&t=Anime&e=Episode&p=pic.jpg');
 const p=normalizeParams(raw,base,{strict:true});
 assert.deepEqual(p.getAll('s'),['pl.ass','en.ass']);
 assert.deepEqual(p.getAll('sl'),['Polski','English']);
 for(const [key,value] of raw) if(key!=='s'&&key!=='sl') assert.equal(p.get(key),value);
});
test('URL serialization blocks script/data protocols and credential-bearing URLs for stored content',()=>{
 for(const value of ['javascript:alert(1)','data:text/html,test','https://user:pass@example.com/']) {
  assert.equal(safeUrl(value,base),'');
  assert.throws(()=>normalizeParams(new URLSearchParams({v:value}),base,{strict:true}));
 }
 assert.throws(()=>normalizeParams('v=video.mp4&next=javascript%3Aalert(1)',base,{strict:true}));
 assert.equal(safeUrl('video.mp4',base),'https://example.test/Player/video.mp4');
});
test('playlist reads order, titles and stable episode identifiers',()=>{
 const a=episode('a','Pierwszy'),b=episode('b','Drugi');
 const read=readSeries({ownerUid:'owner',title:'Anime',episodes:[b,a]},base);
 assert.equal(episodeName(read.episodes[0],0),'Drugi');
 assert.equal(read.episodes[1].id,'a'); assert.equal(nextEpisodeIndex(0,read.episodes),1);
 assert.equal(nextEpisodeIndex(1,read.episodes),-1);
 assert.throws(()=>readSeries({ownerUid:'owner',title:'Test',episodes:[a,a]},base));
 assert.throws(()=>readSeries({ownerUid:'owner',title:'Test',episodes:{1:a}},base));
});
test('view URL depends only on stable player ID and never on editable metadata',()=>{
 const view=playerLink('series','-id',null,false,page.href);
 assert.equal(view,'https://example.test/Player/?series=-id');
 assert.equal(playerLink('edit','-id',null,false,page.href),'https://example.test/Player/?edit=-id');
 assert.equal(playerLink('series','-id','ep-2',true,page.href),'https://example.test/Player/?series=-id&episode=ep-2&autoplay=1');
 assert.match(embedCode(view),/allowfullscreen/);
});
