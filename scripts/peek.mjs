import { readFile } from 'node:fs/promises';
const l = JSON.parse(await readFile('.cache/latest.json','utf8'));
for (const [k,v] of Object.entries(l.data)) {
  const r=v.results.at(-1), n=new Map(r.entities.map(e=>[e.id,e])), m=new Map();
  for(const c of r.cells_4w.cells){ const o=m.get(c.entity_id)??{n:0,s:0}; o.n+=c.mentions; o.s+=(c.mean_rank??0)*c.mentions; m.set(c.entity_id,o); }
  console.log('##',k,'official:',v.history.entities.map(e=>e.name).join(' / '));
  for(const [id,o] of [...m].filter(([,o])=>o.n).sort((a,b)=>b[1].n-a[1].n||a[1].s/a[1].n-b[1].s/b[1].n).slice(0,24)) console.log(o.n,(o.s/o.n).toFixed(1),n.get(id)?.name,'|',n.get(id)?.slug);
}
