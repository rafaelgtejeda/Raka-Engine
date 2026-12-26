export interface Behavior<C>{run(context:C):"success"|"failure"|"running"}
export class Selector<C> implements Behavior<C>{
 constructor(readonly children:readonly Behavior<C>[]){}
 run(context:C):"success"|"failure"|"running"{for(const child of this.children){const result=child.run(context);if(result!=="failure")return result;}return "failure";}
}