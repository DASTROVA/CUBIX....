import bmesh,numpy as np
# CUBIX modellari: Blender'da yasaladi -> models.js (geometriya) va icons.js (ikonkalar)
import bpy,bmesh,math,sys,base64,struct,json,os
from mathutils import Vector,Euler
OUT,TMP=sys.argv[1],sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
MODELS={}
def rgb(h): h=h.lstrip('#');return [int(h[i:i+2],16) for i in (0,2,4)]
# Barcha koordinatalar o'yinniki: y - yuqori, -z - oldi
def prim(kind,size,pos,rot=(0,0,0),bevel=.0,taper=1.0,seg=8):
    bm=bmesh.new()
    if kind=='box':
        bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts:
            k=taper if v.co.y>0 else 1;v.co.x*=size[0]*k;v.co.y*=size[1];v.co.z*=size[2]*k
    elif kind=='cyl':
        bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=.5,radius2=.5*taper,depth=1)
        bmesh.ops.rotate(bm,verts=bm.verts,matrix=Euler((-math.pi/2,0,0)).to_matrix())
        for v in bm.verts: v.co.x*=size[0];v.co.y*=size[1];v.co.z*=size[2]
    elif kind=='ball':
        bmesh.ops.create_icosphere(bm,subdivisions=1,radius=.5)
        for v in bm.verts: v.co.x*=size[0];v.co.y*=size[1];v.co.z*=size[2]
    b=min(bevel,min(size)*.3)
    if b>.004: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=b,segments=1,affect='EDGES',profile=.5)
    m=Euler(rot).to_matrix()
    for v in bm.verts: v.co=m@v.co+Vector(pos)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bmesh.ops.triangulate(bm,faces=bm.faces)
    bm.normal_update()
    tris=[([tuple(v.co) for v in f.verts],tuple(f.normal)) for f in bm.faces]
    bm.free();return tris
class Model:
    def __init__(s,name): s.parts={};MODELS[name]=s
    def add(s,tris,color,part='',pivot=(0,0,0),anim=None,sign=0):
        p=s.parts.setdefault(part,{'pivot':pivot,'anim':anim,'sign':sign,'tris':[]})
        p['tris']+=[(v,n,rgb(color)) for v,n in tris]
    def box(s,size,pos,color,bevel=.04,taper=1.0,rot=(0,0,0),**k): s.add(prim('box',size,pos,rot,bevel,taper),color,**k)
    def cyl(s,size,pos,color,taper=1.0,rot=(0,0,0),seg=8,**k): s.add(prim('cyl',size,pos,rot,0,taper,seg),color,**k)
    def ball(s,size,pos,color,rot=(0,0,0),**k): s.add(prim('ball',size,pos,rot),color,**k)
    def eyes(s,y,z,x,c='#161010',white='#ffffff',size=.085,**k):
        for a in (-x,x):
            if white: s.box((size,size,.03),(a,y,z),white,0,**k)
            s.box((size*.55,size*.65,.03),(a,y-.005,z-.018),c,0,**k)
    def legs(s,color,h,x,z,w=.16,hoof='#3b2a1c',hh=.1,joint=True):
        for a in (-x,x):
            for b in ((-z,z) if z else (0,)):
                sign=1 if a*(-1 if b>0 else 1)>0 else -1
                k=dict(part=f'leg{a}{b}',pivot=(a,h,b),anim='leg',sign=sign)
                if joint:
                    s.box((w*1.3,h*.55,w*1.35),(a,h*.74,b),color,.04,1.15,**k)
                    s.box((w*.85,h*.5,w*.85),(a,h*.3,b),color,.02,**k)
                else: s.box((w,h,w),(a,h/2,b),color,.03,**k)
                s.box((w*1.2,hh,w*1.35),(a,hh/2,b-.02),hoof,.03,.85,**k)

# ---------- MOBLAR ----------
m=Model('tuya')
S,D,L,H='#c99a55','#a87a3c','#dcb677','#4a3624'
m.box((.66,.56,1.2),(0,1.3,0),S,.14);m.box((.54,.18,.9),(0,1.02,0),L,.06)
for z in (-.3,.34): m.box((.48,.4,.46),(0,1.72,z),S,.11,.45)
m.box((.26,.28,.5),(0,1.36,-.72),S,.07,rot=(math.radians(22),0,0));m.box((.23,.74,.26),(0,1.7,-.92),S,.07,rot=(math.radians(-12),0,0))
m.box((.34,.3,.42),(0,2.15,-1.07),S,.08);m.box((.25,.2,.27),(0,2.07,-1.37),L,.06);m.box((.2,.028,.04),(0,2.02,-1.5),H,0)
for s in (-1,1):
    m.box((.04,.035,.025),(s*.065,2.12,-1.51),H,0);m.box((.025,.09,.1),(s*.17,2.2,-1.15),'#ffffff',0);m.box((.025,.06,.065),(s*.182,2.19,-1.17),'#161010',0)
    m.box((.04,.035,.15),(s*.175,2.28,-1.15),D,.008);m.box((.08,.15,.055),(s*.13,2.36,-.95),D,.015,.55,rot=(0,0,math.radians(-s*18)))
