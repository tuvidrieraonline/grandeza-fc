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
 function codeOf(c){
   if(c.country==='Estados Unidos / Canadá')return ['CF Montréal','Toronto FC','Vancouver Whitecaps FC'].some(n=>key(n)===key(c.name))?'CAN':'USA';
   if(c.country==='Australia / Nueva Zelanda')return ['Auckland FC','Wellington Phoenix'].some(n=>key(n)===key(c.name))?'NZL':'AUS';
   return Object.keys(countries).find(k=>countries[k]===c.country);
 }
 const world=WORLD_DATA, byId=new Map(world.map(f=>[f.id,f]));
 const nav=document.querySelector('nav'),button=document.createElement('button');
 button.dataset.tab='globe';button.textContent='🌐 Globo';button.onclick=()=>tab('globe');nav.insertBefore(button,nav.querySelector('[data-tab="catalog"]'));
 const section=document.createElement('section');section.id='globe';section.className='tab';section.innerHTML=`
 <div class="globe-head"><div class="eyebrow">Explorador mundial</div><h2>Elegí un club desde el globo</h2><p>Giralo con el arrastre o la rueda. Elegí un país, una liga y un club para llevarlo al duelo.</p></div>
 <div class="globe-layout"><div class="panel globe-stage">
 <label for="globe-region">Continente</label><select id="globe-region"></select>
 <canvas id="globe-canvas" tabindex="0" aria-label="Globo interactivo. Usá las flechas para girar o elegí un país en la lista."></canvas>
 <div class="row"><button class="btn" id="globe-minus" aria-label="Alejar">−</button><span id="globe-zoom">100%</span><button class="btn" id="globe-plus" aria-label="Acercar">+</button><button class="btn ghost" id="globe-reset">Restablecer</button></div>
 <p class="muted">Arrastrá para girar. Usá la rueda sobre el globo o pellizcá para acercar.</p><div id="globe-hover" class="muted">Uruguay</div></div>
 <div class="panel"><label for="globe-country">País o territorio</label><select id="globe-country"></select><h3 id="globe-country-name"></h3>
 <label for="globe-league">Liga y temporada</label><select id="globe-league"></select><div id="globe-status" class="info"></div><div id="globe-clubs"></div></div></div>
 <div class="panel row space globe-pair"><div><strong>Comparación</strong><div id="globe-pair-text"></div></div><button class="btn primary" id="globe-duel">Ir al duelo</button></div>`;
 $('catalog').before(section);
 const el=id=>$('globe-'+id), canvas=el('canvas'),ctx=canvas.getContext('2d',{alpha:true});
 const regions={'América del Sur':'South America','América del Norte':'North America',Europa:'Europe','África':'Africa',Asia:'Asia','Oceanía':'Oceania'};
 const display=f=>countries[f.id]||f.name;
 const regionOf=f=>Object.keys(regions).find(k=>regions[k]===f.continent)||'Otros';
 let region='América del Sur',selected='URY',groups=[],lon=-60,lat=-19,zoom=1,dirty=false;
 const W=2048,H=1024,rad=Math.PI/180, tex=document.createElement('canvas'),ids=document.createElement('canvas');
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
 let pixels,idPixels;
 function texture(){
   tc.fillStyle='#132b31';tc.fillRect(0,0,W,H);ic.clearRect(0,0,W,H);
   world.forEach((f,i)=>{tc.fillStyle=f.id===selected?'#c8fb62':countries[f.id]?'#47765c':'#304c40';tc.strokeStyle='#78917b';tc.lineWidth=.7;tc.fill(paths[i],'evenodd');tc.stroke(paths[i]);ic.fillStyle='rgb('+((i+1)&255)+','+(((i+1)>>8)&255)+',0)';ic.fill(paths[i],'evenodd')});
   pixels=tc.getImageData(0,0,W,H).data;idPixels=ic.getImageData(0,0,W,H).data;
 }
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n)),wrap=n=>((n+180)%360+360)%360-180;
 function coord(x,y){const z2=1-x*x-y*y;if(z2<0)return null;const z=Math.sqrt(z2),p=lat*rad;return [wrap(lon+Math.atan2(x,z*Math.cos(p)-y*Math.sin(p))/rad),Math.asin(clamp(y*Math.cos(p)+z*Math.sin(p),-1,1))/rad]}
 function offset(p){return (clamp(Math.floor((90-p[1])*H/180),0,H-1)*W+Math.floor((p[0]+180)*W/360)%W)*4}
 function draw(){
   dirty=false;if(!section.classList.contains('active'))return;
   const size=Math.min(520,Math.max(220,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.3))));
   if(canvas.width!==size||canvas.height!==size){canvas.width=size;canvas.height=size}
   const im=ctx.createImageData(size,size),d=im.data,r=size*.45*zoom,mid=size/2;
   for(let y=0;y<size;y++)for(let x=0;x<size;x++){
     const xx=(x-mid)/r,yy=(mid-y)/r,p=coord(xx,yy);if(!p)continue;
     const src=offset(p),dst=(y*size+x)*4,shade=.63+.37*Math.sqrt(Math.max(0,1-xx*xx-yy*yy));
     d[dst]=pixels[src]*shade;d[dst+1]=pixels[src+1]*shade;d[dst+2]=pixels[src+2]*shade;d[dst+3]=255;
   }
   ctx.clearRect(0,0,size,size);ctx.putImageData(im,0,0);
 }
 function schedule(){if(!dirty){dirty=true;requestAnimationFrame(draw)}}
 function hit(e){const r=canvas.getBoundingClientRect(),size=canvas.width,radial=size*.45*zoom,p=coord(((e.clientX-r.left)/r.width*size-size/2)/radial,(size/2-(e.clientY-r.top)/r.height*size)/radial);if(!p)return null;const i=offset(p),n=idPixels[i]+256*idPixels[i+1];return n?world[n-1]:null}
 const centers={ARG:[-64,-34],URY:[-56,-33],BRA:[-52,-15],CHL:[-71,-33],PRY:[-58,-23],COL:[-74,5],PER:[-75,-10],ECU:[-78,-2],BOL:[-65,-17],VEN:[-66,8]};
 function zoomTo(z){zoom=clamp(z,.8,2.1);el('zoom').textContent=Math.round(zoom*100)+'%';schedule()}
 function fillCountries(){el('country').innerHTML='<option value="">Elegí un país</option>'+world.filter(f=>regionOf(f)===region).sort((a,b)=>display(a).localeCompare(display(b),'es')).map(f=>`<option value="${esc(f.id)}">${esc(display(f))}</option>`).join('');el('country').value=selected||''}
 function showLeague(){
   const g=groups[Number(el('league').value)||0];el('status').innerHTML=g?`<strong>${esc(g.status)}</strong> · ${g.ids.length} clubes${g.note?'<p>'+esc(g.note)+'</p>':''}${g.source?'<p><a href="'+esc(g.source)+'" target="_blank" rel="noopener">Fuente de la nómina ↗</a></p>':''}`:'Sin ligas registradas.';
   el('clubs').innerHTML=g?g.ids.map(get).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'es')).map(c=>`<div class="globe-club">${crest(c,true)}<strong>${esc(c.name)}</strong><button class="btn ghost" data-pick="A" data-id="${esc(c.id)}">A</button><button class="btn ghost" data-pick="B" data-id="${esc(c.id)}">B</button></div>`).join(''):'';
   scanCrests();
 }
 function choose(code,focus=true){
   const f=byId.get(code);if(!f)return;selected=code;region=regionOf(f);el('region').value=region;fillCountries();el('country-name').textContent=display(f);el('hover').textContent=display(f);
   const r=SEASONS_2027[code],known=new Set(members[code]||[]),archive=new Map();groups=r?[{name:r.league+' · 2027',status:r.status==='partial'?'2027 parcial':'2027 publicada',note:r.note,source:r.source,ids:members[code]}]:[];
   for(const c of clubs.filter(c=>codeOf(c)===code&&!known.has(c.id))){const k=c.league+' · '+c.season;if(!archive.has(k))archive.set(k,{name:k,status:'Base anterior · 2027 sin confirmar',ids:[]});archive.get(k).ids.push(c.id)}
   groups.push(...archive.values());el('league').innerHTML=groups.length?groups.map((g,i)=>`<option value="${i}">${esc(g.name)}</option>`).join(''):'<option>Sin ligas registradas</option>';el('league').disabled=!groups.length;
   if(focus&&centers[code]){[lon,lat]=centers[code];zoomTo(1.1)}texture();schedule();showLeague();
 }
 function pair(){el('pair-text').textContent='A: '+(get(a)?.name||'Sin elegir')+' · B: '+(get(b)?.name||'Sin elegir')}
 el('region').innerHTML=Object.keys(regions).map(n=>`<option>${esc(n)}</option>`).join('');
 el('region').onchange=()=>{region=el('region').value;selected='';fillCountries();groups=[];el('country-name').textContent='Elegí un país';el('league').innerHTML='<option>Elegí un país primero</option>';el('league').disabled=true;el('status').textContent='';el('clubs').innerHTML='';const focus={'América del Sur':[-60,-19],'América del Norte':[-99,37],Europa:[15,48],'África':[20,4],Asia:[95,32],'Oceanía':[151,-24]};[lon,lat]=focus[region];texture();zoomTo(1)};
 el('country').onchange=()=>choose(el('country').value);el('league').onchange=showLeague;
 el('clubs').onclick=e=>{const btt=e.target.closest('[data-pick]');if(!btt)return;if(btt.dataset.pick==='A')a=btt.dataset.id;else b=btt.dataset.id;renderDuel();save();pair();toast('Club '+btt.dataset.pick+' seleccionado')};
 el('duel').onclick=()=>{tab('duel');renderDuel()};el('minus').onclick=()=>zoomTo(zoom/1.2);el('plus').onclick=()=>zoomTo(zoom*1.2);el('reset').onclick=()=>{lon=-60;lat=-19;zoomTo(1);choose('URY',false)};
 let pointers=new Map(),start=null,moved=false,pinch=0;
 const dist=()=>{const [p,q]=[...pointers.values()];return p&&q?Math.hypot(p[0]-q[0],p[1]-q[1]):0};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);start=[e.clientX,e.clientY];moved=pointers.size>1;pinch=dist()};
 canvas.onpointermove=e=>{if(!pointers.has(e.pointerId)){if(e.pointerType==='mouse')el('hover').textContent=hit(e)?display(hit(e)):'Océano';return}const old=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size>1){const d=dist();if(pinch&&d)zoomTo(zoom*d/pinch);pinch=d;moved=true}else{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)moved=true;if(moved){lon=wrap(lon-(e.clientX-old[0])*.35/zoom);lat=clamp(lat+(e.clientY-old[1])*.35/zoom,-85,85)}}schedule()};
 function release(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!pointers.size&&!moved&&e.type==='pointerup'){const f=hit(e);if(f)choose(f.id)}}
 canvas.onpointerup=release;canvas.onpointercancel=release;
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey)zoomTo(zoom*Math.exp(-e.deltaY*.002));else{lon=wrap(lon+(e.deltaY+e.deltaX)*.1/zoom);schedule()}},{passive:false});
 canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')lon=wrap(lon-8);if(e.key==='ArrowRight')lon=wrap(lon+8);if(e.key==='ArrowUp')lat=clamp(lat+8,-85,85);if(e.key==='ArrowDown')lat=clamp(lat-8,-85,85);if(e.key==='+')zoomTo(zoom*1.2);if(e.key==='-')zoomTo(zoom/1.2);schedule()};
 button.onclick=()=>{tab('globe');pair();schedule()};
 new ResizeObserver(()=>{if(section.classList.contains('active'))schedule()}).observe(canvas);
 choose('URY',false);pair();refreshFilters();stats();save();
})();
