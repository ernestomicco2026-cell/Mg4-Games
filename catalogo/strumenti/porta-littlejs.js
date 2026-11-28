#!/usr/bin/env node
/*
 * Porta un gioco di LittleJS Arcade (Frank Force, licenza MIT) nel catalogo di MG4 Games.
 *
 *   node porta-littlejs.js <cartella LittleJSArcade> <nome gioco> <cartella destinazione> [opzioni JSON]
 *
 * Cosa fa:
 *  - copia la pagina del gioco e i file che usa (motore minimizzato, template, font);
 *  - converte tutto il JavaScript in una forma che capisce anche il WebView di Android 9
 *    (niente ?. ?? ??= e campi di classe), con TypeScript;
 *  - aggiunge mg4pad.js (pad letti dall'app), i polyfill e il ponte verso l'app (FPS nei log);
 *  - aggiunge le traduzioni (mg4lang.js, mg4-testi.js, mg4-i18n.js);
 *  - toglie i parametri ?versione dai link, così funziona offline dentro lo zip.
 * Il game.json (nome, autore, licenza, crediti) si scrive a parte.
 * Serve il pacchetto "typescript" (NODE_PATH che lo contiene).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const [, , arcade, game, dest, optsJson] = process.argv;
if (!arcade || !game || !dest) {
    console.error('uso: porta-littlejs.js <arcade> <gioco> <destinazione> [opzioni JSON]');
    process.exit(2);
}
const opts = optsJson ? JSON.parse(optsJson) : {};

function downlevel(code, name) {
    const out = ts.transpileModule(code, {
        reportDiagnostics: true,
        compilerOptions: {
            target: ts.ScriptTarget.ES2017,
            module: ts.ModuleKind.ESNext,
            moduleDetection: ts.ModuleDetectionKind.Legacy,
            allowJs: true,
            removeComments: false,
            useDefineForClassFields: false,
            importHelpers: false,
            noEmitHelpers: false,
        },
        fileName: name + '.js',
    });
    const errs = (out.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
    if (errs.length) {
        errs.slice(0, 5).forEach(d => console.error(name + ': ' + ts.flattenDiagnosticMessageText(d.messageText, '\n')));
        throw new Error('conversione non riuscita: ' + name);
    }
    // transpileModule aggiunge "use strict"/exports solo per i moduli: qui sono script normali
    return out.outputText.replace(/^Object\.defineProperty\(exports[^\n]*\n/m, '');
}

const gamesDir = path.join(arcade, 'games');
const srcHtml = path.join(gamesDir, game + '.html');
let html = fs.readFileSync(srcHtml, 'utf8');
fs.mkdirSync(dest, { recursive: true });

const copied = [];

// 1. script esterni: il loader del motore diventa il motore minimizzato, i template vengono copiati
html = html.replace(/<script\s+src="([^"]+)"\s*><\/script>/g, (m, src) => {
    const clean = src.split('?')[0];
    let from, to;
    if (/engineLoader\.js$/.test(clean)) {
        from = path.join(arcade, 'dist', 'littlejs.min.js');
        to = 'littlejs.js';
    } else {
        from = path.resolve(gamesDir, clean);
        to = path.basename(clean);
    }
    if (!fs.existsSync(from)) throw new Error('file mancante: ' + from);
    if (/\.wasm\.js$/.test(to)) {
        // librerie WebAssembly (box2d): copiate così come sono, con il loro .wasm
        fs.copyFileSync(from, path.join(dest, to));
        const wasm = from.replace(/\.js$/, '.wasm');
        if (fs.existsSync(wasm)) fs.copyFileSync(wasm, path.join(dest, path.basename(wasm)));
    } else {
        fs.writeFileSync(path.join(dest, to), downlevel(fs.readFileSync(from, 'utf8'), to));
    }
    copied.push(to);
    let tag = '<script src="' + to + '"></script>';
    if (to === 'littlejs.js') {
        // prima del motore: pad dell'app e polyfill per i WebView vecchi
        tag = '<script src="../../lib/mg4pad.js"></script>\n    <script src="mg4lang.js"></script>\n    <script src="mg4-testi.js"></script>\n' +
            '    <script src="mg4-i18n.js"></script>\n    <script src="mg4-compat.js"></script>\n    ' + tag;
    }
    return tag;
});

// 2. script nel corpo della pagina
html = html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => '<script>' + downlevel(code, game) + '</script>');

// 3. ponte verso l'app, dopo tutto il resto
html = html.replace(/<\/body>/i, '    <script src="mg4-bridge.js"></script>\n</body>');

// 4. modifiche specifiche del gioco (sostituzioni testuali controllate)
for (const [a, b] of (opts.sostituzioni || [])) {
    if (!html.includes(a)) throw new Error('sostituzione non trovata: ' + a);
    html = html.split(a).join(b);
}

// 5. font o file extra (es. twemoji.ttf)
for (const extra of (opts.extra || [])) {
    fs.copyFileSync(path.join(gamesDir, extra), path.join(dest, extra));
    copied.push(extra);
}

fs.writeFileSync(path.join(dest, 'index.html'), html);
// la licenza MIT chiede di distribuire anche l'avviso di copyright
fs.copyFileSync(path.join(arcade, 'LICENSE'), path.join(dest, 'LICENSE.txt'));
fs.copyFileSync(path.join(__dirname, 'mg4-compat.js'), path.join(dest, 'mg4-compat.js'));
fs.copyFileSync(path.join(__dirname, 'mg4-bridge.js'), path.join(dest, 'mg4-bridge.js'));
// traduzioni (8 lingue): le frasi nuove vanno aggiunte in strumenti/littlejs-testi.py
// mg4-grafica.js: sprite dipinti (legno, pedine, sfondi). ATTENZIONE: rifare il porting di un gioco già portato
// sovrascrive index.html e perde le modifiche grafiche MG4 (dama, scacchi, forza-quattro, snake, tank-combat, gem-fighter, emoji-survivors).
for (const f of ['mg4lang.js', 'mg4-testi.js', 'mg4-i18n.js', 'mg4-grafica.js']) fs.copyFileSync(path.join(__dirname, f), path.join(dest, f));
console.log(game + ' -> ' + dest + '  (' + copied.join(', ') + ')');
