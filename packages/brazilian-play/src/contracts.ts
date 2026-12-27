import type { BrazilianPlayId } from "./catalog";
export interface PlaySettings {
  readonly goal: number;
  readonly maxTurns: number;
  readonly difficulty: 1|2|3;
}
export interface PlayAction { readonly id:string; readonly label:string }
export type CellTone = "neutral"|"player"|"target"|"opponent"|"success"|"danger"|"muted";
export interface PlayCell { readonly label:string; readonly tone:CellTone }
export interface PlayBoard { readonly columns:number; readonly cells:readonly PlayCell[]; readonly label:string }
export interface PlayMeter { readonly label:string; readonly value:number; readonly min:number; readonly max:number; readonly note?:string }
export interface PlayVisual {
  readonly prompt:string;
  readonly board?:PlayBoard;
  readonly meters?:readonly PlayMeter[];
}
export interface PlayFrame extends PlayVisual {
  readonly id:BrazilianPlayId;
  readonly title:string;
  readonly score:number;
  readonly goal:number;
  readonly turns:number;
  readonly maxTurns:number;
  readonly status:"playing"|"won"|"lost";
  readonly message:string;
  readonly actions:readonly PlayAction[];
}
export interface PlaySave {
  readonly version:1;
  readonly id:BrazilianPlayId;
  readonly seed:number;
  readonly settings:PlaySettings;
  readonly actions:readonly string[];
}
export interface RuleContext {
  readonly settings:PlaySettings;
  int(maxExclusive:number):number;
}
export interface TurnResult { readonly message:string; readonly delta?:number; readonly score?:number; readonly lost?:boolean }
export interface PlayRule {
  visual():PlayVisual;
  actions():readonly PlayAction[];
  act(action:string):TurnResult;
}
export const action=(id:string,label:string):PlayAction=>({id,label});
export const cell=(label:string,tone:CellTone="neutral"):PlayCell=>({label,tone});
export const board=(label:string,columns:number,cells:readonly PlayCell[]):PlayBoard=>({label,columns,cells});
export const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
