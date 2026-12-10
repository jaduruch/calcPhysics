import type {OpampId,OpampRule} from './opamp.ts';
import type {Domain,Values} from './resources/solver.ts';
export type PreviousOutput='low'|'high'|null;
const reciprocal=(a:number,b=1)=>1/(2*Math.PI)/Math.max(a,b)/Math.min(a,b);
const multiply=(a:number,b:number)=>{const value=a*b;return value===0&&a!==0&&b!==0?Infinity:value;};
const r=(target:string,inputs:string[],formula:string,calculate:OpampRule['calculate'],check=false):OpampRule=>({target,inputs,formula,calculate,check});
export const isSchmitt=(id:string)=>id==='opamp-schmitt-inverting'||id==='opamp-schmitt-noninverting';
export const isRcOpamp=(id:string)=>id==='opamp-integrator'||id==='opamp-differentiator';
/** A threshold equality is a switching boundary: retain a supplied prior state;
 * without history, neither branch is arbitrarily selected at the boundary or inside the band.
 */
export function schmittLevels(id:string,v:Values,previous:PreviousOutput=null):('low'|'high')[]{
 if(v.Ui===undefined||v.Tu===undefined||v.Tl===undefined||!(v.Tu>v.Tl))return [];
 const inverting=id==='opamp-schmitt-inverting';
 if(v.Ui>v.Tu)return [inverting?'low':'high'];
 if(v.Ui<v.Tl)return [inverting?'high':'low'];
 return previous?[previous]:['low','high'];
}
function schmittRules(id:OpampId,previous:PreviousOutput):OpampRule[]{
 const inv=id==='opamp-schmitt-inverting';
 const rules:OpampRule[]=[
 r('Uh',['Uo','Ul'],'[[Uo]]',v=>v.Uo>v.Ul?v.Uo:NaN),r('Ul',['Uo','Uh'],'[[Uo]]',v=>v.Uo<v.Uh?v.Uo:NaN),
 r('k',['R1','R2'],'\\frac{[[R1]]}{[[R2]]}',v=>v.R1/v.R2,true),
 r('R1',['k','R2'],'[[k]]\\cdot[[R2]]',v=>v.k*v.R2),
 r('R2',['k','R1'],'\\frac{[[R1]]}{[[k]]}',v=>v.R1/v.k),
 r('W',['Tu','Tl'],'[[Tu]]-[[Tl]]',v=>v.Tu-v.Tl,true),
 r('Tu',['W','Tl'],'[[Tl]]+[[W]]',v=>v.Tl+v.W),
 r('Tl',['W','Tu'],'[[Tu]]-[[W]]',v=>v.Tu-v.W)
 ];
 for(const [threshold,rail] of [['Tu',inv?'Uh':'Ul'],['Tl',inv?'Ul':'Uh']]){
  rules.push(...(inv?[
   r(threshold,['k','Ur',rail],`\\frac{[[k]]\\cdot[[${rail}]]+[[Ur]]}{1+[[k]]}`,v=>(v.k/(1+v.k))*v[rail]+v.Ur/(1+v.k),true),
   r('Ur',['k',threshold,rail],`(1+[[k]])\\cdot[[${threshold}]]-[[k]]\\cdot[[${rail}]]`,v=>v[threshold]+v.k*(v[threshold]-v[rail])),
   r(rail,['k',threshold,'Ur'],`\\frac{(1+[[k]])\\cdot[[${threshold}]]-[[Ur]]}{[[k]]}`,v=>v[threshold]+(v[threshold]-v.Ur)/v.k),
   r('k',[threshold,'Ur',rail],`\\frac{[[${threshold}]]-[[Ur]]}{[[${rail}]]-[[${threshold}]]}`,v=>(v[threshold]-v.Ur)/(v[rail]-v[threshold]))
  ]:[
   r(threshold,['k','Ur',rail],`(1+[[k]])\\cdot[[Ur]]-[[k]]\\cdot[[${rail}]]`,v=>v.Ur+v.k*(v.Ur-v[rail]),true),
   r('Ur',['k',threshold,rail],`\\frac{[[${threshold}]]+[[k]]\\cdot[[${rail}]]}{1+[[k]]}`,v=>v.k<=1?(v[threshold]+v.k*v[rail])/(1+v.k):(v[threshold]/v.k+v[rail])/(1/v.k+1)),
   r(rail,['k',threshold,'Ur'],`\\frac{(1+[[k]])\\cdot[[Ur]]-[[${threshold}]]}{[[k]]}`,v=>v.Ur+(v.Ur-v[threshold])/v.k),
   r('k',[threshold,'Ur',rail],`\\frac{[[${threshold}]]-[[Ur]]}{[[Ur]]-[[${rail}]]}`,v=>(v[threshold]-v.Ur)/(v.Ur-v[rail]))
  ]));
 }
 rules.push(
  r('W',['k','Uh','Ul'],inv?'\\frac{[[k]]}{1+[[k]]}\\cdot([[Uh]]-[[Ul]])':'[[k]]\\cdot([[Uh]]-[[Ul]])',v=>(inv?v.k/(1+v.k):v.k)*(v.Uh-v.Ul),true),
  r('k',['W','Uh','Ul'],inv?'\\frac{[[W]]}{[[Uh]]-[[Ul]]-[[W]]}':'\\frac{[[W]]}{[[Uh]]-[[Ul]]}',v=>v.W/(v.Uh-v.Ul-(inv?v.W:0))),
  r('Uh',['W','k','Ul'],inv?'[[Ul]]+[[W]]\\cdot\\frac{1+[[k]]}{[[k]]}':'[[Ul]]+\\frac{[[W]]}{[[k]]}',v=>v.Ul+(inv?v.W+v.W/v.k:v.W/v.k)),
  r('Ul',['W','k','Uh'],inv?'[[Uh]]-[[W]]\\cdot\\frac{1+[[k]]}{[[k]]}':'[[Uh]]-\\frac{[[W]]}{[[k]]}',v=>v.Uh-(inv?v.W+v.W/v.k:v.W/v.k))
 );
 for(const [level,rail] of [['high','Uh'],['low','Ul']] as const){
  const active=(v:Values)=>{const levels=schmittLevels(id,v,previous);return levels.length===1&&levels[0]===level;};
  rules.push(r('Uo',['Ui','Tu','Tl',rail],`[[${rail}]]`,v=>active(v)?v[rail]:NaN),r(rail,['Ui','Tu','Tl','Uo'],'[[Uo]]',v=>active(v)?v.Uo:NaN));
 }
 for(const rule of rules)if(rule.check&&(rule.target==='Tu'||rule.target==='Tl')){
  const rail=rule.inputs.find(k=>k==='Uh'||k==='Ul')!;
  rule.scale=v=>Math.max(Math.abs(v.Ur),Math.abs(v.k*v.Ur),Math.abs(v.k*v[rail]))/(inv?1+v.k:1);
 }
 return rules;
}
const rcBase:OpampRule[]=[
 r('Ao',['Ai'],'0',v=>v.Ai===0?0:NaN),r('Ai',['Ao'],'0',v=>v.Ao===0?0:NaN),
 r('tau',['R','C'],'[[R]]\\cdot[[C]]',v=>v.R*v.C,true),
 r('R',['tau','C'],'\\frac{[[tau]]}{[[C]]}',v=>v.tau/v.C),r('C',['tau','R'],'\\frac{[[tau]]}{[[R]]}',v=>v.tau/v.R),
 r('fd',['tau'],'\\frac{1}{2\\pi\\cdot[[tau]]}',v=>1/(2*Math.PI)/v.tau,true),r('tau',['fd'],'\\frac{1}{2\\pi\\cdot[[fd]]}',v=>1/(2*Math.PI)/v.fd),
 r('Xc',['f','C'],'\\frac{1}{2\\pi\\cdot[[f]]\\cdot[[C]]}',v=>reciprocal(v.f,v.C),true),
 r('C',['f','Xc'],'\\frac{1}{2\\pi\\cdot[[f]]\\cdot[[Xc]]}',v=>reciprocal(v.f,v.Xc)),r('f',['C','Xc'],'\\frac{1}{2\\pi\\cdot[[C]]\\cdot[[Xc]]}',v=>reciprocal(v.C,v.Xc)),
 r('Ao',['G','Ai'],'[[G]]\\cdot[[Ai]]',v=>multiply(v.G,v.Ai),true),r('Ai',['G','Ao'],'\\frac{[[Ao]]}{[[G]]}',v=>v.Ao/v.G),r('G',['Ai','Ao'],'\\frac{[[Ao]]}{[[Ai]]}',v=>v.Ao/v.Ai)
];
function rcRules(id:OpampId):OpampRule[]{
 const integral=id==='opamp-integrator';
 const rules=[...rcBase,
 r('G',['f','tau'],integral?'\\frac{1}{2\\pi\\cdot[[f]]\\cdot[[tau]]}':'2\\pi\\cdot[[f]]\\cdot[[tau]]',v=>integral?reciprocal(v.f,v.tau):2*Math.PI*(v.f*v.tau),true),
 r('f',['G','tau'],integral?'\\frac{1}{2\\pi\\cdot[[G]]\\cdot[[tau]]}':'\\frac{[[G]]}{2\\pi\\cdot[[tau]]}',v=>integral?reciprocal(v.G,v.tau):v.G/(2*Math.PI)/v.tau),
 r('tau',['G','f'],integral?'\\frac{1}{2\\pi\\cdot[[G]]\\cdot[[f]]}':'\\frac{[[G]]}{2\\pi\\cdot[[f]]}',v=>integral?reciprocal(v.G,v.f):v.G/(2*Math.PI)/v.f),
 r('G',['Xc','R'],integral?'\\frac{[[Xc]]}{[[R]]}':'\\frac{[[R]]}{[[Xc]]}',v=>integral?v.Xc/v.R:v.R/v.Xc,true),
 r('R',['G','Xc'],integral?'\\frac{[[Xc]]}{[[G]]}':'[[G]]\\cdot[[Xc]]',v=>integral?v.Xc/v.G:v.G*v.Xc),
 r('Xc',['G','R'],integral?'[[G]]\\cdot[[R]]':'\\frac{[[R]]}{[[G]]}',v=>integral?v.G*v.R:v.R/v.G)
 ];
 if(integral)rules.push(
 r('slope',['u','tau'],'-\\frac{[[u]]}{[[tau]]}',v=>-v.u/v.tau,true),r('u',['slope','tau'],'-[[slope]]\\cdot[[tau]]',v=>-v.slope*v.tau),r('tau',['u','slope'],'-\\frac{[[u]]}{[[slope]]}',v=>-v.u/v.slope),
 r('du',['slope','dt'],'[[slope]]\\cdot[[dt]]',v=>multiply(v.slope,v.dt),true),r('slope',['du','dt'],'\\frac{[[du]]}{[[dt]]}',v=>v.du/v.dt),r('dt',['du','slope'],'\\frac{[[du]]}{[[slope]]}',v=>v.du/v.slope),
 r('Uend',['Ustart','du'],'[[Ustart]]+[[du]]',v=>v.Ustart+v.du,true),r('Ustart',['Uend','du'],'[[Uend]]-[[du]]',v=>v.Uend-v.du),r('du',['Uend','Ustart'],'[[Uend]]-[[Ustart]]',v=>v.Uend-v.Ustart),
 r('slope',['u'],'0',v=>v.u===0?0:NaN),r('u',['slope'],'0',v=>v.slope===0?0:NaN),r('du',['dt'],'0',v=>v.dt===0?0:NaN),r('du',['slope'],'0',v=>v.slope===0?0:NaN)
 );else rules.push(
 r('slope',['du','dt'],'\\frac{[[du]]}{[[dt]]}',v=>v.du/v.dt,true),r('du',['slope','dt'],'[[slope]]\\cdot[[dt]]',v=>multiply(v.slope,v.dt)),r('dt',['du','slope'],'\\frac{[[du]]}{[[slope]]}',v=>v.du/v.slope),
 r('u',['tau','slope'],'-[[tau]]\\cdot[[slope]]',v=>-multiply(v.tau,v.slope),true),r('slope',['u','tau'],'-\\frac{[[u]]}{[[tau]]}',v=>-v.u/v.tau),r('tau',['u','slope'],'-\\frac{[[u]]}{[[slope]]}',v=>-v.u/v.slope),
 r('u',['slope'],'0',v=>v.slope===0?0:NaN),r('slope',['u'],'0',v=>v.u===0?0:NaN),r('slope',['du'],'0',v=>v.du===0?0:NaN)
 );
 return rules;
}
export function extendedOpampRules(id:OpampId,previous:PreviousOutput=null):OpampRule[]|null{return isSchmitt(id)?schmittRules(id,previous):isRcOpamp(id)?rcRules(id):null;}
export function extendedOpampDomains(id:OpampId):Record<string,Domain>|null{
 if(isSchmitt(id))return {R1:'positive',R2:'positive',k:'positive',Ur:'real',Uh:'real',Ul:'real',Tu:'real',Tl:'real',W:'positive',Ui:'real',Uo:'real'};
 if(isRcOpamp(id))return {R:'positive',C:'positive',tau:'positive',fd:'positive',f:'positive',Xc:'positive',G:'positive',Ai:'nonnegative',Ao:'nonnegative',u:'real',slope:'real',du:'real',dt:id==='opamp-integrator'?'nonnegative':'positive',...(id==='opamp-integrator'?{Ustart:'real' as const,Uend:'real' as const}:{})};
 return null;
}
const close=(a:number,b:number)=>Math.abs(a-b)<=1e-9*Math.max(Math.abs(a),Math.abs(b),Number.MIN_VALUE);
export function extendedOpampConflicts(id:OpampId,v:Values,previous:PreviousOutput):string[]{
 const bad=new Set<string>();
 if(isSchmitt(id)){
  if(v.Uh!==undefined&&v.Ul!==undefined&&v.Uh<=v.Ul){bad.add('Uh');bad.add('Ul');}
  if(v.Tu!==undefined&&v.Tl!==undefined&&v.Tu<=v.Tl){bad.add('Tu');bad.add('Tl');}
  if(id==='opamp-schmitt-inverting'&&v.W!==undefined&&v.Uh!==undefined&&v.Ul!==undefined&&v.W>=v.Uh-v.Ul)['W','Uh','Ul'].forEach(k=>bad.add(k));
  if(v.Uo!==undefined){
   if(v.Uh!==undefined&&v.Uo>v.Uh&&!close(v.Uo,v.Uh))bad.add('Uo');
   if(v.Ul!==undefined&&v.Uo<v.Ul&&!close(v.Uo,v.Ul))bad.add('Uo');
   if(v.Uh!==undefined&&v.Ul!==undefined&&!close(v.Uo,v.Uh)&&!close(v.Uo,v.Ul))bad.add('Uo');
  }
  const levels=schmittLevels(id,v,previous),possible=levels.map(l=>v[l==='high'?'Uh':'Ul']).filter(x=>x!==undefined);
  if(v.Uo!==undefined&&levels.length&&possible.length===levels.length&&!possible.some(u=>Math.abs(u-v.Uo)<=1e-9*Math.max(Math.abs(u),Math.abs(v.Uo),Number.MIN_VALUE)))['Uo','Ui'].forEach(k=>bad.add(k));
 }
 if(isRcOpamp(id)){
  if(v.Ai===0&&v.Ao!==undefined&&v.Ao!==0)['Ai','Ao'].forEach(k=>bad.add(k));
  if(v.Ao===0&&v.Ai!==undefined&&v.Ai!==0)['Ai','Ao'].forEach(k=>bad.add(k));
  if(id==='opamp-integrator'&&v.dt===0&&v.du!==undefined&&v.du!==0)['dt','du'].forEach(k=>bad.add(k));
 }
 return [...bad];
}
/** Sinusoidal steady state only, separate from integration initial conditions. */
export function rcSineSample(integrator:boolean,amplitude:number,gain:number,phase:number){return {input:amplitude*Math.sin(phase),output:amplitude*gain*Math.sin(phase+(integrator?Math.PI/2:-Math.PI/2))};}
export function rcIntervalSample(integrator:boolean,v:Values,time:number){return integrator?{input:v.u,output:v.slope*time}:{input:v.slope*time,output:v.u};}
