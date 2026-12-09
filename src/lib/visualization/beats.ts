import {beatWaveSample,beatEnvelopeSample} from '../physics/waves/beats.ts';
/** Equal-amplitude, zero-phase tones; amplitude is normalized to one per tone.
 * Dimensionless sampling avoids overflow from extreme frequencies or time spans.
 */
export function beatsPlot(f1?:number,f2?:number){
 const valid=(f:number|undefined):f is number=>f!==undefined&&Number.isFinite(f)&&f>0;
 const first=valid(f1)?f1:undefined,second=valid(f2)?f2:undefined;
 const maximum=Math.max(first??0,second??0);
 if(!maximum)return null;
 const both=first!==undefined&&second!==undefined;
 const difference=both?Math.abs(first-second):undefined;
 const cycles=difference!==undefined&&difference>0?4*(maximum/difference):8;
 // Avoid undersampling very close tones; keep the envelope when carrier detail is unresolvable.
 const resolved=Number.isFinite(cycles)&&cycles<=4096;
 const samples=resolved?Math.max(1024,Math.ceil(cycles*32)):1024;
 const path=(fn:(fraction:number)=>number,count=samples)=>Array.from({length:count+1},(_,i)=>{const u=i/count;return `${i?'L':'M'}${(48+u*544).toFixed(2)},${fn(u).toFixed(3)}`;}).join('');
 const sample=(u:number)=>beatWaveSample(first,second,cycles*u);
 const duration=difference!==undefined&&difference>0?4/difference:8/maximum;
 return {
  duration,
  first:first===undefined||!resolved?null:path(u=>65-24*sample(u).first!),
  second:second===undefined||!resolved?null:path(u=>135-24*sample(u).second!),
  sum:!both||!resolved?null:path(u=>220-24*sample(u).sum!),
  envelope:!both?null:path(u=>350-22*(difference===0?2:beatEnvelopeSample(4*u)),1024) ,
  envelopeDuration:both?duration:undefined,
  resolved,
  difference
 };
}
