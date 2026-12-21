// Older studies use a different questionnaire and file format.
const params=new URLSearchParams(location.search);
if(params.get('study')==='5'){
  const url=new URL('./combinations/blind.html',location.href);
  if(params.get('mode')==='review')url.searchParams.set('mode','review');
  location.replace(url);
}else{
  await import('./blind.js');
}
