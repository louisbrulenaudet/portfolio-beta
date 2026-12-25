#version 300 es
precision highp float;
uniform vec3 pool; // dimensions in CSS pixels and time in seconds
uniform vec4 pulses[12]; // source position, start time, impulse
uniform vec4 profile; // speed, spread, frequency, damping
// Centre, width, rotation, then velocity, grip (1) or negative reaction time, lift.
uniform vec4 floats[18];
out float edge;
out vec2 point;
out vec2 caustics;
out float shadow;
out vec2 detail;
out vec3 surface;
out vec4 light;

// Approximate the waterline in each model's local coordinates.
float hull(int id, vec2 v) {
  if(id==0){
    vec2 d=abs(v)-vec2(.266,.27);
    return length(max(d,0.))-.081;
  }
  if(id<3) {
    float sole=length(vec2(v.x*1.98,v.y))*.65-.254;
    float opening=length(vec2(v.x*1.48,v.y+.176))-.117;
    return max(sole,-opening);
  }
  if(id==3) {
    vec2 cat=max(abs(v+vec2(0.,.04))-vec2(.105,.078),0.);
    float hole=min(length(cat)-.14,abs(v.x)-.109+max(.18-v.y,0.));
    return max(length(v)-.428,-hole);
  }
  if(id==4) return min(length(v+vec2(0.,.018))-.359,
                       length(vec2(abs(v.x)-.227,v.y-.2))-.164);
  if(id==5) {
    vec2 d=abs(v);
    return length(max(vec2(min(d.x,d.y),max(d.x,d.y))-vec2(.055,.26),0.))-.15;
  }
  return length(max(abs(v)-.225,0.))-.14;
}

