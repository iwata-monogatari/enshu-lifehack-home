"""python collect.py CACHE_DIR. Read e-Stat workbooks and MLIT 2026 Shizuoka land point files."""
import io,json,re,sys,zipfile,unicodedata
from pathlib import Path
from urllib.request import urlopen
import openpyxl
base=Path(__file__).parent
cache=Path(sys.argv[1])
cache.mkdir(exist_ok=True,parents=True)
def fetch(name,url):
 p=cache/name
 if not p.exists():p.write_bytes(urlopen(url,timeout=90).read())
 return p
codes='22130 22211 22213 22216 22221 22223 22224 22461'.split()
names='浜松市 磐田市 掛川市 袋井市 湖西市 御前崎市 菊川市 森町'.split()
def norm(s):return unicodedata.normalize('NFKC',s).replace('（再掲）','').replace('(再掲)','')
def label(s):return norm(s.split('_',1)[-1])
def code(s):return s.split('_')[0]
def source(f):return 'https://www.e-stat.go.jp/stat-search/file-download?statInfId=0000'+str(f)+'&fileKind=0'
tables={}
def table(f,index=2):
 p=cache/(str(f)+'.enshu.json')
 if not p.exists():
  w=openpyxl.load_workbook(fetch(str(f)+'.xlsx',source(f)),read_only=True,data_only=True)
  a=[r for i,r in enumerate(w.active.values) if i<10 or code(str(r[index])) in codes]
  p.write_text(json.dumps(a,ensure_ascii=False),encoding='utf8')
 a=json.loads(p.read_text(encoding='utf8'))
 tables[f]=[norm(a[0][0].split('　')[0]+' '+a[1][0].split('　')[0]),source(f)]
 return a
out=[]
seen={tuple(x['v']) for x in json.loads((base/'metrics.json').read_text(encoding='utf8'))}
titles=set()
def add(tag,title,unit,vals,key):
 # Only count data on a common basis. No X, unknown, missing or suppressed values.
 if not all(type(v)==int or v in ('-','－') for v in vals):return
 v=tuple(0 if x in ('-','－') else x for x in vals)
 if sum(x>0 for x in v)<5 or v in seen or title in titles:return
 assert len(v)==8 and len(set(v))>1
 seen.add(v);titles.add(title)
 out.append([str(f)+'-'+key,tag,title,unit,v])
for f in (40067884,40067885):
 d=table(f,1)
 rows={code(r[1]):r for r in d[10:]}
 for j,c in enumerate(d[5][2:],2):
  if '管理,補助' in norm(c) or '分類不能' in c or '全産業' in c:continue
  k=code(c)
  g={'50':'買い物','56':'買い物','57':'買い物','58':'買い物','59':'買い物','60':'買い物','76':'食事','77':'食事','78':'暮らし','79':'暮らし','80':'余暇','81':'教育','82':'教育','83':'医療','84':'医療','85':'福祉'}.get(k[:2],'産業')
  add(g,label(c)+'の'+('事業所数' if f==40067884 else '従業者数'),'事業所' if f==40067884 else '人',[rows[i][j] for i in codes],k)
 print(f,len(out),flush=True)
