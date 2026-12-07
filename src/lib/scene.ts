/** The furnace: one full-screen shader. Heights are in metres-ish world units; Story.tsx maps kVA to them. */
export type View = { ro: V3; ta: V3; f: number; shift: [number, number] };
type V3 = [number, number, number];
export const N = 12;
/** What the scene should look like. Story.tsx writes it; the scene eases towards it. */
export const still = () => ({
  heat: 0.5, over: 0, jet: 0, rise: 0, level: 0, plate: 0, cool: 0, gap: 1.35, half: 0.45,
  tops: new Array<number>(N).fill(0), billed: new Array<number>(N).fill(0), hover: -1,
  /** Electrode heights, and how much of each is paid for but switched off. */
  tips: [0.7, 0.7, 0.7], ghost: [0, 0, 0],
  /** Change it to send a shock ring across the bath. */
  shock: 0,
  view: { ro: [0, 1.5, 9], ta: [0, 1.9, 0], f: 1.6, shift: [0, 0] } as View,
  pointer: null as [number, number] | null,
});
export type Look = ReturnType<typeof still>;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 R, shift, S; // S: gap, half width
uniform vec3 ro, cx, cy, cz, ptr, tips, ghost;
uniform float T, F, heat, over, jet, shock, rise, level, plate, cool, hover;
uniform vec2 P[12]; // top, billed
out vec4 o;

const vec3 SOOT = vec3(.030,.006,.026), OXIDE = vec3(.36,.022,.010), MOLTEN = vec3(1.,.17,.02), GOLD = vec3(1.,.52,.12), WHITE = vec3(1.,.90,.70), ARC = vec3(.62,.46,1.), COPPER = vec3(.80,.33,.22);

float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.7; a*=.5; } return s; }

vec3 fire(float h){
  vec3 c=mix(SOOT*.35, OXIDE*.55, smoothstep(0.,.3,h));
  c=mix(c, MOLTEN*1.3, smoothstep(.22,.6,h));
  c=mix(c, GOLD*2.6, smoothstep(.55,.95,h));
  c=mix(c, WHITE*5., smoothstep(.9,1.5,h));
  return c;
}
// cooled metal is rose copper
vec3 hot(float h){
  vec3 c=fire(h);
  float l=dot(c,vec3(.4,.4,.2));
  return mix(c, COPPER*(.02+.75*min(l,1.4))+vec3(1.,.72,.6)*smoothstep(.7,2.2,l)*.7, cool*.92);
}
vec3 E(int i){ float a=float(i)*2.0944+.45; return vec3(cos(a)*1.55,tips[i]+float(i==1)*.08,sin(a)*1.55-.2); }
float light(vec2 p){ float l=0.; for(int i=0;i<3;i++){ vec3 e=E(i); vec2 d=p-e.xz; l+=smoothstep(4.,1.,tips[i])/(1.+dot(d,d)*1.1); } return l; }

