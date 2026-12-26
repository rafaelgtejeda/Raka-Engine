/** Audio backend contract; browser and native adapters are separate. */
export interface AudioVoice{stop():void;setVolume(volume:number):void}
export interface AudioBackend{play(asset:string,options:{volume:number;loop:boolean}):Promise<AudioVoice>}
export class AudioMixer{
 private volume=1;
 constructor(private backend:AudioBackend){}
 set masterVolume(value:number){if(!Number.isFinite(value)||value<0||value>1)throw new RangeError("Invalid volume");this.volume=value;}
 play(asset:string,loop=false):Promise<AudioVoice>{return this.backend.play(asset,{volume:this.volume,loop});}
}