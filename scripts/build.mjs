import { readFileSync, writeFileSync } from 'node:fs';
const data = JSON.parse(readFileSync(new URL('./locales.json', import.meta.url), 'utf8'));
const host = 'https://ziontechgroup.com';
const root = host + '/warranty-lens/';
const css = 'body{margin:0;background:#f5f7fc;color:#182640;font:16px/1.6 system-ui,sans-serif}main,header,footer{width:min(54rem,calc(100% - 2rem));margin:1.25rem auto}a{color:#113c90}a:focus-visible{outline:3px solid #113c90;outline-offset:3px}nav ul{display:flex;flex-wrap:wrap;gap:4px 16px;list-style:none;padding:0}nav a{display:inline-block;padding:6px 0}nav a[aria-current]{font-weight:700}section{background:white;padding:1rem;margin:1rem 0;border:1px solid #a9b8d3;border-radius:.75rem}h1,h2{line-height:1.2}li{margin-block:.25rem}footer{border-top:1px solid #a9b8d3;padding-top:1rem}';
const esc = s => s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const file = lang => lang === 'en' ? '' : 'index-' + lang.toLowerCase() + '.html';
const link = (id, url, lang, label) => '<a id="'+id+'" href="'+url+'" hreflang="'+lang+'">'+label+'</a>';
function render(lang, strings){
  const [name,dir,title,intro,checks,serial,terms,approval,example,scenario,switching,rma,directory,discovery,plans,repairCost,repairNote,spareGuide,returnGuide,returnNote,replacementNote,replacementLink] = strings.map(esc);
  const discoveryPath = '/'+dir+'/discovery/#dq';
  const plansLang = lang === 'pt-BR' ? lang : 'en';
  const plansPath = lang === 'pt-BR' ? '/plans/' : '/en/plans/';
  const alternatives = Object.keys(data.locales).map(l=>'<link rel="alternate" hreflang="'+l+'" href="'+root+file(l)+'">');
  const nav = Object.entries(data.locales).map(([l,row])=>'<li><a data-locale="'+l+'" lang="'+l+'" hreflang="'+l+'" href="./'+file(l)+'"'+(l===lang?' aria-current="page"':'')+'>'+esc(row[0])+'</a></li>');
  return [
    '<!doctype html>','<html lang="'+lang+'"><head>','<meta charset="utf-8">','<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>'+title+' | Warranty Lens | Zion Tech Group</title>','<meta name="description" content="'+intro+'">',
    '<link rel="canonical" href="'+root+file(lang)+'">',...alternatives,'<link rel="alternate" hreflang="x-default" href="'+root+'">','<style>'+css+'</style>','</head><body>',
    '<header><p><a href="'+host+(lang==='en'?'/':'/'+dir+'/')+'" hreflang="'+lang+'">Zion Tech Group</a> / Warranty Lens</p><nav aria-label="'+switching+'"><ul>',
    ...nav,'</ul></nav></header>','<main><h1>'+title+'</h1>','<p>'+intro+'</p>',
    '<section aria-labelledby="checks"><h2 id="checks">'+checks+'</h2><ol><li>'+serial+'</li><li>'+terms+'</li><li>'+approval+'</li></ol></section>',
    '<section aria-labelledby="warranty-example"><h2 id="warranty-example" tabindex="-1">'+example+'</h2><p>'+scenario+'</p><p>'+link('rma-example-link',host+'/zion-ai-rma-tracker/'+file(lang)+'#rma-example',lang,rma)+'</p>' +
    '<p>'+link('warranty-repair-link',host+'/zion-app-network/equipment-lifecycle-decision-guide-2026'+(lang==='en'?'':'-'+lang.toLowerCase())+'.html#warranty-repair-cost-example',lang,repairCost)+'. '+repairNote+'</p><p>'+link('spare-guide-link',host+'/zion-ai-spare-parts-matcher/'+file(lang)+'#guide',lang,spareGuide)+'</p><p><a id="return-verification-link" href="'+host+'/zion-app-network/asset-return-verification-guide'+(lang==='en'?'':'-'+lang.toLowerCase())+'.html#verify-return" lang="'+lang+'" hreflang="'+lang+'" aria-describedby="return-verification-note">'+returnGuide+'</a></p><p id="return-verification-note">'+returnNote+'</p><p id="replacement-warranty-note">'+replacementNote+'</p><p><a id="replacement-warranty-link" href="'+host+'/zion-app-network/field-visit-handoff-2026'+(lang==='en'?'':'-'+lang.toLowerCase())+'.html#replacement-serial-mismatch" lang="'+lang+'" hreflang="'+lang+'" aria-describedby="replacement-warranty-note">'+replacementLink+'</a></p></section>',
    '<p>'+link('directory-return',host+'/zion-app-network/directory-'+dir+'.html',lang,directory)+'</p>',
    '<p>'+link('legacy-plans',host+plansPath,plansLang,plans)+' · '+link('legacy-discovery',host+discoveryPath,lang,discovery)+'</p>',
    ...(lang==='en' ? ['<details><summary>Original related links (destination languages may vary)</summary><ul>',...data.legacy.map(([u,label])=>'<li><a href="'+esc(u)+'">'+esc(label)+'</a></li>'),'</ul></details>'] : []),
    '</main><footer>© 2026 Zion Tech Group · <a href="https://github.com/Zion-support/warranty-lens" lang="en">Warranty Lens (GitHub)</a></footer>',
    '</body></html>','',
  ].join('\n');
}
for(const [lang,row] of Object.entries(data.locales)){
  const out = new URL('../'+(file(lang)||'index.html'),import.meta.url);
  const s = render(lang,row);
  if(process.argv.includes('--check')){
    if(readFileSync(out,'utf8')!==s)throw new Error('Stale output: '+out);
  }else writeFileSync(out,s);
}
