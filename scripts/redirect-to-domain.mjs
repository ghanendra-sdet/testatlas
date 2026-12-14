// Turns the GitHub Pages build into redirects to the same page on the new domain.
// usage: node scripts/redirect-to-domain.mjs <buildDir> <newOrigin> <oldBasePath>
// e.g.   node scripts/redirect-to-domain.mjs build https://tutorialsbookmarks.com /testatlas
// Every page keeps its path: /testatlas/learning-paths/x  ->  https://tutorialsbookmarks.com/learning-paths/x
import fs from 'node:fs';
import path from 'node:path';

const [buildDir = 'build', origin = 'https://tutorialsbookmarks.com', base = '/testatlas'] = process.argv.slice(2);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const stub = (url) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>TestAtlas has moved to Tutorials Bookmarks</title>
<link rel="canonical" href="${esc(url)}">
<meta http-equiv="refresh" content="0; url=${esc(url)}">
<script>location.replace(${JSON.stringify(url)} + location.hash);</script>
</head>
<body><p>TestAtlas has moved to <a href="${esc(url)}">${esc(url)}</a>.</p></body>
</html>
`;

const notFound = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>TestAtlas has moved to Tutorials Bookmarks</title>
<script>
  var p = location.pathname, b = ${JSON.stringify(base)};
  if (p.indexOf(b) === 0) p = p.slice(b.length);
  while (p.charAt(0) === '/') p = p.slice(1);
  location.replace(${JSON.stringify(origin + '/')} + p + location.search + location.hash);
</script>
</head>
<body><p>TestAtlas has moved to <a href="${origin}/">${origin}</a>.</p></body>
</html>
`;

let count = 0;
const walk = (dir) => {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) { walk(full); continue; }
    if (!name.endsWith('.html')) continue;
    if (/^google[0-9a-f]+\.html$/.test(name)) continue; // keep Search Console verification files
    const rel = path.relative(buildDir, full).split(path.sep).join('/');
    if (rel === '404.html') { fs.writeFileSync(full, notFound); continue; }
    let route = rel.endsWith('index.html') ? rel.slice(0, -'index.html'.length) : rel.slice(0, -'.html'.length);
    route = route.replace(/\/$/, '');
    fs.writeFileSync(full, stub(`${origin}/${route}`));
    count++;
  }
};
walk(buildDir);
for (const f of ['sitemap.xml', 'search-index.json']) fs.rmSync(path.join(buildDir, f), { force: true });
console.log(`redirect pages written: ${count}`);
