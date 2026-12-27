import fs from 'node:fs';
import path from 'node:path';
import {esc,wholeElement} from './learning-html.mjs';
import {conceptPlatformRoutes,isConceptPlatformOwned} from './concept-platform-owned.mjs';
import {platformNav,platformSupportNav,platformArea} from './platform-architecture.mjs';
import {isIntroductionOwned} from './link-constitution.mjs';
import {isPracticalThinkingOwned,partSlugs} from './practical-thinking-owned.mjs';
import {isBiodynamicOwned,biodynamicLessonIds,biodynamicStudyId} from './biodynamic-owned.mjs';
import {biodynamicCourseData} from './biodynamic-course-data.mjs';
import {thoughtInventory} from '../content/practical-thinking-revised.mjs';
import {higherWorlds} from '../content/higher-worlds.mjs';
import {freedomConnections} from '../content/philosophy-of-freedom-connections.mjs';
import {additions} from '../content/philosophy-of-freedom-additions.mjs';
import {lukeLessons,lukeSources} from '../content/according-to-luke.mjs';
import {lukeConnections} from '../content/according-to-luke-connections.mjs';
import {colourLessons,colourSources} from '../content/colour.mjs';
import {colourConnections} from '../content/colour-connections.mjs';
import {temperamentsLessons,temperamentsSource,temperamentsConnections} from '../content/temperaments.mjs';
import {understandLessons,understandSource,understandConnections} from '../content/understand-temperament.mjs';
import {selfLessons,selfSource,selfConnections} from '../content/encountering-the-self.mjs';
import {mysteryLessons,mysterySource} from '../content/mystery-temperaments.mjs';
import {freedomConsolidated as freedomLessons} from '../content/philosophy-of-freedom-consolidated.mjs';
import {temperamentCourse} from '../content/temperament-course.mjs';
import {mythsLessons} from '../content/ancient-myths.mjs';
import {waldorfRoutes} from './waldorf-content.mjs';
const docsOption = process.argv.indexOf('--docs-dir');
if (docsOption >= 0 && !process.argv[docsOption+1]) throw new Error('--docs-dir requires a docs directory.');
const root = path.resolve(docsOption >= 0 ? process.argv[docsOption+1] : 'docs');
const files = fs.readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.html'));
const catalogue=JSON.parse(fs.readFileSync('content/learning-system-catalogue.json','utf8'));
const researchMap=JSON.parse(fs.readFileSync('content/learning-system-research-map.json','utf8'));
const beginnerSources=JSON.parse(fs.readFileSync('content/learning-system-sources.json','utf8'));
const introductionCourse=fs.existsSync('content/introduction-anthroposophy-course.json')?JSON.parse(fs.readFileSync('content/introduction-anthroposophy-course.json','utf8')):null;
const introductionSourceMap=introductionCourse?JSON.parse(fs.readFileSync('content/introduction-anthroposophy-source-map.json','utf8')):null;
const errors = [];
const platformRoutes = conceptPlatformRoutes();
const nativeBiodynamicFiles = files.filter(relative=>isBiodynamicOwned(relative,fs.readFileSync(path.join(root,relative),'utf8')));
let nativeBiodynamicData = null;
if (nativeBiodynamicFiles.length) {
 try { nativeBiodynamicData = biodynamicCourseData(); }
 catch (error) { errors.push('Native biodynamics course data: '+error.message); }
}
const guidedTheosophy=(relative,html)=>/^(?:pt\/)?(?:lessons\/\d{2}\.html|(?:read\/)?theosophy\/)/.test(relative.replaceAll('\\','/'))&&html.includes('data-theosophy-owned="true"');
function checkPlatformNavigation(relative,file,html) {
 const route=relative.replaceAll('\\','/'),lang=route.startsWith('pt/')?'pt':'en',logical='docs/'+route;
 const primary=[...html.matchAll(/<nav\b[^>]*\bdata-platform-nav(?:\s|=|>)[^>]*>/g)];
 const system=[...html.matchAll(/<nav\b[^>]*\bclass="[^"]*\bsystem-nav\b[^"]*"[^>]*>/g)];
 const support=[...html.matchAll(/<nav\b[^>]*\bdata-platform-support(?:\s|=|>)[^>]*>/g)];
 if(primary.length!==1||system.length!==1)errors.push(`${relative}: expected one four-area primary navigation`);
 if(support.length!==1)errors.push(`${relative}: expected one supporting navigation`);
 try {
  if(primary.length===1&&wholeElement(html.slice(primary[0].index),primary[0][0])!==platformNav(logical,lang,platformArea(route,html)))errors.push(`${relative}: incorrect primary destinations or current area`);
  if(support.length===1){
   if(wholeElement(html.slice(support[0].index),support[0][0])!==platformSupportNav(logical,lang))errors.push(`${relative}: incorrect supporting destinations`);
   const footer=html.lastIndexOf('<footer',support[0].index),end=footer<0?-1:html.indexOf('</footer>',footer);
   if(footer<0||end<support[0].index)errors.push(`${relative}: supporting navigation must be in the footer`);
  }
 } catch(error) { errors.push(`${relative}: invalid platform navigation: ${error.message}`); }
}
for (const relative of files) {
 const file = path.join(root,relative), html = fs.readFileSync(file,'utf8');
 const normalized=relative.replaceAll('\\','/'),platformOwned=isConceptPlatformOwned(normalized,html);
 if(html.includes('data-concept-platform-owned="true"')&&!platformOwned)errors.push(`${relative}: conceptual ownership outside exact route manifest`);
 // Count legacy answer disclosures separately from optional teaching/source sections.
 const answerDetails=(html.match(/<details(?! class="(?:guided-|course-source-study|batch-clarity-answer|batch-retained-depth|clarity-further-study))\b/g)||[]).length;
 const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
 if(new Set(ids).size!==ids.length) errors.push(`${relative}: duplicate id`);
 if((html.match(/<h1\b/g)||[]).length!==1) errors.push(`${relative}: expected one h1`);
 if(!html.includes('data-research-note-body')&&/Awaiting source|Aguardando material|Future subject lessons/.test(html)) errors.push(`${relative}: stale placeholder`);
 for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  const href=match[1];
  if(/^(https?:|data:|mailto:)/.test(href)) continue;
  const [resource,anchor]=href.split('#'),name=resource.split('?')[0];
  let target=name?path.resolve(path.dirname(file),name):file;
  if(!target.startsWith(root+path.sep)&&target!==root) {errors.push(`${relative}: link escapes docs ${href}`);continue;}
  if(fs.existsSync(target)&&fs.statSync(target).isDirectory()) target=path.join(target,'index.html');
  if(!fs.existsSync(target)) {errors.push(`${relative}: missing ${href}`);continue;}
  if(anchor&&!(target.endsWith(path.join('learn','steiner-documentary','index.html'))&&/^\/(?:$|lessons$|voices$|workbook$|resources$|lesson\/(?:[1-9]|1[0-2])$|source\/(?:[1-9]|[1-3][0-9]|4[0-3])$)/.test(anchor))&&!fs.readFileSync(target,'utf8').includes(`id="${anchor}"`)) errors.push(`${relative}: missing anchor ${href}`);
 }
 checkPlatformNavigation(relative,file,html);
 if(/^(?:pt\/)?start-now\//.test(normalized)){
  const pt=normalized.startsWith('pt/'),expected=pt?'pt-BR':'en';
  if(!html.includes(`<html lang="${expected}">`))errors.push(`${relative}: wrong Start Now language`);
  const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
  const partner=path.join(root,pt?normalized.slice(3):'pt/'+normalized);
  if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: wrong Start Now language partner`);
  if(normalized.includes('/lessons/')&&(!html.includes('data-start-now-lesson=')||!html.includes('class="sn-example"')||!html.includes('class="sn-answer"')))errors.push(`${relative}: incomplete owned Start Now teaching`);
  continue;
 }
 if(platformOwned){
  const lang=normalized.startsWith('pt/')?'pt':'en',partner=path.join(root,lang==='pt'?normalized.slice(3):'pt/'+normalized);
  if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong conceptual page language`);
  const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
  if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect conceptual language partner`);
  if(/Starting in|capture-software|C:\\Users\\|sediment:\/\/|\/workspace\/attachments\//.test(html))errors.push(`${relative}: private conceptual source noise leaked`);
  // The new manifest owns its teaching layout. Shared shell/link checks above
  // still run; source-ordered courses retain all of their checks below.
  continue;
 }
 if(relative.includes('lessons')&&!/(?:^|[\\/])learn[\\/]/.test(relative)) {
  // Foodwise has optional explanation reveals, rather than the legacy scored worksheet layout.
  if(/^(?:pt\/)?foodwise\/lessons\/\d{2}\.html$/.test(normalized)){
   const lang=normalized.startsWith('pt/')?'pt':'en',id=Number(path.basename(file,'.html'));
   const data=JSON.parse(fs.readFileSync('content/foodwise/course.json','utf8')),lesson=data.lessons.find(l=>l.id===id);
   if(!lesson||!html.includes(`<h1>${esc(lesson.title[lang])}</h1>`))errors.push(`${relative}: missing Foodwise lesson title`);
   const partner=path.join(root,lang==='pt'?'':'pt','foodwise','lessons',path.basename(file));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect Foodwise language partner`);
   if(!html.includes('<details>')||!html.includes('<summary>'))errors.push(`${relative}: missing optional Foodwise explanation`);
   if(/sediment:\/\/|\/workspace\/attachments\//.test(html))errors.push(`${relative}: private Foodwise source locator leaked`);
   continue;
  }

  if(isBiodynamicOwned(relative,html)&&/\/lessons\/\d{2}\.html$/.test(relative.replaceAll('\\','/'))){
   const lang=relative.replaceAll('\\','/').startsWith('pt/')?'pt':'en',id=Number(path.basename(relative,'.html'));
   const lesson=nativeBiodynamicData?.lessons.find(l=>l.id===id),title=lesson?.[lang==='pt'?'titlePt':'titleEn'];
   if(!lesson||!html.includes(`<h1>${esc(title)}</h1>`))errors.push(`${relative}: missing native Biodynamic lesson or actual title`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong native Biodynamic language`);
   const partner=path.join(root,lang==='pt'?'':'pt','biodynamics','lessons',path.basename(relative)),alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect native Biodynamic language partner`);
   const source=html.indexOf('data-biodynamic-source'),proposal=html.indexOf('class="bio-proposal"');
   if(source<0||proposal<=source)errors.push(`${relative}: native Biodynamic source must precede its explanation`);
   if(!html.includes('Agriculture Course — GA 327')||!html.includes(esc(nativeBiodynamicData?.course.canonical.title||'')))errors.push(`${relative}: missing native Biodynamic source title`);
   if(lesson?.source&&!html.includes(esc(lesson.source[lang==='pt'?'quotePt':'quoteEn'])))errors.push(`${relative}: native Biodynamic canonical excerpt missing`);
   if(!html.includes(`data-study-id="${biodynamicStudyId(id)}"`))errors.push(`${relative}: incorrect native Biodynamic notebook identity`);
   if(/Starting in|capture-software|C:\\Users\\|sediment:\/\/|\/workspace\/attachments\//.test(html))errors.push(`${relative}: private Biodynamic source noise leaked`);
   continue;
  }
  if(isPracticalThinkingOwned(relative,html)&&/\/lessons\/\d{2}\.html$/.test(relative.replaceAll('\\','/'))){
   const lang=relative.startsWith('pt/')?'pt':'en',id=Number(path.basename(relative,'.html'));
   const lesson=thoughtInventory.find(l=>l.routeId===id),title=lesson?.[lang]?.title;
   if(!lesson||!html.includes(esc(title)))errors.push(`${relative}: missing revised Practical lesson or title`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong Practical language`);
   const partner=path.join(root,lang==='pt'?'':'pt','practical-thinking','lessons',path.basename(relative)),alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect Practical language partner`);
   const source=html.indexOf('data-thought-source'),application=html.indexOf('data-thought-application'),practice=html.indexOf('data-thought-practice');
   if(source<0||application<=source||practice<=application)errors.push(`${relative}: source-first Practical sequence missing`);
   if(/Starting in|capture-software|C:\\Users\\|sediment:\/\/|\/workspace\/attachments\//.test(html))errors.push(`${relative}: private Practical source noise leaked`);
   continue;
  }
  if(isIntroductionOwned(relative,html)&&/\/lessons\/\d{2}\.html$/.test(relative.replaceAll('\\','/'))){
   const lang=relative.startsWith('pt/')?'pt':'en',id=Number(path.basename(relative,'.html'));
   const lesson=introductionSourceMap?.lessons.find(l=>l.id===id),title=lesson?.[lang==='pt'?'titlePt':'titleEn'];
   if(!introductionCourse?.availableLessonIds.includes(id)||!lesson||!html.includes(esc(title)))errors.push(`${relative}: unavailable Introduction lesson or missing title`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong Introduction language`);
   const partner=path.join(root,lang==='pt'?'':'pt','introduction-to-anthroposophy','lessons',path.basename(relative)),alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect Introduction language partner`);
   if(/Starting in|capture-software|C:\\Users\\|sediment:\/\/|\/workspace\/attachments\//.test(html))errors.push(`${relative}: private Introduction source noise leaked`);
   continue;
  }
  if(guidedTheosophy(relative,html)){
   const lang=relative.startsWith('pt/')?'pt':'en',course=catalogue.courses.find(c=>c.route==='theosophy');
   const lesson=course?.lessons.find(l=>l.id===Number(path.basename(relative,'.html'))),title=lesson?.[lang==='pt'?'titlePt':'titleEn'];
   if(!lesson||!html.includes(esc(title)))errors.push(`${relative}: missing guided Theosophy reading or title`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong Theosophy reading language`);
   const partner=path.join(root,lang==='pt'?'':'pt','lessons',path.basename(relative)),alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect guided Theosophy language partner`);
   if(/Starting in|capture-software|C:\\Users\\|sediment:\/\//.test(html))errors.push(`${relative}: private source capture noise leaked`);
   continue;
  }
  const sourceRoute=relative.match(/(?:^|[\\/])(what-is-biodynamics|toward-threefold-society|agriculture)[\\/]/)?.[1];
  if(sourceRoute) {
   const lang=relative.startsWith('pt')?'pt':'en',course=catalogue.courses.find(c=>c.route===sourceRoute);
   const lesson=course?.lessons.find(l=>l.id===Number(path.basename(relative,'.html'))),title=lesson?.[lang==='pt'?'titlePt':'titleEn'];
   if(!lesson||!html.includes(esc(title)))errors.push(`${relative}: missing source reading or title`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong source reading language`);
   const partner=path.join(root,lang==='pt'?'':'pt',sourceRoute,'lessons',path.basename(relative));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect source reading language partner`);
   if(/Starting in|capture-software|C:\\Users\\|sediment:\/\//.test(html))errors.push(`${relative}: private source capture noise leaked`);
   continue;
  }
  if(relative.includes('ancient-myths')) {
   const lang=relative.startsWith('pt')?'pt':'en',l=mythsLessons[Number(path.basename(relative,'.html'))];
   if(!l||!html.includes(l[lang].title)||answerDetails!==3||!html.includes(l.url)||!html.includes(l.span))errors.push(`${relative}: incomplete myth lesson or reading reference`);
   continue;
  }
  if(relative.includes('understanding-temperaments')) {
   const lang=relative.startsWith('pt')?'pt':'en',lessons=temperamentCourse;
   const l=lessons[Number(path.basename(relative,'.html'))],v=l?.[lang];
   if(!v||!html.includes(v.title)||answerDetails!==v.checks.length+1)errors.push(`${relative}: incomplete practice lesson`);
   for(const field of ['session1','session2','session3'])if(!html.includes(`data-note-field="${field}"`))errors.push(`${relative}: missing journal field ${field}`);
   continue;
  }
  if(!html.includes('class="worked-example"')||!html.includes('class="takeaway"')) errors.push(`${relative}: missing worked example or takeaway`);
  if(relative.includes('mystery-temperaments')) {
   const lang=relative.startsWith('pt')?'pt':'en',lesson=mysteryLessons.find(l=>l.id===Number(path.basename(relative,'.html')));
   if(!lesson||!html.includes(lesson[lang].title)||answerDetails!==4)errors.push(`${relative}: incomplete Mystery lesson`);
   if(!html.includes(mysterySource)||!html.includes(lesson?.span))errors.push(`${relative}: missing Mystery source assignment`);
   const partner=path.join(root,lang==='pt'?'':'pt','mystery-temperaments','lessons',path.basename(relative));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect Mystery language partner`);
   continue;
  }
  if(relative.includes('encountering-the-self')) {
   const lang=relative.startsWith('pt')?'pt':'en',lesson=selfLessons.find(l=>l.id===Number(path.basename(relative,'.html')));
   if(!lesson||!html.includes(lesson[lang].title)||answerDetails!==4)errors.push(`${relative}: incomplete Koepke lesson`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong Koepke language`);
   if(!html.includes('How to assess your response')&&!html.includes('Como avaliar sua resposta'))errors.push(`${relative}: missing Koepke rubric`);
   if(!html.includes(selfSource))errors.push(`${relative}: missing dated primary source`);
   const partner=path.join(root,lang==='pt'?'':'pt','encountering-the-self','lessons',path.basename(relative));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect language partner`);
   if(/Starting in|capture-software|C:\\Users\\|Encountering the self\.md/.test(html))errors.push(`${relative}: source capture noise leaked`);
   continue;
  }
  if(relative.includes('understand-temperament')) {
   const lang=relative.startsWith('pt')?'pt':'en',lesson=understandLessons.find(l=>l.id===Number(path.basename(relative,'.html')));
   if(!lesson||!html.includes(lesson[lang].title)||answerDetails!==4)errors.push(`${relative}: incomplete Childs lesson`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong Childs language`);
   if(!html.includes('How to assess your response')&&!html.includes('Como avaliar sua resposta'))errors.push(`${relative}: missing Childs rubric`);
   if(!html.includes(understandSource))errors.push(`${relative}: missing dated primary source`);
   const partner=path.join(root,lang==='pt'?'':'pt','understand-temperament','lessons',path.basename(relative));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect language partner`);
   if(/Starting in|capture-software|C:\\Users\\|Understand your temperament\.md/.test(html))errors.push(`${relative}: source capture noise leaked`);
   continue;
  }
  if(relative.includes('temperaments')) {
   const lang=relative.startsWith('pt')?'pt':'en',lesson=temperamentsLessons.find(l=>l.id===Number(path.basename(relative,'.html')));
   if(!lesson||!html.includes(lesson[lang].title)||answerDetails!==4)errors.push(`${relative}: incomplete GA 57 lesson`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong GA 57 language`);
   if(!html.includes('How to assess your response')&&!html.includes('Como avaliar sua resposta'))errors.push(`${relative}: missing GA 57 rubric`);
   if(!html.includes(temperamentsSource))errors.push(`${relative}: missing dated primary source`);
   const partner=path.join(root,lang==='pt'?'':'pt','temperaments','lessons',path.basename(relative));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect language partner`);
   if(/Starting in|capture-software|C:\\Users\\|The Four Temperaments\.md/.test(html))errors.push(`${relative}: source capture noise leaked`);
   continue;
  }
  if(relative.includes('colour')) {
   const lang=relative.startsWith('pt')?'pt':'en',lesson=colourLessons.find(l=>l.id===Number(path.basename(relative,'.html')));
   if(!lesson||!html.includes(lesson[lang].title)||answerDetails!==4)errors.push(`${relative}: incomplete GA 291 lesson`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong GA 291 language`);
   if(!html.includes('How to assess your response')&&!html.includes('Como avaliar sua resposta'))errors.push(`${relative}: missing GA 291 rubric`);
   if(lesson?.lecture&&!html.includes(colourSources[lesson.lecture-1].url))errors.push(`${relative}: missing dated primary source`);
   const partner=path.join(root,lang==='pt'?'':'pt','colour','lessons',path.basename(relative));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect language partner`);
   if(/Starting in|capture-software|C:\\Users\\|Colour \(2\)\.md/.test(html))errors.push(`${relative}: source capture noise leaked`);
   continue;
  }
  if(relative.includes('according-to-luke')) {
   const lang=relative.startsWith('pt')?'pt':'en',lesson=lukeLessons.find(l=>l.id===Number(path.basename(relative,'.html')));
   if(!lesson||!html.includes(lesson[lang].title)||answerDetails!==4)errors.push(`${relative}: incomplete GA 114 lesson`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong GA 114 language`);
   if(!html.includes('How to assess your response')&&!html.includes('Como avaliar sua resposta'))errors.push(`${relative}: missing GA 114 rubric`);
   if(lesson?.lecture&&!html.includes(lukeSources[lesson.lecture-1].url))errors.push(`${relative}: missing dated primary source`);
   const partner=path.join(root,lang==='pt'?'':'pt','according-to-luke','lessons',path.basename(relative));
   const alternate=html.match(/<link rel="alternate"[^>]*href="([^"]+)"/);
   if(!alternate||path.resolve(path.dirname(file),alternate[1])!==partner)errors.push(`${relative}: incorrect language partner`);
   if(/Starting in|capture-software|C:\\Users\\|According to Luke \(1\)\.md/.test(html))errors.push(`${relative}: source capture noise leaked`);
   continue;
  }
  if(relative.includes('philosophy-of-freedom')) {
   const lang=relative.startsWith('pt')?'pt':'en';
   const lesson=freedomLessons.find(l=>l.id===Number(path.basename(relative,'.html')));
   if(!lesson||!html.includes(esc(lesson[lang].title))||(html.match(/class="knowledge-check"/g)||[]).length!==lesson[lang].checks.length||(html.match(/class="deeper-check"/g)||[]).length!==lesson[lang].deeper.checks.length) errors.push(`${relative}: missing lesson or introductory/deeper answers`);
   if(!html.includes(`<html lang="${lang==='pt'?'pt-BR':'en'}">`))errors.push(`${relative}: wrong language`);
   if(/For both drafts|Assess both drafts|student draft|Visual plan and/.test(html))errors.push(`${relative}: editorial notes leaked`);
   continue;
  }
  const intro=!relative.includes('higher-worlds') && path.basename(relative)==='00.html';
  const thinkingLesson=!relative.includes('higher-worlds') && path.basename(relative)==='18.html';
  const expectedDetails=relative.includes('higher-worlds')?4:intro?6:thinkingLesson?3:2;
  if(thinkingLesson && (!html.includes('class="inquiry-diagrams thinking-review"') || !html.includes('((3 × 3) + 1) ÷ 2') || !html.includes('10 ÷ 2 = 5'))) errors.push(`${relative}: missing thinking exercise or explicit arithmetic grouping`);
  if(answerDetails!==expectedDetails) errors.push(`${relative}: incorrect number of answer, rubric or inquiry controls`);
  if(!html.includes('How to assess your response')&&!html.includes('Como avaliar sua resposta')) errors.push(`${relative}: missing rubric`);
  if(intro && (!html.includes('class="question-pair"')||!html.includes('class="inquiry-steps"')||(html.match(/<details open>/g)||[]).length!==1)) errors.push(`${relative}: incomplete introductory diagrams`);
  const expected=relative.startsWith('pt')?'pt-BR':'en';
  if(!html.includes(`<html lang="${expected}">`)) errors.push(`${relative}: language mismatch`);
 }
}
if(nativeBiodynamicData){
 for(const prefix of ['', 'pt/']){
  const lessonRoutes=nativeBiodynamicFiles.filter(f=>new RegExp(`^${prefix}biodynamics/lessons/\\d{2}\\.html$`).test(f.replaceAll('\\','/')));
  if(lessonRoutes.length!==24)errors.push(`${prefix}biodynamics: expected exactly 24 owned native lessons`);
  for(const id of biodynamicLessonIds){
   const relative=prefix+'biodynamics/lessons/'+String(id).padStart(2,'0')+'.html';
   if(!lessonRoutes.includes(relative))errors.push('Missing owned native lesson '+relative);
  }
 }
 // Native courses share the same four-area/footer contract checked for every
 // page above; their source, notebook and exact lesson inventory remain checked.
}
for(const [course,entries] of Object.entries(freedomConnections)) for(const [id,entry] of Object.entries(entries)) {
 for(const [lang,index] of [['en',2],['pt',3]]) {
  const relative=`${lang==='pt'?'pt/':''}${course==='higherWorlds'?'higher-worlds/':''}lessons/${String(id).padStart(2,'0')}.html`;
  const html=fs.readFileSync(path.join(root,relative),'utf8');
  if(course==='theosophy'&&guidedTheosophy(relative,html)){
   if(!entry[index])errors.push(`${relative}: retained GA 4 comparison data missing`);
   continue;
  }
  if(!entry[index]||!html.includes(entry[index])||!html.includes('freedom-source')) errors.push(`${relative}: missing bilingual GA 4 explanation or source`);
 }
}
for(let i=0;i<=22;i++) for(const prefix of ['lessons','pt/lessons']) {
 if(!fs.existsSync(path.join(root,prefix,String(i).padStart(2,'0')+'.html'))) errors.push(`Missing lesson ${prefix}/${i}`);
}
for(let i=0;i<=18;i++) for(const prefix of ['higher-worlds/lessons','pt/higher-worlds/lessons']) {
 if(!fs.existsSync(path.join(root,prefix,String(i).padStart(2,'0')+'.html'))) errors.push(`Missing Course 2 lesson ${prefix}/${i}`);
}
for(const lang of ['en','pt']) for(const l of higherWorlds) {
 const v=l[lang];
 if(!v || v.length!==9 || v[2].length<3 || v[6].length!==3 || v[8].length<2) errors.push(`Incomplete Course 2 content: ${lang}/${l.id}`);
 if(!Number.isInteger(l.bridge)||l.bridge<0||l.bridge>22) errors.push(`Invalid Course 1 reference: ${l.id}`);
}
if(higherWorlds.length!==19 || new Set(higherWorlds.map(l=>l.id)).size!==19) errors.push('Expected 19 distinct Course 2 lessons');
for(let id=0;id<=20;id++)for(const prefix of ['philosophy-of-freedom','pt/philosophy-of-freedom'])if(!fs.existsSync(path.join(root,prefix,'lessons',String(id).padStart(2,'0')+'.html')))errors.push(`Missing GA 4 ${prefix}/${id}`);
if(freedomLessons.length!==22||new Set(freedomLessons.map(l=>l.id)).size!==22)errors.push('Expected 22 GA 4 pages: 16 core lessons and 6 optional practices');
if(lukeLessons.length!==12||new Set(lukeLessons.map(l=>l.id)).size!==12)errors.push('Expected 12 distinct GA 114 lessons');
if(lukeLessons.filter(l=>l.lecture).map(l=>l.lecture).join(',')!=='1,2,3,4,5,6,7,8,9,10')errors.push('GA 114 must cover ten lectures in order');
for(const prefix of ['','pt/']){
 const home=fs.readFileSync(path.join(root,prefix,'books','index.html'),'utf8');
 if(isConceptPlatformOwned(prefix+'books/index.html',home)?(home.match(/href="\.\.\/according-to-luke\/index\.html"/g)||[]).length!==1:(home.match(/<!-- luke-card:start -->/g)||[]).length!==1)errors.push(`${prefix}books/index.html: expected one GA 114 course entry`);
 for(let id=0;id<=11;id++)if(!fs.existsSync(path.join(root,prefix,'according-to-luke','lessons',String(id).padStart(2,'0')+'.html')))errors.push(`Missing GA 114 ${prefix}${id}`);
 for(const c of lukeConnections){
  const html=fs.readFileSync(path.join(root,prefix,c.target),'utf8'),v=c[prefix?'pt':'en'];
  if((html.match(/<!-- luke-connection:start -->/g)||[]).length!==1||!html.includes(v[1]))errors.push(`${prefix}${c.target}: missing or repeated GA 114 supplement`);
 }
}

