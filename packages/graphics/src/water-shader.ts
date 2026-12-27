// Aerial 2D water material. Physical depth and wetness are supplied by the simulation.
// No third-party texture or recording; wave normals, sand detail, foam and sky glints are procedural.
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
float noise(vec2 p){vec2 i=floor(p), f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=.57*noise(p)+.27*noise(p*2.08+9.0);if(uQuality>.3)v+=.11*noise(p*4.23+17.0);if(uQuality>.7)v+=.05*noise(p*8.3);return v;}
vec4 field(vec2 uv){
 vec2 p=clamp(uv*uSize-.5,vec2(0),uSize-1.0);
 ivec2 i=ivec2(floor(p)),j=min(i+1,ivec2(uSize)-1);vec2 f=fract(p);
 return mix(mix(texelFetch(uField,i,0),texelFetch(uField,ivec2(j.x,i.y),0),f.x),
 mix(texelFetch(uField,ivec2(i.x,j.y),0),texelFetch(uField,j,0),f.x),f.y);
}
void main(){
 vec2 uv=vec2(vUv.x,1.0-vUv.y),p=uv*uSize;
 vec4 data=field(uv);float d=data.r,elevation=data.g,wet=data.b,flow=data.a;
 bool beach=uPreset==0,river=uPreset==1,urban=uPreset==3;
 float t=uTime;
 float coarse=fbm(p*2.4),fine=noise(p*95.0),grit=noise(p*28.0);
 float phase=(p.x+sin(p.y*.85)*.19+coarse*.19)*5.6-t*(2.1+uWind*.8);
 float swell=sin(phase),crossWave=sin(p.y*10.8+p.x*3.1+t*(1.4+flow*.17));
 float surfaceWave=swell*.067+crossWave*.018+sin(p.x*24.0-p.y*17.0+t*3.6)*.009;
 // Thin, animated run-up at the surf edge; bathymetry & tide still come from the grid.
 float runup=beach?max(0.0,swell)*.105*exp(-abs(elevation-uTide)*5.0):0.0;
 float visualDepth=max(d,beach?max(0.0,uTide-elevation)*.14:0.0)+runup;
 float cover=smoothstep(.001,beach?.06:.035,visualDepth);
 float shore=exp(-abs(visualDepth-.075)*8.0);
 if(beach)wet=max(wet,exp(-max(elevation-uTide,0.0)*5.1)*.84);
 vec3 drySand=vec3(.88,.76,.55)+(fine-.5)*.085+(grit-.5)*.06;
 vec3 wetSand=vec3(.48,.39,.27)+(fine-.5)*.055;
 vec3 land=beach?mix(drySand,wetSand,wet*.8):urban?mix(vec3(.22,.246,.265)+(fine-.5)*.07,vec3(.09,.115,.13),wet*.8):mix(vec3(.29,.47,.26)+(coarse-.5)*.14,vec3(.24,.27,.15),wet*.75);
 // Approximate shallow sand/rock color seen through water, exponential depth extinction.
 float extinction=1.0-exp(-visualDepth*(beach?.78:1.2));
 vec3 shallows=beach?vec3(.20,.76,.68):river?vec3(.27,.59,.53):urban?vec3(.27,.39,.42):vec3(.18,.53,.54);
 vec3 deep=beach?vec3(.025,.26,.38):river?vec3(.06,.30,.29):urban?vec3(.10,.21,.26):vec3(.03,.24,.33);
 vec3 water=mix(shallows,deep,extinction);
 vec3 bed=beach?drySand:land;
 float caustic=pow(max(0.0,cos(p.x*15.7+p.y*9.6+sin(t+p.y*7.0))+cos(p.y*17.2-p.x*7.1+sin(t*1.3+p.x*6.0)))*.5,4.0);
 water=mix(water,bed,exp(-visualDepth*4.2)*.38)+caustic*exp(-visualDepth*2.4)*vec3(.05,.11,.09);
 // Moving wave-normal approximation + reflected sky glints, without scene reflection capture.
 float slopeX=cos(phase)*.38*(.35+uWind)+cos(p.x*24.0-p.y*17.0+t*3.6)*.11;
 float slopeY=cos(p.y*10.8+p.x*3.1+t*(1.4+flow*.17))*.22+cos(p.x*24.0-p.y*17.0+t*3.6)*.07;
 vec3 normal=normalize(vec3(-slopeX,-slopeY,1.0));
 float highlight=pow(max(0.0,dot(normal,normalize(vec3(-.36,.24,1.0)))),32.0);
 float glint=highlight*(.09+.24*uWind)*uLight*(.3+.7*noise(p*13.0+vec2(t*.17,-t*.21)));
 water+=vec3(.19,.42,.45)*surfaceWave+vec3(.95,.96,.83)*glint;
 water=mix(water,vec3(.40,.56,.63),.065+.11*uRain);
 // Shore-break foam: multiple coherent parallel crests, fragmented with noise.
 float crest=smoothstep(.62,.96,swell+.20*(coarse-.5));
 float breaker=beach?crest*exp(-abs(visualDepth-.24)*3.8)*(.40+.45*uWind):shore*.09*uWind;
 float foam=clamp(breaker*(.56+.44*noise(p*19.0+vec2(-t*.6,t*.2))),0.0,1.0);
 // Tiny lace at the wet shoreline and bubbles on the crest.
 if(beach)foam=max(foam,shore*smoothstep(.49,.83,noise(p*22.0+vec2(t*.45,-t*.21)))*.43);
 for(int i=0;i<8;i++){
  vec3 r=uRipples[i];if(r.z>=0.0&&r.z<3.0){
   float distance=length(p-r.xy),ring=exp(-pow((distance-r.z*1.6)*8.0,2.0))*(1.0-r.z/3.0);
   water+=vec3(.16,.25,.27)*ring;
  }
 }
 float rainRipples=smoothstep(.86,1.0,noise(p*21.0+vec2(t*8.0,t*6.0)))*uRain*.11;
 water+=rainRipples;water=mix(water,vec3(.91,.97,.94),foam*cover);
 vec3 color=mix(land,water,cover);
 color*=.38+.62*uLight; color=mix(color,vec3(.29,.36,.43),uRain*.12);
 frag=vec4(clamp(color,0.0,1.0),1.0);
}`;
