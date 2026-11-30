/* Read-only deployment audit. Does not rebuild HTML or change knowledge files. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const all=[];function walk(p){for(const e of fs.readdirSync(path.join(root,p),{withFileTypes:true})){const n=path.posix.join(p,e.name);if(e.name==='.git')continue;if(e.isDirectory())walk(n);else if(e.isFile())all.push(n)}}walk('');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'),reader=read('wiki.html');
const marker='const docs=',start=reader.indexOf(marker),end=reader.indexOf(';const params=',start);
assert(start>=0&&end>start,'Cannot locate embedded reader documents');
const docs=JSON.parse(reader.slice(start+marker.length,end));
const ids=h=>new Set([...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
const prefix='/women-titles-wiki/',origin='https://example.github.io';
const errors=[],findings=[],knownFiles=new Set(all);let links=0,anchors=0,external=0;
for(const [from,body]of [['index.html',html],['wiki.html',reader],...Object.entries(docs).map(([p,d])=>[p,d.html])]){
 for(const m of body.matchAll(/\b(?:href|src|action)="([^"]+)"/g)){
  const href=m[1].replace(/&amp;/g,'&');
  if(/^(?:file:|[a-z]:[\\/])|(?:localhost|127\.0\.0\.1|\[::1\])/i.test(href)){errors.push({from,type:'private-link',href});continue}
  const base=new URL(prefix+(from==='index.html'?'index.html':'wiki.html'),origin),u=new URL(href,base);
  if(u.origin!==origin){external++;continue}
  links++;if(!u.pathname.startsWith(prefix)){errors.push({from,type:'escapes-project-prefix',href});continue}
  const target=decodeURIComponent(u.pathname.slice(prefix.length));
  if(!fs.existsSync(path.join(root,target))){errors.push({from,type:'missing-file',target});continue}
  if(!knownFiles.has(target)){errors.push({from,type:'filename-case-mismatch',target});continue}
  if(target==='wiki.html'&&u.searchParams.has('doc')){const p=u.searchParams.get('doc'),anchor=u.searchParams.get('anchor');if(!Object.hasOwn(docs,p)){errors.push({from,type:'missing-reader-document',doc:p});continue}if(anchor){anchors++;if(!ids(docs[p].html).has(anchor))errors.push({from,type:'missing-reader-anchor',doc:p,anchor})}}
  else if(u.hash&&target.endsWith('.html')&&!ids(read(target)).has(decodeURIComponent(u.hash.slice(1))))errors.push({from,type:'missing-html-anchor',target,anchor:u.hash});
 }
}
const secretRules=[['private-key',/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],['OpenAI-key',/\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}/],['GitHub-token',/\b(?:ghp_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{30,})/],['AWS-access-key',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],['credential-assignment',/\b(?:api[_-]?key|password|passwd|client[_-]?secret|access[_-]?token)\b\s*[:=]\s*["'][^"'\r\n]{8,}["']/i],['user-home-path',/(?:\b[A-Za-z]:[\\/]Users[\\/][^\s"'<>]+|\/(?:Users|home)\/[^\s"'<>]+)/i],['email-address',/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i]];
const textFiles=all.filter(p=>/\.(?:md|html|cjs|json|txt|yml|yaml|env|ini|config)$/i.test(p)||path.basename(p).startsWith('.env'));
for(const p of textFiles){const text=read(p);for(const [type,re]of secretRules){const match=re.exec(text);if(match)findings.push({file:p,type,line:text.slice(0,match.index).split('\n').length})}}
const excludedPatterns=['node_modules/','.git/','.codex/','.agents/','.env*','*.pem','*.key','*.log','*.tmp','*.bak','__pycache__/','.cache/','playwright-report/','test-results/','.DS_Store','Thumbs.db','desktop.ini'];
const excluded=all.filter(p=>/(?:^|\/)(?:node_modules|\.codex|\.agents|__pycache__|\.cache|playwright-report|test-results)(?:\/|$)|(?:^|\/)\.env|\.(?:pem|key|log|tmp|bak)$|(?:^|\/)(?:\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(p));
const manifest=all.filter(p=>!excluded.includes(p)).sort();
const expected=['README.md','AGENTS.md','workflow.md','research/ingest-log.md','research/review-log.md','research/reflection.md','teaching/outline.md','teaching/claim-map.md','teaching/script.md','sources/catalog.md'];
for(const p of expected)if(!fs.existsSync(path.join(root,p)))errors.push({type:'missing-required-document',file:p});
const knowledge=all.filter(p=>p.startsWith('wiki/')&&p.endsWith('.md')&&p!=='wiki/index.md'),sources=all.filter(p=>/^sources\/originals\/S\d\d\.md$/.test(p));
if(knowledge.length!==24||sources.length!==10)errors.push({type:'unexpected-knowledge-source-count',knowledge:knowledge.length,sources:sources.length});
const protectedHashes=Object.fromEntries([...knowledge,...sources,'teaching/script.md','teaching/outline.md','teaching/claim-map.md','index.html','wiki.html'].map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex')]));
const report={date:'2026-11-30',scope:'Static subdirectory URL-resolution and pattern audit; not a remote deployment or exhaustive secret detector',simulatedPagesPrefix:prefix,projectLinksChecked:links,readerAnchorsChecked:anchors,externalLinkOccurrences:external,errors,patternFindings:findings,secretScanFileCount:textFiles.length,knowledgeFiles:knowledge.length,originalSourceRecords:sources.length,readerDocuments:Object.keys(docs).length,requiredDocumentsPresent:expected.every(p=>fs.existsSync(path.join(root,p))),manifest,excludedActualFiles:excluded,excludePatterns:excludedPatterns,protectedHashes};
if(process.argv.includes('--report'))fs.writeFileSync(path.join(root,'research/deployment-audit.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));if(errors.length)process.exitCode=1;