m.box((.27,.22,.04),(0,2.07,-1.32),'#b3261e',.008)
m.box((.08,.5,.08),(0,1.17,.66),D,.02,rot=(math.radians(-14),0,0));m.box((.13,.16,.13),(0,.88,.73),H,.03)
m.box((.7,.045,.38),(0,1.6,.02),'#b3261e',.008)
for s in (-1,1):
    m.box((.035,.5,.56),(s*.345,1.34,.02),'#b3261e',.008);m.box((.02,.06,.58),(s*.366,1.11,.02),'#1f4e8c',0);m.box((.02,.035,.58),(s*.366,1.55,.02),'#e8c33c',0)
    for z in (-.16,.02,.2):
        m.box((.02,.12,.12),(s*.367,1.34,z),'#e8c33c',0,rot=(math.radians(45),0,0));m.box((.02,.06,.06),(s*.378,1.34,z),'#1f4e8c',0,rot=(math.radians(45),0,0))
        m.box((.035,.12,.05),(s*.365,1.02,z),'#e8c33c',.008)
m.legs(D,1.05,.22,.45,.15,H,.11)

m=Model('qoy')
W,F='#f1ead9','#6e5442'
m.box((.58,.5,.82),(0,.72,0),W,.12)
for x,y,z,d in [(-.24,.88,-.25,.3),(.22,.92,-.05,.32),(-.1,.98,.14,.34),(.18,.86,.3,.3),(-.25,.72,.22,.28),(.27,.68,-.22,.28),(0,.94,-.26,.3),(0,.74,.4,.3),(-.27,.66,-.08,.26),(.27,.7,.15,.26)]:
    m.ball((d,d,d),(x,y,z),'#fbf6ea',rot=(x*4,z*4,y))
m.box((.32,.36,.34),(0,1.0,-.56),F,.09);m.box((.22,.18,.14),(0,.91,-.75),'#8a6c57',.05);m.ball((.32,.2,.26),(0,1.2,-.52),'#fbf6ea')
for s in (-1,1): m.box((.18,.07,.1),(s*.24,1.06,-.52),F,.02,rot=(0,0,-s*.4))
m.eyes(1.06,-.735,.09);m.box((.1,.03,.02),(0,.87,-.825),'#3b2a1c',0);m.ball((.18,.18,.18),(0,.8,.45),W)
m.legs('#5b4636',.5,.18,.27,.12)

m=Model('sigir')
B,W='#6b4330','#f4f1ea'
m.box((.72,.66,1.12),(0,.87,0),B,.13);m.box((.74,.34,.34),(0,.99,.16),W,.08);m.box((.3,.04,.3),(.16,1.2,-.24),W,.01);m.box((.04,.26,.3),(-.36,.82,-.22),W,.01)
m.box((.32,.14,.3),(0,.5,.26),'#e6a2a0',.06)
m.box((.46,.46,.42),(0,1.2,-.72),B,.1);m.box((.36,.2,.18),(0,1.07,-.98),'#e6a2a0',.06);m.box((.16,.2,.04),(0,1.32,-.945),W,0)
for s in (-1,1):
    m.box((.05,.04,.02),(s*.09,1.09,-1.075),'#6e3f3d',0);m.cyl((.09,.2,.09),(s*.25,1.52,-.7),'#e8e0c8',.15,rot=(0,0,-s*.5));m.box((.2,.1,.08),(s*.31,1.32,-.68),B,.03,rot=(0,0,-s*.25))
m.eyes(1.27,-.94,.15)
m.box((.06,.55,.06),(0,.85,.6),B,.01,rot=(-.2,0,0));m.box((.11,.16,.11),(0,.55,.66),'#2a1c14',.03)
m.legs('#5a3828',.58,.25,.4,.17)

m=Model('tovuq')
W='#fafafa';O='#f0a020'
m.box((.34,.3,.42),(0,.43,.02),W,.1);m.box((.26,.22,.12),(0,.56,.24),'#ececec',.04,.6,rot=(-.5,0,0))
for s in (-1,1): m.box((.06,.2,.3),(s*.19,.45,.03),'#e4e4e4',.025)
m.box((.22,.28,.2),(0,.7,-.2),W,.07);m.box((.12,.06,.13),(0,.69,-.35),O,.015,.7);m.box((.05,.08,.04),(0,.61,-.31),'#d62828',.01)
for i,z in enumerate((-.25,-.2,-.15)): m.box((.05,.08+(i==1)*.03,.05),(0,.88,z),'#d62828',.012)
m.eyes(.76,-.305,.07,size=.06)
m.legs(O,.3,.09,0,.05,O,.04,False)

m=Model('soya')
P,DP='#2a1b3d','#160d24'
m.box((.55,.62,.32),(0,1.0,0),P,.08,.85);m.box((.62,.2,.36),(0,1.3,0),DP,.07)
m.box((.42,.42,.4),(0,1.68,0),P,.1);m.box((.5,.16,.48),(0,1.9,.02),DP,.06,.7);m.box((.3,.22,.04),(0,1.66,-.2),DP,.01)
m.eyes(1.7,-.22,.09,'#ffb020',None,.13)
for s in (-1,1): m.box((.13,.7,.13),(s*.4,.98,-.04),DP,.03,1.3,rot=(.2,0,-s*.1))
for x in (-.18,.02,.2): m.box((.1,.24,.1),(x,.66,.12),DP,.02,1.6)
m.legs(DP,.62,.17,0,.14,'#0c0714',.09)

