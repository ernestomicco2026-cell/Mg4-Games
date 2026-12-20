#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
// Avviso (non blocca la build): segnala nei giochi web la sintassi JavaScript che la WebView 66 (Chrome 66) non
// capisce, cioè oltre ES2018: ?. ?? ??= ||= &&= campi di classe e #privati, catch senza parametro, numeri con _ ecc.
// Dalla 0.7.2 i giochi web girano con il motore web aggiornato (WebView 138): questo controllo serve solo a sapere
// quali giochi non partirebbero ancora con la 66. Parser: acorn 8.14.0 (MIT, strumenti/acorn/).
// Uso: node strumenti/controlla-sintassi.js [cartelle...]   (di serie: assets dell'app e catalogo/giochi)
const fs = require('fs'), path = require('path');
const acorn = require(path.join(__dirname, 'acorn', 'acorn.js'));
const root = path.join(__dirname, '..');
const dirs = process.argv.slice(2).length ? process.argv.slice(2) : [path.join(root, 'app/src/main/assets'), path.join(root, 'catalogo/giochi')];
let files = 0, bad = [];
function parse(code) {
  for (const t of ['script', 'module']) {
    try { acorn.parse(code, { ecmaVersion: 2018, sourceType: t, allowHashBang: true }); return null; }
    catch (e) { if (t === 'module') return e; }
  }
}
function check(p) {
  const src = fs.readFileSync(p, 'utf8');
  const parts = [];
  if (p.endsWith('.html')) {
    const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi; let m;
    while ((m = re.exec(src))) if (!/type=["'](?!module|text\/javascript)/i.test(m[1])) parts.push(m[2]);
  } else parts.push(src);
  for (const c of parts) {
    files++;
    const e = parse(c);
    if (e) bad.push(`${path.relative(root, p)}:${e.loc.line}:${e.loc.column}  ${e.message.replace(/ \(\d+:\d+\)$/, '')}`);
  }
}
function walk(d) {
  if (!fs.existsSync(d)) return;
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p); else if (/\.(m?js|html)$/.test(f)) check(p);
  }
}
dirs.forEach(walk);
if (bad.length) {
  console.log(`AVVISO sintassi: ${bad.length} file non partirebbero con la WebView 66 (con la 138 vanno). Il primo errore di ogni file:`);
  bad.forEach(b => console.log('  ' + b));
} else console.log(`sintassi: ${files} script controllati, tutti compatibili anche con la WebView 66`);
process.exit(0);
