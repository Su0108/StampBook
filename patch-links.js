// Run in ~/StampBook:  node patch-links.js
// 1) app.html comes back as a tiny redirect, so every old payment link (…/app.html#/pay/…) works again.
// 2) New share links look like https://stampbook.shop/#/p/a1b2c3d4e5f6a7b8 (random token, no invoice number or client name, own domain, no is.gd).
// 3) Fixes everything that still pointed at the deleted app.html (build, service worker, manifest, site links, robots) and lets Google index the homepage.
const fs=require('fs');
const R=(f)=>fs.readFileSync(f,'utf8'), W=(f,s)=>fs.writeFileSync(f,s);
function must(s,t,tag){ if(!s.includes(t)){console.log('NOT FOUND ('+tag+'): '+t.slice(0,70));process.exit(1);} }

// ---------- app.js ----------
let js=R('app.js');
if(!js.includes('get_public_invoice_by_token')){
  let a="    items:(items||[]).map(it=>({name:it.name, qty:Number(it.qty), price:Number(it.price)})) };\n}";
  must(js,a,'mapInvoiceRow'); js=js.replace(a,"    publicToken: row.public_token || '',\n"+a);
  a="async function loadPublicInvoice(id){\n  const { data, error } = await sb.rpc('get_public_invoice', { p_invoice_id: id });";
  must(js,a,'loadPublicInvoice');
  js=js.replace(a,"async function loadPublicInvoice(id, byToken){\n  const { data, error } = byToken\n    ? await sb.rpc('get_public_invoice_by_token', { p_token: id })\n    : await sb.rpc('get_public_invoice', { p_invoice_id: id });");
  a="const CANONICAL_APP_URL = 'https://stampbook.shop/app.html';";
  must(js,a,'canonical'); js=js.replace(a,"const CANONICAL_APP_URL = 'https://stampbook.shop/';");
  a="function invoiceShareLink(invId){\n  return appBaseUrl() + '#/pay/' + encodeURIComponent(invId);\n}";
  must(js,a,'shareLink');
  js=js.replace(a,"function invoiceShareLink(invId){\n  var inv = (typeof invoices !== 'undefined' && invoices.find(function(i){ return i.id === invId; })) || (publicInvoiceData && publicInvoiceData.id === invId ? publicInvoiceData : null);\n  var tok = inv && inv.publicToken;\n  return tok ? appBaseUrl() + '#/p/' + tok : appBaseUrl() + '#/pay/' + encodeURIComponent(invId);\n}");
  a="async function shortenLink(longUrl){\n";
  must(js,a,'shorten'); js=js.replace(a,a+"  if(String(longUrl).indexOf(CANONICAL_APP_URL) === 0) return longUrl; // already short and on our own domain\n");
  a="    } else if(/^#\\/(pay|invoice)\\//.test(location.hash)){";
  must(js,a,'boot branch'); js=js.replace(a,"    } else if(/^#\\/(pay|invoice|p)\\//.test(location.hash)){");
  a="  const invMatch = payMatch ? null : location.hash.match(/^#\\/invoice\\/(.+)$/);\n  const sharedId = payMatch ? decodeURIComponent(payMatch[1])\n  : invMatch ? decodeURIComponent(invMatch[1]) : null;\n  if(sharedId){";
  must(js,a,'boot shared');
  js=js.replace(a,"  const tokMatch = location.hash.match(/^#\\/p\\/([A-Za-z0-9]{8,64})$/);\n  const invMatch = (payMatch || tokMatch) ? null : location.hash.match(/^#\\/invoice\\/(.+)$/);\n  let sharedId = payMatch ? decodeURIComponent(payMatch[1])\n  : invMatch ? decodeURIComponent(invMatch[1]) : null;\n  if(tokMatch){\n    if(await loadPublicInvoice(tokMatch[1], true)) sharedId = currentInvoiceId;\n  } else if(sharedId){");
  a="      history.replaceState({ screen:target }, '', '#/'+(target==='invoice-detail' ? 'invoice/'+currentInvoiceId : target));";
  must(js,a,'replaceState');
  js=js.replace(a,"      history.replaceState({ screen:target }, '', (tokMatch && publicInvoiceView && target==='invoice-detail') ? '#/p/'+tokMatch[1] : '#/'+(target==='invoice-detail' ? 'invoice/'+currentInvoiceId : target));");
  W('app.js',js);
}