m=Model('orgimchak')
m.ball((.72,.5,.74),(0,.48,.22),'#2b2420');m.ball((.3,.18,.3),(0,.7,.28),'#8a1f10');m.box((.42,.32,.36),(0,.42,-.28),'#3a302a',.1)
for s in (-1,1):
    m.box((.07,.12,.07),(s*.1,.29,-.47),'#e8e0c8',.02,1.8)
    for i,z in enumerate((-.28,-.04,.2,.44)):
        k=dict(part=f'leg{s}{i}',pivot=(s*.2,.45,z*.6),anim='leg',sign=(1 if (i%2==0)==(s>0) else -1)*.45)
        m.box((.46,.085,.085),(s*.46,.56,z*.9),'#1a1512',.02,rot=(0,(i-1.5)*.18*s,s*.5),**k)
        m.box((.08,.66,.08),(s*.74,.36,z*1.12),'#1a1512',.02,rot=(0,0,s*.18),**k)
m.eyes(.5,-.465,.1,'#ff2020',None,.09);m.eyes(.58,-.45,.05,'#ff5040',None,.05)

m=Model('kiyik')
C,C2,G='#7a63c8','#9a86e0','#8ff0ff'
m.box((.46,.48,.94),(0,1.02,0),C,.12);m.box((.36,.14,.7),(0,.8,0),'#c9bcf5',.05)
m.box((.2,.52,.22),(0,1.3,-.46),C,.05,rot=(-.35,0,0));m.box((.3,.3,.36),(0,1.58,-.62),C2,.08);m.box((.18,.15,.16),(0,1.52,-.85),'#c9bcf5',.04);m.box((.08,.05,.02),(0,1.54,-.94),'#2a1d55',0)
m.eyes(1.62,-.81,.09)
for s in (-1,1):
    m.box((.055,.5,.055),(s*.14,1.93,-.56),G,.01,rot=(0,0,-s*.3));m.box((.05,.26,.05),(s*.3,2.08,-.6),G,.01,rot=(0,0,-s*1.0));m.box((.05,.22,.05),(s*.18,2.05,-.7),G,.01,rot=(-.8,0,0))
    m.box((.14,.08,.06),(s*.2,1.7,-.54),C,.02,rot=(0,0,s*.4))
for x,z in ((.1,-.2),(-.12,.1),(.08,.3)): m.box((.07,.02,.07),(x,1.265,z),G,0)
m.ball((.16,.16,.16),(0,1.12,.52),G)
m.legs('#4a3a86',.82,.16,.33,.11,G,.09)

m=Model('koz')
m.ball((.86,.86,.82),(0,1.0,0),'#2a1747');m.cyl((.56,.08,.56),(0,1.0,-.38),'#f4f0ff',rot=(math.pi/2,0,0),seg=12);m.cyl((.3,.05,.3),(0,1.0,-.43),'#c020e0',rot=(math.pi/2,0,0),seg=10);m.box((.07,.22,.03),(0,1.0,-.465),'#10061c',.01);m.box((.06,.06,.02),(.07,1.07,-.47),'#ffffff',0)
for s in (-1,1): m.box((.5,.07,.3),(s*.55,1.1,.05),'#5d3f8f',.02,rot=(0,0,s*.3),part=f'wing{s}',pivot=(s*.3,1.05,0),anim='wing',sign=s)
for x,l in ((-.24,.4),(0,.55),(.24,.4)):
    m.box((.09,l,.09),(x,.6-l/2+.1,.1),'#5d3f8f',.02);m.ball((.13,.13,.13),(x,.68-l,.1),'#c020e0')

m=Model('ajdar')
A,B2,C,Y='#2a1d55','#3c2a78','#57e6ff','#fff27a'
m.box((1.2,1.0,2.1),(0,1.0,0),A,.3);m.box((.9,.4,1.7),(0,.6,0),'#6a4fd0',.14)
m.box((.7,.66,.8),(0,1.2,-1.15),A,.18);m.box((.9,.72,.86),(0,1.45,-1.72),B2,.2);m.box((.62,.34,.55),(0,1.25,-2.28),B2,.12);m.box((.56,.14,.5),(0,1.0,-2.24),'#6a4fd0',.05)
m.eyes(1.62,-2.16,.27,'#10061c',Y,.2)
for s in (-1,1):
    m.cyl((.18,.7,.18),(s*.3,2.02,-1.45),Y,.1,rot=(.6,0,-s*.25));m.box((.1,.08,.04),(s*.16,1.34,-2.56),C,.01)
    for z in (-2.1,-2.3,-2.48): m.cyl((.07,.14,.07),(s*.24,1.1,z),'#ffffff',.05,rot=(math.pi,0,0),seg=5)
    for z in (-.55,.6):
        m.box((.3,.55,.34),(s*.56,.42,z),A,.08,1.2);m.box((.36,.16,.46),(s*.56,.12,z-.08),B2,.05)
    k=dict(part=f'wing{s}',pivot=(s*.65,1.45,0),anim='wing',sign=s)
    m.box((1.8,.12,.18),(s*1.5,1.52,-.5),C,.03,rot=(0,-s*.12,0),**k);m.box((1.6,.05,1.15),(s*1.45,1.47,.12),'#6a4fd0',.01,**k)
    m.box((1.4,.09,.14),(s*2.95,1.52,-.3),C,.03,rot=(0,-s*.32,0),**k);m.box((1.2,.05,.8),(s*2.85,1.47,.22),'#8b6ff0',.01,rot=(0,-s*.25,0),**k)
    for x in (.9,1.6,2.3,3.0): m.cyl((.16,.45,.05),(s*x,1.47,.82 if x<2 else .66),'#57e6ff',.05,rot=(math.pi/2,0,0),seg=4,**k)
