// Aerial 2D water material: simulation-supplied depths and wetness.
// Distinct optical/flow regimes for open ocean, river, lake and rain puddles.
export const waterVertex = `#version 300 es
precision highp float;
out vec2 vUv;
void main(){
 vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
 vUv=p; gl_Position=vec4(p*2.0-1.0,0.0,1.0);
}`;
export const waterFragment = `#version 300 es
precision highp float;
in vec2 vUv;out vec4 frag;
uniform sampler2D uField;
uniform vec2 uSize;
uniform float uTime,uWind,uLight,uRain,uQuality,uTide;
uniform int uPreset;
uniform vec3 uRipples[8];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=.57*noise(p)+.27*noise(p*2.08+9.0);if(uQuality>.3)v+=.11*noise(p*4.23+17.0);if(uQuality>.7)v+=.05*noise(p*8.3);return v;}
// Recover a continuous free surface from wet samples rather than blurring water
// depth over dry terrain. This keeps the shoreline tied to bathymetry.
vec4 field(vec2 uv,out float surface,out float wetWeight){
 vec2 p=clamp(uv*uSize-.5,vec2(0),uSize-1.0);
 ivec2 i=ivec2(floor(p)),j=min(i+1,ivec2(uSize)-1);vec2 f=fract(p);
 vec4 a=texelFetch(uField,i,0),b=texelFetch(uField,ivec2(j.x,i.y),0),
 c=texelFetch(uField,ivec2(i.x,j.y),0),e=texelFetch(uField,j,0);
 vec4 w=vec4((1.0-f.x)*(1.0-f.y),f.x*(1.0-f.y),(1.0-f.x)*f.y,f.x*f.y);
 vec4 depths=vec4(a.r,b.r,c.r,e.r);
 vec4 levels=depths+vec4(a.g,b.g,c.g,e.g);
 vec4 wetWeights=w*smoothstep(vec4(.001),vec4(.025),depths);
 wetWeight=dot(wetWeights,vec4(1.0));
 surface=dot(wetWeights,levels)/max(wetWeight,.00001);
 return a*w.x+b*w.y+c*w.z+e*w.w;
}
// Irregular local rain rings, not ocean swell repeated over puddles.
float rainRing(vec2 p,float t){
 vec2 cell=floor(p),f=fract(p);
 vec2 center=.22+.56*vec2(hash(cell+12.4),hash(cell+37.1));
 float age=fract(t*(.65+.45*hash(cell))+hash(cell+6.2));
 float radius=age*.49;
 float ring=exp(-pow((length(f-center)-radius)*32.0,2.0));
 return ring*(1.0-age)*smoothstep(0.0,.12,age);
}
void main(){
 vec2 uv=vec2(vUv.x,1.0-vUv.y),p=uv*uSize;
 float surface,wetWeight;
 vec4 data=field(uv,surface,wetWeight);float d=data.r,elevation=data.g,wet=data.b,flow=data.a;
 bool beach=uPreset==0,river=uPreset==1,urban=uPreset==3;
 float t=uTime;
 float coarse=fbm(p*1.65),fine=noise(p*95.0),grit=noise(p*28.0);
 float wind=uWind;
 float signedDepth=wetWeight>.001?surface-elevation:-.12;
 if(beach && wetWeight<=.001)signedDepth=min(0.0,uTide-elevation);
 // Swash phases are grouped, curved and broken; the near-shore film advances
 // then recedes instead of a permanent colored strip over the sand.
 float coastWarp=(noise(vec2(p.x*.65,p.y*.42))-.5)*.74;
 float group=.50+.50*noise(vec2(p.x*.38-t*.13,p.y*.32));
 float phase=p.x*3.6+coastWarp*2.8+p.y*.16-t*(1.35+wind*.46);
 float secondary=p.x*5.25-p.y*.45+(coarse-.5)*2.1-t*2.04;
 float swell=.73*sin(phase)+.27*sin(secondary);
 float swash=beach?(.032+.105*wind)*swell*group*exp(-abs(signedDepth)*7.0):0.0;
 float visualDepth=urban?d:max(0.0,mix(signedDepth,d,smoothstep(.16,.52,d))+swash);
 float cover=smoothstep(.002,beach?.038:.025,visualDepth);
 float shore=exp(-abs(visualDepth-.055)*13.0);
 if(beach){
   float recent=exp(-max(-signedDepth,0.0)*8.5);
   wet=max(wet*.72,recent*.68*exp(-max(signedDepth,0.0)*.25));
 }
 vec3 drySand=vec3(.82,.71,.51)+(fine-.5)*.075+(grit-.5)*.055+(coarse-.5)*.035;
 vec3 wetSand=vec3(.57,.46,.31)+(fine-.5)*.042;
 vec3 land=beach?mix(drySand,wetSand,wet*.78):urban?mix(vec3(.22,.246,.265)+(fine-.5)*.07,vec3(.09,.115,.13),wet*.8):mix(vec3(.29,.43,.23)+(coarse-.5)*.13,vec3(.20,.28,.17),wet*.65);
 vec3 bed=beach?mix(drySand,wetSand,.25):urban?land:mix(vec3(.39,.35,.23),vec3(.23,.30,.20),coarse);
 vec3 shallows=beach?vec3(.14,.55,.53):river?vec3(.18,.40,.32):urban?vec3(.31,.40,.43):vec3(.15,.34,.37);
 vec3 deep=beach?vec3(.025,.22,.32):river?vec3(.055,.22,.18):urban?vec3(.10,.21,.26):vec3(.035,.20,.25);
 float extinction=1.0-exp(-visualDepth*(beach?3.0:river?2.4:urban?3.6:2.0));
 vec3 water=mix(bed,mix(shallows,deep,1.0-exp(-visualDepth*.75)),extinction);
 float surfaceWave=0.0,slopeX=0.0,slopeY=0.0,foam=0.0;
 if(beach){
   float chop=noise(vec2(p.x*8.5-t*.6,p.y*5.8+t*.23))-.5;
   surfaceWave=swell*(.030+.024*wind)*group+chop*.035*wind;
   slopeX=cos(phase)*.14*group*(.35+wind)+cos(secondary)*.065+chop*.12;
   slopeY=(noise(p*7.5+vec2(-t*.17,t*.13))-.5)*(.10+.17*wind);
   // Breaking foam is restricted to shallow crest zones, not every offshore wave.
   float breakup=noise(vec2(p.x*17.0-t*.45,p.y*13.0+t*.13));
   float crest=smoothstep(.38,.87,swell+(coarse-.50)*.55);
   float breaking=crest*exp(-pow((visualDepth-.18)/.16,2.0))*smoothstep(.22,.69,breakup);
   float lace=exp(-pow((visualDepth-.025)/.037,2.0))*smoothstep(.43,.73,breakup)
      *smoothstep(-.12,.62,swell);
   foam=clamp((breaking*.52+lace*.72)*(.48+.52*wind),0.0,.82);
 }else if(river){
   // The authored river runs downstream along Y. Advect anisotropic turbulence
   // along that axis at a speed influenced by simulated flow, never coastal swell.
   float speed=.38+min(flow,2.0)*.72;
   vec2 stream=vec2(p.x*5.8,p.y*1.15-t*speed);
   float longRipples=noise(stream+vec2(noise(p*.7)*2.2,0.0))-.5;
   float eddies=noise(vec2(p.x*3.2,p.y*3.2-t*speed*.7))-.5;
   surfaceWave=(longRipples*.055+eddies*.026)*(.55+.45*wind);
   slopeX=longRipples*(.18+.16*wind);slopeY=eddies*.12;
   foam=smoothstep(.15,.75,flow)*shore*smoothstep(.65,.86,noise(stream*2.1))*.16;
 }else if(!urban){
   // Lake: low-amplitude multidirectional wind ripples with broad irregular patches.
   float breeze=noise(vec2(p.x*2.7+p.y*.82-t*.33,p.y*3.8+p.x*.5+t*.11))-.5;
   float ripple=noise(vec2(p.x*7.0-t*.22,p.y*5.4+p.x*.67))-.5;
   surfaceWave=(breeze*.026+ripple*.018)*(.2+.8*wind);
   slopeX=breeze*.13*wind;slopeY=ripple*.12*wind;
 }else{
   float ring=rainRing(p*4.5,t)+rainRing(p*3.0+17.1,t*.83);
   surfaceWave=ring*uRain*.016;
   slopeX=(noise(p*12.0+vec2(t*.27,0.0))-.5)*.045*uRain;
   slopeY=(noise(p*11.0-vec2(0.0,t*.21))-.5)*.045*uRain;
 }
 float caustic=0.0;
 if(!urban && uQuality>.25){
   vec2 q=p*vec2(12.0,10.0)+vec2(noise(p*3.0+t*.18),noise(p*2.5-t*.13))*3.1;
   float lines=abs(noise(q)-noise(q*1.32+12.4));
   caustic=(1.0-smoothstep(.025,.18,lines))*exp(-visualDepth*3.2)*extinction;
 }
 water+=vec3(.10,.18,.15)*caustic*.35;
 vec3 normal=normalize(vec3(-slopeX,-slopeY,1.0));
 float highlight=pow(max(0.0,dot(normal,normalize(vec3(-.26,.19,1.0)))),42.0);
 float reflection=(.035+.08*wind)*highlight*uLight*(.42+.58*noise(p*5.0+vec2(t*.12,-t*.14)));
 water+=vec3(.22,.37,.38)*surfaceWave+vec3(.83,.91,.94)*reflection*extinction;
 water=mix(water,vec3(.35,.48,.52),uRain*.11*extinction);
 if(uRain>.001&&!urban)water+=rainRing(p*5.5,t)*uRain*.027*extinction;
 for(int i=0;i<8;i++){
  vec3 r=uRipples[i];if(r.z>=0.0&&r.z<3.0){
   float distance=length(p-r.xy),ring=exp(-pow((distance-r.z*1.6)*8.0,2.0))*(1.0-r.z/3.0);
   water+=vec3(.16,.25,.27)*ring;
  }
 }
 water=mix(water,vec3(.88,.94,.90),foam*cover);
 vec3 color=mix(land,water,cover);
 color*=.38+.62*uLight; color=mix(color,vec3(.29,.36,.43),uRain*.12);
 frag=vec4(clamp(color,0.0,1.0),1.0);
}`;
