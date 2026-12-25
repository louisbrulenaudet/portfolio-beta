#version 300 es
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec3 color;
uniform vec3 angle;
out vec3 normal, base, local;
mat2 turn(float t) {
  float c=cos(t), s=sin(t);
  return mat2(c,s,-s,c);
}
vec3 rotate(vec3 a) {
  // Rock around the pool axes after rotating the float in the water.
  a.xy=turn(angle.z)*a.xy;
  a.xz=turn(angle.y)*a.xz;
  a.yz=turn(angle.x)*a.yz;
  return a;
}
// Model index in Hero and remaining reaction time (1 to 0).
uniform vec2 motion;
void main() {
  vec3 pos=p, dir=n;
  if(motion.y>0.){
    int id=int(motion.x);
    float t=1.-motion.y, pulse=sin(3.141593*t);
    float bounce=pulse*sin(12.56*t);
    float spin=6.283185*smoothstep(0.,1.,t);
    vec3 twist=vec3(0.);
    if(id==0){
      // Hinge the screen down, then spring it open.
      twist.x=-.14*bounce+.91*pulse*smoothstep(-.02,.04,p.y);
    }else if(id==1){
      twist.y=spin;
      pos.y+=.105*pulse;
    }else if(id==2){
      twist.x=-spin;
      twist.z=.36*bounce;
    }else if(id==3){
      // Tumble around the cut-out while keeping the open centre visible.
      twist.z=spin;
      twist.y=.58*bounce;
      pos*=1.+.08*pulse;
    }else if(id==4){
      // Squeeze the lower lobes of the print towards the cheeks.
      float hug=pulse*pulse*smoothstep(.03,.54,-p.y);
      pos.x*=1.-.24*hug;
      pos.y+=.19*hug;
      pos.z+=.09*hug;
      twist.z=.15*bounce;
    }else if(id==5){
      float snake=color.b>.85?sign(p.y):sign(color.b-color.r);
      pos.xy+=snake*pulse*vec2(.115*sin(11.*t+4.*p.y),.08);
      twist.z=.24*bounce;
    }else if(id==6){
      twist.z=-.33*bounce;
    }else if(id==7){
      twist.y=.45*bounce;
      pos.y*=1.+.12*bounce;
    }else{
      twist.x=.32*bounce;
      pos.y+=.09*pulse;
    }
    pos.yz=turn(twist.x)*pos.yz;
    dir.yz=turn(twist.x)*dir.yz;
    pos.xz=turn(twist.y)*pos.xz;
    dir.xz=turn(twist.y)*dir.xz;
    pos.xy=turn(twist.z)*pos.xy;
    dir.xy=turn(twist.z)*dir.xy;
  }
  pos=rotate(pos);
  gl_Position=vec4(pos.xy,-pos.z,1.-.14*pos.z);
  normal=rotate(dir);
  base=color;
  local=p;
}
// fragment
#version 300 es
precision highp float;
uniform sampler2D decal;
uniform vec2 motion;
in vec3 normal, base, local;
out vec4 fragmentColor;

float panel(vec2 p,vec2 size,float r){
  vec2 q=abs(p)-size+r;
  return 1.-smoothstep(r-.004,r+.004,length(max(q,0.)));
}

// The SVG uses a fixed 19.25px character advance.
vec3 editor(vec2 st){
  vec3 ink=texture(decal,clamp(st,.002,.998)).rgb;
  vec2 px=st*vec2(880.,400.);
  float tick=floor(120.*(1.-motion.y));
  if(px.x<216.||px.y<89.||px.y>363.) return ink;
  vec2 caret;
  if(tick==0.) caret=vec2(2.,333.);
  else if(tick<34.) caret=vec2(min(tick,29.),126.);
  else if(tick<62.) caret=vec2(min(tick-34.,23.),192.);
  else if(tick<88.) caret=vec2(min(tick-62.,22.),239.);
  else if(tick<113.) caret=vec2(min(tick-88.,21.)+37./19.25,286.);
  else caret=vec2(min(tick-113.,2.),333.);
  vec2 delta=px-vec2(225.+19.25*caret.x,caret.y-11.);
  if(delta.y>23.||(delta.y>=-23.&&delta.x>=0.)) ink=vec3(.063,.078,.149);
  if(abs(delta.y)<19.&&delta.x>=0.&&delta.x<10.&&mod(tick,12.)<7.)
    ink=vec3(.35,.91,1.);
  return ink;
}

