import {extendedOpampIds,extendedOpampFields,extendedOpampTitles,extendedOpampNotes} from './opamp-extended.ts';
import type {ResourceField} from './resource-catalog.ts';
import type {ModelDefinition} from './model-types.ts';
import {opampRules,type OpampId} from '../physics/opamp.ts';
import {resourceFormula} from '../calculators/resource-equations.ts';
import {unitGroups,unitNames} from '../physics/units.ts';
export const opampIds:OpampId[]=['opamp-inverting','opamp-noninverting','opamp-summing','opamp-difference',...extendedOpampIds];
const titles:Partial<Record<OpampId,string>>={'opamp-inverting':'Inverting Amplifier','opamp-noninverting':'Non-inverting Amplifier','opamp-summing':'Summing Amplifier','opamp-difference':'Difference Amplifier'};
const field=(id:string,name:string,symbol:string,kind:ResourceField['kind']):ResourceField=>({id,name,symbol,kind});
export function opampFields(id:OpampId):ResourceField[]{
 const extended=extendedOpampFields(id);if(extended)return extended;
 return [field('R1',id==='opamp-difference'?'paired input resistances R1 = R3':id==='opamp-summing'?'first input resistance':'input resistance',id==='opamp-difference'?'R_{1,3}':id==='opamp-summing'?'R_{11}':'R_1','resistance'),
 ...(id==='opamp-summing'?[field('R2','second input resistance','R_{12}','resistance')]:[]),
 field('Rf',id==='opamp-difference'?'paired feedback resistances R2 = R4':'feedback resistance',id==='opamp-difference'?'R_{2,4}':'R_2','resistance'),
 ...(id==='opamp-summing'||id==='opamp-difference'?[field('U1','first input voltage','U_{in,1}','voltage'),field('U2','second input voltage','U_{in,2}','voltage')]:[field('Ui','input voltage','U_{in}','voltage')]),
 field('Uo','output voltage','U_{out}','voltage'),
 ...(id==='opamp-summing'?[field('g1','first gain magnitude','G_1','dimensionless'),field('g2','second gain magnitude','G_2','dimensionless')]:[field('g','gain magnitude','G','dimensionless')])];
}
export const opampAssumption='Ideal operational amplifier with negative feedback in the linear operating region: zero input currents and equal input potentials. Resistances and gain magnitudes are positive; voltages are signed relative to ground. Supply limits, saturation, bandwidth, slew rate and offsets are not modeled. Absolute resistances cannot be determined from gain ratios alone.';
export const differenceAssumption='Matched resistor pairs R1 = R3 and R2 = R4. Input 1 connects to the inverting input, input 2 to the non-inverting input: Uout = G (Uin2 − Uin1).';
export const opampModels:ModelDefinition[]=opampIds.map(id=>{
 const fields=opampFields(id);
 return {id,topicId:'operational-amplifiers',title:titles[id]??extendedOpampTitles[id]!,calculator:'resource',searchTerms:['OPV','Op amp'],
 variables:fields.map(f=>({name:f.name,symbol:f.symbol,unit:unitGroups[f.kind].si,unitName:unitNames[f.kind]??unitGroups[f.kind].si})),
 formulas:[...(id==='opamp-integrator'?[{label:'Ideal integration law',expression:String.raw`u_{out}(t)=u_{out}(t_0)-\frac{1}{R_1 C_2}\int_{t_0}^{t}u_{in}(t')\,dt'`}]:id==='opamp-differentiator'?[{label:'Ideal differentiation law',expression:String.raw`u_{out}(t)=-R_2 C_1\frac{du_{in}(t)}{dt}`}]:[]),...opampRules(id).filter(r=>r.check&&r.formula!=='0'&&(id!=='opamp-summing'||r.target!=='Uo'||r.inputs.length===4)).map(r=>({label:fields.find(f=>f.id===r.target)!.name,expression:`${fields.find(f=>f.id===r.target)!.symbol}=${resourceFormula(r.formula,fields.map(f=>({...f,symbol:f.id==='R1'&&id==='opamp-difference'?'R_1':f.id==='Rf'&&id==='opamp-difference'?'R_2':f.symbol})))}`}))],
 notes:extendedOpampNotes(id)?.map(text=>({text}))??[{text:opampAssumption},...(id==='opamp-difference'?[{text:differenceAssumption}]:[]),...(id==='opamp-noninverting'?[{text:'For positive finite resistances, the non-inverting gain is strictly greater than one. A voltage follower is a different circuit.'}]:[])]};
});
