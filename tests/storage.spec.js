import {test,expect} from '@playwright/test';

const saved='ai-catchup.v1.saved', done='ai-catchup.v1.done';
const read=(page,key)=>page.evaluate(k=>localStorage.getItem(k),key);
const write=(page,key,value)=>page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,value]);

test('读取原有收藏和练习进度，逐条修改后保留其他版本的记录',async({page})=>{
  await page.goto('/');
  const id=await page.locator('#recent .save').first().getAttribute('data-id');
  const original=JSON.stringify(['next-edition',id]);
  for(const key of [saved,done]) await write(page,key,original);
  await page.reload();
  for(const pressed of ['true','false','true']) {
    await expect(page.locator('#count')).toHaveText(pressed==='true'?'1':'');
    await page.locator('#recent .openrow').first().click();
    for(const button of [page.locator('#detail .save'),page.locator('#detail [data-action=done]')]) {
      await expect(button).toHaveAttribute('aria-pressed',pressed);
      await button.click();
    }
    for(const key of [saved,done]) expect(await read(page,key)).toEqual(original);
    await page.reload();
  }
});

test('未收到存储事件时按本次操作合并，写入失败的本页选择可以重试',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  await page.goto('/');
  const buttons=page.locator('#recent .save');
  const [a,b,c]=await buttons.evaluateAll(nodes=>nodes.map(node=>node.dataset.id));
  await page.evaluate(()=>{
    const set=Storage.prototype.setItem;
    Storage.prototype.setItem=function() {
      Storage.prototype.setItem=set;
      throw new DOMException('Full','QuotaExceededError');
    };
  });
  await buttons.nth(0).click();
  await expect(page.locator('#notice')).toContainText('当前页面');
  await expect(buttons.nth(0)).toHaveAttribute('aria-pressed','true');
  expect(await read(page,saved)).toBeNull();
  // Simulate another tab's write before the corresponding storage event arrives.
  await write(page,saved,JSON.stringify([b]));
  await buttons.nth(2).click();
  await expect(page.locator('#count')).toHaveText('3');
  expect(await read(page,saved)).toEqual(JSON.stringify([b]));
  await page.reload();
  await expect(page.locator('#count')).toHaveText('3');
  expect(await buttons.evaluateAll(nodes=>nodes.filter(b=>b.getAttribute('aria-pressed')==='true')
    .map(b=>b.dataset.id))).toEqual([a,b,c]);
});

test('两个标签页同时收藏不同条目，刷新后两项都在',async({page,context})=>{
  const other=await context.newPage();
  const tabs=[page,other];
  await Promise.all(tabs.map(tab=>tab.goto('/')));
  await Promise.all(tabs.map((tab,i)=>tab.locator('#recent .save').nth(i).click()));
  for(const tab of tabs) await expect(tab.locator('#count')).toHaveText('2');
  await Promise.all(tabs.map(tab=>tab.reload()));
  for(const tab of tabs) {
    await expect(tab.locator('#count')).toHaveText('2');
    for(const i of [0,1]) await expect(tab.locator('#recent .save').nth(i)).toHaveAttribute('aria-pressed','true');
  }
});

test('点击完成后立即刷新，练习标记仍会保留',async({page})=>{
  await page.goto('/');
  await page.locator('#recent .openrow').first().click();
  const loaded=page.waitForEvent('domcontentloaded');
  await page.evaluate(()=>{
    document.querySelector('#detail [data-action=done]').click();
    location.reload();
  });
  await loaded;
  await expect(page.locator('#recent .complete').first()).toBeVisible();
});

test('解析失败或不认识的数据格式保持原样，本页仍可暂存',async({page})=>{
  await page.goto('/');
  for(const raw of ['["incomplete"', '{"version":2}', '["valid-id",null]']) {
    await write(page,saved,raw);
    await page.reload();
    const star=page.locator('#recent .save').first();
    await star.click();
    await expect(star).toHaveAttribute('aria-pressed','true');
    expect(await read(page,saved)).toEqual(raw);
    await expect(page.locator('#notice')).toContainText('当前页面');
  }
});
