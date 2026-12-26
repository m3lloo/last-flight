# Makes the heads of the game from the free (CC0) MakeHuman base: python -I tools/heads/bake.py <makehuman data dir> <skin packs dir> <looks.json> <out dir>
# Only heads: the rest of the base and of the skin pictures is never used.
import sys, os, json, zipfile, io, numpy as np
from PIL import Image
D, PACK, LOOKS, OUT = sys.argv[1:5]; looks = json.load(open(LOOKS, encoding='utf8'))
V=[];VT=[];F=[];g=''
for l in open(D+'/3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
    elif p[0]=='g': g=p[1]
    elif p[0]=='f': F.append((g,[tuple(int(y)-1 for y in x.split('/')[:2]) for x in p[1:]]))
V=np.array(V);VT=np.array(VT);NV=len(V); cache={}
def T(name):
    if name not in cache:
        o=np.zeros((NV,3)); f=f'{D}/targets/{name}.target'
        for l in open(f):
            if l.strip() and l[0]!='#': a=l.split(); o[int(a[0])]=[float(x) for x in a[1:4]]
        cache[name]=o
    return cache[name]
clip=lambda v,a=0,b=1: max(a,min(b,v))
TONE={'#d8ad95':'c','#d2a285':'c','#d59e82':'c','#c99a78':'c','#b98663':'ca','#d8ad86':'a','#9a705a':'cf','#7b5848':'f','#614639':'f'}
def head(p):
    s=np.zeros((NV,3)); sex=p['fem']; age=clip(p['age']); child=p['child']; old=max(age**1.15*0.95,.13*(1-child))
    race={'c':(1,0,0),'ca':(.65,.15,.2),'a':(.1,.9,0),'cf':(.6,.1,.3),'f':(.08,0,.92)}[TONE.get(p['skin'],'c')]
    for sx,ws in (('female',sex),('male',1-sex)):
        if ws<=0: continue
        for ag,wa in (('child',child*.8),('young',(1-child*.8)*(1-old)),('old',(1-child*.8)*old)):
            if wa<=0: continue
            for r,wr in zip(('caucasian','asian','african'),race):
                if wr>0: s+=T(f'macrodetails/{r}-{sx}-{ag}')*ws*wa*wr
            fat=clip(p['fat']*(.3 if sex>.5 else .45),0,.6); thin=clip(p['gaunt']*.35,0,.5)
            for w,ww in (('maxweight',fat),('minweight',thin),('averageweight',1-fat-thin)):
                if ww>0: s+=T(f'macrodetails/universal-{sx}-{ag}-averagemuscle-{w}')*ws*wa*ww
    def two(a,v,k,inc='incr',dec='decr'):
        v=clip(v*k,-1,1)
        if abs(v)>.01: s[:]+=T(f'{a}-{inc if v>0 else dec}')*abs(v)
    def lr(a,v,k,inc='incr',dec='decr'): two('eyes/l-'+a if a.startswith('eye') else a.replace('/','/l-'),v,k,inc,dec); two('eyes/r-'+a if a.startswith('eye') else a.replace('/','/r-'),v,k,inc,dec)
    two('head/head-scale-horiz',p['wide']*(.6 if p['fem']>.5 else 1)-p['fem']*.8*(1-child),.42); two('chin/chin-width',-p['fem']*(1-child),.22); two('head/head-fat',-p['fem']*(1-child),.12); lr('cheek/cheek-bones',p['cheek'],.55); two('chin/chin-bones',p['jaw'],.6); two('chin/chin-width',p['chinW'],.55); two('chin/chin-height',p['chinL'],.5); two('chin/chin-prominent',p['chinZ'],.5)
    two('eyebrows/eyebrows-trans',p['brow'],.45,'forward','backward'); two('forehead/forehead-scale-vert',p['foreH'],.45); two('nose/nose-scale-vert',p['noseL'],.5); two('nose/nose-scale-horiz',p['noseW'],.42); two('nose/nose-nostrils-width',p['noseW'],.3); two('nose/nose-scale-depth',p['noseZ'],.55)
    two('nose/nose-hump',p['hump'],.7); two('nose/nose-point',p['tip'],.6,'up','down'); two('nose/nose-width1',-p['bridge'],.4); lr('eye-scale',p['eyeS']-1,2.2); lr('eye-corner2',p['eyeTilt']-.08,1.5,'up','down'); lr('eye-eyefold',p['hood'],-.55,'up','down'); lr('eye-bag',p['bags'],.65)
    for k in (1,2,3): lr(f'eye-height{k}',.32+.1*sex-.15*p['hood'],1)
    two('mouth/mouth-angles',.22+.1*sex,1,'up','down')
    two('mouth/mouth-scale-horiz',p['mouthW'],.5); two('mouth/mouth-upperlip-height',p['lipU'],.6); two('mouth/mouth-upperlip-volume',p['lipU'],.5); two('mouth/mouth-lowerlip-height',p['lipL']-.35,.5); two('mouth/mouth-lowerlip-volume',p['lipL']-.3,.45)
    two('head/head-fat',p['fat']-p['gaunt'],.3); lr('cheek/cheek-volume',p['fat']-p['gaunt'],.5); two('neck/neck-double',p['sag']+p['fat']*.4,.45); lr('ears/ear-scale',p['ear']-1,1.6)
    o=V+s; o[:,0]*=1-.055*sex*(1-child); return o
# ---- which part of the base
Vm=head({**next(iter(looks.values())),**dict(wide=0,cheek=0,jaw=0)})
low=V[:,1].min
sel=[(g,f) for g,f in F if g in('body',) and min(V[a][1] for a,_ in f)>5.05 and max(abs(V[a][0]) for a,_ in f)<1.35 and not (min(V[a][1] for a,_ in f)<5.6 and max(abs(V[a][0]) for a,_ in f)>.95)]
U0,U1=np.array([.641,.149])-.004,np.array([.994,.818])+.004
def part(f): # which island of the picture
    u=VT[f[0][1]]
    return 0 if (u[0]>.637 and u[1]>.145 and u[1]<.822) else 1 if u[1]<.14 and u[0]>.7 else 2 if u[0]<.16 else 3
ids={};uv=[];src=[];kind=[];tri=[]
def vid(a,t,k):
    key=(a,t if k in(0,) else -1,k)
    if key not in ids: ids[key]=len(src); src.append(a); kind.append(k); uv.append((VT[t]-U0)/(U1-U0) if k==0 else (0,0))
    return ids[key]
for _,f in sel:
    k=part(f); q=[vid(a,t,k) for a,t in f]; tri.append(q[:3]); tri.append([q[0],q[2],q[3]])
src=np.array(src);kind=np.array(kind);uv=np.array(uv);tri=np.array(tri); n=len(src)
print('points',n,'triangles',len(tri),{int(k):int((kind==k).sum()) for k in set(kind)})
def grp(name): return np.array(sorted({a for g,f in F if g==name for a,_ in f}))
eyeL=grp('helper-l-eye')
lash=[]; # strips along the lids: rows of quads
for k,nm in enumerate(('helper-l-eyelashes-2','helper-l-eyelashes-1','helper-r-eyelashes-2','helper-r-eyelashes-1')):
    for g,f in F:
        if g==nm: lash.append((k,[a for a,_ in f]))
lid=sorted({a for _,f in lash for a in f}); lmap={a:i for i,a in enumerate(lid)}; lt=[]
for k,f in lash: q=[lmap[a] for a in f]; lt+= [q[:3],[q[0],q[2],q[3]]]
from scipy.spatial import cKDTree
near=cKDTree(V[src]).query(V[lid])[0]*10 # how far a lash point is from the skin: 0 = root
teethU,teethL=grp('helper-upper-teeth'),grp('helper-lower-teeth')
allv=np.concatenate([src,lid]); names=list(looks); P=[];meta={}
chinSel=[i for i in range(n) if kind[i]==0 and abs(V[src[i]][0])<.08 and V[src[i]][2]>.9 and V[src[i]][1]<6.75]
for nm in names:
    h=head(looks[nm]); y0=h[src[chinSel]][:,1]; c=h[src[chinSel]]; front=c[c[:,2]>c[:,2].max()-.12]; chin=front[:,1].min()
    ear=h[grp('body')]; e=h[src[(kind==0)&(np.abs(V[src][:,0])>.8)]]; z0=e[:,2].mean()
    eL=h[eyeL]; ec=(eL.min(0)+eL.max(0))/2; er=(eL[:,0].max()-eL[:,0].min())/2
    o=np.array([0,chin,z0]); q=(h[allv]-o)*10; P.append(q); tu=(h[teethU]-o)*10; tl=(h[teethL]-o)*10
    meta[nm]=dict(eye=((ec-o)*10).round(3).tolist(),er=round(float(er*10),3),tz=round(float(tu[:,2].max()),3),ty=round(float(tu[:,1].min()),3),tw=round(float(tu[:,0].max()),3),crown=round(float(q[:n,1].max()),3))
P=np.array(P); mean=P.mean(0); X=(P-mean).reshape(len(names),-1); Uu,Sg,Vt=np.linalg.svd(X,full_matrices=False); K=min(30,len(names)-1); C=Uu[:,:K]*Sg[:K]; B=Vt[:K]
sc=np.abs(B).max(1); Bq=np.round(B/sc[:,None]*127).astype(np.int8); C=C*sc/127
err=np.abs(C@Bq+0-X).reshape(len(names),-1,3).max(); print('largest error cm',err.round(3))
# ---- muscles
E='expression/units/caucasian/'
pos=(V-np.array([0,V[src[chinSel]][:,1].min(),0]))*10
x=pos[:,0]; sw=lambda s,w=.9: (lambda t:t*t*(3-2*t))(np.clip((x*s+w)/(2*w),0,1))[:,None]
U=lambda nme:T(E+nme)*10
ch={}
def both(name,l,r): ch[name+'0']=l; ch[name+'1']=r
def split(name,d): both(name,d*sw(1),d*sw(-1))
both('browIn',U('eyebrows-left-inner-up')*1.3,U('eyebrows-right-inner-up')*1.3); both('browOut',U('eyebrows-left-extern-up')*.75,U('eyebrows-right-extern-up')*.75); both('browLow',U('eyebrows-left-down')*.8,U('eyebrows-right-down')*.8)
both('blink',U('eye-left-closure'),U('eye-right-closure')); both('lidUp',U('eye-left-opened-up')*.8,U('eye-right-opened-up')*.8); both('squint',U('eye-left-slit')*.42,U('eye-right-slit')*.42)
both('noseUp',U('nose-left-elevation')*.8,U('nose-right-elevation')*.8); both('flare',U('nose-left-dilatation')*1.4,U('nose-right-dilatation')*1.4)
split('lipUp',U('mouth-elevation')*.6); split('smile',U('mouth-corner-puller')*.62); split('frown',U('mouth-depression')*.75); split('stretch',U('mouth-retraction')*.7); split('dimple',U('mouth-retraction')*.35+U('mouth-corner-puller')*.1)
one=dict(jaw=U('mouth-open')*.9,pucker=U('mouth-pursing')*.45,funnel=U('mouth-eversion')*.6,press=U('mouth-compression')*.42,lowerDown=U('mouth-depression-retraction')*.5); ch.update(one)
chans=[]; bi=[];bd=[]
for k,d in ch.items():
    d=d[allv]; ix=np.where(np.abs(d).max(1)>.006)[0]; m=np.abs(d[ix]).max() if len(ix) else 1; chans.append([k,len(ix),round(float(m/127),7)]); bi.append(ix.astype(np.uint16)); bd.append(np.round(d[ix]/m*127).astype(np.int8))
# ---- how strongly the jaw carries a point: upper or lower lip
jw=np.clip(-U('mouth-open')[allv][:,1]/(-U('mouth-open')[allv][:,1]).max(),0,1)
buf=io.BytesIO(); offs={}
def put(k,a):
    while buf.tell()%4: buf.write(b'\0')
    offs[k]=[buf.tell(),int(a.size)]; buf.write(a.tobytes())
put('mean',(mean*1000).round().astype(np.int16) if np.abs(mean).max()<32 else mean.astype(np.float32)); put('basis',Bq); put('uv',(uv*65535).round().clip(0,65535).astype(np.uint16)); put('kind',kind.astype(np.uint8)); put('tri',tri.astype(np.uint16)); put('lashTri',(np.array(lt)+n).astype(np.uint16)); put('lashOut',(np.clip(near/near.max(),0,1)*255).astype(np.uint8)); first={}; canon=np.array([first.setdefault(int(a),i) for i,a in enumerate(src)]); ear=np.abs(T('ears/l-ear-wing-incr')+T('ears/r-ear-wing-incr'))[src].max(1); ear=ear>ear.max()*.22; lipd=sum(np.abs(T(f'mouth/mouth-{w}lip-volume-incr')).max(1)/np.abs(T(f'mouth/mouth-{w}lip-volume-incr')).max() for w in('upper','lower'))[src]; print('ear points',ear.sum(),'lip points',(lipd>.4).sum())
skinpt=np.where(kind==0)[0]; far=np.where(kind==3)[0]; uv[far]=uv[skinpt[cKDTree(V[src[skinpt]]).query(V[src[far]])[1]]]; off=[i for i,(k,_) in enumerate(offs.items()) if k=='uv']
put('uv2',(uv*65535).round().clip(0,65535).astype(np.uint16)); put('canon',canon.astype(np.uint16)); put('ear',ear.astype(np.uint8)); put('lip',(np.clip(lipd,0,1)*255).astype(np.uint8)); put('jaw',(jw*255).astype(np.uint8)); put('chI',np.concatenate(bi)); put('chD',np.concatenate(bd))
SK={ 'yf':('onlytheghosts_young_eurasian_female',),'ff':('toigo_light_skin_female_freckles',),'mf':('onlytheghosts_middle_aged_eurasian_female',),'of':('onlytheghosts_old_eurasian_female',),'df':('callharvey3d_midtoned_female',),
 'ym':('toigo_light_skin_male_freckles',),'bm':('toigo_light_skin_male_bronze',),'sm':('jartur69_middleage_slavic_male_with_genitals_and_beard',),'om':('onlytheghosts_old_eurasian_male',),'am':('mindfront_skin_male_african_middleage',)}
Z=[zipfile.ZipFile(f'{PACK}/dl_{z}/{z}.zip') for z in('skins01','skins02')]; W,H=512,960; layers=[];means=[]
tr=cKDTree(uv[kind==0])
yy,xx=np.mgrid[0:H,0:W]; cover=tr.query(np.stack([xx/W,1-yy/H],-1).reshape(-1,2))[0].reshape(H,W)
for k,(name,) in SK.items():
    for z in Z:
        for e in z.namelist():
            if e.startswith('skins/'+name+'/') and e.endswith('.png') and 'NRM' not in e and 'SPEC' not in e:
                im=Image.open(io.BytesIO(z.read(e))).convert('RGB'); w,h=im.size; c=im.crop((int(U0[0]*w),int((1-U1[1])*h),int(U1[0]*w),int((1-U0[1])*h))).resize((W,H),Image.LANCZOS)
                a=np.asarray(c).astype(float)/255
                # the cheek and forehead give the tone of the picture
                pv=V[src]; ck=(kind==0)&(np.abs(np.abs(pv[:,0])-.42)<.12)&(np.abs(pv[:,1]-6.95)<.12)&(pv[:,2]>.9); px=(uv[ck]*[W,H]).astype(int); lin=a[H-1-px[:,1].clip(0,H-1),px[:,0].clip(0,W-1)]**2.2; mn=lin.mean(0)
                a[cover>.03]=mn**(1/2.2) # nothing outside the head
                Image.fromarray((a*255).astype(np.uint8)).save(f'{OUT}/{k}.webp',quality=82,method=6); layers.append(k); means.append(mn.round(4).tolist()); print(k,mn.round(3),os.path.getsize(f'{OUT}/{k}.webp')//1024,'KB')
open(f'{OUT}/heads.bin','wb').write(buf.getvalue())
json.dump(dict(n=n,nl=len(lid),k=K,offs=offs,chans=chans,names=names,coef=[[round(float(v),5) for v in r] for r in C],meta=meta,skins=layers,tone=means),open(f'{OUT}/heads.json','w'))
print('bin',len(buf.getvalue())//1024,'KB')
