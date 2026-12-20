// patch-unslop.js — layout/visual polish pass. Run in ~/StampBook: node patch-unslop.js
// Method: unslop by Damir Sokolovsky (@heydamir), CC BY 4.0
const fs=require('fs');
const rd=f=>fs.readFileSync(f,'utf8');
if(!fs.existsSync('unslop.css')){console.log('unslop.css missing — copy it next to this script first');process.exit(1);}
let html=rd('index.html'), js=rd('app.js'), n=0;
if(html.includes('unslop.css')){console.log('already applied');process.exit(0);}
// 1) weights: no 700-900
const W=/font-weight:\s*(700|800|900)/g;
html=html.replace(W,()=>{n++;return 'font-weight:600';}); js=js.replace(W,'font-weight:600');
for(const f of ['style.css','style.min.css','hero-premium.css','admin-modern.css','admin-premium.css','admin-premium2.css']){ if(fs.existsSync(f)) fs.writeFileSync(f, rd(f).replace(W,'font-weight:600')); }
// 2) uppercase labels -> sentence case (inline styles), and their tracking
html=html.replace(/style="([^"]*text-transform:\s*uppercase[^"]*)"/g,(m,s)=>'style="'+s.replace(/text-transform:\s*uppercase;?/,'text-transform:none;').replace(/letter-spacing:\s*[\d.]+(px|em);?/,'')+'"');
for(const f of ['hero-premium.css','admin-modern.css','admin-premium.css','admin-premium2.css']){ fs.writeFileSync(f, rd(f).replace(/text-transform:\s*uppercase/g,'text-transform:none')); }
// 3) copy
html=html.replace('<div class="muted" style="font-size:12.5px;">Welcome back</div>','<div class="muted" style="font-size:12.5px;">Overview</div>');
html=html.replace('<h1>Welcome back</h1>','<h1>Log in</h1>');
html=html.split('Hover chart').join('Select a month'); js=js.split('Hover chart').join('Select a month');
// 4) stylesheet (font unchanged)
html=html.replace('<link rel="stylesheet" href="admin-premium2.css?v=1">','<link rel="stylesheet" href="admin-premium2.css?v=1">\n<link rel="stylesheet" href="unslop.css?v=1">');
// 5) cache bust
html=html.replace(/app\.js\?v=(\d+)/g,(m,d)=>'app.js?v='+(+d+1)); html=html.replace('style.min.css?v=4','style.min.css?v=5');
const v=/app\.js\?v=(\d+)/.exec(html)[1];
if(fs.existsSync('sw.js')){ let s=rd('sw.js'); s=s.replace(/app\.js\?v=\d+/g,'app.js?v='+v).replace("'style.min.css?v=4'","'style.min.css?v=5','unslop.css?v=1'"); fs.writeFileSync('sw.js',s); }
fs.writeFileSync('index.html',html); fs.writeFileSync('app.js',js);
try{require('child_process').execSync('node --check app.js',{stdio:'inherit'});}catch(e){console.log('SYNTAX ERROR');process.exit(1);}
console.log('done');
