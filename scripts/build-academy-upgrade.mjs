// Incremental build on the already published docs tree: preserves canonical lesson bytes.
import fs from 'node:fs';
import {buildAcademyLearning,plain} from './build-academy-learning.mjs';
import {applyCitationWording} from './citation-wording.mjs';
const {courses}=buildAcademyLearning();
for(const a of ['platform-polish.js','platform-polish.css','course-workspace.js','academy-learning.js'])fs.copyFileSync('scripts/assets/'+a,'docs/'+a);
for(const lang of ['en','pt']){
 const rows=JSON.parse(fs.readFileSync('docs/search-index-'+lang+'.json','utf8')),types=new Map();
 for(const c of courses){types.set(c.home,'course');for(const l of c.lessons)types.set(l.route,'lesson');}
 const ga={};
 for(const page of rows){
  const route=page.route.replace(/^pt\//,''),type=types.get(route)||(/^concepts\/(?!index|map)/.test(route)?'concept':/\/lessons?\//.test(route)?'lesson':'resource');
  for(const n of new Set([...((page.title+' '+page.text).matchAll(/\bGA\s*[:.-]?\s*(\d{1,3})(?!\d)/gi))].map(m=>Number(m[1]))))(ga[n]??=[]).push({route:page.route,title:page.title,type});
 }
 fs.writeFileSync('docs/ga-index-'+lang+'.json',JSON.stringify(ga));
}
// Force fresh catalogue JS for the four compact catalogue pages only.
for(const route of ['learn/index.html','pt/learn/index.html','books/index.html','pt/books/index.html']){
 const file='docs/'+route;
 fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/course-workspace\.js\?v=[^"']+/g,'course-workspace.js?v=academy-20261227'));
}
applyCitationWording();
console.log('Incremental build: '+courses.length+' study routes; native course content and full-text indices retained.');
