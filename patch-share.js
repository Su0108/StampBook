// patch-share.js — share fixes + optional client email. Run in ~/StampBook: node patch-share.js
const fs=require('fs');
function rd(f){return fs.readFileSync(f,'utf8');}
let js=rd('app.js'), html=rd('index.html'), n=0;
function rep(s,a,b,label){ if(s.includes(b)&&!s.includes(a)){console.log('already: '+label);return s;} if(!s.includes(a)){console.log('MISSING: '+label);process.exitCode=1;return s;} n++; return s.replace(a,b); }

// 1) shareInvoice rewrite
const start=js.indexOf('async function shareInvoice(invId, kind, btn){');
const end=js.indexOf('async function markAsSent');
if(start<0||end<0){console.log('MISSING shareInvoice');process.exit(1);}
if(!js.includes('/*share-v2*/')){
const NEW=`/*share-v2*/
async function shareInvoice(invId, kind, btn){
  const inv = computeInvoice(getDisplayInvoice(invId));
  const c = getDisplayClient(inv.clientId) || {};
  const business = getDisplayBusiness();
  if(btn) setBtnLoading(btn, true);
  const link = await shortenLink(invoiceShareLink(invId));
  const text = \`Invoice from \${business.name}\\nClient: \${c.name||''}\\nAmount: \${rupee(inv.total)} · \${inv.status}\\nView & Pay: \${link}\`;
  const copy = async ()=>{ try{ await navigator.clipboard.writeText(link); return true; }catch(e){ return false; } };
  try{
    if(kind==='whatsapp'){
      const ph = String(c.phone||'').replace(/\\D/g,'').slice(-10);
      if(ph.length===10){
        window.open('https://wa.me/'+COUNTRY_CODE.replace('+','')+ph+'?text='+encodeURIComponent(text), '_blank');
        if(await copy()) showToast('Link copied too — paste it if this number is not on WhatsApp');
      } else {
        const ok = await copy();
        window.open('https://wa.me/?text='+encodeURIComponent(text), '_blank');
        showToast(ok ? 'No client phone saved — link copied, choose a contact' : 'No client phone saved — choose a contact');
      }
    } else if(kind==='email'){
      const subject = encodeURIComponent(\`Your invoice from \${business.name}\`);
      window.location.href = \`mailto:\${c.email||''}?subject=\${subject}&body=\${encodeURIComponent(text)}\`;
    } else if(navigator.share){
      try{ await navigator.share({ title:'Invoice from '+business.name, text }); }catch(e){}
    } else if(await copy()){
      showToast('Link copied: '+link);
    } else {
      prompt('Copy this link:', link);
    }
  } finally { if(btn) setBtnLoading(btn, false); }
}
`;
js=js.slice(0,start)+NEW+js.slice(end); n++;
}else console.log('already: shareInvoice');

// 2) email optional
const mand="  if(!email){ alert('Please enter the client\\'s email address.'); return; }\n";
js=js.split("if(!email){ alert('Please enter the client\\'s email address.'); return; }\n    ").join('');
js=js.split("if(!email){ alert('Please enter the client\\'s email address.'); return; }").join('');
js=js.split("if(!EMAIL_RE.test(email)){").join("if(email && !EMAIL_RE.test(email)){");
n++;

// 3) html notes
const note='<div class="hint" style="font-size:12px;color:#64748b;margin-top:4px">Optional — adding an email is recommended: your client also gets a payment confirmation message.</div>';
html=html.replace('<label>Email Address *</label>','<label>Email Address (Optional)</label>');
if(!html.includes('Optional — adding an email')){
 html=html.replace(/(<input id="ac-email"[^>]*>)(<\/div>)/,'$1'+note+'$2');
 html=html.replace(/(<input id="qc-email"[^>]*>)(<\/div>)/,'$1'+note+'$2');
}
html=html.replace('placeholder="Email address *"','placeholder="Email address (optional)"');
const v=(js.match(/app\.js\?v=(\d+)/)||[])[0];
html=html.replace(/app\.js\?v=(\d+)/g,(m,d)=>'app.js?v='+(+d+1));
if(fs.existsSync('sw.js')){let s=rd('sw.js');s=s.replace(/app\.js\?v=\d+/g,'app.js?v='+(+/app\.js\?v=(\d+)/.exec(html)[1]));fs.writeFileSync('sw.js',s);}
fs.writeFileSync('app.js',js); fs.writeFileSync('index.html',html);
try{require('child_process').execSync('node --check app.js',{stdio:'inherit'});}catch(e){console.log('SYNTAX ERROR');process.exit(1);}
console.log('done, changes:',n);
