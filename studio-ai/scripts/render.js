const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => {
  const [,, html, audio, out, dur] = process.argv; const FPS = 30, N = Math.round(parseFloat(dur) * FPS);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  await p.goto('file://' + html); await p.waitForFunction(() => window.__ready === true);
  const ff = spawn('ffmpeg', ['-v','error','-y','-f','image2pipe','-framerate',String(FPS),'-i','-','-i',audio,
    '-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-shortest','-movflags','+faststart',out], { stdio: ['pipe','inherit','inherit'] });
  for (let f = 0; f < N; f++) {
    await p.evaluate(x => seek(x), f / FPS);
    const buf = await p.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('done', N);
})();
