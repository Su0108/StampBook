// Run in ~/StampBook:  node patch-help.js   (needs helpmore.js next to it; run AFTER patch-demo.js)
// Adds the remaining homepage sections to Help & Support: How it works, Who uses StampBook, Free tools, Guides, Disclaimer.
const fs=require('fs');
let h=fs.readFileSync('app.html','utf8');
if(h.includes('screen-how')){console.log('already applied');process.exit(0);}
function must(f,t){ if(!f.includes(t)){console.log('NOT FOUND: '+t.slice(0,60)+'  (run patch-demo.js first)');process.exit(1);} }
const A='  <!-- LEGAL: TERMS & CONDITIONS -->';
must(h,A);
const scr=(id,title,body)=>`  <div class="screen" id="screen-${id}">
    <div class="topbar"><div class="backrow"><div class="iconbtn" onclick="goto('help')" id="${id}-back"></div><h1>${title}</h1></div></div>
    <div class="px legal-doc">
      <div class="card">
${body}
      </div>
    </div>
  </div>

`;
const screens=
scr('how','How it works',`        <h2>1. Set up your business</h2><p>Add your business name, address, GSTIN, bank or UPI details and logo once.</p>
        <h2>2. Add a client and invoice</h2><p>Pick or add a client, add items and quantities, and StampBook totals everything and numbers the invoice.</p>
        <h2>3. Share and get paid</h2><p>Send the link or PDF on WhatsApp or email. Record the payment when it arrives and the status updates.</p>`)+
scr('who','Who uses StampBook',`        <p>StampBook is made for people who bill clients but do not want complicated accounting software: freelance designers and developers, photographers, tutors, consultants, repair and service shops, wholesalers and home businesses.</p>
        <p>If you currently make invoices in Word, Excel or on paper, StampBook replaces that with something faster and tidier, without monthly fees.</p>`)+
scr('disclaimer','Disclaimer',`        <p>StampBook is a billing and invoicing app operated by <strong>Mandal Industries</strong>. This page explains what our software and our guides can and cannot do.</p>
        <h2>1. General information only</h2><p>The articles in our blog and the text on our website are general information for small business owners. They are not legal, tax, accounting or financial advice. Tax rules, including GST, change over time. Please confirm details with a chartered accountant, a tax professional or the official government portal before you act on them.</p>
        <h2>2. You choose the tax details</h2><p>StampBook calculates totals from the tax rate, discount and amounts that you enter. It does not decide which GST rate, HSN or SAC code, or tax treatment applies to what you sell. You are responsible for the accuracy of every invoice you issue.</p>
        <h2>3. Not an accounting or tax filing tool</h2><p>StampBook helps you create invoices, track clients and payments, and view simple reports. It does not file GST returns and does not replace your books of account or advice from your accountant.</p>
        <h2>4. Payments</h2><p>Payments go directly to your own UPI ID or your own payment gateway account. StampBook does not hold your funds and is not a party to the sale between you and your client.</p>
        <h2>5. Availability</h2><p>We work to keep the app running, but we cannot promise it will always be available or free of errors. Please keep your own copies of important invoices, for example by downloading the PDF.</p>
        <h2>6. Questions</h2><p>Write to stampbook03@gmail.com if something looks wrong or out of date.</p>`);
h=h.replace(A,()=>screens+A);
const L='      <div style="font-size:14px;font-weight:800;margin:22px 0 10px;">Legal</div>';
must(h,L);
const row=(id,act,ext)=> ext
 ? `      <a class="menurow" href="${act}" target="_blank" rel="noopener" style="text-decoration:none;"><span class="l" id="${id}"></span><span class="muted help-chev"></span></a>\n`
 : `      <div class="menurow" onclick="goto('${act}')"><span class="l" id="${id}"></span><span class="muted help-chev"></span></div>\n`;
const more=
 row('help-how','how')+row('help-who','who')+
 `\n      <div style="font-size:14px;font-weight:800;margin:22px 0 10px;">Free tools</div>\n`+
 row('help-gst','https://stampbook.shop/gst-calculator.html',1)+row('help-qr','https://stampbook.shop/qr-code-generator.html',1)+
 `\n      <div style="font-size:14px;font-weight:800;margin:22px 0 10px;">Guides for small business owners</div>\n`+
 row('help-g1','https://stampbook.shop/blog/gst-invoice-format-india.html',1)+row('help-g2','https://stampbook.shop/blog/how-to-create-professional-invoice.html',1)+row('help-g3','https://stampbook.shop/blog/invoice-payment-terms-explained.html',1)+'\n';
// put How/Who right after the existing About rows, tools + guides before Legal
const ab=`<span class="muted" id="help-chevC"></span></div>\n`;
must(h,ab);
h=h.replace(ab,()=>ab+row('help-how','how')+row('help-who','who'));
h=h.replace(L,()=>more.split('\n      <div style="font-size:14px;font-weight:800;margin:22px 0 10px;">Free tools</div>')[1].replace(/^/,'\n      <div style="font-size:14px;font-weight:800;margin:22px 0 10px;">Free tools</div>')+L);
// Disclaimer row after Refund row
const rf=`<span class="muted" id="help-chev6"></span>\n      </div>\n`;
must(h,rf);
h=h.replace(rf,()=>rf+row('help-disc','disclaimer'));
if(!h.includes('src="helpmore.js"')){ const g='<script src="guest.js"></script>'; must(h,g); h=h.replace(g,g+'\n<script src="helpmore.js"></script>'); }
h=h.replace(/app\.js\?v=(\d+)/,(m,n)=>'app.js?v='+(+n+1));
fs.writeFileSync('app.html',h);
console.log('done');