for z,w,h in ((1.4,.7,.62),(2.15,.48,.42),(2.8,.3,.28),(3.25,.18,.18)): m.box((w,h,.82),(0,1.0,z),B2 if z>1.5 else A,.08)
m.cyl((.5,.5,.14),(0,1.0,3.8),C,.05,rot=(math.pi/2,0,0),seg=4)
for z in (-1.1,-.6,0,.6,1.3,2.0): m.cyl((.2,.42,.28),(0,1.66 if z<1 else 1.45,z),C,.05,rot=(.35,0,0),seg=4)

m=Model('chogmax')
R,R2,F='#5a1a12','#7c2f2a','#ffb020'
m.box((.78,.72,.46),(0,1.18,0),R,.14,1.12);m.box((.54,.3,.38),(0,.74,0),R2,.08)
for y,w in ((1.28,.46),(1.12,.34),(.99,.22)): m.box((w,.06,.04),(0,y,-.245),F,.008)
m.box((.54,.48,.48),(0,1.78,0),R2,.13);m.box((.36,.1,.05),(0,1.66,-.24),'#2a0a06',.01)
for x in (-.11,0,.11): m.box((.05,.07,.03),(x,1.66,-.265),'#f4ead0',0)
m.eyes(1.86,-.25,.12,'#ffe04a',None,.12)
for s in (-1,1):
    m.cyl((.14,.4,.14),(s*.27,2.13,0),'#f4ead0',.1,rot=(0,0,-s*.45));m.box((.3,.26,.34),(s*.5,1.46,0),R,.09)
    m.box((.2,.66,.22),(s*.56,1.02,-.02),R2,.05,1.1,rot=(.12,0,-s*.08));m.box((.26,.24,.28),(s*.6,.62,-.08),R,.07)
m.legs('#3a0f0a',.64,.2,0,.2,'#1c0705',.14)

m=Model('ruh')
m.ball((.56,.56,.56),(0,1.24,0),'#ffc23a');m.cyl((.3,.42,.3),(0,1.64,0),'#f0641c',.04,seg=5);m.cyl((.18,.28,.18),(.13,1.55,.05),'#ffd873',.04,rot=(0,0,-.4),seg=5)
m.cyl((.34,.5,.34),(0,.78,0),'#f0641c',.05,rot=(math.pi,0,0),seg=6)
for i,(x,z) in enumerate(((-.46,0),(.46,0),(0,-.46),(0,.46))): m.cyl((.15,.55,.15),(x,.92,z),'#f0641c',.3,part=f'arm{i}',pivot=(x*.5,1.2,z*.5),anim='wing',sign=.5 if i%2 else -.5)
m.eyes(1.28,-.27,.11,'#3a0f0a',None,.11);m.box((.14,.05,.03),(0,1.14,-.265),'#3a0f0a',0)

m=Model('toshbaqa')
m.box((.92,.34,1.02),(0,.52,0),'#3a3634',.14,.82);m.box((.64,.22,.74),(0,.78,0),'#4a4542',.09,.7)
for x,z in ((0,0),(-.24,-.26),(.24,.24),(.22,-.22),(-.22,.24)): m.box((.16,.05,.16),(x,.89 if x==0 else .72,z),'#f0641c',.015)
m.box((.98,.07,1.08),(0,.4,0),'#f0641c',.02);m.box((.28,.26,.32),(0,.58,-.68),'#8b8480',.08);m.box((.16,.12,.14),(0,.48,.57),'#8b8480',.04,.6)
m.eyes(.63,-.85,.08,'#ffb020',None,.07)
m.legs('#8b8480',.36,.34,.34,.18,'#5b5654',.09,False)

# ---------- QAHRAMON va SAVDOGAR ----------
SK,BOOT,PANT,BLUE,CREAM,GREEN='#d9a074','#2a1c14','#2b2f38','#1f4e8c','#e8d9a8','#2e8b57'
def face(mm,beard=None):
    mm.box((.46,.44,.44),(0,1.55,0),SK,.07)
    mm.box((.48,.1,.46),(0,1.75,.01),'#24170f',.02);mm.box((.48,.18,.08),(0,1.68,.2),'#24170f',.02)
    mm.eyes(1.58,-.222,.1,'#3b2314','#ffffff',.08)
    for s in (-1,1): mm.box((.12,.03,.02),(s*.1,1.65,-.23),'#24170f',0);mm.box((.04,.1,.09),(s*.245,1.55,0),SK,.012)
    mm.box((.07,.09,.06),(0,1.5,-.24),'#c98d64',.012);mm.box((.15,.03,.02),(0,1.42,-.222),'#8d4a3a',0)
    if beard: mm.box((.34,.18,.1),(0,1.34,-.2),beard,.04,1.2);mm.box((.24,.045,.04),(0,1.455,-.235),beard,.012)
def torso(mm,main,stripe1,stripe2,sash):
    mm.box((.5,.66,.28),(0,1.0,0),main,.05)
    for x in (-.19,-.08,.08,.19):
        for z in (-.143,.143): mm.box((.035,.62,.012),(x,1.0,z),stripe1,0);mm.box((.022,.62,.012),(x+.035,1.0,z),stripe2,0)
    mm.box((.1,.5,.014),(0,1.08,-.145),'#f4f1ea',0);mm.box((.52,.1,.31),(0,.82,0),sash,.02);mm.box((.1,.2,.04),(.1,.72,-.165),sash,.01)
m=Model('head');face(m)
m.box((.46,.14,.46),(0,1.83,0),'#14181c',.05,.82)
for s in (-1,1):
    for z in (-1,1): m.box((.08,.05,.01),(s*.11,1.82,z*.222),'#ffffff',0);m.box((.035,.1,.01),(s*.11,1.83,z*.224),'#ffffff',0)
