import {clamp,inRange,MAX_DEPTH,validateWaterConfig,type WaterClimate,type WaterConfig} from "./config";
export interface WaterCellState {elevation:number;depth:number;wetness:number;flowX:number;flowY:number;shore:boolean}
export interface WaterLedger {initial:number;rain:number;inflow:number;outflow:number;infiltrated:number;evaporated:number;drained:number;roadDrained:number;overflow:number;surfaceInflow:number;surfaceOutflow:number;stored:number;error:number}
const WET=.001, GRAVITY=9.81;
export class WaterSimulation {
  private readonly settings:WaterConfig;
  private readonly depth:Float64Array;
  private readonly wet:Float64Array;
  private readonly vx:Float64Array;
  private readonly vy:Float64Array;
  private readonly area:number;
  // Reused buffers: one signed flux for each east/south face (metres of water).
  private readonly fluxX:Float64Array;
  private readonly fluxY:Float64Array;
  private readonly outgoing:Float64Array;
  private readonly delta:Float64Array;
  private readonly bed:Float64Array;
  private readonly friction:Float64Array;
  private readonly infiltration:Float64Array;
  private readonly roadDrainCapacity:Float64Array;
  private time=0;
  private totals={initial:0,rain:0,inflow:0,outflow:0,infiltrated:0,evaporated:0,drained:0,roadDrained:0,overflow:0,surfaceInflow:0,surfaceOutflow:0};
  constructor(config:unknown){
    this.settings=validateWaterConfig(config);const n=this.settings.cells.length;
    this.depth=Float64Array.from(this.settings.cells,c=>c.depth);
    this.wet=Float64Array.from(this.depth,d=>d>WET?1:0);this.vx=new Float64Array(n);this.vy=new Float64Array(n);
    this.fluxX=new Float64Array(n);this.fluxY=new Float64Array(n);
    this.outgoing=new Float64Array(n);this.delta=new Float64Array(n);
    this.bed=Float64Array.from(this.settings.cells,c=>c.elevation);
    this.friction=Float64Array.from(this.settings.cells,c=>c.roughness??.035);
    this.infiltration=Float64Array.from(this.settings.cells,c=>c.infiltration);
    this.roadDrainCapacity=new Float64Array(n);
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
    return {...t,stored,error:stored-(t.initial+t.rain+t.inflow+t.surfaceInflow-t.outflow-t.surfaceOutflow-t.infiltrated-t.evaporated-t.drained-t.overflow)};
  }
  cell(x:number,y:number):WaterCellState|undefined{
    if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||x<0||y<0||x>=this.width||y>=this.height)return;
    const i=y*this.width+x,d=this.depth[i]!;
    const shore=d>WET&&((x>0&&this.depth[i-1]!<=WET)||(x+1<this.width&&this.depth[i+1]!<=WET)||(y>0&&this.depth[i-this.width]!<=WET)||(y+1<this.height&&this.depth[i+this.width]!<=WET));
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
    this.totals.rain+=rain*area*n;
    for(let i=0;i<n;i++){
      const cell=c.cells[i]!;
      let depth=this.depth[i]!+rain;
      const takeIn=Math.min(depth,this.infiltration[i]!/3_600_000*dt);depth-=takeIn;this.totals.infiltrated+=takeIn*area;
      const takeEv=Math.min(depth,evap);depth-=takeEv;this.totals.evaporated+=takeEv*area;
      const takeDrain=Math.min(depth,cell.drain/1000/area*dt);depth-=takeDrain;this.totals.drained+=takeDrain*area;
      // External authored road capacity is a separate, bounded sink. The
      // ledger includes it in total drainage once, with a diagnostic subtotal.
      const roadDrain=Math.min(depth,this.roadDrainCapacity[i]!/1000/area*dt);
      depth-=roadDrain;this.totals.drained+=roadDrain*area;this.totals.roadDrained+=roadDrain*area;
      this.depth[i]=depth;
    }
    // Conservative shallow-water approximation: hydraulic head, wet face
    // depth, Manning resistance, gravity-based velocity bound and a head
    // equilibration limiter. No pressure solve or per-face object allocation.
    this.outgoing.fill(0);this.delta.fill(0);this.fluxX.fill(0);this.fluxY.fill(0);
    const w=c.width;
    for(let i=0;i<n;i++){
      if(i%w+1<w)this.fluxX[i]=this.request(i,i+1,dt);
      if(i+w<n)this.fluxY[i]=this.request(i,i+w,dt);
    }
    // Donor scaling is based on the same pre-flow state for all faces.
    this.vx.fill(0);this.vy.fill(0);
    for(let i=0;i<n;i++){
      if(this.fluxX[i]!==0)this.transfer(i,i+1,this.fluxX[i]!,dt,this.vx);
      if(this.fluxY[i]!==0)this.transfer(i,i+w,this.fluxY[i]!,dt,this.vy);
    }
    const tide=this.tideMeters,decay=Math.exp(-dt*(.014+climate.evaporationMmHour*.003));
    for(let i=0;i<n;i++){
      const cell=c.cells[i]!;let depth=Math.max(0,this.depth[i]!+this.delta[i]!);
      if(cell.boundary!=="none"){
        const target=clamp(cell.level+(cell.boundary==="sea"?tide:0)-cell.elevation,0,MAX_DEPTH);
        const exchange=target-depth;
        if(exchange>0)this.totals.inflow+=exchange*area;else this.totals.outflow-=exchange*area;
        depth=target;
      }
      if(depth>MAX_DEPTH){this.totals.overflow+=(depth-MAX_DEPTH)*area;depth=MAX_DEPTH;}
      this.depth[i]=depth;
      this.vx[i]=clamp(this.vx[i]!/Math.max(.05,depth),-12,12);this.vy[i]=clamp(this.vy[i]!/Math.max(.05,depth),-12,12);
      this.wet[i]=depth>WET?1:Math.max(clamp(depth/WET),this.wet[i]!*decay);
    }
  }
  /** Positive flux goes from a to b. Face depth excludes blocked high ground. */
  private request(a:number,b:number,dt:number):number{
    const za=this.bed[a]!,zb=this.bed[b]!,ha=za+this.depth[a]!,hb=zb+this.depth[b]!;
    const diff=ha-hb,head=Math.abs(diff);
    if(head<1e-10||this.settings.flowRate===0)return 0;
    const donor=diff>0?a:b,face=Math.max(0,Math.max(ha,hb)-Math.max(za,zb));
    if(face<=0||this.depth[donor]!<=0)return 0;
    const length=this.settings.cellMeters,slope=head/length;
    const manning=face**(2/3)*Math.sqrt(slope)/((this.friction[a]!+this.friction[b]!)*.5);
    const velocity=Math.min(manning*this.settings.flowRate,1.5*Math.sqrt(GRAVITY*face),12);
    const moved=Math.min(face*velocity*dt/length,head*.20,this.depth[donor]!);
    this.outgoing[donor]=this.outgoing[donor]!+moved;
    return diff>0?moved:-moved;
  }
  private transfer(a:number,b:number,flux:number,dt:number,velocity:Float64Array){
    const donor=flux>0?a:b;
    const moved=flux*Math.min(1,this.depth[donor]!/this.outgoing[donor]!);
    this.delta[a]=this.delta[a]!-moved;this.delta[b]=this.delta[b]!+moved;
    const discharge=moved/dt*this.settings.cellMeters;
    velocity[a]=velocity[a]!+discharge;velocity[b]=velocity[b]!+discharge;
  }
  /** Effective external road drainage in L/s per cell, independent of base
   * authored drains. Fixed-head boundary cells cannot act as road sinks.
   * Validate atomically and copy; never modify the authored config or mass. */
  setRoadDrainCapacity(capacity:Float64Array):void {
    if(!(capacity instanceof Float64Array)||capacity.length!==this.depth.length||
      !capacity.every((rate,i)=>inRange(rate,0,1000)&&(rate===0||this.settings.cells[i]!.boundary==="none")))
      throw new RangeError("Invalid road drain capacity");
    this.roadDrainCapacity.set(capacity);
  }
  /** Current installed effective capacity in litres per second; not measured flow. */
  roadDrainCapacityLitersPerSecond():number{return this.roadDrainCapacity.reduce((sum,rate)=>sum+rate,0);}
  /** Vegetated soil modifies local resistance and infiltration without
   * altering the authored bed, water depth, clock or mass ledger. */
  setVegetationCover(cover:Float64Array):void {
    if(!(cover instanceof Float64Array)||cover.length!==this.depth.length||!cover.every(v=>inRange(v,0,1)))throw new RangeError("Invalid vegetation cover");
    for(let i=0;i<cover.length;i++){
      const cell=this.settings.cells[i]!,c=cover[i]!;
      this.friction[i]=Math.min(.2,(cell.roughness??.035)*(1+1.5*c));
      this.infiltration[i]=Math.min(1000,cell.infiltration*(1+.75*c));
    }
  }
  /** Reuse a caller buffer for physical integrations without per-cell objects. */
  copyDepth(target:Float64Array):void {
    if(!(target instanceof Float64Array)||target.length!==this.depth.length)throw new RangeError("Invalid depth buffer");
    target.set(this.depth);
  }
  /** Explicit external source/sink (metres per cell), e.g. flood overtopping.
   * Validate the entire field before mutation. Excess is recorded as overflow;
   * a sink cannot remove more than is present. Same authoritative water grid. */
  applySurfaceExchange(exchange:Float64Array):void {
    if(!(exchange instanceof Float64Array)||exchange.length!==this.depth.length)throw new RangeError("Invalid surface exchange field");
    for(const delta of exchange)if(!inRange(delta,-MAX_DEPTH,MAX_DEPTH))throw new RangeError("Invalid surface exchange depth");
    for(let i=0;i<exchange.length;i++){
      const change=exchange[i]!;
      if(change===0)continue;
      if(change>0){
        this.totals.surfaceInflow+=change*this.area;
        const depth=this.depth[i]!+change;
        if(depth>MAX_DEPTH)this.totals.overflow+=(depth-MAX_DEPTH)*this.area;
        this.depth[i]=Math.min(MAX_DEPTH,depth);
        if(this.depth[i]!>WET)this.wet[i]=1;
      }else{
        const removed=Math.min(this.depth[i]!,-change);
        this.totals.surfaceOutflow+=removed*this.area;this.depth[i]=this.depth[i]!-removed;
      }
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
