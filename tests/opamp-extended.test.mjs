import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import {solveOpamp,opampRules} from '../src/lib/physics/opamp.ts';
import {schmittLevels,rcSineSample} from '../src/lib/physics/opamp-extended.ts';
import {opampFields} from '../src/lib/content/opamp.ts';
import {opampEquations} from '../src/lib/calculators/opamp.ts';
import {resourceFormula} from '../src/lib/calculators/resource-equations.ts';
import {schmittPlot,rcOpampPlot} from '../src/lib/visualization/opamp-extended.ts';
const near=(a,b)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const inv='opamp-schmitt-inverting',non='opamp-schmitt-noninverting',integ='opamp-integrator',diff='opamp-differentiator';
const fixtures={
 [inv]:{R1:1000,R2:9000,k:1/9,Ur:1,Uh:10,Ul:-8,Tu:1.9,Tl:.1,W:1.8,Ui:-1,Uo:10},
 [non]:{R1:1000,R2:9000,k:1/9,Ur:1,Uh:10,Ul:-8,Tu:2,Tl:0,W:2,Ui:3,Uo:10},
 [integ]:{R:1000,C:1e-6,tau:.001,fd:1/(2*Math.PI*.001),f:1000,Xc:1/(2*Math.PI*.001),G:1/(2*Math.PI),Ai:2,Ao:1/Math.PI,u:1,slope:-1000,du:-2,dt:.002,Ustart:3,Uend:1},
 [diff]:{R:1000,C:1e-6,tau:.001,fd:1/(2*Math.PI*.001),f:1000,Xc:1/(2*Math.PI*.001),G:2*Math.PI,Ai:2,Ao:4*Math.PI,u:-2,slope:2000,du:4,dt:.002}
};
test('Schmitt thresholds match nodal equations and all parameters except the nonunique input invert',()=>{
 for(const id of [inv,non]){
  const full=fixtures[id];
  for(const target of Object.keys(full)){
   const input={...full};delete input[target];const r=solveOpamp(id,input);
   assert.deepEqual(r.conflicts,[],`${id} ${target}`);
   if(target==='Ui')assert.equal(r.values.Ui,undefined);else near(r.values[target],full[target]);
  }
  const r=solveOpamp(id,{R1:1000,R2:9000,Ur:1,Uh:10,Ul:-8});near(r.values.Tu,full.Tu);near(r.values.Tl,full.Tl);near(r.values.W,full.W);
 }
});
test('every reference-input subset yields consistent partial values without stale outputs',()=>{
 for(const [id,full] of Object.entries(fixtures)){
  const keys=Object.keys(full);
  for(let mask=0;mask<2**keys.length;mask++){
   const input=Object.fromEntries(keys.filter((_,i)=>mask&(1<<i)).map(k=>[k,full[k]]));
   const r=solveOpamp(id,input);
   assert.deepEqual(r.conflicts,[],`${id} ${JSON.stringify(input)}`);
   for(const [key,value] of Object.entries(r.values))near(value,full[key]);
  }
 }
});
test('Schmitt memory, sweep direction and exact threshold boundaries are explicit',()=>{
 const v={Tu:2,Tl:-2,Uh:10,Ul:-10};
 for(const id of [inv,non]){
  assert.deepEqual(schmittLevels(id,{...v,Ui:0}),['low','high']);
  assert.deepEqual(schmittLevels(id,{...v,Ui:0},'high'),['high']);
  assert.deepEqual(schmittLevels(id,{...v,Ui:2},'low'),['low']);
  assert.deepEqual(schmittLevels(id,{...v,Ui:-2},'high'),['high']);
  assert.deepEqual(schmittLevels(id,{...v,Ui:3}),[id===inv?'low':'high']);
  assert.deepEqual(schmittLevels(id,{...v,Ui:-3}),[id===inv?'high':'low']);
  assert.equal(solveOpamp(id,{...v,Ui:0}).values.Uo,undefined);
  near(solveOpamp(id,{...v,Ui:0},[],'high').values.Uo,10);
 }
 assert.ok(solveOpamp(inv,{...v,Ui:3,Uo:10}).conflicts.includes('Uo'));
});
test('Schmitt inverses work without resistance scale; invalid saturation levels preserve independent ratios',()=>{
 const v=solveOpamp(inv,{Tu:1.9,Tl:.1,Uh:10,Ul:-8});near(v.values.k,1/9);near(v.values.Ur,1);assert.equal(v.values.R1,undefined);
 const invalid=solveOpamp(non,{R1:1000,R2:2000,Uh:-1,Ul:1});near(invalid.values.k,.5);assert.ok(invalid.conflicts.includes('Uh'));assert.equal(invalid.values.Tu,undefined);
 assert.ok(solveOpamp(inv,{W:20,Uh:10,Ul:-10}).conflicts.length);
 assert.ok(solveOpamp(non,{Tu:0,Tl:1}).conflicts.length);
});
test('RC frequency and interval relations invert every accessible scalar parameter',()=>{
 for(const id of [integ,diff]){
  const full=fixtures[id];
  for(const target of Object.keys(full)){
   const input={...full};delete input[target];const r=solveOpamp(id,input);assert.deepEqual(r.conflicts,[],`${id} ${target}`);near(r.values[target],full[target]);
  }
  const minimal=solveOpamp(id,{R:1000,C:1e-6});near(minimal.values.tau,.001);near(minimal.values.fd,1/(2*Math.PI*.001));assert.equal(minimal.values.f,undefined);
  const sine=solveOpamp(id,{tau:.001,f:1000,Ai:2});near(sine.values.Ao,full.Ao);assert.equal(sine.values.R,undefined);
 }
 near(solveOpamp(integ,{u:1,dt:.002,tau:.001}).values.du,-2);
 assert.equal(solveOpamp(integ,{u:1,dt:.002,tau:.001}).values.Uend,undefined);
 near(solveOpamp(diff,{du:4,dt:.002,tau:.001}).values.u,-2);
});
test('zero inputs, invalid intervals, contradictions and singular time constants do not invent results',()=>{
 near(solveOpamp(integ,{u:0}).values.slope,0);near(solveOpamp(integ,{dt:0}).values.du,0);
 near(solveOpamp(diff,{du:0}).values.u,0);
 assert.ok(solveOpamp(diff,{dt:0}).invalid.includes('dt'));
 assert.ok(solveOpamp(integ,{dt:0,du:1}).conflicts.length);
 assert.equal(solveOpamp(integ,{u:0,slope:0}).values.tau,undefined);
 assert.ok(solveOpamp(integ,{R:1000,C:1e-6,tau:1}).conflicts.length);
 const partial=solveOpamp(integ,{R:1000,C:1e-6,f:NaN});near(partial.values.tau,.001);assert.equal(partial.values.G,undefined);
 near(solveOpamp(diff,{Ao:0}).values.Ai,0);assert.equal(solveOpamp(diff,{Ai:0,Ao:0}).values.G,undefined);
});
test('response plots preserve hysteresis orientation, ±90° phase and finite path coordinates',()=>{
 for(const id of [inv,non]){
  const v=fixtures[id],p=schmittPlot(id,v);assert.equal(p.points.length,1);
  assert.equal(p.risingBefore,id===inv?p.yh:p.yl);assert.equal(p.risingAfter,id===inv?p.yl:p.yh);
  assert.ok(p.rising.includes(`H${p.xu}V`));assert.ok(p.falling.includes(`H${p.xl}V`));
 }
 near(rcSineSample(true,2,3,0).output,6);near(rcSineSample(false,2,3,0).output,-6);
 for(const id of [integ,diff])for(const input of [{},fixtures[id],{u:1},{Ai:2},{slope:2,tau:.1},{dt:0,u:1}]){
  const p=rcOpampPlot(id===integ,input);for(const key of ['sineInput','sineOutput','intervalInput','intervalOutput'])assert.ok(!/NaN|Infinity/.test(p[key]??''));
 }
 assert.equal(rcOpampPlot(true,{slope:2}).intervalOutput,null);
});
test('all extended theory and inverse substitutions render as strict KaTeX',()=>{
 for(const [id,full] of Object.entries(fixtures)){
  const fields=opampFields(id);
  for(const rule of opampRules(id))katex.renderToString(resourceFormula(rule.formula,fields),{throwOnError:true});
  for(const target of Object.keys(full)){
   const input={...full};delete input[target];const r=solveOpamp(id,input),working=opampEquations(id,r,{},input);
   for(const e of [...working.equations,...working.conversions]){assert.ok(!/NaN|Infinity|undefined/.test(e));katex.renderToString(e,{throwOnError:true});}
  }
 }
});

