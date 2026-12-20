// patch-chart.js — area chart with grid, callouts, hover crosshair. Run in ~/StampBook: node patch-chart.js
const fs=require('fs');
let js=fs.readFileSync('app.js','utf8'), html=fs.readFileSync('index.html','utf8');
if(js.includes('/*sb-callout*/')){console.log('already applied');process.exit(0);}
function rep(a,b,label,all){ if(!js.includes(a)){console.log('MISSING: '+label);process.exit(1);} js= all? js.split(a).join(b) : js.replace(a,()=>b); }

const PLUGIN = `/*sb-callout*/
const sbCalloutPlugin = {
  id:'sbCallout',
  beforeDatasetsDraw(chart, args, o){
    const {ctx, chartArea:a, scales:{y}} = chart; if(!a||!y) return;
    const dark = document.body.classList.contains('dark-mode');
    ctx.save(); ctx.strokeStyle = dark?'rgba(255,255,255,.08)':'rgba(0,0,0,.07)'; ctx.lineWidth=1; ctx.setLineDash([3,4]);
    for(let i=0;i<=3;i++){ const py = a.top + (a.bottom-a.top)*i/3; ctx.beginPath(); ctx.moveTo(a.left,py); ctx.lineTo(a.right,py); ctx.stroke(); }
    ctx.restore();
  },
  afterDatasetsDraw(chart, args, o){
    const {ctx, chartArea:a} = chart; if(!a) return;
    const meta = chart.getDatasetMeta(0), pts = meta.data, vals = chart.data.datasets[0].data;
    const color = o.color||'#C0392B', names = o.names||chart.data.labels, fmt = o.fmt||(v=>String(v));
    const dark = document.body.classList.contains('dark-mode');
    const act = chart.tooltip && chart.tooltip.opacity ? chart.tooltip.dataPoints[0].dataIndex : -1;
    const pill = (txt, x, y, dx)=>{
      ctx.font='700 11px system-ui,sans-serif';
      const w = ctx.measureText(txt).width+16, h=22;
      let px = x + (dx>0?0:dx<0?-w:-w/2); px = Math.max(2, Math.min(chart.width-w-2, px));
      const py = y-h;
      ctx.fillStyle = dark?'#1f1b19':'#fff'; ctx.strokeStyle = color; ctx.lineWidth=1.2;
      ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(px,py,w,h,7); else ctx.rect(px,py,w,h); ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark?'#f3ece8':'#2a1f1c'; ctx.textBaseline='middle'; ctx.textAlign='left';
      ctx.fillText(txt, px+8, py+h/2+0.5);
    };
    const marker = (p)=>{ ctx.beginPath(); ctx.arc(p.x,p.y,4.5,0,7); ctx.fillStyle=dark?'#1f1b19':'#fff'; ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle=color; ctx.stroke(); };
    ctx.save();
    // hover crosshair
    if(act>=0 && pts[act]){
      const p = pts[act];
      ctx.setLineDash([3,3]); ctx.strokeStyle=color; ctx.globalAlpha=.55; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(p.x,a.top-6); ctx.lineTo(p.x,a.bottom); ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha=1; marker(p);
      pill(names[act]+' · '+fmt(vals[act]), p.x, a.top-10, 0);
    }
    // callouts: highest + lowest (non-zero) month
    let hi=-1, lo=-1;
    vals.forEach((v,i)=>{ if(v>0){ if(hi<0||v>vals[hi]) hi=i; if(lo<0||v<vals[lo]) lo=i; } });
    const list = hi>=0 ? (hi===lo ? [[hi,'Peak']] : [[hi,'Peak'],[lo,'Low']]) : [];
    list.forEach(([i,tag])=>{
      if(i===act || !pts[i]) return;
      const p = pts[i];
      const up = tag==='Peak' ? 26 : 22;
      const dx = p.x > chart.width*0.7 ? -1 : (p.x < chart.width*0.3 ? 1 : 0);
      ctx.strokeStyle=color; ctx.lineWidth=1; ctx.globalAlpha=.7;
      ctx.beginPath(); ctx.moveTo(p.x,p.y-5); ctx.lineTo(p.x,Math.max(26,p.y-up)); ctx.stroke(); ctx.globalAlpha=1;
      marker(p);
      pill(tag+' · '+names[i]+' '+fmt(vals[i]), p.x, Math.max(26,p.y-up), dx);
    });
    ctx.restore();
  }
};
`;
rep('let adminRevChartInstance = null;', PLUGIN+'let adminRevChartInstance = null;','anchor');

