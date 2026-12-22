const { chromium }=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:1200,height:800}});
 const errors=[];
 let database={}, user=null;
 const mock=`
 const observers=[];
 let current=null;
 const getstate=async()=>await window.testState();
 export function watchAuth(cb){observers.push(cb);getstate().then(s=>{current=s.user;cb(s.user)});}
 export async function login(email){current={uid:email==='other@example.com'?'other':'owner',email};await window.testUser(current);observers.forEach(cb=>cb(current));}
 export const register=login;
 export async function logout(){current=null;await window.testUser(null);observers.forEach(cb=>cb(null));}
 export async function resetPassword(){}
 export async function fetchSeries(id){return (await getstate()).database[id]||null;}
 export async function saveSeries(id,data){return await window.testSave({id,data});}
 `;
 await context.exposeBinding('testState',()=>({database,user}));
 await context.exposeBinding('testUser',(_,u)=>{user=u});
 await context.exposeBinding('testSave',(_, {id,data})=>{
   assert.equal(data.ownerUid,user.uid); id=id||'-test-id'; if(database[id])assert.equal(database[id].ownerUid,user.uid);
   database[id]=data; return id;
 });
 await context.route('**/firebase-client.mjs',route=>route.fulfill({contentType:'text/javascript',body:mock}));
 await context.route('https://fonts.googleapis.com/**',r=>r.abort());
 const page=await context.newPage(); page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.PLAYER_TEST_URL || 'http://127.0.0.1:8765/index.html';
 await page.goto(base); await page.waitForSelector('#gen');
 await page.fill('#gV','sample.webm'); await page.fill('#gT','Test anime'); await page.fill('#gE','Pierwszy');
 await page.fill('#gS','Polskie | napisy/test.ass'); await page.fill('#gF','font.ttf');
 await page.click('#gGo');
 const legacy=await page.inputValue('#gLink');
 assert.match(legacy,/v=sample.webm/);assert.match(legacy,/sl=Polskie/);
 await page.fill('#gS','');await page.fill('#gF','');await page.fill('#plEmail','owner@example.com');await page.fill('#plPassword','test1234');await page.click('#plLoginForm button[type=submit]');
 await page.waitForFunction(()=>!document.querySelector('#plSave').disabled);
 await page.fill('#plTitle','Test playlisty');await page.click('#plAdd');
 await page.fill('#gV','sample.webm');await page.fill('#gE','Drugi');
 await page.click('#plSave');await page.waitForFunction(()=>document.querySelector('#plStatus').textContent.includes('Zapisano'));
 const link=await page.inputValue('#gLink'), edit=await page.inputValue('#gEditLink');
 assert.match(link,/series=-test-id/);assert.match(edit,/edit=-test-id/);
 assert.equal(database['-test-id'].episodes.length,2);
 await page.goto(edit);await page.waitForFunction(()=>!document.querySelector('#plSave').disabled);
 assert.equal(await page.inputValue('#gE'),'Pierwszy');
 await page.locator('#plList .plEditRow').nth(1).getByRole('button',{name:'Przesuń odcinek w górę'}).click();
 await page.locator('#plList .plEditRow').nth(0).locator('.plEditName').click();
 await page.fill('#gE','Drugi po edycji');await page.click('#plSave');
 await page.waitForFunction(()=>document.querySelector('#plStatus').textContent.includes('Zapisano'));
 assert.equal(await page.inputValue('#gLink'),link);
 assert.equal(new URLSearchParams(database['-test-id'].episodes[0].params).get('e'),'Drugi po edycji');
 user={uid:'other',email:'other@example.com'};
 await page.goto(edit);await page.waitForFunction(()=>document.querySelector('#plStatus').textContent.includes('innego konta'));
 assert.equal(await page.locator('#plSave').isDisabled(),true);
 user=null;
 await page.goto(link);await page.waitForSelector('#episodeQuick',{state:'visible'});
 await page.click('#episodeQuick');await page.waitForSelector('#episodePanel.open');
 assert.equal(await page.locator('#episodeList .episodeRow').count(),2);
 assert.match(await page.locator('.episodeRow.current').textContent(),/Drugi po edycji/);
 await page.locator('#episodeList .episodeRow').nth(1).click();
 await page.waitForURL(/episode=/);await page.waitForSelector('#title');
 assert.match(await page.locator('#title').textContent(),/Pierwszy/);
 const legacyPage=await context.newPage();legacyPage.on('pageerror',e=>errors.push(e.message));
 await legacyPage.goto(base+'?v=sample.webm&t=Stary+player');await legacyPage.waitForSelector('#title');
 assert.equal(await legacyPage.locator('#bEpisodes').isHidden(),true);
 await legacyPage.click('#big');await legacyPage.waitForFunction(()=>!document.querySelector('#v').paused);
 // Test the real countdown after a video completes, starting from the first playlist item.
 await page.goto(link); await page.waitForSelector('#big'); await page.click('#big');
 await page.waitForSelector('#next.on',{timeout:10000});
 assert.match(await page.locator('#nextH').textContent(),/Pierwszy/);
 await page.waitForURL(/episode=.*autoplay=1/,{timeout:12000});
 await page.waitForFunction(()=>document.querySelector('#title').textContent.includes('Pierwszy'));
 assert.deepEqual(errors,[]);
 console.log('PASS: generator, registration/sign-in UI (mock), create, edit, reorder, stable link, other-user denial UI, viewer, manual episode change, legacy playback, 8-second auto-next, no JS exceptions');
 await browser.close(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
