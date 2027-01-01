// ============================================================
// IDIOMA: o jogo é escrito em português e traduzido na hora de mostrar.
// - idiomas/en.json e idiomas/es.json: { "texto em português": "tradução" }. {0}, {1}... marcam pedaços que variam.
// - Tudo o que o game.js põe na página passa por aqui sozinho (MutationObserver), e o que é escrito no canvas também.
// - Texto novo sem tradução aparece em português. `node ferramentas/idiomas.js` lista o que falta.
// - Para comparar o texto da tela com um texto do código, use IDIOMA.pt(elemento), nunca textContent.
// ============================================================
window.IDIOMA = (() => {
  const LINGUAS = { pt: ['Português', 'pt-BR'], en: ['English', 'en-US'], es: ['Español', 'es-419'] };
  const letra = /[A-Za-zÀ-ú]{2}|^É$|^\d+ a \d+$/, fora = '#txt,#fps,[data-tr=no]';
  let lingua = 'pt', DIC = null, MODELOS = [], pedido = 0; const cache = new Map(), notas = new WeakMap();

  function busca(s) { // s sem espaços nas pontas; devolve null se não souber
    if (Object.hasOwn(DIC, s)) return DIC[s];
    let m;
    if ((m = /^(\d+) a (\d+)$/.exec(s))) return lingua === 'en' ? m[1] + ' to ' + m[2] : s;
    for (const [re, para] of MODELOS) if ((m = re.exec(s))) return para.replace(/\{(\d)\}/g, (_, i) => TR(m[+i + 1] ?? ''));
    for (const sep of [' · ', ', ']) if (s.includes(sep)) { // listas: "Casa · Manhã", "Carne x2, Runa"
      const p = s.split(sep), t = p.map(TR); if (t.some((x, i) => x !== p[i]) && (sep !== ', ' || p.every(x => x.length < 32))) return t.join(sep);
    }
    if ((m = /^(\+?\d+x?|x\d+|[‹✓→]) (.+)$/.exec(s))) return m[1] + ' ' + TR(m[2]);
    if ((m = /^(.+?)( x?\d+(?:\/\d+)?| II| [ABC]|[:!…])$/.exec(s)) && letra.test(m[1])) { const t = TR(m[1]); if (t !== m[1]) return t + m[2]; }
    return null;
  }
  function TR(s) {
    if (!DIC || typeof s !== 'string' || !letra.test(s)) return s;
    let r = cache.get(s); if (r !== undefined) return r;
    const [, a, meio, b] = /^(\s*)([^]*?)(\s*)$/.exec(s), t = busca(meio.replace(/\s+/g, ' ')); r = t === null ? s : a + t + b;
    if (cache.size > 3000) cache.clear(); cache.set(s, r); return r;
  }

  // Regra do Igor (01/01): linha nunca termina em artigo nem em palavrinha de ligação. Cola cada uma na palavra seguinte.
  const CURTAS = /(?<=^|[\s(“"])(a|o|e|é|à|ao|aos|as|os|um|uma|de|da|do|das|dos|em|no|na|nas|nos|ou|se|que|the|an|of|to|in|on|and|or|y|el|la|los|las|un|una|en|del|al) (?=\S)/gi;
  const amarra = s => typeof s === 'string' ? s.replace(CURTAS, '$1\u00a0') : s;

  // ---------- página ----------
  function texto(n) { // nó de texto: guarda o português e mostra a tradução
    const e = n.parentElement; if (!e || e.closest(fora) || /^(SCRIPT|STYLE)$/.test(e.tagName)) return;
    let o = notas.get(n); if (!o || n.data !== o.sai) notas.set(n, o = { pt: n.data, sai: n.data });
    const t = amarra(TR(o.pt)); if (t !== n.data) { o.sai = t; n.data = t; } else o.sai = t;
  }
  function atributos(e) { for (const a of ['title', 'aria-label']) if (e.hasAttribute(a)) { const k = 'pt_' + a.replace('-', '_'), v = e.getAttribute(a); if (e.dataset[k] === undefined || (v !== TR(e.dataset[k]) && v !== e.dataset['s' + k])) e.dataset[k] = v; const t = TR(e.dataset[k]); e.dataset['s' + k] = t; if (t !== v) e.setAttribute(a, t); } }
  function varre(n) {
    if (n.nodeType === 3) return texto(n); if (n.nodeType !== 1) return;
    const w = document.createTreeWalker(n, 4); while (w.nextNode()) texto(w.currentNode);
    if (n.matches('[title],[aria-label]')) atributos(n); for (const e of n.querySelectorAll('[title],[aria-label]')) atributos(e);
  }
  const olho = new MutationObserver(l => { for (const r of l) if (r.type === 'characterData') texto(r.target); else for (const n of r.addedNodes) varre(n); });

  // ---------- canvas (mapa, avisos da luta, números) ----------
  for (const f of ['fillText', 'strokeText', 'measureText']) { const F = CanvasRenderingContext2D.prototype[f]; CanvasRenderingContext2D.prototype[f] = function (t, ...a) { return F.call(this, DIC ? TR(t) : t, ...a); }; }

  async function usa(l) { // troca na hora, sem recarregar; devolve false se não deu para baixar
    if (!LINGUAS[l]) l = 'pt'; const meu = ++pedido; let d = null;
    if (l !== 'pt') { try { const r = await fetch(`idiomas/${l}.json`); if (!r.ok) throw 0; d = await r.json(); } catch (e) { return false; } if (meu !== pedido) return true; }
    lingua = l; DIC = d; cache.clear(); document.documentElement.lang = LINGUAS[l][1];
    MODELOS = d ? Object.keys(d).filter(k => /\{\d\}/.test(k)).sort((a, b) => b.replace(/\{\d\}/g, '').length - a.replace(/\{\d\}/g, '').length)
      .map(k => [new RegExp('^' + k.split(/\{\d\}/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$'), d[k]]) : [];
    varre(document.body); olho.observe(document.body, { childList: true, characterData: true, subtree: true });
    dispatchEvent(new Event('idioma')); return true;
  }
  const pt = e => { let s = ''; const w = document.createTreeWalker(e, 4); while (w.nextNode()) { const n = w.currentNode, o = notas.get(n); s += o && n.data === o.sai ? o.pt : n.data; } return s; };
  usa('pt'); // o português também passa por aqui, por causa das quebras de linha
  return { LINGUAS, usa, TR, amarra, pt, get lingua() { return lingua; }, get local() { return LINGUAS[lingua][1]; } };
})();
const TR = IDIOMA.TR;
