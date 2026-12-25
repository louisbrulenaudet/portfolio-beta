#version 300 es
precision highp float;
uniform vec3 pool; // dimensions in CSS pixels and time in seconds
uniform vec4 pulses[12]; // source position, start time, impulse
uniform vec4 profile; // speed, spread, frequency, damping
// Centre, width, rotation, then velocity, grip (1) or negative reaction time, lift.
uniform vec4 floats[18];
out float edge;
out vec4 samples;
out vec2 detail;
out vec3 surface;
out vec4 light;

// Approximate the waterline in each model's local coordinates.
float hull(int id, vec2 v) {
  if(id==0){
    vec2 d=abs(v)-vec2(.266,.27);
    return length(max(d,0.))-.081;
  }
  if(id<3) return length(vec2(v.x*1.98,v.y))*.65-.254;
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
  vec3 slope=vec3(.42*drift+.29*swell+.13*chop,.45*focus);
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
  vec2 rim=vec2(0.);
  for(int j=0;j<9;j++){
    vec4 obj=floats[j*2], motion=floats[j*2+1];
    vec2 d=p-obj.xy;
    if(obj.z<=0.||length(d)>.56*obj.z+35.)continue;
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
  float meniscus=exp(-abs(edge-4.)*.08)*light.z;
  slope.xy+=(.21*drift+.53*rim)*meniscus;
  detail+=rim*meniscus+0.6*slope.xy;
  float ratio=pool.x/(1.77778*pool.y);
  vec2 aspect=min(vec2(1.),vec2(ratio,1./ratio));
  vec2 normal=slope.xy;
  float strength=length(normal);
  vec2 displacement=normal/(1.+.21*strength);
  vec2 offset=(uv-.5)*.967*aspect;
  vec2 px=aspect/pool.xy;
  vec2 coord=.5+offset+px*(displacement*(9.+5.*outer)+2.*current);
  // Refract the second light field more strongly at the passing wavefront.
  vec2 fine=.5+mat2(1.37,.36,-.36,1.37)*offset
            +px*(current*29.+swell*8.-drift*6.+displacement*16.);
  samples=vec4(clamp(coord,.001,.999),1.-abs(mod(fine,2.)-1.));
  surface=vec3(displacement,slope.z);
}
// fragment
#version 300 es
precision highp float;
in float edge;
in vec4 samples;
in vec2 detail;
in vec3 surface;
in vec4 light;
uniform sampler2D floorMap;
out vec4 color;

void main(){
  vec3 water=texture(floorMap,samples.xy).rgb;
  float strand=texture(floorMap,samples.zw).r;
  // Overlapping capillary waves break the sky reflection into narrow glints.
  float ripple=sin(detail.x+.76*detail.y+sin(detail.y))*
               cos(detail.y*1.43-.45*detail.x);
  float capillary=sin(detail.x*2.7-detail.y+ripple)*cos(detail.y*3.1+detail.x);
  vec2 sun=vec2(-.65,.76);
  float reflection=dot(surface.xy,sun)+.21*ripple;
  float caustic=clamp(surface.z,-1.5,1.5);
  float sky=smoothstep(.24,.96,reflection);
  // Only a narrow range of normals reflects the sun into the camera.
  vec2 glint=surface.xy+vec2(.22*ripple,.16*sin(detail.x)+.08*capillary)-.87*sun;
  float sunlight=1.-smoothstep(.0,.028,dot(glint,glint));
  water+=vec3(.055,.078,.084)*caustic*(.55+.45*light.x);
  water+=vec3(.036,.054,.041)*reflection;
  water+=light.x*(vec3(.15,.125,.08)*sky*sky+vec3(.62,.54,.42)*sunlight);
  // Thin strands split and merge as the focal distance changes.
  float focus=smoothstep(.18,.62,strand+.14*caustic+.038*ripple);
  float crossing=focus*smoothstep(.15,.55,water.r);
  float rays=(strand-.14)*(.19+.08*light.y)+focus*(.12+.09*caustic)+.13*crossing;
  water+=vec3(1.,.81,.49)*rays*(.14+.86*light.x);
  water+=vec3(.15,.09,.04)*water.r*(ripple+.28*capillary);
  float band=edge-3.+3.*ripple+2.*reflection;
  water*=1.-.24*exp(-abs(band)*.12)*light.z;
  water+=vec3(.69,.94,1.)*exp(-abs(band-4.)*.36)*
         ((.44+.30*ripple)*light.z+.48*light.w);
  color=vec4(water,1.);
}
