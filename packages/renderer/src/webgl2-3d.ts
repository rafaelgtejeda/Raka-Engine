import {validateMesh3D,type Mesh3D,type Vec3} from "./mesh3d";
import {validatePbrFactors,type PbrFactors} from "./pbr3d";
const VS=`#version 300 es
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
uniform mat4 uViewProjection;
out vec3 vPosition;
out vec3 vNormal;
void main(){vPosition=aPosition;vNormal=aNormal;gl_Position=uViewProjection*vec4(aPosition,1.0);}`;
const FS=`#version 300 es
precision highp float;
in vec3 vPosition;
in vec3 vNormal;
uniform vec3 uEye,uLightDir,uLight,uAmbient,uBase,uEmissive;
uniform float uMetallic,uRoughness;
out vec4 fragColor;
const float PI=3.14159265359;
vec3 unit(vec3 v){return v/max(length(v),0.00001);}
vec3 encodeSRGB(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(0.0)),vec3(1.0/2.4))-.055,step(vec3(.0031308),c));}
void main(){
 vec3 N=unit(vNormal),V=unit(uEye-vPosition),L=unit(uLightDir),H=unit(V+L);
 float nv=max(dot(N,V),0.0),nl=max(dot(N,L),0.0),nh=max(dot(N,H),0.0),vh=max(dot(V,H),0.0);
 float alpha=max(uRoughness,.045);alpha*=alpha;float a2=alpha*alpha;
 float denom=nh*nh*(a2-1.0)+1.0;float D=a2/max(PI*denom*denom,1e-10);
 float gv=nl*sqrt(max(nv*nv*(1.0-a2)+a2,0.0));
 float gl=nv*sqrt(max(nl*nl*(1.0-a2)+a2,0.0));
 float visibility=.5/max(gv+gl,1e-5);
 vec3 f0=mix(vec3(.04),uBase,uMetallic);
 vec3 F=f0+(1.0-f0)*pow(1.0-vh,5.0);
 vec3 diffuse=(1.0-F)*(1.0-uMetallic)*uBase/PI;
 vec3 color=(diffuse+D*visibility*F)*uLight*nl+uAmbient*uBase*(1.0-uMetallic)+uEmissive;
 // Diagnostic tone mapper (not an HDR/IBL pipeline).
 color=color/(1.0+color);
 fragColor=vec4(encodeSRGB(clamp(color,0.0,1.0)),1.0);
}`;
export interface Frame3D {
 readonly viewProjection:Float32Array;
 readonly eye:Vec3;
 /** Vector from the surface toward the directional light. */
 readonly lightDirection:Vec3;
 readonly lightRadiance:Vec3;
 readonly ambient:Vec3;
 readonly clearColor:Vec3;
}
export interface Draw3D { readonly mesh:number; readonly material:PbrFactors }
interface GpuMesh {vao:WebGLVertexArrayObject;buffers:WebGLBuffer[];count:number}
const finiteVec=(v:Vec3,max:number,min=0)=>v.length===3&&v.every(x=>Number.isFinite(x)&&x>=min&&x<=max);
export function validateFrame3D(f:Frame3D):void {
 if(!(f.viewProjection instanceof Float32Array)||f.viewProjection.length!==16||!f.viewProjection.every(Number.isFinite)||!finiteVec(f.eye,1e7,-1e7)||!finiteVec(f.lightDirection,1,-1)||Math.abs(Math.hypot(...f.lightDirection)-1)>.001||!finiteVec(f.lightRadiance,64)||!finiteVec(f.ambient,1)||!finiteVec(f.clearColor,1))throw new RangeError("Invalid 3D frame");
}
function compile(gl:WebGL2RenderingContext,type:number,code:string):WebGLShader {
 const shader=gl.createShader(type);if(!shader)throw new Error("Shader allocation failed");
 gl.shaderSource(shader,code);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw new Error("3D shader compilation: "+log);}
 return shader;
}
function link(gl:WebGL2RenderingContext):WebGLProgram {
 const v=compile(gl,gl.VERTEX_SHADER,VS);let f:WebGLShader|null=null,p:WebGLProgram|null=null;
 try{f=compile(gl,gl.FRAGMENT_SHADER,FS);p=gl.createProgram();if(!p)throw new Error("Program allocation failed");gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error("3D shader link: "+gl.getProgramInfoLog(p));return p;}
 catch(e){if(p)gl.deleteProgram(p);throw e;}
 finally{gl.deleteShader(v);if(f)gl.deleteShader(f);}
}
/** Owns an exclusive WebGL2 context. Opaque geometry, depth buffer, backface culling,
 * direct metal/roughness BRDF. No GPU readback or per-frame mesh uploads.
 * Context restoration requires a new instance and explicit reupload by caller. */
