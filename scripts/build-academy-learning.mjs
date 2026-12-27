import fs from 'node:fs';
import path from 'node:path';
import {workspaceCourses} from './course-workspace-data.mjs';
import {pathways} from './academy-pathways.mjs';
import {esc} from './learning-html.mjs';
import {platformNav,platformSupportNav,platformArea} from './platform-architecture.mjs';
const root='docs';
const read=r=>fs.readFileSync(path.join(root,r),'utf8');
const exists=r=>fs.existsSync(path.join(root,r));
export const plain=s=>String(s||'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '})[m]).replace(/\s+/g,' ').trim();
const attr=(html,id)=>html.match(new RegExp(id+'="([^"]+)"'))?.[1]?.replace(/&quot;/g,'"').replace(/&amp;/g,'&');
const title=r=>plain(read(r).match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]||r);
const lesson=route=>({route,en:title(route),pt:title('pt/'+route)});
function legacy(html){
 for(const [attribute,type,prefix] of [
 ['data-learning-id','foundation',''],['data-study-id','guided',''],['data-theosophy-study-id','guided',''],['data-thought-route','guided','practical-thinking/'],['data-ec-lesson','guided','esoteric-christianity-1/'],['data-intro-study-id','intro',''],['data-wf-study','waldorf',''],['data-bees-lesson','bees',''],['data-concept-lesson','concept',''],['data-es-complete','social','']]){
  const id=attr(html,attribute);if(id)return {type,id:prefix+id};
 }return null;
}
export function buildAcademyLearning(){
 const courses=workspaceCourses().map(({id,home,en,pt,lessons})=>({id,home,en,pt,lessons}));
 const concept=read('theosophy/index.html'),routes=JSON.parse(attr(concept,'data-concept-routes')),order=JSON.parse(attr(concept,'data-concept-order'));
 courses.push({id:'theosophy',home:'theosophy/index.html',en:title('theosophy/index.html'),pt:title('pt/theosophy/index.html'),lessons:order.map(id=>lesson(routes[id]))});
 courses.push({id:'esoteric-social',home:'learn/esoteric-social/index.html',en:title('learn/esoteric-social/index.html'),pt:title('pt/learn/esoteric-social/index.html'),lessons:Array.from({length:16},(_,i)=>lesson('learn/esoteric-social/lessons/'+String(i+1).padStart(2,'0')+'.html'))});
 const doc=lang=>JSON.parse(read((lang==='pt'?'pt/':'')+'learn/steiner-documentary/'+(lang==='pt'?'data.pt.js':'data.js')).split('\n').find(line=>line.startsWith('window.COURSE=')).trim().replace(/^window\.COURSE\s*=\s*/,'').replace(/;$/,'')).lessons;
 const de=doc('en'),dp=doc('pt');
 courses.push({id:'documentary',home:'learn/steiner-documentary/index.html',en:title('learn/steiner-documentary/index.html'),pt:title('pt/learn/steiner-documentary/index.html'),lessons:de.map((l,i)=>({route:'learn/steiner-documentary/index.html#/lesson/'+l.number,en:l.title,pt:dp[i].title,legacy:{type:'documentary',id:String(l.number)}}))});
 for(const c of courses){c.pathways=pathways.filter(p=>p.courses.includes(c.id)).map(p=>p.id);if(!c.pathways.length)throw Error('Unclassified '+c.id);for(const l of c.lessons){if(!l.legacy){if(!exists(l.route)||!exists('pt/'+l.route))throw Error('Missing '+l.route);l.legacy=legacy(read(l.route));}}}
 fs.writeFileSync(root+'/academy-catalogue.json',JSON.stringify({courses,pathways}));
 for(const language of ['en','pt']){
  const pt=language==='pt',t=(en,br)=>pt?br:en,pre=pt?'pt/':'';
  const link=(route,label,from)=>'<a href="'+esc(path.posix.relative(path.posix.dirname(pre+from),pre+route))+'">'+esc(label)+'</a>';
  function page(route,heading,lead,html){
   const source=read(pt?'pt/index.html':'en/index.html'),target=pre+route,sourceDir=pt?'pt':'en';
   const rel=r=>path.posix.relative(path.posix.dirname(target),r);
   const rebase=s=>s.replace(/\b(href|src)="([^"]+)"/g,(m,a,v)=>/^(?:#|https?:|mailto:|data:|\/)/.test(v)?m:a+'="'+rel(path.posix.normalize(sourceDir+'/'+v))+'"');
   let template=rebase(source).replace(/<title>[\s\S]*?<\/title>/,'<title>'+esc(heading)+' — Anthroposophy</title>').replace(/<meta name="description"[^>]*>/,'<meta name="description" content="'+esc(lead)+'">');
   template=template.replace(/<link rel="alternate"[^>]*>/,'<link rel="alternate" hreflang="'+t('pt-BR','en')+'" href="'+rel(t('pt/'+route,route))+'">').replace(/(<script type="application\/json" id="site-language-config">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+JSON.stringify({page:target,language:t('en','pt-BR'),rootEntry:false,pairs:{en:route,'pt-BR':'pt/'+route}})+b);
   template=template.replace(/(<nav class="site-language-switch[^>]*>)[\s\S]*?(<\/nav>)/,(_,a,b)=>a+'<a href="'+rel('pt/'+route)+'" lang="pt-BR" hreflang="pt-BR" data-site-language-choice="pt-BR"'+(pt?' aria-current="page"':'')+'>Português</a><a href="'+rel(route)+'" lang="en" hreflang="en" data-site-language-choice="en"'+(!pt?' aria-current="page"':'')+'>English</a>'+b);
   template=template.replace(/<nav class="system-nav"[^>]*>[\s\S]*?<\/nav>/,platformNav('docs/'+target,language,platformArea(target))).replace(/<nav class="platform-support-nav"[^>]*>[\s\S]*?<\/nav>/,platformSupportNav('docs/'+target,language));
   template=template.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,()=>'<main id="main" class="cp-main academy-page"><h1>'+esc(heading)+'</h1><p class="lead">'+esc(lead)+'</p>'+html+'</main>');
   fs.mkdirSync(path.dirname(root+'/'+target),{recursive:true});fs.writeFileSync(root+'/'+target,template);
  }
  const paths='learn/pathways.html',dash='study/index.html',map='concepts/map.html',ga='reference/ga-index.html';
  page(paths,t('Learning pathways','Percursos de aprendizagem'),t('Follow a suggested sequence or choose a course within a subject. Every course remains available independently.','Siga uma sequência sugerida ou escolha um curso por tema. Todos os cursos continuam disponíveis de forma independente.'),'<div class="academy-shortcuts">'+link('learn/index.html',t('All courses','Todos os cursos'),paths)+link(dash,t('My learning','Meus estudos'),paths)+link(map,t('Concept map','Mapa de conceitos'),paths)+link(ga,t('GA reference index','Índice de referências GA'),paths)+'</div><div class="academy-grid">'+pathways.map(p=>'<section class="academy-card" id="'+p.id+'"><h2>'+esc(p[language])+'</h2><p>'+esc(p.description[pt?1:0])+'</p><ol>'+p.courses.map(id=>{const c=courses.find(x=>x.id===id);return '<li>'+link(c.home,c[language],paths)+' <small> · '+c.lessons.length+' '+t('lessons','lições')+'</small></li>';}).join('')+'</ol></section>').join('')+'</div><section class="academy-card"><h2>'+t('Reading Steiner critically','Leitura crítica de Steiner')+'</h2><p>'+t('Separate Steiner’s original text, the course’s interpretation and your own observations. Anthroposophy is a spiritual-philosophical worldview; its spiritual claims are not established scientific findings. For health, nutrition, education or agriculture, compare practical claims with contemporary evidence and qualified guidance.','Distinga o texto original de Steiner, a interpretação do curso e suas próprias observações. A antroposofia é uma visão espiritual-filosófica; suas afirmações espirituais não são conclusões científicas estabelecidas. Para saúde, nutrição, educação ou agricultura, compare afirmações práticas com evidências contemporâneas e orientação qualificada.')+'</p>'+link('read/index.html',t('Read the source collection','Leia a coleção de fontes'),paths)+'</section>');
  page(dash,t('My learning','Meus estudos'),t('Resume a lesson, review progress, save bookmarks and keep personal notes on this device.','Retome uma lição, acompanhe seu progresso, salve favoritos e mantenha notas pessoais neste dispositivo.'),'<div id="academy-dashboard"><p role="status">'+t('Loading your learning tools…','Carregando suas ferramentas de estudo…')+'</p><noscript>'+t('JavaScript is needed to display saved progress.','O JavaScript é necessário para exibir o progresso salvo.')+'</noscript></div>');
  const groups=[
   [t('Human constitution','Constituição humana'),['body-soul-spirit','body','soul','spirit','physical-body','etheric-body','astral-body','human-i','sentient-body','sentient-soul','mind-soul','consciousness-soul']],
   [t('Human faculties and practice','Faculdades humanas e prática'),['thinking','feeling','willing','freedom','intuition','receptive-attention','equanimity','purification','initiation','spiritual-knowledge','spiritual-transformation','spirit-self','life-spirit','spirit-man']],
   [t('Biography and individuality','Biografia e individualidade'),['individuality','heredity','memory','fruits-of-experience','karma','reincarnation','life-between-lives']],
   [t('The three worlds in Steiner’s account','Os três mundos na perspectiva de Steiner'),['three-worlds','soul-world','spirit-land','kamaloca','sympathy-antipathy','thought-forms','aura','archetypes','elemental-beings','folk-spirit','spirit-of-age']]
  ];
  page(map,t('Concept map','Mapa de conceitos'),t('Explore related concepts in thematic clusters drawn from the existing glossary. These are navigation groupings, not scientific classifications.','Explore conceitos relacionados em grupos temáticos do glossário existente. São agrupamentos para navegação, não classificações científicas.'),'<div class="academy-shortcuts">'+link('concepts/index.html',t('All concepts','Todos os conceitos'),map)+link('theosophy/index.html',t('Theosophy course','Curso de Teosofia'),map)+link(paths,t('Learning pathways','Percursos de aprendizagem'),map)+'</div><div class="academy-concept-root">'+link('concepts/body-soul-spirit.html',t('The human being: body, soul and spirit','O ser humano: corpo, alma e espírito'),map)+'</div><div class="academy-grid academy-concept-grid">'+groups.map(([name,ids])=>'<section class="academy-card"><h2>'+esc(name)+'</h2><ul>'+ids.map(id=>{const r='concepts/'+id+'.html';return '<li>'+link(r,title(pre+r),map)+'</li>';}).join('')+'</ul></section>').join('')+'</div>');
  page(ga,t('GA reference index','Índice de referências GA'),t('Find pages that explicitly mention a numbered volume of Rudolf Steiner’s collected works (Gesamtausgabe). This is an index of mentions, not an exhaustive bibliography or verification of quotations.','Encontre páginas que mencionam explicitamente um volume numerado da obra completa de Rudolf Steiner (Gesamtausgabe). É um índice de menções, não uma bibliografia completa nem uma verificação das citações.'),'<div class="academy-shortcuts">'+link('read/index.html',t('Source collection','Coleção de fontes'),ga)+link(paths,t('Learning pathways','Percursos de aprendizagem'),ga)+'</div><div id="academy-ga"><p role="status">'+t('Loading reference index…','Carregando índice de referências…')+'</p></div>');
 }
 return {courses,pathways};
}