if(colourLessons.length!==14||colourLessons.map(l=>l.id).join(',')!=='0,1,2,3,4,5,6,7,8,9,10,11,12,13')errors.push('Expected fourteen Colour lessons in order');
if(colourLessons.filter(l=>l.lecture).map(l=>l.lecture).join(',')!=='1,2,3,4,5,6,7,8,9,10,11,12')errors.push('Colour must cover twelve lectures');
for(const prefix of ['', 'pt/']){
 const home=fs.readFileSync(path.join(root,prefix,'books','index.html'),'utf8');
 if(isConceptPlatformOwned(prefix+'books/index.html',home)?(home.match(/href="\.\.\/colour\/index\.html"/g)||[]).length!==1:(home.match(/<!-- colour-card:start -->/g)||[]).length!==1)errors.push(prefix+'books/index.html: missing or repeated Colour entry');
 for(const l of colourLessons){
  const p=path.join(root,prefix,'colour','lessons',String(l.id).padStart(2,'0')+'.html');
  if(!fs.existsSync(p)){errors.push('Missing '+p);continue;}
  const h=fs.readFileSync(p,'utf8'),v=l[prefix?'pt':'en'];
  if(!h.includes(v.reading))errors.push(p+': missing reading assignment');
  if([2,4,9,11].includes(l.id)&&!h.includes('class="colour-swatch'))errors.push(p+': missing labelled colour studies');
  if(l.id===8&&(!h.includes('spaceplace.nasa.gov')||!h.includes('nei.nih.gov')))errors.push(p+': missing scientific context sources');
 }
 for(const c of colourConnections){const h=fs.readFileSync(path.join(root,prefix,c.target),'utf8');if(guidedTheosophy(prefix+c.target,h)){if(!c[prefix?'pt':'en']?.[1]||!colourLessons.some(l=>l.id===c.lesson))errors.push(prefix+c.target+': retained Colour comparison data missing');continue;}if((h.match(/<!-- colour-connection:start -->/g)||[]).length!==1||!h.includes(c[prefix?'pt':'en'][1]))errors.push(prefix+c.target+': missing Colour supplement');}
}

