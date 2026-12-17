(() => {
 const key=s=>norm(s).replace(/[^a-z0-9]/g,'');
 const countries={ARG:'Argentina',URY:'Uruguay',BRA:'Brasil',CHL:'Chile',PRY:'Paraguay',COL:'Colombia',PER:'Perú',ECU:'Ecuador',BOL:'Bolivia',VEN:'Venezuela',ESP:'España',GBR:'Inglaterra',ITA:'Italia',DEU:'Alemania',FRA:'Francia',PRT:'Portugal',MEX:'México',USA:'Estados Unidos',CAN:'Canadá',JPN:'Japón',AUS:'Australia',NZL:'Nueva Zelanda',EGY:'Egipto',NGA:'Nigeria',COD:'RD Congo',DZA:'Argelia',ZAF:'Sudáfrica',SAU:'Arabia Saudita',KOR:'Corea del Sur',ARE:'Emiratos Árabes Unidos'};
 const aliases={URY:{Liverpool:'Liverpool FC Montevideo',Racing:'Racing Club de Montevideo','City Torque':'Montevideo City Torque',Cerro:'CA Cerro',Juventud:'CA Juventud'},ARG:{'Atlético Tucumán':'Club Atlético Tucumán',Banfield:'CA Banfield',Belgrano:'Belgrano de Córdoba'},CHL:{Everton:'CD Everton'},PRY:{'Guaraní':'Club Guaraní','Recoleta FC':'Deportivo Recoleta',Nacional:'Club Nacional','Sportivo 2 de Mayo':'2 de Mayo'},PER:{'CD Moquegua':'UCV Moquegua','FBC Melgar':'Melgar FC'}};
 const members={};
 for(const [code,r] of Object.entries(SEASONS_2027)){
   members[code]=[];
   for(const name of r.names.split('|')){
     const alt=aliases[code]?.[name];
     let c=clubs.find(c=>c.country===r.country && [name,alt].filter(Boolean).some(n=>key(n)===key(c.name)));
     if(!c){c={id:r.country+':'+name,name,country:r.country,league:r.league,conf:'CONMEBOL',season:'2027',stats:{},origin:'Nómina 2027 · '+r.source};clubs.push(c)}
     else if((c.origin||'').startsWith('Directorio')){c.league=r.league;c.season='2027'}
     members[code].push(c.id);
   }
 }
 hydrateProfiles();hydrateHistory();
 function codeOf(c){
   if(c.country==='Estados Unidos / Canadá')return ['CF Montréal','Toronto FC','Vancouver Whitecaps FC'].some(n=>key(n)===key(c.name))?'CAN':'USA';
   if(c.country==='Australia / Nueva Zelanda')return ['Auckland FC','Wellington Phoenix'].some(n=>key(n)===key(c.name))?'NZL':'AUS';
   return Object.keys(countries).find(k=>countries[k]===c.country);
 }
 const world=WORLD_DATA.filter(f=>f.id!=='FLK'&&!/malvinas|falkland/i.test(f.name||'')), byId=new Map(world.map(f=>[f.id,f]));
 const button=document.querySelector('nav [data-tab="globe"]');
 const section=$('globe');section.innerHTML=`

 <div class="globe-head"><div><span class="live-dot"></span> EL MUNDO JUEGA ACÁ</div><p>Un país. Una liga. Tu próximo duelo.</p></div>
 <div class="region-tabs" role="group" aria-label="Explorar continentes"></div>
 <div class="globe-layout"><div class="panel globe-stage">
 <div class="stage-top"><span class="stage-coordinates">FÚTBOL MUNDIAL / 01</span><label class="sr-only" for="globe-region">Continente</label><select id="globe-region"></select></div>
 <div class="planet-wrap"><canvas id="globe-renderer" aria-hidden="true"></canvas><div class="planet-orbit" aria-hidden="true"></div><div class="pitch-lines" aria-hidden="true"><i></i></div><div class="planet-halo" aria-hidden="true"></div>
 <canvas id="globe-canvas" tabindex="0" aria-label="Globo interactivo. Usá las flechas para girar o elegí un país en la lista."></canvas>
 <div class="planet-caption"><span class="live-dot"></span><span id="globe-hover">Uruguay</span></div></div>
 <div class="stage-tools"><span>ARRASTRÁ · GIRÁ · EXPLORÁ</span><div class="row"><button class="btn" id="globe-minus" aria-label="Alejar">−</button><span id="globe-zoom">100%</span><button class="btn" id="globe-plus" aria-label="Acercar">+</button><button class="btn ghost" id="globe-reset" aria-label="Restablecer globo">↺</button><button class="btn ghost" id="globe-motion" aria-label="Pausar giro automático" aria-pressed="true">Ⅱ</button></div></div>
 <div class="country-shortcuts" aria-label="Países destacados"></div></div>
 <div class="panel country-panel"><div class="country-eyebrow">TU DESTINO FUTBOLERO</div><label class="sr-only" for="globe-country">País o territorio</label><select id="globe-country"></select><h3 id="globe-country-name"></h3>
 <label for="globe-league">Liga y temporada</label><select id="globe-league"></select><details class="roster-info"><summary id="globe-roster-summary">Ver nómina</summary><div id="globe-status" class="info"></div></details>
 <div class="club-search"><span aria-hidden="true">⌕</span><input id="globe-search" type="search" placeholder="Encontrá tu club" aria-label="Buscar club en esta liga" autocomplete="off"><span id="globe-count"></span></div>
 <div class="club-help"><span>ELEGÍ LOS CLUBES</span><span>A / B</span></div><div id="globe-clubs"></div></div></div>
 <section class="panel globe-pair" aria-label="Evaluación del duelo"><div class="duel-caption"><span class="live-dot"></span> TU DUELO <span class="duel-caption-line"></span><button class="linkbtn" id="globe-swap" aria-label="Intercambiar equipos del globo">⇄</button></div><div id="globe-pair-text" aria-live="polite"></div><button class="btn primary" id="globe-duel">VER DUELO <span aria-hidden="true">↗</span></button></section>`;

 const el=id=>$('globe-'+id), canvas=el('canvas'),ctx=canvas.getContext('2d',{alpha:true});
 const regions={'América del Sur':'South America','América del Norte':'North America',Europa:'Europe','África':'Africa',Asia:'Asia','Oceanía':'Oceania'};
 const display=f=>countries[f.id]||f.name;
 const regionOf=f=>Object.keys(regions).find(k=>regions[k]===f.continent)||'Otros';
 let region='América del Sur',selected='URY',groups=[],lon=-60,lat=-19,zoom=1,dirty=false;
 const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');let autoMotion=!motionQuery.matches,lastInteraction=0,lastFrame=0,spinVelocity=0;const W=4096,H=2048,rad=Math.PI/180, tex=document.createElement('canvas'),ids=document.createElement('canvas');
 tex.width=ids.width=W;tex.height=ids.height=H;
 const tc=tex.getContext('2d',{willReadFrequently:true}),ic=ids.getContext('2d',{willReadFrequently:true});
 const paths=world.map(f=>{
   const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
   const path=new Path2D();
   for(const poly of polys)for(const shift of [-360,0,360]){
     for(const ring of poly){let prev=ring[0][0],off=0;ring.forEach(([x,y],i)=>{if(i){if(x-prev>180)off-=360;else if(x-prev< -180)off+=360}prev=x;const xx=(x+off+shift+180)*W/360,yy=(90-y)*H/180;i?path.lineTo(xx,yy):path.moveTo(xx,yy)});path.closePath()}
   }
   return path;
 });
 let pixels,idPixels,renderer;
 const renderCanvas=el('renderer');
 function texture(){
   tc.clearRect(0,0,W,H);tc.fillStyle='rgba(9,44,67,.15)';tc.fillRect(0,0,W,H);ic.clearRect(0,0,W,H);
   world.forEach((f,i)=>{const palette=['#35ba96','#58a7a0','#6baa76','#b5b466','#64a591','#8ac59d','#4fa5a6','#9ba96a'];
     const hue=[...f.id].reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,0);
     tc.fillStyle=f.id===selected?'#d8ff70':palette[hue%palette.length];tc.strokeStyle='rgba(183,236,209,.62)';tc.lineWidth=1.3;tc.fill(paths[i],'evenodd');tc.stroke(paths[i]);ic.fillStyle='rgb('+((i+1)&255)+','+(((i+1)>>8)&255)+',0)';ic.fill(paths[i],'evenodd')});
   pixels=tc.getImageData(0,0,W,H).data;idPixels=ic.getImageData(0,0,W,H).data;if(renderer)renderer.update();
 }
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),wrap=n=>((n+180)%360+360)%360-180;
 function coord(x,y){const z2=1-x*x-y*y;if(z2<0)return null;const z=Math.sqrt(z2),p=lat*rad;return [wrap(lon+Math.atan2(x,z*Math.cos(p)-y*Math.sin(p))/rad),Math.asin(clamp(y*Math.cos(p)+z*Math.sin(p),-1,1))/rad]}
 function offset(p){return (clamp(Math.floor((90-p[1])*H/180),0,H-1)*W+Math.floor((p[0]+180)*W/360)%W)*4}
 function draw(){
   dirty=false;if(!section.classList.contains('active'))return;
   const size=renderer?Math.min(1600,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,2))):Math.min(500,Math.max(220,Math.round(canvas.clientWidth)));
   if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size}
   const r=size*.45*zoom,mid=size/2;
   if(renderer){ctx.clearRect(0,0,size,size);renderer.render({lon,lat,zoom,size,time:performance.now()});drawLabels(size,r,mid);return}
   const im=ctx.createImageData(size,size),d=im.data;
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const xx=(x-mid)/r,yy=(mid-y)/r,p=coord(xx,yy);if(!p)continue;
     const src=offset(p),dst=(y*size+x)*4,shade=.63+.37*Math.sqrt(Math.max(0,1-xx*xx-yy*yy));
     d[dst]=pixels[src]*shade;d[dst+1]=pixels[src+1]*shade;d[dst+2]=pixels[src+2]*shade;d[dst+3]=255;
   }
   ctx.clearRect(0,0,size,size);ctx.putImageData(im,0,0);drawLabels(size,r,mid);
 }
 function countryCenter(f){
   if(centers[f.id])return centers[f.id];
   const polys=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates;
   let best=null,area=-1;
   for(const poly of polys){const ring=poly[0];if(!ring?.length)continue;
     let prev=ring[0][0],off=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
     for(const [x,y] of ring){if(x-prev>180)off-=360;else if(x-prev< -180)off+=360;prev=x;
       minX=Math.min(minX,x+off);maxX=Math.max(maxX,x+off);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
     const a=(maxX-minX)*(maxY-minY);if(a>area){area=a;best=[wrap((minX+maxX)/2),(minY+maxY)/2]}
   }return best;
 }
 function drawLabels(size,r,mid){
   const scale=size/Math.max(1,canvas.clientWidth),font=Math.max(10,Math.round(11*scale)),p0=lat*rad;
   const candidates=[];
   for(const f of world){if(f.id!==selected&&regionOf(f)!==region)continue;
     const c=countryCenter(f);if(!c)continue;const p=c[1]*rad,dl=wrap(c[0]-lon)*rad;
     const z=Math.sin(p0)*Math.sin(p)+Math.cos(p0)*Math.cos(p)*Math.cos(dl);if(z<.18)continue;
     const x=mid+r*Math.cos(p)*Math.sin(dl),y=mid-r*(Math.cos(p0)*Math.sin(p)-Math.sin(p0)*Math.cos(p)*Math.cos(dl));
     candidates.push({f,x,y,z});
   }
   candidates.sort((a,b)=>Number(b.f.id===selected)-Number(a.f.id===selected)||b.z-a.z);
   const used=[];ctx.save();ctx.font='700 '+font+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
   for(const {f,x,y} of candidates){const name=display(f),w=ctx.measureText(name).width+10*scale,h=font+6*scale;
     const box=[x-w/2,y-h/2,x+w/2,y+h/2];if(box[0]<2||box[1]<2||box[2]>size-2||box[3]>size-2)continue;
     if(used.some(b=>box[0]<b[2]+3&&box[2]>b[0]-3&&box[1]<b[3]+3&&box[3]>b[1]-3))continue;
     ctx.fillStyle=f.id===selected?'#d8ff70':'rgba(12,31,43,.88)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(box[0],box[1],w,h,4*scale);else ctx.rect(box[0],box[1],w,h);ctx.fill();
     ctx.fillStyle=f.id===selected?'#14200b':'#fff';ctx.fillText(name,x,y);used.push(box);
   }ctx.restore();
 }
 function schedule(){if(!dirty){dirty=true;requestAnimationFrame(draw)}}
 function hit(e){const r=canvas.getBoundingClientRect(),size=canvas.width,radial=size*.45*zoom,p=coord(((e.clientX-r.left)/r.width*size-size/2)/radial,(size/2-(e.clientY-r.top)/r.height*size)/radial);if(!p)return null;const i=offset(p),n=idPixels[i]+256*idPixels[i+1];return n?world[n-1]:null}
 const centers={ARG:[-64,-34],URY:[-56,-33],BRA:[-52,-15],CHL:[-71,-33],PRY:[-58,-23],COL:[-74,5],PER:[-75,-10],ECU:[-78,-2],BOL:[-65,-17],VEN:[-66,8]};
 function zoomTo(z){zoom=clamp(z,.8,2.1);el('zoom').textContent=Math.round(zoom*100)+'%';schedule()}
 function fillCountries(){el('country').innerHTML='<option value="">Elegí un país</option>'+world.filter(f=>regionOf(f)===region).sort((a,b)=>display(a).localeCompare(display(b),'es')).map(f=>`<option value="${esc(f.id)}">${esc(display(f))}</option>`).join('');el('country').value=selected||''}
 function showLeague(){
   const search=norm(el('search').value);
   const g=groups[Number(el('league').value)||0];el('status').innerHTML=g?`<strong>${esc(g.status)}</strong> · ${g.ids.length} clubes${g.note?'<p>'+esc(g.note)+'</p>':''}${g.source?'<p><a href="'+esc(g.source)+'" target="_blank" rel="noopener">Fuente de la nómina ↗</a></p>':''}`:'Sin ligas registradas.';
   el('clubs').innerHTML=g?g.ids.map(get).filter(c=>c&&norm(c.name).includes(search)).sort((a,b)=>a.name.localeCompare(b.name,'es')).map(c=>`<div class="globe-club">${crest(c,true)}<button class="club-name" data-profile="${esc(c.id)}" aria-label="Ver ficha de ${esc(c.name)}">${esc(c.name)}${c.profile?`<small>${c.historyData?.founded?'Desde '+c.historyData.founded.year+' · ':''}${fmt(c.stats.leagueTitles||0)} ligas · ${fmt((c.stats.world||0)+(c.stats.continental||0))} títulos mundiales y continentales</small>`:''}</button><button class="btn ghost" data-pick="A" aria-label="Elegir ${esc(c.name)} como A" data-id="${esc(c.id)}">A</button><button class="btn ghost" data-pick="B" aria-label="Elegir ${esc(c.name)} como B" data-id="${esc(c.id)}">B</button></div>`).join(''):'';
   el('count').textContent=g?el('clubs').children.length:'0';
   el('roster-summary').textContent=g?g.ids.length+' clubes · '+g.status:'Sin liga registrada';
   if(!el('clubs').children.length)el('clubs').innerHTML='<p class="empty-clubs">No encontramos clubes para esta búsqueda.</p>';
   updateSelection();scanCrests();
 }
 function choose(code,focus=true){
   const f=byId.get(code);if(!f)return;selected=code;region=regionOf(f);el('region').value=region;fillCountries();el('country-name').innerHTML='<span class="country-flag">'+(flags[code]||'◉')+'</span>'+esc(display(f));el('hover').textContent=display(f);el('search').value='';lastInteraction=performance.now();syncRegions();
   const r=SEASONS_2027[code],known=new Set(members[code]||[]),archive=new Map();groups=r?[{name:r.league+' · 2027',status:r.status==='partial'?'2027 parcial':'2027 publicada',note:r.note,source:r.source,ids:members[code]}]:[];
   for(const c of clubs.filter(c=>codeOf(c)===code&&!known.has(c.id))){const k=c.league+' · '+c.season;if(!archive.has(k))archive.set(k,{name:k,status:'Base anterior · 2027 sin confirmar',ids:[]});archive.get(k).ids.push(c.id)}
   groups.push(...archive.values());el('league').innerHTML=groups.length?groups.map((g,i)=>`<option value="${i}">${esc(g.name)}</option>`).join(''):'<option>Sin ligas registradas</option>';el('league').disabled=!groups.length;
   if(focus){const center=countryCenter(f);if(center){[lon,lat]=center;zoomTo(1.1)}}texture();schedule();showLeague();
 }
 function pair(){
   const x=get(a),y=get(b),r=x&&y?calc(x,y):null,score=sameClub(x,y)?null:r?.score;
   const side=(c,v)=>c?`<div class="globe-pair-side">${crest(c,true)}<div><strong>${esc(c.name)}</strong><small>${esc(c.country)}</small></div><span>${v==null?'—':pct(v)}</span></div>`:'<div>Sin elegir</div>';
   const rows=(r?.rows||[]).filter(z=>z.valid).map(z=>`<div class="globe-metric"><span>${esc(z.name)}</span><b>${pct(z.share)} / ${pct(100-z.share)}</b></div>`).join('');
   el('pair-text').innerHTML=`<div class="globe-pair-sides">${side(x,score)}<span class="duel-vs"><span aria-hidden="true">⚽</span>VS</span>${side(y,score==null?null:100-score)}</div>
     <p class="muted">${sameClub(x,y)?'Elegí dos clubes distintos.':score==null?'No hay datos comunes suficientes.':'Cobertura del palmarés · '+pct(r.used)}</p>
     <details><summary>Ver criterios del duelo</summary>${rows||'<p>Sin criterios comunes.</p>'}</details>`;
   updateSelection();
   scanCrests();
   const dock=el('pair-text');dock.classList.remove('duel-updated');void dock.offsetWidth;dock.classList.add('duel-updated');
 }
 function updateSelection(){document.querySelectorAll('#globe-clubs [data-pick]').forEach(btn=>{const chosen=btn.dataset.id===(btn.dataset.pick==='A'?a:b);btn.setAttribute('aria-pressed',String(chosen));btn.closest('.globe-club').classList.toggle('club-selected',btn.closest('.globe-club').querySelector('[aria-pressed="true"]')!==null)})}
 const flags={URY:'🇺🇾',ARG:'🇦🇷',BRA:'🇧🇷',CHL:'🇨🇱',COL:'🇨🇴',PER:'🇵🇪',ECU:'🇪🇨',PRY:'🇵🇾',BOL:'🇧🇴',VEN:'🇻🇪',ESP:'🇪🇸',GBR:'🇬🇧',FRA:'🇫🇷',ITA:'🇮🇹',DEU:'🇩🇪',PRT:'🇵🇹',MEX:'🇲🇽',USA:'🇺🇸',JPN:'🇯🇵',EGY:'🇪🇬'};
 const regionIcons={'América del Sur':'↙','América del Norte':'↖',Europa:'✦','África':'◈',Asia:'↗','Oceanía':'↘'};
 document.querySelector('.region-tabs').innerHTML=Object.keys(regions).map(n=>'<button class="region-tab" data-region="'+esc(n)+'"><span>'+regionIcons[n]+'</span>'+esc(n)+'</button>').join('');
 function syncRegions(){document.querySelectorAll('[data-region]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.region===region)));const picks=world.filter(f=>regionOf(f)===region&&Object.values(countries).includes(display(f))).slice(0,7);document.querySelector('.country-shortcuts').innerHTML=picks.map(f=>'<button data-country="'+esc(f.id)+'" aria-pressed="'+(f.id===selected)+'">'+(flags[f.id]||'◉')+' '+esc(display(f))+'</button>').join('')}
 document.querySelector('.region-tabs').onclick=e=>{const btn=e.target.closest('[data-region]');if(btn){el('region').value=btn.dataset.region;el('region').onchange()}};
 document.querySelector('.country-shortcuts').onclick=e=>{const btn=e.target.closest('[data-country]');if(btn)choose(btn.dataset.country)};
 el('search').oninput=showLeague;
 el('swap').onclick=()=>{[a,b]=[b,a];renderDuel();save();pair()};
 el('motion').setAttribute('aria-pressed',String(autoMotion));el('motion').textContent=autoMotion?'Ⅱ':'▷';
 el('motion').onclick=()=>{autoMotion=!autoMotion;el('motion').setAttribute('aria-pressed',String(autoMotion));el('motion').setAttribute('aria-label',autoMotion?'Pausar giro automático':'Activar giro automático');el('motion').textContent=autoMotion?'Ⅱ':'▷'};
 el('region').innerHTML=Object.keys(regions).map(n=>`<option>${esc(n)}</option>`).join('');
 el('region').onchange=()=>{region=el('region').value;selected='';fillCountries();groups=[];el('country-name').textContent='Elegí un país';el('league').innerHTML='<option>Elegí un país primero</option>';el('league').disabled=true;el('status').textContent='';el('clubs').innerHTML='';const focus={'América del Sur':[-60,-19],'América del Norte':[-99,37],Europa:[15,48],'África':[20,4],Asia:[95,32],'Oceanía':[151,-24]};[lon,lat]=focus[region];lastInteraction=performance.now();syncRegions();texture();zoomTo(1)};
 el('country').onchange=()=>choose(el('country').value);el('league').onchange=()=>{el('search').value='';showLeague()};
 el('clubs').onclick=e=>{const profile=e.target.closest('[data-profile]');if(profile){showClub(profile.dataset.profile);return}const btt=e.target.closest('[data-pick]');if(!btt)return;if(btt.dataset.pick==='A')a=btt.dataset.id;else b=btt.dataset.id;renderDuel();save();pair();toast('Club '+btt.dataset.pick+' seleccionado')};
 el('duel').onclick=()=>{tab('duel');renderDuel()};el('minus').onclick=()=>zoomTo(zoom/1.2);el('plus').onclick=()=>zoomTo(zoom*1.2);el('reset').onclick=()=>{lon=-60;lat=-19;zoomTo(1);choose('URY',false)};
 let pointers=new Map(),start=null,moved=false,pinch=0;
 const dist=()=>{const [p,q]=[...pointers.values()];return p&&q?Math.hypot(p[0]-q[0],p[1]-q[1]):0};
 canvas.onpointerdown=e=>{lastInteraction=performance.now();canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);start=[e.clientX,e.clientY];moved=pointers.size>1;pinch=dist()};
 canvas.onpointermove=e=>{if(pointers.size)lastInteraction=performance.now();if(!pointers.has(e.pointerId)){if(e.pointerType==='mouse')el('hover').textContent=hit(e)?display(hit(e)):'Océano';return}const old=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size>1){const d=dist();if(pinch&&d)zoomTo(zoom*d/pinch);pinch=d;moved=true}else{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)moved=true;if(moved){lon=wrap(lon-(e.clientX-old[0])*.35/zoom);lat=clamp(lat+(e.clientY-old[1])*.35/zoom,-85,85)}}schedule()};
 function release(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!pointers.size&&!moved&&e.type==='pointerup'){const f=hit(e);if(f)choose(f.id)}}
 canvas.onpointerup=release;canvas.onpointercancel=release;
 canvas.addEventListener('wheel',e=>{e.preventDefault();lastInteraction=performance.now();if(e.ctrlKey)zoomTo(zoom*Math.exp(-e.deltaY*.002));else{spinVelocity=clamp(spinVelocity+(e.deltaY+e.deltaX)*.007/zoom,-4,4);schedule()}},{passive:false});
 canvas.onkeydown=e=>{lastInteraction=performance.now();if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')lon=wrap(lon-8);if(e.key==='ArrowRight')lon=wrap(lon+8);if(e.key==='ArrowUp')lat=clamp(lat+8,-85,85);if(e.key==='ArrowDown')lat=clamp(lat-8,-85,85);if(e.key==='+')zoomTo(zoom*1.2);if(e.key==='-')zoomTo(zoom/1.2);schedule()};
 button.onclick=()=>{tab('globe');pair();schedule()};
 new ResizeObserver(()=>{if(section.classList.contains('active'))schedule()}).observe(canvas);
 function animate(time){requestAnimationFrame(animate);const delta=Math.min(40,time-(lastFrame||time));lastFrame=time;if(document.hidden||!section.classList.contains('active')||pointers.size)return;if(Math.abs(spinVelocity)>.001){lon=wrap(lon+spinVelocity*delta/16.67);spinVelocity*=Math.pow(.91,delta/16.67);schedule();return}if(!autoMotion||motionQuery.matches||time-lastInteraction<6500)return;lon=wrap(lon+.004*delta);schedule()}
 requestAnimationFrame(animate);
 document.querySelectorAll('nav button').forEach(btn=>btn.addEventListener('click',()=>window.scrollTo({top:0,behavior:'instant'})));
 texture();if(typeof createPlanetRenderer==='function')renderer=createPlanetRenderer(renderCanvas,tex);renderCanvas.hidden=!renderer;renderCanvas.dataset.renderer=renderer?'webgl':'fallback';lastInteraction=-7000;
 choose('URY',false);lastInteraction=-7000;pair();refreshFilters();stats();save();tab('globe');schedule();
})();
