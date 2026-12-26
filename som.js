// ============================================================
// SOM: engenharia de som do jogo inteiro.
// Carregado depois do game.js. Não altera regras nem desenho: só observa o estado
// (posição, sala, hora, batalha) e embrulha funções do jogo para saber o que tocou.
// Se algo falhar aqui, o jogo continua em silêncio.
//
// Como acrescentar:
//  - música de um lugar novo: ponha o mp3 em sons/, a duração em MUSICAS e a regra em musicaDaCena()
//  - som contínuo de um objeto: uma linha em EMISSORES (posição, sala, alcance em px, volume)
//  - som ocasional (bicho, rangido): uma linha em EVENTOS
//  - som de uma ação: chame SOM.toca('nome', { x, y }) ou acrescente em mapaSfx
// ============================================================
window.SOM = (() => {
  'use strict';
  const J = window.JOGO; // ponte exposta no fim do game.js: J.x lê (e troca) o que muda durante o jogo
  const { P, NPC, AG, VILL, VILLW, FX, FY, POND, RIVER, STALLS, BUSHES, BUSH, TREES, TG, BIRDS, DUCKS, FOL, FAUNA, VOZ, DN, cam, flags, $, hourF, wind, inPlaza, onRoad, inTall, running, lampOn } = J;
  const B = 'sons/', PADM = .25;
  // duração exata do laço (batida x compassos); os arquivos têm 0,25 s de sobra em cada ponta
  const MUSICAS = {
    titulo: { L: 60 / 76 * 96, v: .8 }, casa: { L: 60 / 58 * 80, v: 1.35 }, vila_dia: { L: 60 / 276 * 384, v: .62 }, vila_noite: { L: 60 / 138 * 192, v: .7 }, rota: { L: 60 / 112 * 192, v: .62 }, taverna: { L: 60 / 118 * 128 },
    batalha: { L: 60 / 148 * 128, v: .66, bars: 32 }, batalha_vitoria: { L: 60 / 176 * 128, v: .68, bars: 32 }, batalha_perigo: { L: 60 / 176 * 128, v: .7, bars: 32 },
    monte: { L: 60 / 80 * 128, v: .9 }, senhor: { L: 60 / 144 * 96, v: .63, bars: 32 }, senhor_vitoria: { L: 60 / 174 * 96, v: .65, bars: 32 }, senhor_perigo: { L: 60 / 174 * 96, v: .67, bars: 32 },
    mata: { L: 60 / 72 * 128, v: .85 }, anciao: { L: 60 / 126 * 128, v: .63, bars: 32 }, anciao_vitoria: { L: 60 / 152 * 128, v: .65, bars: 32 }, anciao_perigo: { L: 60 / 152 * 128, v: .67, bars: 32 },
    chefe: { L: 60 / 138 * 128, v: .63, bars: 32 }, chefe_vitoria: { L: 60 / 164 * 128, v: .65, bars: 32 }, chefe_perigo: { L: 60 / 164 * 128, v: .67, bars: 32 },
  };
  // rotas fora da vila: música e ambiente têm o nome da sala; perto do chefe, o tema dele é carregado antes
  const ROTAS = { mata: { chefe: 'anciao', ponto: [640, 1036] }, monte: { chefe: 'senhor', ponto: [640, 176] } };
  const CFG = Object.assign({ mus: 80, amb: 100, fx: 100, fones: true }, (() => { try { return JSON.parse(localStorage.getItem('rpg_som') || '{}'); } catch (e) { return {}; } })());
  const salva = () => { try { localStorage.setItem('rpg_som', JSON.stringify(CFG)); } catch (e) {} };
  let ctx = null, M, LIM, MUS, DUCK, AMB, EFX, UI, REV, REVG = [], IDX = null, SHEET = null, sheetOff = 0, LACOS = {}, espaco = '';
  const BUF = new Map(), RAW = new Map(), usado = {};
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), um = a => a[(Math.random() * a.length) | 0];
  const now = () => ctx.currentTime;
  const alvo = (p, v, k = .15) => p.setTargetAtTime(v, ctx.currentTime, k);

  // ---------- arquivos ----------
  const baixa = n => { if (!RAW.has(n)) RAW.set(n, fetch(B + n + '.mp3').then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(e => { RAW.delete(n); throw e; })); return RAW.get(n); };
  // Som aberto na memória pesa muito no celular: músicas e ambientes ficam em 32 kHz (o mp3 já não passa de 16 kHz),
  // e o ambiente que sai de um ponto só fica em mono, porque quem dá a direção é o panner.
  const PONTO = /^amb_(fogo|forja|fonte|lago|sapos|rio|gente|abelha|runa)$/; let OFF = null; try { OFF = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 32000); } catch (e) {}
  async function decodifica(n, a) {
    if (!OFF || n === 'efeitos') return ctx.decodeAudioData(a); const b = await OFF.decodeAudioData(a); if (!PONTO.test(n) || b.numberOfChannels < 2) return b;
    const m = ctx.createBuffer(1, b.length, b.sampleRate), d = m.getChannelData(0), e = b.getChannelData(0), f = b.getChannelData(1); for (let i = 0; i < d.length; i++) d[i] = (e[i] + f[i]) * .5; return m;
  }
  function carrega(n) {
    usado[n] = performance.now();
    if (!BUF.has(n)) BUF.set(n, { b: null, p: baixa(n).then(a => decodifica(n, a)).then(b => { RAW.delete(n); const e = BUF.get(n); if (e) e.b = b; return b; }).catch(() => { setTimeout(() => BUF.delete(n), 4000); return null; }) });
    return BUF.get(n);
  }
  const deLuta = n => /^(batalha|chefe|anciao|senhor)/.test(n), temaLuta = () => MUSICAS[J.BT?.chefe] ? J.BT.chefe : J.BT?.chefe ? 'chefe' : 'batalha';
  function faxina() { // solta da memória o que não toca há um tempo; no celular, bem antes
    for (const n of BUF.keys()) if (n !== 'efeitos' && !n.startsWith('v_') && !tocando(n) && performance.now() - (usado[n] || 0) > (MAXV < 40 ? 25000 : 60000) && !(deLuta(n) && (P.x > VILLW || ROTAS[P.room]))) BUF.delete(n);
  }
  const idxP = fetch(B + 'sons.json').then(r => r.json()).catch(() => null);
  for (const n of ['titulo', 'efeitos', 'casa', 'amb_fogo', 'amb_forja', 'amb_passaros']) baixa(n).catch(() => {});

  // ---------- mesa de som ----------
  const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  function impulso(seg, corte, ecos, dens) { // resposta de sala: primeiros reflexos + cauda difusa
    const sr = ctx.sampleRate, n = (seg * sr) | 0, b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) { const k = i / n, a = Math.exp(-6.2 * k); const w = Math.random() < dens ? Math.random() * 2 - 1 : 0; const f = corte * (1 - .6 * k); lp += (w - lp) * f; d[i] = lp * a * (i < sr * .012 ? 0 : 1); }
      for (const [t, g] of ecos) { const i = ((t + c * .0017) * sr) | 0; if (i < n) d[i] += g * (Math.random() < .5 ? 1 : -1); }
    }
    return b;
  }
  const ESPACOS = { casa: { args: [.5, .32, [[.007, .5], [.013, .4], [.021, .3], [.033, .18]], 1], g: .5 }, vila: { args: [1.3, .28, [[.045, .3], [.078, .24], [.12, .16], [.19, .1]], .35], g: .3 }, campo: { args: [1.1, .16, [[.16, .08], [.31, .05]], .12], g: .16 }, mata: { args: [1.9, .2, [[.06, .16], [.11, .14], [.17, .1], [.26, .07]], .5], g: .3 }, monte: { args: [2.4, .3, [[.22, .16], [.41, .12], [.63, .08]], .3], g: .34 } }; // na mata, eco difuso entre os troncos; na montanha, ele volta dos paredões
  function liga() {
    if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); return; }
    try { ctx = J.AC || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return; }
    J.AC = ctx; ctx.resume?.().catch(() => {});
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 9; lim.attack.value = .003; lim.release.value = .16;
    LIM = lim; M = G(0); M.connect(lim).connect(ctx.destination); M.gain.setValueAtTime(0, now()); M.gain.linearRampToValueAtTime(1.7, now() + 1.6);
    MUS = G(CFG.mus / 100); DUCK = G(1); DUCK.connect(MUS).connect(M); AMB = G(CFG.amb / 100); AMB.connect(M); EFX = G(CFG.fx / 100); EFX.connect(M); UI = G(CFG.fx / 100); UI.connect(M);
    REV = G(1); for (const k in ESPACOS) { const c = ctx.createConvolver(); c.buffer = impulso(...ESPACOS[k].args); const g = G(0); REV.connect(c).connect(g).connect(M); REVG.push([k, g]); }
    const L = ctx.listener; if (L.forwardX) { L.forwardX.value = 0; L.forwardY.value = 0; L.forwardZ.value = -1; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; } else L.setOrientation?.(0, 0, -1, 0, 1, 0);
    Promise.all([idxP, carrega('efeitos').p]).then(([j, b]) => {
      if (!j || !b) return; const d = b.getChannelData(0), n = Math.min(d.length, ctx.sampleRate * .3) | 0; let m = 0, mi = ctx.sampleRate * .1; // acha o clique de sincronia
      for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > m) { m = v; mi = i; } } sheetOff = mi / ctx.sampleRate - .1; IDX = j.efeitos; LACOS = j.lacos; SHEET = b;
    });
  }
  for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) addEventListener(ev, liga, { capture: true, passive: true });
  liga(); // onde o navegador permite, a trilha do menu já começa sem toque; nos outros, espera o primeiro gesto
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); });

  // ---------- espaço: o ouvido fica no Kael (ou no centro da batalha), olhando para o alto da tela ----------
  const ouvido = () => J.BT ? [cam.x + J.W / 2, cam.y + J.H / 2] : [P.x, P.y];
  const curva = (d, R) => Math.pow(cl(1 - d / R), 1.7);
  function panner() { const p = ctx.createPanner(); p.panningModel = CFG.fones ? 'HRTF' : 'equalpower'; p.rolloffFactor = 0; p.distanceModel = 'linear'; return p; }
  function poe(p, x, y, z, ja) { if (p.positionX) { if (ja) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else { alvo(p.positionX, x, .05); alvo(p.positionY, y, .05); alvo(p.positionZ, z, .05); } } else p.setPosition(x, y, z); }
  const rel = (x, y) => { const [ox, oy] = ouvido(); return [(x - ox) / 16, -1.6, (y - oy) / 16]; }; // 16 px = 1 m; a altura suaviza a passagem pelo centro
  const ult = {}, MAXV = matchMedia('(pointer:coarse)').matches ? 28 : 42; let vozes = 0;
  // toca um efeito. o: x,y (posição no mapa), v volume, r tom, R alcance, lp abafado (Hz), t atraso, i variação, wet reverberação
  function toca(k, o = {}) {
    if (!SHEET || !IDX[k] || ctx.state !== 'running' || vozes > MAXV) return null;
    const vs = IDX[k]; let i = o.i ?? (Math.random() * vs.length) | 0; if (o.i === undefined && vs.length > 1 && i === ult[k]) i = (i + 1) % vs.length; ult[k] = i; i %= vs.length;
    let v = (o.v ?? 1), pos = o.x !== undefined, d = 0;
    if (pos) { const [ox, oy] = ouvido(); d = Math.hypot(o.x - ox, o.y - oy); v *= curva(d, o.R || 320); if (v < .012) return null; }
    const s = ctx.createBufferSource(), g = G(v), t = now() + (o.t || 0), [ini, dur] = vs[i]; s.buffer = SHEET; const r = (o.r || 1) * (o.fixo ? 1 : rnd(.95, 1.05)); s.playbackRate.value = r;
    let n = s.connect(g); const corte = Math.min(o.lp || 20000, pos ? 18000 - 14500 * cl(d / (o.R || 320)) : 20000); // o ar come os agudos com a distância
    if (corte < 17000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; f.Q.value = .4; n = n.connect(f); }
    if (pos) { const p = panner(); poe(p, ...rel(o.x, o.y), true); n = n.connect(p); }
    n.connect(o.bus || EFX); if (o.wet !== 0) { const w = G((o.wet ?? .5) * (pos ? .6 + .8 * cl(d / 300) : .6)); n.connect(w).connect(REV); }
    s.start(t, ini + sheetOff, dur + .02); vozes++; s.onended = () => { vozes--; try { n.disconnect(); g.disconnect(); } catch (e) {} }; return s;
  }
  const ui = (k, o = {}) => toca(k, { wet: .15, bus: UI, ...o });

  // ---------- emissores contínuos ----------
  const hora = () => hourF(), dia = () => 1 - DN.n, cena = () => P.room === 'vila' ? (P.x > VILLW ? 'campo' : 'vila') : ROTAS[P.room] ? P.room : J.room?.outdoor ? 'mata' : 'casa';
  const aberta = () => { const h = hora(); return h >= 17 ? cl((h - 17) / 1) : h < 2 ? 1 : h < 2.6 ? (2.6 - h) / .6 : 0; }; // Eden Beer
  const TAV = [1422, 268], raj = () => wind(P.x, P.y, J.t0);
  const ESC = [426, 128]; // boca da escada: por ela o som do térreo sobe abafado
  const forjaV = () => J.mode === 'dlg' ? .45 : 1;
  const arbusto = () => { let b = BUSHES[0], m = 1e9; for (const q of BUSHES) { const d = Math.hypot(q[0] - P.x, q[1] - P.y); if (d < m) { m = d; b = q; } } return [b[0], b[1]]; };
  const sonho = () => { const c = $('sonho')?.classList; return !!c && c.contains('on') && !c.contains('sai'); }; // o sonho do Kael, na abertura
  // so: só existe durante o sonho, quando a casa se cala. largo: som que envolve o ouvinte (dois pontos, um de cada lado). sala: onde ele existe.
  const EMISSORES = [
    { n: 'amb_runa', sala: 'cima', so: 1, largo: 1, v: () => 1 + .35 * Math.sin(J.t0 * 2.1), r: .62, k: .6 }, { n: 'amb_vento', sala: 'cima', so: 1, largo: 1, v: () => .75, r: .6, lp: 700, k: .8, off: 9 },
    { n: 'amb_fogo', sala: 'baixo', p: () => [70, 84], R: 430, v: () => 1 },
    { n: 'amb_forja', sala: 'baixo', p: () => [375, 116], R: 420, v: () => .75 * forjaV() },
    { n: 'amb_fogo', sala: 'cima', p: () => ESC, R: 420, v: () => .3, lp: 700 },
    { n: 'amb_forja', sala: 'cima', p: () => ESC, R: 420, v: () => .22, lp: 420 },
    // o mundo lá fora entra pelas janelas
    { n: 'amb_passaros', sala: 'cima', p: () => [208, 44], R: 420, v: () => .7 * dia(), lp: 2600 }, { n: 'amb_passaros', sala: 'cima', p: () => [318, 44], R: 420, v: () => .7 * dia(), lp: 2600, off: 13 },
    { n: 'amb_grilos', sala: 'cima', p: () => [262, 44], R: 460, v: () => .55 * DN.n, lp: 3200 }, { n: 'amb_vento', sala: 'cima', p: () => [262, 44], R: 520, v: () => .25 + .3 * cl(raj()), lp: 500 },
    { n: 'amb_passaros', sala: 'baixo', p: () => [184, 44], R: 380, v: () => .45 * dia(), lp: 2000 }, { n: 'amb_grilos', sala: 'baixo', p: () => [300, 44], R: 380, v: () => .4 * DN.n, lp: 2600 },
    { n: 'amb_gente', sala: 'baixo', p: () => [240, 252], R: 260, v: () => .3 * festa(), lp: 520 },
    // Floresta da Névoa: copas fechadas abafam os pássaros, e a névoa respira
    { n: 'amb_folhas', sala: 'mata', largo: 1, v: () => .4 + .7 * cl(raj() * .9), k: .5, lp: 5200, off: 7 }, { n: 'amb_vento', sala: 'mata', largo: 1, v: () => .5 + .3 * cl(raj()), r: .68, lp: 900, k: .8 },
    { n: 'amb_passaros', sala: 'mata', largo: 1, v: () => .5 * dia(), lp: 4200, off: 21 }, { n: 'amb_grilos', sala: 'mata', largo: 1, v: () => .14 + .8 * DN.n },
    { n: 'amb_sapos', sala: 'mata', p: () => [240, 640], R: 380, v: () => .25 + .6 * DN.n },
    { n: 'amb_fogo', sala: 'mata', p: () => [505, 326], R: 230, v: () => 1.1 },
    { n: 'amb_runa', sala: 'mata', p: () => [322, 836], R: 190, v: () => .8 + .4 * Math.sin(J.t0 * 1.3) }, { n: 'amb_runa', sala: 'mata', p: () => [878, 306], R: 170, v: () => .6, r: .8 },
    { n: 'amb_runa', sala: 'mata', p: () => ANC, R: 300, v: () => flags.anciao ? .3 : .9 + .4 * Math.sin(J.t0 * .9), r: .5 },
    // Montanha do Pico: o vento manda; quanto mais alto, mais forte
    { n: 'amb_vento', sala: 'monte', largo: 1, v: () => (.7 + .6 * cl(raj())) * (1.15 - .4 * cl(P.y / 1100)), k: .6 }, { n: 'amb_vento', sala: 'monte', largo: 1, v: () => .35 + .5 * cl(raj() - .2), r: 1.45, k: .4, off: 11 },
    { n: 'amb_passaros', sala: 'monte', largo: 1, v: () => .22 * dia() * cl(P.y / 700), lp: 3800, off: 30 }, { n: 'amb_grilos', sala: 'monte', largo: 1, v: () => .3 * DN.n * cl(P.y / 700) },
    { n: 'amb_fogo', sala: 'monte', p: () => [970, 690], R: 240, v: () => 1.1 },
    { n: 'amb_runa', sala: 'monte', p: () => [236, 460], R: 190, v: () => .8 + .4 * Math.sin(J.t0 * 1.3) }, { n: 'amb_runa', sala: 'monte', p: () => [806, 146], R: 180, v: () => .7, r: 1.5 }, { n: 'amb_runa', sala: 'monte', p: () => [396, 206], R: 170, v: () => .55, r: 1.35 },
    { n: 'amb_runa', sala: 'monte', p: () => ROTAS.monte.ponto, R: 300, v: () => flags.senhor ? .3 : .9 + .4 * Math.sin(J.t0 * .9), r: .45 },
    // céu aberto
    { n: 'amb_vento', sala: 'vila', largo: 1, v: () => .28 + .75 * cl(raj() * .8), k: .5 },
    { n: 'amb_folhas', sala: 'vila', largo: 1, v: () => (.2 + .95 * cl(raj() * .9)) * (cena() === 'campo' ? .8 : 1), k: .35, off: 5 },
    { n: 'amb_passaros', sala: 'vila', largo: 1, v: () => .85 * dia() * (inPlaza(P.x, P.y) ? .6 : 1) },
    { n: 'amb_grilos', sala: 'vila', largo: 1, v: () => (cena() === 'campo' ? .95 : .65) * DN.n },
    { n: 'amb_fonte', sala: 'vila', p: () => [FX, FY - 6], R: 270, v: () => 1.5 },
    { n: 'amb_lago', sala: 'vila', p: () => [POND[0], POND[1]], R: 240, v: () => 1.6 },
    { n: 'amb_sapos', sala: 'vila', p: () => [POND[0] - 60, POND[1] + 26], R: 330, v: () => .8 * cl(DN.n * 1.4 - .4) },
    { n: 'amb_rio', sala: 'vila', p: () => [RIVER[0] + 30, cl(P.y, RIVER[1], RIVER[1] + RIVER[3])], R: 520, v: () => 1.5 },
    { n: 'amb_gente', sala: 'vila', p: () => [610, 400], R: 340, v: () => 1.1 * festa() }, { n: 'amb_gente', sala: 'vila', p: () => [610, 570], R: 300, v: () => .8 * festa(), off: 6, r: 1.07 },
    { n: 'amb_abelha', sala: 'vila', p: arbusto, R: 85, v: () => .8 * dia() },
    { n: 'amb_runa', sala: 'vila', p: () => [949, 720], R: 170, v: () => (.7 + .4 * Math.sin(J.t0 * 1.3)) * (flags.maren ? 1 : .6) },
    { n: 'amb_vento', sala: 'vila', p: () => [P.x - 40 * Math.sin(J.t0 * .2), 800], R: 200, v: () => P.x < VILLW ? 1.3 : .4, r: .72, off: 4 }, // a névoa na floresta
    { n: 'amb_forja', sala: 'vila', p: () => [170, 200], R: 260, v: () => .5 * dia(), lp: 500 },
    { n: 'taverna', sala: 'vila', p: () => TAV, R: 420, v: () => 1.15 * aberta(), lp: d => 600 + 2600 * Math.pow(cl(1 - d / 210), 2) },
    { n: 'amb_gente', sala: 'vila', p: () => TAV, R: 330, v: () => 1.6 * aberta(), lp: d => 500 + 1700 * cl(1 - d / 200), off: 3 },
  ];
  const ANC = [640, 1036]; // onde o Ancião dorme (o mesmo ponto do game.js)
  function festa() { let n = 0; for (const k in VILL) if (!NPC[k].hidden) n++; return cl(n / 9); }
  function tickEmissores() {
    const [ox, oy] = ouvido();
    for (const e of EMISSORES) {
      let g = 0, d = 0, p = null;
      if (e.sala === P.room && !e.so === !sonho()) { g = Math.max(0, e.v()); if (!e.largo) { p = e.p(); d = Math.hypot(p[0] - ox, p[1] - oy); g *= curva(d, e.R); } }
      if (J.BT && !e.largo) g *= .5; else if (J.BT) g *= .35;
      if (g > .006 && !e.no) {
        const b = carrega(e.n).b; if (!b) continue;
        const L = MUSICAS[e.n]?.L || LACOS[e.n.slice(4)]; if (!L) continue;
        const no = e.no = { g: G(0), src: [], pan: [] }, out = e.lp ? (no.f = ctx.createBiquadFilter(), no.f.type = 'lowpass', no.f.Q.value = .3, no.f.frequency.value = typeof e.lp === 'function' ? e.lp(d) : e.lp, no.g.connect(no.f), no.f) : no.g;
        const N = e.largo ? 2 : 1;
        for (let i = 0; i < N; i++) { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = PADM; s.loopEnd = PADM + L; s.playbackRate.value = (e.r || 1) * (i ? .985 : 1); const pn = panner(); s.start(0, PADM + ((e.off || 0) + i * L * .47 + rnd(0, .2)) % L); no.src.push(s); no.pan.push(pn);
          if (N > 1) { s.connect(pn).connect(no.g); poe(pn, i ? 2.4 : -2.4, .8, i ? -.9 : -.5, true); } else { s.connect(no.g); out.connect(pn); poe(pn, ...rel(...p), true); pn.connect(AMB); } }
        if (N > 1) out.connect(AMB); else { const w = G(e.sala === 'vila' ? .12 : .2); out.connect(w).connect(REV); no.w = w; }
      }
      if (e.no) {
        usado[e.n] = performance.now(); alvo(e.no.g.gain, g, e.k || .18); if (p) { poe(e.no.pan[0], ...rel(...p)); if (e.no.f && typeof e.lp === 'function') alvo(e.no.f.frequency, e.lp(d), .2); }
        if (g <= .004) { e.no.z = (e.no.z || 0) + 1; if (e.no.z > 25) { const no = e.no; e.no = null; for (const s of no.src) try { s.stop(); } catch (x) {} for (const q of [no.g, no.f, no.w, ...no.pan]) q?.disconnect(); } } else e.no.z = 0;
      }
    }
  }

  // ---------- sons ocasionais ----------
  const arvore = R => { const a = TREES.filter(t => t.kind !== 'pine' && Math.hypot(t.x - P.x, t.y - P.y) < R); return a.length ? um(a) : null; };
  const pato = () => { const d = um(DUCKS); return [POND[0] + Math.cos(d.a) * d.rx, POND[1] + Math.sin(d.a) * d.ry]; };
  const casa = () => P.room === 'cima' || P.room === 'baixo', fora = () => P.room === 'vila', mata = () => P.room === 'mata', monte = () => P.room === 'monte', longe = () => { const a = rnd(0, 6.28), d = rnd(130, 260); return { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, R: 420 }; };
  const EVENTOS = [
    { e: [9, 24], se: () => monte() && dia() > .3, f: () => { const o = longe(); for (let i = 0; i < 2; i++) toca('corvo', { ...o, v: .7 - i * .3, r: 1.55, t: i * .5, wet: 2.6 }); } }, // águia e o eco dela
    { e: [1.6, 4], se: monte, f: () => toca('gota', { x: 140, y: 480, R: 210, v: 1, wet: 3 }) }, // a caverna goteja
    { e: [24, 60], se: monte, f: () => toca('tremor', { ...longe(), v: .5, r: .55, lp: 420, wet: 2.4 }) }, // neve que desaba longe
    { e: [8, 20], se: monte, f: () => { const o = longe(); for (let i = 0; i < 4; i++) toca('p_pedra', { ...o, y: o.y + i * 9, v: .6 - i * .1, r: 1.3 + i * .08, t: i * rnd(.1, .2), wet: 1.8 }); } }, // pedrinhas rolando
    { e: [5, 13], se: monte, f: () => toca('rangido', { x: 1040, y: 650, R: 240, v: .7, r: .8 }) }, // a cabana da Ilse
    { e: [16, 40], se: () => monte() && DN.n > .5, f: () => toca('cao', { ...longe(), v: .5, r: .5, wet: 3 }) }, // uivo na noite
    { e: [4.8, 5.8], se: () => monte() && !(J.mode === 'dlg' && flags.senhor), f: () => toca('ronco', { x: ROTAS.monte.ponto[0], y: ROTAS.monte.ponto[1], R: 320, v: flags.senhor ? .8 : 1.2, r: .42, lp: 600, wet: 1.6 }) }, // o urso ronca
    { e: [4, 11], se: () => mata() && dia() > .4, f: () => toca('canto', { ...longe(), v: .75, r: rnd(.72, 1), wet: 2.2 }) },
    { e: [10, 26], se: mata, f: () => toca('coruja', { ...longe(), v: .5 + .5 * DN.n, wet: 1.8 }) },
    { e: [7, 18], se: mata, f: () => toca('rangido', { ...longe(), v: .6, r: rnd(.42, .6), wet: 1.6 }) }, // tronco velho que range
    { e: [18, 44], se: mata, f: () => toca('corvo', { ...longe(), v: .5, wet: 2 }) },
    { e: [5, 14], se: mata, f: () => { const o = longe(); for (let i = 0; i < 3; i++) toca(i ? 'capim' : 'moita', { ...o, x: o.x + i * 12, v: .5, t: i * .16 }); } }, // algo se mexe e some
    { e: [2, 6], se: mata, f: () => toca('gota', { ...longe(), v: .8, wet: 2 }) }, // sereno que pinga das folhas
    { e: [4.4, 5.2], se: () => mata() && !(J.mode === 'dlg' && flags.anciao), f: () => toca('ronco', { x: ANC[0], y: ANC[1], R: 300, v: flags.anciao ? .7 : 1.1, r: .5, lp: 700, wet: 1.4 }) }, // o Ancião respira dormindo
    { e: [2, 6], se: () => fora() && dia() > .5, f: () => { const t = arvore(330); if (t) { const n = Math.random() < .3 ? 2 : 1; for (let i = 0; i < n; i++) toca('canto', { x: t.x, y: t.y - 40, R: 400, v: .8, r: rnd(.9, 1.15), t: i * rnd(.9, 1.6), wet: .9 }); } } },
    { e: [6, 15], se: () => fora() && dia() > .3, f: () => { const [x, y] = pato(); toca('pato', { x, y, R: 330 }); } },
    { e: [9, 22], se: fora, f: () => { const [x, y] = pato(); toca('splash', { x, y, R: 230, v: .7 }); } },
    { e: [4, 10], se: () => fora() && dia() > .4, f: () => { const b = BIRDS.filter(b => b.st === 'g'); if (b.length) { const q = um(b); toca('pombo', { x: q.x, y: q.y, R: 190 }); } } },
    { e: [9, 20], se: () => fora() && hora() > 4.8 && hora() < 8.6, f: () => toca('galo', { x: 1660, y: 540, R: 2300, v: .8, wet: 1 }) },
    { e: [16, 40], se: () => DN.n > .6 && fora(), f: () => { const t = arvore(420); if (t) toca('coruja', { x: t.x, y: t.y - 50, R: 560, wet: 1 }); } },
    { e: [28, 70], se: () => DN.n > .6 && fora(), f: () => toca('cao', { x: 1560, y: 610, R: 1500, v: .7, wet: 1 }) },
    { e: [7, 18], se: () => fora() && dia() > .5, f: () => toca('corvo', { x: 1126, y: 510, R: 380, v: .8 }) },
    { e: [9, 24], se: () => fora() && hora() > 5.5 && hora() < 21, f: () => toca('ovelha', { x: 1650 + rnd(-40, 40), y: 560, R: 420, v: .9 }) },
    { e: [3.6, 4.4], se: fora, f: () => toca('ronco', { x: 1115, y: 246, R: 130, lp: 900 }) }, // o ronco do seu Tobias atravessa a parede
    { e: [2, 5], se: () => fora() && raj() > .45, f: () => { const s = um([[365, 212], [1440, 250]]); toca('placa', { x: s[0], y: s[1], R: 200 }); } },
    { e: [2, 6], se: () => fora() && raj() > .4, f: () => { const s = um(STALLS); toca('pano', { x: s.a + s.w / 2, y: s.b - 30, R: 210, v: .6 }); } },
    { e: [5, 12], se: () => fora() && festa() > .5, f: () => { const s = um(STALLS); toca('moedas', { x: s.a + s.w / 2, y: s.b, R: 170, v: .6 }); } },
    { e: [6, 14], se: () => fora() && !NPC.hugo.hidden, f: () => { toca('servir', { x: 716, y: 552, R: 170, v: .8 }); toca('caneca', { x: 716, y: 552, R: 190, t: 2.1 }); } },
    { e: [3, 8], se: fora, f: () => toca('gota', { x: 1472, y: 410, R: 150, wet: 2.4, v: .9 }) }, // o poço ecoa
    { e: [1.2, 4], se: () => fora() && aberta() > .5, f: () => toca('caneca', { x: TAV[0] + rnd(-60, 60), y: TAV[1], R: 330, lp: 2000 }) },
    { e: [5, 13], se: () => fora() && aberta() > .5, f: () => toca('riso', { x: TAV[0] + rnd(-60, 60), y: TAV[1], R: 380, lp: 1700, r: rnd(.85, 1.05) }) },
    { e: [6, 16], se: () => fora() && P.x > VILLW, f: () => toca('splash', { x: RIVER[0] + 34, y: P.y + rnd(-90, 90), R: 420, v: .8 }) },
    { e: [9, 24], se: () => casa() && !sonho(), f: () => toca('rangido', { x: rnd(60, 420), y: rnd(60, 200), R: 500, v: .7, r: rnd(.75, 1) }) }, // a casa de madeira estala
    { e: [16, 34], se: () => P.room === 'baixo' && J.mode !== 'dlg', f: () => toca('chiado', { x: 345, y: 160, R: 420, v: .7 }) },
  ];
  for (const e of EVENTOS) e.t = rnd(...e.e) * .6;
  function tickEventos(dt) { if (J.mode === 'title' || J.mode === 'end' || J.paused) return; for (const e of EVENTOS) { e.t -= dt; if (e.t < 0) { e.t = rnd(...e.e); if (!J.BT && e.se()) e.f(); } } }

  // ---------- passos ----------
  function chao(x, y) {
    if (P.room === 'cima') return x > 168 && x < 304 && y > 150 && y < 206 ? 'p_tapete' : 'p_madeira';
    if (P.room === 'baixo') return (x > 146 && x < 250 && y > 114 && y < 186) || (x > 212 && x < 268 && y > 226) ? 'p_tapete' : 'p_madeira';
    if (P.room === 'monte') return Math.abs(x - 800) < 40 && y > 288 && y < 352 ? 'p_pedra' : inTall(x, y) ? 'p_grama' : y < 520 ? 'neve' : 'p_pedra'; // no alto, neve
    if (cena() === 'mata') return inTall(x, y) ? 'p_grama' : 'p_terra';
    if (inPlaza(x, y) || (x < VILLW && onRoad(x, y))) return 'p_pedra';
    return x > VILLW - 20 && y > 452 && y < 506 ? 'p_terra' : 'p_grama';
  }
  function pisa(o, x, y, t, mov, v, R, r = 1) {
    const f = mov ? 1 + Math.floor(t * 11 / 4) : 0; if (f === o._pf) return; o._pf = f; if (!f) return;
    const piso = chao(x, y), neve = piso === 'neve'; toca(neve ? 'p_terra' : piso, { x, y: y + 2, R, v, r: neve ? r * .8 : r, lp: neve ? 3200 : undefined, wet: casa() ? .6 : cena() === 'vila' || cena() === 'campo' ? .25 : .5 }); if (!casa() && inTall(x, y)) toca('capim', { x, y, R, v: v * 1.1 });
  }
  const pk = {};
  function tickPassos() {
    if (J.mode !== 'play' && J.mode !== 'fade') { pk._pf = 0; }
    else { pisa(pk, P.x, P.y, P.t, P.moving && J.mode === 'play', running() ? .95 : .7, 300); if (flags.trio) for (const f of FOL) pisa(f, f.x, f.y, f.t, f.moving, .42, 200, f.id === 'bram' ? .84 : 1.1); }
    if (P.room === 'vila' && !J.BT) for (const a of AG) if (!a.hidden && Math.abs(a.x - P.x) < 170 && Math.abs(a.y - P.y) < 150) pisa(a, a.x, a.y, a.t, a.moving, .55, 170, a.kid ? 1.2 : .95);
  }

  // ---------- coisas que mudam na tela e fazem barulho ----------
  let subia = true, batida = 0, bando = 0; const LUZ = new Map(), FALA = new WeakMap();
  function fala(txt, n, tom, x, y, v = .55) { // balbucio na posição de quem fala
    const k = Math.min(9, 2 + (txt.length / 4 | 0)); for (let i = 0; i < k; i++) toca('voz', { x, y: y - 20, R: 190, v, r: tom / 262 * rnd(.88, 1.14), t: i * rnd(.085, .105), wet: .3 });
  }
  let olhos = 0; // quando os olhos se abrem na névoa do sonho
  function tickSonho(dt) {
    if (!sonho()) { olhos = 0; return; } const a = olhos; olhos += dt; if (a < 1.7 && olhos >= 1.7) { toca('magia', { r: .42, v: .8, wet: 2.4 }); toca('tremor', { r: .6, v: .3, wet: 1.6, t: .2 }); }
  }
  function foge(f) { // bicho que dispara no capim: o som corre com ele
    const v = f.susto > 0 ? .9 : .45, base = { R: 260, wet: .3 };
    const pe = { coelho: 1.35, ourico: 1.05, corca: .85, texugo: .8, tartaruga: .7, sapo: 1.2, cabritinho: .95, raposab: 1.2, duende_p: 1.2 }[f.k] || 1.5, ali = { ...base, x: f.x, y: f.y };
    if (!['lume_esp', 'mariposa', 'borboleta', 'ventinho', 'corujinha'].includes(f.k)) for (let i = 0; i < 4; i++) toca('capim', { ...base, x: f.x + f.vx * i * .13, y: f.y + f.vy * i * .13, t: i * .13, v: v * (1 - i * .18), r: pe });
    const voz = { lumim: ['acende', .5, 1.6], lume_esp: ['acende', .5, 1.4], broto: ['esporos', .4, 1.6], cogu_esp: ['esporos', .5, 1.3], mariposa: ['asas', .4, 1.6], sapo: ['splash', .3, 1.5], duende: ['riso_crianca', .45, 1.35], corca: ['moita', .7, .9], cabritinho: ['ovelha', .6, 1.45], corujinha: ['coruja', .6, 1.4], ventinho: ['asas', .5, 1.2], borboleta: ['asas', .25, 1.8], gelinho: ['gota', .7, 1.6], salamandra: ['chiado', .35, 1.5], duende_p: ['riso_crianca', .45, 1.2] }[f.k];
    if (voz) toca(voz[0], { ...ali, v: v * voz[1], r: voz[2], wet: 1 });
  }
  // baús e esconderijos: o som é de tampa e moedas, não de folhagem
  let baus = -1, semBau = 0; const contaBaus = () => Object.keys(flags.baus || {}).length + ['ocoMata', 'bauMata', 'bauMonte', 'cavernaMonte'].filter(k => flags[k]).length;
  function abriuBau() { const n = contaBaus(), novo = baus >= 0 && n === baus + 1; baus = n; if (novo) { toca('rangido', { r: 1.35, v: .9 }); toca('porta_abre', { r: 1.4, v: .6, t: .12 }); toca('moedas', { t: .4, v: 1 }); } return novo; }
  // efeitos desenhados da batalha: cada desenho novo na tela toca o som dele
  const ARTE = {
    estacas: o => { toca('espinhos', { ...o, r: 1.5 }); toca('gota', { ...o, r: .7, v: 1.2, wet: 1 }); }, pedras: o => { for (let i = 0; i < 3; i++) toca('p_pedra', { ...o, r: .6 + i * .1, v: 1.2, t: i * .06 }); toca('casca', { ...o, r: .7 }); },
    garra: o => { toca('espada', { ...o, r: .72 }); toca('machado', { ...o, r: .9, v: .6, t: .05 }); }, pancada: o => toca('golpe_forte', { ...o, r: .7, v: .8 }),
    sopro: o => { toca('asas', { ...o, r: .45, v: 1.2, wet: 1.6 }); toca('gota', { ...o, r: 1.5, v: .7, t: .15, wet: 1.6 }); }, vento: o => toca('asas', { ...o, r: .6, v: 1.3, wet: 1.4 }), clarao: o => toca('magia', { ...o, r: 1.45, wet: 1.2 }),
  };
  const feito = new WeakSet();
  function tickArte() { for (const f of J.BT?.fx || []) if (f.k === 'arte' && !feito.has(f)) { feito.add(f); ARTE[f.n]?.({ x: f.x, y: f.y, R: 900 }); } }
  function tickMundo() {
    if ($('saves')?.classList.contains('on')) semBau = performance.now() + 2500; // carregar um jogo muda os baús sem abrir nenhum
    if (J.mode === 'title' || J.mode === 'intro' || performance.now() < semBau) baus = -1; else abriuBau();
    // martelo do Doran, no mesmo instante da animação
    const alto = (J.t0 * 1.4) % 1 < .7;
    if (subia && !alto && J.mode !== 'title') { const a = [1, .55, .75, .5][batida++ % 4] * forjaV() * rnd(.85, 1); if (P.room === 'baixo') toca('martelo', { x: 326, y: 146, R: 460, v: a * .8, wet: .8 }); else if (P.room === 'cima') toca('martelo', { x: ESC[0], y: ESC[1], R: 460, v: a * .32, lp: 1100, wet: .6 }); else if (!J.BT && P.room === 'vila' && dia() > .5) toca('martelo', { x: 200, y: 215, R: 300, v: a * .5, lp: 1300, wet: 1 }); }
    subia = alto;
    if (!casa() && !J.BT) for (const f of FAUNA) if (f.foge && !f._som) { f._som = 1; foge(f); }
    if (P.room !== 'vila') return;
    if (J.FLOCK.length && !bando) { const b = J.FLOCK[3] || J.FLOCK[0]; for (let i = 0; i < 5; i++) toca('asas', { x: b.x + b.vx * i * .5, y: b.y - 40, R: 460, v: .5, r: rnd(1, 1.3), t: i * .42 }); } bando = J.FLOCK.length;
    for (const L of J.room.nl || []) if (L.lamp) { const on = lampOn(L) > .05; if (LUZ.has(L) && on && !LUZ.get(L)) toca('acende', { x: L.x, y: L.y + 20, R: 340 }); LUZ.set(L, on); }
    const ouve = (n, tom, kid) => { if (!n.bub || n.hidden || FALA.get(n) === n.bub) return; FALA.set(n, n.bub); const d = Math.hypot(n.x - P.x, n.y - P.y); if (d > 190) return; if (/ha ?ha|hihi/i.test(n.bub.t)) return toca(kid ? 'riso_crianca' : 'riso', { x: n.x, y: n.y - 20, R: 240, v: .8 }); fala(n.bub.t, n, tom, n.x, n.y, n.bub.call ? .8 : .55); };
    if (!J.BT) { for (const k in NPC) if (NPC[k].room === 'vila') ouve(NPC[k], VOZ[k] || { lira: 640, bram: 170 }[k] || 300, NPC[k].kid); for (const a of AG) ouve(a, a.kid ? 620 : 190 + (a.home * 47 + a.img.length * 31) % 230, a.kid); }
  }

  // ---------- música ----------
  let cur = null, pedido = null; const POS = {};
  const tocando = n => cur?.n === n || EMISSORES.some(e => e.n === n && e.no);
  const posAgora = c => (c.o + (now() - c.t)) % c.L;
  function solta(c, em, f) { if (!c) return; POS[c.n] = posAgora(c); c.g.gain.cancelScheduledValues(em); c.g.gain.setValueAtTime(c.v, em); c.g.gain.linearRampToValueAtTime(0, em + f); c.s.stop(em + f + .05); }
  function inicia(n, b, em, off, f) {
    const m = MUSICAS[n], s = ctx.createBufferSource(), g = G(0), v = m.v || 1; s.buffer = b; s.loop = true; s.loopStart = PADM; s.loopEnd = PADM + m.L; s.connect(g).connect(DUCK);
    g.gain.setValueAtTime(0, em); g.gain.linearRampToValueAtTime(v, em + f); s.start(em, PADM + off); s.onended = () => g.disconnect(); return { n, s, g, t: em, o: off, L: m.L, v };
  }
  function musica(n, f = 1.8, off) {
    if (pedido === n) return; pedido = n;
    if (!n) { solta(cur, now(), f); cur = null; return; }
    const troca = () => { if (pedido !== n) return; const b = BUF.get(n)?.b; if (!b) { pedido = null; return; } const t = now() + .03; solta(cur, t, f); cur = inicia(n, b, t, off ?? POS[n] ?? 0, Math.max(.02, f * .8)); };
    const e = carrega(n); e.b ? troca() : e.p.then(troca);
  }
  // batalha: as três versões têm os mesmos 32 compassos, então a troca acontece na virada do compasso, sem perder a melodia
  function estadoBatalha() {
    const e = J.BT.units.filter(u => u.side === 'e'), p = J.BT.units.filter(u => u.side === 'p'), soma = (a, k) => a.reduce((s, u) => s + u.m[k], 0);
    const kE = soma(e, 'pv') / soma(e, 'pvMax'), kP = soma(p, 'pv') / soma(p, 'pvMax'), pior = Math.min(...p.map(u => u.m.pv / u.m.pvMax)), tema = temaLuta(), h = J.BT._som || tema;
    const perigo = kP < (h === tema + '_perigo' ? .5 : .4) || pior < (h === tema + '_perigo' ? .3 : .2), quase = kE < (h === tema + '_vitoria' ? .45 : .36);
    return J.BT._som = quase && !(perigo && kP < kE + .1) ? tema + '_vitoria' : perigo ? tema + '_perigo' : tema;
  }
  function viraBatalha(n) {
    if (!cur || cur.n === n || cur.troca > now()) return; const e = carrega(n); if (!e.b) return;
    const bar = cur.L / 32, p = posAgora(cur), falta = bar - p % bar + (bar - p % bar < .1 ? bar : 0), em = now() + falta, prox = Math.round((p + falta) / bar) % 32;
    solta(cur, em, .07); const novo = inicia(n, e.b, em, prox * MUSICAS[n].L / 32, .02); novo.g.gain.setValueAtTime(0, em - .001); cur = novo; cur.troca = em + .2; pedido = n;
    toca('prato', { t: Math.max(0, falta - .02), v: .7, wet: .4 }); if (n.endsWith('_perigo')) toca('tremor', { t: falta, v: .5 });
  }
  function musicaDaCena() { return P.room !== 'vila' ? cena() : P.x > VILLW ? 'rota' : DN.n > (pedido === 'vila_noite' ? .35 : .6) ? 'vila_noite' : 'vila_dia'; }
  let calada = 0; // vinheta em curso: a música espera
  function vinheta(n, dur, corta) {
    if (!ctx) return; const e = carrega(n), vai = b => { if (!b) return; const s = ctx.createBufferSource(), g = G(.85); s.buffer = b; s.connect(g).connect(MUS); s.start(); s.onended = () => g.disconnect(); };
    calada = now() + dur; if (corta) musica(null, .25); e.b ? vai(e.b) : e.p.then(vai);
  }
  function tickMusica() {
    if (J.mode === 'title') return musica('titulo', 1.6);
    if (J.mode === 'end') return musica(null, 3);
    if (sonho()) return musica(null, .8);
    if (J.BT) { if (J.BT.state === 'end' || J.BT._fim) return; if (!cur || !deLuta(cur.n)) { if (pedido !== temaLuta()) musica(temaLuta(), .12, 0); } else viraBatalha(estadoBatalha()); }
    else if (now() > calada || cur) musica(musicaDaCena(), P.room === 'vila' && cur && cur.n.startsWith('vila') ? 5 : 2);
    let d = J.mode === 'dlg' ? .55 : 1; if (now() < calada) d *= .25; if (J.paused) d *= .4;
    if (!J.BT && P.room === 'vila') d *= 1 - .96 * cl(aberta() * curva(Math.hypot(P.x - TAV[0], P.y - TAV[1]), 420) * 2.4); // perto da taverna, só se ouve a banda dela
    alvo(DUCK.gain, d, .35);
  }

  // ---------- quadro a quadro ----------
  let ant = 0, passo = 0, seg = 0;
  function quadro(ts) {
    if (window.SOM && window.SOM.toca !== toca) return; requestAnimationFrame(quadro); const dt = Math.min(.1, (ts - ant) / 1000 || 0); ant = ts;
    if (!ctx || !J.room || ctx.state !== 'running' || !SHEET) return;
    try {
      if (!J.paused) { tickPassos(); tickSonho(dt); tickMundo(); tickArte(); tickEventos(dt); }
      passo += dt; if (passo > .05) { passo = 0; tickEmissores(); tickMusica(); }
      seg += dt; if (seg > 2) { seg = 0; faxina(); if (flags.trio) for (const n of ['batalha', 'batalha_vitoria', 'batalha_perigo', 'v_vitoria', 'v_nivel', 'v_derrota']) carrega(n); if (flags.treino && !flags.guardiao && P.x > 2250) for (const n of ['chefe', 'chefe_vitoria', 'chefe_perigo']) carrega(n); const rt = ROTAS[P.room]; if (rt && !flags[rt.chefe] && Math.hypot(P.x - rt.ponto[0], P.y - rt.ponto[1]) < 380) for (const f of ['', '_vitoria', '_perigo']) carrega(rt.chefe + f); if (P.room === 'mata' && flags.anciao && P.y > 800) carrega('monte'); if (P.room === 'monte' && P.x < 260) carrega('mata'); if (P.room === 'vila' && flags.guardiao && P.y > 640 && P.x < VILLW) carrega('mata'); if (P.room !== 'cima' && !flags.trio) carrega('vila_dia'); if (!flags.doran) carrega('v_item'); if (flags.trio && P.x > VILLW - 500) carrega('rota'); if (hora() > 16.5 || hora() < 3) { carrega('vila_noite'); if (P.room === 'vila') carrega('taverna'); } }
      const c = cena(); if (c !== espaco) { espaco = c; for (const [k, g] of REVG) alvo(g.gain, k === c ? ESPACOS[k].g : 0, .25); }
      alvo(AMB.gain, CFG.amb / 100 * (J.paused ? .25 : J.mode === 'title' ? 0 : 1), .3);
    } catch (e) { if (!quadro.e) { quadro.e = 1; console.warn('som:', e); } }
  }
  requestAnimationFrame(quadro);

  // ---------- ganchos nas funções do jogo ----------
  const gancho = (nome, antes, depois) => { const f = J[nome]; if (typeof f !== 'function') return console.warn('som: função ausente', nome); J[nome] = function (...a) { let c; if (ctx && SHEET && antes) try { c = antes(...a); } catch (e) { console.warn('som:', nome, e); } const r = f.apply(this, a); if (ctx && SHEET && depois) try { depois(c, ...a); } catch (e) { console.warn('som:', nome, e); } return r; }; };
  const em = u => u ? { x: u.x, y: u.y - 14, R: 900 } : {};
  let noGolpe = 0, itemT = -9;
  const mapaSfx = {
    enc: () => { toca('encontro', { wet: .5 }); toca('capim_grande', { v: .9 }); }, turn: () => ui('ui_vez'), tick: () => ui('ui_tique'),
    ok: () => { if ($('equip').classList.contains('on')) ui('equipar'); else if (J.BT && J.BT.state === 'end') { ui('moedas', { v: 1.2 }); ui('ui_ok', { t: .15 }); } else ui('ui_ok'); },
    hit: () => noGolpe || toca('dano'), crit: () => { if (!noGolpe) toca(J.BT ? 'golpe_forte' : 'giro'); }, swing: () => toca('espada'), miss: () => toca('erro', em(J.BT?.actor)),
    brilho: () => { const u = J.BT?.units.find(u => u.m.brilho); toca('magia', { ...em(u), r: 1.7 }); toca('moedas', { ...em(u), v: .45, r: 1.35, t: .12 }); },
    colhe: () => { if (abriuBau()) return; if (P.room === 'monte' && [[1012, 476], [562, 126]].some(([x, y]) => Math.hypot(P.x - x, P.y - y) < 60)) { toca('martelo', { v: .7, r: 1.2 }); toca('p_pedra', { t: .1, v: 1.2 }); return; } const o = { x: P.x, y: P.y - 8 }; toca('moita', { ...o, v: .55, r: 1.25 }); toca('capim', { ...o, v: .6, r: 1.3, t: .07 }); toca('gota', { ...o, v: .35, r: 1.5, t: .16 }); },
    splash: () => toca('splash', { x: RIVER[0] + 34, y: 480, v: 1.2, R: 420 }), forja: () => { for (let i = 0; i < 3; i++) toca('martelo', { t: i * .28, v: .8, r: 1 + i * .06 }); toca('equipar', { t: .9 }); },
    defl: () => { const k = em(J.BT?.units.find(u => u.id === 'kael')); toca('escudo', k); toca('golpe_forte', { ...k, v: .5 }); },
    ko: () => toca('some', em(noGolpe || J.BT?.actor)), guard: () => toca(J.BT ? (J.BT.actor?.k === 'besouro' ? 'casca' : 'escudo') : 'bloqueio', em(J.BT?.actor)),
    thorn: () => toca(J.BT ? 'espinhos' : 'moita'), quake: () => toca('tremor'), slam: () => { const o = em(J.BT?.actor); toca('golpe_forte', o); toca('tremor', { ...o, v: .8, r: 1.25 }); for (let i = 0; i < 3; i++) toca('p_terra', { ...o, t: .08 + i * .07, v: .7 }); }, rage: () => { const a = J.BT?.actor, o = em(a); if (J.BT?.chefe === 'senhor' && a?.side !== 'p') { toca('v_musgo', { ...o, r: .3, v: 1, wet: 1.5 }); toca('cao', { ...o, r: .32, v: .7, wet: 1.5 }); return; } if (a?.k === 'lobo') return toca('cao', { ...o, r: .5, v: 1.2, wet: 2 }); if (J.BT?.chefe === 'anciao' && a?.side !== 'p') { toca('v_musgo', { ...o, r: .38, v: 1, wet: 1.4 }); toca('furia', { ...o, r: .6, v: .8 }); return; } toca('furia', o); }, cast: () => toca('magia', em(J.BT?.actor)), fire: () => { const a = J.BT?.actor; if (!['senhor', 'aguia', 'coruja'].includes(a?.k)) toca('chama', em(a)); }, spore: () => toca('esporos', em(J.BT?.actor)), dual: () => toca('dupla', { wet: .8 }),
    win: () => { if (J.BT) J.BT._fim = 1; vinheta('v_vitoria', 7.2, true); }, lvl: () => { const e = carrega('v_nivel'); setTimeout(() => { if (e.b) vinheta('v_nivel', 4.6); }, 2100); },
  };
  J.sfx = k => { if (ctx && SHEET) try { mapaSfx[k]?.(); } catch (e) { console.warn('som:', k, e); } };
  J.blip = who => { if (ctx && SHEET) ui('voz', { v: who === 'nar' ? .35 : .8, r: ({ kael: 520, maren: 380, ilse: 350, doran: 200, nar: 260, lira: 620, bram: 260, ...VOZ }[who] || 400) / 262 * rnd(.92, 1.1) * (sonho() ? .94 : 1), wet: sonho() ? 2 : .2 }); };
  J.chirp = () => {}; // o canto agora sai das árvores (EVENTOS)
  J.flap = () => { const b = BIRDS.filter(b => b.st === 'f' && b.z < 4)[0]; if (ctx) toca('asas', b ? { x: b.x, y: b.y, R: 260 } : {}); };
  gancho('applyDmg', (t, v, crit) => {
    if (t.ko) return; const a = J.BT.actor, pos = em(t), t1 = .05; noGolpe = t; const forte = crit || v >= 18;
    if (t.side === 'p') { toca(t.buf.def || t.buf.guard ? 'escudo' : 'dano', { ...pos, t: t1 }); if (forte) toca('golpe_forte', { ...pos, t: t1, v: .6 }); }
    else { if (a?.id !== 'lira' || a.lunge) toca(forte ? 'golpe_forte' : 'golpe', { ...pos, t: t1, r: a?.id === 'bram' ? .84 : a?.id === 'lira' ? 1.2 : 1 }); toca({ musgo: 'musgo', besouro: 'casca', fogo: 'chama_bate', guardiao: 'casca', anciao: 'casca', raiz: 'moita', coruja: 'asas', lobo: 'cao', cabrito: 'ovelha', aguia: 'asas', gelo: 'casca', senhor: 'musgo' }[t.k] || 'musgo', { ...pos, t: t1, v: .8 }); }
  }, () => { noGolpe = 0; });
  gancho('slash', t => toca(J.BT?.actor?.id === 'bram' ? 'machado' : 'espada', { ...em(t), r: J.BT?.actor?.id === 'lira' ? 1.15 : J.BT?.actor?.side === 'e' ? .8 : 1 }));
  gancho('heal', t => toca('cura', em(t)));
  gancho('fxCombo', (t, n) => toca('combo', { i: n - 1, fixo: 1, v: 1 }));
  gancho('moveTo', (u, x, y, s = .28) => { for (let i = 0; i < 3; i++) toca('p_grama', { ...em(u), t: i * s / 3, v: .8, r: u.id === 'bram' ? .8 : 1 }); });
  gancho('enemyAct', u => toca({ musgo: 'v_musgo', fogo: 'v_fogo', besouro: 'v_besouro', guardiao: 'v_musgo', anciao: 'v_musgo', raiz: 'rangido', coruja: 'coruja', lobo: 'cao', cabrito: 'ovelha', aguia: 'corvo', gelo: 'v_besouro', senhor: 'v_musgo' }[u.k], { ...em(u), t: .15, r: { guardiao: .55, anciao: .42, raiz: .8, coruja: 1.2, lobo: .62, cabrito: 1.1, aguia: 1.5, gelo: .6, senhor: .34 }[u.k] || 1 }));
  gancho('defeat', () => { J.BT._fim = 1; vinheta('v_derrota', 8.5, true); });
  gancho('swingHit', () => [BUSH.filter(b => b.cut).length, TG.filter(c => c.flat > J.t0 + 20).length], ([b, g]) => { if (BUSH.filter(q => q.cut).length > b) toca('moita_cai'); if (TG.filter(c => c.flat > J.t0 + 20).length > g) for (let i = 0; i < 2; i++) toca('capim', { t: i * .05, v: 1.5 }); });
  gancho('changeRoom', ex => {
    const de = P.room; if ((de === 'mata' || ex.to === 'mata') && (de === 'vila' || ex.to === 'vila')) { toca('rangido', { v: 1, r: .7, wet: 1.4 }); toca('moita', { t: .3, v: .8 }); return; } // o portão da floresta
    if (ROTAS[de] && ROTAS[ex.to]) return;
    if (de === 'vila' || ex.to === 'vila') { toca('porta_abre', { v: .9 }); toca('porta_fecha', { t: .85, v: .8 }); }
    else for (let i = 0; i < 4; i++) toca('degrau', { t: i * .17, v: .8 - i * .1, i, r: ex.to === 'cima' ? 1.06 : .95 });
  });
  gancho('giveItem', null, () => { if (J.mode !== 'dlg' || now() - itemT < 1) return; itemT = now(); vinheta('v_item', 2.6); });
  gancho('setQuest', null, () => { if (J.mode === 'dlg' || J.mode === 'play') ui('missao', { t: now() - itemT < 1 ? 2 : .1, wet: .5 }); });
  gancho('markSel', () => { if (J.D && J.D.choice && markSel.u !== J.D.sel && markSel.u !== undefined && markSel.c === J.D.choice) ui('ui_tique'); markSel.u = J.D?.sel; markSel.c = J.D?.choice; });
  gancho('pickChoice', () => ui('ui_ok'));
  gancho('advance', () => { if (J.D && !J.D.choice && J.D.done) ui('ui_tique', { v: .7 }); });
  gancho('togglePause', null, () => ui('ui_pausa'));
  gancho('pauseMove', d => d && ui('ui_tique'));

  // telas que abrem: cada uma tem o seu material
  for (const [id, f] of [['equip', () => ui('couro', { v: .9 })], ['mapa', () => ui('pano', { v: .8, r: 1.35 })], ['loja', () => { ui('pano', { v: .7 }); ui('moedas', { t: .1, v: .6 }); }], ['saves', () => ui('pano', { v: .5, r: 1.6 })]]) {
    const el = $(id); if (!el) continue; let on = false; new MutationObserver(() => { const n = el.classList.contains('on'); if (n && !on && ctx && SHEET) f(); on = n; }).observe(el, { attributes: true, attributeFilter: ['class'] });
  }

  // ---------- menu: Pausa › Som ----------
  const menu = $('pause'), LINHAS = [['som_mus', () => `Música: ${CFG.mus}%`], ['som_amb', () => `Ambiente: ${CFG.amb}%`], ['som_fx', () => `Efeitos: ${CFG.fx}%`], ['som_fones', () => `Saída: ${CFG.fones ? 'fones de ouvido (3D)' : 'alto-falante'}`], ['som_volta', () => 'Voltar']];
  const bt = (a, t) => { const b = document.createElement('button'); b.dataset.a = a; b.textContent = t; return b; };
  menu.insertBefore(bt('som', 'Som'), menu.querySelector('[data-a="hora"]')); for (const [a, t] of LINHAS) { const b = bt(a, t()); b.style.display = 'none'; menu.appendChild(b); }
  let guardados = null;
  function abre(on) {
    const bs = [...menu.querySelectorAll('button')], meu = b => LINHAS.some(l => l[0] === b.dataset.a); if (on === !!guardados) return;
    if (on) { guardados = bs.filter(b => !meu(b)).map(b => [b, b.style.display]); for (const [b] of guardados) b.style.display = 'none'; } else { for (const [b, d] of guardados) b.style.display = d; guardados = null; }
    for (const b of bs) if (meu(b)) b.style.display = on ? '' : 'none'; menu.querySelector('h2').textContent = on ? 'Som' : 'Pausa'; J.pSel = 0; J.pauseMove(0); rotulos();
  }
  const rotulos = () => { for (const [a, t] of LINHAS) menu.querySelector(`[data-a="${a}"]`).textContent = t(); };
  function aplica() { salva(); rotulos(); if (!ctx) return; alvo(MUS.gain, CFG.mus / 100, .05); alvo(EFX.gain, CFG.fx / 100, .05); alvo(UI.gain, CFG.fx / 100, .05); }
  const pd0 = J.pauseDo; J.pauseDo = a => {
    if (!a.startsWith('som')) { if (ctx && SHEET) ui('ui_ok'); if (a !== 'full') abre(false); return pd0(a); }
    if (a === 'som') abre(true); else if (a === 'som_volta') { abre(false); ui('ui_volta'); return; }
    else if (a === 'som_fones') { CFG.fones = !CFG.fones; for (const e of EMISSORES) if (e.no) for (const p of e.no.pan) p.panningModel = CFG.fones ? 'HRTF' : 'equalpower'; }
    else { const k = a.slice(4); CFG[k] = CFG[k] <= 0 ? 100 : CFG[k] - 20; }
    aplica(); if (ctx && SHEET) ui('ui_ok');
  };
  const tp0 = J.togglePause; J.togglePause = f => { abre(false); return tp0(f); };
  const dica = document.querySelector('#card p'); if (dica) dica.insertAdjacentHTML('afterend', '<p style="color:#F0C060;font-size:10px">Som em 3D: jogue com fones de ouvido.</p>');
  return { toca, musica, CFG, EMISSORES, EVENTOS, get estado() { return { ctx: ctx?.state, musica: cur?.n, pos: cur && posAgora(cur), pedido, vozes, emissores: EMISSORES.filter(e => e.no).map(e => e.n + '@' + e.no.g.gain.value.toFixed(3)), efeitos: !!SHEET, atraso: sheetOff, duck: DUCK?.gain.value, buf: [...BUF.keys()], mb: Math.round([...BUF.values()].reduce((s, e) => s + (e.b ? e.b.length * e.b.numberOfChannels * 4 : 0), 0) / 1048576) }; }, get mesa() { return { ctx, M, LIM }; } };
})();
