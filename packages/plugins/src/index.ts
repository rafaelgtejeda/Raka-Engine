export interface Plugin<C>{id:string;activate(context:C):void;deactivate():void}
export class PluginRegistry<C>{
 private active=new Map<string,Plugin<C>>();
 constructor(private context:C){}
 install(plugin:Plugin<C>):void{if(this.active.has(plugin.id))throw new Error("Duplicate plugin");plugin.activate(this.context);this.active.set(plugin.id,plugin);}
 uninstall(id:string):void{const plugin=this.active.get(id);if(!plugin)return;plugin.deactivate();this.active.delete(id);}
}