vec3 melt(vec2 p,float t){
  float L=light(p), lod=smoothstep(34.,6.,t), r=length(p), core=exp(-r*r*.028);
  vec2 d2=p-ptr.xy; float tp=ptr.z*exp(-dot(d2,d2)*.7)*(1.-cool);
  vec2 w=vec2(fbm(p*.33+T*.03),fbm(p*.33+9.-T*.026))-.47;
  vec2 q=p+w*3.2;
  float H=heat*(.16+1.0*core)+L*.26*heat+tp*.55+over*.22;
  float sr=r-shock*5.5; H+=exp(-sr*sr*1.6)*exp(-shock*1.1)*1.1; H+=jet*.16*exp(-r*r*.5); H+=sin(r*4.-T*3.2)*.05*heat*exp(-r*.2);
  float n=fbm(q*.55+vec2(T*.02,-T*.015)), m=fbm(q*1.9+w*2.+n*2.), g=fbm(p*6.+n*9.);
  float rid=pow(clamp(1.-abs(n-.47)*4.6,0.,1.),mix(9.,1.1,clamp(H,0.,1.)));
  float vein=pow(clamp(1.-abs(m-.47)*5.5,0.,1.),mix(10.,2.,clamp(H,0.,1.)))*lod;
  float temp=rid*(.20+H*.72)+vein*(.10+H*.42)+(g-.47)*.22*lod*(.3+H);
  temp=mix(temp,.18+H*.42+(n-.47)*2.0+(m-.47)*1.1,smoothstep(.5,1.5,H)*.85);
  vec3 col=hot(min(temp,1.12))*mix(.55,1.,core*.8+.2);
  // the slag catches the arc light
  vec2 ld=normalize(-p+.001)*.06; float bump=max(g-fbm((p+ld)*6.+n*9.),0.)*7.;
  col+=(1.-smoothstep(.1,.5,temp))*bump*(ARC*L*.30*heat+mix(MOLTEN*.02,COPPER*.10,cool)*(.5+heat));
  col+=ARC*L*L*.14*smoothstep(.15,.8,heat)*(1.-cool);
  return col;
}
// nearest pillar: t and index; n and q returned
float pillars(vec3 a,vec3 d,out int id,out vec3 n,float from){
  float best=1e5; id=-1; n=vec3(0);
  for(int i=0;i<12;i++){
    float lo=from>.5?P[i].x*rise:-.3, hi=(from>.5?P[i].y:P[i].x)*rise; if(hi-lo<.02) continue;
    vec3 hb=vec3(S.y,(hi-lo)*.5,S.y), m=(a-vec3((float(i)-5.5)*S.x,(hi+lo)*.5,0.)), iv=1./d, k=abs(iv)*hb, t1=-iv*m-k, t2=-iv*m+k;
    float tn=max(max(t1.x,t1.y),t1.z), tf=min(min(t2.x,t2.y),t2.z);
    if(tn<tf&&tf>0.&&tn>0.&&tn<best){ best=tn; id=i; n=-sign(d)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz); }
  }
  return best;
}
vec3 env(vec3 d){ float side=exp(-pow((d.x-.55)*3.2,2.));  float u=d.y; vec3 c=hot(.5*heat+.3)*smoothstep(.25,-.5,u)*.6; c+=mix(MOLTEN*.35,vec3(1.,.55,.42)*1.1,cool)*exp(-pow((u-.18)*5.,2.)); c+=ARC*.5*exp(-pow((d.x+.6)*4.,2.))*smoothstep(0.,.5,u); c+=mix(vec3(.5,.08,.03),vec3(1.5,1.,.85),cool)*side*smoothstep(-.1,.4,u)*.9; return c; }
vec3 steel(vec3 p,vec3 n,vec3 d,int id){
  float x=float(id), top=P[id].x*rise, hi=step(level,p.y)*step(.01,plate)*(1.-cool*step(top,level+.02));
  vec2 uv=abs(n.y)>.5?p.xz:abs(n.x)>.5?p.zy:p.xy;
  float g=fbm(uv*vec2(2.6,2.1)+x*7.), fine=fbm(uv*9.+x*3.);
  vec3 base=mix(vec3(.022,.010,.016),COPPER*.13,cool)*(.75+g*.5);
  float fr=pow(1.-max(dot(-d,n),0.),3.);
  vec3 rf=reflect(d,normalize(n+vec3(fine-.47,(fine-.47)*.4,fine-.47)*mix(.2,.07,cool)));
  vec3 c3=base*(.5+1.2*max(n.y,0.))+env(rf)*mix(vec3(.16,.10,.11),COPPER*2.1,cool)*(.45+fr*1.6);
  vec3 c=c3; float low=exp(-p.y*1.25);
  c+=hot(.45+heat*.4)*low*(.35+g*.6)*mix(1.,.45,cool);
  float seam=smoothstep(.05,.0,abs(g-.47))*smoothstep(.40,.6,fine);
  c+=hot(.62)*seam*.55*(1.-cool)*exp(-p.y*.55);
  float burn=.50+.62*fbm(uv*2.6-vec2(0.,T*1.4));
  c=mix(c,fire(burn),hi*.94);
  c+=GOLD*2.5*exp(-abs(p.y-level)*18.)*plate*step(level,top)*(1.-cool);
  vec3 l=vec3(p.x-(x-5.5)*S.x,0.,p.z); vec2 ed=S.y-abs(l.xz);
  float e=abs(n.y)>.5?min(ed.x,ed.y):min(abs(n.x)>.5?ed.y:ed.x,top-p.y);
  c+=mix(MOLTEN*.9,vec3(1.,.62,.48),cool)*smoothstep(.035,0.,e)*(.35+.9*step(abs(hover-x),.1));
  c+=step(abs(hover-x),.1)*.06*vec3(1.,.6,.5);
  return c;
}
vec2 bolt(vec3 A,vec3 B,vec3 d,float s){
  vec3 ab=B-A,w=ro-A; float b=dot(d,ab),c=dot(ab,ab),e=dot(d,w),f=dot(ab,w),u=clamp((f-b*e)/max(c-b*b,1e-4),0.,1.),t=b*u-e;
  vec3 q=A+ab*u-ro-d*t, n=normalize(cross(d,ab));
  float L=sqrt(c), z=u*(1.-u)*4.;
  float j=((vn(vec2(u*L*2.2+s,T*7.+s))-.5)*.42+(vn(vec2(u*L*8.+s,T*15.))-.5)*.16)*sqrt(z)*min(1.,L*.6);
  return vec2(length(q-n*j),t);
}
vec3 scene(vec2 uv){
  vec3 rd=normalize(cx*uv.x+cy*uv.y+cz*F);
  float t=1e5; vec3 col;
  // hall
  vec3 fogc=mix(mix(vec3(.13,.012,.062),vec3(.58,.036,.022),clamp(heat,0.,1.2)),vec3(.36,.085,.085),cool);
  float Rw=24., b=dot(ro.xz,rd.xz), a=dot(rd.xz,rd.xz), tw=(-b+sqrt(max(0.,b*b-a*(dot(ro.xz,ro.xz)-Rw*Rw))))/a;
  vec3 wp=ro+rd*tw; float ang=atan(wp.x,wp.z)*Rw, wy=max(wp.y,0.);
  { float st=fbm(vec2(ang*.35,wy*.10)), sc=fbm(vec2(ang*1.6,wy*.5)); 
    col=fogc*(.10+st*st*1.1+(sc-.5)*.25)*(.22+exp(-wy*.22)*1.15); col+=mix(MOLTEN*.5,COPPER*.5,cool)*(.1+heat*.5)*exp(-wy*.85)*(.4+st); t=tw; }
  // light standing over the bath
  vec2 ax=ro.xz-rd.xz*b/a; float lx=dot(ax,ax), ay=ro.y-rd.y*b/a;
  vec3 halo=mix(MOLTEN,COPPER,cool)*(.015+.10*heat)*exp(-max(ay,0.)*.34)/(1.+lx*.16);
  // melt
  if(rd.y<-.0005&&wp.y<0.){ float tm=-ro.y/rd.y; { t=tm; vec3 p=ro+rd*t; col=melt(p.xz,t);
    if(rise>.01){ vec3 n; int id; vec3 r=reflect(rd,vec3(0,1,0)); r.xz+=(vec2(vn(p.xz*3.+T*.4),vn(p.xz*3.+7.-T*.4))-.5)*.16; float tr=pillars(p+vec3(0,.01,0),r,id,n,0.); if(id>=0) col=mix(col,min(steel(p+r*tr,n,r,id),mix(vec3(.55,.2,.12),vec3(1.,.55,.42),cool)),.42*pow(1.-max(-rd.y,0.),2.)); 
      vec2 k=abs(p.xz-vec2(clamp(round(p.x/S.x+5.5),0.,11.)-5.5,0.)*vec2(S.x,0.))-S.y; float dk=length(max(k,0.)); col+=hot(.9)*exp(-dk*7.)*.55*rise*(1.-cool*.6); }
  } }
  float fog=1.-exp(-t*.018); col=mix(col,fogc*.55,fog)+halo;
  // pillars
  int id; vec3 n; float tp=rise>.01?pillars(ro,rd,id,n,0.):1e5;
  if(tp<t){ t=tp; col=steel(ro+rd*t,n,rd,id); col=mix(col,fogc*.5,1.-exp(-t*.012)); }
  // electrodes
  for(int i=0;i<3;i++){ vec3 e=E(i); if(e.y>13.) continue; vec2 q=ro.xz-e.xz; float bb=dot(q,rd.xz),cc=dot(q,q)-.34,di=bb*bb-a*cc; if(di<0.) continue; float s=(-bb-sqrt(di))/a; vec3 p=ro+rd*s; float tip2=e.y+fbm(vec2(atan(p.z-e.z,p.x-e.x)*2.,float(i)))*.16;
    if(s>0.&&s<t&&p.y>tip2){ t=s; vec3 nn=normalize(vec3(p.x-e.x,0,p.z-e.z)); float dy=p.y-tip2; float gr=fbm(vec2(atan(nn.z,nn.x)*5.,p.y*.9)); float ring=smoothstep(.06,.0,abs(fract(p.y*.28+.1)-.5)-.015);
      float fz=pow(1.-abs(dot(nn,rd)),3.);
      col=vec3(.020,.009,.016)*(.3+gr*1.3)+hot(.32+heat*.25)*exp(-p.y*.8)*max(-nn.z*.3+.5,0.)*.5; col+=hot((.35+.85*heat)*exp(-dy*2.1)+(gr-.47)*.3*exp(-dy))*exp(-dy*1.3); col+=ARC*exp(-dy*4.)*heat*1.2; col*=1.-.7*ring;
      col+=(fogc*1.1+ARC*.05*heat*exp(-dy*.4))*fz*1.5; } }
  // arcs: the bolts jump about, the light they throw stays steady (no full-screen flicker)
  float pa=smoothstep(.12,.7,heat), low=min(tips.x,min(tips.y,tips.z)), pw=pa*smoothstep(3.,1.2,low);
  if(pw>.01) for(int i=0;i<3;i++){ float pw=pa*smoothstep(3.,1.2,tips[i]); if(pw<.01) continue; vec3 e=E(i); vec3 B=vec3(e.x*.75,0.,e.z*.75);
    for(int k=0;k<2;k++){ vec2 bl=bolt(e+vec3(0,.05,0),B+vec3(vn(vec2(T*2.+float(i),float(k)*9.))-.5,0.,vn(vec2(T*2.,float(i*3+k)+4.))-.5)*.8,rd,float(i*7+k)*3.1); if(bl.y>0.&&bl.y<t+.4) col+=pw*(ARC*vec3(1.,.95,1.)*.0011/(bl.x*bl.x+.00022)+ARC*.022/(bl.x*bl.x+.10)); }
    vec3 m=mix(e,B,.5); float s=dot(m-ro,rd); float dd=length(ro+rd*s-m); col+=pw*smoothstep(-1.2,.6,t-s)*(ARC*.10/(dd*dd+.16)+WHITE*.03/(dd*dd+.05)); }
  if(ptr.z>.05&&pw>.01){ vec3 A=E(0); float bd=1e4; for(int i=0;i<3;i++){ vec3 e=E(i); float dq=length(e.xz-ptr.xy); if(dq<bd){bd=dq;A=e;} } if(bd<5.){ vec2 bl=bolt(A,vec3(ptr.x,0.,ptr.y),rd,41.); if(bl.y>0.&&bl.y<t+.4) col+=ptr.z*pw*smoothstep(5.,2.,bd)*(ARC*.0012/(bl.x*bl.x+.0002)+ARC*.02/(bl.x*bl.x+.12)); } }
  // what is switched off but still paid for
  for(int i=0;i<3;i++){ if(ghost[i]<.02) continue; vec3 e=E(i); vec2 q=ro.xz-e.xz; float bb=dot(q,rd.xz),cc=dot(q,q)-.34,di=bb*bb-a*cc; if(di<0.) continue; float s=(-bb-sqrt(di))/a; vec3 p=ro+rd*s; if(s<0.||s>t||p.y<.15) continue;
    vec3 nn=vec3(p.x-e.x,0,p.z-e.z)/.583; float hatch=smoothstep(.3,.5,abs(fract(p.y*1.4+atan(nn.z,nn.x)*.95-T*.2)-.5)), fr=pow(1.-abs(dot(nn,normalize(vec3(rd.x,0,rd.z)))),2.), up=smoothstep(8.,2.,p.y)*ghost[i]; col=mix(col,ARC*.25,.3*up); col+=ARC*up*(.06+hatch*.22+fr*.9); }
  // demand as a jet of metal, rising at the level
  if(jet>.05){ vec2 c2=-ro.xz; float s=dot(c2,rd.xz)/a, y=ro.y+rd.y*s; vec2 dir=rd.xz/sqrt(a); float lat=dir.x*c2.y-dir.y*c2.x, v=y/jet;
    if(s>0.&&v>-.05&&v<1.25){ float wob=(vn(vec2(y*1.1-T*3.,3.))-.5)*.35*max(v,0.), w=mix(2.1,.62,smoothstep(-.05,.45,v))+over*1.5*smoothstep(.62,1.05,v); float u=(lat+wob)/w; float nn=fbm(vec2(u*1.7,y*1.1-T*3.4)); float f=1.-abs(u)-nn*(.35+max(v,0.)*.45); f*=smoothstep(1.22,.80,v+nn*.3-over*(1.-abs(u))*.08); f*=smoothstep(-.05,.02,v); col=mix(col,hot(clamp(.45+f*1.15,0.,1.25)),smoothstep(0.,.22,f)); }
    float gl=length(vec2(lat,max(0.,max(y-jet,-y)))); col+=MOLTEN*.16/(gl*gl+.35); }
  // paid for, never used: a cold lilac block above each pillar
  if(rise>.01){ int gi; vec3 gn; float tg=pillars(ro,rd,gi,gn,1.); if(gi>=0&&tg<t){ vec3 p=ro+rd*tg; vec3 l=vec3(p.x-(float(gi)-5.5)*S.x,p.y,p.z); float y0=P[gi].x*rise,y1=P[gi].y*rise; vec2 ed=S.y-abs(l.xz); float ey=min(p.y-y0,y1-p.y); float e=abs(gn.y)>.5?min(ed.x,ed.y):min(abs(gn.x)>.5?ed.y:ed.x,ey);
      float hatch=smoothstep(.35,.5,abs(fract((l.x+l.z+p.y)*3.-T*.25)-.5)); col=mix(col,ARC*.30,.34); col+=ARC*(.10+hatch*.22+smoothstep(.045,.0,e)*1.2); } }
  // the level
  if(plate>.01){ float tl=(level-ro.y)/rd.y; vec3 p=ro+rd*tl; float hx=6.*S.x+.6, hz=S.y+1.1; vec2 k=vec2(hx,hz)-abs(p.xz);
    if(tl>0.&&tl<45.){ float ins=min(k.x,k.y); float rip=fbm(p.xz*1.6+vec2(T*.25,-T*.1)); vec3 lc=mix(vec3(1.,.72,.34),vec3(1.,.66,.54),cool); float vis=tl<t?1.:.12;
      if(ins>0.) col=mix(col,col*.55+lc*(.16+.5*smoothstep(.5,.75,rip)*.5),plate*vis*.75);
      float rim=length(max(-k,0.))+max(min(k.x,k.y),0.); float w=min(fwidth(rim),.15); float line=exp(-pow(rim/max(.03,w),2.)); if(abs(rd.y)>.004) col+=plate*vis*lc*(line*2.6+.06/(rim*rim*18.+.12)*step(-.8,ins)); } 
    // the near and far edges stay a bright line when seen side-on
    float sd=1e4; for(int s=-1;s<=1;s+=2){ vec3 A=vec3(-hx,level,float(s)*hz),ab=vec3(2.*hx,0,0),w=ro-A; float bb=dot(rd,ab),cc=dot(ab,ab),e=dot(rd,w),f=dot(ab,w),u=clamp((f-bb*e)/max(cc-bb*bb,1e-4),0.,1.),tt=bb*u-e; if(tt<t+.1) sd=min(sd,length(A+ab*u-ro-rd*tt)); }
    col+=plate*mix(vec3(1.,.62,.25),vec3(1.,.6,.48),cool)*(.0010/(sd*sd+.0006)+.004/(sd*sd+.03)); }
  // fire on what stands over the level
  if(rise>.2&&plate>.2) for(int i=0;i<12;i++){ float top=P[i].x*rise, ex=top-level; if(ex<.015) continue; float px=(float(i)-5.5)*S.x; vec2 c2=vec2(px,0.)-ro.xz; float s=dot(c2,rd.xz)/a; float y=ro.y+rd.y*s; vec2 dir=rd.xz/sqrt(a); float lat=dir.x*c2.y-dir.y*c2.x; float fh=1.5+ex*1.9; float v=(y-top+.25)/fh, u=lat/(S.y*2.1);
    if(s>0.&&s<t+1.5&&v>-.05&&v<1.&&abs(u)<1.4){ vec2 fq=vec2(u*1.6+float(i)*5.,v*2.4-T*1.7); float wv=(vn(vec2(v*3.-T*2.2,float(i)*3.))-.5)*v*1.5; float nn=fbm(fq+vec2(wv,0.)); float body=1.-abs(u+wv)*(.95+v*1.1); float f=body*(1.05-v)-nn*(.35+v*.9)+.10; f*=smoothstep(-.05,.10,v); col+=fire(clamp(f*1.7,0.,1.1))*smoothstep(0.,.5,f)*.85; }
    float gl=length(vec2(lat,y-top-.3)); col+=MOLTEN*.05/(gl*gl+.25); }
  // sparks
  float sk=max(pw*(.35+heat*.6),0.)+over+min(jet,1.)*.4; 
  if(sk>.02) for(int i=0;i<44;i++){ float fi=float(i), k=fract(T*(.30+.25*h1(vec2(fi,2.)))+h1(vec2(fi,7.))); float gen=floor(T*(.30+.25*h1(vec2(fi,2.)))+h1(vec2(fi,7.))); vec2 hh=h2(vec2(fi,gen)); float an=hh.x*6.283, sp=1.2+hh.y*(2.6+over*3.); vec3 e=E(int(mod(fi,3.)));
      vec3 v0=vec3(cos(an)*sp,3.+hh.y*(3.+over*4.),sin(an)*sp); float tt=k*1.9; vec3 p=mix(vec3(e.x*.8,.15,e.z*.8),vec3(0.,jet*.9,0.),step(.05,jet))+v0*tt*.55-vec3(0,1.9*tt*tt,0); if(p.y<0.) continue; vec3 vv=normalize(v0*.55-vec3(0,3.8*tt,0))*(.30+.30*over);
      vec3 w=ro-p; float bb=dot(rd,vv),cc=dot(vv,vv),ee=dot(rd,w),ff=dot(vv,w),u=clamp((ff-bb*ee)/max(cc-bb*bb,1e-5),0.,1.); vec3 q=p+vv*u; float s=dot(q-ro,rd); if(s<t){ float dd=length(ro+rd*s-q); col+=sk*u*u*mix(GOLD,WHITE,1.-k)*(1.-k)*.00007/(dd*dd+.000006+s*s*3e-7); } }
  // smoke and heat hanging in the hall
  float sm=fbm(uv*vec2(1.1,1.6)+vec2(T*.03,-T*.07)); col+=fogc*sm*sm*(.08+.18*heat)*smoothstep(-.9,.5,uv.y);
  return col;
}
void main(){
  vec2 uv=(2.*gl_FragCoord.xy-R)/min(R.x,R.y*1.35)-shift;
  // heat haze over the bath
  uv+=(vec2(vn(uv*9.+vec2(0,-T*1.6)),vn(uv*9.+vec2(4,-T*1.6)))-.5)*.006*heat*smoothstep(.5,-.4,uv.y)*(1.-rise);
  vec3 c=scene(uv);
  c*=1.15*(1.-.28*dot(uv+shift,uv+shift)*.35); c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
  c+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)*.045;
  o=vec4(c,1.);
}`;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const NUMS = ["heat", "over", "jet", "rise", "level", "plate", "cool", "gap", "half"] as const;
/** How fast each value follows its target, per second. */
const PACE = { heat: 3, over: 5, jet: 4, rise: 2.2, level: 14, plate: 4, cool: 2, gap: 99, half: 99 };

export function startScene(canvas: HTMLCanvasElement, look: Look, calm: boolean, onFrame: () => void) {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  const fs = shader(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, "#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}"));
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.warn("Scene unavailable:", gl.getShaderInfoLog(fs));
    return null;
  }
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  const at: Record<string, WebGLUniformLocation | null> = {};
  const u = (n: string) => (at[n] ??= gl.getUniformLocation(prog, n));

  const cur = { ...still(), tops: [...look.tops], billed: [...look.billed], tips: [...look.tips], ghost: [...look.ghost] };
  for (const k of NUMS) cur[k] = look[k];
  cur.view = structuredClone(look.view);
  let ptr: V3 = [0, 0, 0];
  let quality = 1, slow = 0, frames = 0, raf = 0, last = 0, clock = 20, seen = true;
  let struck = -99;
  let basis = { cx: [1, 0, 0] as V3, cy: [0, 1, 0] as V3, cz: [0, 0, -1] as V3 };
  const size = { w: 1, h: 1 };
  const fit = () => {
    const r = canvas.getBoundingClientRect();
    size.w = r.width || 1; size.h = r.height || 1;
    const px = Math.min(devicePixelRatio, 1.25) * quality;
    canvas.width = Math.max(1, Math.round(size.w * px)); canvas.height = Math.max(1, Math.round(size.h * px));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const unit = () => Math.min(size.w, size.h * 1.35);
  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    if (last && !calm) {
      // Drop resolution on machines that cannot keep up.
      slow += now - last; frames++;
      if (frames === 45) { if (slow / frames > 21 && quality > 0.5) { quality *= 0.82; fit(); } slow = frames = 0; }
    }
    last = now;
    if (!calm) clock += dt;
    const ease = (from: number, to: number, pace: number) => (calm ? to : from + (to - from) * (1 - Math.exp(-dt * pace)));
    for (const k of NUMS) cur[k] = ease(cur[k], look[k], PACE[k]);
    for (let i = 0; i < N; i++) { cur.tops[i] = ease(cur.tops[i], look.tops[i], 5); cur.billed[i] = ease(cur.billed[i], look.billed[i], 9); }
    for (let i = 0; i < 3; i++) { cur.tips[i] = ease(cur.tips[i], look.tips[i], 2.6); cur.ghost[i] = ease(cur.ghost[i], look.ghost[i], 4); }
    if (look.shock !== cur.shock) { cur.shock = look.shock; struck = clock; }
    const v = cur.view, w = look.view;
    for (let i = 0; i < 3; i++) { v.ro[i] = ease(v.ro[i], w.ro[i], 6); v.ta[i] = ease(v.ta[i], w.ta[i], 6); }
    v.f = ease(v.f, w.f, 6); v.shift = [ease(v.shift[0], w.shift[0], 6), ease(v.shift[1], w.shift[1], 6)];
    const sway: V3 = calm ? v.ro : [v.ro[0] + Math.sin(clock * 0.21) * 0.18 + (look.pointer ? look.pointer[0] * 0.25 : 0), v.ro[1] + Math.sin(clock * 0.17) * 0.08, v.ro[2]];
    const cz = norm(sub(v.ta, sway)), cx = norm(cross(cz, [0, 1, 0])), cy = cross(cx, cz);
    basis = { cx, cy, cz };
    cur.view.ro = v.ro;
    eye = sway;
    // where the pointer touches the bath
    let p: V3 = [ptr[0], ptr[1], 0];
    if (look.pointer) {
      const d = rayAt(look.pointer[0], look.pointer[1]);
      if (d[1] < -0.01) { const t = -eye[1] / d[1]; if (t < 40) p = [eye[0] + d[0] * t, eye[2] + d[2] * t, 1]; }
    }
    ptr = [ease(ptr[0], p[0], 9), ease(ptr[1], p[1], 9), ease(ptr[2], p[2], 4)];
    gl.uniform2f(u("R"), canvas.width, canvas.height); gl.uniform2f(u("shift"), ...v.shift); gl.uniform2f(u("S"), cur.gap, cur.half);
    gl.uniform3f(u("ro"), ...eye); gl.uniform3f(u("cx"), ...cx); gl.uniform3f(u("cy"), ...cy); gl.uniform3f(u("cz"), ...cz); gl.uniform3f(u("ptr"), ...ptr); gl.uniform3fv(u("tips"), cur.tips); gl.uniform3fv(u("ghost"), cur.ghost); gl.uniform1f(u("shock"), calm ? 99 : clock - struck);
    gl.uniform1f(u("T"), clock); gl.uniform1f(u("F"), v.f); gl.uniform1f(u("hover"), look.hover);
    for (const k of NUMS) if (k !== "gap" && k !== "half") gl.uniform1f(u(k), cur[k]);
    gl.uniform2fv(u("P"), cur.tops.flatMap((t, i) => [t, cur.billed[i]]));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    onFrame();
  };
  let eye: V3 = [...look.view.ro];
  /** Pointer in -1..1 of the canvas (y up) to a world direction. */
  const rayAt = (x: number, y: number): V3 => {
    const k = unit(), a = (x * size.w) / k - cur.view.shift[0], b = (y * size.h) / k - cur.view.shift[1], { cx, cy, cz } = basis;
    return norm([0, 1, 2].map((i) => cx[i] * a + cy[i] * b + cz[i] * cur.view.f) as V3);
  };
  const loop = (now: number) => { draw(now); raf = requestAnimationFrame(loop); };
  const run = () => { cancelAnimationFrame(raf); last = 0; if (seen && !document.hidden) { if (calm) draw(0); else raf = requestAnimationFrame(loop); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
  const ro = new ResizeObserver(() => { fit(); if (calm) draw(0); });
  fit(); io.observe(canvas); ro.observe(canvas);
  document.addEventListener("visibilitychange", run);
  return {
    /** World point to CSS pixels in the canvas. */
    project(p: V3) {
      const d = sub(p, eye), z = dot(d, basis.cz), k = unit() / 2, v = cur.view;
      return { x: size.w / 2 + ((dot(d, basis.cx) / z) * v.f + v.shift[0]) * k, y: size.h / 2 - ((dot(d, basis.cy) / z) * v.f + v.shift[1]) * k, front: z > 0 };
    },
    ray: (x: number, y: number) => ({ from: eye, dir: rayAt((2 * x) / size.w - 1, 1 - (2 * y) / size.h) }),
    now: cur,
    redraw: () => { if (calm) draw(0); },
    quality: () => quality,
    stop() { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", run); },
  };
}
export type Scene = NonNullable<ReturnType<typeof startScene>>;
