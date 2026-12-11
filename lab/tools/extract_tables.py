# Reads the mirrored game's tables as TEXT (nothing is run) and the .glb
# headers as data, and writes lab/wearables.json: pieces, colourways, which
# print UV set each colourway uses, each head's eye settings and screen shell,
# and each deck's colours and graphic placement on the logos atlas.
import re, json, os, glob
A=os.path.expanduser('~/workspace/repos/skateworld-mirror/cdn/shopifycloud/data_stories_website/assets/')
s=open(A+'VirtualShadows-tulpyutn.js',encoding='utf8').read()
def grab(start):
    # start index at '{'
    depth=0;i=start;q=None
    while True:
        c=s[i]
        if q:
            if c=='\\': i+=2; continue
            if c==q: q=None
        elif c in '`"\'': q=c
        elif c in '{[': depth+=1
        elif c in '}]':
            depth-=1
            if depth==0: return s[start:i+1]
        i+=1
def tojson(src):
    out=[];i=0;n=len(src)
    while i<n:
        c=src[i]
        if c in '`"\'':
            j=i+1;buf=[]
            while src[j]!=c:
                if src[j]=='\\': buf.append(src[j:j+2]); j+=2
                else: buf.append(src[j]); j+=1
            body=''.join(buf)
            assert '${' not in body
            out.append(json.dumps(body.replace('\\`','`'))); i=j+1
        elif c=='!' and src[i+1] in '01':
            out.append('true' if src[i+1]=='0' else 'false'); i+=2
        elif re.match(r'[A-Za-z_$]',c):
            m=re.match(r'[A-Za-z_$][\w$]*',src[i:]); w=m.group(0)
            if w in('true','false','null'): out.append(w)
            else:
                assert src[i+len(w)]==':', (w,src[i-30:i+40])
                out.append(json.dumps(w))
            i+=len(w)
        elif re.match(r'-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?',src[i:]) and (c.isdigit() or c in '-.'):
            m=re.match(r'-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?',src[i:]); out.append(repr(float(m.group(0))) if not re.fullmatch(r'-?\d+',m.group(0)) else m.group(0)); i+=len(m.group(0))
        else:
            out.append(c); i+=1
    return ''.join(out)
k=s.find('_i={version:3,step:'); assert k>0
W=json.loads(tojson(grab(k+3)))
k2=s.find('mi={version:1,mesh:`board.glb`'); assert k2>0
D=json.loads(tojson(grab(k2+3)))
print('palette',len(W['palette']),'garments',len(W['garments']),'step',W['step'])
for g in W['garments']: print(' ',g['slot'],g['id'],g['mesh'],[c['name'] for c in g['colourways']],len(g['parts']))
print('decks',[d['name'] for d in D['decks']], D.keys())
pal={p['id']:p['hex'] for p in W['palette']}
# check every cells string in glb extras is covered
import struct
def load(p):
    b=open(p,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+jl])
files={}
for p in glob.glob(A+'*.glb'):
    base=re.sub(r'-[A-Za-z0-9_]{8}\.glb$','',os.path.basename(p)); files[base]=os.path.basename(p)
