import { readFile, readdir } from 'node:fs/promises';
const l = JSON.parse(await readFile('.cache/latest.json','utf8'));
const short = (o, d=0) => Array.isArray(o) ? [o.length, ...o.slice(0,2).map((x)=>short(x,d+1))] : o && typeof o==='object' ? Object.fromEntries(Object.entries(o).slice(0,25).map(([k,v])=>[k,short(v,d+1)])) : typeof o==='string'&&o.length>60 ? o.slice(0,60)+'~' : o;
for (const [k,v] of Object.entries(l.data)) {
  const h=v.history; console.log('##', k, h ? Object.keys(h).join() : h);
  if(h){ const p=h.points??[]; console.log(p.length, JSON.stringify([...new Set(p.map(x=>x.week_start+'|'+x.model_id))]), JSON.stringify(p.filter(x=>x.model_id===null).slice(0,3))); }
}
const m=l.data.mouse; console.log(JSON.stringify(short(m.history))); console.log(JSON.stringify(short(m.results.at(-1))));