for f,start in [(32148963,6),(32151924,5),(32222044,5),(32177796,5),(32178487,6)]:
 d=table(f)
 groups={}
 for r in d[10:]:
  if code(r[3])!='0' or (f==32178487 and code(r[4])!='0'):continue
  groups.setdefault(tuple(r[4:start]),{})[code(r[2])]=r
 for group,rows in groups.items():
  age=label(group[-1])
  if '不詳' in age or '15歳未満'==age:continue
  heading='' if age=='総数' else age+'の'
  for j,c in enumerate(d[7][start:],start):
   name=label(c)
   if '不詳' in name:continue
   if f==32148963:
    if code(group[0]) in ('0','3'):continue
    title=label(group[0])+('' if name=='総数' else '・'+name)+('（世帯主'+age+'）' if heading else '')
    tag='住居'
   if f==32151924:
    title=('一般世帯' if name=='総数' else name)+('（世帯主'+age+'）' if heading else '')
    tag='家族'
   if f==32222044:
    if j not in (5,7,8,9,10,12,13,16,17,18,20,21,23):continue
    title=heading+'就業者数・'+name.replace('従業・通学','従業').replace('常住地による人口','居住地で集計').replace('従業地・通学地による人口','勤務先で集計').replace('人口','')
    tag='通勤'
   if f==32177796:
    if j not in (6,8,9,12,13,14,17,18,19,21,22,23):continue
    title=heading+'人口・5年前との比較（'+name.replace('現住所','同じ住所')+'）'
    tag='転入転出'
   if f==32178487:
    if j==6:continue
    title=heading+'人口・居住期間 '+name
    tag='居住年数'
   add(tag,title,'世帯' if f in (32148963,32151924) else '人',[rows[i][j] for i in codes],'-'.join(map(code,group))+'-'+str(j))
 print(f,len(out),flush=True)
f=32222185
d=table(f,3)
rows={code(r[3]):r for r in d[10:] if code(r[0])=='0'}
for j,c in enumerate(d[7][5:],5):
 if code(c)[:2] not in ('22','23'):continue
 add('通勤',label(c)+'への通勤者数（15歳以上・居住地別）','人',[rows[i][j] for i in codes],code(c))
print(f,len(out),flush=True)
lands=[]
coords=[]
for l in ['L01','L02']:
 url=f'https://nlftp.mlit.go.jp/ksj/gml/data/{l}/{l}-26/'+('/' if l=='L01' else '')+l+'-26_22_GML.zip'
 z=zipfile.ZipFile(fetch(l+'-26.zip',url))
 data=json.loads(z.read(next(x for x in z.namelist() if x.endswith('.geojson'))).decode('utf-8-sig'))
 for x in data['features']:
  def get(i):return x['properties'][f'{l}_{i:03d}']
  a=l=='L01'
  c=get(1 if a else 20)
  if c in ('22138','22139','22140'):c='22130'
  if c not in codes or get(2 if a else 1)!='000':continue
  n=codes.index(c)
  addr=norm(get(25 if a else 22)).replace('静岡県','').replace('周智郡','').strip()
  assert addr.startswith(names[n]),addr
  history=[get((105 if a else 99)-k) for k in range(11)]
  assert history[0]==get(8 if a else 6)>0
  coords.append([round(n,6) for n in x["geometry"]["coordinates"][::-1]])
  lands.append([n,1 if a else 7,addr,get(48 if a else 45),get(50 if a else 46),get(27 if a else 24),get(42 if a else 39),get(47 if a else 44),history])
assert len(out)+191>=1910 and len(set(x[0] for x in out))==len(out)
print('land',len(lands),[sum(p[0]==i for p in lands) for i in range(8)])
(base/'details.json').write_text(json.dumps(dict(sources=tables,rows=out,land=lands),ensure_ascii=False,separators=(',',':')),encoding='utf8')

schoolFile=fetch('schools.zip','https://nlftp.mlit.go.jp/ksj/gml/data/P29/P29-21/P29-21_22_GML.zip')
schools=[]
for x in json.loads(zipfile.ZipFile(schoolFile).read('P29-21_22.geojson').decode('utf-8-sig'))['features']:
 p=x['properties']
 if p['P29_003'] not in (16001,16002,16011,16013):continue
 if p['P29_001'] not in codes and not p['P29_001'].startswith('2213'):continue
 schools.append([*x['geometry']['coordinates'][::-1],p['P29_004'],p['P29_003']])
assert len(coords)==len(lands) and len(schools)>150
(base/'../../public/search/places.json').write_text(json.dumps(dict(coords=coords,schools=schools),ensure_ascii=False,separators=(',',':')),encoding='utf8')
