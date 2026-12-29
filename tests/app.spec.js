import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {entries,edition} from '../scripts/catalog.js';
import {ROLES,PERIODS,brief,makeProfile,DOMESTIC} from '../src/engine.js';

const url=pathToFileURL(resolve('dist/index.html')).href;
const errors = new WeakMap();
test.beforeEach(async({page})=>{
  errors.set(page,[]);
  page.on('pageerror',e=>errors.get(page).push(e.message));
});
test.afterEach(async({page})=>{expect(errors.get(page)).toEqual([]);});

test('分享图离线生成，仅包含本次推荐，无网络请求',async({page,context},info)=>{
  const requests=[];
  page.on('request',req=>{if(/^https?:/.test(req.url())) requests.push(req.url());});
  await context.setOffline(true);
  await page.goto(url+'#brief?role=office&months=3');
  const download=page.waitForEvent('download',{timeout:6000});
  await page.locator('[data-action=poster]').click();
  const file=await download;
  const png=await readFile(await file.path());
  expect(png.readUInt32BE(16)).toEqual(1080);
  expect(png.readUInt32BE(20)).toEqual(1440);
  expect(png.length).toBeGreaterThan(25000);
  await file.saveAs('.artifacts/'+info.project.name+'-poster.png');
  expect(requests).toEqual([]);
});

test('窄屏表单、长工具名和选择日期不会横向溢出',async({page})=>{
  for(const width of [320,375,561,768,1024]){
    await page.setViewportSize({width,height:820});
    await page.goto('/');
    await page.locator('#period').selectOption('custom');
    await page.locator('#role').selectOption('dev');
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
    expect(await fits()).toBeTruthy();
    await page.locator('#since').fill('2026-01-01');
    await page.locator('.generate').click();
    await page.locator('#tool').selectOption('GitHub Copilot Evals');
    expect(await fits()).toBeTruthy();
    await page.locator('nav [data-action=archive]').click();
    expect(await page.locator('#library').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  }
});

test('从职业选择到简报和 Markdown 导出，含历史费用及出处',async({page})=>{
  await page.goto('/');
  await page.locator('#role').selectOption('office');
  await page.locator('#period').selectOption('12');
  await page.locator('.generate').click();
  await expect(page.locator('#briefname')).toContainText('行政办公');
  await expect(page.locator('.warning')).toContainText('未覆盖');
  await expect(page.locator('.pick')).toHaveCount(3);
  await expect(page.locator('.pick').first()).toContainText('过去');
  await expect(page.locator('.skip').first()).toBeVisible();
  await expect(page.locator('.extra .unlocked').first()).toBeVisible();
  await page.locator('#free').check();
  await expect(page.locator('.pick .paid,.pick .limited')).toHaveCount(0);
  await page.locator('#task').selectOption('writing');
  await expect(page.locator('#task')).toHaveValue('writing');
  const future=page.waitForEvent('download');
  await page.getByRole('button',{name:'导出简报'}).click();
  const download=await future;
  expect(download.suggestedFilename()).toMatch(/office-.*\.md$/);
  const md=await readFile(await download.path(),'utf8');
  expect(md).toContain('写作润色');
  expect(md).toContain('此前条件');
  expect(md).toContain('练习材料');
  await page.reload();
  await expect(page.locator('#task')).toHaveValue('writing');
  await expect(page.locator('#free')).toBeChecked();
  await page.goBack();
  await expect(page.locator('#choices')).toBeVisible();
  await expect(page.locator('#period')).toHaveValue('12');
});

test('动态日期边界、空结果、异常链接都给出可操作的反馈',async({page})=>{
  await page.goto('/');
  await page.locator('#period').selectOption('custom');
  await page.locator('#since').fill('2099-12-01');
  await page.locator('.generate').click();
  await expect(page.locator('#choices')).toBeVisible();
  await page.locator('#since').fill(edition.asOf);
  await page.locator('.generate').click();
  await expect(page.locator('.range')).toContainText(edition.asOf.replaceAll('-','.'));
  await expect(page.locator('.pick')).toHaveCount(entries.filter(e=>e.roles.includes('office')&&e.date===edition.asOf).slice(0,3).length);
  await page.goto('/#brief?role=__proto__&since=2026-02-30&task=constructor&tool=%22%3E%3Csvg%3E');
  await expect(page.locator('#briefname')).toContainText('行政办公');
  await expect(page.locator('#task')).toHaveValue('');
  await expect(page.locator('#tool')).toHaveValue('');
  await expect(page.locator('.pick')).toHaveCount(3);
  await page.locator('.topline [data-action=change]').click();
  await expect(page.locator('#period')).toHaveValue('3');
  await expect(page.locator('#since')).toBeDisabled();
});

test('两个标签页轮流收藏和清空，不覆盖另一页的选择',async({page,context})=>{
  const other=await context.newPage();
  for(const tab of [page,other]) {
    await tab.goto('/');
    await tab.locator('nav [data-action=archive]').click();
  }
  await page.locator('#results .save').first().click();
  await expect(other.locator('#results .save').first()).toHaveAttribute('aria-pressed','true');
  await other.locator('#results .save').nth(1).click();
  await expect(page.locator('#count')).toHaveText('2');
  await page.keyboard.press('Escape');
  await page.locator('nav [data-action=saved]').click();
  await expect(page.locator('#results .row')).toHaveCount(2);
  await other.evaluate(()=>localStorage.clear());
  await expect(page.locator('#results .empty')).toBeVisible();
});

test('更新档案查询、条件切换、嵌套弹窗、收藏与完成可回访',async({page})=>{
  await page.goto('/');
  await page.locator('nav [data-action=archive]').click();
  await expect(page.locator('#results .row')).toHaveCount(entries.length);
  await page.locator('#find').fill('没有这样的工具XYZ');
  await expect(page.locator('#results .empty')).toBeVisible();
  await page.locator('#find').fill('');
  await page.locator('#kind').selectOption('unlocked');
  await expect(page.locator('#results .row')).toHaveCount(entries.filter(e=>e.access==='unlocked').length);
  await page.locator('#find').fill('Gmail');
  await page.locator('#results .openrow').first().click();
  await expect(page.locator('#detail .sources a')).toHaveCount(2);
  await page.locator('#detail .save').click();
  await page.locator('#detail [data-action=done]').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#library')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.reload();
  await page.locator('nav [data-action=saved]').click();
  await expect(page.locator('#results .row')).toHaveCount(1);
  await expect(page.locator('#results .complete')).toBeVisible();
  await page.locator('#results .save').click();
  await expect(page.locator('#results .empty')).toContainText('还没有收藏');
});

test('十分钟实践可复制材料，剪贴板禁用时选中文字',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/#brief?role=student&months=3');
  await page.locator('[data-action=practice]').first().click();
  await expect(page.locator('#detail li')).toHaveCount(3);
  const copy=page.locator('[data-action=copy]');
  await copy.click();
  await expect(page.locator('#notice')).toContainText('已复制');
  const expected=await page.locator('#sample').textContent();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toEqual(expected);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
  await copy.click();
  await expect(page.locator('#notice')).toContainText('手动复制');
  expect(await page.evaluate(()=>getSelection().toString())).toEqual(expected);
});

