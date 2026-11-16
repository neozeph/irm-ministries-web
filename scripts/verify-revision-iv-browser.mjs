import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({reducedMotion:'reduce'});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*supabase.co/**',route=>route.abort());
const results=[];
for(const width of [1440,1024,768,390,360]){
 await page.setViewportSize({width,height:1000});
 await page.goto('http://127.0.0.1:5173/docs/testing/revision-iv/fixture.html');
 await page.locator('.recharts-bar').waitFor();
 await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:`docs/testing/revision-iv/${width}.png`,fullPage:true});
 results.push(await page.evaluate(()=>{
  const rect=s=>document.querySelector(s).getBoundingClientRect();
  const ticks=[...document.querySelectorAll('.giving-trend-chart .recharts-xAxis-tick-labels text')];
  const points=[...document.querySelectorAll('.giving-trend-chart .recharts-area-dot')];
  return {width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,
   columns:getComputedStyle(document.querySelector('.recent-member-list')).gridTemplateColumns,
   activeStatus:getComputedStyle(document.querySelector('.recent-member-status.is-active')).display,
   iconHeight:rect('.stat-icon').height,cardHeight:rect('.dashboard-stat').height,
   givingHeight:rect('.giving-trend-chart .workspace-chart-plot').height,
   pairedHeights:[...document.querySelectorAll('.dashboard-detail-grid>.panel')].map(p=>p.getBoundingClientRect().height),
   labelPointAlignment:ticks.map((tick,i)=>Math.abs(Number(tick.getAttribute('x'))-Number(points[i]?.getAttribute('cx')))<1),
   memberRows:document.querySelectorAll('.recent-member-list li').length};
 }));
}
await page.locator('.giving-trend-chart svg[role="application"]').focus();
await page.keyboard.press('ArrowRight');
const givingTooltip=await page.getByRole('tooltip').innerText();
await page.locator('.attendance-trend-chart svg[role="application"]').focus();
await page.keyboard.press('ArrowRight');
const attendanceTooltip=await page.getByRole('tooltip').last().innerText();
// Exercise pointer interaction as well as the library's keyboard layer.
await page.locator('.giving-trend-chart .recharts-area-dot').nth(4).hover();
const pointerTooltip=await page.getByRole('tooltip').last().innerText();
assert.ok(pointerTooltip.includes('Oct 2026')&&pointerTooltip.includes('9,000.00'));
const tooltipBounds=await page.locator('.giving-trend-chart [role="tooltip"]').boundingBox();
assert.ok(tooltipBounds.x>=0&&tooltipBounds.x+tooltipBounds.width<=360,'tooltip fits mobile viewport');
await page.screenshot({path:'docs/testing/revision-iv/tooltip-360.png',fullPage:true});
await page.emulateMedia({reducedMotion:'no-preference'});
await page.goto('http://127.0.0.1:5173/docs/testing/revision-iv/fixture.html');
const firstBar=page.locator('.recharts-bar-rectangle path').first();
await firstBar.waitFor();
const entranceHeight=await firstBar.getAttribute('height');
await page.waitForTimeout(700);
const finalHeight=await firstBar.getAttribute('height');
assert.ok(Number(finalHeight)>Number(entranceHeight),'bars grow from baseline');
await page.emulateMedia({reducedMotion:'reduce'});
await page.goto('http://127.0.0.1:5173/docs/testing/revision-iv/fixture.html');
await firstBar.waitFor();
const reducedHeight=await firstBar.getAttribute('height');
assert.equal(Number(reducedHeight),Number(finalHeight),'reduced motion renders final bar height');
await page.goto('http://127.0.0.1:5173/docs/testing/revision-iv/fixture.html?empty');
await page.getByRole('heading',{name:'No Services Held Yet'}).waitFor();
await page.screenshot({path:'docs/testing/revision-iv/empty-360.png',fullPage:true});
for(const result of results){
 assert.equal(result.overflow,false,'page overflow at '+result.width);
 assert.equal(result.columns.split(' ').length,2,'two member columns at '+result.width);
 assert.equal(result.memberRows,10);
 assert.ok(result.labelPointAlignment.every(Boolean),'labels must align with points');
 assert.equal(result.activeStatus,result.width<=600?'none':'block');
 assert.ok(result.iconHeight/result.cardHeight>.7,'icon container fills card');
 assert.equal(result.givingHeight,result.width<=600?320:380);
 if(result.width>1200)assert.equal(result.pairedHeights[0],result.pairedHeights[1]);
}
assert.ok(givingTooltip.includes('Jul 2026')&&givingTooltip.includes('7,000.00'));
assert.ok(attendanceTooltip.includes('15 members attended'));
assert.deepEqual(errors,[]);
const report={results,givingTooltip,attendanceTooltip,pointerTooltip,tooltipBounds,animation:{entranceHeight,finalHeight,reducedHeight},errors};
await writeFile('docs/testing/revision-iv/browser-results.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report));
await browser.close();
