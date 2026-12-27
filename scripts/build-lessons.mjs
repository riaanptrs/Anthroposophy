import fs from 'node:fs';
import path from 'node:path';
import {lessons as first} from '../content/lessons.mjs';
import {lessons as second} from '../content/lessons-chapter-2.mjs';
import {lessons as third} from '../content/lessons-chapter-3.mjs';
import {lessons as fourth} from '../content/lessons-chapter-4.mjs';
import {examples} from '../content/lesson-examples.mjs';
import {introduction, introductionExample, courseMap} from '../content/introduction.mjs';
import {connections} from '../content/anthroposophy-connections.mjs';
import {higherWorldsConnections} from '../content/higher-worlds-connections.mjs';
import {applyFreedomConnections, freedomSource, introductoryDiagrams, actionQuestions, knowledgeQuestions, thinkingReview, sharedConcept, recognitionComparison, purposeSequence} from '../content/philosophy-of-freedom-connections.mjs';
import {loadConceptCourse} from '../content/theosophy-concept-course.mjs';
// Validate the complete teaching graph before a legacy generator writes public files.
const conceptualCourse = loadConceptCourse();
if (conceptualCourse.course.status !== 'ready') throw new Error('The concept-led Theosophy course is still being authored; the public build requires a reviewed, ready course.');
// Source-owned seed keeps legacy builders repeatable after the learning homepage is generated.
for (const [lang, target] of [['en','docs/index.html'],['pt','docs/pt/index.html']]) {
 fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,fs.readFileSync(new URL('../content/legacy-home-'+lang+'.html',import.meta.url),'utf8'));
}
const lessons = applyFreedomConnections([introduction,...first,...second,...third,...fourth], 'theosophy');
const companionTitle = 'What Is Anthroposophy? Three Perspectives on Self-Knowledge';
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const chapters = {
 en: ['The essential nature of the human being','Re-embodiment and destiny','The three worlds','The path of knowledge','Final synthesis'],
 pt: ['A natureza essencial do ser humano','Reencarnação e destino','Os três mundos','O caminho do conhecimento','Síntese final']
};
const n = id => String(id).padStart(2,'0');
for (const lang of ['en','pt']) {
 const pt = lang === 'pt', home = pt ? 'docs/pt/index.html' : 'docs/index.html';
 const dir = pt ? 'docs/pt/lessons' : 'docs/lessons';
 fs.mkdirSync(dir,{recursive:true});
 const label = pt ? 'Lição' : 'Lesson';
 const index = `<section class="path" id="lessons" aria-labelledby="path-title"><div class="section-heading"><h2 id="path-title">${pt?'O curso de Teosofia':'The Theosophy course'}</h2><span>${pt?'Introdução + 21 lições + síntese':'Introduction + 21 lessons + synthesis'}</span></div><p>${pt?'Comece pela introdução e avance no seu ritmo. Cada lição inclui explicação, leitura no livro, exercício e revisão.':'Begin with the introduction and work at your own pace. Each lesson includes an explanation, book reading, an exercise, and a review.'}</p><div class="lesson-row"><span class="number">00</span><div><h4><a href="lessons/00.html">${esc(introduction[lang][0])}</a></h4><p>${esc(introduction[lang][1])}</p></div><a href="lessons/00.html">${pt?'Começar':'Begin'} →</a></div><p><a href="#study-guide">${pt?'Como estudar: guia de orientação':'How to study: orientation guide'} →</a></p>${chapters[lang].map((title,i)=>`<section class="chapter"><h3>${i<4?`${pt?'Capítulo':'Chapter'} ${['I','II','III','IV'][i]} · `:''}${title}</h3>${lessons.filter(l=>l.chapter===i+1).map(l=>`<div class="lesson-row"><span class="number">${n(l.id)}</span><div><h4><a href="lessons/${n(l.id)}.html">${esc(l[lang][0])}</a></h4><p>${esc(l[lang][1])}</p></div><a aria-label="${pt?'Abrir lição':'Open lesson'} ${l.id}" href="lessons/${n(l.id)}.html">${pt?'Ler':'Read'} →</a></div>`).join('')}</section>`).join('')}</section>`;
 let html = fs.readFileSync(home,'utf8');
 html = html.replace(/<section class="path"[\s\S]*?<article class="guide"/,index+'\n  <article class="guide"');
 html = html.replace(/<section class="intro(?: course-intro)?"[\s\S]*?<section class="path"/,`<section class="intro course-intro" aria-labelledby="title"><div><div class="eyebrow">${pt?'Oito cursos · Um caminho de descoberta':'Eight courses · A path of discovery'}</div><h1 id="title">${pt?'Um espaço para descobrir.':'A space to wonder.'}</h1><p class="lead">${pt?'Explore a vida humana, a liberdade, a arte e a educação. Oito cursos de leitura, em português e inglês, para estudar no seu ritmo.':'Explore human life, freedom, art and education. Eight thoughtful reading courses, in English and Portuguese, to follow at your own pace.'}</p><a class="button" href="lessons/00.html">${pt?'Começar pela introdução':'Start with the introduction'} →</a> <a class="course-link" href="#courses">${pt?'Explorar os 8 cursos':'Explore all 8 courses'}</a></div></section>\n  <section class="path"`);
 html = html.replace('Future subject lessons will include their source references.','The lessons above include their source references.').replace('As futuras lições sobre o tema incluirão suas referências.','As lições acima incluem suas referências.');
 html = html.replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${pt?'Introdução à antroposofia e curso de Teosofia de Rudolf Steiner: 21 lições em português e inglês, exercícios, revisão e síntese final.':'An introduction to anthroposophy and 21 bilingual lessons on Rudolf Steiner’s Theosophy, exercises, answer checks, and a final synthesis.'}">`);
 html = html.replace("Study guide · 00", "Study guide").replace("Guia de estudo · 00", "Guia de estudo");
 fs.writeFileSync(home,html);
 const favicon = html.match(/<link rel="icon"[^>]+>/)[0];
 for (const l of lessons) {
  const [title,goal,paragraphs,exercise,question,answer] = l[lang];
  const isIntro = l.id === 0;
  const [scene,meaning,takeaway] = (isIntro ? introductionExample : examples[l.id])[lang];
  const map = isIntro ? `<section class="course-map"><h2>${pt?'Seu caminho pelo curso':'Your path through the course'}</h2><ol>${courseMap[lang].map(([question,description,id,range])=>`<li><h3><a href="${n(id)}.html">${esc(question)}</a></h3><p>${esc(description)} <a href="${n(id)}.html">${esc(range)} →</a></p></li>`).join('')}</ol></section>` : '';
  const connection = connections[l.id];
  const recoveredSource = connection?.recoveredPages ? `<p class="closing">${pt?'Trechos adicionais: segunda transcrição do mesmo livro (69 páginas), marcadores':'Additional passages: second transcription of the same book (69 pages), markers'} ${connection.recoveredPages}.</p>` : '';
  const companion = connection ? `<section class="companion-reading"><div class="eyebrow">${pt?'Ligação com as palestras posteriores':'Connection with the later lectures'}</div><h2>${esc(connection[lang][0])}</h2>${connection[lang].slice(1).map(p=>`<p>${esc(p)}</p>`).join('')}<p class="closing">${pt?'Fonte complementar':'Companion source'}: Rudolf Steiner, <cite>${companionTitle}</cite> (2002), ${pt?'marcadores de página':'page markers'} ${connection.pages}. ${pt?'A numeração corresponde à primeira transcrição de estudo (191 páginas), não às páginas de Teosofia.':'Numbers refer to the first study transcription (191 pages), not the pages of Theosophy.'}</p>${recoveredSource}</section>` : '';
  const worked = `<section class="worked-example"><h2>${pt?'Comece com um exemplo':'Start with an example'}</h2><p>${esc(scene)}</p><h3>${pt?'O que isso ajuda a entender':'What this helps explain'}</h3><p>${esc(meaning)}</p></section>`;
  const extra = higherWorldsConnections[l.id];
  const supplement = extra ? `<section class="companion-reading"><div class="eyebrow">${pt?'Ligação com o Curso 2 · GA 10':'Connection with Course 2 · GA 10'}</div><h2>${esc(extra[lang][0])}</h2><p>${esc(extra[lang][1])}</p><p class="closing">${pt?'Fonte: Como conhecer os mundos superiores, páginas PDF':'Source: How to Know Higher Worlds, PDF pages'} ${extra.pages} ${pt?'do arquivo de 108 páginas (Dead Authors Society, 2018).':'in the 108-page capture (Dead Authors Society, 2018).'}</p><p><a href="../higher-worlds/lessons/${n(extra.lesson)}.html">${pt?'Aprofunde no Curso 2':'Explore in Course 2'} →</a></p></section>` : '';
  const chapterUrl = `https://rsarchive.org/Books/GA009/English/AP1971/GA009_c0${Math.min(l.chapter,4)}.html`;
  const sourceLink = !isIntro && l.chapter < 5 ? `<p><a href="${chapterUrl}">${pt?'Ler o capítulo no Rudolf Steiner Archive (inglês)':'Read the chapter at the Rudolf Steiner Archive'} →</a></p>` : '';

  const alternate = pt ? `../../lessons/${n(l.id)}.html` : `../pt/lessons/${n(l.id)}.html`;
  const source = pt ? `Leitura: Rudolf Steiner, Teosofia (GA 9), ${l.chapter<5?'capítulo '+['I','II','III','IV'][l.chapter-1]+', ':''}pp. ${l.pages}${l.notes?'; adendo(s) '+l.notes:''}.` : `Reading: Rudolf Steiner, Theosophy (GA 9), ${l.chapter<5?'Chapter '+['I','II','III','IV'][l.chapter-1]+', ':''}pp. ${l.pages}${l.notes?'; addendum/addenda '+l.notes:''}.`;
  const sourceContent = isIntro
   ? `<p>${pt?'Leitura principal':'Main reading'}: Rudolf Steiner, <cite>Theosophy / Teosofia</cite> (GA 9), Anthroposophic Press, 1971; ${pt?'tradução inglesa de Henry B. Monges, revista por Gilbert Church':'English translation by Henry B. Monges, revised by Gilbert Church'}.</p><p>${pt?'Prefácios, pp. vii–xv; Introdução, pp. xvii–xxiii. Correspondem às páginas 9–17 e 19–25 do PDF fornecido. O texto principal começa na p. 1 impressa / p. 29 do PDF.':'Prefaces, pp. vii–xv; Introduction, pp. xvii–xxiii. These correspond to pages 9–17 and 19–25 of the supplied PDF. The main text begins on printed p. 1 / PDF p. 29.'}</p><p>${pt?'Os trechos selecionados foram conferidos nas imagens do PDF. As traduções de estudo e as explicações em português são originais deste curso. As ligações com outros livros e palestras são complementares; Teosofia orienta a sequência principal.':'Selected excerpts were checked against the PDF images. Portuguese study translations and explanations are original course material. Connections to other books and lectures are supplements; Theosophy guides the main sequence.'}</p>`
   : `<p>${esc(source)}</p><p>${pt?'A paginação é da edição inglesa de 1971 (Monges, revisão de Church); localize o trecho pelo capítulo se usar outra edição. As explicações em português são originais deste curso.':'Page numbers refer to the 1971 English edition (Monges, revised by Church); use the chapter to locate the passage in other editions. Explanations are original course material.'}</p>${sourceLink}`;
  const previous = isIntro ? '../#study-guide' : `${n(l.id-1)}.html`;
  const next = lessons.find(x=>x.id===l.id+1);
  const page = `<!doctype html>
<html lang="${pt?'pt-BR':'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${label} ${l.id}: ${esc(title)} — ${pt?'Antroposofia':'Anthroposophy'}</title><meta name="description" content="${esc(goal)}"><link rel="stylesheet" href="${pt?'../../':'../'}site-watercolour.css"><link rel="alternate" hreflang="${pt?'en':'pt-BR'}" href="${alternate}">${favicon}</head>
<body><a class="skip" href="#main">${pt?'Pular para o conteúdo':'Skip to content'}</a><header><a class="brand" href="../"><span class="mark" aria-hidden="true">✳</span> ${pt?'Antroposofia':'Anthroposophy'}</a><nav aria-label="${pt?'Idioma':'Language'}"><a lang="en" ${pt?'': 'aria-current="page"'} href="${pt?alternate:n(l.id)+'.html'}">English</a><a lang="pt-BR" ${pt?'aria-current="page"':''} href="${pt?n(l.id)+'.html':alternate}">Português</a></nav></header>
<main id="main" class="lesson-main"><p class="breadcrumb"><a href="../#lessons">← ${pt?'Todas as lições':'All lessons'}</a></p><article><div class="eyebrow">${label} ${n(l.id)} · ${isIntro?(pt?'Introdução · 20–30 minutos':'Introduction · 20–30 minutes'):esc(chapters[lang][l.chapter-1])}</div><h1>${esc(title)}</h1><p class="lead">${esc(goal)}</p><div class="reading lesson-reading">${worked}<h2>${pt?'Entenda a ideia':'Understand the idea'}</h2>${paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}${freedomSource('theosophy',l.id,lang)}${isIntro?introductoryDiagrams(lang):''}${l.id===21?actionQuestions(lang):''}${l.id===20?purposeSequence(lang):''}${l.id===1?knowledgeQuestions(lang):''}${l.id===18?thinkingReview(lang):''}${l.id===5?sharedConcept(lang):''}${l.id===7?recognitionComparison(lang):''}${map}${companion}${supplement}<aside class="takeaway"><strong>${pt?'Guarde esta ideia':'Keep this idea'}</strong><p>${esc(takeaway)}</p></aside><aside class="source-note">${sourceContent}</aside><section class="practice"><div class="eyebrow">${pt?'Pratique':'Try it'}</div><h2>${pt?'Trabalhe com a ideia':'Work with the idea'}</h2><p>${esc(exercise)}</p><p class="closing">${pt?'Use um caderno. Este é um exercício de estudo, não uma promessa de experiência espiritual.':'Use a notebook. This is a study exercise, not a promise of spiritual experience.'}</p></section><section><h2>${pt?'Confira sua compreensão':'Check your understanding'}</h2><p>${esc(question)}</p><details><summary>${pt?'Ver uma resposta comentada':'Show a suggested answer'}</summary><p>${esc(answer)}</p></details><p>${pt?'Antes de avançar, explique a distinção principal sem consultar o texto. Aponte um trecho da leitura que sustente sua explicação e registre uma pergunta em aberto.':'Before moving on, explain the main distinction without looking at the text. Identify a passage in the reading that supports your explanation and record one open question.'}</p><details><summary>${pt?'Como avaliar sua resposta':'How to assess your response'}</summary><p>${pt?'Atribua de 0 a 2 pontos em cada critério: significado correto, distinções claras, apoio no texto e reconhecimento do tipo de afirmação (observação, argumento, analogia ou relato suprassensível). 0 = ausente; 1 = parcial; 2 = claro e sustentado. Releia o que ficou parcial ou ausente. Uma discordância bem fundamentada pode receber a pontuação máxima.':'Give yourself 0–2 points for each: accurate meaning, clear distinctions, support from the text, and awareness of the kind of claim (observation, argument, analogy, or supersensible report). 0 = missing; 1 = partial; 2 = clear and supported. Revisit anything partial or missing. Well-supported disagreement can receive full marks.'}</p></details></section><p class="closing">${pt?'Este curso apresenta a concepção de Steiner como objeto de estudo. Compreender suas afirmações não exige aceitá-las como fatos comprovados.':'This course presents Steiner’s account as a subject of study. Understanding his claims does not require accepting them as established facts.'}</p></div></article><nav class="lesson-navigation" aria-label="${pt?'Navegação das lições':'Lesson navigation'}"><a href="${previous}">← ${pt?'Anterior':'Previous'}</a><a href="../#lessons">${pt?'Curso completo':'Full course'}</a>${next?`<a href="${n(next.id)}.html">${pt?'Próxima':'Next'}: ${n(next.id)} →</a>`:`<a href="../higher-worlds/index.html">${pt?'Continuar no Curso 2':'Continue to Course 2'} →</a>`}</nav></main><footer><span>${pt?'Teosofia · Curso de leitura':'Theosophy · Reading course'}</span><a href="${alternate}" lang="${pt?'en':'pt-BR'}">${pt?'Read this lesson in English':'Ler esta lição em português'} →</a></footer></body></html>`;
  fs.writeFileSync(path.join(dir,n(l.id)+'.html'),page);
 }
}
console.log(`Built ${lessons.length*2} lesson pages and 2 course indexes.`);
await import('./build-higher-worlds.mjs');
await import('./build-freedom.mjs');
await import('./build-luke.mjs');

