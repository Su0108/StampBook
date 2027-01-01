// patch-premium.js — adds a "premium touch" layer (depth, glass, tactile motion)
// without changing any color token or font-family. Idempotent.
const fs = require('fs');

// 1) link premium.css right after style.min.css / style.css tag in index.html
//    (also bumps cache-busting versions, but only the first time this runs,
//    so re-running the patch never double-bumps versions)
{
  let html = fs.readFileSync('index.html', 'utf8');
  if (/href="premium\.css\?v=/.test(html)) {
    console.log('already applied: premium.css link (skipping version bump)');
  } else {
    const m = html.match(/<link[^>]+(style\.min\.css|style\.css)\?v=(\d+)[^>]*>/);
    if (!m) {
      console.log('MISSING: style css link to anchor premium.css after');
    } else {
      const insert = `\n    <link rel="stylesheet" href="premium.css?v=1">`;
      html = html.replace(m[0], m[0] + insert);
      html = html.replace(/(app\.js\?v=)(\d+)/, (_, a, n) => a + (parseInt(n, 10) + 1));
      html = html.replace(/(style\.min\.css\?v=)(\d+)/, (_, a, n) => a + (parseInt(n, 10) + 1));
      fs.writeFileSync('index.html', html);
      console.log('applied: premium.css link + bumped cache-busting versions');
    }

    let sw = fs.readFileSync('sw.js', 'utf8');
    const swm = sw.match(/sb-shell-v(\d+)/);
    if (swm) {
      const next = 'sb-shell-v' + (parseInt(swm[1], 10) + 1);
      sw = sw.replace(/sb-shell-v\d+/g, next);
      fs.writeFileSync('sw.js', sw);
      console.log('bumped: sw.js cache version ->', next);
    } else {
      console.log('MISSING: sw.js cache version marker');
    }
  }
}

// 2) tiny magnetic-FAB script (mouse/pointer-fine only, no-op on touch), appended once
{
  const marker = '/*premium-fab-magnet*/';
  let html = fs.readFileSync('index.html', 'utf8');
  if (html.includes(marker)) {
    console.log('already applied: fab magnet script');
  } else {
    const script = `
    <script>
    ${marker}
    (function(){
      if(!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
      document.addEventListener('mousemove', function(e){
        document.querySelectorAll('.fab').forEach(function(fab){
          var r = fab.getBoundingClientRect();
          var cx = r.left + r.width/2, cy = r.top + r.height/2;
          var dx = e.clientX - cx, dy = e.clientY - cy;
          var dist = Math.hypot(dx, dy);
          if(dist < 80){
            var pull = (1 - dist/80) * 8;
            fab.style.transform = 'translate(' + (dx/dist*pull||0) + 'px,' + (dy/dist*pull||0) + 'px)';
          } else {
            fab.style.transform = '';
          }
        });
      });
    })();
    </script>`;
    const bodyClose = html.lastIndexOf('</body>');
    if (bodyClose === -1) {
      console.log('MISSING: </body> to attach fab magnet script');
    } else {
      html = html.slice(0, bodyClose) + script + '\n  ' + html.slice(bodyClose);
      fs.writeFileSync('index.html', html);
      console.log('applied: fab magnet script');
    }
  }
}

console.log('done.');
