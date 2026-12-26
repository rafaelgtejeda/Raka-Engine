export class Inventory {
 private items=new Map<string,number>();
 constructor(readonly capacity:number){if(!Number.isSafeInteger(capacity)||capacity<0)throw new RangeError("Invalid capacity");}
 get size(){return [...this.items.values()].reduce((a,b)=>a+b,0);}
 count(id:string){return this.items.get(id)??0;}
 add(id:string,n=1){this.validate(id,n);if(n>this.capacity-this.size)return false;this.items.set(id,this.count(id)+n);return true;}
 remove(id:string,n=1){this.validate(id,n);const remaining=this.count(id)-n;if(remaining<0)return false;if(remaining===0)this.items.delete(id);else this.items.set(id,remaining);return true;}
 private validate(id:string,n:number){if(!id||!Number.isSafeInteger(n)||n<=0)throw new RangeError("Invalid item");}
}