await import('./build-colour.mjs');

await import('./build-temperaments.mjs');

await import('./build-understand-temperament.mjs');

await import('./build-encountering-the-self.mjs');
await import('./build-mystery-temperaments.mjs');
await import('./build-freedom-route.mjs');
await import('./build-freedom-lecture-guides.mjs');
await import('./build-practice-courses.mjs');
await import('./build-ancient-myths.mjs');
await import('./build-guided-study.mjs');
await import('./build-meditation.mjs');
await import('./build-start-now.mjs');
await import('./build-passage-study.mjs');
await import('./build-human-constitution.mjs');
const {buildLinks}=await import('./link-constitution.mjs');
buildLinks();

// The anthology renders its own reviewed passages after the legacy reading transforms.
await import('./build-what-is-biodynamics.mjs');
await import('./build-threefold-society.mjs');
await import('./build-agriculture.mjs');
await import('./build-preparation-practice.mjs');
await import('./build-learning-system.mjs');
// New beginner, chapter and research pages use the same illustrated terminology reference.
buildLinks();
// An unverified private draft must never be emitted by the public build chain.
const biodynamicMetadataFile = new URL('../content/biodynamic-agriculture-course.json', import.meta.url);
if (fs.existsSync(biodynamicMetadataFile)) {
 const biodynamicMetadata = JSON.parse(fs.readFileSync(biodynamicMetadataFile, 'utf8'));
 if (biodynamicMetadata.status === 'ready') await import('./build-biodynamic-agriculture.mjs');
}
// The prototype owns the teaching routes and applies global navigation last.
await import('./build-nutrition.mjs');
await import('./build-foodwise.mjs');
await import('./build-esoteric-christianity.mjs');
await import('./build-bees.mjs');
const {buildPhasesConnections}=await import('./build-phases.mjs');
await import('./build-waldorf.mjs');
await import('./build-waldorf-teaching.mjs');
buildLinks();
fs.copyFileSync(new URL('./assets/nutrition.css', import.meta.url), 'docs/nutrition.css');
const {applyFreedomStudy}=await import('./build-freedom-study.mjs');
const {buildConceptPlatform} = await import('./build-concept-platform.mjs');
buildConceptPlatform({model:conceptualCourse});