if(temperamentsLessons.map(l=>l.id).join(',')!=='0,1,2,3,4,5,6,7,8,9,10')errors.push('Expected eleven Temperaments lessons');
for(const prefix of ['', 'pt/']){
 const home=fs.readFileSync(path.join(root,prefix,'books','index.html'),'utf8');
 if((home.match(/href="\.\.\/temperaments\/index\.html"/g)||[]).length!==1)errors.push(prefix+'index.html: missing or repeated Temperaments card');
 for(const l of temperamentsLessons){
  const p=path.join(root,prefix,'temperaments','lessons',String(l.id).padStart(2,'0')+'.html');
  if(!fs.existsSync(p)){errors.push('Missing '+p);continue;}
  const h=fs.readFileSync(p,'utf8'),v=l[prefix?'pt':'en'];
  if(!h.includes(v.reading))errors.push(p+': missing source assignment');
  if([2,8].includes(l.id)&&!h.includes('class="temperaments-map"'))errors.push(p+': missing comparison table');
 }
 for(const c of temperamentsConnections){const h=fs.readFileSync(path.join(root,prefix,c.target),'utf8').replace(/<a class="constitution-ref"[^>]*>([^<]*)<\/a>/g,'$1');if(guidedTheosophy(prefix+c.target,h)){if(!c[prefix?'pt':'en']?.[1]||!temperamentsLessons.some(l=>l.id===c.lesson))errors.push(prefix+c.target+': retained Temperaments comparison data missing');continue;}if((h.match(/<!-- temperaments-connection:start -->/g)||[]).length!==1||!h.includes(c[prefix?'pt':'en'][1]))errors.push(prefix+c.target+': missing Temperaments supplement');}
}

