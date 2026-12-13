// UI and evaluation share this pure module. No wall clock and no network.
export const ROLES = {
  office: ['行政办公','meetings','planning','sheets','docs','slides','writing','automation'],
  student: ['学生 / 研究','research','docs','audio','slides','writing','code'],
  teacher: ['教师 / 培训','research','slides','docs','meetings','writing','audio'],
  ops: ['运营 / 市场','planning','sheets','writing','images','slides','video','automation'],
  creator: ['内容创作','video','images','writing','audio','research'],
  design: ['设计 / 视觉','images','video','slides','planning'],
  dev: ['开发 / 技术','code','automation','docs','research'],
  life: ['日常生活','audio','planning','shopping','images','writing']
};
export const TAGS = {
  docs:'文档处理', sheets:'数据表格', slides:'演示汇报', meetings:'会议纪要',
  research:'学习研究', images:'图片设计', video:'视频制作', code:'编程开发',
  writing:'写作润色', planning:'计划安排', audio:'音频与听译', automation:'自动化', shopping:'购物比选'
};
export const ACCESS = { free:'含免费入口', unlocked:'从付费到免费', paid:'需要付费', limited:'有使用条件' };
export const FREE = new Set(['free','unlocked']);
export const PERIODS = {1:'1 个月',3:'3 个月',6:'6 个月',12:'1 年'};

export function isoDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false;
  const t = Date.parse(value);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === value;
}

// JS month overflow (March 31 minus a month = March 3) is not a calendar month.
export function monthsBack(end, months) {
  if (!isoDay(end) || !Number.isInteger(months) || months < 0 || months > 120) throw Error('无效的时间范围');
  const d = new Date(end);
  const day = d.getUTCDate();
  d.setUTCMonth(d.getUTCMonth()-months,1);
  const last = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0));
  d.setUTCDate(Math.min(day,last.getUTCDate()));
  return d.toISOString().slice(0,10);
}

export function makeProfile(opts, edition) {
  opts ??= {};
  const role = typeof opts.role==='string' && Object.hasOwn(ROLES,opts.role) ? opts.role : 'office';
  const task = typeof opts.task==='string' && Object.hasOwn(TAGS,opts.task) ? opts.task : '';
  const since = opts.since;
  if (since && (!isoDay(since) || since > edition.asOf)) throw Error('请选择截至本期日期的有效日期');
  const months = Object.hasOwn(PERIODS,opts.months) ? Number(opts.months) : 3;
  const start = since || monthsBack(edition.asOf,months);
  return {role,task,since:since||'',months,start,end:edition.asOf,partial:start<edition.coverageStart};
}

export function recent(a,b) {
  return b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
}
export function inWindow(entries, p) {
  return entries.filter(item=>item.date>=p.start && item.date<=p.end).sort(recent);
}

// Emphasize the actual task, then access and recency. Never score by product or id.
export function score(item,p) {
  const [primary] = item.tags;
  const index = ROLES[p.role].indexOf(primary);
  const focus = p.task ? (primary===p.task ? 30 : 12) :
    ([0,32,28,22,18,15,12,10][index] || 0);
  const age = (Date.parse(p.end)-Date.parse(item.date))/86400000;
  const access = FREE.has(item.access) ? 8 : item.access==='paid' ? -4 : 0;
  return focus + access + 18*Math.exp(-age/45);
}

// Editorial grouping only. It makes no guarantee of local account availability.
export const DOMESTIC = new Set(['剪映','腾讯会议','飞书豆包工作伙伴','豆包','即梦 AI','开拍','千问','钉钉悟空']);
export function brief(entries, p, freeOnly=false, tool='') {
  const events = inWindow(entries,p);
  const toolFits=e=>!tool || (tool==='domestic'? DOMESTIC.has(e.product) : tool===e.product);
  const matched = events.filter(e => e.roles.includes(p.role) && (!p.task || e.tags.includes(p.task)) && toolFits(e));
  const ranked = matched.filter(e => !freeOnly || FREE.has(e.access))
    .sort((a,b)=> score(b,p)-score(a,p) || recent(a,b));
  const products = new Set(), topics = new Set(), picks = [];
  // An open-ended catch-up should not start with three versions of the same task.
  for (const diversify of p.task ? [false] : [true,false]) {
    for (const item of ranked) {
      if (picks.length===3) break;
      if (products.has(item.product) || (diversify && topics.has(item.tags[0]))) continue;
      picks.push(item);
      products.add(item.product);
      topics.add(item.tags[0]);
    }
  }
  const all = [...picks,...ranked.filter(i=>!picks.includes(i))];
  if (picks.length<3) picks.push(...all.slice(picks.length,3));
  const skip = events.filter(e=> toolFits(e) && !e.roles.includes(p.role) && !ROLES[p.role].includes(e.tags[0]) &&
      (!p.task || !e.tags.includes(p.task)) && !picks.some(pick=>pick.tags[0]===e.tags[0]));
  return {events,matched,all,picks,skip,
    unlocked:matched.filter(e=>e.access==='unlocked'),
    freebies:matched.filter(e=>FREE.has(e.access))};
}
