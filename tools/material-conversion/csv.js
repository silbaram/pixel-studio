// The three local survey tables use a single line per record, with
// double quotes escaped by doubling and optional unquoted fields.
export function readSurvey(text){
  const lines=text.trim().split(/\r?\n/);
  const split=line=>Array.from(line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g),
    m=>m[1].startsWith('"')?m[1].slice(1,-1).replaceAll('""','"'):m[1]);
  const fields=split(lines.shift()),records=new Map();
  for(const line of lines){
    const values=split(line);
    if(values.length!==fields.length||!values[0]||records.has(values[0]))throw Error('대응표의 열이나 재료 ID를 확인하세요.');
    records.set(values[0],Object.fromEntries(fields.map((key,i)=>[key,values[i]])));
  }
  return records;
}
