import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {renderSite} from './customer-site.mjs';

const root=path.resolve(import.meta.dirname,'..');
const origin='https://frontiercpx.com';
const excluded=new Set(['/404','/destination','/ventures','/crypto','/client-login','/forgot-password']);
const requiredPublic=['/','/solutions','/solutions/asset-finance','/solutions/invoice-finance','/services','/sectors','/about-us','/contact','/funding-network'];
const scenarios=[
  ['production',{VERCEL_ENV:'production'},true],
  ['production switched off',{VERCEL_ENV:'production',SEARCH_VISIBILITY:'off'},false],
  ['preview',{VERCEL_ENV:'preview',SEARCH_VISIBILITY:'on'},false],
  ['local',{},false],
  ['development',{VERCEL_ENV:'development'},false],
];
for(const [name,env,enabled] of scenarios){
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'frontier-search-'));
  try{
    await renderSite(root,out,{env});
    const routes=JSON.parse(fs.readFileSync(path.join(out,'route-inventory.json'),'utf8'));
    const sitemap=fs.readFileSync(path.join(out,'sitemap.xml'),'utf8');
    const urls=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
    const canonical=route=>origin+(route==='/'?'':route);
    const eligible=r=>r.status===200&&!excluded.has(r.route);
    assert.deepEqual(urls,routes.filter(eligible).map(r=>canonical(r.route)),name+': sitemap');
    assert.equal(new Set(urls).size,urls.length,name+': no duplicate sitemap URLs');
    for(const route of requiredPublic)assert(urls.includes(canonical(route)),name+': required public route '+route);
    for(const r of routes){
      const html=fs.readFileSync(path.join(out,r.file),'utf8');
      const directives=[...html.matchAll(/<meta name="robots" content="([^"]+)">/g)].map(m=>m[1]);
      assert.deepEqual(directives,[enabled&&eligible(r)?'index,follow':'noindex,nofollow'],name+': '+r.route+' robots');
      if(eligible(r))assert(html.includes('<link rel="canonical" href="'+canonical(r.route)+'">'),name+': canonical '+r.route);
    }
    const robots=fs.readFileSync(path.join(out,'robots.txt'),'utf8');
    if(enabled){
      assert.equal(robots,'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /route-inventory.json\n\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: CCBot\nDisallow: /\n\nSitemap: https://frontiercpx.com/sitemap.xml\n',name+': search crawlers allowed, selected training crawlers blocked');
    }else assert.equal(robots,'User-agent: *\nDisallow: /\n',name+': robots fail closed');
    console.log('Search visibility regression passed: '+name+' ('+routes.length+' routes, '+urls.length+' public sitemap entries)');
  }finally{fs.rmSync(out,{recursive:true,force:true});}
}
