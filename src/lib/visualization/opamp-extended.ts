import {rcSineSample,rcIntervalSample,schmittLevels,type PreviousOutput} from '../physics/opamp-extended.ts';
import type {Values} from '../physics/resources/solver.ts';
export function schmittPlot(id:string,v:Values,previous:PreviousOutput=null){
 const thresholds=v.Tu!==undefined&&v.Tl!==undefined&&v.Tu>v.Tl;
 const levels=v.Uh!==undefined&&v.Ul!==undefined&&v.Uh>v.Ul;
 let low=thresholds?v.Tl:0,high=thresholds?v.Tu:1;
 if(thresholds&&v.Ui!==undefined){low=Math.min(low,v.Ui);high=Math.max(high,v.Ui);}
 const span=high-low;
 if(!Number.isFinite(span)||span<=0)return null;
 const x=(u:number)=>110+360*(u-low)/span;
 const xl=thresholds?x(v.Tl):170,xu=thresholds?x(v.Tu):410;
 const yh=65,yl=225,left=70,right=510;
 const inv=id==='opamp-schmitt-inverting',risingBefore=inv?yh:yl,risingAfter=inv?yl:yh;
 const rising=`M${left} ${risingBefore}H${xu}V${risingAfter}H${right}`;
 const falling=`M${right} ${risingAfter}H${xl}V${risingBefore}H${left}`;
 const candidates=schmittLevels(id,v,previous);
 const selected=v.Uo!==undefined&&levels?candidates.filter(l=>Math.abs(v[l==='high'?'Uh':'Ul']-v.Uo)<=1e-9*Math.max(Math.abs(v.Uo),Math.abs(v[l==='high'?'Uh':'Ul']),Number.MIN_VALUE)):candidates;
 return {rising,falling,xl,xu,yh,yl,risingBefore,risingAfter,thresholds,levels,points:thresholds&&v.Ui!==undefined?selected.map(l=>({x:x(v.Ui),y:l==='high'?yh:yl})):[]};
}
const curve=(points:readonly {x:number;y:number}[])=>points.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(3)},${p.y.toFixed(3)}`).join('');
export function rcOpampPlot(integrator:boolean,v:Values){
 const sineScale=Math.max(v.Ai??0,v.Ao??0)||1;
 const sine=(output:boolean)=>{
  if(v[output?'Ao':'Ai']===undefined)return null;
  return curve(Array.from({length:513},(_,i)=>{
   const u=i/512,amplitude=v[output?'Ao':'Ai'];
   // Shared pure waveform function also supplies the ±90° phase convention.
   const sample=rcSineSample(integrator,amplitude,1,4*Math.PI*u);
   return {x:60+460*u,y:100-65*(output?sample.output:sample.input)/sineScale};
  }));
 };
 const duration=v.dt??v.tau;
 const actualTime=duration!==undefined&&Number.isFinite(duration)&&duration>=0;
 const maxTime=actualTime?duration:1;
 const end=actualTime&&v.slope!==undefined?v.slope*maxTime:undefined;
 const voltageScale=Math.max(Math.abs(v.u??0),Math.abs(end!==undefined&&Number.isFinite(end)?end:0))||1;
 const interval=(output:boolean)=>{
  const constant=integrator?!output:output;
  if(constant?v.u===undefined:!actualTime||v.slope===undefined||!Number.isFinite(end))return null;
  const n=maxTime===0?1:129;
  return curve(Array.from({length:n},(_,i)=>{
   const u=n===1?0:i/(n-1),sample=rcIntervalSample(integrator,v,u*maxTime);
   return {x:60+460*u,y:100-65*(output?sample.output:sample.input)/voltageScale};
  }));
 };
 return {sineInput:sine(false),sineOutput:sine(true),sineScale,sineDuration:v.f!==undefined?2/v.f:undefined,
 intervalInput:interval(false),intervalOutput:interval(true),duration:actualTime?duration:undefined,voltageScale};
}
