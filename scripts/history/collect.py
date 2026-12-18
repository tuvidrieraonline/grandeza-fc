import json,re,urllib.request,urllib.parse,unicodedata,time,base64,struct,zlib
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor,as_completed
from html.parser import HTMLParser
ROOT=Path('scripts/history')
CONFIG=json.loads((ROOT/'sources.json').read_text(encoding='utf8'))
CLUBS=json.loads((ROOT/'clubs.json').read_text(encoding='utf8'))
SOURCES=CONFIG['sources']
CACHE={}
DISK=Path('.history-cache');DISK.mkdir(exist_ok=True)
def clean(s):
    s=re.sub(r'\[[^]]*\]|\([^)]*\)','',str(s))
    s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower().replace('.','')
    s=re.sub(r'\b(fc|cf|ca|cd|sc|ac|as|afc|club|futebol|futbol|football|calcio|de|the)\b',' ',s)
    return re.sub('[^a-z0-9]','',s)
class Tables(HTMLParser):
    def __init__(self,onlyBold=False):
        super().__init__();self.tables=[];self.stack=[];self.ignore=0;self.links=[];self.link=None;self.onlyBold=onlyBold;self.boldDepth=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in ['b','strong']:self.boldDepth+=1
        if tag=='a' and ('/wiki/' in a.get('href','') or a.get('href','').startswith('./')):self.link=[a['href'],[]]
        if tag in ['style','script','sup']:self.ignore+=1
        if tag=='table':self.stack.append({'rows':[],'row':None,'cell':None})
        if not self.stack:return
        s=self.stack[-1]
        if tag=='tr':s['row']=[]
        if tag in ['td','th']:
            span=lambda k:int((re.match(r'\d+',a.get(k,'1')) or re.match('1','1'))[0])
            s['cell']={'text':[],'bold':[],'rs':span('rowspan'),'cs':span('colspan')}
        if tag=='br' and s['cell']:s['cell']['text'].append(' ')
    def handle_data(self,text):
        if self.link:self.link[1].append(text)
        if self.stack and self.stack[-1]['cell'] and not self.ignore:
            self.stack[-1]['cell']['text'].append(text)
            if self.boldDepth:self.stack[-1]['cell']['bold'].append(text)
    def handle_endtag(self,tag):
        if tag in ['b','strong']:
            self.boldDepth=max(0,self.boldDepth-1)
            if self.stack and self.stack[-1]['cell']:self.stack[-1]['cell']['bold'].append(' ')
        if tag=='a' and self.link:self.links.append((self.link[0],''.join(self.link[1])));self.link=None
        if tag in ['style','script','sup'] and self.ignore:self.ignore-=1
        if not self.stack:return
        s=self.stack[-1]
        if tag in ['td','th'] and s['cell']:
            c=s['cell'];c['text']=re.sub(r'\s+',' ',''.join(c['text'])).strip()
            if self.onlyBold and re.search(r'\b(?:18|19|20)\d{2}\b',c['text']):c['text']=re.sub(r'\s+',' ',''.join(c['bold'])).strip()
            if s['row'] is not None:s['row'].append(c)
            s['cell']=None
        if tag=='tr' and s['row'] is not None:s['rows'].append(s['row']);s['row']=None
        if tag=='table':
            raw=self.stack.pop()['rows'];rows=[];pending={}
            for rawrow in raw:
                out={i:v[0] for i,v in pending.items()};next_pending={i:(v[0],v[1]-1) for i,v in pending.items() if v[1]>1};col=0
                for cell in rawrow:
                    while col in out:col+=1
                    for j in range(cell['cs']):
                        out[col+j]=cell['text']
                        if cell['rs']>1:next_pending[col+j]=(cell['text'],cell['rs']-1)
                    col+=cell['cs']
                rows.append([out.get(i,'') for i in range(max(out.keys(),default=-1)+1)]);pending=next_pending
            self.tables.append(rows)
def request(url):
    import hashlib
    file=DISK/(hashlib.sha256(url.encode()).hexdigest()+'.html')
    if file.exists():return file.read_text(encoding='utf8')
    url=urllib.parse.quote(url,safe=':/?=&%')
    req=urllib.request.Request(url,headers={'User-Agent':'GrandezaFC/1.0 (https://github.com/tuvidrieraonline/grandeza-fc)'})
    with urllib.request.urlopen(req,timeout=22) as response:html=response.read().decode('utf8')
    file.write_text(html,encoding='utf8')
    return html
def fetch_source(pair):
    i,source=pair
    try:
        html=request(source['url']);p=Tables(onlyBold=source.get('boldYears',False));p.feed(html)
        return i,{'tables':p.tables,'links':p.links}
    except Exception as e:return i,{'error':str(e)}
with ThreadPoolExecutor(max_workers=5) as pool:
    for n,future in enumerate(as_completed([pool.submit(fetch_source,x) for x in enumerate(SOURCES)]),1):
        i,record=future.result();CACHE[i]=record
        if record.get('error'):print('SOURCE_ERROR',SOURCES[i]['id'],record['error'],flush=True)
        if n%20==0:print('SOURCES',n,'/',len(SOURCES),flush=True)
