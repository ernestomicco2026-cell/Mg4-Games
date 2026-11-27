Ciao. Devo aggiungere i giochi con intelligenza artificiale al mio Worker esistente "mg4-games" (account Cloudflare f02a9535214b442bf70d097710c7b5dc). Non toccare nulla di quello che c'è già: catalogo, download dei giochi, /registra e controllo dell'header X-Auto-Id devono restare identici.

Fai queste cose, nell'ordine:

1. Aggiungi al Worker "mg4-games" il binding Workers AI con nome esatto `AI`.

2. Aggiungi al codice del Worker il modulo qui sotto (puoi metterlo in un file `ai.js` accanto al file principale, oppure incollarlo in fondo al file principale togliendo la parola `export`).

3. Nel gestore delle richieste, DOPO il controllo esistente di X-Auto-Id (quindi solo per auto riconosciute), aggiungi:

   if (url.pathname.startsWith("/ai/")) return handleAi(request, env, autoId, KV);

   dove `autoId` è il valore dell'header X-Auto-Id già verificato e `KV` è il binding KV che il Worker usa già (il namespace "store-auto", id 810bd8c6c07c421899fab6f7aa4a96aa). Usa il nome del binding che c'è già, non crearne uno nuovo.

4. Pubblica il Worker.

5. Prova e dimmi le risposte (stato HTTP e primi 200 caratteri) di queste chiamate, con User-Agent "MG4Games/test" e header X-Auto-Id "mg4g-prova-claude-01":
   - POST https://mg4-games.ernesto-micco2026.workers.dev/ai/quiz   con corpo {"lang":"it","categoria":"geografia","difficolta":"media"}
   - POST https://mg4-games.ernesto-micco2026.workers.dev/ai/storia con corpo {"lang":"it","genere":"fantasy","passi":[]}
   - POST https://mg4-games.ernesto-micco2026.workers.dev/ai/immagine con corpo {"descrizione":"a small red electric car on a mountain road"} (basta dirmi se c'è il campo "img" e quanto è lungo)
   - POST https://mg4-games.ernesto-micco2026.workers.dev/ai/stato con corpo {}
   - la stessa chiamata /ai/quiz SENZA l'header X-Auto-Id: deve essere rifiutata come le altre richieste senza ID.

Se un modello non è disponibile sul mio account, dimmelo e usa il più simile: per il testo un Llama 3.x instruct che supporti response_format JSON, per le immagini flux-1-schnell o stable-diffusion-xl-lightning (in quel caso adatta la riga che legge r.image).

Codice del modulo:

