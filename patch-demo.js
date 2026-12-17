// Run in ~/StampBook:  node patch-demo.js   (needs demo.js and guest.js next to it)
// Fully working web demo (sample data, in-memory, nothing saved) - stampbook.shop opens the app without login; Help & Support gets Features / Pricing / About.
// Login is asked only when a guest taps invoices, clients, payments, etc. The Android APK is unchanged (still needs login).
const fs=require('fs');
function must(s,find,tag){ if(!s.includes(find)){console.log('NOT FOUND ('+tag+'): '+find.slice(0,60));process.exit(1);} }
const B=(f)=>fs.readFileSync(f,'utf8');

// ---- app.js ----
let js=B('app.js');
const g1="  if(!auth && !['splash','login','register','otp'].includes(name) && !isPublicInvoiceRoute && !(window.__guest && (window.GUEST_OK||[]).includes(name))){";
if(js.includes(g1)) js=js.replace(g1,"  if(!auth && !['splash','login','register','otp'].includes(name) && !isPublicInvoiceRoute){");
const oldB="      } else if(!getAuth() && window.guestEntry && window.guestEntry()){";
const newB="      } else if(!getAuth() && window.guestEntry && await window.guestEntry()){";
if(js.includes(oldB)) js=js.replace(oldB,newB);
else if(!js.includes(newB)){
  const b="      } else if(!getAuth()){\n        target = 'login';";
  must(js,b,'boot target');
  js=js.replace(b,newB+"\n        target = 'home';\n"+b);
}
fs.writeFileSync('app.js',js);

