import {clamp,inRange,MAX_DEPTH,validateWaterConfig,type WaterClimate,type WaterConfig} from "./config";
export interface WaterCellState {elevation:number;depth:number;wetness:number;flowX:number;flowY:number;shore:boolean}
export interface WaterLedger {initial:number;rain:number;inflow:number;outflow:number;infiltrated:number;evaporated:number;drained:number;overflow:number;stored:number;error:number}
interface Edge {from:number;to:number;rate:number;dx:number;dy:number}
const WET=.001;
export class WaterSimulation {
  private readonly settings:WaterConfig;
  private readonly depth:Float64Array;
  private readonly wet:Float64Array;
  private readonly vx:Float64Array;
  private readonly vy:Float64Array;
  private readonly area:number;
  private time=0;
  private totals={initial:0,rain:0,inflow:0,outflow:0,infiltrated:0,evaporated:0,drained:0,overflow:0};
  constructor(config:unknown){
    this.settings=validateWaterConfig(config);const n=this.settings.cells.length;
    this.depth=Float64Array.from(this.settings.cells,c=>c.depth);
    this.wet=Float64Array.from(this.depth,d=>d>WET?1:0);this.vx=new Float64Array(n);this.vy=new Float64Array(n);
    this.area=this.settings.cellMeters**2;this.totals.initial=this.volume();
  }
  get elapsedSeconds(){return this.time;}
  get width(){return this.settings.width;}
  get height(){return this.settings.height;}
  get tideMeters(){return this.settings.tideAmplitude*Math.sin(2*Math.PI*this.time/this.settings.tidePeriod);}
  config(){return validateWaterConfig(this.settings);}
  private volume(){let sum=0;for(const d of this.depth)sum+=d;return sum*this.area;}
  ledger():WaterLedger{
    const stored=this.volume(), t=this.totals;
    return {...t,stored,error:stored-(t.initial+t.rain+t.inflow-t.outflow-t.infiltrated-t.evaporated-t.drained-t.overflow)};
  }
  cell(x:number,y:number):WaterCellState|undefined{
    if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||x<0||y<0||x>=this.width||y>=this.height)return;
    const i=y*this.width+x,d=this.depth[i]!;
    const shore=d>WET&&[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].some(([nx,ny])=>nx!>=0&&ny!>=0&&nx!<this.width&&ny!<this.height&&this.depth[ny!*this.width+nx!]!<=WET);
    return {elevation:this.settings.cells[i]!.elevation,depth:d,wetness:this.wet[i]!,flowX:this.vx[i]!,flowY:this.vy[i]!,shore};
  }
  /** Elapsed simulated seconds, metres, cubic metres. Work bounded by 4096 cells and 40 substeps. */
  advance(seconds:number,climate:WaterClimate):void{
    if(!inRange(seconds,0,10)||!climate||!inRange(climate.rainMmHour,0,500)||!inRange(climate.evaporationMmHour,0,100))throw new RangeError("Invalid water step");
    if(seconds===0)return;
    const n=Math.ceil(seconds/.25),dt=seconds/n;for(let i=0;i<n;i++)this.step(dt,climate);
  }
  private step(dt:number,climate:WaterClimate){
    const c=this.settings,n=this.depth.length,area=this.area;
    this.time+=dt;
    const rain=climate.rainMmHour/3_600_000*dt,evap=climate.evaporationMmHour/3_600_000*dt;
    for(let i=0;i<n;i++){
      const cell=c.cells[i]!;
      let depth=this.depth[i]!+rain;this.totals.rain+=rain*area;
      const takeIn=Math.min(depth,cell.infiltration/3_600_000*dt);depth-=takeIn;this.totals.infiltrated+=takeIn*area;
      const takeEv=Math.min(depth,evap);depth-=takeEv;this.totals.evaporated+=takeEv*area;
      const takeDrain=Math.min(depth,cell.drain/1000/area*dt);depth-=takeDrain;this.totals.drained+=takeDrain*area;
      this.depth[i]=depth;
    }
    // Symmetric flux between adjacent cells based on hydraulic head.
    // All requests reference the same pre-flow state; donor scaling prevents negative depth.
    const outgoing=new Float64Array(n), delta=new Float64Array(n),edges:Edge[]=[];
    const request=(a:number,b:number,dx:number,dy:number)=>{
      const diff=c.cells[a]!.elevation+this.depth[a]!-c.cells[b]!.elevation-this.depth[b]!;
      if(Math.abs(diff)<1e-10)return;
      const from=diff>0?a:b,to=diff>0?b:a,sign=diff>0?1:-1;
      const available=this.depth[from]!;
      if(available<=0)return;
      // Depth-dependent conductance: shallow puddles move more slowly.
      const rate=Math.abs(diff)*c.flowRate*dt*Math.min(1,Math.sqrt(available/.05))/Math.sqrt(c.cellMeters);
      if(rate>0){edges.push({from,to,rate,dx:dx*sign,dy:dy*sign});outgoing[from]=outgoing[from]!+rate;}
    };
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=y*c.width+x;if(x+1<c.width)request(i,i+1,1,0);if(y+1<c.height)request(i,i+c.width,0,1);}
    this.vx.fill(0);this.vy.fill(0);
    for(const e of edges){
      const moved=e.rate*Math.min(1,this.depth[e.from]!/outgoing[e.from]!);
      delta[e.from]=delta[e.from]!-moved;delta[e.to]=delta[e.to]!+moved;
      const speed=moved/dt*c.cellMeters;
      for(const i of [e.from,e.to]){this.vx[i]=this.vx[i]!+speed*e.dx;this.vy[i]=this.vy[i]!+speed*e.dy;}
    }
    for(let i=0;i<n;i++){
      const cell=c.cells[i]!;let depth=Math.max(0,this.depth[i]!+delta[i]!);
      if(cell.boundary!=="none"){
        const target=clamp(cell.level+(cell.boundary==="sea"?this.tideMeters:0)-cell.elevation,0,MAX_DEPTH);
        const exchange=target-depth;
        if(exchange>0)this.totals.inflow+=exchange*area;else this.totals.outflow-=exchange*area;
        depth=target;
      }
      if(depth>MAX_DEPTH){this.totals.overflow+=(depth-MAX_DEPTH)*area;depth=MAX_DEPTH;}
      this.depth[i]=depth;
      this.vx[i]=clamp(this.vx[i]!/Math.max(.05,depth),-12,12);this.vy[i]=clamp(this.vy[i]!/Math.max(.05,depth),-12,12);
      this.wet[i]=depth>WET?1:Math.max(clamp(depth/WET),this.wet[i]!*(Math.exp(-dt*(.014+climate.evaporationMmHour*.003))));
    }
  }
  /** RGBA float field: depth, elevation, wetness and flow magnitude. For renderers only. */
  renderField(target?:Float32Array):Float32Array{
    const output=target??new Float32Array(this.depth.length*4);
    if(output.length!==this.depth.length*4)throw new RangeError("Invalid water render buffer");
    for(let i=0;i<this.depth.length;i++){output[i*4]=this.depth[i]!;output[i*4+1]=this.settings.cells[i]!.elevation;output[i*4+2]=this.wet[i]!;output[i*4+3]=Math.hypot(this.vx[i]!,this.vy[i]!);}
    return output;
  }
}
/** Gameplay adapter, not a hydrodynamic character force model. */
export function waterMovementFactor(depth:number):number{
  if(!inRange(depth,0,MAX_DEPTH))throw new RangeError("Invalid water depth");
  return clamp(1-depth*.95,.15,1);
}
