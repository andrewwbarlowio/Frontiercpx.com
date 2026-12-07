import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {brandName, homeTitle, homeDescription, brandMark, canonicalUrl} from './search-metadata.mjs';
const root=path.resolve(import.meta.dirname,'..'), out=path.join(root,'dist');
const routes=JSON.parse(fs.readFileSync(path.join(out,'route-inventory.json'),'utf8'));
const sitemap=fs.readFileSync(path.join(out,'sitemap.xml'),'utf8');
const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(x=>x[1]);
const publicUrls=new Set(urls);
const titleMap=new Map(), descriptionMap=new Map();
let breadcrumbPages=0, eligiblePages=0;
for (const r of routes) {
  const html=fs.readFileSync(path.join(out,r.file),'utf8');
  const one=(regex,label)=>{const matches=[...html.matchAll(regex)];assert.equal(matches.length,1,r.route+': '+label);return matches[0][1]};
  const title=one(/<title>([^<]+)<\/title>/g,'title');
  const description=one(/<meta name="description" content="([^"]+)">/g,'description');
  const canonical=one(/<link rel="canonical" href="([^"]+)">/g,'canonical');
  assert.equal(one(/<meta property="og:title" content="([^"]+)">/g,'OG title'),title,r.route);
  assert.equal(one(/<meta name="twitter:title" content="([^"]+)">/g,'Twitter title'),title,r.route);
  assert.equal(one(/<meta property="og:description" content="([^"]+)">/g,'OG description'),description,r.route);
  assert.equal(one(/<meta name="twitter:description" content="([^"]+)">/g,'Twitter description'),description,r.route);
  assert.equal(one(/<meta property="og:url" content="([^"]+)">/g,'OG URL'),canonical,r.route);
  assert(html.includes('rel="icon" href="'+brandMark+'"'),r.route+': favicon');
  const publicPage=publicUrls.has(canonicalUrl(r.route));
  const blocks=[...html.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(x=>JSON.parse(x[1]));
  if (!publicPage) assert.equal(blocks.length,0,r.route+': no schema on excluded routes');
  if (publicPage) {
    eligiblePages++;
    assert.equal(canonical,canonicalUrl(r.route),r.route+': canonical');
    for (const [map,value] of [[titleMap,title],[descriptionMap,description]]) {
      if(!map.has(value))map.set(value,[]);
      map.get(value).push(r.route);
    }
  }
  for(const block of blocks) {
    assert.equal(block['@context'],'https://schema.org');
    for(const entity of block['@graph']) {
      if(entity['@type']==='BreadcrumbList') {
        breadcrumbPages++;
        assert(publicPage);
        assert.equal(entity.itemListElement.length,2);
        assert.deepEqual(entity.itemListElement.map(x=>x.position),[1,2]);
        for(const item of entity.itemListElement) {
          assert(item.name);
          assert(publicUrls.has(item.item),r.route+': breadcrumb URL in sitemap');
        }
        assert.equal(entity.itemListElement[1].item,canonical);
      }
    }
  }
  if(publicPage && /<p class="breadcrumb"><a href="(?:\/solutions|\/services|\/sectors)">[^<]+<\/a>\s*\/\s*[^<]+<\/p>/.test(html)) {
    assert(blocks.some(b=>b['@graph'].some(x=>x['@type']==='BreadcrumbList')),r.route+': visible breadcrumb markup');
  }
  if(r.route==='/') {
    assert.equal(homeTitle,'Frontier Capital Partners | Business Funding & Capital Solutions');
    assert.equal(title,homeTitle.replaceAll('&','&amp;'));
    assert.equal(description,homeDescription);
    assert(html.includes('Frontier Capital Partners works with owners'));
    assert.equal(blocks.length,1);
    const graph=blocks[0]['@graph'];
    const org=graph.find(x=>x['@type']==='Organization'), website=graph.find(x=>x['@type']==='WebSite');
    assert.equal(org.name,brandName);
    assert.equal(org.description,homeDescription);
    assert.equal(org.url,canonical);
    assert.equal(website.name,brandName);
    assert.equal(website.url,canonical);
    assert.equal(website.publisher['@id'],org['@id']);
    assert.equal(org.logo,canonicalUrl(brandMark));
    assert(!org.address && !org.sameAs,'Unverified business identity claims excluded');
  }
}
assert.equal(eligiblePages,urls.length);
assert(fs.existsSync(path.join(out,brandMark)));
for(const [name,n,rel] of [['favicon-16x16.png',16,'icon'],['favicon-32x32.png',32,'icon'],['favicon-48x48.png',48,'icon'],['apple-touch-icon.png',180,'apple-touch-icon']]) {
  const url='/assets/brand/'+name;
  const bytes=fs.readFileSync(path.join(out,url));
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a',name+': PNG signature');
  assert.equal(bytes.readUInt32BE(16),n,name+': width');
  assert.equal(bytes.readUInt32BE(20),n,name+': height');
  for(const r of routes) {
    const html=fs.readFileSync(path.join(out,r.file),'utf8');
    assert(html.includes('rel="'+rel+'" href="'+url+'"'),r.route+': '+name);
    assert(!html.includes('rel="icon" href="/assets/brand/bull-navy.svg"'),r.route+': no legacy bull favicon');
  }
}

const duplicates=map=>[...map.values()].filter(x=>x.length>1);
console.log(JSON.stringify({seoAudit:'pass',eligiblePages,breadcrumbPages,duplicateTitleGroups:duplicates(titleMap),duplicateDescriptionGroups:duplicates(descriptionMap)},null,2));