// ---- app.html ----
let h=B('app.html');
let _fresh=!h.includes('screen-features');
if(_fresh){
  const t='  <!-- LEGAL: TERMS & CONDITIONS -->';
  must(h,t,'legal anchor');
  const hdr=(id,title,back)=>`  <div class="screen" id="screen-${id}">
    <div class="topbar"><div class="backrow"><div class="iconbtn" onclick="goto('help')" id="${id}-back"></div><h1>${title}</h1></div></div>
    <div class="px legal-doc">`;
  const screens=
hdr('features','Features')+`
      <div class="card">
        <h2>Professional invoices</h2><p>Create numbered invoices with line items, tax, discount and extra charges. Ten templates with your logo and brand colour, and one-tap PDF download.</p>
        <h2>Clients and payments</h2><p>Keep client details, see what each client owes, and record full or partial payments against any invoice.</p>
        <h2>UPI QR and online payment</h2><p>Show a UPI QR with the exact amount, or connect your own Razorpay account so clients can pay from the invoice link.</p>
        <h2>Share on WhatsApp</h2><p>Send a short link instead of a heavy attachment. Clients can view the invoice and pay without creating an account.</p>
        <h2>Reports and expenses</h2><p>See revenue by month, outstanding amounts, top clients and your expenses in one place.</p>
        <h2>Secure login</h2><p>Sign in with a one-time password sent to your email. No password to remember.</p>
      </div>
    </div>
  </div>

`+hdr('pricing','Pricing &amp; Payments')+`
      <div class="updated">Last updated: December 17, 2026</div>
      <div class="card">
        <p>StampBook, operated by <strong>Mandal Industries</strong>, is free to use. Here is what is free, what you can pay for, and how money moves.</p>
        <h2>What does it cost?</h2>
        <ul>
          <li><strong>Free: &#8377;0</strong> &ndash; all features, with ads.</li>
          <li><strong>Ad-free weekly: &#8377;79</strong> for 7 days.</li>
          <li><strong>Ad-free monthly: &#8377;199</strong> for 30 days.</li>
          <li><strong>Ad-free yearly: &#8377;799</strong> for 365 days.</li>
        </ul>
        <p>Ad-free plans are one-time purchases. They do not auto-renew, and ads return when the period ends. The exact price is shown before you pay.</p>
        <h2>Where payments are used</h2>
        <p><strong>1. Buying an ad-free plan (you pay StampBook).</strong> Choose a plan in the app and pay through Razorpay checkout using UPI, cards, net banking or other methods Razorpay offers. The payment goes to Mandal Industries and the ad-free period is applied once the payment is verified. See the Refund policy under Help &amp; Support.</p>
        <p><strong>2. Your clients paying your invoices (they pay you).</strong> Each invoice can show your UPI ID with a QR code, or your own Razorpay account for online payment. Those payments go directly to your own UPI ID or gateway account. StampBook does not receive, hold or guarantee those funds.</p>
        <h2>Is it secure?</h2>
        <p>Card, UPI and bank details are entered on Razorpay's secure checkout. StampBook never sees or stores card numbers, CVV or UPI PINs.</p>
        <h2>Need help?</h2>
        <p>Email stampbook03@gmail.com or WhatsApp +91 90837 87933.</p>
      </div>
    </div>
  </div>

`+hdr('about','About StampBook')+`
      <div class="card">
        <p>StampBook is a billing and invoicing app built by <strong>Mandal Industries</strong> in India for freelancers, shops and small businesses who still bill with paper slips, Word files or spreadsheets.</p>
        <p>Our goal is simple: let a small business create a clean, numbered invoice in under a minute, share it on WhatsApp, and make paying it as easy as scanning a QR code.</p>
        <h2>Contact</h2>
        <p>Email: stampbook03@gmail.com<br>WhatsApp / Phone: +91 90837 87933</p>
        <p>Website: stampbook.shop</p>
      </div>
    </div>
  </div>

`;
  h=h.replace(t,()=>screens+t);

  const lg='      <div style="font-size:14px;font-weight:800;margin:22px 0 10px;">Legal</div>';
  must(h,lg,'help legal');
  const about=`      <div style="font-size:14px;font-weight:800;margin:22px 0 10px;">About StampBook</div>
      <div class="menurow" onclick="goto('features')"><span class="l" id="help-features"></span><span class="muted" id="help-chevA"></span></div>
      <div class="menurow" onclick="goto('pricing')"><span class="l" id="help-pricing"></span><span class="muted" id="help-chevB"></span></div>
      <div class="menurow" onclick="goto('about')"><span class="l" id="help-about"></span><span class="muted" id="help-chevC"></span></div>

`;
  h=h.replace(lg,()=>about+lg);


  const sw='      <div class="switch-row">New here? <button onclick="goto(\'register\')">Create an account</button></div>';
  must(h,sw,'login switch row');
  h=h.replace(sw,()=>sw+'\n      <div id="guest-explore"><button onclick="startGuest()">Explore the app first</button></div>');

}
if(!h.includes('src="guest.js"')){
  const sc='<script src="admin-premium2.js"></script>';
  must(h,sc,'script anchor');
  h=h.replace(sc,sc+'\n<script src="guest.js"></script>');
}
if(!h.includes('src="demo.js"')){
  const cj=h.match(/<script src="core\.js[^"]*"><\/script>/);
  must(h,cj?cj[0]:'','core.js tag');
  h=h.replace(cj[0],'<script src="demo.js"></script>\n'+cj[0]);
}
h=h.replace(/app\.js\?v=(\d+)/,(m,n)=>'app.js?v='+(+n+1));
fs.writeFileSync('app.html',h);

// ---- site root: stampbook.shop opens the app; marketing page kept as welcome.html ----
if(!fs.existsSync('welcome.html')){
  let ix=B('index.html');
  if(ix.includes('welcome.html')||ix.length<1500){console.log('index.html already redirect?');}
  else{
    let w=ix.replace(/<link rel="canonical" href="[^"]*"/,'<link rel="canonical" href="https://stampbook.shop/welcome.html"');
    fs.writeFileSync('welcome.html',w);
    fs.writeFileSync('index.html',`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>StampBook: Free Billing &amp; Invoice App for Indian Small Businesses</title>
<meta name="description" content="StampBook is a free billing and invoicing app for Indian freelancers, shops and small businesses.">
<link rel="canonical" href="https://stampbook.shop/">
<meta http-equiv="refresh" content="0;url=app.html">
<script>location.replace('app.html' + (location.hash || ''));</script>
</head><body><p>Opening StampBook&hellip; <a href="app.html">Tap here if nothing happens</a>. <a href="welcome.html">About StampBook</a></p></body></html>
`);
  }
}
let sm=B('sitemap.xml');
if(!sm.includes('welcome.html')){sm=sm.replace('</urlset>','<url><loc>https://stampbook.shop/welcome.html</loc><lastmod>2026-12-17</lastmod></url>\n</urlset>');fs.writeFileSync('sitemap.xml',sm);}
console.log('done (also copy guest.js next to app.html)');
