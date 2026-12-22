// patch-back.js — Back from Expenses / History returns to where you came from (Home by default). Run in ~/StampBook
const fs=require('fs');
let e=fs.readFileSync('expenses.js','utf8'), h=fs.readFileSync('index.html','utf8');
if(e.includes('backFrom')){console.log('already applied');process.exit(0);}
function rep(s,a,b,l){ if(!s.includes(a)){console.log('MISSING: '+l);process.exit(1);} return s.replace(a,()=>b); }
e=rep(e,`onclick="goto(\\'reports\\')" id="exp-back"`,`onclick="backFrom(\\'expenses\\')" id="exp-back"`,'exp-back');
e=rep(e,`  var _goto = window.goto;
  window.goto = function(name){
    var r = _goto.apply(this, arguments);`,`  // remember where Expenses / History were opened from, so Back returns there (Home by default)
  var cameFrom = {};
  window.backFrom = function(name){ goto(cameFrom[name] === 'reports' ? 'reports' : 'home'); };
  var _goto = window.goto;
  window.goto = function(name){
    if(name === 'expenses' || name === 'history'){
      var cur = document.querySelector('.screen.active'), id = cur ? cur.id.replace('screen-','') : '';
      if(id && id !== 'expenses' && id !== 'addexpense' && id !== 'history') cameFrom[name] = id;
    }
    var r = _goto.apply(this, arguments);`,'goto wrap');
h=rep(h,`<div class="iconbtn" onclick="goto('reports')" id="hist-back">`,`<div class="iconbtn" onclick="backFrom('history')" id="hist-back">`,'hist-back');
h=h.replace(/expenses\.js(\?v=\d+)?/,(m,v)=>'expenses.js?v='+((v?+v.slice(3):0)+1));
fs.writeFileSync('expenses.js',e); fs.writeFileSync('index.html',h);
if(fs.existsSync('sw.js')){let s=fs.readFileSync('sw.js','utf8');s=s.replace(/const V = 'sb-shell-v(\d+)';/,(m,d)=>"const V = 'sb-shell-v"+(+d+1)+"';");fs.writeFileSync('sw.js',s);}
try{require('child_process').execSync('node --check expenses.js',{stdio:'inherit'});}catch(x){console.log('SYNTAX ERROR');process.exit(1);}
console.log('done');
