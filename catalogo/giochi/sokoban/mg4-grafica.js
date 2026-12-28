'use strict';
// MG4 Games - grafica più curata per i giochi 2D (LittleJS). Codice MG4 Games, licenza MIT.
// Disegna una volta sola, dentro l'atlante delle texture, sprite con luci e ombre "dipinte":
// legno con venature, pedine lucide, sfondi sfumati con vignettatura, aloni morbidi.
// Durante il gioco si usano come normali drawTile: nessun costo in più per la scheda grafica dell'auto.
// Uso: initDrawToTexture(8) PRIMA di initDefaultAtlas(), poi G4.* con indici di tile da 16 in su.
const G4 = (() => {
    const S = 500; // lato del tile nello spazio di disegno di textureGenerator.js
    function rnd(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const css = (c, a = 1) => { const [r, g, b] = c; return `rgba(${r},${g},${b},${a})`; };
    const mix = (a, b, t) => [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t));

    // legno: base, venature ondulate e pori; light=true per l'acero chiaro
    function wood(ctx, base, seed, opt = {}) {
        const r = rnd(seed), dark = mix(base, [20, 10, 4], opt.dark !== undefined ? opt.dark : 0.35), lite = mix(base, [255, 240, 210], 0.18);
        ctx.fillStyle = css(base); ctx.fillRect(0, 0, S, S);
        const vertical = !!opt.vertical;
        for (let i = 0; i < 46; i++) {
            const y0 = r() * S, amp = 4 + r() * 14, freq = 0.004 + r() * 0.01, ph = r() * 6, w = 1 + r() * 4;
            ctx.strokeStyle = css(r() < 0.6 ? dark : lite, 0.12 + r() * 0.22); ctx.lineWidth = w; ctx.beginPath();
            for (let x = -10; x <= S + 10; x += 10) {
                const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1 + ph) * amp * 0.25;
                if (vertical) (x < 0 ? ctx.moveTo(y, x) : ctx.lineTo(y, x)); else (x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
            }
            ctx.stroke();
        }
        if (opt.knot) { const kx = 80 + r() * 340, ky = 80 + r() * 340; for (let k = 0; k < 6; k++) { ctx.strokeStyle = css(dark, 0.25); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(kx, ky, 8 + k * 7, 4 + k * 4, 0, 0, Math.PI * 2); ctx.stroke(); } }
        for (let i = 0; i < 1800; i++) { ctx.fillStyle = css(dark, 0.05 + r() * 0.08); ctx.fillRect(r() * S, r() * S, 1 + r() * 2, 1); }
        // vernice: riflesso morbido in diagonale
        const g = ctx.createLinearGradient(0, 0, S, S); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.10)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    }
    // smusso: bordo chiaro in alto a sinistra e scuro in basso a destra (effetto rilievo)
    function bevel(ctx, w, a = 0.35) {
        ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(0, 0, S, w); ctx.fillRect(0, 0, w, S);
        ctx.fillStyle = `rgba(0,0,0,${a * 1.2})`; ctx.fillRect(0, S - w, S, w); ctx.fillRect(S - w, 0, w, S);
    }
    // pedina lucida vista dall'alto: bordo, scanalature concentriche, sfumatura e riflesso
    function disc(ctx, base, opt = {}) {
        const c = S / 2, R = S / 2 - 6, dark = mix(base, [0, 0, 0], 0.55), lite = mix(base, [255, 255, 255], 0.45);
        let g = ctx.createRadialGradient(c - R * 0.3, c - R * 0.35, R * 0.1, c, c, R);
        g.addColorStop(0, css(lite)); g.addColorStop(0.55, css(base)); g.addColorStop(1, css(dark));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = css(dark, 0.8); ctx.beginPath(); ctx.arc(c, c, R - 5, 0, Math.PI * 2); ctx.stroke();
        for (const k of (opt.grooves || [0.78, 0.62])) {
            ctx.lineWidth = 7; ctx.strokeStyle = css(dark, 0.45); ctx.beginPath(); ctx.arc(c + 2, c + 3, R * k, 0, Math.PI * 2); ctx.stroke();
            ctx.lineWidth = 4; ctx.strokeStyle = css(lite, 0.35); ctx.beginPath(); ctx.arc(c - 2, c - 2, R * k, 0, Math.PI * 2); ctx.stroke();
        }
        g = ctx.createRadialGradient(c, c, R * 0.1, c, c, R * 0.55);
        g.addColorStop(0, css(mix(base, lite, 0.25))); g.addColorStop(1, css(base, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R * 0.55, 0, Math.PI * 2); ctx.fill();
        // riflesso
        ctx.save(); ctx.translate(c - R * 0.32, c - R * 0.4); ctx.rotate(-0.6);
        g = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 0.42); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.scale(1, 0.55); ctx.beginPath(); ctx.arc(0, 0, R * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    // corona d'oro (per la dama)
    function crown(ctx) {
        const g = ctx.createLinearGradient(0, 140, 0, 360); g.addColorStop(0, '#fff3a8'); g.addColorStop(0.45, '#ffc928'); g.addColorStop(1, '#a86a00');
        ctx.fillStyle = g; ctx.strokeStyle = '#5a3a00'; ctx.lineWidth = 12; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(120, 340); ctx.lineTo(105, 170); ctx.lineTo(185, 250); ctx.lineTo(250, 140); ctx.lineTo(315, 250); ctx.lineTo(395, 170); ctx.lineTo(380, 340); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e8343c'; for (const [x, y] of [[250, 290], [175, 300], [325, 300]]) { ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; for (const [x, y] of [[105, 170], [250, 140], [395, 170]]) { ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill(); }
    }
    // ombra morbida rotonda
    function blob(ctx, a = 0.6) {
        const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.6, `rgba(0,0,0,${a * 0.55})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    }
    // ombra morbida rettangolare (sotto le scacchiere)
    function softRect(ctx, a = 0.7) {
        // bordo sfumato fatto a strati (il filtro blur non c'è su tutte le WebView)
        for (let i = 0; i < 40; i++) { const m = 10 + i * 2.2; ctx.fillStyle = `rgba(0,0,0,${a / 40 * 1.6})`; ctx.fillRect(m, m, S - m * 2, S - m * 2); }
    }
    // alone bianco (si tinge con il colore di drawTile)
    function glow(ctx) {
        const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.4)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    }
    // sfondo: sfumatura radiale con vignettatura e un po' di grana
    function backdrop(ctx, inner, outer, seed = 1, texture = 0.04) {
        const g = ctx.createRadialGradient(S / 2, S * 0.42, S * 0.05, S / 2, S / 2, S * 0.75); g.addColorStop(0, css(inner)); g.addColorStop(1, css(outer));
        ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
        const r = rnd(seed); for (let i = 0; i < 2500; i++) { ctx.fillStyle = r() < 0.5 ? `rgba(255,255,255,${texture})` : `rgba(0,0,0,${texture * 1.5})`; ctx.fillRect(r() * S, r() * S, 2, 2); }
    }
    // disegna un tile a tutto schermo (sfondo), in coordinate del mondo
    function fillScreen(tile, color) {
        const size = mainCanvasSize.scale(1 / cameraScale).add(vec2(2));
        drawTile(cameraPos, size, tile, color);
    }
    const make = (i, fn, d) => drawToTexture(i, fn, d || 'mg4 grafica');
    return { S, rnd, css, mix, wood, bevel, disc, crown, blob, softRect, glow, backdrop, fillScreen, make };
})();
