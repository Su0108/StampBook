// expenses.js — Expenses list screen (view, filter by month and category, delete).
(function(){
  var host = document.getElementById('screen-addexpense');
  if(!host || document.getElementById('screen-expenses')) return;
  var s = document.createElement('div');
  s.className = 'screen'; s.id = 'screen-expenses';
  s.innerHTML =
    '<div class="topbar"><div class="backrow"><div class="iconbtn" onclick="backFrom(\'expenses\')" id="exp-back"></div><h1>Expenses</h1></div>'
    + '<div class="iconbtn solid" onclick="goto(\'addexpense\')" id="exp-add"></div></div>'
    + '<div class="px">'
    + '<div class="card" style="margin-bottom:12px"><div class="muted" style="font-size:12px" id="exp-sum-label">Total expenses</div>'
    + '<div style="font-size:26px;font-weight:700;margin-top:4px" id="exp-sum">\u20B90</div>'
    + '<div class="muted" style="font-size:12px;margin-top:2px" id="exp-sum-count"></div></div>'
    + '<div class="row" style="margin-bottom:12px"><div class="field" style="margin-bottom:0"><label>Month</label><select id="exp-month" onchange="renderExpenses()"></select></div>'
    + '<div class="field" style="margin-bottom:0"><label>Category</label><select id="exp-cat" onchange="renderExpenses()"></select></div></div>'
    + '<div id="exp-list"></div></div>';
  host.parentNode.insertBefore(s, host);

  function esc(v){ return String(v==null?'':v).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function monthKey(d){ return String(d||'').slice(0,7); }
  function monthLabel(k){ var p = k.split('-'); return new Date(+p[0], +p[1]-1, 1).toLocaleString('en-IN', { month:'long', year:'numeric' }); }
  function fill(sel, opts, keep){
    var cur = keep != null ? keep : sel.value;
    sel.innerHTML = opts.map(function(o){ return '<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>'; }).join('');
    sel.value = opts.some(function(o){ return o[0] === cur; }) ? cur : opts[0][0];
  }

  window.renderExpenses = function(){
    try{
      var b = document.getElementById('exp-back'); if(b && !b.innerHTML) b.innerHTML = ic('back',18);
      var a = document.getElementById('exp-add'); if(a && !a.innerHTML) a.innerHTML = ic('plus',18);
      var all = (typeof expenses !== 'undefined' ? expenses : []).slice().sort(function(x,y){ return String(y.date).localeCompare(String(x.date)); });
      var mSel = document.getElementById('exp-month'), cSel = document.getElementById('exp-cat');
      var months = []; all.forEach(function(e){ var k = monthKey(e.date); if(k && months.indexOf(k) < 0) months.push(k); });
      var cats = []; all.forEach(function(e){ if(e.category && cats.indexOf(e.category) < 0) cats.push(e.category); });
      fill(mSel, [['all','All time']].concat(months.map(function(k){ return [k, monthLabel(k)]; })));
      fill(cSel, [['all','All categories']].concat(cats.map(function(c){ return [c, c]; })));
      var list = all.filter(function(e){
        return (mSel.value === 'all' || monthKey(e.date) === mSel.value) && (cSel.value === 'all' || e.category === cSel.value);
      });
      var total = list.reduce(function(t,e){ return t + Number(e.amount||0); }, 0);
      document.getElementById('exp-sum').textContent = rupee(total);
      document.getElementById('exp-sum-label').textContent = (mSel.value === 'all' ? 'Total expenses' : 'Expenses in ' + monthLabel(mSel.value));
      document.getElementById('exp-sum-count').textContent = list.length + (list.length === 1 ? ' entry' : ' entries');
      document.getElementById('exp-list').innerHTML = list.map(function(e){
        return '<div class="listitem" style="cursor:default;align-items:center">'
          + '<div style="min-width:0;flex:1"><div style="font-size:14px;font-weight:600">' + esc(e.category||'Other') + '</div>'
          + '<div class="muted" style="font-size:12px">' + esc(fmtDate(e.date)) + (e.note ? ' \u00B7 ' + esc(e.note) : '') + '</div></div>'
          + '<div style="font-size:14px;font-weight:600;color:var(--red);white-space:nowrap">' + rupee(e.amount) + '</div>'
          + '<button type="button" aria-label="Delete expense" data-id="' + esc(e.id) + '" onclick="deleteExpense(this.dataset.id)" style="border:0;background:transparent;color:var(--muted);padding:6px 4px 6px 12px;cursor:pointer">' + ic('trash',16) + '</button></div>';
      }).join('') || '<div class="empty">' + ic('receipt',34) + 'No expenses yet. Tap + to add one.</div>';
    }catch(err){}
  };

  window.deleteExpense = async function(id){
    var e = expenses.find(function(x){ return String(x.id) === String(id); });
    if(!e) return;
    if(!confirm('Delete this expense (' + rupee(e.amount) + ')?')) return;
    var r = await sb.from('expenses').delete().eq('id', id);
    if(r && r.error){ alert('Could not delete: ' + r.error.message); return; }
    expenses = expenses.filter(function(x){ return String(x.id) !== String(id); });
    try{ showToast('Expense deleted'); }catch(x){}
    renderExpenses();
  };

  // remember where Expenses / History were opened from, so Back returns there (Home by default)
  var cameFrom = {};
  window.backFrom = function(name){ goto(cameFrom[name] === 'reports' ? 'reports' : 'home'); };
  var _goto = window.goto;
  window.goto = function(name){
    if(name === 'expenses' || name === 'history'){
      var cur = document.querySelector('.screen.active'), id = cur ? cur.id.replace('screen-','') : '';
      if(id && id !== 'expenses' && id !== 'addexpense' && id !== 'history') cameFrom[name] = id;
    }
    var r = _goto.apply(this, arguments);
    if(name === 'expenses') renderExpenses();
    return r;
  };
})();
