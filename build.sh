rm -rf www
mkdir www
cp *.html www/
cp *.js *.css manifest.json stampbook-logo.png www/
[ -d blog ] && cp -r blog www/
cp app.html www/index.html