slim={'step':W['step'],'slots':{'head':[], 'top':[], 'bottom':[], 'feet':[]}, 'decks':[{'name':d['name'],'colours':d['colours']} for d in D['decks']]}
for g in W['garments']:
    base=g['mesh'][:-4]; gl=load(A+files[base]); cells=gl['meshes'][0]['extras']['cells']
    cmap={}
    for part in g['parts']:
        for key,shade in part['cells'].items(): cmap[key]=(part['id'],shade)
    miss=[c for c in cells if c not in cmap]
    ways=[]
    ex0=gl['meshes'][0]['extras']
    prints=ex0.get('prints')
    for cw in g['colourways']:
        cols=[]
        for c in cells:
            if c in cmap:
                pid,shade=cmap[c]; v=cw['colours'].get(pid); hexv=v if (v or '').startswith('#') else pal.get(v,'#ff00ff')
                cols.append([hexv,shade])
            else: cols.append(['#ff00ff',0])
        if 'print' in cw and cw['print'] is None: pi=-1
        else:
            want=cw.get('print') or cw.get('variant') or g['variants'][0]
            r=g['variants'].index(want) if want in g['variants'] else -1
            pi=(prints[max(0,r)] if prints and max(0,r)<len(prints) else 0)
        ways.append({'name':cw['name'],'colours':cols,'print':pi})
    print('  check',base,'cells',len(cells),'missing',miss)
    slim['slots'][g['slot']].append({'name':g['name'],'file':files[base],'ways':ways,'clear':[c/65535 for c in ex0.get('clear',[62207,15274])]})
w=open(A+[f for f in os.listdir(A) if f.startswith('World-') and f.endswith('.js')][0],encoding='utf8').read()
k3=w.find('Kfe={Antenna:'); assert k3>0
s_keep=s; s=w; EYES=json.loads(tojson(grab(k3+4))); 
k4=w.find('Lg={version:2,key:'); assert k4>0
LG=json.loads(tojson(grab(k4+3))); s=s_keep
STYLES=['dot','ring','line','sleepy','happy','sad','angry','shard','wink','cross','heart','star','hypno','bars','laugh']
slim['eyeStyles']=STYLES
for h in ['Antenna','Cat','Punk','Shark','Spire','Cap','Bear','Round']:
    base='Head_'+h; gl=load(A+files[base]); ex=gl['meshes'][0]['extras']
    slim['slots']['head'].append({'name':h,'file':files[base],'ways':[{'name':'Default','colours':[[c,0] for c in ex['colours']]}],'eyes':EYES[h],'screen':ex.get('screen')})
def rg(e): return [e['clear'][0]/e['size'],e['clear'][1]/e['size']]
def place(e,t,n):
    r,i,a,o=t
    if r==0 and i==0: return [0,0]+rg(e)
    S=e['source']; xs=[(v*r+a)*S for v in (n[0],n[2])]; ys=[(v*i+o)*S for v in (n[1],n[3])]
    best=(-1,-1e30)
    for idx,pc in enumerate(e['pieces']):
        if pc[6]: continue
        dmin=min(min(x-pc[0],y-pc[1],pc[2]-x,pc[3]-y) for x in xs for y in ys)
        if dmin<-1e-4: continue
        sc=dmin+(4 if idx<e['full'] else 0)
        if sc>best[1]: best=(idx,sc)
    if best[0]<0: return None
    f,p,_,_,m,h,_=e['pieces'][best[0]]
    g=1 if best[0]<e['full'] else e['scale']; q=g*S/e['size']
    return [r*q,i*q,(m+(a*S-f)*g)/e['size'],(h+(o*S-p)*g)/e['size']]
for d,sd in zip(D['decks'],slim['decks']):
    gr=[[0,0]+rg(LG)]
    for e in range(len(D['boxes'])):
        t=d['graphics'][e] if e<len(d['graphics']) else [0,0,0,0]
        pl=place(LG,t,D['boxes'][e])
        if pl is None: print('  deck',d['name'],'island',e,'on no atlas piece, left plain'); pl=[0,0]+rg(LG)
        gr.append([round(v,6) for v in pl])
    sd['graphics']=gr
slim['logosKey']=LG['key']
slim['files']={k:files[k] for k in ['rider','board','clips']}
bd=load(A+files['board'])['meshes'][0]['extras']; print('board cells',len(bd['cells']), 'deck colours', len(D['decks'][0]['colours']))
out=os.path.expanduser('~/workspace/repos/skateworld-mirror/lab/wearables.json')
json.dump(slim,open(out,'w'),separators=(',',':'))
print('wrote',os.path.getsize(out))
