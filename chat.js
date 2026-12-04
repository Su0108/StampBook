// StampBook chat: users <-> admin, WhatsApp-style (realtime, typing, read ticks, unread badge).
// Self-contained: builds its own full-screen overlay. Needs globals from the app: sb, getAuth, showToast.
(function () {
  'use strict';
  if (window.__sbChat) return;
  window.__sbChat = true;

  var cap = window.Capacitor;
  var NATIVE = !!(cap && cap.isNativePlatform && cap.isNativePlatform());

  var S = {
    uid: null, admin: false, thread: null, msgs: [], ids: {}, view: 'list',
    chGlobal: null, chTyp: null, unread: 0, typingTimer: null, lastTyping: 0,
    sending: false, threads: [], baseSub: ''
  };
  var el = {};

  // ---------- helpers ----------
  function me() { try { return getAuth(); } catch (e) { return null; } }
  function div(cls, text) {
    var d = document.createElement('div');
    if (cls) d.className = cls;
    if (text != null) d.textContent = text;
    return d;
  }
  function toast(m) { try { showToast(m); } catch (e) {} }
  function fmtTime(iso) {
    try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
  }
  function dayLabel(iso) {
    var d = new Date(iso), n = new Date();
    if (d.toDateString() === n.toDateString()) return 'Today';
    var y = new Date(n.getTime() - 864e5);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  function shortTime(iso) {
    var d = new Date(iso), n = new Date();
    return d.toDateString() === n.toDateString() ? fmtTime(iso) : d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  }
  function isMine(m) { return S.admin ? m.sender_role === 'admin' : m.sender_role === 'user'; }

  // ---------- styles ----------
  var CSS = '' +
    '#chat-overlay{display:none;position:fixed;top:0;left:0;right:0;bottom:0;z-index:99990;flex-direction:column;font-family:inherit}' +
    '#chat-overlay.active{display:flex}' +
    '.sbchat-top{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid rgba(127,127,127,.25)}' +
    '.sbchat-back{border:0;background:none;color:inherit;font-size:30px;line-height:1;padding:0 10px 4px 4px;cursor:pointer}' +
    '.sbchat-title{font-weight:800;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sbchat-sub{font-size:12px;opacity:.65;min-height:15px}' +
    '.sbchat-search{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid rgba(127,127,127,.3);background:rgba(127,127,127,.1);color:inherit;font-size:14px}' +
    '.sbchat-list{flex:1;overflow-y:auto;padding:8px}' +
    '.sbchat-row{display:flex;align-items:center;gap:10px;padding:11px;border-radius:12px;background:rgba(127,127,127,.1);margin-bottom:8px;cursor:pointer}' +
    '.sbchat-av{width:40px;height:40px;border-radius:50%;background:#d90000;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none}' +
    '.sbchat-mid{flex:1;min-width:0}' +
    '.sbchat-nm{font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sbchat-pv{font-size:12.5px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sbchat-right{display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex:none}' +
    '.sbchat-tm{font-size:11px;opacity:.6}' +
    '.sbchat-un{min-width:20px;padding:0 6px;border-radius:10px;background:#d90000;color:#fff;font-size:11px;font-weight:800;line-height:20px;text-align:center}' +
    '.sbchat-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:6px}' +
    '.sbchat-empty{margin:auto;text-align:center;font-size:13px;opacity:.65;padding:20px}' +
    '.sbchat-day{align-self:center;font-size:11px;opacity:.6;margin:8px 0 2px}' +
    '.sbchat-b{max-width:78%;padding:8px 11px 6px;border-radius:14px;font-size:14px;line-height:1.4}' +
    '.sbchat-b.me{align-self:flex-end;background:#d90000;color:#fff;border-bottom-right-radius:4px}' +
    '.sbchat-b.ot{align-self:flex-start;background:rgba(127,127,127,.18);border-bottom-left-radius:4px}' +
    '.sbchat-body{white-space:pre-wrap;word-break:break-word}' +
    '.sbchat-m{font-size:10.5px;opacity:.75;text-align:right;margin-top:3px}' +
    '.sbchat-tick.rd{color:#9fe0ff;opacity:1}' +
    '.sbchat-comp{display:flex;align-items:flex-end;gap:8px;padding:10px;border-top:1px solid rgba(127,127,127,.25)}' +
    '#sbchat-input{flex:1;resize:none;max-height:110px;padding:10px 12px;border-radius:18px;border:1px solid rgba(127,127,127,.3);background:rgba(127,127,127,.1);color:inherit;font-size:14px;font-family:inherit;line-height:1.35}' +
    '.sbchat-send{border:0;border-radius:18px;background:#d90000;color:#fff;font-weight:700;font-size:14px;padding:10px 16px}' +
    '.sbchat-send:disabled{opacity:.5}' +
    '.sbchat-badge{display:inline-block;min-width:18px;padding:0 5px;margin-left:6px;border-radius:9px;background:#fff;color:#d90000;font-size:11px;font-weight:800;line-height:18px;text-align:center}' +
    '#sbchat-fab{display:none;position:fixed;right:16px;bottom:20px;z-index:99980;align-items:center;border:0;border-radius:28px;background:#d90000;color:#fff;font-weight:800;font-size:14px;padding:13px 20px;box-shadow:0 6px 18px rgba(0,0,0,.3)}';
  var st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);

  // ---------- overlay ----------
  function build() {
    if (el.ov) return;
    var ov = document.createElement('div');
    ov.id = 'chat-overlay';
    ov.innerHTML =
      '<div class="sbchat-top"><button class="sbchat-back" id="sbchat-back" type="button" aria-label="Back">&#8249;</button>' +
      '<div style="flex:1;min-width:0"><div class="sbchat-title" id="sbchat-title"></div><div class="sbchat-sub" id="sbchat-sub"></div></div></div>' +
      '<div id="sbchat-listview" style="display:none;flex:1;flex-direction:column;min-height:0">' +
        '<div style="padding:8px 8px 0"><input id="sbchat-search" class="sbchat-search" placeholder="Search name or phone"></div>' +
        '<div class="sbchat-list" id="sbchat-list"></div></div>' +
      '<div id="sbchat-threadview" style="display:none;flex:1;flex-direction:column;min-height:0">' +
        '<div class="sbchat-msgs" id="sbchat-msgs"></div>' +
        '<div class="sbchat-comp"><textarea id="sbchat-input" rows="1" maxlength="2000" placeholder="Type a message"></textarea>' +
        '<button id="sbchat-send" class="sbchat-send" type="button">Send</button></div></div>';
    document.body.appendChild(ov);
    el.ov = ov;
    el.title = ov.querySelector('#sbchat-title');
    el.sub = ov.querySelector('#sbchat-sub');
    el.listview = ov.querySelector('#sbchat-listview');
    el.threadview = ov.querySelector('#sbchat-threadview');
    el.list = ov.querySelector('#sbchat-list');
    el.search = ov.querySelector('#sbchat-search');
    el.msgs = ov.querySelector('#sbchat-msgs');
    el.input = ov.querySelector('#sbchat-input');
    el.send = ov.querySelector('#sbchat-send');

    ov.querySelector('#sbchat-back').onclick = onBack;
    el.search.addEventListener('input', renderThreads);
    el.send.onclick = sendMsg;
    el.input.addEventListener('input', function () { autoGrow(); sendTyping(); });

    // Android back button (handled by the app) just removes "active": clean up when that happens.
    new MutationObserver(function () {
      if (!ov.classList.contains('active')) cleanupThread();
    }).observe(ov, { attributes: true, attributeFilter: ['class'] });
  }

  function applyTheme() {
    var cs = getComputedStyle(document.body);
    var bg = cs.backgroundColor;
    var bad = function (c) { return !c || c === 'transparent' || c === 'rgba(0, 0, 0, 0)'; };
    if (bad(bg)) bg = getComputedStyle(document.documentElement).backgroundColor;
    if (bad(bg)) bg = '#ffffff';
    el.ov.style.background = bg;
    el.ov.style.color = cs.color;
  }

  function autoGrow() {
    el.input.style.height = 'auto';
    el.input.style.height = Math.min(el.input.scrollHeight, 110) + 'px';
  }
  function showView(v) {
    S.view = v;
    el.listview.style.display = v === 'list' ? 'flex' : 'none';
    el.threadview.style.display = v === 'thread' ? 'flex' : 'none';
  }
  function setTitle(t, sub) {
    el.title.textContent = t;
    S.baseSub = sub || '';
    el.sub.textContent = S.baseSub;
  }
  function openOverlay() {
    build();
    applyTheme();
    el.ov.classList.add('active');
    fabVisibility();
  }
  function closeOverlay() { if (el.ov) el.ov.classList.remove('active'); }

  function onBack() {
    if (S.admin && S.view === 'thread') {
      closeTyping();
      S.thread = null;
      setTitle('Chats', '');
      showView('list');
      loadThreads();
    } else {
      closeOverlay();
    }
  }
  function cleanupThread() {
    closeTyping();
    S.thread = null;
    refreshUnread();
  }

  // ---------- opening chats ----------
  function openUserChat() {
    S.thread = S.uid;
    build();
    setTitle('Chat with Admin', 'Replies appear here');
    showView('thread');
    openOverlay();
    loadThread();
    setTimeout(function () { try { el.input.focus(); } catch (e) {} }, 300);
  }
  function openAdminChat() {
    build();
    S.thread = null;
    setTitle('Chats', '');
    showView('list');
    openOverlay();
    loadThreads();
  }
  function openThread(uid, name, phone) {
    S.thread = uid;
    setTitle(name || 'User', phone || '');
    showView('thread');
    loadThread();
    setTimeout(function () { try { el.input.focus(); } catch (e) {} }, 300);
  }

  // ---------- admin inbox ----------
  async function loadThreads() {
    var r = await sb.rpc('chat_admin_threads');
    if (r.error) {
      el.list.textContent = '';
      el.list.appendChild(div('sbchat-empty', 'Could not load chats: ' + r.error.message));
      return;
    }
    S.threads = r.data || [];
    renderThreads();
    S.unread = S.threads.reduce(function (a, t) { return a + Number(t.unread_count || 0); }, 0);
    updateBadges();
  }
  function renderThreads() {
    var q = (el.search.value || '').trim().toLowerCase();
    el.list.textContent = '';
    var rows = S.threads.filter(function (t) {
      return !q || String(t.user_name || '').toLowerCase().indexOf(q) >= 0 || String(t.user_phone || '').indexOf(q) >= 0;
    });
    if (!rows.length) { el.list.appendChild(div('sbchat-empty', 'No users found')); return; }
    rows.forEach(function (t) {
      var row = div('sbchat-row');
      var av = div('sbchat-av', (String(t.user_name || '?').trim().charAt(0) || '?').toUpperCase());
      var mid = div('sbchat-mid');
      mid.appendChild(div('sbchat-nm', (t.user_name || 'User') + (t.user_phone ? '  \u00b7  ' + t.user_phone : '')));
      mid.appendChild(div('sbchat-pv', t.last_body ? ((t.last_sender === 'admin' ? 'You: ' : '') + t.last_body) : 'No messages yet'));
      var right = div('sbchat-right');
      if (t.last_at) right.appendChild(div('sbchat-tm', shortTime(t.last_at)));
      if (Number(t.unread_count) > 0) right.appendChild(div('sbchat-un', String(t.unread_count)));
      row.appendChild(av); row.appendChild(mid); row.appendChild(right);
      row.onclick = function () { openThread(t.thread_user_id, t.user_name, t.user_phone); };
      el.list.appendChild(row);
    });
  }

  // ---------- thread ----------
  async function loadThread() {
    var uid = S.thread;
    S.msgs = []; S.ids = {};
    render(true);
    openTyping();
    var r = await sb.from('chat_messages').select('*').eq('user_id', uid)
      .order('created_at', { ascending: false }).limit(300);
    if (S.thread !== uid) return;
    if (r.error) { toast('Could not load chat'); return; }
    S.msgs = (r.data || []).reverse();
    S.msgs.forEach(function (m) { S.ids[m.id] = 1; });
    render(true);
    markRead();
  }

  function render(force) {
    var box = el.msgs;
    var near = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    box.textContent = '';
    if (!S.msgs.length) {
      box.appendChild(div('sbchat-empty', S.admin ? 'No messages yet. Say hello!' : 'Send a message to our team. We reply right here.'));
      return;
    }
    var last = '';
    S.msgs.forEach(function (m) {
      var d = dayLabel(m.created_at);
      if (d !== last) { box.appendChild(div('sbchat-day', d)); last = d; }
      var mine = isMine(m);
      var b = div('sbchat-b ' + (mine ? 'me' : 'ot'));
      b.appendChild(div('sbchat-body', m.body));
      var meta = div('sbchat-m');
      meta.appendChild(document.createTextNode(fmtTime(m.created_at)));
      if (mine) {
        var tk = document.createElement('span');
        tk.className = 'sbchat-tick' + (m.read_at ? ' rd' : '');
        tk.textContent = m.read_at ? ' \u2713\u2713' : ' \u2713';
        meta.appendChild(tk);
      }
      b.appendChild(meta);
      box.appendChild(b);
    });
    if (force || near) box.scrollTop = box.scrollHeight;
  }

  function upsert(row) {
    if (S.ids[row.id]) {
      for (var i = 0; i < S.msgs.length; i++) { if (S.msgs[i].id === row.id) { S.msgs[i] = row; break; } }
    } else {
      S.ids[row.id] = 1;
      S.msgs.push(row);
      S.msgs.sort(function (a, b) { return new Date(a.created_at) - new Date(b.created_at); });
    }
    render(isMine(row));
  }

  async function sendMsg() {
    var text = (el.input.value || '').trim();
    if (!text || S.sending || !S.thread) return;
    S.sending = true; el.send.disabled = true;
    var row = {
      user_id: S.thread,
      sender_role: S.admin ? 'admin' : 'user',
      sender_id: S.uid,
      body: text.slice(0, 2000)
    };
    var r = await sb.from('chat_messages').insert(row).select().single();
    if (r.error) {
      alert('Could not send: ' + r.error.message);
    } else {
      el.input.value = '';
      autoGrow();
      upsert(r.data);
    }
    S.sending = false; el.send.disabled = false;
    try { el.input.focus(); } catch (e) {}
  }

  async function markRead() {
    try { await sb.rpc('chat_mark_read', { p_user_id: S.admin ? S.thread : null }); } catch (e) {}
    refreshUnread();
  }

  // ---------- typing indicator (realtime broadcast, nothing stored) ----------
  function openTyping() {
    closeTyping();
    if (!S.thread) return;
    S.chTyp = sb.channel('chat-typing-' + S.thread, { config: { broadcast: { self: false } } });
    S.chTyp.on('broadcast', { event: 'typing' }, function (p) {
      var role = p && p.payload && p.payload.role;
      if (role === (S.admin ? 'admin' : 'user')) return;
      el.sub.textContent = 'typing\u2026';
      clearTimeout(S.typingTimer);
      S.typingTimer = setTimeout(function () { el.sub.textContent = S.baseSub || ''; }, 3000);
    }).subscribe();
  }
  function closeTyping() {
    if (S.chTyp) { try { sb.removeChannel(S.chTyp); } catch (e) {} S.chTyp = null; }
    clearTimeout(S.typingTimer);
  }
  function sendTyping() {
    if (!S.chTyp) return;
    var n = Date.now();
    if (n - S.lastTyping < 2000) return;
    S.lastTyping = n;
    try { S.chTyp.send({ type: 'broadcast', event: 'typing', payload: { role: S.admin ? 'admin' : 'user' } }); } catch (e) {}
  }

  // ---------- realtime messages + unread ----------
  function openGlobal() {
    closeGlobal();
    var cfg = { event: '*', schema: 'public', table: 'chat_messages' };
    if (!S.admin) cfg.filter = 'user_id=eq.' + S.uid;
    S.chGlobal = sb.channel('chat-global-' + S.uid).on('postgres_changes', cfg, onRow).subscribe();
  }
  function closeGlobal() {
    if (S.chGlobal) { try { sb.removeChannel(S.chGlobal); } catch (e) {} S.chGlobal = null; }
  }
  function overlayOpen() { return !!(el.ov && el.ov.classList.contains('active')); }

  function onRow(p) {
    var row = p && p.new;
    if (!row || !row.id) return;
    var fromOther = S.admin ? row.sender_role === 'user' : row.sender_role === 'admin';
    var viewing = overlayOpen() && S.view === 'thread' && S.thread === row.user_id;
    if (viewing) {
      upsert(row);
      if (p.eventType === 'INSERT' && fromOther) {
        el.sub.textContent = S.baseSub || '';
        markRead();
      }
      return;
    }
    if (p.eventType === 'INSERT' && fromOther) {
      S.unread++;
      updateBadges();
      alertIncoming(row);
    }
    if (S.admin && overlayOpen() && S.view === 'list') loadThreads();
  }

  function alertIncoming(row) {
    var title = S.admin ? 'New message' : 'Message from Admin';
    var body = String(row.body || '').slice(0, 120);
    var LN = cap && cap.Plugins && cap.Plugins.LocalNotifications;
    if (NATIVE && LN) {
      LN.schedule({ notifications: [{ id: Date.now() % 2147480000, channelId: 'stampbook_sound', title: title, body: body }] })
        .catch(function () { toast(title); });
    } else {
      toast(title + ': ' + body);
    }
  }

  async function refreshUnread() {
    if (!S.uid) return;
    var r = await sb.from('chat_messages').select('id', { count: 'exact', head: true })
      .eq('sender_role', S.admin ? 'user' : 'admin').is('read_at', null);
    if (!r.error) { S.unread = r.count || 0; updateBadges(); }
  }
  function updateBadges() {
    var list = document.querySelectorAll('.sbchat-badge');
    for (var i = 0; i < list.length; i++) {
      list[i].textContent = S.unread > 99 ? '99+' : String(S.unread);
      list[i].style.display = S.unread > 0 ? 'inline-block' : 'none';
    }
  }

  // ---------- entry points ----------
  function injectUserEntry() {
    if (document.getElementById('sbchat-entry')) return;
    var screen = document.getElementById('screen-help');
    if (!screen) return;
    var card = document.createElement('div');
    card.id = 'sbchat-entry';
    card.className = 'card';
    card.style.margin = '12px 0';
    card.innerHTML =
      '<div style="font-weight:800;font-size:15px;margin-bottom:4px;">Chat with Admin</div>' +
      '<div class="muted" style="font-size:12px;margin-bottom:10px;line-height:1.5;">Message our team directly and get replies right here.</div>' +
      '<button class="btn" id="sbchat-open-user" type="button">Open Chat <span class="sbchat-badge" style="display:none"></span></button>';
    var anchor = document.getElementById('support-ticket-subject');
    var holder = anchor ? (anchor.closest('.card') || anchor.parentElement) : null;
    if (holder && holder.parentNode) holder.parentNode.insertBefore(card, holder);
    else screen.appendChild(card);
    card.querySelector('#sbchat-open-user').onclick = openUserChat;
    updateBadges();
  }
  function ensureFab() {
    if (el.fab) return;
    var b = document.createElement('button');
    b.id = 'sbchat-fab';
    b.type = 'button';
    b.innerHTML = 'Chats <span class="sbchat-badge" style="display:none"></span>';
    b.onclick = openAdminChat;
    document.body.appendChild(b);
    el.fab = b;
    updateBadges();
  }
  function fabVisibility() {
    if (!el.fab) return;
    var a = document.querySelector('.screen.active');
    var onAdmin = !!(a && a.id === 'screen-admin');
    el.fab.style.display = (onAdmin && !overlayOpen()) ? 'flex' : 'none';
  }

  // ---------- lifecycle ----------
  function init(a) {
    S.uid = a.id;
    S.admin = a.role === 'admin';
    build();
    openGlobal();
    refreshUnread();
    if (S.admin) ensureFab(); else injectUserEntry();
  }
  function teardown() {
    closeGlobal();
    closeTyping();
    closeOverlay();
    if (el.fab) { el.fab.remove(); el.fab = null; }
    var e = document.getElementById('sbchat-entry');
    if (e) e.remove();
    S.uid = null; S.thread = null; S.unread = 0; S.msgs = []; S.ids = {};
  }
  function tick() {
    var a = me();
    if (a && a.id !== S.uid) { teardown(); init(a); }
    else if (!a && S.uid) { teardown(); }
    else if (a && S.uid && !S.admin) { injectUserEntry(); }
    fabVisibility();
  }
  setInterval(tick, 1500);
  tick();
})();
