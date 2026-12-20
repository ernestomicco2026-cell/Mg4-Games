// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
// Crea le icone dei giochi (cover.png 512x512) disegnandole con icone.html in un browser senza finestra (Playwright).
// Uso: node strumenti/icone/crea-icone.js [cartella_anteprime]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..', '..');
  const b = await chromium.launch(), page = await b.newPage();
  await page.goto('file://' + path.join(__dirname, 'icone.html'));
  // node crea-icone.js [cartella_anteprime] [id,id,...]: con l'elenco rifà solo quelle icone
  const only = (process.argv[3] || '').split(',').filter(Boolean);
  const ids = (await page.evaluate(() => window.ICONE)).filter(i => !only.length || only.includes(i));
  for (const id of ids) {
    const data = await page.evaluate(i => window.disegna(i), id);
    const png = Buffer.from(data.split(',')[1], 'base64');
    let dest = null;
    if (id.startsWith('emu-')) dest = path.join(root, 'app/src/main/assets/emu/icone', id.slice(4) + '.png');
    else if (fs.existsSync(path.join(root, 'catalogo/giochi', id))) dest = path.join(root, 'catalogo/giochi', id, 'cover.png');
    else if (fs.existsSync(path.join(root, 'app/src/main/assets/games', id))) dest = path.join(root, 'app/src/main/assets/games', id, 'cover.png');
    if (dest) { fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, png); }
    if (process.argv[2]) fs.writeFileSync(path.join(process.argv[2], id + '.png'), png);
    console.log(id, dest ? path.relative(root, dest) : '(solo anteprima)');
  }
  await b.close();
})();
