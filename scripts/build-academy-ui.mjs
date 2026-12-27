import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {esc} from './learning-html.mjs';
import {buildAcademyLearning} from './build-academy-learning.mjs';
import {formatCitationHtml,citationWording} from './citation-wording.mjs';
export function applyAcademyPolish(docsDir='docs') {
 const root=path.resolve(docsDir),searchPages={en:[],pt:[]};
 const {courses}=buildAcademyLearning(), types=new Map();
 for(const c of courses){types.set(c.home,{type:'course',course:c.id});for(const l of c.lessons)types.set(l.route,{type:'lesson',course:c.id});}
 for(const asset of ['platform-polish.css','platform-polish.js','academy-learning.js','course-workspace.js'])fs.copyFileSync(new URL('./assets/'+asset,import.meta.url),path.join(root,asset));
 const workspaceHash=createHash('sha256').update(fs.readFileSync(path.join(root,'course-workspace.js'))).digest('hex').slice(0,12);
 const routes=fs.readdirSync(root,{recursive:true}).filter(route=>route.endsWith('.html')).sort();
 for(const route of routes){
 const file=path.join(root,route),logicalFile='docs/'+route;
 let after=fs.readFileSync(file,'utf8').replace(/(course-workspace\.js\?v=)[a-f0-9]+/g,'$1'+workspaceHash);
 const lang=/<html[^>]*lang=["']pt/i.test(after)?'pt':'en';
    after=after.replace(/<link[^>]*href=["'][^"']*platform-polish\.css[^"']*["'][^>]*>|<script[^>]*src=["'][^"']*(?:platform-polish|academy-learning)\.js[^"']*["'][^>]*><\/script>/gi,'');
    const polish=name=>esc(path.posix.relative(path.posix.dirname(logicalFile),'docs/'+name));
    const polishHash=createHash('sha256').update(fs.readFileSync(path.join(root,'platform-polish.css'))).update(fs.readFileSync(path.join(root,'platform-polish.js'))).update(fs.readFileSync(path.join(root,'academy-learning.js'))).digest('hex').slice(0,12);
    after=after.replace(/<\/head>/i,`<link rel="stylesheet" href="${polish('platform-polish.css')}?v=${polishHash}"><script defer src="${polish('platform-polish.js')}?v=${polishHash}"></script><script defer src="${polish('academy-learning.js')}?v=${polishHash}"></script></head>`);
    after=formatCitationHtml(after);
    const textOnly=value=>value.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '})[m]).replace(/\s+/g,' ').trim();
    if(!/(?:print|download)\.html$/.test(route)&&route!=='index.html')searchPages[lang].push({route,title:textOnly(after.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||route),text:textOnly(after.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]||'')});

 fs.writeFileSync(file,after);
 }
 for(const lang of ['en','pt']){
  for(const page of searchPages[lang]){
   page.title=citationWording(page.title,lang);page.text=citationWording(page.text,lang);
   const route=page.route.replace(/^pt\//,''),meta=types.get(route);page.type=meta?.type||(/^concepts\/(?!index|map)/.test(route)?'concept':/\/lessons?\//.test(route)?'lesson':'resource');
   if(meta)page.course=meta.course;
   page.ga=[...new Set([...((page.title+' '+page.text).matchAll(/\bGA\s*[:.-]?\s*(\d{1,3})(?!\d)/gi))].map(m=>Number(m[1])))].sort((a,b)=>a-b);
  }
  const c=courses.find(c=>c.id==='documentary');
  for(const l of c.lessons)searchPages[lang].push({route:(lang==='pt'?'pt/':'')+l.route,title:l[lang],text:c[lang],type:'lesson',course:c.id,ga:[]});
  fs.writeFileSync(path.join(root,'search-index-'+lang+'.json'),JSON.stringify(searchPages[lang]));
  const ga={};for(const page of searchPages[lang])for(const n of page.ga)(ga[n]??=[]).push({route:page.route,title:page.title,type:page.type});
  fs.writeFileSync(path.join(root,'ga-index-'+lang+'.json'),JSON.stringify(ga));
 }
 console.log('Academy interface and search: '+routes.length+' pages.');
}

if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname)applyAcademyPolish();
