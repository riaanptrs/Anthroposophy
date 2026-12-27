/* Unified study tools: only the new namespace is written. Legacy record readers are non-mutating. */
(() => {
 'use strict';
 const root=new URL('./',document.currentScript.src),pt=document.documentElement.lang.startsWith('pt'),lang=pt?'pt':'en',t=(en,br)=>pt?br:en,P='anthro-academy-v1:';
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const a=(route,text)=>{const n=el('a','',text);n.href=new URL((pt?'pt/':'')+route,root);return n;};
 const btn=(text,fn)=>{const n=el('button','academy-button',text);n.type='button';n.onclick=fn;return n;};
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const read=k=>{try{return JSON.parse(get(k)||'null')}catch{return null}};
 const write=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}};
 const enabled=()=>get(P+'enabled')==='yes',yes=k=>get(k)==='yes';
 const json=(k,v)=>write(k,JSON.stringify(v)),record=l=>read(P+'lesson:'+l.route),valid=v=>v&&typeof v==='object'&&!Array.isArray(v);
 const status=(node,ok)=>node.textContent=ok?t('Saved on this device.','Salvo neste dispositivo.'):t('Could not save. Your previous records are unchanged.','Não foi possível salvar. Seus registros anteriores permanecem inalterados.');
 function update(l,patch){const key=P+'lesson:'+l.route,raw=get(key),old=record(l);if(!enabled()||(raw!==null&&!valid(old)))return false;return json(key,{...(old||{}),...patch,updated:new Date().toISOString()});}
 function noteEntries(v,language){return valid(v)?Object.entries(v).filter(([,s])=>typeof s==='string'&&s.trim()).map(([field,text])=>({language,field,text})):[];}
 function native(l){
  const d=l.legacy,out={complete:false,bookmarked:false,notes:[],started:false};if(!d)return out;
  const id=d.id;let r;
  switch(d.type){
   case 'foundation':if(yes('anthro-learning-v1:enabled'))r=read('anthro-learning-v1:lesson:'+id);break;
   case 'guided':if(yes('anthro-study-v1:enabled'))r=read('anthro-study-v1:'+id);break;
   case 'concept':if(yes('anthro-concept-v1:enabled')){r=read('anthro-concept-v1:theosophy:'+id);out.complete=['studied','reviewed'].includes(r?.state);out.bookmarked=r?.bookmarked===true;out.started=r?.state==='exploring';}break;
   case 'intro':r=read('anthro-introduction-v1:progress');out.complete=Array.isArray(r?.completedIds)&&r.completedIds.includes(id);out.started=r?.lastLesson===id;return out;
   case 'waldorf':if(yes('anthro-waldorf-v1:enabled'))out.complete=get('anthro-waldorf-v1:'+id)==='read';return out;
   case 'bees':if(yes('anthro-bees-v1:enabled')){out.complete=yes('anthro-bees-v1:mark:'+id);for(const k of ['en','pt']){const text=get('anthro-bees-v1:note:'+k+':'+id);if(text)out.notes.push({language:k,field:'note',text});}}return out;
   case 'social':r=read('anthroposophy-esoteric-social-v1');out.complete=r?.complete?.[id]===true;if(typeof r?.notes?.[id]==='string'&&r.notes[id].trim())out.notes.push({language:'shared',field:'note',text:r.notes[id]});return out;
   case 'documentary':r=read('steiner-conversations-v1');out.complete=Array.isArray(r?.completed)&&r.completed.includes(Number(id));out.started=r?.lastLesson===Number(id);if(typeof r?.notes?.[id]==='string'&&r.notes[id].trim())out.notes.push({language:'shared',field:'note',text:r.notes[id]});if(valid(r?.journal?.[id]))out.notes.push(...noteEntries(r.journal[id],'shared'));return out;
  }
  if(valid(r)){out.complete||=r.complete===true;out.started=true;for(const k of ['en','pt'])out.notes.push(...noteEntries(r[k],k));}
  return out;
 }
 function combined(l){const n=native(l),r=enabled()?record(l):null;return {complete:n.complete||(!l.legacy&&r?.complete===true),bookmarked:n.bookmarked||r?.bookmarked===true,started:n.started||!!r,notes:[...n.notes,...['en','pt'].flatMap(k=>typeof r?.notes?.[k]==='string'&&r.notes[k].trim()?[{language:k,field:t('Academy note','Nota da academia'),text:r.notes[k]}]:[])]};}
 const route=()=>(decodeURI(location.pathname.slice(root.pathname.length)).replace(/^pt\//,'').replace(/\/$/,'/index.html')||'index.html')+(location.pathname.includes('steiner-documentary')?location.hash:'');
 function nativeResume(courses){
  const list=courses.flatMap(c=>c.lessons);const known=u=>{try{const x=new URL(u,root);if(x.origin!==root.origin||!x.pathname.startsWith(root.pathname))return null;return list.find(l=>l.route===x.pathname.slice(root.pathname.length).replace(/^pt\//,'')+x.hash);}catch{return null;}};
  const last=[yes('anthro-study-v1:enabled')&&read('anthro-study-v1:last'),yes('anthro-learning-v1:enabled')&&read('anthro-learning-v1:last'),yes('anthro-concept-v1:enabled')&&read('anthro-concept-v1:theosophy:last')].filter(Boolean).map(x=>known(x.url)).filter(Boolean);
  const intro=read('anthro-introduction-v1:progress')?.lastLesson,doc=read('steiner-conversations-v1')?.lastLesson;
  if(intro)last.push(list.find(l=>l.legacy?.type==='intro'&&l.legacy.id===intro));
  if(doc)last.push(list.find(l=>l.legacy?.type==='documentary'&&l.legacy.id===String(doc)));
  return last.filter(Boolean);
 }
 let catalogue;
 const load=()=>catalogue??=fetch(new URL('academy-catalogue.json',root)).then(r=>{if(!r.ok)throw Error();return r.json()});
 const showError=n=>{n.replaceChildren(el('p','',t('Learning tools could not load. Your saved records have not been changed.','Não foi possível carregar as ferramentas. Seus registros não foram alterados.')));};
 function heading(n,title){n.append(el('h2','',title));}
 function dashboard(data,host){
  const courses=data.courses,all=courses.flatMap(c=>c.lessons.map(l=>({c,l,s:combined(l)})));
  host.replaceChildren();
  const settings=el('section','academy-card academy-settings'),st=el('p','academy-status');st.setAttribute('role','status');
  heading(settings,t('Save on this device','Salvar neste dispositivo'));
  settings.append(el('p','',t('New bookmarks and academy notes are optional. Existing course notebooks remain separate. This is browser-local storage, not an account or cloud backup. Export regularly; do not use a shared browser for private notes.','Novos favoritos e notas da academia são opcionais. Os cadernos existentes permanecem separados. Os dados ficam neste navegador, não em uma conta ou backup na nuvem. Exporte regularmente; não use um navegador compartilhado para notas privadas.')));
  settings.append(btn(enabled()?t('Pause new learning saves','Pausar salvamentos da academia'):t('Enable My learning','Ativar Meus estudos'),()=>{const ok=write(P+'enabled',enabled()?'no':'yes');if(ok)dashboard(data,host);else status(st,false);}),st);host.append(settings);
  const stats=el('div','academy-stats');for(const [num,name] of [[all.filter(x=>x.s.complete).length,t('Lessons studied','Lições estudadas')],[all.filter(x=>x.s.bookmarked).length,t('Bookmarks','Favoritos')],[all.filter(x=>x.s.notes.length).length,t('Lessons with notes','Lições com notas')]]){const card=el('div','academy-card');card.append(el('strong','',String(num)),el('p','',name));stats.append(card);}host.append(stats);
  const resume=el('section','academy-card');heading(resume,t('Continue learning','Continuar estudos'));const last=enabled()?read(P+'last'):null,match=all.find(x=>x.l.route===last?.route);
  const candidates=match?[match.l]:nativeResume(courses);
  if(candidates.length){const list=el('ul');for(const l of [...new Map(candidates.map(x=>[x.route,x])).values()]){const li=el('li');li.append(a(l.route,l[lang]));list.append(li);}resume.append(list);}else resume.append(el('p','',t('Choose a pathway or open a course to begin.','Escolha um percurso ou abra um curso para começar.')));
  const shortcuts=el('div','academy-shortcuts');shortcuts.append(a('learn/pathways.html',t('Learning pathways','Percursos de aprendizagem')),a('learn/index.html',t('All courses','Todos os cursos')));resume.append(shortcuts);host.append(resume);
  const grid=el('section','academy-card'),filter=el('select'),label=el('label','academy-filter-label',t('Show courses','Mostrar cursos')),items=el('div','academy-progress-list');for(const [value,title] of [['started',t('In progress / saved','Em andamento / salvos')],['all',t('All courses','Todos os cursos')],['complete',t('Completed','Concluídos')]]){const o=el('option','',title);o.value=value;filter.append(o);}label.append(filter);heading(grid,t('Course progress','Progresso dos cursos'));grid.append(label,items);
  const renderCourses=()=>{items.replaceChildren();for(const c of courses){const entries=all.filter(x=>x.c.id===c.id),count=entries.filter(x=>x.s.complete).length,started=entries.some(x=>x.s.started||x.s.complete||x.s.bookmarked||x.s.notes.length);if(filter.value==='started'&&!started||filter.value==='complete'&&count!==entries.length)continue;const item=el('div','academy-progress-row'),title=a(c.home,c[lang]),progress=el('progress');progress.max=entries.length;progress.value=count;progress.setAttribute('aria-label',c[lang]);item.append(title,el('span','',count+' / '+entries.length),progress);items.append(item);}if(!items.children.length)items.append(el('p','',t('No matching saved courses yet.','Ainda não há cursos salvos nesta categoria.')));};filter.onchange=renderCourses;renderCourses();host.append(grid);
  const bookmarks=el('section','academy-card');heading(bookmarks,t('Bookmarks','Favoritos'));const bl=el('ul');for(const {c,l,s} of all.filter(x=>x.s.bookmarked)){const li=el('li');li.append(a(l.route,l[lang]),el('small','', ' · '+c[lang]));bl.append(li);}bookmarks.append(bl.children.length?bl:el('p','',t('No saved bookmarks yet.','Ainda não há favoritos.')));host.append(bookmarks);
  const notebook=el('section','academy-card');heading(notebook,t('Notebook','Caderno de estudos'));const noted=all.filter(x=>x.s.notes.length);
  const exportButton=btn(t('Export notes (.txt)','Exportar notas (.txt)'),()=>{const parts=noted.map(({c,l,s})=>c[lang]+' — '+l[lang]+'\n'+new URL((pt?'pt/':'')+l.route,root).href+'\n'+s.notes.map(n=>'['+n.language+' / '+n.field+']\n'+n.text).join('\n\n'));const url=URL.createObjectURL(new Blob([parts.join('\n\n---\n\n')],{type:'text/plain;charset=utf-8'})),download=el('a');download.href=url;download.download='anthroposophy-notebook.txt';download.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});exportButton.disabled=!noted.length;notebook.append(exportButton);
  for(const {c,l,s} of noted){const details=el('details','academy-note-entry');details.append(el('summary','',l[lang]+' · '+c[lang]),a(l.route,t('Open lesson','Abrir lição')));for(const n of s.notes){details.append(el('h3','',n.language+' · '+n.field),el('p','academy-note-text',n.text));}notebook.append(details);}if(!noted.length)notebook.append(el('p','',t('No visible saved notes yet.','Ainda não há notas salvas visíveis.')));host.append(notebook);
 }
 const dashboardHost=document.getElementById('academy-dashboard');if(dashboardHost){load().then(data=>{dashboard(data,dashboardHost);window.addEventListener('storage',()=>dashboard(data,dashboardHost));window.addEventListener('pageshow',()=>dashboard(data,dashboardHost));}).catch(()=>showError(dashboardHost));return;}
 const ga=document.getElementById('academy-ga');if(ga){fetch(new URL('ga-index-'+lang+'.json',root)).then(r=>{if(!r.ok)throw Error();return r.json();}).then(data=>{ga.replaceChildren();const label=el('label','academy-filter-label',t('Select a GA volume','Selecione um volume GA')),select=el('select'),status=el('p','academy-status'),results=el('div','academy-ga-results');status.setAttribute('role','status');for(const k of Object.keys(data).sort((a,b)=>Number(a)-Number(b))){const o=el('option','','GA '+k+' ('+data[k].length+')');o.value=k;select.append(o);}label.append(select);ga.append(label,status,results);const render=()=>{results.replaceChildren();const pages=data[select.value]||[];status.textContent=pages.length+' '+t('indexed pages','páginas indexadas');for(const p of pages){const link=el('a','',p.title);link.href=new URL(p.route,root);results.append(link);}};const requested=new URLSearchParams(location.search).get('ga');if(data[requested])select.value=requested;select.onchange=render;render();}).catch(()=>showError(ga));return;}
 const path=route(),main=document.querySelector('main');if(!main||/^(?:learn\/pathways|concepts\/map|reference\/ga-index)\.html$/.test(path))return;
 // Avoid an extra catalogue fetch on unrelated source or resource pages.
 let cw;try{cw=JSON.parse(document.getElementById('cw-data')?.textContent||'null')}catch{}
 const isHome=/^(?:en\/|pt\/)?index\.html$/.test(path),potential=cw?.role==='lesson'||cw?.role==='overview'||/^(?:theosophy\/|learn\/esoteric-social\/|learn\/steiner-documentary\/|learn\/phases\/index|philosophy-of-freedom\/index)/.test(path);
 if(!potential&&!isHome)return;
 if(isHome){const hero=main.querySelector('.identity-hero-actions');if(hero)hero.append(a('learn/pathways.html',t('Learning pathways','Percursos de aprendizagem')),a('study/index.html',t('My learning','Meus estudos')));return;}
 function mount(data){
  document.querySelector('.academy-lesson-tools')?.remove();
  const current=route(),course=data.courses.find(c=>c.home===current||c.lessons.some(l=>l.route===current));if(!course)return;
  const l=course.lessons.find(l=>l.route===current),h1=main.querySelector('h1');if(!h1)return;
  const box=el('section','academy-lesson-tools');box.setAttribute('aria-label',t('Learning tools','Ferramentas de estudo'));
  const links=el('div','academy-shortcuts');links.append(a('study/index.html',t('My learning','Meus estudos')),a('learn/pathways.html#'+course.pathways[0],t('Related courses','Cursos relacionados')));box.append(links);
  if(l){
   const msg=el('p','academy-status');msg.setAttribute('role','status');
   const remember=()=>{if(enabled())json(P+'last',{route:l.route,updated:new Date().toISOString()});};remember();
   const controls=el('div','academy-lesson-actions'),options=el('details','academy-note-options');options.append(el('summary','',t('Personal academy note','Nota pessoal da academia')));
   const label=el('label','',t('Private note on this device (separate from course notebook)','Nota privada neste dispositivo (separada do caderno do curso)')),area=el('textarea');area.rows=4;label.append(area);const save=btn(t('Save note','Salvar nota'),()=>{const r=record(l);status(msg,update(l,{notes:{...(valid(r?.notes)?r.notes:{}),[lang]:area.value}}));});
   options.append(label,save);
   const paint=()=>{controls.replaceChildren();if(!enabled()){controls.append(btn(t('Enable My learning','Ativar Meus estudos'),()=>{if(write(P+'enabled','yes')){remember();paint();status(msg,true);}else status(msg,false);}));area.disabled=save.disabled=true;}else{const own=record(l),n=native(l);const bookmark=btn(own?.bookmarked?t('Remove academy bookmark','Remover favorito da academia'):t('Bookmark lesson','Favoritar lição'),()=>{const ok=update(l,{bookmarked:!record(l)?.bookmarked});paint();status(msg,ok);});bookmark.setAttribute('aria-pressed',String(own?.bookmarked===true));controls.append(bookmark);if(n.bookmarked)controls.append(el('span','',t('Bookmarked in course','Favorita no curso')));if(!l.legacy){const mark=btn(own?.complete?t('Studied ✓ · undo','Estudada ✓ · desfazer'):t('Mark studied','Marcar como estudada'),()=>{const ok=update(l,{complete:!record(l)?.complete});paint();status(msg,ok);});mark.setAttribute('aria-pressed',String(own?.complete===true));controls.append(mark);}area.disabled=save.disabled=false;area.value=typeof own?.notes?.[lang]==='string'?own.notes[lang]:'';}};
   if(l.legacy){const existing=main.querySelector('[data-study-id],[data-learning-id],[data-concept-state],[data-intro-study-id],[data-wf-study],[data-bees-note],[data-es-complete],[data-ec-lesson],.thought-study');if(existing){const nativeLink=btn(t('Course study tools','Ferramentas do curso'),()=>{let target=existing.matches('input,textarea,select,button')?existing:existing.querySelector('textarea,button,input,select')||existing;for(let e=target;e;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;target.scrollIntoView({block:'center'});target.focus({preventScroll:true});});links.append(nativeLink);}}
   box.append(controls,options,msg);paint();
   const reader=document.querySelector('.reader-tools details');if(reader&&!reader.querySelector('.academy-theme')){const field=el('label','academy-theme',t('Reading appearance','Aparência da leitura')),select=el('select');for(const [v,label] of [['light',t('Light','Claro')],['sepia',t('Sepia','Sépia')],['dark',t('Dark','Escuro')]]){let o=el('option','',label);o.value=v;select.append(o);}try{select.value=sessionStorage.getItem(P+'theme')||'light';}catch{}const apply=()=>{document.body.dataset.academyTheme=select.value;try{sessionStorage.setItem(P+'theme',select.value)}catch{}};select.onchange=apply;apply();field.append(select);reader.append(field);}
  }
  (document.querySelector('.reader-tools')||h1.closest('header')||h1).after(box);
 }
 load().then(data=>{mount(data);if(path.startsWith('learn/steiner-documentary/'))window.addEventListener('hashchange',()=>setTimeout(()=>mount(data),0));}).catch(()=>{});
})();
