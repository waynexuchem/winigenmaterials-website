import {approvedLogisticsAssets,assertLogisticsBoundary,isApprovedLogisticsFigure,assertScientificFigure} from './electrolyte-logistics-authority.mjs';
import {renderPage} from '../design/option-a/build.mjs';
import {finish2g} from './checkpoint-2g-authority.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {refineElectrolyteLogistics} from '../design/option-a/visual-refinement.mjs';
const page='products/custom-electrolyte-formulations.html';
const html=readFileSync(new URL('../'+page,import.meta.url),'utf8');
const hash=b=>createHash('sha256').update(b).digest('hex');
const images={
  "assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain-800w.jpg": "ff4dacade836dbc25f3ef021b7aab6983a347a3c581c62575a6d9b21dc1699c4",
  "assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain.jpg": "c926f3a1a38fe1cee3baa5a5b09f9a4d20ad7d3a938d70835e5692af1c007865",
  "assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain-1200w.webp": "f4f2cd1ccacd134cbe9696167493eb4f0be4943014637a6616fdc65813688e5f",
  "assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain.webp": "aeebde84e7f4426113fde0eb93aedee2ebf5eea7b1c1b9d376c479d20759dc3c",
  "assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain-1200w.jpg": "11ea299ecebf361618ef4f6712dbb7c3d7ee9ce9473f8c6f44868adc78ffccc7",
  "assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain-800w.webp": "d68639607f3b55afc44644f2b04b367f76eb29528c6b30ef65474bc73e92b539"
};
test('logistics uses the approved documentary image derivatives without authoring originals',()=>{
 for(const [path,sha]of Object.entries(images))assert.equal(hash(readFileSync(new URL('../'+path,import.meta.url))),sha,path);
 const manifest=readFileSync(new URL('../cloudflare-site/public-assets.txt',import.meta.url),'utf8').split('\n');
 for(const p of ['assets/css/electrolyte-logistics.css',...Object.keys(images)])assert(manifest.includes(p),p);
 assert(!manifest.some(p=>/original-cargo|documentary-master|anonymized-label-patches/.test(p)));
});
test('logistics remains scoped and generated deterministically',()=>{
 assert.equal(refineElectrolyteLogistics(page,html),html);
 for(const p of ['index.html','products.html','knowledge.html','private-orders/wq20261021-01.html'])assert.equal(refineElectrolyteLogistics(p,'untouched'),'untouched');
 assert.equal((html.match(/data-oa-logistics/g)||[]).length,1);
});
test('logistics keeps approved factual copy, responsive formats and early loading',()=>{
 const section=html.match(/<section class="oa-container oa-logistics"[\s\S]*?<\/section>/)[0];
 for(const text of ['Bulk electrolyte logistics with temperature-controlled shipping','Winigen supports research, pilot, and larger-volume electrolyte supply with coordinated cold-chain logistics when required.','Representative logistics image. Packaging configuration may vary by chemistry, quantity, and destination requirements.'])assert(section.includes(text));
 assert(section.includes('loading="eager" decoding="sync"'));
 assert(section.includes('type="image/webp"'));assert(section.includes('width="1600" height="1200"'));
 assert(section.includes('Bulk packaged electrolyte shipment prepared in temperature-controlled cargo with stainless drums on pallets.'));
 for(const p of Object.keys(images))assert(section.includes('/'+p));
 assert(!/20 tonnes|20 tons|certified|−?20\s*°/i.test(section));
});
test('logistics reserves image space and preserves compact responsive stacking',()=>{
 const css=readFileSync(new URL('../assets/css/electrolyte-logistics.css',import.meta.url),'utf8');
 assert(/aspect-ratio:\s*4\s*\/\s*3/.test(css));assert(/object-fit:\s*contain/.test(css));
 assert(/max-width:\s*800px/.test(css));assert(/grid-template-columns:\s*minmax\(0,\s*1fr\);/.test(css));
 assert(/padding:\s*21px 24px/.test(css));assert(/padding:\s*18px 20px/.test(css));
});

test('exact logistics boundary rejects extra/deleted assets and corrupted approved or baseline bytes',()=>{
 const manifest=readFileSync(new URL('../cloudflare-site/public-assets.txt',import.meta.url),'utf8').trim().split('\n');
 assertLogisticsBoundary(manifest);
 for(const bad of [[...manifest,'assets/images/unapproved.webp'].sort(),manifest.filter(p=>p!=='index.html'),manifest.filter(p=>p!==approvedLogisticsAssets[0]),[...manifest,'outputs/original-cargo.JPG'].sort()])assert.throws(()=>assertLogisticsBoundary(bad));
 for(const path of ['index.html','products/custom-electrolyte-formulations.html','sitemap.xml',...approvedLogisticsAssets])assert.throws(()=>assertLogisticsBoundary(manifest,p=>p===path?Buffer.from('corrupt'):readFileSync(new URL('../'+p,import.meta.url))));
});
test('documentary exemption is confined to this exact approved photo and section; scientific protections remain strict',()=>{
 const figure=html.match(/<figure class="oa-logistics-figure">[\s\S]*?<\/figure>/)[0];
 assert(isApprovedLogisticsFigure(page,figure,html));
 assert(!isApprovedLogisticsFigure('knowledge.html',figure,html));
 assert(!isApprovedLogisticsFigure(page,figure,figure));
 const science=figure.replace('src="/assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain.jpg"','src="/assets/images/mxene/sem.png"');
 assert(!isApprovedLogisticsFigure(page,science,html.replace(figure,science)));
 for(const scientific of ['<figure><img src="SEM.png" alt="SEM"></figure>','<figure class="oa-logistics-figure"><img src="cycling.svg" alt="Cycling plot"></figure>'])assert.throws(()=>assertScientificFigure(scientific,page));
 assert.throws(()=>assertScientificFigure('<figure data-oa-branding="margin"><img src="xrd.png"></figure>',page));
 assert.doesNotThrow(()=>assertScientificFigure('<figure data-oa-branding="embedded"><img src="sem.png"></figure>',page));
});
test('full source generation keeps one correctly fingerprinted logistics sheet in a stable cascade position',async()=>{
 const sheet='assets/css/electrolyte-logistics.css',token=hash(readFileSync(new URL('../'+sheet,import.meta.url))).slice(0,12);
 let generated=html;
 for(let i=0;i<3;i++){
  const next=await finish2g(page,await renderPage(page,generated));assert.equal(next,generated);
  assert.equal((next.match(/href="[^" ]*electrolyte-logistics\.css[^" ]*"/g)||[]).length,1);
  assert(next.includes(`href="/${sheet}?v=${token}"`));
  assert(next.indexOf('/'+sheet)<next.indexOf('/assets/css/option-a.css'));
  generated=next;
 }
 const duplicated=html.replace('</head>',`<link rel="stylesheet" href="/${sheet}?v=stale"></head>`);
 assert.equal(refineElectrolyteLogistics(page,duplicated),html);
});
