import { ROLES,TAGS,ACCESS,FREE,DOMESTIC,PERIODS,brief,makeProfile,isoDay } from './engine.js';
import { icon } from './icons.js';
import { poster } from './poster.js';

const items = __CATALOG__;
const edition = __EDITION__;
const byId = new Map(items.map(e=>[e.id,e]));
const $ = selector => document.querySelector(selector);
const escapeHTML = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const day = s => s.replaceAll('-','.');
const periodName = p => '近 '+PERIODS[p.months];
const roleName = p => ROLES[p.role][0];
const external = (url,label)=>`<a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}${icon('link')}</a>`;
const action = (op,body,id='',cls='')=>`<button class="${cls}" data-action="${op}" data-id="${id}">${body}</button>`;
const options = (obj,render)=>Object.entries(obj).map(([k,v])=>`<option value="${k}">${render(v)}</option>`).join('');
const storeKey = 'ai-catchup.v1.';
function read(key) {
  try {
    const data=JSON.parse(localStorage.getItem(storeKey+key));
    if(Array.isArray(data)) return new Set(data.filter(id=>byId.has(id)));
  } catch { /* Storage may be disabled on file URLs. */ }
  return new Set();
}
const saved=read('saved'), done=read('done');
let p, freeOnly, report, shelf, noticeTimer, tool;
window.addEventListener('storage',event=>{
  if(event.storageArea!==localStorage) return;
  const changed=key=>event.key===null||event.key===storeKey+key;
  if(!changed('saved')&&!changed('done')) return;
  for(const [key,set] of [['saved',saved],['done',done]]) {
    if(!changed(key)) continue;
    set.clear();
    for(const id of read(key)) set.add(id);
  }
  if(changed('saved')&&$('#library').open&&shelf==='saved') updateLibrary();
  else syncButtons();
});

function notice(message) {
  const box=$('#notice');
  const parent=$('#detail').open?$('#detail'):$('#library').open?$('#library'):document.body;
  parent.append(box);
  box.textContent=message;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{ box.textContent=''; },2400);
}
function toggle(set,id) {
  set.has(id)?set.delete(id):set.add(id);
  try {
    localStorage.setItem(storeKey+(set===saved?'saved':'done'),JSON.stringify([...set]));
    notice(set===saved?(set.has(id)?'已收藏到本机':'已取消收藏'):(set.has(id)?'已记录这次练习':'已撤销完成标记'));
  } catch { notice('本机未开启存储，本次记录仅在当前页面有效'); }
  syncButtons();
}
function syncButtons() {
  $('#count').textContent=saved.size?' '+saved.size:'';
  document.querySelectorAll('[data-action="save"],[data-action="done"]').forEach(button=>{
    const save=button.dataset.action==='save', id=button.dataset.id;
    const active=(save?saved:done).has(id);
    button.setAttribute('aria-pressed',active);
    if(save) button.setAttribute('aria-label',(active?'取消收藏':'收藏')+' · '+byId.get(id).title);
    else button.innerHTML=icon('check')+(active?'已完成练习':'标记为已完成');
  });
  document.querySelectorAll('[data-complete]').forEach(el=>{el.hidden=!done.has(el.dataset.complete);});
}
const saveBtn=e=>`<button data-action="save" data-id="${e.id}" class="save" aria-label="收藏 · ${escapeHTML(e.title)}">${icon('save')}</button>`;
const complete=e=>`<span class="complete" data-complete="${e.id}" hidden>已练习</span>`;
const badge=e=>`<span class="badge ${e.access}">${ACCESS[e.access]}</span>`;
const meta=e=>`<div class="meta"><b>${escapeHTML(e.product)}</b><time datetime="${e.date}">${day(e.date)}</time>${badge(e)}${complete(e)}</div>`;
const sources=e=>`<div class="sources">${external(e.source,e.publisher+' 原文') }
  ${e.previousSource?external(e.previousSource,'此前的付费条件'):''}
  ${e.currentSource?external(e.currentSource,'使用说明'):''}</div>`;
