import {extendedOpampRules,extendedOpampDomains,extendedOpampConflicts,type PreviousOutput} from './opamp-extended.ts';
import {inResourceDomain,type Domain,type Values} from './resources/solver.ts';
export type OpampId='opamp-inverting'|'opamp-noninverting'|'opamp-summing'|'opamp-difference'|'opamp-schmitt-inverting'|'opamp-schmitt-noninverting'|'opamp-integrator'|'opamp-differentiator';
export interface OpampRule {target:string;inputs:string[];formula:string;calculate:(v:Values)=>number;check?:boolean;scale?:(v:Values)=>number}
const rule=(target:string,inputs:string[],formula:string,calculate:OpampRule['calculate'],check=false):OpampRule=>({target,inputs,formula,calculate,check});
const ratio=(gain:string,feedback:string,input:string,offset=0):OpampRule[]=>[
 rule(gain,[feedback,input],`${offset? '1+':''}\\frac{[[${feedback}]]}{[[${input}]]}`,v=>offset+v[feedback]/v[input],true),
 rule(feedback,[gain,input],`${offset?`([[${gain}]]-1)`:`[[${gain}]]`}\\cdot[[${input}]]`,v=>(v[gain]-offset)*v[input]),
 rule(input,[gain,feedback],`\\frac{[[${feedback}]]}{[[${gain}]]${offset?'-1':''}}`,v=>v[feedback]/(v[gain]-offset))
];
const amplifier=(sign:number):OpampRule[]=>[
 rule('Ui',['Uo'],'0',v=>v.Uo===0?0:NaN),
 rule('Uo',['Ui'],'0',v=>v.Ui===0?0:NaN,true),
 rule('Uo',['g','Ui'],`${sign<0?'-':''}[[g]]\\cdot[[Ui]]`,v=>sign*v.g*v.Ui,true),
 rule('Ui',['g','Uo'],`${sign<0?'-':''}\\frac{[[Uo]]}{[[g]]}`,v=>sign*v.Uo/v.g),
 rule('g',['Ui','Uo'],`${sign<0?'-':''}\\frac{[[Uo]]}{[[Ui]]}`,v=>sign*v.Uo/v.Ui)
];
const summing:OpampRule[]=[
 rule('U1',['Uo','U2'],'0',v=>v.Uo===0&&v.U2===0?0:NaN),
 rule('U2',['Uo','U1'],'0',v=>v.Uo===0&&v.U1===0?0:NaN),
 rule('R1',['Uo','U1','U2','R2'],'-\\frac{[[U1]]\\cdot[[R2]]}{[[U2]]}',v=>v.Uo===0?-v.U1*v.R2/v.U2:NaN),
 rule('R2',['Uo','U1','U2','R1'],'-\\frac{[[U2]]\\cdot[[R1]]}{[[U1]]}',v=>v.Uo===0?-v.U2*v.R1/v.U1:NaN),

 rule('Uo',['R1','R2','U1','U2'],'0',v=>v.U1/v.R1+v.U2/v.R2===0?0:NaN,true),

 rule('Uo',['U1','U2'],'0',v=>v.U1===0&&v.U2===0?0:NaN,true),
 rule('Uo',['g1','U1','U2'],'-[[g1]]\\cdot[[U1]]',v=>v.U2===0?-v.g1*v.U1:NaN,true),
 rule('Uo',['g2','U2','U1'],'-[[g2]]\\cdot[[U2]]',v=>v.U1===0?-v.g2*v.U2:NaN,true),

 rule('g1',['Uo','U1','U2'],'-\\frac{[[Uo]]}{[[U1]]}',v=>v.U2===0?-v.Uo/v.U1:NaN),
 rule('g2',['Uo','U1','U2'],'-\\frac{[[Uo]]}{[[U2]]}',v=>v.U1===0?-v.Uo/v.U2:NaN),
 rule('U1',['Uo','g1','U2'],'-\\frac{[[Uo]]}{[[g1]]}',v=>v.U2===0?-v.Uo/v.g1:NaN),
 rule('U2',['Uo','g2','U1'],'-\\frac{[[Uo]]}{[[g2]]}',v=>v.U1===0?-v.Uo/v.g2:NaN),
 ...ratio('g1','Rf','R1'),...ratio('g2','Rf','R2'),
 rule('Uo',['g1','g2','U1','U2'],'-([[g1]]\\cdot[[U1]]+[[g2]]\\cdot[[U2]])',v=>-v.g1*v.U1-v.g2*v.U2,true),
 rule('U1',['Uo','g1','g2','U2'],'\\frac{-[[Uo]]-[[g2]]\\cdot[[U2]]}{[[g1]]}',v=>(-v.Uo-v.g2*v.U2)/v.g1),
 rule('U2',['Uo','g1','g2','U1'],'\\frac{-[[Uo]]-[[g1]]\\cdot[[U1]]}{[[g2]]}',v=>(-v.Uo-v.g1*v.U1)/v.g2),
 rule('g1',['Uo','g2','U1','U2'],'\\frac{-[[Uo]]-[[g2]]\\cdot[[U2]]}{[[U1]]}',v=>(-v.Uo-v.g2*v.U2)/v.U1),
 rule('g2',['Uo','g1','U1','U2'],'\\frac{-[[Uo]]-[[g1]]\\cdot[[U1]]}{[[U2]]}',v=>(-v.Uo-v.g1*v.U1)/v.U2),
 // A common feedback resistor can be determined before either individual gain is known.
 rule('Rf',['Uo','U1','U2','R1','R2'],'\\frac{-[[Uo]]}{[[U1]]/[[R1]]+[[U2]]/[[R2]]}',v=>-v.Uo/(v.U1/v.R1+v.U2/v.R2))
];
const difference:OpampRule[]=[
 rule('U1',['Uo','U2'],'[[U2]]',v=>v.Uo===0?v.U2:NaN),
 rule('U2',['Uo','U1'],'[[U1]]',v=>v.Uo===0?v.U1:NaN),
 rule('Uo',['U1','U2'],'0',v=>v.U1===v.U2?0:NaN,true),...ratio('g','Rf','R1'),
 rule('Uo',['g','U1','U2'],'[[g]]\\cdot([[U2]]-[[U1]])',v=>v.g*(v.U2-v.U1),true),
 rule('U1',['g','Uo','U2'],'[[U2]]-\\frac{[[Uo]]}{[[g]]}',v=>v.U2-v.Uo/v.g),
 rule('U2',['g','Uo','U1'],'[[U1]]+\\frac{[[Uo]]}{[[g]]}',v=>v.U1+v.Uo/v.g),
 rule('g',['Uo','U1','U2'],'\\frac{[[Uo]]}{[[U2]]-[[U1]]}',v=>v.Uo/(v.U2-v.U1))
];
export function opampRules(id:OpampId,previous:PreviousOutput=null):OpampRule[]{
 const extended=extendedOpampRules(id,previous);if(extended)return extended;
 return id==='opamp-summing'?summing:id==='opamp-difference'?difference:[...ratio('g','Rf','R1',id==='opamp-noninverting'?1:0),...amplifier(id==='opamp-inverting'?-1:1)];
}
export function opampDomains(id:OpampId):Record<string,Domain>{
 const extended=extendedOpampDomains(id);if(extended)return extended;
 return id==='opamp-summing'?{R1:'positive',R2:'positive',Rf:'positive',U1:'real',U2:'real',Uo:'real',g1:'positive',g2:'positive'}:
 {R1:'positive',Rf:'positive',...(id==='opamp-difference'?{U1:'real' as const,U2:'real' as const}:{Ui:'real' as const}),Uo:'real',g:'positive'};
}
/** Explicit, bounded propagation; zero divisors never choose an arbitrary inverse.
 * Blocked/invalid fields exclude only their own dependencies. No assumptions are injected.
 */