m=Model('torso');torso(m,BLUE,CREAM,GREEN,'#a5281e')
for n in ('armL','armR'):
    m=Model(n);m.box((.2,.54,.2),(0,-.26,0),BLUE,.04)
    for x in (-.05,.05): m.box((.028,.5,.21),(x,-.26,0),CREAM,0)
    m.box((.23,.07,.23),(0,-.5,0),GREEN,.015);m.box((.18,.16,.18),(0,-.61,0),SK,.05)
for n in ('legL','legR'):
    m=Model(n);m.box((.22,.5,.22),(0,-.25,0),PANT,.035);m.box((.245,.18,.27),(0,-.57,-.02),BOOT,.05)
m=Model('savdogar');face(m,'#e8e4da')
m.box((.56,.17,.54),(0,1.83,0),'#f4f1ea',.08);m.box((.42,.12,.4),(0,1.95,0),'#f4f1ea',.06,.7);m.box((.575,.045,.555),(0,1.8,0),'#2e8b57',.01);m.box((.1,.3,.04),(.2,1.62,.27),'#f4f1ea',.01)
torso(m,'#8a1f4a','#e8c33c','#4a1028','#1f4e8c')
for s in (-1,1): m.box((.2,.52,.2),(s*.36,1.04,0),'#8a1f4a',.04);m.box((.23,.07,.23),(s*.36,.82,0),'#e8c33c',.015);m.box((.18,.15,.18),(s*.36,.72,0),SK,.05);m.box((.22,.5,.22),(s*.13,.41,0),PANT,.035);m.box((.245,.18,.27),(s*.13,.09,-.02),BOOT,.05)

# ---------- JIHOZLAR (blok o'rnida) ----------
WOOD,DW,IRON,GOLD='#a8763f','#6d4a28','#8b919c','#f2c522'
m=Model('sandiq')
m.box((.9,.5,.78),(.5,.25,.5),WOOD,.04);m.box((.92,.24,.8),(.5,.62,.5),'#bb8a50',.09)
for x in (.14,.86): m.box((.07,.52,.81),(x,.26,.5),DW,.012);m.box((.07,.25,.83),(x,.62,.5),DW,.04)
m.box((.93,.045,.81),(.5,.5,.5),DW,.008);m.box((.15,.19,.05),(.5,.49,.09),GOLD,.015);m.box((.04,.07,.02),(.5,.47,.062),'#3a3634',0)
m=Model('tandir')
m.box((.98,.14,.98),(.5,.07,.5),'#8d8d90',.03);m.cyl((.94,.42,.94),(.5,.35,.5),'#b9774a',.98,seg=12);m.cyl((.92,.36,.92),(.5,.74,.5),'#c98a52',.62,seg=12);m.cyl((.62,.08,.62),(.5,.95,.5),'#a9693a',seg=12);m.cyl((.46,.02,.46),(.5,.995,.5),'#2a1410',seg=12);m.cyl((.26,.02,.26),(.5,1.008,.5),'#f0641c',seg=8)
m.box((.3,.26,.08),(.5,.3,.04),'#2a1410',.02);m.box((.18,.13,.03),(.5,.25,.0),'#f0641c',.01);m.box((.09,.09,.02),(.5,.23,-.02),'#ffc23a',0)
for x in (.2,.8): m.box((.2,.07,.03),(x,.62,.08),'#e8c99a',.01)
m=Model('rasta')
m.box((.98,.09,.8),(.5,.82,.5),WOOD,.02)
for x in (.08,.92):
    for z in (.16,.84): m.box((.1,.8,.1),(x,.4,z),DW,.015)
m.box((1.0,.5,.03),(.5,.55,.09),'#b8322c',.006)
for x in (.14,.38,.62,.86): m.box((.12,.12,.02),(x,.55,.066),'#e8c33c',0,rot=(0,0,math.pi/4));m.box((.06,.06,.02),(x,.55,.054),'#1f4e8c',0,rot=(0,0,math.pi/4))
m.ball((.24,.2,.24),(.2,.95,.35),'#f2c94c');m.ball((.2,.18,.2),(.38,.93,.55),'#6aa83a');m.cyl((.26,.08,.26),(.68,.9,.45),'#d99a45',.85,seg=10);m.cyl((.14,.02,.14),(.68,.945,.45),'#b8792e',seg=8)
m.cyl((.17,.2,.17),(.86,.96,.68),'#e9f2f8',.7);m.cyl((.11,.05,.11),(.86,1.08,.68),'#1f4e8c',.5);m.box((.14,.035,.035),(.75,.98,.68),'#e9f2f8',.008,rot=(0,0,.5))
m=Model('mashala')
m.box((.1,.55,.1),(.5,.275,.5),DW,.012);m.box((.14,.07,.14),(.5,.55,.5),'#3a3634',.015);m.ball((.19,.22,.19),(.5,.65,.5),'#f0641c');m.cyl((.13,.2,.13),(.5,.76,.5),'#ffc23a',.03,seg=5);m.ball((.1,.12,.1),(.5,.64,.46),'#fff6c8')
m=Model('aravacha')
m.box((.8,.08,1.0),(0,.18,0),'#5a5f68',.02)
for x in (-.4,.4): m.box((.09,.42,1.0),(x,.4,0),IRON,.025);m.box((.12,.06,1.04),(x,.62,0),'#c9ced6',.015)
for z in (-.47,.47): m.box((.78,.42,.08),(0,.4,z),'#777d88',.02);m.box((.82,.06,.11),(0,.62,z),'#c9ced6',.015)
for x in (-.36,.36):
    for z in (-.32,.32): m.cyl((.24,.1,.24),(x,.12,z),'#24262b',rot=(0,0,math.pi/2),seg=10);m.cyl((.08,.12,.08),(x,.12,z),IRON,rot=(0,0,math.pi/2),seg=6)