if(understandLessons.map(l=>l.id).join(',')!=='0,1,2,3,4,5,6,7,8,9,10,11,12')errors.push('Expected thirteen Understand lessons');
if(understandLessons.map(l=>l.section).join(',')!=='orientation,chapter-1,chapter-2,chapter-3,chapter-4,chapter-5,chapter-6,chapter-7,chapter-8,chapter-9,appendix-1,appendix-2,synthesis')errors.push('Incorrect Childs chapter/appendix coverage');
for(const prefix of ['', 'pt/']){
 const home=fs.readFileSync(path.join(root,prefix,'books','index.html'),'utf8');
 if((home.match(/href="\.\.\/understand-temperament\/index\.html"/g)||[]).length!==1)errors.push(prefix+'index.html: missing or repeated Understand card');
 for(const l of understandLessons){
  const p=path.join(root,prefix,'understand-temperament','lessons',String(l.id).padStart(2,'0')+'.html');
  if(!fs.existsSync(p)){errors.push('Missing '+p);continue;}
  const h=fs.readFileSync(p,'utf8'),v=l[prefix?'pt':'en'];
  if(!h.includes(v.reading)||!h.includes('Gilbert Childs'))errors.push(p+': missing source assignment or correct author');
  if(l.id===8&&(h.match(/<th scope="row">/g)||[]).length!==10)errors.push(p+': expected ten pairing prompts');
  if(l.id===9&&!h.includes('medlineplus.gov'))errors.push(p+': missing genetics context');
  if(/GA 57|1909-03-04|Read the parallel 1987/.test(h))errors.push(p+': incorrect inherited source metadata');
 }
 for(const c of understandConnections){const h=fs.readFileSync(path.join(root,prefix,c.target),'utf8');if((h.match(/<!-- understand-connection:start -->/g)||[]).length!==1||!h.includes(c[prefix?'pt':'en'][1]))errors.push(prefix+c.target+': missing Childs supplement');}
}