names={}
for c in CLUBS:
    values=[c['name']]+c.get('aliases',[])+CONFIG['aliases'].get(c['name'],[])
    names[c['id']]={clean(v) for v in values if v}
out={c['id']:{'stats':{},'entries':[],'coverage':{},'notes':[]} for c in CLUBS}
audit={'sourceErrors':[],'unmatchedWinners':[],'ambiguous':[],'missingFoundations':[]}
def eligible(source):
    p=source.get('pool',{})
    return [c for c in CLUBS if (not p.get('country') or c['country']==p['country']) and (not p.get('conf') or c['conf']==p['conf'] or (p.get('formerAustralia') and c['country']=='Australia / Nueva Zelanda')) and (not p.get('confs') or c['conf'] in p['confs'])]
def matching(name,pool):
    n=clean(name);found=[c for c in pool if n in names[c['id']]]
    if len(found)>1 and n=='nacional':found=[c for c in found if c['country']=='Uruguay']
    if len(found)>1 and n=='racing':found=[c for c in found if c['country']=='Argentina']
    if len(found)>1 and n=='universidadcatolica':found=[c for c in found if c['country']=='Chile']
    if len(found)>1 and n=='estudiantes':found=[c for c in found if c['id']=='Argentina:Estudiantes de La Plata']
    return found
def number(value):
    if value.strip() in ['—','–','-','0','']:return 0
    m=re.match(r'^\s*(\d+)',value)
    return int(m[1]) if m else None
countries={'Spain':'España','England':'Inglaterra','Italy':'Italia','Germany':'Alemania','France':'Francia','Portugal':'Portugal','Uruguay':'Uruguay','Argentina':'Argentina','Brazil':'Brasil','Paraguay':'Paraguay','Netherlands':'Países Bajos','Serbia':'Serbia'}
for i,source in enumerate(SOURCES):
    record=CACHE[i]
    try:
        if 'error' in record:raise ValueError(record['error'])
        table=record['tables'][source['table']];pool=eligible(source);field=source['field'];values={}
        if source.get('kind') in ['yearly','nz2026']:
            rows=table[1:] if source['kind']=='yearly' else [r for r in table if r and r[0]=='2026']
            for row in rows:
                year=row[source.get('yearcol',0)]
                found=matching(row[source.get('clubcol',1)],pool)
                for c in found:
                    values[c['id']]=values.get(c['id'],0)+1
                    out[c['id']]['entries'].append({'source':i,'titles':1,'years':year})
        else:
            head=table[0]
            cc=source.get('clubcol',next((j for j,v in enumerate(head) if re.fullmatch(r'(vte )?(Club|Clubs|Team)',v,re.I)),None))
            vc=source.get('valuecol',next((j for j,v in enumerate(head) if re.fullmatch(r'Titles?|Title\(s\)|Champions|Championship|Winners?|Wins|Won|Champion\(s\)',v,re.I)),None))
            yc=source.get('yearscol',next((j for j,v in enumerate(head) if re.search(r'^Years$|years won|winning years|winning seasons|seasons won|^seasons$|year\(s\) won',v,re.I)),None))
            if cc is None or vc is None:raise ValueError('Table headers '+str(head))
            for row in table[1:]:
                if len(row)<=max(cc,vc):continue
                n=number(row[vc])
                if n is None:continue
                epool=pool
                if source.get('kind')=='world':epool=[c for c in pool if c['country']==countries.get(row[1])]
                found=matching(row[cc],epool)
                if len(found)>1:
                    identities={c.get('identity',c['id']) for c in found}
                    if len(identities)>1:audit['ambiguous'].append({'source':source['id'],'club':row[cc],'ids':[c['id'] for c in found]});continue
                if n and not found:audit['unmatchedWinners'].append({'source':source['id'],'club':row[cc],'titles':n})
                for c in found:
                    values[c['id']]=max(values.get(c['id'],0),n)
                    if n:out[c['id']]['entries'].append({'source':i,'titles':n,'years':row[yc] if yc is not None and yc<len(row) else ''})
        for c in pool:
            r=out[c['id']];n=values.get(c['id'],0)
            r['stats'][field]=r['stats'].get(field,0)+n if source.get('add') else n
            r['coverage'].setdefault(field,[]).append(i)
    except Exception as e:
        audit['sourceErrors'].append({'source':source['id'],'error':str(e),'mandatory':source.get('mandatory',False)})
        print('TABLE_ERROR',source['id'],str(e)[:500],flush=True)
        if source.get('mandatory'):raise
for c in CLUBS:
    r=out[c['id']]
    r['stats'].setdefault('other',0)
    if c['country']=='Uruguay' and c['name']=='Peñarol':r['notes'].append('El recuento de ligas de la fuente agrupa CURCC y Peñarol.')