# ---------- BUYUMLAR (o'rtasi 0,0,0; kattaligi ~1) ----------
# tint qismi oq rangda yasaladi, o'yinda material rangiga bo'yaladi
T='#ffffff';H1='#7a5128'
def handle(mm,l=.9): mm.box((.09,l,.09),(0,-.05,0),H1,.02)
m=Model('kirka');handle(m);k=dict(part='tint')
m.box((.26,.15,.14),(0,.4,0),T,.03,**k)
for s in (-1,1): m.box((.3,.12,.11),(s*.24,.36,0),T,.02,rot=(0,0,-s*.35),**k);m.box((.18,.075,.075),(s*.43,.25,0),T,.015,rot=(0,0,-s*.85),**k)
m=Model('qilich');k=dict(part='tint')
m.box((.16,.66,.055),(0,.14,0),T,.015,**k);m.cyl((.16,.17,.055),(0,.55,0),T,.04,seg=4,**k);m.box((.04,.62,.07),(0,.14,0),'#d0d0d0',.008,**k)
m.box((.42,.08,.11),(0,-.22,0),'#5d3c20',.025);m.box((.085,.22,.085),(0,-.37,0),H1,.02);m.box((.13,.1,.13),(0,-.5,0),'#f2c522',.035)
m=Model('lapatka');handle(m,.86);m.box((.26,.34,.07),(0,.44,0),T,.06,.8,part='tint');m.box((.12,.09,.1),(0,.24,0),T,.02,part='tint')
m=Model('bolta');handle(m);m.box((.16,.24,.13),(.02,.34,0),T,.03,part='tint');m.box((.24,.4,.075),(-.19,.34,0),T,.025,part='tint');m.box((.05,.44,.08),(-.32,.34,0),'#dcdcdc',.01,part='tint')
m=Model('shlem');k=dict(part='tint');m.box((.7,.34,.62),(0,.12,0),T,.14,.8,**k);m.box((.74,.09,.66),(0,-.06,0),'#cfcfcf',.02,**k)
for s in (-1,1): m.box((.14,.26,.6),(s*.29,-.2,0),T,.04,**k)
m.box((.08,.2,.04),(0,-.14,-.3),T,.01,**k)
m=Model('zirh');k=dict(part='tint');m.box((.52,.66,.28),(0,-.04,0),T,.1,1.12,**k);m.box((.54,.08,.31),(0,-.3,0),'#bdbdbd',.015,**k);m.box((.2,.2,.04),(0,.08,-.16),'#e0e0e0',.02,rot=(0,0,math.pi/4),**k)
for s in (-1,1): m.box((.22,.2,.34),(s*.36,.26,0),T,.08,**k)
m=Model('ishton');k=dict(part='tint');m.box((.56,.18,.3),(0,.28,0),'#cfcfcf',.04,**k)
for s in (-1,1): m.box((.25,.6,.27),(s*.15,-.08,0),T,.05,**k);m.box((.27,.12,.3),(s*.15,-.1,0),'#dcdcdc',.03,**k)
m=Model('etik');k=dict(part='tint')
for s in (-1,1): m.box((.27,.4,.28),(s*.2,.06,.08),T,.05,**k);m.box((.29,.2,.46),(s*.2,-.2,0),'#cfcfcf',.07,**k)
m=Model('tayoq');m.box((.11,.95,.11),(0,0,0),H1,.025);m.box((.07,.18,.07),(.08,.12,0),H1,.015,rot=(0,0,-.8))
m=Model('komir');m.ball((.66,.56,.6),(0,0,0),'#232427',rot=(.3,.4,0));m.ball((.36,.34,.34),(.22,.14,-.1),'#3a3c42')
def meat(n,c,f,cooked):
    m=Model(n);m.box((.66,.44,.3),(-.06,0,0),c,.16);m.box((.4,.24,.02),(-.08,0,-.155),f,.01);m.box((.14,.12,.13),(.36,0,0),'#f4ead0',.04);m.ball((.18,.18,.18),(.46,.07,0),'#f4ead0');m.ball((.18,.18,.18),(.46,-.07,0),'#f4ead0')
    if cooked:
        for x in (-.22,-.04,.14): m.box((.05,.36,.02),(x,0,-.17),'#4a2410',0,rot=(0,0,.5))
meat('gosht','#d96a6a','#f4b9b0',False);meat('kabob','#8a4b25','#b06a34',True)
m=Model('quyma');m.box((.8,.26,.44),(0,0,0),T,.05,.74,part='tint');m.box((.3,.03,.12),(-.06,.14,0),'#ffffff',.005,part='tint')
m=Model('olmos');m.cyl((.7,.24,.7),(0,.13,0),T,.6,seg=8,part='tint');m.cyl((.7,.46,.7),(0,-.22,0),'#cfcfcf',.04,rot=(math.pi,0,0),seg=8,part='tint')
m=Model('charm');m.box((.66,.6,.12),(0,0,0),'#9b5f34',.05)
for s in (-1,1):
    for t in (-1,1): m.box((.2,.18,.1),(s*.34,t*.3,0),'#9b5f34',.04,rot=(0,0,s*t*.6))
