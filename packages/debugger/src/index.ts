const MAX_SAMPLE_MS=600_000;
export interface DurationSummary {
  readonly count:number;readonly meanMs:number;readonly minMs:number;
  readonly p50Ms:number;readonly p95Ms:number;readonly p99Ms:number;readonly maxMs:number;
}
/** Bounded rolling duration statistics; milliseconds, nearest-rank percentiles.
 * Recording is O(1), sorting happens only when requesting a summary. */
export class FrameStats {
  private readonly samples:Float64Array;
  private cursor=0;private length=0;private sum=0;
  constructor(readonly capacity=120,private readonly allowZero=false){
    if(!Number.isSafeInteger(capacity)||capacity<1||capacity>65536)throw new RangeError("Invalid capacity");
    this.samples=new Float64Array(capacity);
  }
  record(ms:number):void{
    if(!Number.isFinite(ms)||ms<0||ms>MAX_SAMPLE_MS||(!this.allowZero&&ms===0))throw new RangeError("Invalid duration");
    if(this.length===this.capacity)this.sum-=this.samples[this.cursor]!;
    else this.length++;
    this.samples[this.cursor]=ms;this.sum+=ms;
    this.cursor=(this.cursor+1)%this.capacity;
  }
  get count():number{return this.length;}
  get averageMs():number{return this.length?Math.max(0,this.sum/this.length):0;}
  get fps():number{return this.averageMs?1000/this.averageMs:0;}
  reset():void{this.cursor=0;this.length=0;this.sum=0;}
  summary():DurationSummary {
    if(!this.length)return {count:0,meanMs:0,minMs:0,p50Ms:0,p95Ms:0,p99Ms:0,maxMs:0};
    const values=this.samples.slice(0,this.length).sort();
    const percentile=(p:number)=>values[Math.ceil(p*this.length)-1]!;
    return {count:this.length,meanMs:this.averageMs,minMs:values[0]!,p50Ms:percentile(.50),p95Ms:percentile(.95),p99Ms:percentile(.99),maxMs:values[this.length-1]!};
  }
}

export interface FrameTiming {readonly intervalMs:number;readonly tickMs:number;readonly renderCallbackMs:number}
export interface FrameProbeResult {
  readonly state:"idle"|"warming"|"recording"|"complete"|"cancelled";
  readonly elapsedMs:number;readonly measuredMs:number;readonly warmupMs:number;readonly requestedMs:number;
  readonly intervals:DurationSummary;readonly tick:DurationSummary;readonly renderCallback:DurationSummary;
  readonly estimatedFps:number;readonly totalFrames:number;readonly truncated:boolean;
}
/** Opt-in, finite measurement: discard warmup frames, keep a bounded window of
 * actual callback timings. CPU callback time is not GPU execution time. */
export class FrameProbe {
  private readonly interval:FrameStats;
  private readonly tick:FrameStats;
  private readonly render:FrameStats;
  private state:FrameProbeResult["state"]="idle";
  private elapsed=0;private measured=0;private frames=0;
  constructor(readonly warmupMs=1000,readonly requestedMs=5000,readonly capacity=4096) {
    if(!Number.isFinite(warmupMs)||warmupMs<0||warmupMs>60000||
      !Number.isFinite(requestedMs)||requestedMs<=0||requestedMs>60000)throw new RangeError("Invalid probe window");
    this.interval=new FrameStats(capacity);this.tick=new FrameStats(capacity,true);this.render=new FrameStats(capacity,true);
  }
  get active():boolean{return this.state==="warming"||this.state==="recording";}
  get elapsedMs():number{return this.elapsed;}
  start():void{this.interval.reset();this.tick.reset();this.render.reset();this.elapsed=0;this.measured=0;this.frames=0;this.state=this.warmupMs?"warming":"recording";}
  cancel():void{if(this.active)this.state="cancelled";}
  record(timing:FrameTiming):void{
    if(!this.active)return;
    const {intervalMs,tickMs,renderCallbackMs}=timing;
    if(![intervalMs,tickMs,renderCallbackMs].every(v=>Number.isFinite(v)&&v>=0&&v<=MAX_SAMPLE_MS))throw new RangeError("Invalid frame timing");
    if(intervalMs===0)return;
    const previous=this.elapsed;this.elapsed+=intervalMs;
    // Exclude the entire frame which crosses the warmup boundary.
    if(previous<this.warmupMs){
      if(this.elapsed>=this.warmupMs)this.state="recording";
      return;
    }
    this.interval.record(intervalMs);this.tick.record(tickMs);this.render.record(renderCallbackMs);
    this.frames++;this.measured+=intervalMs;
    if(this.measured>=this.requestedMs)this.state="complete";
  }
  result():FrameProbeResult{
    return {state:this.state,elapsedMs:this.elapsed,measuredMs:this.measured,warmupMs:this.warmupMs,requestedMs:this.requestedMs,
      intervals:this.interval.summary(),tick:this.tick.summary(),renderCallback:this.render.summary(),
      estimatedFps:this.measured?1000*this.frames/this.measured:0,totalFrames:this.frames,truncated:this.frames>this.capacity};
  }
}
