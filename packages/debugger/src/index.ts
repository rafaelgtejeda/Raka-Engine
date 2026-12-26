/** Bounded rolling frame-duration statistics; times in milliseconds. */
export class FrameStats {
 private samples:number[]=[];
 constructor(readonly capacity=120){if(!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError("Invalid capacity");}
 record(ms:number):void{if(!Number.isFinite(ms)||ms<=0)throw new RangeError("Invalid duration");this.samples.push(ms);if(this.samples.length>this.capacity)this.samples.shift();}
 get averageMs():number{return this.samples.length?this.samples.reduce((a,b)=>a+b,0)/this.samples.length:0;}
 get fps():number{return this.averageMs?1000/this.averageMs:0;}
}