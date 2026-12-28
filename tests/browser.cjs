const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const origin = 'https://ziontechgroup.com';
const entries = [['en','','en'],['pt-BR','index-pt-br.html','pt'],['es','index-es.html','es'],['fr','index-fr.html','fr'],['de','index-de.html','de']];
const prefix = '/warranty-lens/';
const discoveryPaths = {
  en:'/en/discovery/',
  'pt-BR':'/pt/discovery/',
  es:'/es/discovery/',
  fr:'/fr/discovery/',
  de:'/de/discovery/'
};
const spareLabels = {"en":"Review what to verify before buying a spare","pt-BR":"Veja o que verificar antes de comprar uma peça de reposição","es":"Revise qué verificar antes de comprar un repuesto","fr":"Vérifiez les points à contrôler avant d’acheter une pièce de rechange","de":"Prüfen Sie, was vor dem Kauf eines Ersatzteils zu beachten ist"};
const returnCases = {"en": ["Review the fictional returned-device identity mismatch", "Receipt or a matching model does not establish device identity, warranty coverage or stock release. When the serial is missing or different, keep the returned device on hold until the authorized reviewer records the decision. This link transfers no data.", "Hold mismatched returns for review"], "pt-BR": ["Confira o exemplo fictício de divergência na identidade do equipamento devolvido", "Receber o equipamento ou identificar um modelo correspondente não comprova a identidade, a cobertura da garantia nem a liberação para o estoque. Se a série estiver ausente ou divergente, mantenha o equipamento devolvido bloqueado até o responsável autorizado registrar a decisão. Este link não transfere dados.", "Mantenha devoluções divergentes em revisão"], "es": ["Revise el ejemplo ficticio de discrepancia en la identidad del equipo devuelto", "Recibir el equipo o encontrar un modelo coincidente no demuestra su identidad, la cobertura de garantía ni la liberación para el inventario. Si falta el número de serie o es distinto, mantenga el equipo devuelto bloqueado hasta que la persona autorizada registre su decisión. Este enlace no transfiere datos.", "Bloquea las devoluciones con discrepancias"], "fr": ["Voir l’exemple fictif de divergence d’identité du matériel retourné", "La réception ou un modèle identique ne prouve ni l’identité du matériel, ni sa couverture par la garantie, ni sa remise en stock. Si le numéro de série est absent ou différent, maintenez le matériel retourné bloqué jusqu’à ce que la personne habilitée consigne sa décision. Ce lien ne transfère aucune donnée.", "Bloquer les retours présentant un écart"], "de": ["Fiktives Beispiel einer abweichenden Identität des zurückgegebenen Geräts ansehen", "Ein Empfang oder ein übereinstimmendes Modell belegt weder die Geräteidentität noch die Garantiedeckung oder die Bestandsfreigabe. Fehlt die Seriennummer oder weicht sie ab, halten Sie das zurückgegebene Gerät gesperrt, bis die befugte Person ihre Entscheidung dokumentiert hat. Dieser Link überträgt keine Daten.", "Rückgaben bei Abweichungen sperren"]};
const returnPath = language => origin+'/zion-app-network/asset-return-verification-guide'+(language==='en'?'':'-'+language.toLowerCase())+'.html#verify-return';
function checkSpareLink(){
  for(const [language,route] of entries){
    const html=fs.readFileSync(path.join(__dirname,'..',route||'index.html'),'utf8');
    const href=origin+'/zion-ai-spare-parts-matcher/'+route+'#guide';
    const link='<a id="spare-guide-link" href="'+href+'" hreflang="'+language+'">'+spareLabels[language]+'</a>';
    assert.equal(html.split(link).length,2,language+' exact localized spare guide');
    assert.equal(html.split('id="spare-guide-link"').length,2);
    const section=html.match(/<section aria-labelledby="warranty-example">.*?<\/section>/s)[0];
    assert.deepEqual([...section.matchAll(/<a id="([^"]+)"/g)].map(x=>x[1]),['rma-example-link','warranty-repair-link','spare-guide-link','return-verification-link']);
    const [label,note]=returnCases[language];
    const exact='<p><a id="return-verification-link" href="'+returnPath(language)+'" lang="'+language+'" hreflang="'+language+'" aria-describedby="return-verification-note">'+label+'</a></p><p id="return-verification-note">'+note+'</p>';
    assert.equal(section.split(exact).length,2,language+' exact return verification link and boundary');
    assert.equal(html.split('id="return-verification-link"').length,2);
    assert.equal(html.split('id="return-verification-note"').length,2);
  }
  console.log('Five locale spare-guide static checks passed');
}
async function main(){
  const readme=fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8');
  assert.ok(readme.includes('same-language questionnaire'));
  for(const p of Object.values(discoveryPaths))assert.ok(readme.includes(origin+p+'#dq'));
  checkSpareLink();
  if(process.argv.includes('--static-only')) return;
  const browser = await chromium.launch();
  try{
    for(const width of [390,1366]) for(const [language,route,dir] of entries){
      const page = await browser.newPage({viewport:{width,height:768}});
      const source=origin+prefix+route;
      const target=origin+'/zion-ai-rma-tracker/'+route+'#rma-example';
      const repair=origin+'/zion-app-network/equipment-lifecycle-decision-guide-2026'+(language==='en'?'':'-'+language.toLowerCase())+'.html#warranty-repair-cost-example';
      const spare=origin+'/zion-ai-spare-parts-matcher/'+route+'#guide';
      const returned=returnPath(language);
      const [returnLabel,returnNote,returnHeading]=returnCases[language];
      const stockLink='/zion-app-network/app-network-batch99-oct08'+(language==='en'?'':'-'+dir)+'.html#stock-availability-card';
      const discovery=origin+discoveryPaths[language]+'#dq';
      const plansLang = language === 'pt-BR' ? 'pt-BR' : 'en';
      const plans = origin+(language === 'pt-BR' ? '/plans/' : '/en/plans/');
      const plansLabel = {'en':'Plans and pricing','pt-BR':'Planos e preços','es':'Planes y precios (en inglés)','fr':'Offres et tarifs (en anglais)','de':'Tarife und Preise (auf Englisch)'}[language];
      await page.route('**/*',r=>{
        const req = r.request();
        const url = new URL(req.url());
        if(req.method()!=='GET'||url.origin!==origin||url.search) return r.abort();
        if(url.href===target.split('#')[0]) return r.fulfill({contentType:'text/html; charset=utf-8',body:'<html lang="'+language+'"><main><h2 id="rma-example" tabindex="-1">Destination fixture</h2></main></html>'});
        if(url.href===repair.split('#')[0]) return r.fulfill({contentType:'text/html; charset=utf-8',body:'<html lang="'+language+'"><main><section id="warranty-repair-cost-example" tabindex="-1"><h2>Repair cost example fixture</h2></section></main></html>'});
        if(url.href===spare.split('#')[0]) return r.fulfill({contentType:'text/html; charset=utf-8',body:'<html lang="'+language+'"><main id="guide" tabindex="-1"><section><h2>Spare guide fixture</h2></section></main></html>'});
        if(url.href===returned.split('#')[0]) return r.fulfill({contentType:'text/html; charset=utf-8',body:'<html lang="'+language+'"><head><link rel="canonical" href="'+returned.split('#')[0]+'"></head><main><section id="verify-return" tabindex="-1" aria-labelledby="verify-return-title"><h2 id="verify-return-title">'+returnHeading+'</h2><a href="'+stockLink+'" hreflang="'+language+'" data-guide-section-return>Return to stock card fixture</a></section></main></html>'});
        if(url.href===plans) return r.fulfill({contentType:'text/html; charset=utf-8',body:'<html lang="'+plansLang+'"><main><h1>Plans fixture</h1></main></html>'});
        if(url.href===discovery.split('#')[0]) return r.fulfill({
          contentType:'text/html; charset=utf-8',
          body:'<html lang="'+language+'"><main><h1>Discovery fixture</h1><section id="dq">Destination fixture</section></main></html>'
        });
        const entry = entries.find(([,name])=>url.pathname===prefix+name);
        if(!entry) return r.abort();
        return r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(path.join(__dirname,'..',entry[1]||'index.html'))});
      });
      await page.goto(source+'#warranty-example');
      assert.equal(await page.locator('html').getAttribute('lang'),language);
      assert.equal(await page.locator('nav [aria-current="page"]').getAttribute('hreflang'),language);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),source);
      assert.equal(await page.locator('form,input,script,iframe,textarea').count(),0);
      assert.equal(await page.locator('main ol li').count(),3);
      assert.equal(await page.locator('#legacy-discovery').getAttribute('href'),discovery);
      assert.equal(await page.locator('#legacy-plans').getAttribute('href'),plans);
      assert.equal(await page.locator('#legacy-plans').textContent(),plansLabel);
      assert.equal(await page.locator('#legacy-discovery').getAttribute('hreflang'),language);
      assert.equal(await page.locator('#legacy-plans').getAttribute('hreflang'),plansLang);
      assert.equal(await page.locator('#directory-return').getAttribute('href'),origin+'/zion-app-network/directory-'+dir+'.html');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
      await page.waitForFunction(()=>document.activeElement?.id==='warranty-example');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'rma-example-link');
      assert.equal(await page.locator(':focus').getAttribute('hreflang'),language);
      await Promise.all([page.waitForURL(target),page.keyboard.press('Enter')]);
      await page.waitForFunction(()=>document.activeElement?.id==='rma-example');
      assert.equal(await page.locator('html').getAttribute('lang'),language);
      await page.goBack();
      const next=entries[(entries.findIndex(([l])=>l===language)+1)%entries.length];
      await page.locator('nav [data-locale="'+next[0]+'"]').press('Enter');
      await page.waitForURL(origin+prefix+next[1]);
      assert.equal(await page.locator('html').getAttribute('lang'),next[0]);
      await page.goto(source+'#warranty-example');
      await page.waitForFunction(()=>document.activeElement?.id==='warranty-example');
      for(const id of ['rma-example-link','warranty-repair-link','spare-guide-link','return-verification-link','directory-return','legacy-plans','legacy-discovery']){
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('id'),id);
      }
      await Promise.all([page.waitForURL(discovery),page.keyboard.press('Enter')]);
      assert.equal(await page.locator('html').getAttribute('lang'),language);
      assert.equal(await page.locator('#dq').count(),1);
      assert.equal(await page.locator('#dq').isVisible(),true);
      await page.goto(source+'#warranty-example');
      await page.waitForFunction(()=>document.activeElement?.id==='warranty-example');
      for(const id of ['rma-example-link','warranty-repair-link','spare-guide-link','return-verification-link','directory-return','legacy-plans']){
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('id'),id);
      }
      await Promise.all([page.waitForURL(plans),page.keyboard.press('Enter')]);
      assert.equal(await page.locator('html').getAttribute('lang'),plansLang);
      await page.goto(source+'#warranty-example');
      await page.waitForFunction(()=>document.activeElement?.id==='warranty-example');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('id'),'rma-example-link');
      await page.keyboard.press('Tab');
      const repairLink=page.locator('#warranty-repair-link:focus');
      assert.equal(await repairLink.getAttribute('href'),repair);
      assert.equal(await repairLink.getAttribute('hreflang'),language);
      await Promise.all([page.waitForURL(repair),page.keyboard.press('Enter')]);
      await page.waitForFunction(()=>document.activeElement?.id==='warranty-repair-cost-example');
      assert.equal(await page.locator('html').getAttribute('lang'),language);
      console.log(language+' '+width+'px: same-language repair cost and native section focus passed');
      await page.goto(source+'#warranty-example');
      await page.waitForFunction(()=>document.activeElement?.id==='warranty-example');
      for(const id of ['rma-example-link','warranty-repair-link','spare-guide-link']){
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('id'),id);
      }
      const spareLink=page.locator('#spare-guide-link:focus');
      assert.equal(await spareLink.getAttribute('href'),spare);
      assert.equal(await spareLink.getAttribute('hreflang'),language);
      assert.equal(await spareLink.textContent(),spareLabels[language]);
      await Promise.all([page.waitForURL(spare),page.keyboard.press('Enter')]);
      await page.waitForFunction(()=>document.activeElement?.id==='guide');
      assert.equal(await page.locator('html').getAttribute('lang'),language);
      console.log(language+' '+width+'px: native spare guide and section focus passed');
      await page.goto(source+'#warranty-example');
      await page.waitForFunction(()=>document.activeElement?.id==='warranty-example');
      for(const id of ['rma-example-link','warranty-repair-link','spare-guide-link','return-verification-link']){
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('id'),id);
      }
      const returnLink=page.locator('#return-verification-link:focus');
      assert.equal(await returnLink.getAttribute('href'),returned);
      assert.equal(await returnLink.getAttribute('lang'),language);
      assert.equal(await returnLink.getAttribute('hreflang'),language);
      assert.equal(await returnLink.textContent(),returnLabel);
      assert.equal(await returnLink.getAttribute('aria-describedby'),'return-verification-note');
      assert.equal(await page.locator('#return-verification-note').textContent(),returnNote);
      const original=await page.locator('main ol').innerText();
      await Promise.all([page.waitForURL(returned),page.keyboard.press('Enter')]);
      // Native focusable section mirrors the published target; no scripted focus.
      await page.waitForFunction(()=>document.activeElement===document.querySelector('section#verify-return[tabindex="-1"]'));
      assert.equal(await page.locator('html').getAttribute('lang'),language);
      assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),returned.split('#')[0]);
      assert.equal(await page.locator('#verify-return-title').textContent(),returnHeading);
      await page.keyboard.press('Tab');
      assert.equal(await page.locator(':focus').getAttribute('href'),stockLink);
      await page.goBack();
      assert.equal(await page.locator('main ol').innerText(),original);
      assert.equal(await page.locator('form,input,script,iframe,textarea').count(),0);
      console.log(language+' '+width+'px: native return verification section and next Tab passed');
      await page.close();
      console.log(language+' '+width+'px: keyboard, native Discovery destination and fixed evidence checks passed');
    }
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