m.box((.4,.36,.02),(0,0,-.065),'#b97a48',.008)
m=Model('kristall')
for x,y,h,a in ((0,.05,.8,0),(-.24,-.14,.46,.5),(.24,-.1,.54,-.45)):
    m.cyl((.22,h*.6,.22),(x,y-h*.1,0),T,1,rot=(0,0,a),seg=6,part='tint');m.cyl((.22,h*.3,.22),(x-math.sin(a)*h*.35,y+math.cos(a)*h*.35,0),T,.04,rot=(0,0,a),seg=6,part='tint')
m=Model('pat');m.box((.24,.66,.05),(0,.08,0),'#f4f4f4',.1,.4,rot=(0,0,-.5));m.box((.035,.95,.07),(0,0,0),'#b8a98a',.008,rot=(0,0,-.5))
m=Model('yadro');m.ball((.55,.55,.55),(0,0,0),'#fff27a')
for a in range(6): an=a*math.pi/3;m.cyl((.15,.34,.15),(math.cos(an)*.34,math.sin(an)*.34,0),'#ffd21f',.04,rot=(0,0,an-math.pi/2),seg=4)
m=Model('urug')
for x,y,a in ((-.22,-.1,.5),(.05,.18,-.3),(.22,-.16,.9),(-.05,-.28,-.8),(-.2,.22,1.2)): m.ball((.17,.28,.15),(x,y,0),'#b9d05a',rot=(0,0,a))
m=Model('bugdoy')
for a in (-.32,0,.32):
    m.box((.045,.7,.045),(-math.sin(a)*.3,-.12,0),'#b8912a',.008,rot=(0,0,a))
    for i in range(3):
        for s in (-1,1): m.ball((.13,.2,.11),(-math.sin(a)*(.3+i*.13)+s*.06,.18+i*.11,0),'#e8c33c',rot=(0,0,-s*.5+a))
m.box((.3,.08,.1),(0,-.24,0),'#8a3b22',.015)
m=Model('xamir');m.ball((.8,.56,.66),(0,0,0),'#f0ddb0');m.ball((.4,.3,.36),(.16,.14,-.08),'#f6e8c4')
m=Model('non');fz=(math.pi/2,0,0);m.cyl((.86,.2,.86),(0,0,.02),'#e8a845',rot=fz,seg=14);m.cyl((.68,.04,.68),(0,0,-.1),'#f6c878',rot=fz,seg=14);m.cyl((.36,.02,.36),(0,0,-.125),'#e0a452',rot=fz,seg=12)
for a in range(8): an=a*math.pi/4;m.box((.04,.04,.02),(math.cos(an)*.11,math.sin(an)*.11,-.14),'#7a4a18',0)
for a in range(10): an=a*math.pi/5;m.box((.035,.035,.02),(math.cos(an)*.28,math.sin(an)*.28,-.125),'#fff0c8',0)
m=Model('qovun')
for i,(x,y) in enumerate(((-.34,.06),(-.18,-.08),(0,-.13),(.18,-.08),(.34,.06))):
    a=(i-2)*.38;m.box((.22,.2,.2),(x,y,0),'#f7d977',.02,rot=(0,0,a));m.box((.23,.1,.22),(x+math.sin(a)*.14,y-math.cos(a)*.14,0),'#d9a22b',.02,rot=(0,0,a))
    if i in(1,3): m.ball((.06,.09,.04),(x,y+.03,-.11),'#fff3d0')
m=Model('kamon');rz=0
for i in range(-3,4):
    y=i*.14;x=.2-(i*i)*.042;m.box((.09,.18,.09),(x,y,0),'#8a6038',.02,rot=(0,0,i*.28))
m.box((.12,.18,.12),(.2,0,0),'#b8322c',.02);m.box((.02,.9,.02),(-.19,0,0),'#f4f1ea',0)
m=Model('oq');m.box((.05,.86,.05),(0,0,0),'#a8763f',.008);m.cyl((.18,.22,.1),(0,.52,0),'#8c9096',.04,seg=4)
for s in (-1,1): m.box((.12,.24,.02),(s*.07,-.36,0),'#d62828',.004,rot=(0,0,s*.35))
m=Model('aravacha_b');
for p in MODELS['aravacha'].parts.values():
    m.parts['']={'pivot':(0,0,0),'anim':None,'sign':0,'tris':[([tuple((c-(0,.35,0)[i]) for i,c in enumerate(q)) for q in v],n,col) for v,n,col in p['tris']]}

# ---------- eksport ----------
def shade(n):
    l=Vector((-.4,.85,-.35)).normalized();return .5+.52*max(0,Vector(n).dot(l))+.1*max(0,n[1])+.08*abs(n[0])
data={};total=0
for name,m in MODELS.items():
    out=[]
    for key,p in m.parts.items():
        pos=bytearray();col=bytearray()
        for v,n,c in p['tris']:
            k=shade(n)
            for q in v:
                pos+=struct.pack('<3h',*[round((q[i]-p['pivot'][i])*1000) for i in range(3)])
                col+=bytes(min(255,round(x*k)) for x in c)
        total+=len(p['tris'])
        out.append([key=='tint' and 1 or 0,p['anim'] or 0,p['sign'],list(p['pivot']),base64.b64encode(pos).decode(),base64.b64encode(col).decode()])
    data[name]=out
open(OUT+'/models.js','w').write('// Blender modellari (tools/gen.py)\nexport const DATA='+json.dumps(data,separators=(',',':'))+';\n')
print('models',len(data),'tris',total,'max',max(sum(len(p['tris']) for p in m.parts.values()) for m in MODELS.values()))

