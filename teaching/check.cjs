/* Local checks only: syntax, traceability, offline reader links and DOM event simulation.
   This is NOT browser rendering, mobile device testing or a substitute for reader studies. */
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto');
const d=require('./build.cjs');
const main=fs.readFileSync(path.join(d.root,'index.html'),'utf8'),reader=fs.readFileSync(path.join(d.root,'wiki.html'),'utf8');
const scripts=h=>[...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const results=[];function test(name,fn){fn();results.push(name)}
test('Both HTML inline scripts parse',()=>{for(const [name,html]of [['index.html',main],['wiki.html',reader]])for(const s of scripts(html))new vm.Script(s,{filename:name})});
test('15 slides cover the 42 approved claim IDs exactly once',()=>{assert.equal((main.match(/class="slide /g)||[]).length,15);const ids=d.slides.flatMap(s=>s.claims);assert.equal(ids.length,42);assert.deepEqual([...ids].sort(),Object.keys(d.claimRows).sort());for(const s of d.slides)assert(main.includes('data-claims="'+s.claims.join(' ')+'"'))});
test('Slide layout classes are namespaced and never reuse internal component classes',()=>{
 const outer=[...main.matchAll(/<section class="(slide [^"]+)" id="slide-(\d{2})"/g)];
 assert.equal(outer.length,15);
 const reserved=new Set(['cards','card','timeline','timeline-grid','sequence','split','comparison','dictionary','quiz','cover','dict-panel','quiz-card']);
 outer.forEach((m,i)=>{const names=m[1].split(/\s+/);assert.deepEqual(names,['slide','layout-'+d.slides[i].kind],m[2]+' outer layout must be namespaced');for(const n of names)assert(!reserved.has(n),m[2]+' reuses '+n)});
 for(const cls of ['cover','split','sequence'])assert(main.includes('.layout-'+cls+' '),'Missing updated layout selector '+cls);
 assert(main.includes('.slide{display:block;'),'Outer slides must keep normal vertical block flow');
 assert(main.includes('<div class="cards '));assert(main.includes('<ol class="timeline">'));
});
test('All displayed teaching copy is shared with script.md',()=>{const script=d.read('teaching/script.md');for(const s of d.slides){for(const t of [s.title,s.lead,s.reading,s.limit,s.person,...s.cards.flatMap(c=>[c.title,c.text])]){assert(main.includes(d.esc(t)),t);assert(script.includes(t),t)}}});
test('Six dictionary definitions and four selected rules match stored sources',()=>{assert.equal(d.chars.length,6);const dict=d.read('sources/originals/S09.md'),rules=d.read('sources/originals/S07.md');for(const c of d.chars){assert(dict.includes(c.meaning));if(!c.rule.startsWith('本次'))assert(rules.includes(c.rule));assert(main.includes(d.esc(c.meaning)))}});
test('Fukang timeline matches the Wiki entries and has eight event groups',()=>{const timeline=d.slides[8].cards;assert.equal(timeline.length,8);assert.deepEqual(timeline.map(c=>c.title),['福康','兗國','沂','越國長公主','楚國大長公主','莊孝／秦國','周、陳國','莊孝明懿大長帝姬']);const wiki=d.read('wiki/people/song-princesses.md');for(const c of timeline)for(const t of c.title.split('／'))assert(wiki.includes(t),t)});
function htmlIds(h){return new Set([...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]))}
let linkCount=0,readerAnchors=0;
test('Every generated local HTML link resolves to a file or embedded reader document/anchor',()=>{for(const [from,h]of [['index.html',main],['wiki.html',reader],...Object.entries(d.docs).map(([p,x])=>[p,x.html])])for(const m of h.matchAll(/\bhref="([^"]+)"/g)){const href=m[1].replace(/&amp;/g,'&');if(/^https?:/.test(href))continue;linkCount++;if(href.startsWith('wiki.html?')){const p=new URLSearchParams(href.split('?')[1]),doc=p.get('doc'),anchor=p.get('anchor');assert(d.docs[doc],from+' -> '+doc);if(anchor){readerAnchors++;assert(htmlIds(d.docs[doc].html).has(anchor),from+' -> '+doc+'#'+anchor)}}else if(href.startsWith('#'))assert(htmlIds(from==='index.html'?main:reader).has(href.slice(1)),href);else {const [file,hash]=href.split('#');assert(fs.existsSync(path.join(d.root,decodeURIComponent(file))),from+' -> '+href);if(hash&&file.endsWith('.html'))assert(htmlIds(fs.readFileSync(path.join(d.root,file),'utf8')).has(hash),href)}}});
test('Public outputs contain no local drive path, remote asset dependency or fetch/API request',()=>{for(const h of [main,reader]){assert(!/[A-Z]:[\\/](?:Users|Windows)/i.test(h));assert(!/file:\/\//i.test(h));assert(!/<script[^>]+src=|<link[^>]+href=|@import|fetch\(|XMLHttpRequest|WebSocket\(/i.test(h))}});
test('S05 conversion retains all 95 data rows and the original eight columns plus editorial locator',()=>{const h=d.docs['sources/originals/S05.md'].html;assert.equal((h.match(/<tbody>[\s\S]*?<\/tbody>/g)||[]).length,1);const rows=h.match(/<tr>[\s\S]*?<\/tr>/g);assert.equal(rows.length,96);for(const r of rows.slice(1))assert.equal((r.match(/<td>/g)||[]).length,9);assert(h.includes('S05-T01-R095'))});
// Minimal DOM fixture deliberately does not implement layout, network or a browser engine.
class El{
 constructor(text=''){this.textContent=text;this.hidden=false;this.attrs={};this.dataset={};this.handlers={};this.style={};this.tabIndex=0;this.disabled=false;this.open=false;this.classes=new Set();this.classList={toggle:(c,on)=>on?this.classes.add(c):this.classes.delete(c)}}
 setAttribute(k,v){this.attrs[k]=String(v);if(k==='open')this.open=true}removeAttribute(k){delete this.attrs[k];if(k==='open')this.open=false}addEventListener(k,fn){(this.handlers[k]??=[]).push(fn)}
 fire(k,ev={}){return Promise.all((this.handlers[k]||[]).map(fn=>fn({target:this,...ev})))}
 focus(){this.focused=true}querySelector(s){return this.single?.[s]||null}querySelectorAll(s){return this.many?.[s]||[]}closest(s){return this.closestResult||null}close(){this.open=false;this.fire('close')}showModal(){this.open=true}
}
const els={},byId=id=>els[id]??=(new El());
const slideEls=d.slides.map(s=>{const e=new El();e.single={'h1':new El(s.title)};return e});
const buttons=d.slides.map((s,i)=>{const e=new El();e.dataset.go=String(i);return e});
const tabs=d.chars.map(c=>{const t=new El(c.char);t.dataset.char=c.char;byId('dict-'+c.char);return t});
const quizEls=d.quizzes.map((q,i)=>{const e=new El();e.dataset.question=String(i);const opts=q.options.map((o,n)=>{const b=new El(o);b.dataset.answer=String(n);return b});e.many={'[data-answer]':opts};e.single={'.feedback':new El()};return e});
byId('progress').firstElementChild=new El();
const document=new El();document.querySelectorAll=s=>({'.slide':slideEls,'[data-go]':buttons,'[data-char]':tabs,'[data-question]':quizEls}[s]||[]);document.getElementById=byId;document.documentElement=new El();document.fullscreenElement=null;
const win=new El();win.scrollTo=()=>{};
let hash='';const location={get hash(){return hash},set hash(s){hash=s.startsWith('#')?s:'#'+s;win.fire('hashchange')}};
const context=vm.createContext({document,window:win,location,console,Map,Array,String,Number,Boolean});
vm.runInContext(scripts(main)[0],context);
function equalPage(n){assert.equal(byId('page-count').textContent,String(n).padStart(2,'0')+' / 15');assert.equal(byId('progress').attrs['aria-valuenow'],String(n));assert.equal(slideEls.filter(s=>!s.hidden).length,1);assert.equal(slideEls[n-1].hidden,false)}
test('DOM simulation: initial page, navigation boundaries and progress synchronization',()=>{equalPage(1);assert(byId('prev').disabled);for(let i=2;i<=15;i++){byId('next').fire('click');equalPage(i)}assert(byId('next').disabled);byId('next').fire('click');equalPage(15);for(let i=14;i>=1;i--){byId('prev').fire('click');equalPage(i)}assert(byId('prev').disabled)});
test('DOM simulation: left/right keyboard and chapter open, close, jump',()=>{const ev=key=>({key,target:new El(),preventDefault(){}});document.fire('keydown',ev('ArrowRight'));equalPage(2);document.fire('keydown',ev('ArrowLeft'));equalPage(1);byId('menu').fire('click');assert(byId('toc').open);document.fire('keydown',ev('ArrowRight'));equalPage(1);buttons[8].fire('click');assert(!byId('toc').open);equalPage(9);byId('menu').fire('click');byId('close-menu').fire('click');assert(!byId('toc').open)});
test('DOM simulation: each of six dictionary tabs and local keyboard switching',()=>{buttons[13].fire('click');equalPage(14);for(const t of tabs){t.fire('click');assert.equal(t.attrs['aria-selected'],'true');assert.equal(tabs.filter(x=>!byId('dict-'+x.dataset.char).hidden).length,1)}tabs[0].fire('keydown',{key:'ArrowRight',preventDefault(){},stopPropagation(){}});assert.equal(tabs[1].attrs['aria-selected'],'true');equalPage(14)});
test('DOM simulation: wrong/correct quiz answers, explanations, rescoring and no double count',()=>{buttons[14].fire('click');equalPage(15);quizEls[0].many['[data-answer]'][0].fire('click');assert(quizEls[0].single['.feedback'].textContent.includes('正確答案'));d.quizzes.forEach((q,i)=>{quizEls[i].many['[data-answer]'][q.answer].fire('click');assert(quizEls[i].single['.feedback'].textContent.includes(q.explanation))});assert.equal(byId('quiz-score').textContent,'已答 3 / 3 題，答對 3 題。');quizEls[2].many['[data-answer]'][0].fire('click');assert.equal(byId('quiz-score').textContent,'已答 3 / 3 題，答對 2 題。')});
test('DOM simulation: skip-to-content link preserves the current slide',()=>{location.hash='main';equalPage(15)});
test('DOM simulation: unsupported fullscreen degrades without changing slide',()=>{byId('fullscreen').fire('click');assert(byId('status').textContent.includes('不支援'));equalPage(15)});
test('DOM simulation: reader selects Wiki/source/claim pages, focuses anchors and rejects unknown paths',()=>{
 for(const [doc,anchor]of [['wiki/characters/title-character-dictionary.md','char-康'],['sources/originals/S05.md','S05-T01-R066'],['sources/originals/S03.md','S03-P022'],['teaching/claim-map.md','c09b'],['../../not-allowed.md',null]]){
  const shell={};for(const id of ['document','raw-link','doc-path','doc-picker','reader-notice'])shell[id]=new El();
  const pageDoc={getElementById(id){if(shell[id])return shell[id];assert(htmlIds(shell.document.innerHTML).has(id),'Reader missing anchor '+id);const e=new El();e.scrollIntoView=()=>{e.scrolled=true};shell[id]=e;return e}};
  const params=new URLSearchParams({doc,...(anchor?{anchor}:{})});
  const ctx=vm.createContext({document:pageDoc,location:{search:'?'+params.toString()},URLSearchParams,requestAnimationFrame:fn=>fn(),console});vm.runInContext(scripts(reader)[0],ctx);
  const expected=Object.hasOwn(d.docs,doc)?doc:'wiki/index.md';assert.equal(shell['raw-link'].href,expected);assert.equal(shell.document.innerHTML,d.docs[expected].html);if(anchor){assert(shell[anchor].focused);assert(shell[anchor].scrolled)}if(expected!==doc)assert(shell['reader-notice'].textContent.includes('找不到'));
 }
});
const hashes=Object.fromEntries([...Object.keys(d.docs).filter(p=>p.startsWith('wiki/')||p.startsWith('sources/originals/'))].map(p=>[p.replace(/\//g,path.sep),crypto.createHash('sha256').update(fs.readFileSync(path.join(d.root,p))).digest('hex')]));
const browserReportPath=path.join(d.root,'teaching/browser-layout-report.json');
const browserReport=fs.existsSync(browserReportPath)?JSON.parse(fs.readFileSync(browserReportPath,'utf8')):null;
const browserReportMatchesOutput=Boolean(browserReport&&browserReport.indexSha256===crypto.createHash('sha256').update(main).digest('hex'));
const summary={checksPassed:results.length,checks:results,slides:d.slides.length,claims:42,characters:d.chars.length,quizQuestions:d.quizzes.length,readerDocuments:Object.keys(d.docs).length,localHtmlLinks:linkCount,readerFragmentLinks:readerAnchors,browserTests:'Not rerun by this Node command; see separate saved browser-layout-report.json',mobileRendering:'Saved report covers a 390x844 browser viewport, not a physical phone',browserReportMatchesOutput,savedBrowserReport:browserReportMatchesOutput?browserReport:null,hashes};
console.log(JSON.stringify(summary,null,2));
if(process.argv.includes('--report'))fs.writeFileSync(path.join(d.root,'teaching/local-check-report.json'),JSON.stringify(summary,null,2));