// ---------- app.html is a redirect again (old links keep working) ----------
W('app.html',`<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>StampBook</title><meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0;url=./">
<script>location.replace('./' + location.search + location.hash);</script>
</head><body><p><a href="./">Open StampBook</a></p></body></html>
`);

// ---------- index.html: SEO ----------
let ix=R('index.html');
ix=ix.replace('<meta name="robots" content="noindex, follow" />','<meta name="robots" content="index, follow, max-image-preview:large" />\n<meta name="description" content="StampBook is a free billing and invoicing app for Indian freelancers, shops and small businesses. Create GST invoices, share them on WhatsApp and collect payment by UPI." />\n<link rel="canonical" href="https://stampbook.shop/" />');
ix=ix.replace('<title>StampBook App</title>','<title>StampBook: Free Billing &amp; Invoice App for Indian Small Businesses</title>');
ix=ix.replace('content="https://stampbook.shop/index.html"','content="https://stampbook.shop/"');
if(!ix.includes('SoftwareApplication')){
  ix=ix.replace('</head>','<script type="application/ld+json">{"@context":"https://schema.org","@type":"SoftwareApplication","name":"StampBook","applicationCategory":"BusinessApplication","operatingSystem":"Android, Web","description":"Free billing and invoicing app for Indian freelancers, shops and small businesses.","url":"https://stampbook.shop/","offers":{"@type":"Offer","price":"0","priceCurrency":"INR"},"publisher":{"@type":"Organization","name":"Mandal Industries","url":"https://stampbook.shop/"}}</script>\n</head>');
}
if(!ix.includes('<noscript><div id="seo-static">')){
  ix=ix.replace('<body>','<body>\n<noscript><div id="seo-static"><h1>StampBook: free billing and invoice app for India</h1><p>Create invoices, track payments and get paid faster. Share invoices on WhatsApp and collect payment by UPI.</p><p><a href="features.html">Features</a> &middot; <a href="gst-calculator.html">GST Calculator</a> &middot; <a href="qr-code-generator.html">UPI QR Code Generator</a> &middot; <a href="blog/">Blog</a> &middot; <a href="faq.html">FAQ</a> &middot; <a href="download.html">Download</a> &middot; <a href="payments.html">Pricing</a> &middot; <a href="about.html">About</a> &middot; <a href="contact.html">Contact</a></p></div></noscript>');
}
W('index.html',ix);

// ---------- build, service worker, manifest, robots, sitemap, site links ----------
let b=R('build.sh'); b=b.replace(/^cp app\.html www\/index\.html\n?/m,''); W('build.sh',b);
let sw=R('sw.js');
const ver=(ix.match(/app\.js\?v=\d+/)||['app.js?v=1'])[0];
sw=sw.replace(/const V = '[^']*';/,"const V = 'sb-shell-v12';").replace(/const SHELL = \[[^\]]*\];/,"const SHELL = ['index.html','"+ver+"','core.js?v=6','style.min.css?v=4'];").replace("caches.match('app.html')","caches.match('index.html')");
W('sw.js',sw);
let mf=R('manifest.json'); W('manifest.json',mf.replace('"start_url":"/app.html"','"start_url":"/"'));
let rb=R('robots.txt'); W('robots.txt',rb.replace(/Disallow: \/app\.html\n?/,''));
let sm=R('sitemap.xml'); sm=sm.replace(/<url><loc>https:\/\/stampbook\.shop\/welcome\.html<\/loc>[\s\S]*?<\/url>\n?/,''); W('sitemap.xml',sm);
function walk(d){ for(const f of fs.readdirSync(d)){ const p=d+'/'+f; if(fs.statSync(p).isDirectory()){ if(f!=='node_modules'&&f!=='android'&&f!=='.git'&&f!=='www') walk(p); } else if(f.endsWith('.html')&&p!=='./app.html'&&p!=='./index.html'){ let s=R(p),o=s; s=s.split('href="../app.html"').join('href="../"').split('href="app.html"').join('href="./"'); if(s!==o) W(p,s);} } }
walk('.');
console.log('done');