export class WebGL2MeshRenderer {
 private readonly program:WebGLProgram;
 private readonly meshes=new Map<number,GpuMesh>();
 private readonly locations=new Map<string,WebGLUniformLocation>();
 private next=1;private disposed=false;
 constructor(private readonly gl:WebGL2RenderingContext){
  if(gl.isContextLost())throw new Error("WebGL2 context lost");
  this.program=link(gl);
  try{for(const name of ["uViewProjection","uEye","uLightDir","uLight","uAmbient","uBase","uEmissive","uMetallic","uRoughness"]){const loc=gl.getUniformLocation(this.program,name);if(loc===null)throw new Error("Missing uniform "+name);this.locations.set(name,loc);}}
  catch(e){gl.deleteProgram(this.program);throw e;}
 }
 private ready(){if(this.disposed)throw new Error("Renderer disposed");if(this.gl.isContextLost())throw new Error("WebGL2 context lost; recreate renderer");}
 upload(mesh:Mesh3D):number {
  this.ready();validateMesh3D(mesh);if(this.meshes.size>=4096)throw new RangeError("Mesh count limit exceeded");
  const gl=this.gl,vao=gl.createVertexArray();if(!vao)throw new Error("VAO allocation failed");
  const buffers:WebGLBuffer[]=[];
  const bind=(target:number,data:Float32Array<ArrayBufferLike>|Uint32Array<ArrayBufferLike>)=>{const b=gl.createBuffer();if(!b)throw new Error("Buffer allocation failed");buffers.push(b);gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);};
  try{gl.bindVertexArray(vao);for(const [i,data] of [mesh.positions,mesh.normals].entries()){bind(gl.ARRAY_BUFFER,data);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);}bind(gl.ELEMENT_ARRAY_BUFFER,mesh.indices);
   const error=gl.getError();if(error!==gl.NO_ERROR)throw new Error("WebGL2 upload error "+error);
   const id=this.next++;this.meshes.set(id,{vao,buffers,count:mesh.indices.length});return id;
  }catch(e){for(const b of buffers)gl.deleteBuffer(b);gl.deleteVertexArray(vao);throw e;}
  finally{gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);}
 }
 remove(id:number):boolean {
  const mesh=this.meshes.get(id);if(!mesh)return false;for(const b of mesh.buffers)this.gl.deleteBuffer(b);this.gl.deleteVertexArray(mesh.vao);this.meshes.delete(id);return true;
 }
 render(frame:Frame3D,items:readonly Draw3D[]):void {
  this.ready();validateFrame3D(frame);if(items.length>10000)throw new RangeError("Draw count limit exceeded");
  for(const item of items){if(!this.meshes.has(item.mesh))throw new RangeError("Unknown GPU mesh");validatePbrFactors(item.material);}
  const gl=this.gl,loc=(s:string)=>this.locations.get(s)!,vec=(s:string,v:Vec3)=>gl.uniform3f(loc(s),...v);
  gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(gl.CCW);gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true);gl.clearDepth(1);gl.clearColor(...frame.clearColor,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(this.program);gl.uniformMatrix4fv(loc("uViewProjection"),false,frame.viewProjection);
  vec("uEye",frame.eye);vec("uLightDir",frame.lightDirection);vec("uLight",frame.lightRadiance);vec("uAmbient",frame.ambient);
  for(const item of items){const gpu=this.meshes.get(item.mesh)!,m=item.material;
   vec("uBase",m.baseColor);vec("uEmissive",m.emissive);gl.uniform1f(loc("uMetallic"),m.metallic);gl.uniform1f(loc("uRoughness"),m.roughness);gl.bindVertexArray(gpu.vao);gl.drawElements(gl.TRIANGLES,gpu.count,gl.UNSIGNED_INT,0);}
  gl.bindVertexArray(null);
 }
 dispose():void {if(this.disposed)return;for(const id of this.meshes.keys())this.remove(id);this.gl.deleteProgram(this.program);this.disposed=true;}
}
