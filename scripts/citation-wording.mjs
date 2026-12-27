// Reader-facing citation labels. Keep the original locator strings in source maps,
// archived records and quotations so their provenance and validation stay intact.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const sign=/§|&sect;|&#(?:167|x0*a7);/i;
const signs=/(?:§|&sect;|&#(?:167|x0*a7);){1,2}\s*(?=\d)/gi;
const voids=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
const excluded=new Set(['script','style','textarea','code','pre','blockquote','q','svg','math','template','button','select']);
const attribute=(tag,name)=>tag.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'))?.slice(1).find(v=>v!==undefined);

export function citationWording(value,lang='en'){
 if(!sign.test(value))return value;
 const pt=lang.toLowerCase().startsWith('pt');
 let text=value.replace(signs,match=>match.replace(/(?:&sect;|&#(?:167|x0*a7);)/gi,'§'));
 // These two links explicitly identify the chapters of GA 9 and GA 13.
 text=text.replace(/GA 9 I §§\s*10–12 · English/g,pt?'GA 9 · Capítulo I · Seções 10–12 · Inglês':'GA 9 · Chapter I · Sections 10–12 · English')
          .replace(/GA 13 II §§\s*2, 9–11 · English/g,pt?'GA 13 · Capítulo II · Seções 2, 9–11 · Inglês':'GA 13 · Chapter II · Sections 2, 9–11 · English')
          .replace(/(chapter|capítulo) ([IVXLCDM]+)\s+(?=§)/gi,'$1 $2, ');
 if(pt){
  const feminine={o:'a',os:'as',do:'da',dos:'das',no:'na',nos:'nas',ao:'à',aos:'às',pelo:'pela',pelos:'pelas',um:'uma',uns:'umas'};
  text=text.replace(/\b(o|os|do|dos|no|nos|ao|aos|pelo|pelos|um|uns)\s+(?=§{1,2}\s*\d)/gi,match=>{
   const word=match.trim(),replacement=feminine[word.toLowerCase()];
   return (word[0]===word[0].toUpperCase()?replacement[0].toUpperCase()+replacement.slice(1):replacement)+' ';
  }).replace(/(§\s*\d+) alemão\b/g,'$1 alemã');
 }
 return text.replace(signs,(match,offset,whole)=>{
  const plural=match.startsWith('§§');
  let word=pt?(plural?'seções':'seção'):(plural?'sections':'section');
  // Standalone locators and label fragments begin with capitals.
  if(!whole.slice(0,offset).trim()||/·\s*$/.test(whole.slice(0,offset)))word=word[0].toUpperCase()+word.slice(1);
  return word+' ';
 });
}

// Use a byte-preserving HTML token walk rather than serializing the document.
// Text in an explicitly English subregion uses English even on a Portuguese page.
// Raw/quoted text, tags, attributes, script data, source search attributes and
// user-editable fields are deliberately left unchanged.
export function formatCitationHtml(html){
 if(!sign.test(html))return html;
 const stack=[];
 return html.replace(/<!--[\s\S]*?-->|<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<(?:[^"'<>]|"[^"]*"|'[^']*')*>|[^<]+/gi,token=>{
  if(token.startsWith('<')){
   if(/^<!--|^<!|^<(script|style|textarea)\b/i.test(token))return token;
   const close=token.match(/^<\/([\w-]+)/);if(close){const i=stack.map(e=>e.tag).lastIndexOf(close[1].toLowerCase());if(i>=0)stack.length=i;return token;}
   const open=token.match(/^<([\w-]+)/);
   if(open&&!voids.has(open[1].toLowerCase())&&!/\/\s*>$/.test(token)){
    const tag=open[1].toLowerCase(),lang=attribute(token,'lang');
    const literal=excluded.has(tag)||/\scontenteditable(?:\s|=|>)/i.test(token)||/\sdata-(?:source-quote|original-text)(?:\s|=|>)/i.test(token);
    stack.push({tag,lang,literal});
   }
   return token;
  }
  if(!stack.some(e=>e.tag==='body')||stack.some(e=>e.literal))return token;
  return citationWording(token,[...stack].reverse().find(e=>e.lang)?.lang||'en');
 });
}

export function applyCitationWording(docsDir='docs'){
 let pages=0,changed=0;
 for(const relative of fs.readdirSync(docsDir,{recursive:true}).filter(f=>f.endsWith('.html'))){
  const file=path.join(docsDir,relative),before=fs.readFileSync(file,'utf8'),after=formatCitationHtml(before);pages++;
  if(before!==after){fs.writeFileSync(file,after);changed++;}
 }
 // Update existing generated search text without regenerating unrelated indices.
 for(const lang of ['en','pt']){
  const file=path.join(docsDir,'search-index-'+lang+'.json');
  if(!fs.existsSync(file))continue;
  const before=fs.readFileSync(file,'utf8'),rows=JSON.parse(before);
  for(const row of rows){for(const key of ['title','text'])if(typeof row[key]==='string')row[key]=citationWording(row[key],lang);}
  const after=JSON.stringify(rows);if(after!==before.trimEnd())fs.writeFileSync(file,after);
 }
 return {pages,changed};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log('Citation wording:',applyCitationWording(process.argv[2]||'docs'));
