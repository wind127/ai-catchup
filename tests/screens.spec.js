import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function inspect(page,name,info) {
  await expect(page.locator('body')).toBeVisible();
  const width=await page.evaluate(()=>document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.screenshot({path:'.artifacts/'+info.project.name+'-'+name+'.png'});
  const result=await new AxeBuilder({page}).analyze();
  const failures=result.violations.filter(v=>['critical','serious'].includes(v.impact))
    .map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+n.failureSummary)]);
  expect.soft(failures,name).toEqual([]);
}
test('首页、简报、练习、更新档案的布局及无障碍',async({page},info)=>{
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');
  await inspect(page,'home',info);
  await page.locator('.generate').click();
  await expect(page.locator('.pick')).toHaveCount(3);
  await inspect(page,'report',info);
  await page.getByText('十分钟试一试',{exact:true}).first().click();
  await expect(page.locator('#detail')).toBeVisible();
  await inspect(page,'practice',info);
  await page.keyboard.press('Escape');
  await page.locator('nav [data-action=archive]').click();
  await inspect(page,'library',info);
  expect(errors).toEqual([]);
});
