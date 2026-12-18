
function hydrateHistory(){
 const db=HISTORICAL_PROFILES;
 for(const c of clubs){
   const record=db.clubs[c.id];if(!record)continue;
   const entries=(record.entries||[]).map(e=>({competition:db.sources[e.source].label,source:db.sources[e.source].url,category:db.sources[e.source].field,titles:e.titles,years:e.years||''}));
   c.historyData={...record,honours:entries,knownTitleTotal:Object.values(record.stats).reduce((a,b)=>a+b,0)};
   c.stats={...c.stats};for(const key of ['world','continental','leagueTitles','nationalCups','other']){delete c.stats[key];if(Number.isFinite(record.stats[key]))c.stats[key]=record.stats[key]}
 }
}
function historyPoints(c){let total=weights.reduce((n,w)=>n+w,0);return C.reduce((sum,[key],i)=>sum+(has(c.stats?.[key])&&total?c.stats[key]*weights[i]/total*100:0),0)}
function historicalSources(c){
 const h=c.historyData;if(!h)return '';
 const ids=[...new Set(Object.values(h.coverage||{}).flat())];
 return '<div class="historical-source-list">'+ids.map(i=>{const source=HISTORICAL_PROFILES.sources[i];return '<a href="'+esc(source.url)+'" target="_blank" rel="noopener">'+esc(source.label)+' ↗</a>'}).join('')+'</div>';
}
function historicalProfile(c){
 const h=c.historyData;if(!h)return '<p class="notice">Los registros históricos de esta institución requieren una fuente verificable.</p>';
 const birth=h.founded?'<a href="'+esc(h.founded.source)+'" target="_blank" rel="noopener">Fundación · '+h.founded.year+' ↗</a>':'Fecha de fundación pendiente de fuente';
 const card=(key,label)=>'<div><span>'+label+'</span><strong>'+(has(c.stats[key])?fmt(c.stats[key]):'—')+'</strong></div>';
 const trophies=h.honours.slice().sort((a,b)=>{const y=v=>Number((v.years.match(/(?:18|19|20)\d{2}/)||['9999'])[0]);return y(a)-y(b)});
 return '<div class="historical-birth"><span class="live-dot"></span>'+birth+'</div><h3>Toda su trayectoria</h3><p class="notice">Palmarés acumulado en las competiciones históricas cubiertas.</p><div class="season-summary">'+card('world','MUNDIALES')+card('continental','CONTINENTALES')+card('leagueTitles','LIGAS')+'</div><div class="season-data">'+C.filter(([key])=>['nationalCups','other'].includes(key)).map(([key,name])=>'<div><span>'+esc(name)+'</span><b>'+(has(c.stats[key])?fmt(c.stats[key]):'—')+'</b></div>').join('')+'</div><h3>Títulos por competición</h3>'+
 (trophies.length?'<div class="history-trophies">'+trophies.map(t=>'<article><div><strong>'+esc(t.competition)+'</strong><b>'+fmt(t.titles)+'</b></div><p>'+esc(t.years||'Recuento histórico de la fuente')+'</p><a href="'+esc(t.source)+'" target="_blank" rel="noopener">Consultar fuente ↗</a></article>').join('')+'</div>':'<p class="notice">Las tablas históricas consultadas no registran títulos de este club en las competiciones cubiertas. Su ficha se conserva íntegra.</p>')+
 (h.notes?.length?'<div class="notice">'+h.notes.map(esc).join('<br>')+'</div>':'')+
 '<details class="profile-history"><summary>Alcance de las fuentes y competiciones</summary><p class="notice">Las estadísticas corresponden al primer equipo masculino y a las competiciones enumeradas. Los títulos regionales, juveniles y amistosos quedan fuera de este índice. Los datos pendientes se mantienen sin valor.</p>'+historicalSources(c)+'<p class="notice">Fuentes de palmarés consultadas el 18/12/2026. Fechas de fundación recuperadas el 17 y 18/12/2026. Tablas de Wikipedia bajo CC BY-SA 4.0. Reconocimiento mundial y referencias FIFA identificados por separado.</p></details>';
}
function historicalComparison(x,y){
 return '<div class="historical-comparison-head"><div class="eyebrow">PALMARÉS ACUMULADO</div><h3>Desde su fundación hasta hoy</h3><div class="historical-foundations">'+[x,y].map(c=>'<div><strong>'+esc(c.name)+'</strong><span>'+(c.historyData?.founded?'Fundación '+c.historyData.founded.year:'Fundación sin fecha verificada')+'</span></div>').join('')+'</div><p class="notice">Los puntos del duelo se calculan con los títulos históricos documentados de las categorías compartidas.</p></div>';
}