// Apply the common pedagogy after every course has rendered its own content.
const {buildTeachingApproach}=await import('./build-teaching-approach.mjs');
buildTeachingApproach();

// Short bilingual readings follow the owner renderers and shared teaching transforms.
const {buildRemainingClarity}=await import('./build-remaining-clarity.mjs');
buildRemainingClarity();
const {buildTemperamentsClarity}=await import('./build-temperaments-clarity.mjs');
buildTemperamentsClarity();
const {buildFoundationsClarity}=await import('./build-foundations-clarity.mjs');
buildFoundationsClarity();

const {buildAgricultureClarity}=await import('./build-agriculture-clarity.mjs');
buildAgricultureClarity();

const {buildHumanitiesClarity}=await import('./build-humanities-clarity.mjs');
buildHumanitiesClarity();

const {buildNutritionClarity}=await import('./build-nutrition-clarity.mjs');
buildNutritionClarity();

const {buildCompanionClarity}=await import('./build-temperament-companions-clarity.mjs');
buildCompanionClarity();

buildPhasesConnections();
applyFreedomStudy();

// Layout enhancement comes last and preserves every owner-rendered main document.
const {buildCourseWorkspace}=await import('./build-course-workspace.mjs');
buildCourseWorkspace();

// Preserve the standalone documentary course after shared lesson transforms.
await import('./build-steiner-documentary.mjs');

// Course-owned lecture teaching and resources.
await import('./build-esoteric-social.mjs');

// Reader-friendly citations are a presentation transform, not a source-data edit.
const {applyCitationWording}=await import("./citation-wording.mjs");
applyCitationWording();
