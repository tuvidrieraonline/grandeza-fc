const { chromium, webkit }=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const server=spawn('python3',['-m','http.server','4173'],{stdio:'ignore'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{await delay(1200);
 for (const [engine,viewport] of [[chromium,{width:1440,height:1000}],[webkit,{width:390,height:844}]]){
  const browser=await engine.launch({headless:true});
  try{
   const page=await browser.newPage({viewport,isMobile:engine===webkit,hasTouch:engine===webkit});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.TARGET_URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>typeof clubs!=='undefined'&&clubs.length===543&&clubs.every(c=>c.historyData),{timeout:20000});
   const result=await page.evaluate(()=>{
    const check=(v,msg)=>{if(!v)throw new Error(msg)};
    check(C.length===5&&C.every(([k])=>['world','continental','leagueTitles','nationalCups','other'].includes(k)),'Historical criteria only');
    check(document.querySelector('nav button').dataset.tab==='globe','Globe first');
    check(document.querySelector('#globe').classList.contains('active'),'Globe is initial tab');
    const pen=get('Uruguay:Peñarol'),real=get('España:Real Madrid'),boca=get('Argentina:Boca Juniors');
    check(pen.stats.world>=3&&pen.stats.continental>=5&&pen.stats.leagueTitles>=53,'Penarol lifetime honours');
    check(real.stats.world>=9&&real.stats.continental>=15&&real.stats.leagueTitles>=36,'Real Madrid lifetime honours');
    check(pen.historyData.founded?.year===1891,'Penarol foundation');
    check(clubs.some(c=>c.name==='Estudiantes de La Plata'&&c.stats.continental>=4),'Estudiantes identity');
    check(clubs.some(c=>c.name==='Pumas UNAM'&&c.stats.continental>=3),'Pumas identity');
    check(get('Francia:AJ Auxerre').stats.leagueTitles>=1&&get('Francia:AJ Auxerre').stats.nationalCups>=4,'Auxerre identity');
    check(get('Egipto:Al-Ittihad Al-Sakndary').stats.nationalCups>=6,'Ittihad identity');
    const base=calc(pen,boca).score;const clone=structuredClone(pen);for(const k of ['played','won','drawn','lost','goalsFor','goalsAgainst','points','recent'])clone.stats[k]=999999;clone.profileData={stats:{played:1,points:3}};
    check(calc(clone,boca).score===base,'Last season must not affect historical score');
    let comparisons=0;
    for(const x of clubs)for(const y of clubs){if(x===y)continue;const r=calc(x,y),s=calc(y,x);check(r.score!==null&&r.score>=0&&r.score<=100,'Comparable history '+x.id+' / '+y.id);check(Math.abs(r.score+s.score-100)<1e-7,'Symmetry');comparisons++}
    for(const c of clubs){const html=historicalProfile(c);check(html.includes('Toda su trayectoria'),'Lifetime profile '+c.id);check(!/data-edit|contenteditable|Guardar cambios/.test(html),'View only '+c.id)}
    showClub(pen.id);
    return {records:clubs.length,comparisons,pen:pen.stats,real:real.stats,foundations:clubs.filter(c=>c.historyData.founded).length,sources:HISTORICAL_PROFILES.sources.length};
   });
   await page.locator('#modalContent .historical-birth').waitFor();
   assert.match(await page.locator('#modalContent').innerText(),/1891/);
   assert.equal(await page.locator('#modalContent .season-appendix').getAttribute('open'),null);
   await page.locator('#closeModal').click();
   await page.locator('nav button[data-tab="duel"]').click();
   await page.waitForFunction(()=>document.querySelector('#facts').innerText.includes('Desde su fundación'));
   assert.equal(await page.locator('#facts .season-appendix').getAttribute('open'),null);
   await page.locator('[data-preset="world"]').click();
   assert.equal(await page.locator('#w0').inputValue(),'100');
   await page.reload({waitUntil:'domcontentloaded'});
   assert.equal(await page.evaluate(()=>weights[0]),100);
   await page.locator('nav button[data-tab="ranking"]').click();
   assert.match(await page.locator('#rankHead').innerText(),/Ligas/i);
   assert.equal(await page.locator('#rankRows tr').count(),543);
   await page.locator('#rankSearch').fill('Peñarol');
   assert.equal(await page.locator('#rankRows tr').count(),1);
   await page.locator('nav button[data-tab="catalog"]').click();
   await page.locator('#catalogSearch').fill('Real Madrid');
   assert.match(await page.locator('#clubList').innerText(),/Real Madrid/);
   await page.locator('#clubList [data-view]').first().click();
   assert.match(await page.locator('#modalContent').innerText(),/Toda su trayectoria/);
   assert.equal(await page.locator('#modalContent input:not([readonly]),#modalContent [contenteditable="true"]').count(),0);
   await page.screenshot({path:'history-'+engine.name()+'.png',fullPage:true});
   assert.deepEqual(errors,[]);
   console.log('UI_TEST_OK',engine.name(),viewport,JSON.stringify(result));
  }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.kill());