export function solveOpamp(id:OpampId,input:Values,blocked:readonly string[]=[],previous:PreviousOutput=null){
 const domains=opampDomains(id),rules=opampRules(id,previous);
 const invalid=Object.keys(input).filter(k=>!domains[k]||!inResourceDomain(input[k],domains[k])||(id==='opamp-noninverting'&&k==='g'&&input[k]<=1));
 const values:Values=Object.fromEntries(Object.entries(input).filter(([k])=>!invalid.includes(k)&&!blocked.includes(k)));
 const steps:{target:string;formula:string;snapshot:Values;inputs:readonly string[]}[]=[],conflicts=new Set<string>();
 let numerical=false;
 for(let pass=0;pass<Object.keys(domains).length;pass++){
  let changed=false;
  for(const r of rules){
   if(values[r.target]!==undefined||blocked.includes(r.target)||invalid.includes(r.target)||!r.inputs.every(k=>values[k]!==undefined))continue;
   const answer=r.calculate(values);
   if(!Number.isFinite(answer)){if(!Number.isNaN(answer))numerical=true;continue;}
   if(answer===0&&domains[r.target]==='positive'){numerical=true;continue;}
   if(!inResourceDomain(answer,domains[r.target])||(id==='opamp-noninverting'&&r.target==='g'&&answer<=1)){conflicts.add(r.target);continue;}
   steps.push({target:r.target,formula:r.formula,snapshot:{...values},inputs:r.inputs});values[r.target]=answer;changed=true;
  }
  if(!changed)break;
 }
 for(const r of rules.filter(r=>r.check)){
  if(values[r.target]===undefined||!r.inputs.every(k=>values[k]!==undefined))continue;
  const expected=r.calculate(values),actual=values[r.target];
  if(Number.isNaN(expected))continue;
  if(!Number.isFinite(expected)){numerical=true;continue;}
  // Scale by terms, not only a potentially cancelling sum.
  const scale=r.scale?r.scale(values):r.target==='Uo'?Math.max(Math.abs(actual),Math.abs(values.g1*values.U1)||0,Math.abs(values.g2*values.U2)||0,Math.abs(values.g*values.Ui)||0,Math.abs(values.g*values.U1)||0,Math.abs(values.g*values.U2)||0):Math.max(Math.abs(expected),Math.abs(actual));
  if(!Number.isFinite(expected)||Math.abs(actual-expected)>1e-9*Math.max(scale,Number.MIN_VALUE)){conflicts.add(r.target);r.inputs.forEach(k=>conflicts.add(k));}
 }
 for(const key of extendedOpampConflicts(id,values,previous))conflicts.add(key);
 let changed=true;while(changed){changed=false;for(const r of steps)if(r.inputs.some(k=>conflicts.has(k))&&values[r.target]!==undefined&&!conflicts.has(r.target)){conflicts.add(r.target);changed=true;}}
 for(const k of conflicts)delete values[k];
 const pending=Object.keys(domains).filter(k=>values[k]===undefined&&!invalid.includes(k)&&!blocked.includes(k)&&!conflicts.has(k));
 return {values,steps:steps.filter(s=>values[s.target]!==undefined),invalid:[...new Set([...invalid,...blocked])],conflicts:[...conflicts],numerical,pending};
}