const requirements=e=>`<p class="limit"><strong>使用条件</strong> ${escapeHTML(e.limit)}</p>`;
const compare=e=>`<dl><dt>过去</dt><dd>${escapeHTML(e.before)}</dd><dt>现在</dt><dd>${escapeHTML(e.after)}</dd></dl>`;

function rows(list) {
  return list.map(e=>`<div class="row">
    <button class="openrow" data-action="detail" data-id="${e.id}">
      <span class="topic ${e.tags[0]}">${icon(e.tags[0])}</span>
      <span class="textcol"><b>${escapeHTML(e.title)}</b><span class="rowmeta">${escapeHTML(e.product)} · ${TAGS[e.tags[0]]} ${badge(e)}${complete(e)}<span class="small-date">${day(e.date)}</span></span></span>
      <time datetime="${e.date}">${day(e.date)}</time>
    </button>${saveBtn(e)}</div>`).join('');
}
function preview() {
  const featured=[];
  const tags=new Set();
  for (const e of items) {
    if(tags.has(e.tags[0]) || !FREE.has(e.access) || e.roles.length<2) continue;
    tags.add(e.tags[0]);
    featured.push(e);
    if (featured.length===4) break;
  }
  $('#recent').innerHTML=rows(featured.length?featured:items.slice(0,4));
  syncButtons();
}

function updateLibrary() {
  const q=$('#find').value.trim().toLowerCase(), kind=$('#kind').value;
  const savedView=shelf==='saved';
  const list=items.filter(e=>{
    if(savedView&&!saved.has(e.id)) return false;
    if(kind==='free'&&!FREE.has(e.access) || kind==='unlocked'&&e.access!=='unlocked')return false;
    return [e.title,e.product,e.publisher,e.summary,...e.tags.map(t=>TAGS[t])].join(' ').toLowerCase().includes(q);
  });
  $('#results').innerHTML=`<p class="muted" role="status">共 ${list.length} 条 · ${savedView?'仅保存在此浏览器':'按收录事件日期倒序'}</p>`+
    (list.length ? rows(list) : `<p class="empty">${savedView&&!saved.size?'还没有收藏。点击变化旁的书签，就能在这里找回来。':'没有匹配的变化，换个关键词或费用条件试试。'}</p>`);
  syncButtons();
}
function library(name) {
  shelf=name;
  $('#libname').textContent=name==='saved'?'我的收藏':'更新档案';
  $('#find').value='';
  $('#kind').value='all';
  updateLibrary();
  $('#library').showModal();
  $('#find').focus({preventScroll:true});
}
function openModal(content) {
  // Preserve the same live region between dialog renders.
  document.body.append($('#notice'));
  const box=$('#detail');
  box.innerHTML=`<button class="close" data-action="close" aria-label="关闭">${icon('x')}</button>`+content;
  box.showModal();
  box.scrollTop=0;
  syncButtons();
}
function detail(e,practice=false) {
  openModal(`<article>
    ${meta(e)}<h2 id="itemname">${escapeHTML(e.title)}</h2>
    ${practice?'':`<p>${escapeHTML(e.summary)}</p>${compare(e)}`}
    ${requirements(e)}${sources(e)}
    <section class="practice" tabindex="-1">
      <h3>${icon('clock')} 十分钟试一试</h3>
      <p class="muted">请在 ${escapeHTML(e.product)} 中使用模拟材料。登录、开通和排队时间另计。</p>
      <ol>${e.try.map(step=>`<li>${escapeHTML(step)}</li>`).join('')}</ol>
      <div class="sample"><b>练习材料</b>${action('copy',icon('copy')+'复制材料',e.id,'text')}
        <p id="sample" tabindex="0">${escapeHTML(e.sample)}</p></div>
      <div class="dialogactions">${action('done','',e.id,'primary') }${saveBtn(e)}${action('close','关闭','','text')}</div>
    </section>
  </article>`);
}
function about() {
  openModal(`<article class="about"><h2 id="itemname">收录与排序说明</h2>
  <h3>这是一份有截止日期的精选简报</h3>
  <p>本期收录 ${day(edition.coverageStart)} 至 ${day(edition.asOf)} 的 ${items.length} 项变化。按厂商公告或生效日期归档，并非所有更新的实时清单。时间段从本期截止日往前推算，含起止两天。</p>
  <h3>为什么只选这几件？</h3>
  <p>按职业、时间、工具和任务筛选，优先考虑常做的事、明确的免费入口和较新的变化。前三项尽量覆盖不同任务和产品。可跳过的条目基于职业和主要任务判断，你可以自行查看原文。</p>
  <p>「国内工具」包括${[...DOMESTIC].join('、')}。这一分组仅方便查找熟悉的产品，能否使用以个人账号为准。</p>
  <h3>能免费用吗？</h3>
  <p>「从付费到免费」需同时提供过去和现在的依据。「含免费入口」只说明有免费额度或免费套餐，不保证一直免费。地区、语言、账号和组织权限都可能影响使用。条件不明的更新不计入免费。</p>
  <h3>数据保存在哪里？</h3>
  <p>职业、时间和筛选条件只写入网址井号后，分享链接时会一并带上。收藏和练习记录放在当前浏览器里。本站不调用模型，不上传材料。外部工具按其各自条款处理数据。</p>
  ${external('https://github.com/wind127/ai-catchup','查看开源项目')}</article>`);
}

