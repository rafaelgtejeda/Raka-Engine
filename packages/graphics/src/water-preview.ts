import {waterVertex,waterFragment} from "./water-shader";
export interface WaterPreviewFrame {
 width:number;height:number;field:Float32Array;preset:0|1|2|3;
 /** Optional version of the mutable field; omitted means upload every frame. */
 fieldRevision?:number;waveTime?:number;waveAmplitude?:number;
 time:number;wind:number;light:number;rain:number;tide:number;quality:"low"|"medium"|"high";
 ripples:readonly {x:number;y:number;at:number}[];
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
/** High-detail WebGL2 preview, separate from Pixi so unsupported GPUs can use Canvas2D. */
export class WaterPreviewRenderer {
 readonly canvas:HTMLCanvasElement;
 readonly backend:"WebGL2"|"Canvas2D";
 readonly diagnostic:string;
 private gl:WebGL2RenderingContext|null=null;
 private ctx:CanvasRenderingContext2D|null=null;
 private program:WebGLProgram|null=null;
 private texture:WebGLTexture|null=null;
 private vao:WebGLVertexArrayObject|null=null;
 private uniforms:Record<string,WebGLUniformLocation|null>={};
 private lost=false;private disposed=false;
 private uploads=0;
 get textureUploads(){return this.uploads;}
 private lastWidth=0;private lastHeight=0;
 private lastField:Float32Array|undefined;private lastRevision:number|undefined;
 private rippleBuffer=new Float32Array(24);
 constructor(host:HTMLElement,forceFallback=false){
   let canvas=document.createElement("canvas"),diagnostic="";
   const gl=forceFallback?null:canvas.getContext("webgl2",{alpha:false,antialias:false,preserveDrawingBuffer:true});
   if(gl){
    try{
     const shader=(type:number,src:string)=>{const s=gl.createShader(type);if(!s)throw new Error("Shader allocation failed");gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const log=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(log??"Shader compilation failed");}return s;};
     const vs=shader(gl.VERTEX_SHADER,waterVertex),fs=shader(gl.FRAGMENT_SHADER,waterFragment),p=gl.createProgram();
     if(!p)throw new Error("Program allocation failed");gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);gl.deleteShader(vs);gl.deleteShader(fs);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)??"Program linking failed");
     const texture=gl.createTexture(),vao=gl.createVertexArray();if(!texture||!vao)throw new Error("Water GPU allocation failed");
     this.gl=gl;this.program=p;this.texture=texture;this.vao=vao;gl.useProgram(p);gl.bindVertexArray(vao);
     gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
     for(const name of ["uField","uSize","uTime","uWind","uLight","uRain","uTide","uWaveTime","uWaveAmplitude","uQuality","uPreset","uRipples[0]"])this.uniforms[name]=gl.getUniformLocation(p,name);
     gl.uniform1i(this.uniforms.uField!,0);canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();this.lost=true;});
    }catch(e){diagnostic=String(e);gl.getExtension("WEBGL_lose_context")?.loseContext();this.gl=null;canvas=document.createElement("canvas");}
   }
   if(!this.gl){if(gl===null&&!forceFallback)diagnostic="WebGL2 indisponível";const ctx=canvas.getContext("2d",{alpha:false});if(!ctx)throw new Error("Renderização de água indisponível");this.ctx=ctx;}
   this.canvas=canvas;this.backend=this.gl?"WebGL2":"Canvas2D";this.diagnostic=diagnostic;canvas.style.cssText="display:block;width:100%;height:100%;touch-action:none";canvas.setAttribute("aria-label","Visualização interativa da superfície da água");host.append(canvas);
 }
 get contextLost(){return this.lost;}
 render(f:WaterPreviewFrame){
   if(this.disposed||this.lost)return;
   if(!Number.isSafeInteger(f.width)||!Number.isSafeInteger(f.height)||f.width<2||f.height<2||f.width>64||f.height>64||f.field.length!==f.width*f.height*4||![f.time,f.wind,f.light,f.rain,f.tide,f.waveTime??f.time,f.waveAmplitude??1,f.fieldRevision??0].every(Number.isFinite))throw new RangeError("Invalid water preview frame");
   const scale=f.quality==="low"?.55:f.quality==="medium"?.8:1;
   const width=Math.max(1,Math.min(1200,Math.round(this.canvas.clientWidth*scale))),height=Math.max(1,Math.min(800,Math.round(this.canvas.clientHeight*scale)));
   if(this.canvas.width!==width||this.canvas.height!==height){this.canvas.width=width;this.canvas.height=height;}
   if(this.gl&&this.program&&this.texture&&this.vao){
    const gl=this.gl,u=this.uniforms;
    gl.viewport(0,0,width,height);gl.useProgram(this.program);gl.bindVertexArray(this.vao);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.texture);
    if(this.lastWidth!==f.width||this.lastHeight!==f.height){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,f.width,f.height,0,gl.RGBA,gl.FLOAT,f.field);this.lastWidth=f.width;this.lastHeight=f.height;this.uploads++;}
    else if(f.fieldRevision===undefined||f.field!==this.lastField||f.fieldRevision!==this.lastRevision){gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,f.width,f.height,gl.RGBA,gl.FLOAT,f.field);this.uploads++;}
    this.lastField=f.field;this.lastRevision=f.fieldRevision;
    gl.uniform1f(u.uWaveTime!,f.waveTime??f.time);gl.uniform1f(u.uWaveAmplitude!,Math.max(0,Math.min(2,f.waveAmplitude??1)));
    gl.uniform2f(u.uSize!,f.width,f.height);gl.uniform1f(u.uTime!,f.time);gl.uniform1f(u.uWind!,clamp(f.wind));gl.uniform1f(u.uLight!,clamp(f.light));gl.uniform1f(u.uRain!,clamp(f.rain));gl.uniform1f(u.uTide!,f.tide);gl.uniform1f(u.uQuality!,f.quality==="low"?0:f.quality==="medium"?.5:1);gl.uniform1i(u.uPreset!,f.preset);
    for(let i=0;i<8;i++){const r=f.ripples[i];this.rippleBuffer[i*3]=r?.x??0;this.rippleBuffer[i*3+1]=r?.y??0;this.rippleBuffer[i*3+2]=r?f.time-r.at:-1;}gl.uniform3fv(u["uRipples[0]"]!,this.rippleBuffer);
    gl.drawArrays(gl.TRIANGLES,0,3);
   }else if(this.ctx){
    const ctx=this.ctx,w=width/f.width,h=height/f.height;
    for(let y=0;y<f.height;y++)for(let x=0;x<f.width;x++){
     const i=(y*f.width+x)*4,d=f.field[i]!,wet=f.field[i+2]!,deep=clamp(d/2),wave=Math.sin(x*1.5+y*.4-(f.waveTime??f.time)*2)*5*(f.preset===3?f.rain:Math.max(0,Math.min(2,f.waveAmplitude??1))),light=.45+f.light*.55;
     const land=f.preset===0?[224-80*wet,195-60*wet,142-30*wet]:f.preset===3?[64-20*wet,70-20*wet,73-20*wet]:[73-20*wet,115-20*wet,61-20*wet];
     const color=d>.002?[48-35*deep+wave,160-85*deep+wave,164-60*deep+wave]:land;
     ctx.fillStyle="rgb("+color.map(v=>Math.round(v*light)).join(",")+")";ctx.fillRect(Math.floor(x*w),Math.floor(y*h),Math.ceil(w)+1,Math.ceil(h)+1);
     if(d>.002&&d<.3&&(f.preset===3||f.waveAmplitude!==0)){ctx.strokeStyle="rgba(231,247,242,"+(.1+.22*(.5+.5*Math.sin((f.waveTime??f.time)*2+x*.9)))+")";ctx.beginPath();ctx.moveTo(x*w,(y+.3)*h);ctx.lineTo((x+1)*w,(y+.4)*h);ctx.stroke();}
    }
    for(const r of f.ripples){const age=f.time-r.at;if(age<0||age>3)continue;ctx.strokeStyle="rgba(220,245,255,"+(.7*(1-age/3))+")";ctx.beginPath();ctx.ellipse(r.x*w,r.y*h,Math.max(1,age*1.6*w),Math.max(1,age*1.6*h),0,0,Math.PI*2);ctx.stroke();}
   }
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.gl?.deleteTexture(this.texture);this.gl?.deleteVertexArray(this.vao);this.gl?.deleteProgram(this.program);this.canvas.remove();}
}