test('文件离线打开，禁用存储与外网后仍可生成、筛选及暂存',async({page,context})=>{
  await context.setOffline(true);
  const requests=[];
  page.on('request',r=>{if(/^https?:/.test(r.url())) requests.push(r.url());});
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled');}}));
  await page.goto(url);
  await page.locator('.generate').click();
  await page.locator('#tool').selectOption('domestic');
  await expect(page.locator('#tool')).toHaveValue('domestic');
  const products=await page.locator('.pick .meta b').allTextContents();
  expect(products.length).toBeGreaterThan(0);
  expect(products.every(name=>DOMESTIC.has(name))).toBeTruthy();
  await page.locator('#tool').selectOption('腾讯会议');
  await expect(page.locator('.pick .meta b').first()).toHaveText('腾讯会议');
  await page.locator('.pick .save').first().click();
  await expect(page.locator('#notice')).toContainText('当前页面');
  await page.locator('#free').check();
  await expect(page.locator('#report .empty')).toBeVisible();
  await page.locator('[data-action=reset]').click();
  await expect(page.locator('#tool')).toHaveValue('');
  await expect(page.locator('.pick')).toHaveCount(3);
  expect(requests).toEqual([]);
});

test('仅键盘操作可阅读、收藏、退出弹窗、生成简报和回到首页',async({page})=>{
  await page.goto('/');
  await page.locator('#recent .openrow').first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#detail')).toBeVisible();
  await page.locator('#detail .save').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#detail .save')).toHaveAttribute('aria-pressed','true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#recent .openrow').first()).toBeFocused();
  await page.locator('#role').focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#period')).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('#briefname')).toBeFocused();
  await page.locator('.brand').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#headline')).toBeFocused();
});

test('八种角色和四种时段的页面输出与评测算法一致',async({page})=>{
  await page.goto('/');
  for(const role of Object.keys(ROLES)) for(const months of Object.keys(PERIODS)){
    const expected=brief(entries,makeProfile({role,months},edition));
    await page.goto('/#brief?role='+role+'&months='+months);
    await expect(page.locator('.pick h3')).toHaveText(expected.picks.map(e=>e.title));
    expect(await page.locator('.pick .sources a:first-child').evaluateAll(nodes=>nodes.map(n=>n.href)))
      .toEqual(expected.picks.map(e=>new URL(e.source).href));
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  }
});