function pick(e,i) {
  return `<article class="pick">
    <div class="kicker">${i===0?'今天先试这个':'0'+(i+1)} <span>·</span> ${TAGS[e.tags[0]]}${saveBtn(e)}</div>
    <h3>${escapeHTML(e.title)}</h3>${meta(e)}
    <p>${escapeHTML(e.summary)}</p>${compare(e)}${requirements(e)}
    <div class="actions">${action('practice',icon('clock')+'十分钟试一试',e.id,i===0?'primary':'secondary')}${sources(e)}</div>
  </article>`;
}
function costSection() {
  const {freebies,unlocked}=report;
  const other=freebies.filter(e=>e.access==='free');
  return `<section class="extra">
    <h2>哪些现在能免费用？</h2>
    ${unlocked.length?`<h3>从付费到免费</h3>${rows(unlocked)}`:'<p>本期所选范围内，没有收录证据充分的付费转免费变化。</p>'}
    ${other.length?`<details><summary>另有 ${other.length} 项含免费入口，查看条件</summary>${rows(other)}</details>`:''}
    <p class="muted">免费入口可能有地区、账号或用量限制，点开条目查看具体条件和依据。</p>
  </section>`;
}
function skipList() {
  const first=new Map();
  for (const e of report.skip) {
    if (!first.has(e.tags[0])) first.set(e.tags[0],e);
    if (first.size===2) break;
  }
  return [...first.values()];
}
function skipSection() {
  const examples=skipList();
  return examples.length?`<section class="extra"><h2>这些可以先跳过</h2>
    <p>如果你目前只关注${roleName(p)}，下面的变化可以等用到时再看。</p>
    ${examples.map(e=>`<div class="skip"><b>暂时不做${TAGS[e.tags[0]]}？</b>${action('detail',escapeHTML(e.product)+' · '+escapeHTML(e.title)+icon('next'),e.id,'text')}</div>`).join('')}
    </section>`:'';
}
function urlFor(profile,free,product='') {
  const q=new URLSearchParams({role:profile.role});
  if(profile.since) q.set('since',profile.since);
  else q.set('months',String(profile.months));
  if(profile.task) q.set('task',profile.task);
  if(product) q.set('tool',product);
  if(free) q.set('free','1');
  return '#brief?'+q;
}
function routeTo(hash) {
  if(location.hash===hash) render();
  else location.hash=hash;
}
function filtered(task,free,product='') {
  const next={...p,task};
  history.replaceState(null,'',urlFor(next,free,product));
  render(true);
}
function render(keepPosition=false) {
  for(const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  const [page,params]=location.hash.split('?');
  const input=Object.fromEntries(new URLSearchParams(params));
  if(input.since&&(!isoDay(input.since)||input.since>edition.asOf)) {
    delete input.since; notice('链接日期无效，已按默认时段显示');
  }
  const isReport=page==='#brief';
  $('#home').hidden=isReport;
  $('#report').hidden=!isReport;
  document.body.classList.toggle('brief',isReport);
  if (!isReport) {
    document.title='AI CatchUp · 我错过了什么？';
    if(p) { $('#headline').focus({preventScroll:true}); window.scrollTo(0,0); }
    return;
  }
  p=makeProfile(input,edition);
  freeOnly=input.free==='1';
  $('#role').value=p.role;
  $('#period').value=p.since?'custom':String(p.months);
  $('#since').value=p.since;
  showCustom();
  const products=[...new Set(items.filter(e=>e.roles.includes(p.role)).map(e=>e.product))].sort((a,b)=>a.localeCompare(b,'zh'));
  tool=products.includes(input.tool)||input.tool==='domestic'?input.tool:'';
  report=brief(items,p,freeOnly,tool);
  document.title=roleName(p)+'简报 · AI CatchUp';
  const {picks,all,matched}=report;
  const tasks=[...new Set(items.filter(e=>e.roles.includes(p.role)).flatMap(e=>e.tags))];
  if(p.task&&!tasks.includes(p.task)) tasks.push(p.task);
  const empty = freeOnly&&matched.length?'符合条件的变化里，暂时没有明确的免费入口。':'这段时间内，编辑库还没有收录符合条件的变化。';
  $('#report').innerHTML=`
  <div class="topline">${action('change',icon('back')+'调整选择','','text')}${picks.length?action('poster',icon('images')+'存为图片','','text'):''}${action('export',icon('download')+'导出简报','','text')}</div>
  <h1 id="briefname" tabindex="-1">${roleName(p)}<span> · </span>${p.since?'我的':periodName(p)}简报</h1>
  <p class="range">${day(p.start)} — ${day(p.end)} · 按本期截止日计算</p>
  ${p.partial?`<p class="warning">当前内容从 ${day(edition.coverageStart)} 开始收录，更早的部分未覆盖。</p>`:''}
  <div class="filters">
    <select id="task" aria-label="关注任务"><option value="">全部任务</option>${tasks.map(k=>`<option value="${k}" ${p.task===k?'selected':''}>${TAGS[k]}</option>`).join('')}</select>
    <select id="tool" aria-label="常用工具"><option value="">全部工具</option>
      <option value="domestic" ${tool==='domestic'?'selected':''}>国内工具</option>
      ${products.map(name=>`<option value="${escapeHTML(name)}" ${tool===name?'selected':''}>${escapeHTML(name)}</option>`).join('')}
    </select>
    <label><input id="free" type="checkbox" ${freeOnly?'checked':''}>只看有免费入口的推荐</label>
  </div>
  <p class="countline" role="status">筛出 <strong>${all.length}</strong> 项${all.length?'，先看这 '+picks.length+' 项就够了':''}</p>
  ${picks.length?picks.map(pick).join(''):`<div class="empty"><p>${empty}</p>
    ${p.task||freeOnly||tool?action('reset','清除筛选','','secondary'):''} ${action('change','换个时段','','secondary')}</div>`}
  ${all.length>picks.length?`<details class="more"><summary>其余 ${all.length-picks.length} 项相关变化</summary>${rows(all.slice(picks.length))}</details>`:''}
  ${costSection()}${skipSection()}
  <div class="bottomline">${action('change',icon('back')+'重新选择','','text')}${action('export',icon('download')+'保存这份简报','','secondary')}</div>`;
  syncButtons();
  if(!keepPosition) {
    $('#briefname').focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}

function download() {
  const md=['# AI CatchUp · '+roleName(p),p.start+' — '+p.end+' · '+(TAGS[p.task]||'全部任务')+(tool?' · '+(tool==='domestic'?'国内工具':tool):'')+(freeOnly?' · 仅免费入口':''),
    p.partial?'收录起点 '+edition.coverageStart+'，更早的部分未覆盖。':'','## 优先尝试'];
  const ref=e=>'['+e.product+' · '+e.title+']('+e.source+')';
  if (!report.picks.length) md.push('暂无符合条件的收录。');
  for(const e of report.picks) md.push('### '+ref(e),e.date+' · '+ACCESS[e.access],e.summary,'过去 · '+e.before,'现在 · '+e.after,
    '使用条件 · '+e.limit,'十分钟试一试',e.try.map((s,i)=>(i+1)+'. '+s).join('\n'),'练习材料\n\n> '+e.sample.replaceAll('\n','\n> '));
  if(report.all.length>3) md.push('## 其他相关变化',...report.all.slice(3).map(e=>ref(e)+' · '+e.limit));
  md.push('## 有免费入口的变化');
  if(!report.unlocked.length) md.push('所选范围内未收录证据充分的付费转免费变化。');
  for(const e of report.freebies) md.push(ref(e)+' · '+ACCESS[e.access]+' · '+e.limit+(e.previousSource?' [此前条件]('+e.previousSource+')':'')+(e.currentSource?' [使用说明]('+e.currentSource+')':''));
  if(skipList().length) md.push('## 可以先跳过',...skipList().map(e=>'暂时不做'+TAGS[e.tags[0]]+'时可跳过 '+ref(e)));
  md.push('来自 [AI CatchUp](https://github.com/wind127/ai-catchup) · 精选内容，实际开放条件请核对原文。');
  saveFile(new Blob([md.join('\n\n')],{type:'text/markdown;charset=utf-8'}),'md');
}
function saveFile(file,ext) {
  const link=document.createElement('a');
  link.download='AI-CatchUp-'+p.role+'-'+p.end+'.'+ext;
  link.href=URL.createObjectURL(file);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}
function showCustom() {
  const custom=$('#period').value==='custom';
  $('#custom').hidden=!custom;
  $('#since').required=custom;
  $('#since').disabled=!custom;
}
document.addEventListener('click',async event=>{
  const btn=event.target.closest('button[data-action]');
  if(!btn) return;
  const {action:op,id}=btn.dataset;
  switch(op) {
    case 'close': btn.closest('dialog').close(); break;
    case 'saved': case 'archive': library(op); break;
    case 'detail':case 'practice': detail(byId.get(id),op==='practice'); break;
    case 'about': about(); break;
    case 'save': case 'done':
      toggle(op==='save'?saved:done,id);
      if(op==='save'&&$('#library').open&&shelf==='saved') updateLibrary();
      break;
    case 'change': routeTo('#home'); break;
    case 'export': download(); break;
    case 'poster':
      try { saveFile(await poster(p,report.picks),'png'); }
      catch { notice('当前浏览器无法生成图片，可导出文字简报'); }
      break;
    case 'reset': filtered('',false); $('#task').focus(); break;
    case 'copy':
      try {
        await navigator.clipboard.writeText(byId.get(id).sample); notice('已复制练习材料');
      } catch {
        const range=document.createRange();
        range.selectNodeContents($('#sample'));
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
        notice('材料已选中，请手动复制');
      }
  }
});
$('#report').addEventListener('change',event=>{
  const id=event.target.id;
  filtered($('#task').value,$('#free').checked,$('#tool').value);
  $('#'+id).focus({preventScroll:true});
});
$('#choices').addEventListener('submit',event=>{
  event.preventDefault();
  routeTo(urlFor(makeProfile({role:$('#role').value,months:$('#period').value,since:$('#since').disabled?'':$('#since').value},edition),false));
});
$('#period').addEventListener('change',showCustom);
$('#find').addEventListener('input',updateLibrary);
$('#kind').addEventListener('change',updateLibrary);
for (const d of document.querySelectorAll('dialog')) {
  d.addEventListener('close',()=>{if (d.contains($('#notice'))) document.body.append($('#notice'));});
  d.addEventListener('click',e=>{
    if(e.target!==d) return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
  });
}
document.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});
$('#role').innerHTML=options(ROLES,v=>v[0]);
$('#period').innerHTML=options(PERIODS,v=>v)+'<option value="custom">自选起始日</option>';
$('#period').value='3';
$('#since').max=edition.asOf;
$('#issue').textContent='内容截至 '+day(edition.asOf);
$('#dateline').textContent='内容截至 '+day(edition.asOf)+'　·　'+items.length+' 项精选变化，均附官方来源';
window.addEventListener('hashchange',()=>render());
showCustom();
preview();
render();