// admin chart
rep(`adminRevChartInstance = new Chart(ctx, {
      type: 'line',`, `adminRevChartInstance = new Chart(ctx, {
      type: 'line',
      plugins: [sbCalloutPlugin],`, 'admin plugin');
rep(`        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 900, easing: 'easeOutCubic' },
        plugins: {
          legend: { display: false },`, `        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { top: 44, right: 6 } },
        interaction: { mode: 'index', intersect: false },
        animation: { duration: 900, easing: 'easeOutCubic' },
        plugins: {
          sbCallout: { color:'#06b6d4', names: monthLabels, fmt: v=>rupee(v) },
          legend: { display: false },`, 'admin opts');

// reports chart
rep(`repChartInstance = new Chart(ctx, {
      type: 'line',`, `repChartInstance = new Chart(ctx, {
      type: 'line',
      plugins: [sbCalloutPlugin],`, 'rep plugin');
rep(`        responsive: false,
        interaction: { mode:'index', intersect:false },
        animation: { duration: 700, easing: 'easeOutCubic' },`, `        responsive: false,
        layout: { padding: { top: 44, right: 6 } },
        interaction: { mode:'index', intersect:false },
        animation: { duration: 700, easing: 'easeOutCubic' },`, 'rep layout');
rep(`        plugins: {
          legend: { display:false },
          tooltip: {
            enabled:false,
            external: function(context){
              const tm = context.tooltip;
              if(tm.opacity===0){
                if(monthEl) monthEl.textContent='Hover chart';
                if(recvEl)`, `        plugins: {
          sbCallout: { color:'#C0392B', names: monthNames.map(n=>String(n).split(' ')[0].slice(0,3)+' '+String(n).split(' ').slice(-1)[0].slice(-2)), fmt: v=>rupee(v) },
          legend: { display:false },
          tooltip: {
            enabled:false,
            external: function(context){
              const tm = context.tooltip;
              if(tm.opacity===0){
                if(monthEl) monthEl.textContent='Hover chart';
                if(recvEl)`, 'rep plugin opts');
// taller canvas to fit callouts
rep('canvas.width = chartWidth; canvas.height = 140;','canvas.width = chartWidth; canvas.height = 180;','rep height');
rep("const grad = ctx.createLinearGradient(0,0,0,140);\n  grad.addColorStop(0, `rgba(${redRGB},0.32)`);","const grad = ctx.createLinearGradient(0,0,0,180);\n  grad.addColorStop(0, `rgba(${redRGB},0.32)`);",'rep grad');
html=html.replace('<div style="position:relative;height:140px;"><canvas id="rep-chart">','<div style="position:relative;height:180px;"><canvas id="rep-chart">');
html=html.replace(/app\.js\?v=(\d+)/g,(m,d)=>'app.js?v='+(+d+1));
const ver=/app\.js\?v=(\d+)/.exec(html)[1];
if(fs.existsSync('sw.js')) fs.writeFileSync('sw.js',fs.readFileSync('sw.js','utf8').replace(/app\.js\?v=\d+/g,'app.js?v='+ver));
fs.writeFileSync('app.js',js); fs.writeFileSync('index.html',html);
try{require('child_process').execSync('node --check app.js',{stdio:'inherit'});}catch(e){console.log('SYNTAX ERROR');process.exit(1);}
console.log('done');
