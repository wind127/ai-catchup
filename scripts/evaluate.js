import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {brief,makeProfile,ROLES,PERIODS,TAGS,inWindow} from '../src/engine.js';
import {entries,edition,validate} from './catalog.js';

const fixed={coverageStart:'2026-01-01',asOf:'2026-12-13'};
const groups=[['开发集','cases'],['留出集','holdout']];
const read=name=>JSON.parse(readFileSync('tests/'+name+'.json','utf8'));
const label=e=>e?e.product+' · '+e.title:'无';
const hit=(rank,k)=>rank>0&&rank<=k;
assert.deepEqual(validate(entries),[]);
const report=[], tables=[];
let passed=true;
for (const [group,path] of groups) {
  const cases=read(path);
  assert.ok(cases.length>=16);
  assert.deepEqual(new Set(cases.map(c=>c.role)),new Set(Object.keys(ROLES)));
  for (const c of cases) {
    assert.ok(typeof c.free==='boolean'&&Object.hasOwn(PERIODS,c.months)&&
      (!c.task||Object.hasOwn(TAGS,c.task))&&c.need&&c.expected.length>0);
    const p=makeProfile(c,fixed);
    // Baseline uses exactly the same hard constraints, ordered by date alone.
    const control=inWindow(entries,p).filter(e=>e.roles.includes(c.role)&&
      (!c.task||e.tags.includes(c.task))&&(!c.free||['free','unlocked'].includes(e.access)));
    const candidate=brief(entries,p,c.free);
    assert.deepEqual(candidate.all.map(e=>e.id).sort(),control.map(e=>e.id).sort());
    for(const id of c.expected) assert.ok(control.some(e=>e.id===id),'不在评测范围的标注 '+id);
    const rank=list=>list.findIndex(e=>c.expected.includes(e.id))+1;
    report.push({group,...c,baseRank:rank(control),rank:rank(candidate.all),
      before:label(control[0]),after:label(candidate.all[0]),picks:candidate.picks.map(e=>e.id)});
  }
}
for(const group of [...groups.map(g=>g[0]),'合计']) {
  const all=report.filter(c=>group==='合计'||c.group===group);
  for(const key of ['baseRank','rank']){
    const fraction=k=>all.filter(c=>hit(c[key],k)).length/all.length;
    const fmt=k=>`${all.filter(c=>hit(c[key],k)).length}/${all.length} (${(100*fraction(k)).toFixed(1)}%)`;
    const line=[group,key==='baseRank'?'仅日期':'任务优先',fmt(1),fmt(3)].join(' | ');
    console.log(line);
    tables.push('| '+line+' |');
    if(group==='合计' && key==='rank' && (fraction(1)<.8||fraction(3)<.9)) passed=false;
  }
}
const changed=report.filter(c=>!hit(c.baseRank,1)||!hit(c.rank,1));
for(const c of changed) console.log(c.group,c.role,c.months,c.task,c.baseRank+' → '+c.rank,c.after);
const audit={windows:0,outOfBounds:0,paidInFree:0,conflicts:0,noEvidence:0};
for(const role of Object.keys(ROLES)) for(const months of Object.keys(PERIODS))
  for(const task of ['',...Object.keys(TAGS)]) for(const free of [false,true]){
    const p=makeProfile({role,months,task},edition);
    const result=brief(entries,p,free);
    audit.windows++;
    audit.outOfBounds+=result.all.filter(e=>e.date<p.start||e.date>p.end||!e.roles.includes(role)||task&&!e.tags.includes(task)).length;
    audit.paidInFree+=result.all.filter(e=>free&&!['free','unlocked'].includes(e.access)).length;
    audit.conflicts+=result.skip.filter(e=>e.roles.includes(role)||e.tags.includes(task)||result.picks.some(t=>t.tags[0]===e.tags[0])).length;
    audit.noEvidence+=result.unlocked.filter(e=>!e.previousSource||!e.source||e.previousSource===e.source).length;
  }
console.log(audit);
const details=['# 推荐评测记录','',
  '运行 npm run eval 可复测，npm run eval -- --write 更新本页。完整逐例输出在本地 .artifacts/evaluation.json。','',
  '## 评测方法','',
  '用例截止 '+fixed.asOf+'。两个 AI 评审分别阅读内容库，各自选出 1 至 4 个可接受结果。先用 24 条开发用例迭代。固定排序后再跑另一位评审的 16 条留出用例。两组都覆盖八类角色。标签来自同一资料库，输入组合和目标有交叉，不能代表真实用户。','',
  '去重后共有 '+new Set(report.map(c=>JSON.stringify([c.role,c.months,c.task,c.free]))).size+' 种输入。同一输入可能对应不同的期待。例如日常生活近一年的用例，有人想记录想法，有人想比价或规划聚餐。排序只知道角色时很难兼顾。用户可以进一步按任务和常用工具筛选，工具筛选不计入这组排名。','',
  '算法只收到职业、时段、可选任务和免费筛选。用例中的具体需求用来解释标注，不输入算法。对照组应用相同筛选条件后按日期倒序。结果中有至少一项属于可接受集合即命中，前三命中不要求三项全对。验收门槛按总计首项 80%、前三 90% 计算。','',
  '| 用例 | 排序 | 首项命中 | 前三命中 |','| --- | --- | --- | --- |',...tables,'',
  '## 评测推动的调整','',
  '1. 按时间排序时，学生首页前三是改海报、实时翻译和听写，没出现复习工具。改为按职业常做的任务赋分，再考虑开放条件与公告距截止日的天数。主动选了任务时，主标签优先于次标签。代码中没有按产品或条目 ID 加分。前几项尽量覆盖不同任务和产品。','2. 最初指定编程任务后，行政角色可能一边收到编程推荐、一边看到跳过编程的建议。现已排除选中任务和前三项的主任务，并加入回归测试。','3. 补齐付费转免费历史来源，收紧空条目、数组伪装枚举和异常链接校验。','',
  '## 任一方案首位未命中的用例','',
  '名次大于 3 表示首屏三项未命中。查看 [开发集](../tests/cases.json) 和 [留出集](../tests/holdout.json) 可见对应目标。','',
  '| 场景 | 按日期的首条 | 当前首条 | 首个合格结果排名 |','| --- | --- | --- | --- |',
  ...changed.map(c=>`| ${c.group} · ${ROLES[c.role][0]} · ${c.months} 个月 · ${TAGS[c.task]||'全部'}${c.free?' · 免费':''} | ${c.before} | ${c.after} | ${c.baseRank} → ${c.rank} |`),'',
  '## 内容与边界','',
  `当前编辑版 ${edition.asOf} 有 ${entries.length} 条。遍历 ${audit.windows} 个组合，含无匹配结果。时间、职业或任务越界 ${audit.outOfBounds} 次，付费或条件未明混入免费推荐 ${audit.paidInFree} 次，跳过建议冲突 ${audit.conflicts} 次，付费转免缺成对链接 ${audit.noEvidence} 次。`,'',
  '程序检查链接格式与必填字段。来源是否准确、当地能否使用、练习耗时需要另外核验。未测真实用户留存、传播、焦虑改善或节省时间。新增版本时保留这次的时间窗，另建当期标注集，避免通过修改旧目标抬高得分。',''
].join('\n');
mkdirSync('.artifacts',{recursive:true});
writeFileSync('.artifacts/evaluation.json',JSON.stringify({fixed,report,audit},null,2));
if(process.argv.includes('--write')) writeFileSync('docs/EVALUATION.md',details);
if(!passed||Object.entries(audit).some(([k,v])=>k!=='windows'&&v!==0)) process.exitCode=1;