if(selfLessons.map(l=>l.id).join(',')!=='0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16')errors.push('Expected seventeen Koepke lessons');
if(selfLessons.map(l=>l.section).join(',')!=='orientation,peter,monica,dear-parents,biography,second-seven-years,seven-and-twelve,move-within-house,curriculum,disturbances,incarnation,school-doctor,sapling,moon-nodes,teeth,form-drawing,synthesis')errors.push('Incorrect Koepke section coverage');
for(const prefix of ['', 'pt/']){
 const home=fs.readFileSync(path.join(root,prefix,'books','index.html'),'utf8');
 if(isConceptPlatformOwned(prefix+'books/index.html',home)?(home.match(/href="\.\.\/encountering-the-self\/index\.html"/g)||[]).length!==1:(home.match(/<!-- self-card:start -->/g)||[]).length!==1)errors.push(prefix+'books/index.html: missing or repeated Koepke entry');
 for(const l of selfLessons){
  const p=path.join(root,prefix,'encountering-the-self','lessons',String(l.id).padStart(2,'0')+'.html');
  if(!fs.existsSync(p)){errors.push('Missing '+p);continue;}
  const h=fs.readFileSync(p,'utf8'),v=l[prefix?'pt':'en'];
  if(!h.includes(v.reading)||!h.includes('Hermann Koepke')||!h.includes('Walter Holtzapfel'))errors.push(p+': missing reading or authors');
  if(l.id===2&&!h.includes('nimh.nih.gov'))errors.push(p+': missing current care context');
  if(l.id===11&&!h.includes('ods.od.nih.gov'))errors.push(p+': missing iron context');
  if(l.id===13&&!h.includes('eclipse.gsfc.nasa.gov'))errors.push(p+': missing astronomy context');
  if(l.id===15&&!h.includes('reflection-desc'))errors.push(p+': missing accessible reflection diagram');
  if(/GA 57|1909-03-04|Gilbert Childs ·|1995/.test(h))errors.push(p+': inherited incorrect source metadata');
 }
 for(const c of selfConnections){const h=fs.readFileSync(path.join(root,prefix,c.target),'utf8');if((h.match(/<!-- self-connection:start -->/g)||[]).length!==1||!h.includes(c[prefix?'pt':'en'][1]))errors.push(prefix+c.target+': missing Koepke supplement');}
}
// Derive an exact route inventory from the publication data. Shared English research
// notes are published once; Portuguese indexes link those same documents.
const freedomDetailed=JSON.parse(fs.readFileSync('content/freedom-revision/units.json'));
const expectedRoutes=new Set(['learn/steiner-documentary/index.html','pt/learn/steiner-documentary/index.html']);
const {lessons:esotericSocialLessons}=await import('../content/esoteric-social/course.mjs');
for(const route of ['index.html','concepts.html','workbook.html','teaching.html','sources.html','print.html',...esotericSocialLessons.map(l=>'lessons/'+String(l.id).padStart(2,'0')+'.html')])expectedRoutes.add('learn/esoteric-social/'+route);
expectedRoutes.add('pt/learn/esoteric-social/index.html');
for(const prefix of ['', 'pt/'])for(const route of ['coverage.html','sources.html','glossary.html','workbook.html','print.html',...freedomDetailed.map(l=>'studies/'+String(l.id).padStart(2,'0')+'.html')])expectedRoutes.add(prefix+'philosophy-of-freedom/'+route);
const {chapters:startNowChapters,lessons:startNowLessons}=await import('../content/start-now/course.mjs');
for(const prefix of ['', 'pt/'])for(const route of ['index.html',...startNowChapters.map(c=>'chapters/'+c.id+'.html'),...startNowLessons.map(l=>'lessons/'+l.id+'.html')])expectedRoutes.add(prefix+'start-now/'+route);
const preparationPractice=JSON.parse(fs.readFileSync('content/preparation-practice.json','utf8'));
for(const prefix of ['', 'pt/'])for(const page of preparationPractice.pages)expectedRoutes.add(prefix+'what-is-biodynamics/practical/'+page.id+'.html');
const phasesLessons=JSON.parse(fs.readFileSync('content/phases/course.json'));
for(const prefix of ['', 'pt/'])for(const route of ['index.html','coverage.html','workbook.html','glossary.html','sources.html','print.html',...phasesLessons.map(l=>'lessons/'+String(l.id).padStart(2,'0')+'.html')])expectedRoutes.add(prefix+'learn/phases/'+route);
const {courseRoutes:beesCourseRoutes}=await import('../content/bees/course.mjs');
for(const route of beesCourseRoutes)expectedRoutes.add(route);
const {courseRoutes:esotericChristianityRoutes}=await import('../content/esoteric-christianity/course.mjs');
for(const route of esotericChristianityRoutes)expectedRoutes.add(route);
const foodwise=JSON.parse(fs.readFileSync('content/foodwise/course.json','utf8'));
for(const prefix of ['', 'pt/'])for(const route of ['index.html','sources.html','glossary.html','ingredients/index.html','kitchen/index.html',...foodwise.modules.map(m=>'modules/'+m.slug+'.html'),...foodwise.lessons.map(l=>'lessons/'+String(l.id).padStart(2,'0')+'.html'),...foodwise.ingredients.map(i=>'ingredients/'+i.slug+'.html'),...foodwise.recipes.map(r=>'kitchen/'+r.slug+'.html')])expectedRoutes.add(prefix+'foodwise/'+route);

