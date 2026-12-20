// patch-clientsearch.js — invoice create: client search box + phone under each name. Run in ~/StampBook
const fs=require('fs');
let js=fs.readFileSync('app.js','utf8'), html=fs.readFileSync('index.html','utf8');
if(js.includes('ciSyncClientList')){console.log('already applied');process.exit(0);}
function rep(s,a,b,l){ if(!s.includes(a)){console.log('MISSING: '+l);process.exit(1);} return s.replace(a,()=>b); }

html=rep(html,`<div class="row">
            <div class="field" style="margin-bottom:0;">
              <label>Select Client</label>
              <select id="ci-client"></select>
            </div>
            <button class="btn ghost sm" style="width:auto;padding:0 14px;align-self:flex-end;height:41px;" onclick="showQuickAddClient()" id="create-addclient-btn"></button>
          </div>`,`<select id="ci-client" style="display:none"></select>
          <div class="row" style="align-items:flex-end">
            <div class="field" style="margin-bottom:0;flex:1">
              <label>Select Client</label>
              <input id="ci-client-search" type="search" placeholder="Search by name or phone" autocomplete="off" oninput="ciSyncClientList()">
            </div>
            <button class="btn ghost sm" style="width:auto;padding:0 14px;height:44px;flex:none" onclick="showQuickAddClient()" id="create-addclient-btn"></button>
          </div>
          <div id="ci-client-list" style="margin-top:8px;max-height:220px;overflow-y:auto;border:1px solid var(--line);border-radius:10px;background:var(--card)"></div>`,'html select');

const FN=`
function ciSyncClientList(){
  const box = $('ci-client-list'); if(!box) return;
  const sel = $('ci-client');
  const q = (($('ci-client-search')||{}).value||'').trim().toLowerCase();
  const esc = s=>String(s==null?'':s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
  const list = clients.filter(c=>!q || String(c.name||'').toLowerCase().includes(q) || String(c.phone||'').includes(q));
  if(!list.length){ box.innerHTML = '<div style="padding:14px 16px;font-size:13px;color:var(--muted)">'+(clients.length?'No client found':'No clients yet — tap Add')+'</div>'; return; }
  box.innerHTML = list.map(c=>{
    const on = String(sel.value)===String(c.id);
    return '<button type="button" data-id="'+esc(c.id)+'" onclick="ciPickClient(this.dataset.id)" style="display:block;width:100%;text-align:left;padding:10px 16px;border:0;border-bottom:1px solid var(--line);background:'+(on?'var(--red-50)':'transparent')+';color:var(--ink);font-family:inherit;cursor:pointer">'
      +'<div style="font-size:14px;font-weight:600;'+(on?'color:var(--red);':'')+'">'+esc(c.name)+'</div>'
      +'<div style="font-size:12.5px;color:var(--muted);margin-top:2px">'+(c.phone?esc(c.phone):'No phone saved')+'</div></button>';
  }).join('');
}
function ciPickClient(id){
  $('ci-client').value = id;
  ciSyncClientList();
}
`;
js=rep(js,'function renderCreateScreen(){',FN+'function renderCreateScreen(){','fn');
js=rep(js,`  const sel = $('ci-client');
  sel.innerHTML = clients.map(c=>\`<option value="\${c.id}">\${c.name}</option>\`).join('');
  createItems = [{name:'',qty:1,price:0}];`,`  const sel = $('ci-client');
  sel.innerHTML = clients.map(c=>\`<option value="\${c.id}">\${c.name}</option>\`).join('');
  if($('ci-client-search')) $('ci-client-search').value = '';
  ciSyncClientList();
  createItems = [{name:'',qty:1,price:0}];`,'render');
js=rep(js,`  sel.value = client.id;
  hideQuickAddClient();`,`  sel.value = client.id;
  if($('ci-client-search')) $('ci-client-search').value = '';
  ciSyncClientList();
  hideQuickAddClient();`,'quickadd');
js=rep(js,`  goto('create');
  $('ci-client').value = clientId;`,`  goto('create');
  $('ci-client').value = clientId;
  ciSyncClientList();`,'prefill');
html=html.replace(/app\.js\?v=(\d+)/g,(m,d)=>'app.js?v='+(+d+1));
const v=/app\.js\?v=(\d+)/.exec(html)[1];
if(fs.existsSync('sw.js')) fs.writeFileSync('sw.js',fs.readFileSync('sw.js','utf8').replace(/app\.js\?v=\d+/g,'app.js?v='+v));
fs.writeFileSync('app.js',js); fs.writeFileSync('index.html',html);
try{require('child_process').execSync('node --check app.js',{stdio:'inherit'});}catch(e){console.log('SYNTAX ERROR');process.exit(1);}
console.log('done');