# The catalog and its previous identifiers remain available.
mapping={}
for c in CLUBS:
    candidates={}
    for i,source in enumerate(SOURCES):
        if source.get('pool',{}).get('country')!=c['country']:continue
        for href,text in CACHE[i].get('links',[]):
            if clean(text) not in names[c['id']]:continue
            if re.search(r'women|ladies|national_football_team|action=edit|redlink',href,re.I):continue
            target=href.split('/wiki/')[-1].removeprefix('./')
            if ':' in target or '#' in href:continue
            url=urllib.parse.urljoin('https://en.wikipedia.org/wiki/',href)
            title=urllib.parse.unquote(url.split('/wiki/')[-1]).replace('_',' ')
            hint=bool(re.search(r'\b(F\.?C|A\.?C|C\.?F|C\.?D|S\.?C|S\.?S|S\.?L|CFC|OSC|Futebol|Football|Club|Calcio)\b',title,re.I))
            score=(8 if hint else 0)+(4 if clean(title)==clean(c['name']) else 2 if clean(title) in names[c['id']] else 0)
            candidates[url]=max(candidates.get(url,0),score)
    if candidates:mapping[c['id']]=max(candidates,key=candidates.get)
mapping.update(CONFIG['manualClubPages'])
def foundation(item):
    key,url=item
    try:
        html=request(url);p=Tables();p.feed(html)
        for table in p.tables:
            for row in table:
                if len(row)>1 and re.fullmatch(r'Founded|Formed|Foundation|Established|Fundación|Fondation|Création',row[0],re.I):
                    years=re.findall(r'\b(18\d{2}|19\d{2}|20[012]\d)\b',row[1])
                    if years:return key,{'year':int(years[0]),'source':url,'text':row[1]}
    except Exception as e:pass
    return key,None
with ThreadPoolExecutor(max_workers=5) as pool:
    for n,future in enumerate(as_completed([pool.submit(foundation,item) for item in mapping.items()]),1):
        key,f=future.result()
        if f:out[key]['founded']=f
        if n%80==0:print('FOUNDATIONS',n,'/',len(mapping),flush=True)
fallback_file=ROOT/'foundation-fallbacks.json'
if fallback_file.exists():
    for key,value in json.loads(fallback_file.read_text(encoding='utf8')).items():
        if key in out and not out[key].get('founded'):out[key]['founded']=value
for c in CLUBS:
    r=out[c['id']]
    if not r.get('founded'):audit['missingFoundations'].append(c['id'])
    if r.get('founded'):
        unresolved=set()
        for e in r['entries']:
            years=[int(y) for y in re.findall(r'\b(?:18|19|20)\d{2}\b',e['years'])]
            if years and max(years)<r['founded']['year']:unresolved.add(SOURCES[e['source']]['field'])
        for field in unresolved:
            r['stats'].pop(field,None)
            r['notes'].append('Hay títulos anteriores a la fundación registrada. La categoría '+field+' queda sin puntuar hasta verificar la continuidad institucional.')
for c in CLUBS:
    for key in ['world','continental','leagueTitles']:
        prior=c.get('prior',{}).get(key)
        if isinstance(prior,(float,int)) and prior>0 and out[c['id']]['stats'].get(key,0)==0:raise AssertionError('Historical identity regression '+c['id']+' '+key)
assert len(out)==543
assert not audit['ambiguous'],audit['ambiguous']
for key,r in out.items():
    assert all(isinstance(v,int) and v>=0 for v in r['stats'].values()),key
    assert all(k in r['stats'] for k in ['world','continental','leagueTitles']),key
payload={'version':1,'asOf':'2026-12-18','sources':[{k:s[k] for k in ['id','url','label','field']} for s in SOURCES],'clubs':out,'audit':audit}
Path('data').mkdir(exist_ok=True)
raw=json.dumps(payload,ensure_ascii=False,separators=(',',':'))
Path('data/historical-profiles.json').write_text(raw,encoding='utf8')
helpers=(ROOT/'browser-helpers.js').read_text(encoding='utf8')
Path('historical-profiles.js').write_text('const HISTORICAL_PROFILES='+raw+';\n'+helpers,encoding='utf8')
Path('data/history-audit.json').write_text(json.dumps({'records':len(out),'foundations':sum(bool(r.get('founded')) for r in out.values()),'sources':len(SOURCES),**audit},ensure_ascii=False,indent=2),encoding='utf8')
print('DATA_READY',len(out),'SOURCES',len(SOURCES),'FOUNDATIONS',sum(bool(r.get('founded')) for r in out.values()),flush=True)
# A compact, deterministic transfer through the read-only job log.
dictionary={bytes([i]):i for i in range(256)};word=b'';codes=[]
for byte in raw.encode('utf8'):
    char=bytes([byte]);trial=word+char
    if trial in dictionary:word=trial
    else:
        codes.append(dictionary[word])
        if len(dictionary)<65536:dictionary[trial]=len(dictionary)
        word=char
if word:codes.append(dictionary[word])
encoded=base64.b64encode(struct.pack('<'+'H'*len(codes),*codes)).decode()
for i in range(0,len(encoded),16000):print('HISTORY_LZW_CHUNK_'+str(i//16000).zfill(4)+'='+encoded[i:i+16000],flush=True)
