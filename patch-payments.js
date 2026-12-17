// Run in ~/StampBook:  node patch-payments.js
// Website only. Adds payments.html (pricing + how payments work) and links to it. No app changes.
const fs=require('fs');
const ref=fs.readFileSync('refund.html','utf8');
const i=ref.indexOf('<section class="block">'), j=ref.indexOf('</section>',i)+10;
if(i<0||j<10){console.log('NOT FOUND refund.html layout');process.exit(1);}
let head=ref.slice(0,i), tail=ref.slice(j);
const T='Pricing &amp; Payments | StampBook';
const D='StampBook pricing and how payments work: free to use, optional ad-free plans paid through Razorpay, and invoice payments that go straight to the business.';
head=head.replace(/<title>[\s\S]*?<\/title>/,'<title>'+T+'</title>')
 .replace(/(<meta name="description" content=")[^"]*"/,'$1'+D+'"')
 .replace(/(<meta property="og:title" content=")[^"]*"/,'$1'+T+'"')
 .replace(/(<meta property="og:description" content=")[^"]*"/,'$1'+D+'"')
 .split('refund.html').join('payments.html');
const ld='<script type="application/ld+json">'+JSON.stringify({"@context":"https://schema.org","@type":"Product","name":"StampBook ad-free plan","description":"Optional ad-free period for the StampBook billing and invoicing app. One-time purchase, no auto-renewal.","brand":{"@type":"Brand","name":"StampBook"},"offers":[
 {"@type":"Offer","name":"Weekly (7 days)","price":"79","priceCurrency":"INR","url":"https://stampbook.shop/payments.html"},
 {"@type":"Offer","name":"Monthly (30 days)","price":"199","priceCurrency":"INR","url":"https://stampbook.shop/payments.html"},
 {"@type":"Offer","name":"Yearly (365 days)","price":"799","priceCurrency":"INR","url":"https://stampbook.shop/payments.html"}]})+'</script>\n';
head=head.replace('</head>',ld+'</head>');
const body=`<section class="block"><div class="narrow legal"><h1 style="font-size:36px;margin:0 0 6px">Pricing &amp; Payments</h1>
<p style="color:var(--muted)">Last updated: December 17, 2026</p>
<p>StampBook, operated by <strong>Mandal Industries</strong>, is free to use. This page explains what is free, what you can pay for, and how money moves, so there are no surprises.</p>
<h2>What does StampBook cost?</h2>
<div class="grid">
<div class="card"><h3>Free</h3><p><strong>&#8377;0</strong></p><p>All features: invoices, clients, payments, reports and PDF export. The app shows ads.</p></div>
<div class="card"><h3>Ad-free &middot; Weekly</h3><p><strong>&#8377;79</strong> for 7 days</p><p>Removes ads for 7 days.</p></div>
<div class="card"><h3>Ad-free &middot; Monthly</h3><p><strong>&#8377;199</strong> for 30 days</p><p>Removes ads for 30 days.</p></div>
<div class="card"><h3>Ad-free &middot; Yearly</h3><p><strong>&#8377;799</strong> for 365 days</p><p>Removes ads for 365 days.</p></div>
</div>
<p>Ad-free plans are one-time purchases for the chosen period. They do not auto-renew, and ads return when the period ends. Prices are in Indian rupees and the exact price is always shown before you pay.</p>
<h2>Where payments are used</h2>
<h3>1. Buying an ad-free plan (you pay StampBook)</h3>
<p>In the app, open the ad-free option, choose a plan and pay through <strong>Razorpay</strong> checkout using UPI, cards, net banking or other methods Razorpay offers. The payment goes to Mandal Industries, and the ad-free period is applied to your account once the payment is verified. Refunds are covered in our <a href="refund.html">Refund Policy</a>.</p>
<h3>2. Your clients paying your invoices (they pay you)</h3>
<p>Each invoice can show your UPI ID with a QR code for the exact amount. If you connect your own Razorpay account, your client can also pay online from the invoice link. These payments go directly to <strong>your</strong> UPI ID or <strong>your</strong> gateway account. StampBook does not receive, hold or guarantee those funds.</p>
<h2>Is it secure?</h2>
<p>Card, UPI and bank details are entered on Razorpay's secure checkout. StampBook never sees or stores card numbers, CVV or UPI PINs. We verify each online payment on our server before marking anything as paid.</p>
<h2>Need help with a payment?</h2>
<p>Email <a href="mailto:stampbook03@gmail.com">stampbook03@gmail.com</a> or WhatsApp <a href="https://wa.me/919083787933">+91 90837 87933</a> with your registered phone or email, the date, amount and transaction ID. See also our <a href="terms.html">Terms &amp; Conditions</a>, <a href="privacy.html">Privacy Policy</a> and <a href="contact.html">Contact</a> page.</p>
</div></section>`;
fs.writeFileSync('payments.html',head+body+tail);
// footer + home nav links
const files=fs.readdirSync('.').filter(f=>f.endsWith('.html')&&f!=='app.html'&&!f.startsWith('google'));
let n=0;
for(const f of files){
  let s=fs.readFileSync(f,'utf8'),o=s;
  s=s.replace('<li><a href="refund.html">Refund Policy</a></li>','<li><a href="payments.html">Pricing &amp; Payments</a></li><li><a href="refund.html">Refund Policy</a></li>');
  if(f==='index.html') s=s.replace('<a href="faq.html">FAQ</a><a href="about.html">About</a>','<a href="faq.html">FAQ</a><a href="payments.html">Pricing</a><a href="about.html">About</a>');
  if(s!==o){fs.writeFileSync(f,s);n++;}
}
let sm=fs.readFileSync('sitemap.xml','utf8');
if(!sm.includes('payments.html')){sm=sm.replace('</urlset>','<url><loc>https://stampbook.shop/payments.html</loc><lastmod>2026-12-17</lastmod></url>\n</urlset>');fs.writeFileSync('sitemap.xml',sm);}
console.log('done: payments.html created, links added in '+n+' pages');