// Nutrition has eighteen teaching counterparts and translated support routes.
const nutritionCourse=JSON.parse(fs.readFileSync('content/nutrition/course.json','utf8'));
for(const prefix of ['', 'pt/'])for(const route of ['index.html','print.html','first-readings.html','sources.html',...Array.from({length:nutritionCourse.lessons.length+2},(_,i)=>String(i).padStart(2,'0')+'.html')])expectedRoutes.add(prefix+'nutrition/'+route);
expectedRoutes.add('nutrition/teacher-plans.html');
for(const route of platformRoutes)expectedRoutes.add(route);
for(const prefix of ['', 'pt/']){
 expectedRoutes.add(prefix+'read/theosophy/index.html');
 for(const route of ['index.html','books/index.html','learn/index.html','themes/index.html','research/index.html','reference/human-constitution.html'])expectedRoutes.add(prefix+route);
 for(const source of beginnerSources)expectedRoutes.add(prefix+'learn/lessons/'+String(source.id).padStart(2,'0')+'.html');
 for(const course of catalogue.courses){
  expectedRoutes.add(prefix+course.route+'/index.html');
  if(course.route==='theosophy')expectedRoutes.add(prefix+'theosophy/source-notes.html');
  for(const lesson of course.lessons)expectedRoutes.add(lesson[prefix?'pathPt':'pathEn'].replace(/^docs[\\/]/,''));
  if(course.route==='practical-thinking'){
   for(const route of ['tools.html','source-notes.html',...partSlugs.map(slug=>'parts/'+slug+'.html')])expectedRoutes.add(prefix+'practical-thinking/'+route);
   continue;
  }
  for(const part of course.parts)for(const group of part.groups)if(group.lessonIds.length>1||group.sourceChapterNumber)expectedRoutes.add(prefix+course.route+'/chapters/'+part.id+'-'+group.id+'.html');
 }
}
for(const document of researchMap.documents)expectedRoutes.add('research/notes/'+document.id+'.html');
if(introductionCourse)for(const prefix of ['', 'pt/']){
 for(const route of ['index.html','source-notes.html'])expectedRoutes.add(prefix+'introduction-to-anthroposophy/'+route);
 for(const part of introductionCourse.parts)expectedRoutes.add(prefix+'introduction-to-anthroposophy/parts/'+part.slug+'.html');
 for(const id of introductionCourse.availableLessonIds)expectedRoutes.add(prefix+'introduction-to-anthroposophy/lessons/'+String(id).padStart(2,'0')+'.html');
}
if(nativeBiodynamicData)for(const prefix of ['', 'pt/']){
 const nativeRoutes=[
  'index.html','sources.html','background.html','practice/index.html',
  ...nativeBiodynamicData.parts.map(part=>'parts/'+part.slug+'.html'),
  ...biodynamicLessonIds.map(id=>'lessons/'+String(id).padStart(2,'0')+'.html')
 ];
 for(const route of nativeRoutes){
  const relative=prefix+'biodynamics/'+route,file=path.join(root,relative);
  expectedRoutes.add(relative);
  if(fs.existsSync(file)&&!isBiodynamicOwned(relative,fs.readFileSync(file,'utf8')))errors.push(`${relative}: native course ownership missing`);
 }
}
for(const route of waldorfRoutes())for(const prefix of ['', 'pt/'])expectedRoutes.add(prefix+route);
// The family guide is a course supplement, outside the original topic inventory.
for(const prefix of ['', 'pt/'])expectedRoutes.add(prefix+'learn/waldorf/family-guide.html');
for(const prefix of ['', 'pt/'])for(const route of ['learn/pathways.html','study/index.html','concepts/map.html','reference/ga-index.html'])expectedRoutes.add(prefix+route);
const courseFiles=files.filter(f=>f!=='learning-review.html').map(f=>f.replaceAll(path.sep,'/'));
if(courseFiles.length!==expectedRoutes.size)errors.push(`Expected ${expectedRoutes.size} learning, book, chapter, research and reference HTML pages, got ${courseFiles.length}`);
const actualRoutes=new Set(courseFiles);
for(const route of expectedRoutes)if(!actualRoutes.has(route))errors.push('Missing published route '+route);
for(const route of actualRoutes)if(!expectedRoutes.has(route))errors.push('Unexpected published route '+route);
for(const route of platformRoutes)if(actualRoutes.has(route)&&!isConceptPlatformOwned(route,fs.readFileSync(path.join(root,route),'utf8')))errors.push('Missing conceptual ownership '+route);
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log(`Passed: ${files.length} pages, local links and anchors, bilingual courses and source companions, headings, examples, answers, and rubrics.`);