test('symmetric threshold inverses preserve an exact zero reference without solver rounding',()=>{
 const r=solveOpamp(non,{Tu:2,Tl:-2,Uh:10,Ul:-10});assert.equal(r.values.Ur,0);
 near(solveOpamp(non,{Uo:5,Ul:-5}).values.Uh,5);
 assert.ok(solveOpamp(non,{Uo:0,Uh:5,Ul:-5}).conflicts.includes('Uo'));
});

test('extreme but representable RC ratios avoid intermediate overflow and unrepresentable values stay unavailable',()=>{
 const r=solveOpamp(integ,{tau:1e308});near(r.values.fd,1/(2*Math.PI)/1e308);assert.ok(r.values.fd>0);
 const p=solveOpamp(diff,{f:1e308,tau:1e-308});near(p.values.G,2*Math.PI);
 const underflow=solveOpamp(integ,{slope:1e-300,dt:1e-300});assert.equal(underflow.values.du,undefined);assert.equal(underflow.numerical,true);
 for(const id of [integ,diff])for(const input of [{R:1e308,C:1e308},{R:1e-300,C:1e-300},{f:1e308,tau:1e308},{Ai:1e308,G:1e308}]){
  const result=solveOpamp(id,input);assert.ok(Object.values(result.values).every(Number.isFinite));
 }
});
