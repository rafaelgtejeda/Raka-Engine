/** Platform adapters feed logical actions into this state. */
export class InputState {
 private actions=new Set<string>();
 set(action:string,active:boolean):void{if(active)this.actions.add(action);else this.actions.delete(action);}
 isActive(action:string):boolean{return this.actions.has(action);}
 reset():void{this.actions.clear();}
}