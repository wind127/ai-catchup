import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { entries, edition, validate } from './catalog.js';

const errors = validate(entries);
if(errors.length)throw Error(errors.join('\n'));
const bundle = await build({
  entryPoints:['src/app.js'],bundle:true,minify:true,write:false,platform:'browser',
  target:['es2022'],format:'iife',charset:'utf8',
  define:{__CATALOG__:JSON.stringify(entries),__EDITION__:JSON.stringify(edition)}
});
const read=name=>readFile('src/'+name,'utf8');
const [flight,css] = await Promise.all([read('flight.svg'),read('styles.css')]);
const page=(await read('index.html'))
  .replace('<!--FLIGHT-->',()=>flight)
  .replace('/*STYLE*/',()=>css)
  .replace('/*APP*/',()=>bundle.outputFiles[0].text);
await mkdir('dist',{recursive:true});
await writeFile('dist/index.html',page);
await writeFile('dist/.nojekyll','');
if (process.argv.includes('--page')) {
  await mkdir('docs',{recursive:true});
  await writeFile('docs/index.html',page);
  await writeFile('docs/.nojekyll','');
}
console.log('AI CatchUp · '+edition.asOf+' · '+entries.length+' 条 · '+Math.ceil(Buffer.byteLength(page)/1024)+' KiB');
