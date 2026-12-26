"""py -I build-roads.py <gtageolib routes.json> <out roads.bin>. Road data: GTADB.ORG, CC BY 4.0. Straight chains are merged so routes are quick to compute."""
import json,sys,struct,math,collections as C
r=json.load(open(sys.argv[1],encoding='utf-8'));N=r['roads']['nodes'];E=C.defaultdict(list);print('classes',r['classes'],C.Counter(w[1] for w in r['roads']['ways']).most_common())
seg=[]
for w in r['roads']['ways']:
    if w[1]==11:continue  # train tracks
    ids,cls,_,mph,fwd,back=w[:6];one=1 if fwd>0 and back==0 else 2 if back>0 and fwd==0 else 0;ids=ids[::-1] if one==2 else ids
    seg+=[(a,b,1 if one else 0,min(255,round(mph or 30))) for a,b in zip(ids,ids[1:]) if a!=b and not (N[a][3]&8 or N[b][3]&8)]  # flag 8 = boat lane
out=C.defaultdict(list)
for i,s in enumerate(seg):out[s[0]].append(i);out[s[1]].append(i)
def through(n):
    if len(out[n])!=2:return False
    a,b=(seg[i] for i in out[n]);return a[2]==b[2] and abs(a[3]-b[3])<3 and (not a[2] or (a[1]==n)!=(b[1]==n))
used=[False]*len(seg);chains=[]
def walk(i,n):
    s=seg[i];used[i]=True;pts=[n,s[1] if s[0]==n else s[0]]
    while through(pts[-1]) and pts[-1]!=n:
        k=[j for j in out[pts[-1]] if not used[j]]
        if not k:break
        used[k[0]]=True;t=seg[k[0]];pts.append(t[1] if t[0]==pts[-1] else t[0])
    if s[2] and s[0]!=n:pts=pts[::-1]
    chains.append((s[2],s[3],pts))
for n in list(out):
    if not through(n):
        for i in out[n]:
            if not used[i]:walk(i,n)
for i in range(len(seg)):
    if not used[i]:walk(i,seg[i][0])
ids={};ends=[]
def nid(n):
    if n not in ids:ids[n]=len(ends);ends.append(n)
    return ids[n]
def q(n):return max(0,min(65535,round((N[n][0]+16384)*2))),max(0,min(65535,round((16384-N[n][1])*2)))
body=[]
for one,mph,p in chains:
    a,b=nid(p[0]),nid(p[-1]);L=sum(math.dist(N[u][:2],N[v][:2]) for u,v in zip(p,p[1:]))
    keep=[p[0]];# drop points that add under a metre
    for i in range(1,len(p)-1):
        x0,y0=N[keep[-1]][:2];x1,y1=N[p[i]][:2];x2,y2=N[p[i+1]][:2];d=math.hypot(x2-x0,y2-y0) or 1
        if abs((x2-x0)*(y0-y1)-(x0-x1)*(y2-y0))/d>1 or math.hypot(x1-x0,y1-y0)>400:keep.append(p[i])
    body.append((a,b,one,mph,L,keep[1:]))
f=open(sys.argv[2],'wb');f.write(struct.pack('<III',len(ends),len(body),sum(len(b[5]) for b in body)));f.write(b''.join(struct.pack('<HH',*q(n)) for n in ends))
f.write(b''.join(struct.pack('<II',a|one<<31,b) for a,b,one,mph,L,k in body));f.write(b''.join(struct.pack('<HH',min(65535,round(L*2)),len(k)|mph<<8 if len(k)<256 else 0) for a,b,one,mph,L,k in body));f.write(b''.join(struct.pack('<HH',*q(n)) for b in body for n in b[5]));print('nodes',len(ends),'edges',len(body),'bytes',f.tell(),'longest chain',max(len(b[5]) for b in body))
