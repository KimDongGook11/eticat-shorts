// 페이지 점검: 콘솔 오류 확인 + 효과음 큐(CUES)·길이 추출 -> <outdir>/cues.json, 지정한 초마다 스크린샷
// 사용: node probe.js <built.html 절대경로> <outdir> [초 ...]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [,, html, outdir, ...times] = process.argv;
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + html); await p.waitForFunction(() => window.__ready === true, null, { timeout: 15000 });
  const info = await p.evaluate(() => ({ total: TOTAL, cues: CUES, chunks: CHUNKS.length }));
  fs.writeFileSync(outdir + '/cues.json', JSON.stringify({ total: +info.total.toFixed(2), cues: info.cues }));
  for (const t of times) { await p.evaluate(x => seek(x), +t); await p.screenshot({ path: `${outdir}/f_${t}.jpg`, type: 'jpeg', quality: 80 }); }
  console.log('total', info.total.toFixed(2), 'cues', info.cues.length, 'chunks', info.chunks, 'errors', JSON.stringify(errs));
  await b.close();
})();