```js
// MG4 Games: giochi con AI (Quiz AI, Avventura illustrata).
// Da aggiungere al Worker "mg4-games", DOPO il controllo dell'header X-Auto-Id già esistente.
//
//   if (url.pathname.startsWith("/ai/")) return handleAi(request, env, autoId, env.<KV già usato per giochi:>);
//
// Serve il binding Workers AI con nome "AI" (Settings → Bindings → Workers AI).
// Tutto gratis entro la quota giornaliera di Workers AI: limiti per auto e limite totale al giorno.

const MODELLO_TESTO = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MODELLO_IMMAGINE = "@cf/black-forest-labs/flux-1-schnell";

// Limiti per auto al giorno e totali per tutte le auto, calcolati sulla quota gratuita di Workers AI
// (10.000 neuroni al giorno; oltre, sul piano Free le richieste falliscono e non si paga nulla).
// Costo stimato: serie di 5 domande ~130 neuroni, passo di storia ~80, immagine 1024x1024 a 4 passi ~58.
// Totali: 25 x 130 + 45 x 80 + 40 x 58 = circa 9.200 neuroni. Le serie di domande riusate non costano nulla.
const LIMITI_AUTO = { quiz: 10, storia: 30, immagine: 15 };
const LIMITI_TOTALI = { quiz: 25, storia: 45, immagine: 40 };

const LINGUE = { it: "italiano", en: "English", es: "español", de: "Deutsch", fr: "français", pl: "polski", tr: "Türkçe", pt: "português europeu" };
const CATEGORIE = ["generale", "geografia", "storia", "scienza", "sport", "cinema", "musica", "auto", "animali", "cibo"];

const REGOLE = {
  it: "Contenuti adatti a tutta la famiglia, anche ai bambini: niente violenza esplicita, niente contenuti sessuali, " +
      "niente politica, religione o persone reali in situazioni negative. Non inventare fatti: se non sei sicuro, cambia domanda.",
  en: "Family friendly content suitable for children: no explicit violence, no sexual content, no politics, religion " +
      "or real people in negative situations. Do not invent facts: if unsure, pick another question."
};

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function oggi() { return new Date().toISOString().slice(0, 10); }

async function consuma(kv, autoId, tipo) {
  const g = oggi();
  const kAuto = `ai:${g}:${autoId}`, kTot = `ai:${g}:totale`;
  const [a, t] = await Promise.all([kv.get(kAuto, "json"), kv.get(kTot, "json")]);
  const auto = a || {}, tot = t || {};
  if ((auto[tipo] || 0) >= LIMITI_AUTO[tipo]) return "limite_auto";
  if ((tot[tipo] || 0) >= LIMITI_TOTALI[tipo]) return "limite_totale";
  auto[tipo] = (auto[tipo] || 0) + 1;
  tot[tipo] = (tot[tipo] || 0) + 1;
  // i contatori scadono da soli dopo 2 giorni
  await Promise.all([
    kv.put(kAuto, JSON.stringify(auto), { expirationTtl: 172800 }),
    kv.put(kTot, JSON.stringify(tot), { expirationTtl: 172800 })
  ]);
  return null;
}

// estrae il primo oggetto JSON da una risposta del modello
function leggiJson(r) {
  if (r && typeof r.response === "object" && r.response !== null) return r.response;
  const s = String(r && r.response || "");
  const i = s.indexOf("{"), j = s.lastIndexOf("}");
  if (i < 0 || j <= i) throw new Error("risposta senza JSON");
  return JSON.parse(s.slice(i, j + 1));
}

async function chiedi(env, sistema, utente, maxTokens) {
  const r = await env.AI.run(MODELLO_TESTO, {
    messages: [{ role: "system", content: sistema }, { role: "user", content: utente }],
    max_tokens: maxTokens,
    temperature: 0.9,
    response_format: { type: "json_object" }
  });
  return leggiJson(r);
}

// ------------------------------------------------------------------ QUIZ

function quizValido(q) {
  return q && Array.isArray(q.domande) && q.domande.length >= 3 && q.domande.every(d =>
    typeof d.d === "string" && d.d.length > 5 && d.d.length < 220 &&
    Array.isArray(d.r) && d.r.length === 4 && d.r.every(x => typeof x === "string" && x.length > 0 && x.length < 80) &&
    Number.isInteger(d.giusta) && d.giusta >= 0 && d.giusta < 4 && new Set(d.r).size === 4);
}

async function quiz(env, kv, autoId, body) {
  const lang = LINGUE[body.lang] ? body.lang : "it";
  const cat = CATEGORIE.includes(body.categoria) ? body.categoria : "generale";
  const diff = ["facile", "media", "difficile"].includes(body.difficolta) ? body.difficolta : "media";
  const pool = `aiq:${lang}:${cat}:${diff}`;

  // riuso: se ci sono abbastanza serie già create, spesso ne restituisce una (non consuma quota)
  const lista = await kv.list({ prefix: pool + ":", limit: 200 });
  if (lista.keys.length >= 15 && Math.random() < 0.7) {
    const k = lista.keys[Math.floor(Math.random() * lista.keys.length)].name;
    const v = await kv.get(k, "json");
    if (quizValido(v)) return json({ ...v, riuso: true });
  }

  const stop = await consuma(kv, autoId, "quiz");
  if (stop) return json({ errore: stop }, 429);

  const nomeCat = { generale: "cultura generale", auto: "automobili e motori" }[cat] || cat;
  const sistema = `Sei l'autore di un quiz per un gioco in auto (a veicolo fermo). Scrivi in ${LINGUE[lang]}. ${REGOLE[lang] || REGOLE.en} ` +
    `Rispondi SOLO con JSON: {"domande":[{"d":"domanda","r":["risposta1","risposta2","risposta3","risposta4"],"giusta":indice 0-3}]}. ` +
    `Risposte brevi (massimo 6 parole), una sola giusta, le altre plausibili. Posizione della giusta varia.`;
  const utente = `Crea 5 domande di ${nomeCat}, difficoltà ${diff}. Varia gli argomenti. Seme: ${Math.random().toString(36).slice(2, 8)}`;

  let q;
  for (let t = 0; t < 2 && !quizValido(q); t++) {
    try { q = await chiedi(env, sistema, utente, 900); } catch (e) { q = null; }
  }
  if (!quizValido(q)) return json({ errore: "ai_non_valida" }, 502);
  q = { domande: q.domande.slice(0, 5).map(d => ({ d: d.d, r: d.r, giusta: d.giusta })) };
  if (lista.keys.length < 200) await kv.put(`${pool}:${Date.now()}`, JSON.stringify(q), { expirationTtl: 60 * 86400 });
  return json(q);
}

// ------------------------------------------------------------------ AVVENTURA

