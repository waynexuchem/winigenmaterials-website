import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url);
export const logisticsBoundary=JSON.parse(readFileSync(new URL('fixtures/electrolyte-logistics-boundary.json',import.meta.url)));
export const approvedLogisticsAssets=Object.freeze(Object.keys(logisticsBoundary.approvedLogisticsAssets).sort());
const sha=b=>createHash('sha256').update(b).digest('hex');
export function assertLogisticsBoundary(manifest,read=p=>readFileSync(new URL(p,root))){
 const baseline=Object.keys(logisticsBoundary.baselineAssets).sort();
 assert.equal(baseline.length,913);assert.equal(sha(baseline.join('\n')+'\n'),logisticsBoundary.baselineManifestSha256);
 assert.deepEqual(manifest,[...baseline,...approvedLogisticsAssets].sort());
 for(const p of approvedLogisticsAssets)assert.equal(sha(read(p)),logisticsBoundary.approvedLogisticsAssets[p],p);
 const page='products/custom-electrolyte-formulations.html';
 const withoutLogistics=read(page).toString().replace(/<section class="oa-container oa-logistics"[\s\S]*?<\/section>/,'').replace(/<link\b[^>]*href="\/assets\/css\/electrolyte-logistics\.css[^" ]*"[^>]*>/,'');
 assert.equal(sha(withoutLogistics),logisticsBoundary.baselineAssets[page],'all original Electrolytes page bytes outside the approved insertion');
 const sitemap=read('sitemap.xml').toString().replace('    <image:image><image:loc>https://www.winigenmaterials.com/assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain.jpg</image:loc></image:image>\n','');
 assert.equal(sha(sitemap),logisticsBoundary.baselineAssets['sitemap.xml'],'all original sitemap bytes except the exact single image association');
 // Only the approved page insertion and corresponding sitemap association may alter baseline bytes.
 for(const p of baseline)if(!['products/custom-electrolyte-formulations.html','sitemap.xml'].includes(p))assert.equal(sha(read(p)),logisticsBoundary.baselineAssets[p],p);
}
export function isApprovedLogisticsFigure(path,figure,html){
 if(path!=='products/custom-electrolyte-formulations.html')return false;
 const section=html.match(/<section class="oa-container oa-logistics" id="electrolyte-logistics"[^>]*>[\s\S]*?<\/section>/)?.[0];
 return !!section && section.includes(figure) && figure.startsWith('<figure class="oa-logistics-figure">') &&
 (figure.match(/<img\b/g)||[]).length===1 && figure.includes('src="/assets/images/electrolyte-logistics/electrolyte-logistics-cold-chain.jpg"') &&
 figure.includes('alt="Bulk packaged electrolyte shipment prepared in temperature-controlled cargo with stainless drums on pallets."') &&
 !/SEM|XRD|cycling|experimental graph/i.test(figure);
}
export function assertScientificFigure(figure,path){
 assert.match(figure,/data-oa-branding="(?:embedded|margin)"/,path);
 const linksChecked=/id="performance-(?:hc-nfpp|lnmo-cold)"/.test(figure)?figure.replace(/<a class="oa-performance-download" href="[^"]+\.png" download>[^<]+<\/a>/g,''):figure;
 assert.doesNotMatch(linksChecked,/<a[^>]*href="[^"]+\.(?:png|jpg|webp)"/,path);
 if(figure.includes('data-oa-branding="margin"'))assert.equal((figure.match(/data-oa-brand-margin/g)||[]).length,1,path);
}
