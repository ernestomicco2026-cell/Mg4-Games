#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright © 2026 ernestomicco2026-cell e gli autori dei contributi
/*
 * Crea un unico file jsnes.js (emulatore NES JSNES, Ben Firshman, licenza Apache-2.0)
 * dai sorgenti in moduli ES, convertito per il WebView di Android 9 (ES2017).
 *
 *   node crea-jsnes.js <cartella repo jsnes> <file di uscita>
 *
 * Il risultato espone window.jsnes = { NES, Controller, Browser, GameGenie }.
 * Serve il pacchetto "typescript" (NODE_PATH che lo contiene).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const [, , repo, out] = process.argv;
if (!repo || !out) { console.error('uso: crea-jsnes.js <repo jsnes> <uscita>'); process.exit(2); }
const srcRoot = path.join(repo, 'src');
const modules = new Map(); // percorso -> codice CommonJS

function load(file) {
    if (modules.has(file)) return;
    modules.set(file, null);
    const code = fs.readFileSync(file, 'utf8');
    const res = ts.transpileModule(code, {
        reportDiagnostics: true,
        compilerOptions: {
            target: ts.ScriptTarget.ES2017,
            module: ts.ModuleKind.CommonJS,
            esModuleInterop: true,
            allowJs: true,
            useDefineForClassFields: false,
        },
        fileName: file,
    });
    const errs = (res.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
    if (errs.length) throw new Error(file + ': ' + ts.flattenDiagnosticMessageText(errs[0].messageText, '\n'));
    modules.set(file, res.outputText);
    for (const m of res.outputText.matchAll(/require\("(\.[^"]+)"\)/g)) load(resolve(file, m[1]));
}

function resolve(from, spec) {
    let p = path.resolve(path.dirname(from), spec);
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.js');
    if (!p.endsWith('.js')) p += '.js';
    if (!fs.existsSync(p)) throw new Error('modulo non trovato: ' + spec + ' da ' + from);
    return p;
}

const entry = path.join(srcRoot, 'index.js');
load(entry);

const id = f => JSON.stringify(path.relative(srcRoot, f).split(path.sep).join('/'));
let bundle = '/*! JSNES - emulatore NES in JavaScript - Ben Firshman e collaboratori - Licenza Apache-2.0\n' +
    ' *  https://github.com/bfirsh/jsnes  (file unico creato per MG4 Games, convertito per Android 9) */\n' +
    '(function () {\n"use strict";\nvar __defs = {}, __cache = {};\n' +
    'function __req(id) { if (__cache[id]) return __cache[id].exports; var m = __cache[id] = { exports: {} }; __defs[id](m, m.exports); return m.exports; }\n';
for (const [file, code] of modules) {
    const body = code.replace(/require\("(\.[^"]+)"\)/g, (m, spec) => '__req(' + id(resolve(file, spec)) + ')');
    bundle += '__defs[' + id(file) + '] = function (module, exports) {\n' + body + '\n};\n';
}
bundle += 'window.jsnes = __req(' + id(entry) + ');\n})();\n';
fs.writeFileSync(out, bundle);
console.log('jsnes: ' + modules.size + ' moduli, ' + bundle.length + ' byte -> ' + out);
