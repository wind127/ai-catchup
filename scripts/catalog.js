import { readFileSync, readdirSync } from 'node:fs';
import { isoDay, ROLES, TAGS, ACCESS, recent } from '../src/engine.js';

export const edition = JSON.parse(readFileSync('data/edition.json','utf8'));
export const entries = readdirSync('data').filter(x=>x.endsWith('.json') && x!=='edition.json')
  .sort().flatMap(file=> JSON.parse(readFileSync('data/'+file,'utf8'))).sort(recent);

const text = v => typeof v==='string' && v.trim().length>0 && !/[<>\u0000-\u0008]/.test(v);
function source(v) {
  try {
    const url = new URL(v);
    return text(v) && url.protocol==='https:' && url.hostname.includes('.') && !url.username && !url.password;
  } catch { return false; }
}
export function validate(rows, ed=edition) {
  const errors=[], ids=new Set(), names=new Set();
  if (!isoDay(ed.asOf)||!isoDay(ed.coverageStart)||ed.asOf<ed.coverageStart) errors.push('edition');
  if (!Array.isArray(rows)||!rows.length) return [...errors,'empty catalog'];
  for (const row of rows) {
    if (!row || typeof row!=='object'||Array.isArray(row)) { errors.push('invalid row'); continue; }
    const err = key=>errors.push(String(row.id)+' / '+key);
    if (typeof row.id!=='string'|| !/^[a-z][a-z0-9-]{1,70}$/.test(row.id)|| ids.has(row.id)) err('id');
    ids.add(row.id);
    if (!isoDay(row.date)||row.date>ed.asOf||row.date<ed.coverageStart) err('date');
    for (const k of ['product','title','summary','before','after','limit','publisher','sample']) if (!text(row[k])) err(k);
    if (names.has(row.title)) err('duplicate title');
    names.add(row.title);
    for (const [key,allowed] of [['roles',ROLES],['tags',TAGS]]) {
      const list=row[key];
      if (!Array.isArray(list)||!list.length||new Set(list).size!==list.length||list.some(v=>typeof v!=='string'||!Object.hasOwn(allowed,v))) err(key);
    }
    if (typeof row.access!=='string'||!Object.hasOwn(ACCESS,row.access)) err('access');
    if (!source(row.source)) err('source');
    if (row.access==='unlocked' && (!row.previousSource || row.previousSource===row.source)) err('previousSource');
    if (row.previousSource && !source(row.previousSource)) err('previousSource format');
    if (row.currentSource && !source(row.currentSource)) err('currentSource format');
    if (!Array.isArray(row.try)||row.try.length!==3||!row.try.every(text)) err('try');
  }
  return errors;
}