# ---------- ikonkalar (Blender render) ----------
mat=bpy.data.materials.new('v');mat.use_nodes=True;nt=mat.node_tree;nt.nodes.clear()
at=nt.nodes.new('ShaderNodeAttribute');at.attribute_name='c';bs=nt.nodes.new('ShaderNodeBsdfPrincipled');op=nt.nodes.new('ShaderNodeOutputMaterial')
nt.links.new(at.outputs['Color'],bs.inputs['Base Color']);nt.links.new(bs.outputs[0],op.inputs[0]);bs.inputs['Roughness'].default_value=.38
wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];bg.inputs[0].default_value=(.8,.85,1,1);bg.inputs[1].default_value=.55
for rot,e,col in (((45,0,-35),3.2,(1,.93,.82)),((60,0,60),1.0,(.7,.8,1)),((-50,0,150),2.5,(1,1,1))):
    L=bpy.data.lights.new('s','SUN');L.energy=e;L.color=col;lo=bpy.data.objects.new('s',L);sc.collection.objects.link(lo);lo.rotation_euler=[math.radians(x) for x in rot]
def lin(x): x/=255;return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
cam=bpy.data.cameras.new('c');cam.type='ORTHO';co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co
sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.view_settings.view_transform='Standard';sc.render.film_transparent=True
sc.render.resolution_x=sc.render.resolution_y=96
def outline(f,r=2):
    im=bpy.data.images.load(f);w,h=im.size;px=np.array(im.pixels[:],dtype=np.float32).reshape(h,w,4);al=px[...,3];d=al.copy()
    for y in range(-r,r+1):
        for x in range(-r,r+1):
            if x*x+y*y<=r*r+1: d=np.maximum(d,np.roll(al,(y,x),(0,1)))
    out=np.zeros_like(px);out[...,:3]=px[...,:3]*al[...,None]+np.array((.09,.06,.05))*(1-al[...,None]);out[...,3]=d
    im.pixels=out.ravel();im.filepath_raw=f;im.file_format='PNG';im.save();bpy.data.images.remove(im)
def icon(name,tint):
    verts=[];cols=[]
    for key,p in MODELS[name].parts.items():
        for v,n,c in p['tris']:
            k=1;t=rgb(tint) if key=='tint' else (255,255,255)
            for q in v: verts.append((q[0],-q[2],q[1]));cols.append([lin(min(255,c[i]*k*t[i]/255)) for i in range(3)]+[1])
    me=bpy.data.meshes.new('i');me.from_pydata(verts,[],[(i,i+1,i+2) for i in range(0,len(verts),3)])
    a=me.color_attributes.new('c','FLOAT_COLOR','POINT')
    for i,c in enumerate(cols): a.data[i].color=c
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4);bm.to_mesh(me);bm.free()
    me.materials.append(mat);o=bpy.data.objects.new('i',me);sc.collection.objects.link(o)
    bv=o.modifiers.new('b','BEVEL');bv.width=.014;bv.segments=2;bv.limit_method='ANGLE'
    tool=name in('kirka','qilich','lapatka','bolta','tayoq','oq','mashala')
    o.rotation_euler=(0,math.radians(45 if tool else 0),0)
    bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(v) for v in verts]
    d=Vector((.25,-1,.22)).normalized();q=(-d).to_track_quat('-Z','Y');inv=q.to_matrix().transposed()
    pr=[inv@p for p in pts];xs=[p.x for p in pr];ys=[p.y for p in pr]
    c=q.to_matrix()@Vector(((max(xs)+min(xs))/2,(max(ys)+min(ys))/2,sum(p.z for p in pr)/len(pr)))
    co.location=c+d*8;co.rotation_euler=q.to_euler();cam.ortho_scale=max(max(xs)-min(xs),max(ys)-min(ys))*1.16
    sc.render.filepath=TMP+'/icon.png';bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
    outline(TMP+'/icon.png')
    return 'data:image/png;base64,'+base64.b64encode(open(TMP+'/icon.png','rb').read()).decode()
MATS=['#b98f55','#8c9096','#e4e6ea','#f6d33c','#4ee6e0','#ff2d62']
ARM=['#9b5f34',None,'#e4e6ea','#f6d33c','#4ee6e0','#ff2d62']
ITEMS={20:('komir',None),21:('gosht',None),22:('kabob',None),23:('tayoq',None),25:('quyma','#e4e6ea'),26:('quyma','#f6d33c'),27:('olmos','#4ee6e0'),28:('charm',None),70:('kristall','#57e6ff'),71:('olmos','#ff2d62'),72:('aravacha_b',None),73:('pat',None),74:('yadro',None),75:('qilich','#9ff3ff'),300:('urug',None),301:('bugdoy',None),302:('non',None),303:('kamon',None),304:('oq',None),305:('qovun',None),306:('xamir',None),48:('mashala',None),29:('sandiq',None),49:('tandir',None),98:('rasta',None)}
for i,c in enumerate(MATS):
    for k,t in enumerate(['kirka','qilich','lapatka','bolta']): ITEMS[100+i*10+k]=(t,c)
for i,c in enumerate(ARM):
    if c:
        for k,t in enumerate(['shlem','zirh','ishton','etik']): ITEMS[200+i*10+k]=(t,c)
ic={k:icon(n,t or '#ffffff') for k,(n,t) in ITEMS.items()}
open(OUT+'/icons.js','w').write('// Blender render ikonkalari (tools/gen.py)\nexport const ICONS='+json.dumps(ic,separators=(',',':'))+';\nexport const ITEM3D='+json.dumps({k:list(v) for k,v in ITEMS.items()},separators=(',',':'))+';\n')
print('icons',len(ic))