vec3 badge(vec2 p){
  float t=1.-motion.y;
  float show=smoothstep(0.,.26,t)*(1.-smoothstep(.72,1.,t));
  int id=int(motion.x);
  if(id==6){
    float a=3.141593*smoothstep(0.,1.,t);
    p=mat2(cos(a),sin(a),-sin(a),cos(a))*p/(1.+.18*show);
  }
  vec2 st=clamp(.5+p*vec2(.68,-.68),.009,.991);
  vec4 mark=texture(decal,st);
  vec3 c=max(mix(vec3(.045,.054,.072),mark.rgb,mark.a),vec3(.039,.043,.059));
  if(id==7){
    // A passing type check.
    vec2 k=mat2(.707,-.707,.707,.707)*(p+vec2(.09,.21));
    float tick=max(panel(k-vec2(.28,0.),vec2(.34,.069),.058),
                   panel(k-vec2(0.,.12),vec2(.065,.19),.056));
    c=mix(c,mix(vec3(.01,.72,.48),vec3(1.),tick),show);
  }else if(id==8){
    float line=floor((.02-p.y)*6.);
    float width=.28+.13*sin(line*8.);
    float bar=panel(vec2(p.x+.42-width,mod(.02-p.y,1./6.)-.07),vec2(width,.031),.018);
    if(line>=0.&&line<floor(t*8.)&&line<3.)
      c=mix(c,vec3(.24,1.,.58),show*bar);
    if(p.y>0.) c+=show*c*vec3(0.,.65,.23);
  }
  return c;
}

vec3 laptop(vec2 p){
  vec3 c=vec3(.118,.14,.181);
  if(p.y>0.){
    vec2 st=(p-vec2(0.,.35))*vec2(.81,-1.78)+.5;
    vec3 screen=editor(st);
    c=mix(c,screen,panel(p-vec2(0.,.35),vec2(.615,.28),.058));
  }else{
    vec2 k=p+vec2(0.,.263);
    vec2 key=mod(k+vec2(.044,.032),vec2(.088,.064))-vec2(.044,.032);
    float keys=panel(k,vec2(.575,.161),.033);
    c+=keys*(.12-.26*panel(key,vec2(.039,.028),.009)+.52*panel(key,vec2(.011,.005),.003));
    c=mix(c,vec3(.29,.32,.37),panel(p+vec2(0.,.53),vec2(.206,.078),.026));
  }
  return c;
}

void main(){
  vec3 n=normalize(normal);
  if(n.z<0.) n=-n;
  vec3 c=base;
  vec2 p=local.xy;
  float seam=atan(p.y,p.x);

  if(base.r<.009){
    c=laptop(p);
    seam=p.x*3.+p.y;
  }else if(base.r<.026){
    c=vec3(1.,.794,.025);
    float toe=1.-smoothstep(-.46,-.445,p.y-.058*cos(p.x*9.));
    float trim=smoothstep(.262,.275,length((p-vec2(.005,.345))*vec2(1.47,1.)));
    c=mix(vec3(.07,.101,.14),c,trim*(1.-toe));
    c=mix(c,vec3(.065,.092,.146),smoothstep(.275,.289,abs(p.x))*.92);
  }
  else if(base.r<.032){
    c=badge(p);
  }else if(base.r<.039){
    // Project the supplied print onto its matching die-cut vinyl surface.
    c=texture(decal,.5+p*vec2(1.,-573./535.)/1.75).rgb;
    if(c.b>.33) c=vec3(1.,.61,0.);
  }
  // Heat-pressed seam and gathered vinyl.
  float weld=exp(-abs(local.z)*38.);
  float fold=sin(72.*seam+5.*sin(11.*seam)+local.z*19.);
  float grain=sin(143.*seam+sin(26.*seam)*4.+local.z*35.);
  fold+=grain*.4;
  float pinch=exp(-abs(local.z)*13.);
  c*=1.-pinch*abs(fold)*.1;
  n=normalize(n+vec3(p.y,-p.x,0.)*fold*(.011+.11*pinch+.09*weld));
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float rim=pow(1.-n.z,2.4);
  float light=dot(n,normalize(vec3(-.54,.8,.69)));
  float glint=max(0.,dot(r,normalize(vec3(-.55,.72,.56))));
  float strip=exp(-pow(abs(r.x+.47*r.y-.79)*14.,2.))*smoothstep(-.1,.38,r.y);
  // Glossy clear coat, warm sun and a cool reflection below the waterline.
  vec3 col=c*(.67+.47*light-.16*weld);
  vec3 pool=vec3(.09,.62,.86);
  float bounce=smoothstep(-.25,.84,-r.y);
  col+=pool*(.155*bounce+rim*.45);
  col+=vec3(.98,.94,.87)*(.2*pow(glint,9.)+.96*pow(glint,128.));
  col+=.64*strip+.19*smoothstep(.68,.95,r.y);
  float sky=smoothstep(.25,.78,r.y+.18*sin(5.*r.x));
  col=mix(col,vec3(.85,.96,1.),sky*(.07+.32*rim));
  float glimmer=sin(12.*r.x+5.*sin(r.y*4.))*sin(17.*r.y-4.*r.x);
  col+=vec3(.54,.91,1.)*bounce*(.052+.19*smoothstep(.62,.95,glimmer));
  col+=.21*rim+.1*weld;
  if(base.r<.009 && p.y>0.) {
    // Limit glare on the dark display so the editor stays legible.
    float glass=panel(p-vec2(0.,.35),vec2(.615,.28),.058);
    col=mix(col,c+.04*sky+.07*strip,.87*glass);
  }
  if(motion.x==3.) col=mix(col,base,.25);
  if(motion.x==4.) col=mix(col,c,.42);
  fragmentColor=vec4(col,1.);
}
