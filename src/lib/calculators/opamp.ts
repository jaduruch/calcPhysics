import {opampFields} from '../content/opamp.ts';
import {solveOpamp,type OpampId} from '../physics/opamp.ts';
import {resourceFormula,resourceQuantity} from './resource-equations.ts';
import {getUnit,unitGroups} from '../physics/units.ts';
export function opampEquations(id:OpampId,result:ReturnType<typeof solveOpamp>,units:Record<string,string>,manual:Record<string,number>){
 const fields=opampFields(id);
 const equations=result.steps.map(s=>{const f=fields.find(f=>f.id===s.target)!;return `${f.symbol}=${resourceFormula(s.formula,fields)}=${resourceFormula(s.formula,fields,s.snapshot)}\\approx ${resourceQuantity(result.values[s.target],f.kind,units[f.id]??unitGroups[f.kind].si)}`;});
 const conversions=fields.flatMap(f=>{
  const selected=units[f.id]??unitGroups[f.kind].si;
  if(manual[f.id]===undefined||result.invalid.includes(f.id)||selected===unitGroups[f.kind].si)return [];
  const unit=getUnit(f.kind,selected);
  return [`${f.symbol}=${resourceQuantity(manual[f.id],f.kind,selected)}\\cdot\\frac{${unit.factor}\\,\\mathrm{${unitGroups[f.kind].si}}}{1\\,\\mathrm{${selected}}}\\approx ${resourceQuantity(manual[f.id],f.kind)}`];
 });
 return {equations,conversions};
}
