// demo.js - in-memory fake backend for the web demo. Loaded BEFORE core.js/app.js.
// While demo mode is active, sb.from/rpc/channel/functions/storage hit this local data. Nothing reaches the real database.
(function(){
  var sbLib = window.supabase;
  if(!sbLib || !sbLib.createClient) return;
  var realCreate = sbLib.createClient.bind(sbLib);

  function demoNow(){
    try{ return !!(window.__demoActive && currentAuth && currentAuth.id === 'demo-user'); }catch(e){ return false; }
  }
  function uuid(){
    try{ if(crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
    return 'd' + Math.random().toString(16).slice(2) + Date.now().toString(16);
  }
  function iso(d){ return d.toISOString().slice(0,10); }
  function daysAgo(n){ var d = new Date(); d.setDate(d.getDate() - n); return d; }

  var U = 'demo-user';
  var DB = {};
  function seed(){
    DB = { business_settings:[], clients:[], invoices:[], invoice_items:[], payments:[], expenses:[], activity:[],
      profiles:[], app_notices:[], broadcasts:[], support_tickets:[], platform_settings:[], payment_gateway_settings:[],
      upi_payment_claims:[], razorpay_orders:[], push_tokens:[], push_broadcasts:[], login_events:[], crash_reports:[], chat_messages:[] };
    DB.profiles.push({ id:U, name:'Demo User', designation:'Demo account', gender:'', phone:'', email:'demo@stampbook.shop', role:'user', is_active:true, ads_enabled:false, created_at:new Date().toISOString() });
    DB.business_settings.push({ user_id:U, name:'Demo Business', address:'12 Market Road, Kolkata, West Bengal', gstin:'', pan:'', bank_name:'Demo Bank', account:'000000000000', ifsc:'DEMO0000001', upi:'demo@upi', prefix:'SB', next_no:1009, tax:0, currency:'INR', terms:'Payment due within the period shown on the invoice.', template:'Classic', logo_url:'', theme_color:'#C0392B' });
    var names = [['Sharma Traders','98XXXXXX01'],['Priya Boutique','98XXXXXX02'],['Rahul Electronics','98XXXXXX03'],['Green Leaf Cafe','98XXXXXX04'],['Anita Design Studio','98XXXXXX05']];
    var cid = names.map(function(n,i){
      var id = 'demo-c' + (i+1);
      DB.clients.push({ id:id, user_id:U, name:n[0], phone:n[1], email:'', address:'', gstin:'', notes:'', created_at:daysAgo(90-i).toISOString() });
      return id;
    });
    // [client idx, days ago, due in days, stage, discount, paid, items[[name,qty,price]]]
    var invs = [
      [0,75,15,'sent',0,5000,[['Wholesale supply',10,500]]],
      [1,60,15,'sent',0,1800,[['Boutique display set',2,900]]],
      [2,50,10,'sent',0,0,[['LED lights (box)',5,1200],['Installation',1,800]]],
      [3,40,15,'sent',100,3400,[['Catering service',1,3500]]],
      [4,30,15,'sent',0,2500,[['Logo design',1,2500]]],
      [0,18,15,'sent',0,2000,[['Monthly supply',4,1000]]],
      [1,8,30,'sent',0,0,[['Alteration work',6,350]]],
      [2,2,15,'draft',0,0,[['Repair service',1,1500]]]
    ];
    invs.forEach(function(r,i){
      var id = 'SB-' + (1001+i), d = daysAgo(r[1]), due = new Date(d); due.setDate(due.getDate() + r[2]);
      DB.invoices.push({ id:id, user_id:U, client_id:cid[r[0]], date:iso(d), due_date:iso(due), stage:r[3], discount:r[4], paid:r[5], created_at:d.toISOString(), paid_notified:false });
      r[6].forEach(function(it,k){ DB.invoice_items.push({ id:uuid(), invoice_id:id, user_id:U, name:it[0], qty:it[1], price:it[2], position:k }); });
      if(r[5] > 0){
        DB.payments.push({ id:uuid(), user_id:U, client_id:cid[r[0]], invoice_id:id, date:iso(daysAgo(Math.max(r[1]-6,0))), amount:r[5], mode:['UPI','Cash','Bank','UPI','Cash'][i%5], txn:'', notes:'', created_at:daysAgo(Math.max(r[1]-6,0)).toISOString() });
      }
    });
    [['Rent',6000,20],['Internet',899,12],['Stationery',450,6]].forEach(function(e){
      DB.expenses.push({ id:uuid(), user_id:U, category:e[0], date:iso(daysAgo(e[2])), amount:e[1], notes:'', created_at:daysAgo(e[2]).toISOString() });
    });
    DB.activity.push({ id:uuid(), user_id:U, type:'created', bucket:'due', date:iso(daysAgo(2)), text:'Invoice SB-1008 created', sub:'Rahul Electronics', created_at:daysAgo(2).toISOString() });
    DB.activity.push({ id:uuid(), user_id:U, type:'payment', bucket:'paid', date:iso(daysAgo(12)), text:'Payment received', sub:'\u20B92,000 from Sharma Traders', created_at:daysAgo(12).toISOString() });
  }
  seed();
  window.__demoReset = seed;

  function copy(o){ return JSON.parse(JSON.stringify(o)); }
  function cmp(a,b){ return a < b ? -1 : a > b ? 1 : 0; }

  function builder(table){
    var st = { op:'select', filters:[], ord:[], lim:null, payload:null, opts:{}, selAfter:false, single:null, head:false, count:false };
    var api = {};
    api.select = function(c,o){ if(st.op === 'select'){ if(o && o.head) st.head = true; if(o && o.count) st.count = true; } else st.selAfter = true; return api; };
    api.insert = function(p){ st.op = 'insert'; st.payload = p; return api; };
    api.update = function(p){ st.op = 'update'; st.payload = p; return api; };
    api.upsert = function(p,o){ st.op = 'upsert'; st.payload = p; st.opts = o || {}; return api; };
    api.delete = function(){ st.op = 'delete'; return api; };
    api.eq = function(c,v){ st.filters.push(function(r){ return r[c] == v; }); return api; };
    api.neq = function(c,v){ st.filters.push(function(r){ return r[c] != v; }); return api; };
    api.in = function(c,a){ st.filters.push(function(r){ return a.indexOf(r[c]) !== -1; }); return api; };
    api.is = function(c,v){ st.filters.push(function(r){ return v === null ? (r[c] === null || r[c] === undefined) : r[c] === v; }); return api; };
    api.gt = function(c,v){ st.filters.push(function(r){ return r[c] > v; }); return api; };
    api.gte = function(c,v){ st.filters.push(function(r){ return r[c] >= v; }); return api; };
    api.lt = function(c,v){ st.filters.push(function(r){ return r[c] < v; }); return api; };
    api.lte = function(c,v){ st.filters.push(function(r){ return r[c] <= v; }); return api; };
    api.order = function(c,o){ st.ord.push([c, !(o && o.ascending === false)]); return api; };
    api.limit = function(n){ st.lim = n; return api; };
    api.range = function(){ return api; };
    api.maybeSingle = function(){ st.single = 'maybe'; return run(); };
    api.single = function(){ st.single = 'one'; return run(); };
    api.then = function(res,rej){ return run().then(res,rej); };

    function match(r){ return st.filters.every(function(f){ return f(r); }); }
    function shape(rows){
      if(st.single){
        if(rows.length) return { data:copy(rows[0]), error:null };
        return st.single === 'one' ? { data:null, error:{ message:'Row not found', code:'PGRST116' } } : { data:null, error:null };
      }
      return { data:copy(rows), error:null };
    }
    function run(){
      var T = DB[table] || (DB[table] = []);
      var out;
      if(st.op === 'select'){
        var rows = T.filter(match);
        st.ord.forEach(function(o,i){}); 
        for(var i = st.ord.length - 1; i >= 0; i--){ (function(c,asc){ rows.sort(function(a,b){ return asc ? cmp(a[c],b[c]) : cmp(b[c],a[c]); }); })(st.ord[i][0], st.ord[i][1]); }
        if(st.lim != null) rows = rows.slice(0, st.lim);
        if(st.head) out = { data:null, error:null, count:rows.length };
        else { out = shape(rows); if(st.count) out.count = rows.length; }
      } else if(st.op === 'insert' || st.op === 'upsert'){
        var list = Array.isArray(st.payload) ? st.payload : [st.payload], res = [], err = null;
        list.forEach(function(p){
          p = copy(p);
          if(st.op === 'upsert'){
            var keys = String(st.opts.onConflict || 'id').split(',');
            var ex = T.filter(function(r){ return keys.every(function(k){ return r[k] == p[k]; }); })[0];
            if(ex){ Object.assign(ex, p); res.push(ex); return; }
          }
          if(table === 'invoices' && T.some(function(r){ return r.id === p.id; })){ err = { code:'23505', message:'duplicate key value violates unique constraint' }; return; }
          if(p.id === undefined && table !== 'business_settings' && table !== 'platform_settings') p.id = uuid();
          if(!p.created_at) p.created_at = new Date().toISOString();
          T.push(p); res.push(p);
        });
        out = err ? { data:null, error:err } : (st.selAfter || st.single ? shape(res) : { data:null, error:null });
      } else if(st.op === 'update'){
        var hit = T.filter(match);
        hit.forEach(function(r){ Object.assign(r, copy(st.payload)); });
        out = (st.selAfter || st.single) ? shape(hit) : { data:null, error:null };
      } else if(st.op === 'delete'){
        DB[table] = T.filter(function(r){ return !match(r); });
        out = { data:null, error:null };
      }
      return Promise.resolve(out);
    }
    return api;
  }

  function chan(){
    var c = {};
    ['on','subscribe','unsubscribe','send'].forEach(function(m){ c[m] = function(){ return c; }; });
    return c;
  }
  var fake = {
    from: function(t){ return builder(t); },
    rpc: function(name){
      if(name === 'get_platform_ads_settings_public') return Promise.resolve({ data:[], error:null });
      return Promise.resolve({ data:null, error:{ message:'Not available in demo mode' } });
    },
    channel: function(){ return chan(); },
    removeChannel: function(){ return Promise.resolve('ok'); },
    functions: { invoke: function(){ return Promise.resolve({ data:null, error:{ message:'Not available in demo mode' } }); } },
    storage: { from: function(){ return { upload: function(){ return Promise.resolve({ data:null, error:{ message:'Uploads are not available in demo mode' } }); }, getPublicUrl: function(){ return { data:{ publicUrl:'' } }; }, remove: function(){ return Promise.resolve({ data:null, error:null }); } }; } }
  };
  var ROUTED = { from:1, rpc:1, channel:1, removeChannel:1, functions:1, storage:1 };

  sbLib.createClient = function(){
    var real = realCreate.apply(null, arguments);
    return new Proxy(real, {
      get: function(t, p){
        if(ROUTED[p] && demoNow()) return fake[p];
        var v = t[p];
        return typeof v === 'function' ? v.bind(t) : v;
      }
    });
  };
})();