const GENERI = {
  fantasy: { it: "fantasy con draghi e castelli", en: "fantasy with dragons and castles" },
  spazio: { it: "fantascienza nello spazio", en: "space science fiction" },
  giallo: { it: "giallo leggero, un mistero da risolvere", en: "light mystery to solve" },
  pirati: { it: "avventura di pirati e isole", en: "pirates and islands adventure" },
  giungla: { it: "esplorazione nella giungla", en: "jungle exploration" }
};

function passoValido(p) {
  return p && typeof p.testo === "string" && p.testo.length > 20 && p.testo.length < 900 &&
    typeof p.immagine === "string" && p.immagine.length > 5 &&
    (p.fine === true || (Array.isArray(p.scelte) && p.scelte.length === 3 && p.scelte.every(s => typeof s === "string" && s.length > 1 && s.length < 90)));
}

async function storia(env, kv, autoId, body) {
  const lang = LINGUE[body.lang] ? body.lang : "it";
  const genere = GENERI[body.genere] ? body.genere : "fantasy";
  const passi = Array.isArray(body.passi) ? body.passi.slice(-12) : [];
  const n = passi.length;
  const stop = await consuma(kv, autoId, "storia");
  if (stop) return json({ errore: stop }, 429);

  const sistema = `Sei il narratore di un'avventura a bivi per un gioco in auto (a veicolo fermo). Scrivi in ${LINGUE[lang]}. ${REGOLE[lang] || REGOLE.en} ` +
    `Genere: ${GENERI[genere][lang] || GENERI[genere].en}. Ogni passo: 3-5 frasi vivaci in seconda persona, poi 3 scelte brevi e diverse tra loro. ` +
    `La storia dura circa 8 passi: dal passo 7 avvia il finale, al passo 9 chiudi con "fine": true e nessuna scelta. ` +
    `Rispondi SOLO con JSON: {"testo":"...","scelte":["...","...","..."],"fine":false,"immagine":"descrizione della scena in inglese per un illustratore, max 30 parole"}.`;
  const storiaFinora = passi.map((p, i) => `Passo ${i + 1}: ${String(p.testo || "").slice(0, 600)}\nScelta: ${String(p.scelta || "").slice(0, 90)}`).join("\n\n");
  const utente = n === 0 ? "Inizia una nuova avventura, originale." : `Storia finora:\n${storiaFinora}\n\nScrivi il passo ${n + 1}.`;

  let p;
  for (let t = 0; t < 2 && !passoValido(p); t++) {
    try { p = await chiedi(env, sistema, utente, 700); } catch (e) { p = null; }
  }
  if (!passoValido(p)) return json({ errore: "ai_non_valida" }, 502);
  return json({ testo: p.testo, scelte: p.fine ? [] : p.scelte, fine: !!p.fine || n >= 10, immagine: p.immagine });
}

// ------------------------------------------------------------------ IMMAGINI

async function immagine(env, kv, autoId, body) {
  const desc = String(body.descrizione || "").replace(/[^\p{L}\p{N} ,.'-]/gu, " ").slice(0, 300).trim();
  if (desc.length < 5) return json({ errore: "descrizione_mancante" }, 400);
  const stop = await consuma(kv, autoId, "immagine");
  if (stop) return json({ errore: stop }, 429);
  const stile = body.stile === "quiz" ? "clean colorful illustration, centered subject, plain background" :
    "storybook illustration, warm colors, cinematic wide shot, family friendly";
  const r = await env.AI.run(MODELLO_IMMAGINE, { prompt: `${desc}. ${stile}, no text, no words`, steps: 4 });
  if (!r || !r.image) return json({ errore: "immagine_non_riuscita" }, 502);
  return json({ img: "data:image/jpeg;base64," + r.image });
}

// ------------------------------------------------------------------ INGRESSO

export async function handleAi(request, env, autoId, kv) {
  if (request.method !== "POST") return json({ errore: "solo_post" }, 405);
  if (!env.AI) return json({ errore: "ai_non_configurata" }, 503);
  let body;
  try { body = await request.json(); } catch (e) { return json({ errore: "json_non_valido" }, 400); }
  const path = new URL(request.url).pathname;
  try {
    if (path === "/ai/quiz") return await quiz(env, kv, autoId, body);
    if (path === "/ai/storia") return await storia(env, kv, autoId, body);
    if (path === "/ai/immagine") return await immagine(env, kv, autoId, body);
    if (path === "/ai/stato") {
      const a = await kv.get(`ai:${oggi()}:${autoId}`, "json");
      return json({ usati: a || {}, limiti: LIMITI_AUTO });
    }
  } catch (e) {
    return json({ errore: "ai_errore", dettaglio: String(e && e.message || e).slice(0, 200) }, 500);
  }
  return json({ errore: "non_trovato" }, 404);
}
```
