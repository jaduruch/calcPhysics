import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import {solveOpamp,opampRules} from '../src/lib/physics/opamp.ts';
import {opampIds,opampFields,opampModels} from '../src/lib/content/opamp.ts';
import {opampEquations} from '../src/lib/calculators/opamp.ts';
import {resourceFormula} from '../src/lib/calculators/resource-equations.ts';
import {models,topics} from '../src/lib/content/topics.ts';
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const fixtures={
 'opamp-inverting':{R1:1000,Rf:10000,g:10,Ui:.2,Uo:-2},
 'opamp-noninverting':{R1:1000,Rf:10000,g:11,Ui:-.2,Uo:-2.2},
 'opamp-summing':{R1:1000,R2:2000,Rf:10000,g1:10,g2:5,U1:.2,U2:-.1,Uo:-1.5},
 'opamp-difference':{R1:1000,Rf:10000,g:10,U1:.2,U2:.4,Uo:2}
};
test('eight OPV cards and the published topic use the central registry',()=>{
 assert.ok(topics.find(t=>t.id==='operational-amplifiers'&&t.parentId==='electromagnetism'&&t.published));
 assert.deepEqual(models.filter(m=>m.topicId==='operational-amplifiers').map(m=>m.id),opampIds);
});
test('every explicit inverse and every subset of consistent reference inputs preserves the physical solution',()=>{
 for(const id of Object.keys(fixtures)){
  const full=fixtures[id],keys=Object.keys(full);
  for(let mask=0;mask<2**keys.length;mask++){
   const input=Object.fromEntries(keys.filter((_,i)=>mask&(1<<i)).map(k=>[k,full[k]]));
   const r=solveOpamp(id,input);
   assert.deepEqual(r.conflicts,[],`${id} ${JSON.stringify(input)}`);
   for(const [key,value] of Object.entries(r.values))near(value,full[key]);
   for(const rule of opampRules(id))if(rule.inputs.every(k=>input[k]!==undefined)&&Number.isFinite(rule.calculate(input)))near(r.values[rule.target],full[rule.target]);
  }
  for(const target of keys){const input={...full};delete input[target];near(solveOpamp(id,input).values[target],full[target]);}
 }
});
test('minimal independent input sets determine gain and voltages without absolute resistance',()=>{
 near(solveOpamp('opamp-inverting',{Ui:2,Uo:-6}).values.g,3);
 near(solveOpamp('opamp-noninverting',{g:3,Uo:-6}).values.Ui,-2);
 near(solveOpamp('opamp-difference',{U1:1,U2:3,Uo:8}).values.g,4);
 const r=solveOpamp('opamp-summing',{R1:1000,R2:2000,U1:1,U2:2,Uo:-4});near(r.values.Rf,2000);near(r.values.g1,2);near(r.values.g2,1);
 const p=solveOpamp('opamp-summing',{g1:2,g2:3,U1:1,U2:2});near(p.values.Uo,-8);assert.equal(p.values.Rf,undefined);
});
test('zeros, signed voltages, singular inverses and impossible gain domains are explicit',()=>{
 near(solveOpamp('opamp-inverting',{Ui:0}).values.Uo,0);
 const zero=solveOpamp('opamp-inverting',{Ui:0,Uo:0});assert.equal(zero.values.g,undefined);assert.ok(zero.pending.includes('g'));
 assert.ok(solveOpamp('opamp-inverting',{Ui:0,Uo:2}).conflicts.includes('Uo'));
 near(solveOpamp('opamp-difference',{U1:-1,U2:-1}).values.Uo,0);
 near(solveOpamp('opamp-summing',{U1:0,U2:0}).values.Uo,0);
 const cancelled=solveOpamp('opamp-summing',{R1:1000,R2:1000,U1:1,U2:-1});near(cancelled.values.Uo,0);assert.equal(cancelled.values.Rf,undefined);
 assert.ok(solveOpamp('opamp-summing',{R1:1000,R2:1000,U1:1,U2:-1,Uo:1}).conflicts.includes('Uo'));
 near(solveOpamp('opamp-summing',{U1:1,U2:0,g1:2}).values.Uo,-2);
 near(solveOpamp('opamp-summing',{U1:1,U2:0,Uo:-2}).values.g1,2);
 near(solveOpamp('opamp-summing',{U1:0,U2:1,Uo:-2}).values.g2,2);
 assert.ok(solveOpamp('opamp-noninverting',{g:1}).invalid.includes('g'));
 assert.ok(solveOpamp('opamp-inverting',{Ui:2,Uo:2}).conflicts.length);
 for(const R1 of [0,-1,NaN,Infinity])assert.ok(solveOpamp('opamp-inverting',{R1}).invalid.includes('R1'));
});
test('invalid fields and contradictions discard dependent quantities but retain independent partial results',()=>{
 const a=solveOpamp('opamp-summing',{R1:1000,Rf:2000,U2:NaN});near(a.values.g1,2);assert.equal(a.values.Uo,undefined);
 const b=solveOpamp('opamp-summing',{R1:1000,Rf:2000},['U1']);near(b.values.g1,2);assert.equal(b.values.U1,undefined);
 const conflict=solveOpamp('opamp-inverting',{R1:1000,Rf:2000,g:9,Ui:1});assert.ok(conflict.conflicts.includes('g'));assert.equal(conflict.values.Uo,undefined);
 const fresh=solveOpamp('opamp-inverting',{R1:1000,Rf:2000});near(fresh.values.g,2);assert.equal(fresh.values.Uo,undefined);
});
test('theory and every computed inverse render with correct SI substitutions in KaTeX',()=>{
 for(const model of opampModels)for(const f of model.formulas)katex.renderToString(f.expression,{throwOnError:true});
 for(const id of Object.keys(fixtures)){
  for(const rule of opampRules(id))katex.renderToString(resourceFormula(rule.formula,opampFields(id)),{throwOnError:true});
  for(const key of Object.keys(fixtures[id])){
   const input={...fixtures[id]};delete input[key];const r=solveOpamp(id,input);
   const equations=opampEquations(id,r,{R1:'Ω',Ui:'V',Uo:'V'},input);
   for(const e of [...equations.equations,...equations.conversions]){assert.ok(!/undefined|NaN|Infinity/.test(e));katex.renderToString(e,{throwOnError:true});}
  }
 }
});

test('zero-output inverses use positive-gain constraints without inventing gain or feedback resistance',()=>{
 near(solveOpamp('opamp-inverting',{Uo:0}).values.Ui,0);
 near(solveOpamp('opamp-noninverting',{Uo:0}).values.Ui,0);
 near(solveOpamp('opamp-difference',{Uo:0,U1:-2}).values.U2,-2);
 near(solveOpamp('opamp-summing',{Uo:0,U1:0}).values.U2,0);
 const r=solveOpamp('opamp-summing',{Uo:0,U1:1,U2:-2,R2:1000});near(r.values.R1,500);assert.equal(r.values.Rf,undefined);
});