// Sample the same travelling wave packet as floatOnWaves.
// Calculate slopes at grid vertices and interpolate across the water.
void main(){
  int i=gl_VertexID;
  int row=gl_InstanceID;
  vec2 uv=vec2(float(i/2)/120.,float(row+i%2)/72.);
  // Keep the longer mesh dimension along the longer screen axis.
  if(pool.y>pool.x)uv=uv.yx;
  gl_Position=vec4(uv*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  vec2 p=uv*pool.xy;
  float t=pool.z;
  float depth=clamp(min(pool.x,pool.y)*.083,24.,84.);
  point=p;
  vec2 q=.015*p;
  vec2 tide=vec2(q.y+q.x*.64+t*.74,q.x-q.y*.7-t*.58);
  vec2 drift=vec2(sin(tide.x),cos(tide.y));
  vec2 swell=vec2(cos(q.y*1.84+t*.81+drift.x),sin(q.x*1.65+t*.83+drift.y));
  vec2 wind=vec2(dot(q,vec2(2.84,1.77))-t*1.38+swell.y,
                 dot(q,vec2(-1.9,3.8))+t*1.24+drift.x*1.7);
  vec2 chop=vec2(sin(wind.x),cos(wind.y));
  // Estimate convergence from the spatial derivatives of the primary slopes.
  // Evaluate at vertices so the light remains smooth across triangle edges.
  float focus=.42*(.64*cos(tide.x)+.7*sin(tide.y))
             +.13*(2.84*cos(wind.x)-3.8*sin(wind.y));
  vec3 slope=vec3(.32*drift+.21*swell+.08*chop,.45*focus);
  detail=p*.094+vec2(.73,-.52)*t+swell+chop*.62;
  // Keep the strongest reflections outside the reading area.
  float outer=smoothstep(.15,.55,length(uv-.5));
  vec2 current=vec2(sin(.24*t+q.y*.38),cos(.19*t-q.x*.26));
  light=vec4(outer,dot(drift,current),1.,0.);
  for(int j=0;j<12;j++){
    vec4 pulse=pulses[j];
    float age=t-pulse.z;
    if(pulse.w==0. || age>2. || age<0.)continue;
    vec2 d=p-pulse.xy;
    float radius=length(d);
    float phase=radius-profile.x*age;
    if(abs(phase)>110.)continue;
    float envelope=exp(-phase*phase*profile.y-age*profile.w)*pulse.w;
    float k=phase*profile.z;
    vec2 radial=d/max(6.,radius);
    float trailing=2.2*k-.8*age;
    slope.xy+=radial*(sin(k)+.28*sin(trailing))*envelope;
    slope.z+=envelope*(.7*cos(k)+.29*cos(trailing));
  }
  // A shallow meniscus bends the reflection along the closest waterline.
  edge=60.;
  shadow=36.;
  // Trace the light back to the surface. The projected floor occupies a
  // smaller rectangle and the ray bends up the wall at its lower edge.
  vec2 bed=p+3.*slope.xy;
  float path=clamp(min(bed.x,pool.y-bed.y)/depth,0.,1.);
  vec2 ray=(bed-.5*pool.xy)/(1.-2.*depth*path/pool.xy)+.5*pool.xy
           +depth*path*vec2(.76,-1.15);
  vec2 rim=vec2(0.);
  for(int j=0;j<9;j++){
    vec4 obj=floats[j*2], motion=floats[j*2+1];
    vec2 d=p-obj.xy;
    vec2 projected=ray-obj.xy;
    float reach=.56*obj.z+35.;
    if(obj.z<=0.||min(length(d),length(projected))>reach)continue;
    float grip=max(0.,motion.z);
    float width=obj.z*(1.+.046*motion.w+.055*grip);
    float contact=1.;
    // Match the vinyl spin and fade contact where a flip lifts the rim.
    if(motion.z<0.){
      float t=1.+motion.z, pulse=sin(3.141593*t);
      float spin=6.283185*smoothstep(0.,1.,t);
      if(j==3){
        obj.w+=spin;
        width*=1.+.08*pulse;
      }else if(j==1 || j==2){
        contact-=.9*abs(sin(spin));
      }else if(j==6){
        obj.w-=.33*pulse*sin(12.56*t);
      }else{
        contact-=.65*pulse;
      }
    }
    float c=cos(obj.w), s=sin(obj.w);
    mat2 turn=mat2(c,s,-s,c);
    float shade=hull(j,turn*projected/width)*width;
    shadow=min(shadow,shade+7.*(1.-contact));
    if(length(d)>reach)continue;
    vec2 local=turn*d/width;
    vec2 radial=d/max(1.,length(d));
    // A flat side pushes a sheet of water perpendicular to its edge.
    // Clamp to the rounded box's core to blend smoothly around the corners.
    if(j==0 || j>=6){
      vec2 core=j==0 ? vec2(.266,.27) : vec2(.225);
      vec2 outward=local-clamp(local,-core,core);
      radial=(outward*turn)/max(.001,length(outward));
    }
    float forward=dot(radial,motion.xy)/(190.+length(motion.xy));
    // Stretch the trailing film and concentrate the bow wave on release.
    float gap=hull(j,local)*width+min(0.,forward)*min(15.,width*.1);
    if(gap<edge){
      edge=gap;
      rim=radial;
      light.z=contact*mix(1.,.52,grip)+max(0.,forward)*.42;
      light.w=max(0.,motion.w)*(.5+.5*forward);
    }
  }
  float meniscus=exp(-abs(edge-3.)*.1)*light.z;
  slope.xy+=(.14*drift+.35*rim)*meniscus;
  detail+=rim*meniscus+0.6*slope.xy;
  vec2 displacement=slope.xy/(1.+.34*length(slope.xy));
  vec2 lattice=p*(3.141593/clamp(depth*1.73,68.,133.));
  caustics=lattice+.58*current+.38*drift+.22*swell+.075*chop+.46*displacement;
  surface=vec3(displacement,slope.z);
}
// fragment
#version 300 es
precision highp float;
in float edge;
in vec2 point;
in vec2 caustics;
in float shadow;
in vec2 detail;
in vec3 surface;
in vec4 light;
uniform vec3 pool;
out vec4 color;

void main(){
  float depth=clamp(min(pool.x,pool.y)*.083,24.,84.);
  vec2 p=point+surface.xy*7.;
  vec2 nearSide=p/depth, farSide=(pool.xy-p)/depth;
  vec2 wall=min(nearSide,farSide);
  vec2 corner=max(1.34-wall,0.);
  float inset=.34-length(corner)+max(0.,min(wall.x,wall.y)-1.34);
  float border=min(wall.x,wall.y);
  float floorMask=smoothstep(-.032,.032,inset);
  // Sunlight reaches the left and lower walls. The other walls shade the floor.
  float shade=smoothstep(-.14,.12,min(nearSide.y-2.1,farSide.x-1.86));
  float litWall=smoothstep(-.18,.18,min(nearSide.y,farSide.x)-min(nearSide.x,farSide.y));
  vec3 deep=vec3(.055,.32,.59);
  vec3 wallColor=mix(deep,vec3(.035,.49,.79),litWall)
                 +vec3(.045,.15,.13)*pow(max(0.,1.-border),2.);
  vec3 floorColor=mix(vec3(.076,.389,.72),vec3(.13,.637,.908),shade);
  vec3 water=mix(wallColor,floorColor,floorMask);
  water-=vec3(.024,.077,.105)*exp(-abs(inset)*9.);
  water+=vec3(.014,.036,.034)*smoothstep(0.,1.,border)*light.y;

  // Intersect two families of refracted rays. Changing focal width breaks
  // the crests into short arcs instead of painting a grid on the surface.
  vec2 phase=caustics+.24*sin(caustics.yx*1.6+surface.z);
  vec2 blur=.5+.5*sin(phase.yx*1.38+phase*.6+light.y);
  vec2 distanceToFocus=sin(phase);
  vec2 lines=exp(-distanceToFocus*distanceToFocus*(5.+56.*blur));
  lines*=.2+.8*blur;
  float rays=lines.x+lines.y+.33*lines.x*lines.y;
  float illumination=mix(.26*litWall,shade,floorMask);
  water+=vec3(.23,.305,.126)*illumination*(.49+.51*light.x)*rays;
  float occlusion=1.-smoothstep(-7.,7.,shadow);
  water=mix(water,vec3(.018,.265,.604),occlusion*(.32+.32*illumination));

  float ripple=sin(detail.x+.76*detail.y+sin(detail.y))*cos(detail.y*1.43-.45*detail.x);
  float capillary=sin(detail.x*2.7-detail.y+ripple)*cos(detail.y*3.1+detail.x);
  vec2 glint=surface.xy+vec2(.17*ripple,.16*sin(detail.x)+.09*capillary)-vec2(-.42,.51);
  float reflection=dot(glint,glint);
  water+=vec3(.04,.081,.072)*clamp(surface.z,-1.5,1.5);
  water+=light.x*(.07*exp(-reflection*10.)+.84*exp(-reflection*270.));
  float band=edge-2.+1.8*ripple;
  water*=1.-.12*exp(-abs(band)*.16)*light.z;
  water+=vec3(.59,.89,1.)*exp(-abs(band-3.)*.45)*
         ((.22+.16*ripple)*light.z+.35*light.w);
  color=vec4(water,1.);
}
