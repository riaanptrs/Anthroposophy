import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {citationWording,formatCitationHtml} from './citation-wording.mjs';

assert.equal(citationWording('Read chapter I §§ 10–12 and § 2.'),'Read chapter I, sections 10–12 and section 2.');
assert.equal(citationWording('Leia o § 2 e §§ 9–11. No § 17.','pt-BR'),'Leia a seção 2 e seções 9–11. Na seção 17.');
assert.equal(citationWording('A referência é o § 9 alemão.','pt'),'A referência é a seção 9 alemã.');
assert.equal(citationWording('GA 9 I §§ 10–12 · English'),'GA 9 · Chapter I · Sections 10–12 · English');
assert.equal(citationWording('GA 13 II §§ 2, 9–11 · English','pt'),'GA 13 · Capítulo II · Seções 2, 9–11 · Inglês');
const fixture='<html lang="pt-BR"><body><main><a href="ref#§2" data-source="§ 3">§ 2</a><p lang="en">Read &sect; 9.</p><p>Antes &#167;17.</p><blockquote>§ 5</blockquote><textarea>§ 3</textarea><div contenteditable>§ 9</div><script type="application/json">{"locator":"§ 9"}</script></main></body></html>';
const expected='<html lang="pt-BR"><body><main><a href="ref#§2" data-source="§ 3">Seção 2</a><p lang="en">Read section 9.</p><p>Antes seção 17.</p><blockquote>§ 5</blockquote><textarea>§ 3</textarea><div contenteditable>§ 9</div><script type="application/json">{"locator":"§ 9"}</script></main></body></html>';
assert.equal(formatCitationHtml(fixture),expected);
assert.equal(formatCitationHtml(expected),expected);
let pages=0;
for(const route of fs.readdirSync('docs',{recursive:true}).filter(f=>f.endsWith('.html'))){
 const html=fs.readFileSync(path.join('docs',route),'utf8');
 assert.equal(formatCitationHtml(html),html,'Unformatted visible citation in '+route);pages++;
}
for(const lang of ['en','pt']){
 const index=JSON.parse(fs.readFileSync('docs/search-index-'+lang+'.json','utf8'));
 for(const row of index)for(const key of ['title','text'])if(typeof row[key]==='string')assert.equal(citationWording(row[key],lang),row[key],'Unformatted search citation: '+row.route);
}
console.log('Passed: '+pages+' HTML pages and bilingual search indices; citation text, original quotation, code, links, data attributes and idempotence checks.');
