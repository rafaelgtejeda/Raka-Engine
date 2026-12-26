export interface Objective {id:string;target:number}
export class Quest {
 private progress=new Map<string,number>();
 private objectives:readonly Objective[];
 constructor(objectives:readonly Objective[]){if(!objectives.length||new Set(objectives.map(o=>o.id)).size!==objectives.length||objectives.some(o=>!o.id||!Number.isSafeInteger(o.target)||o.target<=0))throw new Error("Invalid objectives");this.objectives=objectives.map(o=>({...o}));}
 advance(id:string,count=1){const objective=this.objectives.find(o=>o.id===id);if(!objective||!Number.isSafeInteger(count)||count<=0)throw new Error("Invalid progress");this.progress.set(id,Math.min(objective.target,(this.progress.get(id)??0)+count));}
 get completed(){return this.objectives.every(o=>(this.progress.get(o.id)??0)>=o.target);}
}