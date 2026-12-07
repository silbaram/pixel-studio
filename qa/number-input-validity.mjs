// Model the number constraints used by both editors, including the browser's step mismatch.
export function numberInputIsValid(input){
 if(input.type!=='number')return true;
 if(input.value==='')return !input.required;
 const value=Number(input.value);
 if(!Number.isFinite(value)||value<Number(input.min)||value>Number(input.max))return false;
 if(input.step==='any')return true;
 const base=Number(input.min??0),step=Number(input.step??1);
 const steps=(value-base)/step;
 return Math.abs(steps-Math.round(steps))<1e-8;
}
