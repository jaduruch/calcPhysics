import test from 'node:test';
import assert from 'node:assert/strict';
import {beatsPlot} from '../src/lib/visualization/beats.ts';
test('beats plot retains valid partial tones and clears invalid curves',()=>{
 assert.equal(beatsPlot(),null);
 assert.equal(beatsPlot(-1,NaN),null);
 const partial=beatsPlot(440);
 assert.ok(partial.first);assert.equal(partial.second,null);assert.equal(partial.sum,null);
 const invalid=beatsPlot(440,Infinity);assert.equal(invalid.first,partial.first);assert.equal(invalid.envelope,null);
});
test('beats use a separate envelope scale and equal tones have no modulation',()=>{
 const plot=beatsPlot(440,442);
 assert.equal(plot.duration,2);assert.equal(plot.envelopeDuration,2);assert.equal(plot.difference,2);
 assert.ok(plot.envelope.startsWith('M48.00,306.000'));
 assert.ok(plot.envelope.includes('L116.00,350.000'));
 const equal=beatsPlot(440,440);assert.equal(equal.difference,0);
 assert.ok(equal.envelope.split(/[ML]/).filter(Boolean).every(point=>point.endsWith(',306.000')));
 for(const values of [[1e-320,1e-320],[1e308,1e-300],[440,442]]){
  const p=beatsPlot(...values);for(const key of ['first','second','sum','envelope'])assert.ok(!/NaN|Infinity/.test(p[key]));
 }
});

test('wave amplitudes use the same coherent tone model and normalized envelope',async()=>{
 const {beatWaveSample,beatEnvelopeSample}=await import('../src/lib/physics/waves/beats.ts');
 assert.deepEqual(beatWaveSample(440,440,0),{first:1,second:1,sum:2});
 assert.ok(Math.abs(beatWaveSample(440,440,.5).sum+2)<1e-12);
 assert.equal(beatEnvelopeSample(0),2);
 assert.ok(beatEnvelopeSample(.5)<1e-12);
 assert.equal(beatEnvelopeSample(1),2);
});

test('time window spans exactly two signed-envelope periods',()=>{
 for(const [f1,f2] of [[440,442],[10,20],[100,101]]){
  const p=beatsPlot(f1,f2);assert.equal(p.duration*(Math.abs(f1-f2)/2),2);assert.equal(p.envelopeDuration,p.duration);
 }
 const dense=beatsPlot(440,440.001);assert.equal(dense.resolved,false);assert.equal(dense.sum,null);assert.ok(dense.envelope);
});
