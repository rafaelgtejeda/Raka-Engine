export interface Transition<C>{from:string;to:string;when:(context:Readonly<C>,elapsed:number)=>boolean;priority?:number;minTime?:number}
export class AnimationStateMachine<C>{
 private elapsed=0;private current:string;private transitions:Transition<C>[];
 constructor(initial:string,states:readonly string[],transitions:readonly Transition<C>[],private readonly enter:(state:string)=>void){const names=new Set(states);if(!names.has(initial)||names.size!==states.length||states.some(s=>!s))throw new Error("Invalid states");for(const t of transitions){if(!names.has(t.from)||!names.has(t.to)||t.from===t.to||!Number.isFinite(t.priority??0)||!Number.isFinite(t.minTime??0)||(t.minTime??0)<0)throw new Error("Invalid transition");}this.transitions=transitions.map(t=>({...t})).sort((a,b)=>(b.priority??0)-(a.priority??0));this.current=initial;enter(initial);}
 get state():string{return this.current;}
 get time():number{return this.elapsed;}
 step(dt:number,context:Readonly<C>):string{if(!Number.isFinite(dt)||dt<0||!Number.isFinite(this.elapsed+dt))throw new RangeError("Invalid delta");this.elapsed+=dt;const next=this.transitions.find(t=>t.from===this.current&&this.elapsed>=(t.minTime??0)&&t.when(context,this.elapsed));if(next){this.enter(next.to);this.current=next.to;this.elapsed=0;}return this.current;}
}
