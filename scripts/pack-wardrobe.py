"""Build lazy wardrobe packs from the supplied sprites directory and TW itemInfo (440c8d5)."""
from pathlib import Path
import gzip, json, re, sys
root=Path(sys.argv[1])
out=Path(sys.argv[3] if len(sys.argv)>3 else 'client/assets/wardrobe')
out.mkdir(parents=True,exist_ok=True)
s=Path(sys.argv[2]).read_text('utf8')
items={}
for i,x in re.findall(r'\n\s*\[(\d+)\] = \{(.*?)\n\t\},',s,re.S):
 n=re.search(r'\n\s*identifiedDisplayName = "(.*?)"',x)
 if not n:continue
 desc=''.join(re.findall('"([^"]*)"',x.partition('\n\t\tidentifiedDescriptionName = {')[2].split('},')[0]))
 items[int(i)]=(n[1],re.sub(r'\^[A-Fa-f0-9]{6}|\s','',desc),int(re.search(r'ClassNum = (\d+)',x)[1]) if 'ClassNum = ' in x and re.search(r'ClassNum = (\d+)',x) else 0)

lookup={}
for i,(name,desc,k) in items.items():
 m=re.search('位置[:：](頭上|頭中|頭下|披肩)',desc)
 if m and k:
  slot=dict(zip(['頭上','頭中','頭下','披肩'],['head_top','head_mid','head_low','garment']))[m[1]]
  lookup[i,None]=(name,slot)
  lookup.setdefault((k,slot=='garment'),(name,slot))
def pack(data):
 if data in offsets:return offsets[data]
 if len(chunks[-1])+len(data)>262144:chunks.append(bytearray())
 ptr=[len(chunks)-1,len(chunks[-1]),len(data)]
 chunks[-1].extend(data)
 offsets[data]=ptr
 return ptr
def compact(data):return json.dumps(data,ensure_ascii=False,separators=(',',':')).encode()
def model(key):
 file=root/(key+'.json.gz')
 if not file.exists():return None
 data=json.loads(gzip.decompress(file.read_bytes()))
 poses=[[[*f['anchor'],f['layers']] for f in a['frames']] for a in data['actions']]
 if not any(f[2] for a in poses for f in a):return None
 meta=gzip.compress(compact([data['frames'],poses]),mtime=0)
 return [pack(meta),pack((root/(key+'.png')).read_bytes())]
chunks=[bytearray()]
offsets={}
catalog={}
for file in sorted(root.glob('*.json.gz')):
 key=file.name[:-8].removesuffix('_f')
 if not key.startswith(('hat_','robe_')) or key in catalog:continue
 robe=key.startswith('robe_')
 k=int((re.findall(r'\d+',key) or [-1])[-1])
 name,slot=lookup.get((k,None if key.startswith(('hat_hans','hat_repo')) else robe),(key,'garment' if robe else 'hat'))
 if robe:slot='garment'
 icon=root/('icon_'+key+'.png')
 catalog[key]=[name,slot,pack(icon.read_bytes()) if icon.exists() else None]
chunks.append(bytearray())
for key,row in list(catalog.items()):
 a,b=model(key),model(key+'_f')
 if not (a or b):
  print('no layers',key)
  del catalog[key]
 else:row.extend([a or b,b if a and b!=a else None])
for i,data in enumerate(chunks):(out/f'{i}.bin').write_bytes(data)
(out/'index.json').write_bytes(compact(catalog))
print(len(catalog),len(chunks),sum(map(len,chunks)),sum(x[1]=='hat' for x in catalog.values()))
