// A Casa de Kael. Pixel art 480x270, desenhada por código, com sprites e retratos em arquivos.
// Para trocar retratos: substitua os PNGs em retratos/ (nome_expressao.png). Expressão sem arquivo cai no neutro.
{
let W = 480, H = 270; const RW = 480, RH = 270; // RW/RH: tamanho dos cômodos; W/H: tela (muda com o aparelho)
const cv = document.getElementById('c'); let g = cv.getContext('2d');
g.imageSmoothingEnabled = false;
const $ = id => document.getElementById(id);

// ---------- Retratos (fácil de trocar) ----------
const EXPR = ['neutro', 'alegre', 'bravo', 'triste', 'surpreso', 'piscando'];
const CAST = {
  ilse: { nome: 'Ilse', retrato: 'retratos/ilse_g_', tem: ['neutro', 'alegre', 'surpreso', 'bravo', 'triste'], pixel: false },
  kael:  { nome: 'Kael',     retrato: 'retratos/kael_g_', tem: ['neutro', 'alegre', 'bravo', 'triste', 'surpreso', 'piscando', 'ferido'], pixel: false },
  maren: { nome: 'Vó Maren', retrato: 'retratos/maren_g_', tem: ['neutro', 'alegre', 'bravo', 'triste', 'surpreso'], pixel: false },
  doran: { nome: 'Doran',    retrato: 'retratos/doran_g_', tem: ['neutro', 'alegre', 'triste', 'surpreso'], pixel: false },
  elias: { nome: 'Elias', retrato: 'retratos/elias_g_', tem: ['neutro', 'alegre', 'surpreso'], pixel: false },
  lira:  { nome: 'Lira',     retrato: 'retratos/lira_g_', tem: ['neutro', 'alegre', 'bravo', 'triste', 'surpreso', 'piscando', 'ferido'], pixel: false },
  bram:  { nome: 'Bram',     retrato: 'retratos/bram_g_', tem: ['neutro', 'alegre', 'bravo', 'triste', 'surpreso', 'piscando', 'ferido'], pixel: false },
};
function portraitSrc(who, e) {
  const c = CAST[who]; if (c.data) return c.data; return c.retrato + (e === 'piscando' && !c.tem.includes(e) ? 'alegre' : c.tem.includes(e) ? e : 'neutro') + '.webp';
}
for (const k in CAST) for (const e of CAST[k].tem) { const i = new Image(); i.src = portraitSrc(k, e); }
const VOZ = { ilda: 400, abel: 260, celeste: 420, rosa: 460, hugo: 200, tomas: 240, nina: 440, pipo: 600, lia: 700, elias: 190 };

// ---------- Utilidades de desenho ----------
function rng(s) { return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; }
function R(x, c, a, b, w, h) { x.fillStyle = c; x.fillRect(a | 0, b | 0, w | 0, h | 0); }
function noise(x, a, b, w, h, cols, dens, r) {
  for (let i = 0; i < w * h * dens; i++) R(x, cols[(r() * cols.length) | 0], a + r() * w, b + r() * h, 1, 1);
}
// os sprites vêm juntos em folhas/ (ferramentas/pacote.py); o que não está no índice é lido do arquivo solto
const imagem = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
let PACOTE; const FOLHAS = {}, CORTES = {}, FALTAM = {};
async function load(src) {
  const ind = await (PACOTE ||= fetch('folhas/indice.json').then(r => r.json()).then(j => { for (const k in j) FALTAM[j[k][0]] = (FALTAM[j[k][0]] || 0) + 1; return j; }).catch(() => ({})));
  if (!ind[src]) return imagem(src);
  return CORTES[src] ||= corta(src, ...ind[src]);
}
async function corta(src, n, x, y, w, h) {
  const folha = await (FOLHAS[n] ||= (window.baixaFolha ? baixaFolha(`folhas/${n}.webp`).then(b => createImageBitmap(b)).catch(() => imagem(`folhas/${n}.webp`)) : imagem(`folhas/${n}.webp`)).then(i => i && createImageBitmap(i)));
  if (!folha) { delete FOLHAS[n]; delete CORTES[src]; return imagem(src); } // sem rede: a próxima tentativa baixa de novo
  const [c, g] = mk(w, h); g.drawImage(folha, x, y, w, h, 0, 0, w, h);
  if (!--FALTAM[n]) folha.close(); // folha toda recortada: libera a memória
  return c;
}

// ---------- Regiões: a arte é baixada e a região é montada só quando se chega nela ----------
// Região nova entra aqui e em ferramentas/pacote.py. A casa e a vila fazem parte da abertura.
const REGIOES = {
  mata: { cen: 'f_', img: ['ini_raiz', 'ini_coruja', 'ini_lobo', 'ini_anciao'], monta: () => { buildMata(); buildTall(rng(77), TG_MATA, TGR_MATA, TALL_MATA); } },
  monte: { cen: 'm_', img: ['ini_cabrito', 'ini_aguia', 'ini_gelo', 'ini_senhor'], monta: () => { buildMonte(); buildTall(rng(91), TG_MONTE, TGR_MONTE, AREAS.monte.tall); } },
};
const falta_ = id => REGIOES[id] && !rooms[id];
const deRegiao = n => Object.values(REGIOES).some(R => n.startsWith(R.cen));
async function folha4(src) { const im = await load(src); if (!im) throw new Error('sem ' + src); return folhaHD(im, 4); }
const poeCen = async n => { CEN[n] = await folha4('sprites_arte/cen_' + n + '.png'); };
function carrega(id) {
  if (!falta_(id)) return Promise.resolve();
  const R = REGIOES[id];
  return R.p ||= (async () => {
    await Promise.all([...CEN_NOMES.filter(n => n.startsWith(R.cen)).map(poeCen), ...R.img.map(async n => { IMG[n] = await folha4('sprites_arte/' + n + '.png'); })]);
    R.monta(); poeMemorias(id); poePedidos(id); voltaMemorias();
    const [, d] = mk(8, 8), sala = room; room = rooms[id]; for (const p of room.props) if (p.a) p.a(d); room = sala; // pinta antes, para não engasgar
  })().catch(e => { R.p = null; throw e; });
}
function semRede() { troca(0); $('fade').classList.add('hide'); $('fade').textContent = ''; mode = mode === 'fade' ? 'play' : mode; toast('Não deu para baixar a região. Confira a conexão e tente de novo.'); }
// ao trocar de região, só o texto fica na tela
function troca(on) { document.body.classList.toggle('troca', !!on); }
async function esperaRegiao(id) { // a tela já está escura: avisa se a internet demorar
  if (!falta_(id)) return;
  const aviso = setTimeout(() => { $('fade').textContent = 'Carregando…'; }, 500);
  try { await carrega(id); } finally { clearTimeout(aviso); $('fade').textContent = ''; }
}

// ---------- Peças de cenário (pixel art procedural, estilo da referência: pedra azulada, madeira com relevo, ferragens) ----------
const C = {
  out: '#1b110a', mort: '#1a202b',
  st: ['#56697e', '#4e6176', '#607387', '#475a6e', '#5b6b7c'], stHi: '#7d93a8', stHi2: '#94aabd', stLo: '#33404f',
  wd: ['#7a4c2a', '#83542f', '#6f4425'], wdHi: '#a8703f', wdHi2: '#c08650', wdLo: '#4e2f19', wdLo2: '#3a2212',
  brass: '#c9a04e', brassHi: '#f0d488', brassLo: '#7c5a26', iron: '#2b2a2c', ironHi: '#6c6a66',
  fl: ['#6b4227', '#714629', '#663e24', '#76492b', '#5f3a21'], flSeam: '#28160b',
};
function px(x, a, b, c) { x.fillStyle = c; x.fillRect(a | 0, b | 0, 1, 1); }
function bolt(x, a, b) {
  x.fillStyle = C.out; x.beginPath(); x.arc(a + 1, b + 1.1, 1.2, 0, 7); x.fill();
  x.fillStyle = C.ironHi; x.beginPath(); x.arc(a + .8, b + .8, .6, 0, 7); x.fill();
}
function plate(x, a, b, w, h) { // chapa de latão com cantos redondos e cravos
  x.fillStyle = C.out; x.beginPath(); x.roundRect(a - .4, b - .4, w + .8, h + .8, 1.4); x.fill();
  const g = x.createLinearGradient(a, b, a + w * .5, b + h); g.addColorStop(0, '#d9b868'); g.addColorStop(.5, '#a8823e'); g.addColorStop(1, '#6e5024');
  x.fillStyle = g; x.beginPath(); x.roundRect(a, b, w, h, 1); x.fill();
  bolt(x, a + 1, b + 1); if (h > 5) bolt(x, a + 1, b + h - 3);
}
// Viga de madeira: usa o poste desenhado na textura do reboco. Deitada, a peça é transposta e a luz da esquerda passa para cima
function beam(x, a, b, w, h, r, vertical) {
  const L = vertical ? h : w, G = vertical ? w : h, sx = 73, sy = 40, sw = 23, sh = 300, seg = sh * G / sw;
  x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.imageSmoothingEnabled = true;
  x.translate(a, b); if (!vertical) x.transform(0, 1, 1, 0, 0, 0);
  for (let y = -r() * seg, k = 0; y < L; y += seg, k++) { // trechos espelhados, para o veio não ter emenda
    x.save(); x.translate(0, k % 2 ? y + seg : y); if (k % 2) x.scale(1, -1);
    x.drawImage(TEX.reboco, sx, sy, sw, sh, 0, 0, G, seg + .2); x.restore();
  }
  x.strokeStyle = C.out; x.lineWidth = .8; x.strokeRect(.2, .2, G - .4, L - .4);
  x.restore();
}
// Mão-francesa diagonal
function brace(x, x0, y0, x1, y1, r) {
  const L = Math.hypot(x1 - x0, y1 - y0);
  x.save(); x.translate(x0, y0); x.rotate(Math.atan2(y1 - y0, x1 - x0)); beam(x, 0, -3, L, 6, r); x.restore();
}
// Parede de pedra: blocos irregulares com luz em cima, sombra embaixo e cantos arredondados
function stones(x, a, b, w, h, r, rowH = 7) {
  R(x, C.mort, a, b, w, h);
  let row = 0;
  for (let y = b; y < b + h; y += rowH, row++) {
    let sx = a - (row % 2 ? 6 : 0) - ((r() * 4) | 0);
    while (sx < a + w) {
      const sw = 8 + ((r() * 8) | 0), x0 = Math.max(sx + 1, a), x1 = Math.min(sx + sw, a + w), y0 = y + 1, y1 = Math.min(y + rowH, b + h);
      if (x1 - x0 > 1 && y1 - y0 > 1) {
        const t = C.st[(r() * C.st.length) | 0];
        R(x, t, x0, y0, x1 - x0, y1 - y0);
        R(x, C.stHi, x0 + 1, y0, x1 - x0 - 2, 1); if (r() < .6) R(x, C.stHi2, x0 + 1, y0, Math.min(3, x1 - x0 - 2), 1);
        R(x, C.stHi, x0, y0 + 1, 1, y1 - y0 - 2);
        R(x, C.stLo, x0 + 1, y1 - 1, x1 - x0 - 2, 1); R(x, C.stLo, x1 - 1, y0 + 1, 1, y1 - y0 - 2);
        px(x, x0, y0, C.mort); px(x, x1 - 1, y0, C.mort); px(x, x0, y1 - 1, C.mort); px(x, x1 - 1, y1 - 1, C.mort);
        for (let k = 0; k < (x1 - x0) / 4; k++) px(x, x0 + 1 + r() * (x1 - x0 - 2), y0 + 1 + r() * (y1 - y0 - 2), r() < .5 ? C.stLo : C.stHi);
      }
      sx += sw;
    }
  }
}
// Assoalho: tábuas largas e longas, com veios, nós e pregos
// ---------- Texturas desenhadas (sprites_arte/tex_*.jpg); tam = lado do ladrilho em px do mundo ----------
const TEX = {}, TEX_NOMES = 'grama flores capim terra calcada praca agua horta assoalho pedra reboco sebe areia folhas';
function textura(x, n, tam, a, b, w, h, alfa = 1) {
  const p = x.createPattern(TEX[n], 'repeat'); p.setTransform(new DOMMatrix().scale(tam / TEX[n].width));
  x.save(); x.imageSmoothingEnabled = true; x.globalAlpha *= alfa; x.fillStyle = p; x.fillRect(a, b, w, h); x.restore();
}
function mancha(x, n, tam, cx, cy, rx, ry, alfa = 1) { // pedaço oval de textura, com a borda desfeita
  const [c, m] = mk(Math.ceil(rx * 4), Math.ceil(ry * 4)); m.scale(2, 2);
  m.translate(rx - cx, ry - cy); textura(m, n, tam, cx - rx, cy - ry, rx * 2, ry * 2);
  m.translate(cx, cy); m.scale(1, ry / rx); m.globalCompositeOperation = 'destination-in';
  const g = m.createRadialGradient(0, 0, rx * .35, 0, 0, rx); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(-rx, -rx, rx * 2, rx * 2);
  x.save(); x.imageSmoothingEnabled = true; x.globalAlpha *= alfa; x.drawImage(c, cx - rx, cy - ry, rx * 2, ry * 2); x.restore();
}
function planks(x, a, b, w, h, r) {
  const ph = 11;
  for (let y = b; y < b + h; y += ph) {
    let sx = a - ((r() * 90) | 0);
    while (sx < a + w) {
      const L = 60 + ((r() * 80) | 0), x0 = Math.max(sx, a), x1 = Math.min(sx + L, a + w), hh = Math.min(ph, b + h - y);
      if (x1 > x0) {
        const t = C.fl[(r() * C.fl.length) | 0];
        R(x, t, x0, y, x1 - x0, hh - 1);
        R(x, 'rgba(255,214,160,.10)', x0, y, x1 - x0, 1); R(x, 'rgba(255,214,160,.05)', x0, y + 1, x1 - x0, 1);
        R(x, 'rgba(20,8,0,.18)', x0, y + hh - 3, x1 - x0, 2);
        for (let k = 0; k < 3 + L / 25; k++) { // veios longos
          const gx = x0 + r() * (x1 - x0), gl = 8 + r() * 30, gy = y + 2 + ((r() * (hh - 5)) | 0);
          R(x, r() < .65 ? 'rgba(30,14,4,.28)' : 'rgba(255,210,150,.10)', gx, gy, Math.min(gl, x1 - gx), 1);
        }
        if (r() < .25) { const kx = x0 + 6 + r() * (x1 - x0 - 12), ky = y + 3 + ((r() * 4) | 0); R(x, 'rgba(30,14,4,.45)', kx, ky, 3, 2); px(x, kx + 1, ky, 'rgba(255,210,150,.25)'); }
        R(x, C.flSeam, x1 - 1, y, 1, hh); R(x, 'rgba(255,214,160,.12)', x0, y, 1, hh - 1);
        if (x1 - x0 > 10) { px(x, x0 + 3, y + 3, '#2a1a10'); px(x, x0 + 3, y + 7, '#2a1a10'); px(x, x1 - 4, y + 3, '#2a1a10'); px(x, x1 - 4, y + 7, '#2a1a10'); }
      }
      sx += L;
    }
    R(x, C.flSeam, a, y + ph - 1, w, 1);
  }
}
// Moldura grossa de madeira em volta do cômodo, com cantoneiras de latão
function roomFrame(x, r) {
  beam(x, 16, 14, 448, 9, r); beam(x, 16, 253, 448, 10, r);
  beam(x, 16, 14, 9, 249, r, true); beam(x, 455, 14, 9, 249, r, true);
  for (const [a, b] of [[16, 14], [455, 14], [16, 254], [455, 254]]) plate(x, a + 1, b + 1, 8, 8);
  for (let i = 60; i < 440; i += 70) { bolt(x, i, 254 + 4); bolt(x, i, 14 + 3); }
  for (let j = 60; j < 250; j += 60) { bolt(x, 19, j); bolt(x, 458, j); }
}
// Parede dos fundos: pedra + enxaimel (postes, vigas e mãos-francesas)
function pisoDesenhado(x) {
  textura(x, 'assoalho', 104, 24, 95, 432, 158);
  vg(x, 24, 95, 432, 40, ['rgba(20,8,2,.4)', 'rgba(20,8,2,0)']); vg(x, 24, 200, 432, 53, ['rgba(20,8,2,0)', 'rgba(20,8,2,.22)']);
}
function backWall(x, r, posts, tipo) {
  stones(x, 24, 22, 432, 72, r);
  x.save(); x.translate(0, 22); textura(x, tipo, tipo === 'reboco' ? 73 : 96, 24, 0, 432, 72); x.restore();
  // sombra no pé da parede e escurecido em cima
  const g1 = x.createLinearGradient(0, 22, 0, 94); g1.addColorStop(0, 'rgba(10,8,12,.35)'); g1.addColorStop(.3, 'rgba(10,8,12,0)'); g1.addColorStop(1, 'rgba(10,8,12,.25)');
  x.fillStyle = g1; x.fillRect(24, 22, 432, 72);
  for (const p of posts) { // mãos-francesas primeiro: as pontas somem atrás do poste e da viga
    if (p > 60) brace(x, p - 22, 26, p + 3, 51, r);
    if (p < 420) brace(x, p + 6, 51, p + 31, 26, r);
    R(x, 'rgba(10,8,12,.28)', p + 9, 30, 2, 58); beam(x, p, 22, 9, 72, r, true);
  }
  beam(x, 24, 22, 432, 8, r);
  for (const p of posts) { plate(x, p + 1, 26, 7, 5); plate(x, p + 1, 82, 7, 5); }
  beam(x, 24, 88, 432, 7, r); // rodapé grosso
  R(x, 'rgba(0,0,0,.35)', 24, 95, 432, 3); // sombra no chão
}
function windowW(x, a, b, w, h, r) {
  R(x, C.out, a - 4, b - 4, w + 8, h + 8); beam(x, a - 3, b - 3, w + 6, 4, r); beam(x, a - 3, b + h - 1, w + 6, 5, r);
  R(x, C.wd[1], a - 3, b, 3, h); R(x, C.wd[1], a + w, b, 3, h);
  const gr = x.createLinearGradient(0, b, 0, b + h); gr.addColorStop(0, '#9cc8e8'); gr.addColorStop(.5, '#cfe4ee'); gr.addColorStop(.62, '#f4dca8'); gr.addColorStop(1, '#e8b778');
  x.fillStyle = gr; x.fillRect(a, b, w, h);
  R(x, '#5d7f8a', a, b + h * .55, w, 3); R(x, '#7f9c5a', a, b + h * .62, w, h * .38); R(x, '#5f8040', a + w * .1, b + h * .72, w * .5, h * .28); R(x, '#a7c070', a + w * .5, b + h * .64, w * .3, 1);
  // vitral com chumbo em losango
  x.strokeStyle = 'rgba(40,40,50,.55)'; x.lineWidth = 1; x.beginPath();
  for (let k = -h; k < w; k += 7) { x.moveTo(a + k + .5, b); x.lineTo(a + k + h + .5, b + h); x.moveTo(a + k + h + .5, b); x.lineTo(a + k + .5, b + h); }
  x.save(); x.rect(a, b, w, h); x.clip(); x.stroke(); x.restore();
  R(x, C.out, a + (w >> 1) - 1, b, 3, h); R(x, C.wd[1], a + (w >> 1), b, 1, h); R(x, C.out, a, b + (h >> 1) - 1, w, 2);
  R(x, 'rgba(255,255,255,.35)', a + 2, b + 2, 3, 1); R(x, 'rgba(255,255,255,.35)', a + 2, b + 2, 1, 3);
}
function shelf(x, a, b, w, r, items) {
  beam(x, a, b, w, 4, r); R(x, C.out, a + 3, b + 4, 3, 4); R(x, C.out, a + w - 6, b + 4, 3, 4); R(x, C.wd[2], a + 4, b + 4, 1, 3); R(x, C.wd[2], a + w - 5, b + 4, 1, 3);
  let sx = a + 3;
  for (const it of items) { it(x, sx, b); sx += 9; }
}
const jar = (c) => (x, a, b) => { R(x, C.out, a, b - 9, 7, 9); hg(x, a + 1, b - 7, 5, 7, ['rgba(0,0,0,.35)', c, '#ffffff', c, 'rgba(0,0,0,.45)']); x.globalCompositeOperation = 'multiply'; hg(x, a + 1, b - 7, 5, 7, [c, c]); x.globalCompositeOperation = 'source-over'; R(x, '#8a6a42', a + 1, b - 9, 5, 2); R(x, '#c8a878', a + 1, b - 9, 5, 1); px(x, a + 2, b - 6, 'rgba(255,255,255,.7)'); };
const pot = (x, a, b) => { R(x, C.out, a, b - 7, 8, 7); hg(x, a + 1, b - 6, 6, 6, ['#5a2410', '#c8743f', '#e8a060', '#a5582f', '#4a1a08']); R(x, '#3a1a08', a + 1, b - 6, 6, 1); };
const onion = (x, a, b) => { R(x, '#b9783e', a + 1, b - 5, 5, 5); R(x, '#e3a85e', a + 2, b - 5, 2, 2); R(x, '#5c7d32', a + 3, b - 8, 1, 3); px(x, a + 1, b - 5, C.out); };
function rugRect(x, a, b, w, h, r, field = '#34502a', fieldHi = '#476b37') {
  R(x, 'rgba(0,0,0,.35)', a + 1, b + 2, w, h);
  R(x, '#6d5a22', a, b, w, h); R(x, '#c9a24a', a + 1, b + 1, w - 2, h - 2); R(x, '#2a3d20', a + 3, b + 3, w - 6, h - 6); R(x, field, a + 4, b + 4, w - 8, h - 8);
  // borda decorada
  for (let i = a + 6; i < a + w - 6; i += 6) { px(x, i, b + 2, '#f0d488'); px(x, i, b + h - 3, '#f0d488'); }
  x.strokeStyle = '#7d8f3c'; x.lineWidth = 1; x.strokeRect(a + 6.5, b + 6.5, w - 13, h - 13);
  // losango central e folhas nos cantos
  const cx = a + w / 2, cy = b + h / 2, s = Math.min(w, h) * .28;
  x.fillStyle = fieldHi; x.beginPath(); x.moveTo(cx, cy - s); x.lineTo(cx + s * 1.6, cy); x.lineTo(cx, cy + s); x.lineTo(cx - s * 1.6, cy); x.fill();
  x.fillStyle = '#c9a24a'; for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; R(x, '#c9a24a', cx + Math.cos(t) * s * .7, cy + Math.sin(t) * s * .45, 2, 1); }
  for (const [qx, qy] of [[a + 9, b + 9], [a + w - 12, b + 9], [a + 9, b + h - 12], [a + w - 12, b + h - 12]]) { R(x, fieldHi, qx, qy, 3, 3); px(x, qx + 1, qy + 1, '#c9a24a'); }
  for (let i = 0; i < w * h * .08; i++) px(x, a + 4 + r() * (w - 8), b + 4 + r() * (h - 8), r() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,240,190,.06)');
  for (let i = a + 2; i < a + w - 2; i += 2) { px(x, i, b - 1, '#d9c08a'); px(x, i, b + h, '#d9c08a'); } // franja
}
function barrel(x, a, b) {
  R(x, C.out, a + 1, b, 14, 19); R(x, C.out, a, b + 2, 16, 15);
  R(x, '#7a4c2a', a + 1, b + 2, 14, 15); R(x, '#8f5a32', a + 2, b + 1, 12, 17);
  for (let i = 0; i < 4; i++) R(x, C.wdLo, a + 3 + i * 3, b + 2, 1, 15);
  R(x, '#a8703f', a + 4, b + 2, 2, 15); R(x, C.wdLo2, a + 13, b + 2, 1, 15);
  for (const yy of [b + 4, b + 14]) { R(x, '#3c3a3a', a + 1, yy, 14, 2); R(x, '#77736c', a + 2, yy, 12, 1); }
  R(x, '#5a3820', a + 3, b, 10, 2); R(x, '#a8703f', a + 4, b, 8, 1);
}
function crate(x, a, b, w, h) {
  R(x, C.out, a, b, w, h); R(x, '#8a6038', a + 1, b + 1, w - 2, h - 2);
  R(x, '#a8783f', a + 1, b + 1, w - 2, 2); R(x, '#5e3c20', a + 1, b + h - 3, w - 2, 2);
  for (let i = 2; i < h - 3; i += 4) R(x, '#6e4728', a + 3, b + i + 1, w - 6, 1);
  for (let i = 0; i < w - 4; i++) { R(x, '#b08048', a + 2 + i, b + 2 + (i * (h - 5) / (w - 4)) | 0, 1, 2); }
  bolt(x, a + 1, b + 1); bolt(x, a + w - 3, b + 1); bolt(x, a + 1, b + h - 3); bolt(x, a + w - 3, b + h - 3);
}
function plant(x, a, b) {
  R(x, C.out, a + 2, b + 10, 12, 10); R(x, '#a5582f', a + 3, b + 11, 10, 8); R(x, '#c8743f', a + 3, b + 11, 10, 2); R(x, '#6e3519', a + 3, b + 17, 10, 2);
  const lv = [[7, 0], [3, 3], [11, 3], [5, 6], [10, 7], [1, 7], [13, 8], [7, 4]];
  for (const [dx, dy] of lv) { R(x, '#2c4a1e', a + dx - 1, b + dy, 5, 4); R(x, '#4f7a2f', a + dx, b + dy, 3, 3); px(x, a + dx, b + dy, '#7fae4a'); }
  px(x, a + 6, b + 2, '#f0c040'); px(x, a + 11, b + 5, '#f0c040'); px(x, a + 3, b + 6, '#f0c040');
}

// ---------- Volume (3/4): tampo claro, frente mais escura, chanfro, oclusão e sombra projetada ----------
function soft(x, cx, cy, rx, ry, a = .45) {
  if (!PENUMBRA) { const [o, y] = mk(64, 64), gr = y.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(12,6,2,1)'); gr.addColorStop(.6, 'rgba(12,6,2,.55)'); gr.addColorStop(1, 'rgba(12,6,2,0)'); y.fillStyle = gr; y.fillRect(0, 0, 64, 64); PENUMBRA = o; }
  const al = x.globalAlpha, li = x.imageSmoothingEnabled; x.globalAlpha = al * Math.min(1, a); x.imageSmoothingEnabled = true; x.drawImage(PENUMBRA, cx - rx, cy - ry, rx * 2, ry * 2); x.globalAlpha = al; x.imageSmoothingEnabled = li;
}
function vg(x, a, b, w, h, stops) { const gr = x.createLinearGradient(0, b, 0, b + h); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); x.fillStyle = gr; x.fillRect(a, b, w, h); }
function hg(x, a, b, w, h, stops) { const gr = x.createLinearGradient(a, 0, a + w, 0); stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c)); x.fillStyle = gr; x.fillRect(a, b, w, h); }
function tex(x, a, b, w, h, r, d = .22) {
  for (let i = 0; i < w * h * d; i++) px(x, a + r() * w, b + r() * h, r() < .6 ? 'rgba(25,12,4,.16)' : 'rgba(255,232,190,.10)');
}
function grain(x, a, b, w, h, r, vertical) {
  for (let i = 0; i < (vertical ? w : h) * 1.4; i++) {
    const c = r() < .7 ? 'rgba(30,14,4,.22)' : 'rgba(255,220,170,.12)';
    if (vertical) R(x, c, a + r() * w, b + r() * h * .6, 1, 3 + r() * h * .5); else R(x, c, a + r() * w * .7, b + r() * h, 3 + r() * w * .4, 1);
  }
}
// caixa de madeira vista de cima a 3/4
function box3(x, a, b, w, t, f, r, o = {}) {
  const top = o.top || ['#b37b46', '#93603a'], fr = o.front || ['#7a4c2a', '#4a2c16'];
  if (!o.noShadow) soft(x, a + w / 2 + 3, b + t + f + 1, w * .62, 5, .5);
  R(x, C.out, a - 1, b - 1, w + 2, t + f + 2); px(x, a - 1, b - 1, 'rgba(0,0,0,0)');
  vg(x, a, b, w, t, top); grain(x, a, b, w, t, r, false);
  if (o.planksTop) for (let yy = b + o.planksTop; yy < b + t - 1; yy += o.planksTop) R(x, 'rgba(40,20,8,.45)', a, yy, w, 1);
  vg(x, a, b + t, w, f, fr); grain(x, a, b + t, w, f, r, !o.horizFront);
  if (o.planksFront) for (let xx = a + o.planksFront; xx < a + w - 1; xx += o.planksFront) { R(x, 'rgba(30,14,4,.5)', xx, b + t, 1, f); R(x, 'rgba(255,220,170,.10)', xx + 1, b + t, 1, f); }
  R(x, 'rgba(255,236,200,.45)', a, b + t, w, 1); // chanfro iluminado
  R(x, 'rgba(255,236,200,.25)', a, b, w, 1); R(x, 'rgba(255,236,200,.15)', a, b, 1, t);
  R(x, 'rgba(0,0,0,.35)', a + w - 1, b + t, 1, f); R(x, 'rgba(0,0,0,.4)', a, b + t + f - 1, w, 1);
  tex(x, a, b, w, t + f, r, .12);
}
function cyl(x, cx, b, rx, h, cols, r) { // cilindro vertical com tampo elíptico
  const ry = Math.max(2, rx * .38);
  soft(x, cx + 3, b + h + 1, rx * 1.25, 4, .5);
  x.fillStyle = C.out; x.beginPath(); x.ellipse(cx, b + h, rx + 1, ry + 1, 0, 0, Math.PI); x.fill(); x.fillRect(cx - rx - 1, b, rx * 2 + 2, h);
  x.beginPath(); x.ellipse(cx, b, rx + 1, ry + 1, 0, 0, 7); x.fill();
  x.save(); x.beginPath(); x.ellipse(cx, b + h, rx, ry, 0, 0, Math.PI); x.rect(cx - rx, b, rx * 2, h); x.clip();
  hg(x, cx - rx, b, rx * 2, h + ry + 1, [cols[0], cols[2], cols[1], cols[0]]); if (r) tex(x, cx - rx, b, rx * 2, h + ry, r, .2); x.restore();
  x.fillStyle = cols[3] || cols[2]; x.beginPath(); x.ellipse(cx, b, rx, ry, 0, 0, 7); x.fill();
}
function bread(x, cx, cy, rx, ry) {
  soft(x, cx + 2, cy + ry, rx + 2, 3, .5);
  x.fillStyle = C.out; x.beginPath(); x.ellipse(cx, cy, rx + 1, ry + 1, 0, 0, 7); x.fill();
  const gr = x.createRadialGradient(cx - rx * .35, cy - ry * .5, 1, cx, cy, rx * 1.1); gr.addColorStop(0, '#f6c878'); gr.addColorStop(.45, '#d18a3c'); gr.addColorStop(1, '#7c4016');
  x.fillStyle = gr; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
  for (let i = -1; i <= 1; i++) { R(x, '#7c4016', cx + i * rx * .45 - 1, cy - ry * .55, 2, 1); R(x, '#f9dc9c', cx + i * rx * .45 - 1, cy - ry * .55 - 1, 2, 1); }
  px(x, cx - rx * .45, cy - ry * .6, '#fff0c8');
}
function cheese(x, a, b) {
  soft(x, a + 7, b + 8, 8, 3, .45);
  x.fillStyle = C.out; x.beginPath(); x.moveTo(a - 1, b + 3); x.lineTo(a + 11, b - 1); x.lineTo(a + 13, b + 3); x.lineTo(a + 13, b + 8); x.lineTo(a - 1, b + 8); x.fill();
  x.fillStyle = '#f7dc8a'; x.beginPath(); x.moveTo(a, b + 3); x.lineTo(a + 11, b); x.lineTo(a + 12, b + 3); x.fill(); // tampo
  vg(x, a, b + 3, 12, 5, ['#e4b24e', '#b07a24']); // frente
  px(x, a + 3, b + 5, '#9a6418'); px(x, a + 7, b + 6, '#9a6418'); R(x, '#9a6418', a + 9, b + 4, 2, 1); R(x, 'rgba(255,250,220,.5)', a, b + 3, 12, 1);
}
function cup(x, cx, b) {
  cyl(x, cx, b, 3, 6, ['#5d6f78', '#9ab4bc', '#d8eef2', '#c8e0e6']);
  x.fillStyle = '#6a3a20'; x.beginPath(); x.ellipse(cx, b, 2, 1, 0, 0, 7); x.fill();
  R(x, C.out, cx + 3, b + 1, 2, 4); R(x, '#9ab4bc', cx + 3, b + 2, 1, 2);
}
function candle(x, a, b) {
  soft(x, a + 2, b + 8, 4, 2, .4);
  R(x, C.out, a - 2, b + 6, 7, 3); vg(x, a - 1, b + 6, 5, 2, ['#e0b860', '#8a6020']);
  R(x, C.out, a - 1, b - 1, 5, 8); hg(x, a, b, 3, 7, ['#c8b896', '#fff8e4', '#d8c8a4']);
  R(x, '#ffcf55', a + 1, b - 4, 1, 3); px(x, a + 1, b - 5, '#fff4b8'); px(x, a, b - 2, 'rgba(255,170,60,.6)'); px(x, a + 2, b - 2, 'rgba(255,170,60,.6)');
}
function barrel3(x, cx, b, r) {
  cyl(x, cx, b, 8, 15, ['#4a2a14', '#8a5a32', '#b07a45', '#6a4022'], r);
  x.fillStyle = '#3a2210'; x.beginPath(); x.ellipse(cx, b, 6, 2.2, 0, 0, 7); x.fill();
  for (let i = -6; i <= 6; i += 3) R(x, 'rgba(30,14,4,.35)', cx + i, b + 2, 1, 14);
  for (const yy of [b + 3, b + 12]) { x.strokeStyle = '#2e2c2c'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, yy, 8, 2.6, 0, .05, Math.PI - .05); x.stroke(); x.strokeStyle = '#8a8680'; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, yy - 1, 7.5, 2.4, 0, .6, 1.6); x.stroke(); }
}
function crate3(x, a, b, w, d, h, r) {
  box3(x, a, b, w, d, h, r, { top: ['#c09056', '#a07440'], front: ['#94683a', '#5a3a1e'], planksTop: 4, horizFront: true });
  for (let i = 0; i < w - 4; i++) { const yy = b + d + h - 3 - (i * (h - 4) / (w - 4)) | 0; R(x, '#4a2e16', a + 2 + i, yy + 1, 1, 1); R(x, '#c49a5e', a + 2 + i, yy, 1, 1); }
  R(x, 'rgba(30,14,4,.5)', a, b + d + (h >> 1), w, 1);
  bolt(x, a + 1, b + d + 1); bolt(x, a + w - 3, b + d + 1); bolt(x, a + 1, b + d + h - 3); bolt(x, a + w - 3, b + d + h - 3);
}
function plant3(x, a, b, r) {
  cyl(x, a + 8, b + 12, 6, 8, ['#6a2e14', '#b8642e', '#e08a4a', '#4a2a14'], r);
  x.fillStyle = '#3a2410'; x.beginPath(); x.ellipse(a + 8, b + 12, 5, 1.8, 0, 0, 7); x.fill();
  const lv = [[8, -2, 0], [3, 2, 0], [13, 2, 0], [5, 6, 1], [11, 6, 1], [0, 7, 1], [16, 8, 1], [8, 3, 1], [8, 8, 2]];
  for (const [dx, dy, k] of lv) {
    x.fillStyle = C.out; x.beginPath(); x.ellipse(a + dx, b + dy, 4, 3, 0, 0, 7); x.fill();
    const gr = x.createRadialGradient(a + dx - 1, b + dy - 1, 0, a + dx, b + dy, 4); gr.addColorStop(0, ['#6fa040', '#8cc050', '#a8d468'][k]); gr.addColorStop(1, ['#24401a', '#2f5420', '#3d6a26'][k]);
    x.fillStyle = gr; x.beginPath(); x.ellipse(a + dx, b + dy, 3.4, 2.4, 0, 0, 7); x.fill();
  }
  px(x, a + 6, b + 1, '#f0c040'); px(x, a + 12, b + 4, '#f0c040'); px(x, a + 3, b + 6, '#f0c040');
}
// ---------- Cenário desenhado (ferramentas/gemini.py): sprites_arte/cen_*.png ----------
const CEN = {};
const CEN_NOMES = 'd_ban_flores d_ban_mascaras d_ban_tortas d_ban_canecas d_mesa_taverna d_caneca d_vaso d_porta d_tapete_entrada marmota lebre raposab cabritinho corujinha gelinho ventinho duende_p salamandra borboleta edelvais azulina liquen alpina veio m_paredao m_pico m_rocha m_caverna m_arco m_pinheiro m_seca m_arbusto m_neve m_pedras m_cristal m_cristais m_runa m_marco m_aguia m_ponte m_escada m_cabana m_fogueira m_bandeiras ofi_banca bigorna bau_musgo bau_musgo_aberto fogueira esquilo filhote sapo corca texugo cogu_esp lume_esp duende tartaruga mariposa prata roxa dourado curativa bolota f_gigante f_escura f_retorcida f_oca f_pinheiro f_caido f_toco f_samambaia f_espinho f_cogumelos f_runa f_arco f_coluna f_altar f_cervo f_raizes f_lanterna f_cipos d_capim d_capim_alto d_flor_b d_flor_a d_vitoria d_pedras d_pedra_chata d_ponte d_carroca_q d_placa2 d_tabuleta d_bandeira d_passaro_voa d_borboleta d_cebolas d_balde d_saco d_arandela d_ervas d_vassoura d_sebe_h d_sebe_v d_cerca_v int_cadeira oficina passaro lenha horta carvalho carvalho_ouro pinheiro macieira arbusto arbusto_flor runa poco fonte lampiao barril espantalho bau bau_aberto tronco banco banca_vermelha banca_rosa banca_azul banca_roxa banca_verde cerca1 cerca2 mourao casa_ferreiro casa_loja casa_cabana casa_taverna casa_rosada casa_pedra casa_flores int_cama int_estante int_comoda int_janela int_mesa int_balanco int_tapete int_lareira int_prateleira int_mapa int_cesto int_forja int_bigorna int_ferramentas int_escada int_planta coelho ourico broto pato cogumelo junco erva amora lume abobora caixote feno carroca placa portao barricada mesa'.split(' ');
// ---------- Movimento dos bichos (quadros feitos por ferramentas/bichos.py) ----------
// jeito: pulo, anda ou voa; r: início do nome dos quadros (f_ e m_ só chegam com a região); n: quadros por ciclo
// c: quanto o bicho avança em um ciclo, para a pata não patinar; alto: altura do pulo; b: ciclos por segundo da asa; baixo: folga sob o corpo
// par: quadro de quando está parado (texto = outro desenho); ordem: sequência dos quadros, quando não é a da folha
const BICHO = {
  coelho: { jeito: 'pulo', r: 'b_', n: 4, c: 24, alto: 6, par: 0 }, lebre: { jeito: 'pulo', r: 'm_b_', n: 4, c: 27, alto: 7, par: 0 },
  esquilo: { jeito: 'pulo', r: 'f_b_', n: 4, c: 22, alto: 5, par: 'esquilo' }, sapo: { jeito: 'pulo', r: 'f_b_', n: 4, c: 24, alto: 8, par: 0 },
  ourico: { jeito: 'anda', r: 'b_', n: 8, c: 7, par: 5 }, filhote: { jeito: 'anda', r: 'f_b_', n: 8, c: 15, par: 7 }, raposab: { jeito: 'anda', r: 'm_b_', n: 8, c: 17, par: 7 },
  corca: { jeito: 'anda', r: 'f_b_', n: 8, c: 20, par: 7 }, cabritinho: { jeito: 'anda', r: 'm_b_', n: 8, c: 18, par: 7 }, texugo: { jeito: 'anda', r: 'f_b_', n: 8, c: 12, par: 2 },
  marmota: { jeito: 'anda', r: 'm_b_', n: 8, c: 8, par: 'marmota' }, tartaruga: { jeito: 'anda', r: 'f_b_', n: 8, c: 8, par: 2, lento: .45 }, salamandra: { jeito: 'anda', r: 'm_b_', n: 8, c: 9, par: 5 },
  broto: { jeito: 'anda', r: 'b_', n: 8, c: 13, par: 0 }, cogu_esp: { jeito: 'anda', r: 'f_b_', n: 8, c: 12, par: 0 }, duende: { jeito: 'anda', r: 'f_b_', n: 8, c: 14, par: 0 },
  gelinho: { jeito: 'anda', r: 'm_b_', n: 8, c: 13, par: 0 }, duende_p: { jeito: 'anda', r: 'm_b_', n: 8, c: 12, par: 0 },
  corujinha: { jeito: 'voa', r: 'm_b_', n: 4, b: 2.6, baixo: 17.0, par: 'corujinha', pousa: 1 }, borboleta: { jeito: 'voa', r: 'm_b_', n: 4, b: 3, baixo: 12.0 }, mariposa: { jeito: 'voa', r: 'f_b_', n: 4, b: 2.7, baixo: 12.0 },
  lume_esp: { jeito: 'voa', r: 'b_', n: 4, b: 4.5, baixo: 7.0 }, ventinho: { jeito: 'voa', r: 'm_b_', n: 4, b: 1.8, baixo: 10.0, ordem: [0, 2, 3, 2] },
  passaro: { jeito: 'pulo', r: 'b_', n: 4 }, bica: { r: 'b_', n: 4 }, voa: { r: 'b_', n: 4, baixo: 8.0 }, laranja: { r: 'b_', n: 4, baixo: 5.0 }, pato: { r: 'b_', n: 4 }, // vila
};
for (const k in BICHO) for (let i = 0; i < BICHO[k].n; i++) CEN_NOMES.push(BICHO[k].r + k + i);
const quadroDe = (k, i) => { const n = BICHO[k].r + k + i; return CEN[n] ? n : null; };
// um salto: junta as patas parado (0), empurra (1), voa (2) e pousa (3); só avança enquanto está no ar
const SALTO = u => u < .25 ? 0 : u < .4 ? 1 : u < .74 ? 2 : 3, avancoSalto = u => u > .25 && u < .8 ? 1 / .55 : 0, alturaSalto = u => u > .28 && u < .8 ? Math.sin((u - .28) / .52 * Math.PI) : 0;
const movel = (n, cx, gy, y = gy) => ({ y, d: () => {}, a: x => cen(x, 'int_' + n, cx, gy) }); // móvel desenhado ao vivo, sem perder nitidez
// Objetos que pisam no chão: a peça ganha sombra de contato seguindo o próprio contorno, a base escurece com a cor do piso
// e o chão avança por cima dela (capim, terra, palha). Tudo é pintado uma vez e vira um desenho só.
const ASSENTADOS = new Set('m_paredao m_pico m_rocha m_caverna m_pinheiro m_seca m_arbusto m_neve m_pedras m_cristal m_cristais m_runa m_marco m_aguia m_cabana f_gigante f_escura f_retorcida f_oca f_pinheiro f_caido f_toco f_samambaia f_espinho f_cogumelos f_runa f_arco f_coluna f_altar f_cervo f_lanterna d_pedras d_carroca_q d_placa2 d_balde d_saco d_sebe_h int_cadeira oficina lenha carvalho carvalho_ouro pinheiro macieira arbusto arbusto_flor runa poco fonte lampiao barril espantalho bau bau_aberto tronco banco banca_vermelha banca_rosa banca_azul banca_roxa banca_verde mourao casa_ferreiro casa_loja casa_cabana casa_taverna casa_rosada casa_pedra casa_flores int_cama int_estante int_comoda int_mesa int_balanco int_lareira int_cesto int_forja int_bigorna int_planta abobora caixote feno carroca portao barricada mesa'.split(' '));
const CHAOS = { relva: [38, 52, 16], pedra: [52, 46, 40], piso: [44, 22, 10], neve: [104, 118, 144] }, ASSENTO = {}, CHAO_EM = new Map(), BORDA = 8;
function chaoDe(X, Y) {
  if (PRONTO && room && !room.outdoor) return 'piso'; if (!PRONTO || room.mata) return 'relva';
  const k = Math.round(X) * 4096 + Math.round(Y); let c = CHAO_EM.get(k); if (!c) CHAO_EM.set(k, c = inPlaza(X, Y) || onRoad(X, Y) ? 'pedra' : 'relva'); return c;
}
function assentado(n, chao) {
  const chave = n + '|' + chao; if (ASSENTO[chave]) return ASSENTO[chave];
  const im = CEN[n], w = im.width, h = im.height, wi = Math.ceil(w), hi = Math.ceil(h), casa = n.startsWith('casa_'), K = casa ? 1 : 4, cw = wi + BORDA * 2, ch = hi + BORDA * 2, r = rng([...chave].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) >>> 0);
  const [, mx] = mk(wi, hi); mx.imageSmoothingEnabled = true; mx.drawImage(im, 0, 0, w, h);
  const d = mx.getImageData(0, 0, wi, hi).data, lim = h - Math.max(8, Math.min(20, w * .25)), cru = [];
  for (let X = 0; X < wi; X++) { let y = hi - 1; while (y >= 0 && d[(y * wi + X) * 4 + 3] < 110) y--; cru.push(y + 1 >= lim ? y + 1 : 0); } // onde cada coluna toca o chão
  const pe = cru.map((v, X) => { if (!v) return 0; let t = 0, q = 0; for (let k = -2; k <= 2; k++) if (cru[X + k]) { t += cru[X + k]; q++; } return t / q; });
  let x0 = pe.findIndex(v => v), x1 = wi - 1; while (x1 > 0 && !pe[x1]) x1--; if (x0 < 0) x0 = x1 = wi / 2 | 0;
  const cor = CHAOS[chao], [c, x] = mk(cw * K, ch * K); x.imageSmoothingEnabled = true; x.setTransform(K, 0, 0, K, BORDA * K, BORDA * K);
  // sombra: uma larga embaixo da peça e outra estreita, colada no contorno
  const [s1, a] = mk(cw * 2, ch * 2), [s2, b] = mk(cw * 2, ch * 2); for (const q of [a, b]) { q.setTransform(2, 0, 0, 2, BORDA * 2, BORDA * 2); q.fillStyle = '#000'; }
  const fundo = Math.min(...pe.filter(v => v), h), ry = clamp((h - fundo) / 2 + 2.5, 3, 7);
  a.beginPath(); if (chao !== 'neve') a.ellipse((x0 + x1) / 2 + 1.5, h - ry + 1.5, (x1 - x0) / 2 + 3, ry, 0, 0, 7); a.fill();
  pe.forEach((v, X) => { if (!v) return; a.fillRect(X - 1, v - 2, 4, 4); b.fillRect(X - .5, v - 1.5, 2, 2.6); });
  if (chao === 'piso') { const lado = Math.min(.35, 7 / h); a.globalAlpha = .55; a.transform(1, 0, -lado, -.05, lado * h * 0, h - 1); a.drawImage(mx.canvas, 0, -h); }
  const [t1, ta] = mk(cw * 2, ch * 2); ta.drawImage(blurC(s1, 6), 0, 0); ta.globalCompositeOperation = 'source-in'; ta.fillStyle = 'rgb(14,10,20)'; ta.fillRect(0, 0, cw * 2, ch * 2);
  x.globalAlpha = chao === 'neve' ? .4 : .55; x.drawImage(t1, -BORDA, -BORDA, cw, ch); x.globalAlpha = .8; x.drawImage(blurC(s2, 3), -BORDA, -BORDA, cw, ch); x.globalAlpha = 1;
  if (!casa) {
    const [o, y] = mk(Math.ceil(w * K), Math.ceil(h * K)); y.imageSmoothingEnabled = true; y.setTransform(K, 0, 0, K, 0, 0); y.drawImage(im, 0, 0, w, h);
    const alt = clamp(h * .24, 4, 11); y.globalCompositeOperation = 'source-atop';
    pe.forEach((v, X) => { if (!v) return; const gr = y.createLinearGradient(0, v - alt, 0, v); gr.addColorStop(0, `rgba(${cor},0)`); gr.addColorStop(.6, `rgba(${cor},.22)`); gr.addColorStop(1, `rgba(${cor},.68)`); y.fillStyle = gr; y.fillRect(X, v - alt, 1, alt + 3); });
    y.globalCompositeOperation = 'destination-out'; pe.forEach((v, X) => { if (v) { y.fillStyle = 'rgba(0,0,0,.4)'; y.fillRect(X, v - .9, 1, 3); } }); // o contorno preto de baixo se desfaz no chão
    x.drawImage(o, 0, 0, o.width / K, o.height / K);
    x.lineCap = 'round';
    const lamina = (X, Y, alto, c0) => { const v = (r() - .5) * alto * .9; x.strokeStyle = c0; x.lineWidth = .35 + r() * .3; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + v * .2, Y - alto * .6, X + v, Y - alto); x.stroke(); };
    const denso = chao === 'relva' ? .8 : chao === 'pedra' ? .1 : 0, verdes = ['#2c4a1c', '#375a20', '#456c26', '#54802c', '#6a9436'];
    for (let X = x0 - 2; X <= x1 + 2; X += .75) { const v = pe[clamp(Math.round(X), x0, x1)]; if (!v || r() > denso) continue; const f = .5 + .5 * Math.sin(X * .55 + w); lamina(X, v + 1.4 + r(), 1.2 + r() * (1.2 + f * 2.2), verdes[(r() * verdes.length) | 0]); }
    const solto = n === 'feno' ? ['#e8c65a', '#c89a34', '#f2dc8a', '#a87c28'] : n === 'lenha' || n === 'tronco' ? ['#8a5a34', '#5e3a20', '#c09060'] : chao === 'piso' ? ['rgba(30,14,6,.5)', 'rgba(150,104,62,.45)'] : chao === 'pedra' ? ['rgba(60,52,44,.55)', 'rgba(210,196,170,.4)'] : null;
    if (solto) for (let i = 0; i < (n === 'feno' ? 34 : n === 'lenha' ? 18 : (x1 - x0) * .3); i++) { const X = x0 - 4 + r() * (x1 - x0 + 8), v = pe[clamp(Math.round(X), x0, x1)] || h, Y = v + r() * 3.4 - .6, an = r() * 3.1, l = n === 'feno' ? 1.2 + r() * 2.4 : .5 + r(); x.strokeStyle = solto[(r() * solto.length) | 0]; x.lineWidth = .5; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(an) * l, Y + Math.sin(an) * l * .4); x.stroke(); }
  }
  return ASSENTO[chave] = emAlta(c, cw, ch, K);
}
function cen(x, n, cx, gy, w, h) { const im = CEN[n]; if (!im) return; const W = w || im.width, H = h || im.height; if (CASTING) return void CASTING.push({ n, x: cx, y: gy, w: W, h: H });
  if (ASSENTADOS.has(n) && !(w && n === 'int_planta')) { const A = assentado(n, n.startsWith('m_') ? 'neve' : chaoDe(cx, gy)), sx = W / im.width, sy = H / im.height; x.drawImage(A, Math.round(cx - W / 2) - BORDA * sx, Math.round(gy - H) - BORDA * sy, A.width * sx, A.height * sy); if (!n.startsWith('casa_')) return; }
  x.drawImage(im, Math.round(cx - W / 2), Math.round(gy - H), W, H); }
function tingida(n, filtro) { // cópia recolorida de um desenho, feita uma única vez
  const k = n + '|' + filtro, im = CEN[n]; if (CEN[k] || !im) return k;
  const [c, x] = mk(Math.ceil(im.width), Math.ceil(im.height)); x.imageSmoothingEnabled = true; x.filter = filtro; x.drawImage(im, 0, 0, im.width, im.height); CEN[k] = c; return k;
}
// celular: os modos de mistura "avançados" e o desfoque custam caro na placa de vídeo, então usa a mistura simples
const LEVE = matchMedia('(pointer: coarse)').matches;
function sombraDeNuvem(c) { // a mesma nuvem como mancha transparente, para desenhar sem multiplicar
  const [o, x] = mk(c.width, c.height), d = c.getContext('2d').getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const esc = 255 - (a[i] + a[i + 1] + a[i + 2]) / 3; a[i] = 20; a[i + 1] = 30; a[i + 2] = 66; a[i + 3] = esc; }
  x.putImageData(d, 0, 0); return o;
}
var CASTING = null; let CASTERS = null, SOMB = null; const SILH = {};
const RASOS = new Set(['d_vitoria', 'd_pedra_chata', 'd_flor_a', 'd_flor_b', 'd_capim', 'd_bandeira', 'd_tabuleta', 'd_passaro_voa', 'd_borboleta', 'd_ponte', 'pato']);
function silhueta(n) {
  if (SILH[n]) return SILH[n]; const im = CEN[n]; if (!im) return null;
  const [c, x] = mk(Math.ceil(im.width), Math.ceil(im.height)); x.imageSmoothingEnabled = true; x.drawImage(im, 0, 0, im.width, im.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  return SILH[n] = c;
}
function prepara() { // pinta tudo antes de começar, para o jogo não engasgar na primeira vez que algo aparece
  const [, d] = mk(8, 8), sala = room; for (const k in rooms) { room = rooms[k]; for (const p of room.props) if (p.a) p.a(d); } room = sala;
  for (const t of TREES) drawTree(d, t); if (!CASTERS) juntaSombras(rooms.vila); for (const c of CASTERS) silhueta(c.n); folhaTufos();
}
function juntaSombras(V) { // uma passada nos objetos da vila para saber o que faz sombra e onde
  const [, d] = mk(8, 8); CASTING = [];
  for (const p of V.props) if (p.a) p.a(d);
  CASTERS = CASTING.filter(c => c.h >= 12 && !RASOS.has(c.n)); CASTING = null;
}
function desenhaSombras(cx, cy) { // camada à parte, em meia resolução: bordas macias e nada escurece duas vezes
  const L = luzDia(), a = L.sa * (1 - DN.d * .55); if (a < .03) return;
  const k = LEVE ? .35 : .5, F = LEVE ? 40 : 0, larg = W + F * 2, alt = H + F * 2, sw = Math.ceil(larg * k) + 2, sh = Math.ceil(alt * k) + 2;
  const pinta = () => { g.save(); g.imageSmoothingEnabled = true; g.globalAlpha = a; g.drawImage(SOMB[0], SOMB.x, SOMB.y, sw / k, sh / k); g.restore(); };
  if (SOMB && SOMB[0].width === sw && SOMB[0].height === sh) { if (LEVE && SOMB.n++ < 7 && Math.abs(cx - F - SOMB.x) < F && Math.abs(cy - F - SOMB.y) < F) return pinta(); } else SOMB = mk(sw, sh);
  SOMB.n = 0; SOMB.x = cx -= F; SOMB.y = cy -= F;
  const [c, x] = SOMB, S = sombraSol(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, sw, sh); x.imageSmoothingEnabled = true;
  const um = (n, X, Y, w, h, vento) => {
    if (X < cx - w - 100 || X > cx + larg + w + 100 || Y < cy - 70 || Y > cy + alt + h * .5) return; const im = silhueta(n); if (!im) return;
    const lado = clamp(S.lado, -90 / h, 90 / h), fundo = Math.min(S.fundo, 34 / h);
    x.setTransform(k, 0, -lado * k + vento, -fundo * k, (X - cx) * k, (Y - 2 - cy) * k); x.drawImage(im, -w / 2, -h, w, h);
    x.setTransform(k, 0, 0, k, (X - cx) * k, (Y - cy) * k); x.fillStyle = '#000'; x.beginPath(); x.ellipse(0, -1, w * .34, Math.min(5, 2 + w * .03), 0, 0, 7); x.fill(); // contato com o chão
  };
  for (const o of CASTERS) um(o.n, o.x, o.y, o.w, o.h, 0);
  for (const t of TREES) { const n = t.kind === 'pine' ? 'pinheiro' : t.kind === 'gold' ? 'carvalho_ouro' : t.s <= .75 ? 'macieira' : 'carvalho', im = CEN[n]; if (im) um(n, t.x, t.y, im.width * t.s, im.height * t.s, wind(t.x, t.y, t0) * .012); }
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${L.somb})`; x.fillRect(0, 0, sw, sh);
  pinta();
}
// ---------- Água em movimento ----------
function correnteza(x, tam, ox, oy, a, b, w, h, alfa, modo) { // a textura da água desliza
  if (!TEX.agua) return; const p = x.createPattern(TEX.agua, 'repeat'), e = tam / TEX.agua.width; p.setTransform(new DOMMatrix().translate(ox % tam, oy % tam).scale(e));
  x.save(); x.imageSmoothingEnabled = true; if (modo) x.globalCompositeOperation = modo; x.globalAlpha = alfa; x.fillStyle = p; x.fillRect(a, b, w, h); x.restore();
}
function cintilar(x, n, a, b, w, h, semente) { // pontos de sol (ou de lua) que acendem e apagam
  const L = luzDia(), cor = DN.d > .5 ? '190,215,255' : L.sol.map(v => Math.min(255, v + 40)).join(',');
  for (let i = 0; i < n; i++) { const f = Math.sin(t0 * (2.1 + (i % 5) * .37) + i * 2.7 + semente); if (f < .55) continue; const X = a + ((i * 47.3 + t0 * 3) % w), Y = b + ((i * 29.9 + t0 * 9) % h), q = (f - .55) / .45;
    x.fillStyle = `rgba(${cor},${q * .9})`; x.fillRect(X - 2 * q, Y, 1 + 4 * q, .7); x.fillRect(X, Y - q, .7, 2 * q); }
}
// Casas desenhadas: medidas tiradas da folha (arte/casas.jpg), na mesma ordem de HOUSES. box = contorno, porta = centro da porta
const CASA_ARTE = [
  { n: 'ferreiro', w: 190, h: 232, box: [40, 86, 570, 848], porta: 306, chim: [[140, 100]] },
  { n: 'loja', w: 184, h: 214, box: [605, 262, 1070, 848], porta: 837, chim: [] },
  { n: 'cabana', w: 156, h: 160, box: [1098, 415, 1497, 843], porta: 1297, chim: [] },
  { n: 'taverna', w: 244, h: 238, box: [1515, 213, 2185, 850], porta: 1850, chim: [[2068, 190]], letreiro: 632 },
  { n: 'rosada', w: 118, h: 196, box: [115, 930, 438, 1562], porta: 275, chim: [[362, 970]] },
  { n: 'pedra', w: 182, h: 172, box: [580, 1088, 1078, 1562], porta: 828, chim: [[985, 1092]] },
  { n: 'flores', w: 172, h: 168, box: [1145, 1118, 1628, 1562], porta: 1386, chim: [[1510, 1122]] },
];
const CASA_LADO = 10;
// Vidros de cada casa, em pixels do desenho cen_casa_*.png (4 por ponto do jogo): x, y, largura, altura, tipo.
// v = vidro escuro, g = grade, s = vitrine, a = vidro já desenhado aceso, l = lampião de parede. Janela de madeira não entra: fica fechada à noite.
const CASA_LUZ = {
  ferreiro: [[222, 485, 85, 69, 'g'], [533, 485, 85, 69, 'g'], [190, 736, 66, 66, 'g'], [587, 736, 66, 66, 'g']],
  loja: [[372, 188, 72, 72, 'v'], [200, 385, 66, 82, 'v'], [553, 385, 66, 82, 'v'], [158, 628, 155, 121, 's'], [503, 628, 153, 121, 's']],
  cabana: [],
  taverna: [[210, 276, 46, 50, 'v'], [798, 276, 46, 50, 'v'], [196, 462, 70, 98, 'a'], [440, 466, 175, 102, 'a'], [791, 462, 72, 98, 'a'], [186, 706, 112, 96, 'a'], [755, 706, 118, 96, 'a'], [655, 712, 32, 40, 'l']],
  rosada: [[250, 220, 50, 54, 'v'], [240, 363, 72, 96, 'v'], [378, 604, 46, 66, 'v'], [140, 606, 30, 42, 'l']],
  pedra: [[172, 454, 78, 108, 'v'], [567, 454, 79, 108, 'v']],
  flores: [[148, 440, 77, 96, 'v'], [544, 440, 78, 96, 'v']],
};
// O que fecha à noite, recortado do próprio desenho: [casa de onde vem, x, y, l, a, espelhado, destino x, y, l, a]
const CASA_FECHA = { loja: ['cabana', 302, 409, 99, 198, 0, 356, 626, 101, 190], cabana: ['cabana', 434, 412, 140, 112, 1, 130, 412, 140, 112] };
const VIDROS = {};
function pedacoDaCasa(n, a, b, w, h) { const im = CEN['casa_' + n], [c, x] = mk(w, h); x.drawImage(im, a / 4, b / 4, w / 4, h / 4, 0, 0, w, h); return [c, x]; }
function vidrosDaCasa(n) { // pinta uma vez só o vidro, sem tocar na madeira: o caixilho fica escuro contra a luz, como numa janela de verdade
  if (VIDROS[n]) return VIDROS[n];
  return VIDROS[n] = CASA_LUZ[n].map(([a, b, w, h, tipo]) => {
    const [c, x] = pedacoDaCasa(n, a, b, w, h), d = x.getImageData(0, 0, w, h), q = d.data;
    for (let i = 0, k = 0; i < q.length; i += 4, k++) {
      const X = (k % w + .5) / w * 2 - 1, Y = ((k / w | 0) + .5) / h * 2 - 1, r = q[i], v = q[i + 1], z = q[i + 2], l = (r + v + z) / 3, f = Math.exp(-(X * X * .7 + (Y - .15) * (Y - .15) * 1.1)); // a chama fica no meio do cômodo, um pouco abaixo
      if (tipo === 's') { q[i] = Math.min(255, r * 1.35 + 60 + 50 * f); q[i + 1] = Math.min(255, v * 1.2 + 32 + 44 * f); q[i + 2] = Math.min(255, z * .85 + 6 + 20 * f); continue; }
      const vidro = tipo === 'v' ? r - z < 9 && l > 30 && l < 110 : tipo === 'g' ? l < 62 : r > 165 && r - z > 40 && v > 95;
      if (!vidro) { q[i + 3] = 0; continue; }
      if (tipo === 'a' || tipo === 'l') continue;
      const m = clamp((l - 60) / 90, -.2, .3); q[i] = 232 + 23 * f; q[i + 1] = 138 + 88 * f + 50 * m; q[i + 2] = 52 + 78 * f + 60 * m;
    }
    x.putImageData(d, 0, 0); return { c, x: a / 4, y: b / 4, w: w / 4, h: h / 4 };
  });
}
function forcaDaNoite() { return Math.max(DN.d, .35 * clamp((hourF() - 17.2) / 1.2, 0, 1) * (1 - CLARO)); }
function velaDaCasa(i, tav) { // acende ao entardecer, cada casa no seu minuto; de madrugada fica só uma vela
  const h = hourF(), hs = (i * 37 % 10) / 10, on = 17.2 + hs * .9, tarde = tav ? 2.5 : 22.6 + hs * 1.2, off = 5.8 + hs * .8, baixa = tav ? .7 : .62;
  if (h >= 12) return clamp((h - on) / .2, 0, 1) * (tav ? 1 : 1 - (1 - baixa) * clamp((h - tarde) / .3, 0, 1));
  return (tav ? 1 - (1 - baixa) * clamp((h - tarde) / .3, 0, 1) : baixa) * clamp((off - h) / .3, 0, 1);
}
function noiteDaCasa(x, o) { // por cima do desenho da casa: porta e folhas fechadas, vidros acesos
  const n = o.arte.slice(5), x0 = Math.round(o.a + o.w / 2 - CEN[o.arte].width / 2), y0 = Math.round(o.b + o.wh + 3 - CEN[o.arte].height), F = CASA_FECHA[n], V = vidrosDaCasa(n), al = x.globalAlpha;
  if (F && !o.folha) { const [de, a, b, w, h, esp, X, Y, w2, h2] = F, [c] = pedacoDaCasa(de, a, b, w, h), [t, tx] = mk(w2, h2); tx.imageSmoothingEnabled = true; if (esp) { tx.translate(w2, 0); tx.scale(-1, 1); } tx.drawImage(c, 0, 0, w2, h2); o.folha = { c: t, x: X / 4, y: Y / 4, w: w2 / 4, h: h2 / 4 }; }
  if (CASTING) return;
  const h = hourF(), fechada = h >= 12 ? clamp((h - 18.6) / .15, 0, 1) : clamp((6 - h) / .15, 0, 1), luz = velaDaCasa(o.i, o.tavern) * clamp(forcaDaNoite() * 2.2, 0, 1);
  x.save(); x.imageSmoothingEnabled = true;
  if (F && fechada) { x.globalAlpha = al * fechada; x.drawImage(o.folha.c, x0 + o.folha.x, y0 + o.folha.y, o.folha.w, o.folha.h); }
  if (luz > .01) { x.globalAlpha = al * luz; for (const q of V) x.drawImage(q.c, x0 + q.x, y0 + q.y, q.w, q.h); }
  x.restore();
}
function assentaCasa(o, A) { // a porta e o chão ficam onde estavam; largura, janelas e chaminés seguem o desenho
  const [bx, by, bx1, by1] = A.box, chao = o.b + o.wh, portaX = o.a + o.door + o.dw / 2;
  const a = portaX - (A.porta - bx) / (bx1 - bx) * A.w, X = px_ => (px_ - bx) / (bx1 - bx) * A.w, Y = py => chao - A.h + (py - by) / (by1 - by) * A.h;
  o.a = Math.round(a); o.w = A.w; o.door = Math.round(portaX - o.dw / 2 - o.a); o.rh = A.h - o.wh; o.arte = 'casa_' + A.n; o.sign = null;
  o.win = [];
  o.chim = A.chim.map(([x]) => Math.round(X(x))); o.chimY = A.chim.map(([, y]) => Math.round(Y(y)));
  if (A.letreiro) o.letreiroY = Math.round(Y(A.letreiro));
}
function cacheProps(room) { // desenha cada objeto uma vez numa camada própria, só do tamanho dele
  for (const p of room.props) {
    const [X, Y, w, h] = p.b || [0, 0, RW, RH], [cc, xx] = mk(w, h); xx.translate(-X, -Y); p.d(xx); p.cv = null;
    const d = xx.getImageData(0, 0, cc.width, cc.height).data, W2 = cc.width; let a = 1e9, b = 1e9, c = -1, e = -1;
    for (let i = 3, n = 0; i < d.length; i += 4, n++) if (d[i]) { const u = n % W2, v = n / W2 | 0; if (u < a) a = u; if (u > c) c = u; if (v < b) b = v; if (v > e) e = v; }
    if (c < 0) continue; const [o, ox] = mk(c - a + 1, e - b + 1); ox.drawImage(cc, -a, -b); p.cv = o; p.cx = X + a; p.cy = Y + b;
  }
}

// ---------- Detalhes de cenário ----------
function cobweb(x, cx, cy, dir) {
  x.strokeStyle = 'rgba(220,220,230,.28)'; x.lineWidth = 1;
  for (let i = 0; i < 5; i++) { const t = i / 4 * Math.PI / 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + dir * Math.cos(t) * 16, cy + Math.sin(t) * 16); x.stroke(); }
  for (const rr of [5, 9, 13]) { x.beginPath(); for (let i = 0; i <= 4; i++) { const t = i / 4 * Math.PI / 2; const X = cx + dir * Math.cos(t) * rr, Y = cy + Math.sin(t) * rr; i ? x.quadraticCurveTo(cx + dir * Math.cos(t - .2) * (rr - 1.5), cy + Math.sin(t - .2) * (rr - 1.5), X, Y) : x.moveTo(X, Y); } x.stroke(); }
}
function herbs(x, cx, top, len, col) {
  R(x, '#6a5a3a', cx, top, 1, 6);
  for (let i = 0; i < 9; i++) { const dx = (i - 4) * .7, l = len - Math.abs(i - 4); x.strokeStyle = i % 2 ? col : '#4a6a2a'; x.beginPath(); x.moveTo(cx, top + 6); x.lineTo(cx + dx * 1.6, top + 6 + l); x.stroke(); }
  R(x, '#c9a04e', cx - 2, top + 6, 5, 2);
  for (let i = 0; i < 5; i++) px(x, cx - 3 + i * 1.5, top + 8 + len * .7 + (i % 2), '#d8a0c8');
}
function lantern(x, cx, cy, chain) {
  if (chain) for (let y = 22; y < cy - 6; y += 2) px(x, cx, y, (y / 2) % 2 ? '#2a2a2c' : '#6c6a66');
  R(x, C.out, cx - 4, cy - 7, 9, 13); R(x, '#3a3836', cx - 3, cy - 6, 7, 2); R(x, '#3a3836', cx - 3, cy + 4, 7, 2);
  vg(x, cx - 3, cy - 4, 7, 8, ['#fff2c0', '#ffc860', '#e08a30']); R(x, '#3a3836', cx, cy - 4, 1, 8);
  R(x, '#3a3836', cx - 2, cy - 9, 5, 2); px(x, cx, cy - 10, '#6c6a66');
}
function sconce(x, cx, cy) { soft(x, cx + 2, cy + 8, 8, 6, .4); cen(x, 'd_arandela', cx, cy + 11); }
function sconceVelho(x, cx, cy) { R(x, C.out, cx - 3, cy + 2, 7, 4); vg(x, cx - 2, cy + 2, 5, 3, ['#f0d488', '#7c5a26']); R(x, '#5a5856', cx, cy + 6, 1, 4); lantern(x, cx, cy - 4, false); }
function wallMap(x, a, b, w, h, r) {
  soft(x, a + w / 2 + 2, b + h / 2 + 3, w * .6, h * .5, .35);
  R(x, C.out, a - 1, b - 1, w + 2, h + 2); vg(x, a, b, w, h, ['#f2e2bc', '#d8c08c']); tex(x, a, b, w, h, r, .3);
  x.strokeStyle = 'rgba(80,50,20,.7)'; x.lineWidth = 1;
  x.beginPath(); x.moveTo(a + 3, b + h - 6); x.bezierCurveTo(a + 12, b + 4, a + 24, b + h - 2, a + w - 4, b + 6); x.stroke(); // rio
  x.strokeStyle = 'rgba(60,110,140,.8)'; x.beginPath(); x.moveTo(a + 2, b + 8); x.quadraticCurveTo(a + w / 2, b + h, a + w - 2, b + h - 4); x.stroke();
  for (let i = 0; i < 6; i++) { const tx = a + 4 + r() * (w - 8), ty = b + 3 + r() * (h - 8); R(x, '#3d6a34', tx, ty, 2, 2); px(x, tx, ty, '#6fa040'); } // árvores
  R(x, '#a14c2a', a + w * .55, b + h * .45, 3, 3); px(x, a + w * .55 + 1, b + h * .45 - 1, '#a14c2a'); // vila
  R(x, '#b02a20', a + w - 8, b + 4, 2, 2); // marca
  R(x, '#8a8a90', a + 1, b + 1, 2, 2); R(x, '#8a8a90', a + w - 3, b + 1, 2, 2);
  x.fillStyle = 'rgba(120,80,30,.25)'; x.beginPath(); x.moveTo(a + w, b + h); x.lineTo(a + w - 6, b + h); x.lineTo(a + w, b + h - 6); x.fill(); // ponta dobrada
}
function sillPot(x, a, b, flower) { cen(x, 'int_planta', a + 3, b + 7, 10, 14); }
function sillPotVelho(x, a, b, flower) { R(x, C.out, a - 1, b - 1, 8, 7); hg(x, a, b, 6, 5, ['#6a2e14', '#e08a4a', '#a5582f']); for (let i = 0; i < 4; i++) { R(x, '#3d6a26', a + i * 2 - 1, b - 4 + (i % 2), 2, 4); px(x, a + i * 2 - 1, b - 5 + (i % 2), flower); } }
function floorBits(x, r, a, b, w, h, n, cols) { for (let i = 0; i < n; i++) { const X = a + r() * w, Y = b + r() * h; x.fillStyle = cols[(r() * cols.length) | 0]; x.fillRect(X, Y, 1 + (r() < .3), 1); } }
function scratches(x, r, a, b, w, h, n) { x.strokeStyle = 'rgba(20,8,2,.25)'; x.lineWidth = 1; for (let i = 0; i < n; i++) { const X = a + r() * w, Y = b + r() * h; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 4 + r() * 8, Y + (r() - .5) * 2); x.stroke(); } }
function decoCima(x, r) {
  cobweb(x, 26, 30, 1); cobweb(x, 454, 30, -1);
  wallMap(x, 44, 36, 46, 26, r);
  cen(x, 'd_ervas', 152, 50); cen(x, 'd_ervas', 171, 48);
  sconce(x, 392, 54);
  sillPot(x, 194, 66, '#e05a6a'); sillPot(x, 326, 66, '#f0d060');
  // caminho gasto do chão e marcas
  x.fillStyle = 'rgba(20,8,2,.10)'; x.beginPath(); x.ellipse(250, 150, 160, 22, 0, 0, 7); x.fill();
  scratches(x, r, 30, 100, 420, 150, 40);
  floorBits(x, r, 30, 100, 420, 150, 70, ['rgba(220,190,120,.55)', 'rgba(255,230,170,.35)', 'rgba(30,14,4,.4)']);
}
function decoBaixo(x, r) {
  cobweb(x, 26, 30, 1); cobweb(x, 454, 30, -1);
  cen(x, 'd_cebolas', 126, 58);
  sconce(x, 200, 78);
  sconce(x, 250, 54);
  sillPot(x, 170, 66, '#f0d060'); sillPot(x, 306, 66, '#e05a6a');
  soft(x, 306, 101, 7, 2, .5); x.save(); x.translate(309, 102); x.rotate(-.17); cen(x, 'd_vassoura', 0, 0); x.restore(); // encostada na parede
  // fuligem perto da forja, aparas perto da bigorna, caminho gasto
  x.fillStyle = 'rgba(10,6,4,.25)'; x.beginPath(); x.ellipse(376, 146, 26, 8, 0, 0, 7); x.fill();
  floorBits(x, r, 300, 168, 60, 22, 40, ['rgba(230,200,140,.7)', 'rgba(180,140,80,.6)']);
  floorBits(x, r, 340, 136, 70, 30, 30, ['rgba(20,20,20,.5)']);
  x.fillStyle = 'rgba(20,8,2,.10)'; x.beginPath(); x.ellipse(250, 200, 120, 40, 0, 0, 7); x.fill();
  scratches(x, r, 30, 100, 420, 150, 46);
  floorBits(x, r, 30, 100, 420, 150, 60, ['rgba(220,190,120,.5)', 'rgba(30,14,4,.4)']);
}
function logPile(x, a, b, r) {
  soft(x, a + 13, b + 20, 16, 4, .55);
  const logs = [[a + 4, b + 16], [a + 12, b + 16], [a + 20, b + 16], [a + 8, b + 9], [a + 16, b + 9], [a + 12, b + 2]];
  for (const [cx, cy] of logs) {
    x.fillStyle = C.out; x.beginPath(); x.arc(cx, cy, 4.6, 0, 7); x.fill();
    x.fillStyle = '#6a4024'; x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill();
    const gr = x.createRadialGradient(cx - 1, cy - 1, 0, cx, cy, 3.2); gr.addColorStop(0, '#f0d0a0'); gr.addColorStop(1, '#b08050'); x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, 3, 0, 7); x.fill();
    x.strokeStyle = 'rgba(120,70,30,.6)'; x.beginPath(); x.arc(cx, cy, 1.6, 0, 7); x.stroke();
  }
}
function bucket(x, cx, b, r) {
  cyl(x, cx, b, 6, 10, ['#3a2210', '#8a5a32', '#c08650', '#3a2210'], r);
  x.fillStyle = '#2a5a6a'; x.beginPath(); x.ellipse(cx, b + 1, 5, 1.8, 0, 0, 7); x.fill(); px(x, cx - 2, b, '#a8e0f0');
  for (const yy of [b + 3, b + 8]) R(x, '#3a3836', cx - 6, yy, 12, 1);
  x.strokeStyle = '#2a2a2c'; x.beginPath(); x.arc(cx, b, 6, Math.PI, 0); x.stroke();
}
function sack(x, a, b) {
  soft(x, a + 8, b + 14, 9, 3, .5);
  x.fillStyle = C.out; x.beginPath(); x.moveTo(a + 3, b); x.lineTo(a + 13, b); x.quadraticCurveTo(a + 18, b + 8, a + 15, b + 15); x.lineTo(a + 1, b + 15); x.quadraticCurveTo(a - 2, b + 8, a + 3, b); x.fill();
  const gr = x.createRadialGradient(a + 6, b + 6, 1, a + 8, b + 9, 10); gr.addColorStop(0, '#f0e2c0'); gr.addColorStop(1, '#a89060'); x.fillStyle = gr;
  x.beginPath(); x.moveTo(a + 4, b + 1); x.lineTo(a + 12, b + 1); x.quadraticCurveTo(a + 16, b + 8, a + 14, b + 14); x.lineTo(a + 2, b + 14); x.quadraticCurveTo(a, b + 8, a + 4, b + 1); x.fill();
  R(x, '#8a6a3a', a + 4, b + 3, 8, 1); R(x, '#6a4a2a', a + 5, b + 8, 6, 1); px(x, a + 7, b + 9, '#a14c2a');
}
// ---------- Sprites ----------
const IMG = {};
const SPR = { W: 40, H: 48, walkN: 8, rows: { down_idle: 0, down_walk: 1, up_idle: 2, up_walk: 3, side_idle: 4, side_walk: 5 } };

// ---------- Salas ----------
// solid: retângulos de colisão; acts: coisas para examinar/falar; exits: passagens.
const rooms = {};
function buildCima() {
  const r = rng(7), [c, x] = mk(RW * 3, RH * 3); x.scale(3, 3);
  R(x, '#0d0f16', 0, 0, RW, RH);
  backWall(x, r, [], 'reboco');
  planks(x, 24, 95, 432, 158, r); pisoDesenhado(x);
  roomFrame(x, r);
  // escada que desce (canto direito): o primeiro degrau sai rente ao piso, à frente, e cada um fica mais fundo, estreito e escuro
  R(x, C.out, 403, 99, 48, 57); R(x, '#120a05', 404, 100, 46, 55);
  for (let i = 6; i >= 0; i--) { const yy = 146 - i * 7, m = i * 1.1, w = 46 - 2 * m, k = i / 7;
    R(x, '#b07c46', 404 + m, yy, w, 4); R(x, '#d8a468', 404 + m, yy + 3, w, 1); R(x, '#5a3618', 404 + m, yy + 4, w, 4);
    R(x, `rgba(8,4,2,${k * .95})`, 404 + m, yy, w, 8); }
  for (const lado of [0, 1]) { const X = lado ? 450 : 404, d = lado ? -1 : 1; x.fillStyle = '#2a1a0e'; x.beginPath(); x.moveTo(X, 155); x.lineTo(X + d * 7, 103); x.lineTo(X + d * 7, 100); x.lineTo(X, 100); x.fill(); }
  beam(x, 398, 94, 6, 62, r, true); beam(x, 398, 94, 58, 6, r); for (const yy of [94, 124, 152]) plate(x, 398, yy, 6, 6);
  R(x, '#c89058', 403, 155, 48, 2); // quina do piso
  decoCima(x, r); emAlta(c, RW, RH, 3);
  rooms.cima = {
    nome: 'Andar de cima', bg: c, r,
    floorRect: [26, 92, 428, 160],
    props: [
      movel('tapete', 236, 206, 1), movel('janela', 208, 76, 2), movel('janela', 318, 76, 2), movel('prateleira', 160, 84, 2), movel('mapa', 67, 72, 2),
      movel('cama', 60, 138, 136),
      movel('comoda', 97, 109, 107),
      { y: 112, d: () => {}, a: x => { cen(x, 'bau', 143, 113); } },
      movel('estante', 273, 96, 94),
      movel('balanco', 363, 132, 130),
      movel('cesto', 386, 135),
      movel('planta', 438, 250, 248),
      { y: 248, d: () => {}, a: x => { cen(x, 'caixote', 45, 246, 24, 21); cen(x, 'caixote', 67, 248, 18, 16); } },
    ],
    solid: [[34, 80, 52, 56], [86, 88, 18, 20], [126, 90, 34, 22], [252, 88, 42, 8], [348, 98, 32, 32], [376, 118, 18, 16], [396, 94, 10, 62], [398, 94, 58, 8], [430, 232, 16, 16], [34, 224, 42, 24]],
    acts: [
      { r: [34, 80, 52, 58], t: 'Examinar', say: () => [{ s: 'kael', e: 'piscando', t: 'Minha cama. Ainda quente... cinco minutinhos não iam fazer mal a ninguém.' }] },
      { r: [126, 90, 34, 22], t: 'Abrir', say: () => [{ s: 'kael', e: 'neutro', t: 'Meu baú. Pedras do rio, uma pena de corvo e o mapa que o Bram desenhou da floresta. Tá tudo torto.' }] },
      { r: [252, 76, 42, 22], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: '"Crônicas de Aurélia". A vó já leu esse livro pra mim umas cem vezes. Sempre pula a última página.' }, ...(noAto1() ? [{ s: 'nar', t: 'Faltam folhas. A última foi arrancada com cuidado, rente à costura.' }, { s: 'kael', e: 'surpreso', t: 'Ela não pulava a página. Não tem página.' }] : [])] },
      { r: [190, 76, 40, 20], t: 'Olhar', say: () => [{ s: 'kael', e: 'alegre', t: 'Lá embaixo já estão pendurando as bandeirinhas do festival. Dá pra ver a praça daqui!' }] },
      { r: [300, 76, 40, 20], t: 'Olhar', say: () => [{ s: 'kael', e: 'surpreso', t: 'A floresta parece mais escura hoje... Deve ser só a névoa da manhã.' }] },
      { r: [34, 224, 42, 26], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'Caixotes com roupa de inverno. Ainda cheiram a fumaça do ano passado.' }] },
    ],
    exits: [{ r: [408, 112, 40, 26], to: 'baixo', at: [418, 114], face: 'down' }],
    lights: [{ type: 'shaft', x: 190, w: 36, y: 38 }, { type: 'shaft', x: 300, w: 36, y: 38 }, { type: 'candle', x: 95, y: 80 }, { type: 'lamp', x: 392, y: 50 }],
    npcs: ['maren'],
  };
}
function buildBaixo() {
  const r = rng(3), [c, x] = mk(RW * 3, RH * 3); x.scale(3, 3);
  R(x, '#0d0f16', 0, 0, RW, RH);
  backWall(x, r, [140, 262, 372], 'pedra');
  planks(x, 24, 95, 432, 158, r); pisoDesenhado(x);
  roomFrame(x, r);
  cen(x, 'd_tapete_entrada', 240, 249, 56, 28);
  // saída para a rua (parede da frente): vão aberto, batentes, soleira de pedra e a claridade de fora entrando
  R(x, C.out, 214, 243, 52, 21);
  R(x, '#7a9a48', 218, 244, 44, 20); textura(x, 'grama', 60, 218, 244, 44, 20); // lá fora: grama ao sol e o caminho de pedra
  textura(x, 'calcada', 48, 228, 249, 24, 15); R(x, 'rgba(255,236,170,.18)', 218, 244, 44, 20);
  R(x, '#948c7c', 218, 244, 44, 5); R(x, '#d8d0bc', 218, 244, 44, 2); R(x, 'rgba(20,10,4,.45)', 218, 249, 44, 2); // soleira
  for (const bx of [214, 262]) { R(x, '#4a2c16', bx, 240, 5, 24); R(x, '#8a5c30', bx + 1, 240, 2, 24); R(x, C.out, bx, 239, 5, 1); }
  { const gl = x.createLinearGradient(0, 250, 0, 218); gl.addColorStop(0, 'rgba(255,232,170,.3)'); gl.addColorStop(1, 'rgba(255,232,170,0)'); x.fillStyle = gl; x.beginPath(); x.moveTo(218, 244); x.lineTo(262, 244); x.lineTo(276, 218); x.lineTo(204, 218); x.fill(); }
  decoBaixo(x, r);
  emAlta(c, RW, RH, 3);
  rooms.baixo = {
    nome: 'Térreo', bg: c, r,
    floorRect: [26, 92, 428, 160],
    props: [
      movel('tapete', 198, 188, 1), movel('janela', 182, 76, 2), movel('janela', 282, 76, 2), movel('prateleira', 232, 88, 2), movel('ferramentas', 333, 92, 2), movel('escada', 418, 100, 2), movel('lareira', 70, 101, 3),
      movel('mesa', 198, 168, 163),
      movel('cadeira', 157, 170, 169),
      { y: 169, d: () => {}, a: x => { x.save(); x.translate(239, 0); x.scale(-1, 1); cen(x, 'int_cadeira', 0, 170); x.restore(); } },
      movel('bigorna', 327, 173, 172),
      movel('forja', 377, 141, 139),
      { y: 249, d: () => {}, a: x => { cen(x, 'caixote', 43, 224); cen(x, 'barril', 41, 248); cen(x, 'barril', 59, 251); } },
      { y: 250, d: () => {}, a: x => { cen(x, 'barril', 411, 250); cen(x, 'caixote', 434, 250, 24, 21); } },
      { y: 250, d: () => {}, a: x => { cen(x, 'd_vaso', 278, 250); } },
      { y: 114, d: () => {}, a: x => { cen(x, 'lenha', 126, 116); } },
      { y: 136, d: () => {}, a: x => { cen(x, 'd_balde', 346, 137); } },
      { y: 250, d: () => {}, a: x => { cen(x, 'd_saco', 82, 250); } },
    ],
    solid: [[28, 60, 84, 52], [156, 116, 82, 60], [304, 142, 44, 30], [354, 96, 42, 42], [28, 204, 42, 46], [400, 222, 48, 28], [386, 20, 70, 74], [270, 236, 16, 14], [110, 90, 30, 24], [339, 120, 14, 16], [72, 232, 20, 18]],
    acts: [
      { r: [156, 116, 82, 60], t: 'Examinar', say: () => flags.pao ? [{ s: 'kael', e: 'neutro', t: 'Melhor deixar o resto do pão de mel pro festival.' }] : (flags.pao = 1, [{ s: 'kael', e: 'alegre', t: 'Pão de mel! O Bram vai ficar com inveja quando eu contar que peguei o pedaço da ponta.' }, { s: 'nar', t: 'Kael guardou um pedaço de pão de mel na bolsinha.' }]) },
      { r: [28, 60, 84, 42], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'A lenha ainda estala. O pai acende a lareira antes do sol nascer, todo santo dia.' }] },
      { r: [354, 96, 42, 44], t: 'Examinar', say: () => [{ s: 'kael', e: 'surpreso', t: 'A brasa da forja ainda tá viva. O pai diz que fogo de ferreiro nunca dorme.' }] },
      { r: [28, 204, 42, 46], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'Barris de maçã e um caixote de pregos. Nada de tesouro.' }] },
      { r: [206, 30, 50, 66], t: 'Examinar', say: () => [{ s: 'kael', e: 'piscando', t: 'Ervas e potes da vó. Ela diz que a de cheiro azedo cura dor de barriga. Eu prefiro não testar.' }] },
    ],
    exits: [{ r: [216, 247, 48, 10], to: 'vila', at: [235, 284], face: 'down', cond: () => flags.maren && flags.doran, deny: () => doorSay() }, { r: [400, 96, 44, 12], to: 'cima', at: [426, 162], face: 'down' }],
    lights: [{ type: 'shaft', x: 166, w: 32, y: 38 }, { type: 'shaft', x: 284, w: 32, y: 38 }, { type: 'fire', x: 70, y: 84 }, { type: 'forge', x: 375, y: 116 }, { type: 'lamp', x: 200, y: 80 }, { type: 'lamp', x: 250, y: 50 }],
    npcs: ['doran'],
  };
}

// ---------- Estado ----------
const flags = { maren: 0, doran: 0, pao: 0, vila: 0, trio: 0 };
const P = { room: 'cima', x: 104, y: 146, dir: 'down', flip: false, t: 0, moving: false };
const NPC = {
  ilse: { room: 'monte', x: 998, y: 686, img: 'ilse', fw: 0, cx: 0, talk: () => talkIlse() }, // a montanhista, na porta da cabana
  maren: { room: 'cima', x: 340, y: 136, img: 'maren', fw: 0, cx: 0, talk: () => talkMaren() },
  doran: { room: 'baixo', x: 298, y: 166, img: 'doran', fw: 0, cx: 0, talk: () => talkDoran(), hammer: 1 },
  lira: { room: 'vila', x: 586, y: 524, img: 'lira', fw: 44, cx: 21, idle4: 1, ph: 0, talk: () => talkTrio('lira') },
  bram: { room: 'vila', x: 636, y: 524, img: 'bram', fw: 44, cx: 21, idle4: 1, ph: .5, talk: () => talkTrio('bram') },
  elias: { room: 'vila', x: 1934, y: 452, img: 'elias', fw: 0, cx: 0, hidden: true, talk: () => talkElias() }, // aparece na estrada depois do treino e abre a Oficina na praça
};
// moradores da vila (sprites com troca de paleta; retratos provisórios em pixel)
const VILL = {
  abel:    { nome: 'Seu Abel',    x: 498, y: 386, calls: ['Maçã fresquinha!', 'Olha a abóbora!'], fala: [{ s: 'abel', t: 'Maçã do meu pomar, menino. Doce que nem mel. A vermelha é pra comer, a amarela é pra torta da Rosa.' }] },
  celeste: { nome: 'Dona Celeste', x: 722, y: 386, calls: ['Máscaras pro desfile!', 'Tem de lobo e de coruja!'], fala: [{ s: 'celeste', t: 'Quer uma máscara, Kael? A de coruja combina com você. Olhar atento, sempre metido onde não deve.' }] },
  rosa:    { nome: 'Dona Rosa',   x: 490, y: 562, calls: ['Torta quentinha!', 'Pão de mel, freguesia!'], fala: [{ s: 'rosa', t: 'Torta de abóbora saindo agora! Seu pai já encomendou duas. Diz pra ele que a terceira é por conta da casa.' }] },
  hugo:    { nome: 'Seu Hugo',    x: 722, y: 562, calls: ['Cidra geladinha!', 'Uma caneca, freguês?'], fala: [{ s: 'hugo', t: 'Cidra é só pros grandes, rapazinho. Pra você tem suco de maçã. Mesma maçã, menos dor de cabeça.' }] },
  tomas:   { nome: 'Seu Tomás',   x: 512, y: 426, fala: [{ s: 'tomas', t: 'Bom dia, Kael. A gente tava falando da névoa. Coisa de velho, não liga.' }] },
  ilda:    { nome: 'Dona Ilda',   x: 532, y: 430, fala: [{ s: 'ilda', t: 'Kael, meu bem! Se vir meus patos fugindo pro lado da floresta, me avisa. Eles andam agitados desde a névoa.' }] },
  nina:    { nome: 'Dona Nina',   x: 610, y: 386, calls: ['Flores pra coroa!', 'Guirlanda de trigo!'], fala: [{ s: 'nina', t: 'Cresceu, hein? Ontem mesmo você era desse tamanhinho, correndo atrás dos patos da Ilda.' }] },
  pipo:    { nome: 'Pipo',        x: 316, y: 640, kid: 1, fala: [{ s: 'pipo', t: 'Você tá com cara de quem vai aprontar. Posso ir junto?' }] },
  lia:     { nome: 'Lia',         x: 342, y: 634, kid: 1, fala: [{ s: 'lia', t: 'Tô fugindo do Pipo! Não conta pra ele onde eu tô!' }] },
};
const CONVOS = [
  [['tomas', 'Viu a abóbora do Bram?'], ['ilda', 'Maior que ele!'], ['tomas', 'Haha!'], ['ilda', 'E a névoa, hein...'], ['tomas', 'Shh. Hoje é festa.']],
  [['abel', 'Troca uma maçã por máscara?'], ['celeste', 'Duas maçãs.'], ['abel', 'Fechado!']],
  [['hugo', 'Rosa, guarda uma torta!'], ['rosa', 'Só se pagar a cidra!'], ['hugo', 'Negócio justo.']],
  [['lia', 'Pega!'], ['pipo', 'Não vale!'], ['lia', 'Hahaha!']],
  [['bram', 'Cadê o Kael?'], ['lira', 'Dormindo, aposto.'], ['bram', 'Vou comer a parte dele.']],
  [['nina', 'Rosa, a torta tá linda!'], ['rosa', 'Receita da minha mãe.']], [['ilda', 'Tomás, cadê meus patos?'], ['tomas', 'No lago, Ilda. Como sempre.']],
];
// depois do prólogo: o festival acabou, a feira continua, e a névoa virou assunto
const CONVOS2 = [
  [['tomas', 'O portão amanheceu aberto.'], ['ilda', 'Eu vi, Tomás.'], ['tomas', 'E ninguém fecha?'], ['ilda', 'Vai lá você.']],
  [['abel', 'Escutei meu nome à noite.'], ['celeste', 'Era sonho.'], ['abel', 'Eu não estava dormindo.']],
  [['hugo', 'Sobrou torta do festival?'], ['rosa', 'Com o Bram por perto?'], ['hugo', 'Justo.']],
  [['lia', 'Pega!'], ['pipo', 'Não vale!'], ['lia', 'Hahaha!']],
  [['nina', 'As flores fecharam cedo hoje.'], ['rosa', 'Meu pão também não cresceu.']],
];
const DEPOIS = {
  abel: 'O festival passou, a feira fica. Leva uma maçã, menino. Você está com cara de quem não dormiu.',
  celeste: 'Guardei a máscara de coruja pra você. No ano que vem, quem sabe.',
  rosa: 'Seu pai veio buscar pão antes do sol nascer. Com a bota suja de mato. Desde quando ferreiro anda no mato?',
  hugo: 'Sem festival, a caneca demora mais pra esvaziar. O povo fala baixo quando a névoa chega perto.',
  tomas: 'Quando eu era moço, um homem respondeu pra névoa. Achou que era a irmã. A casa dele está vazia até hoje.',
  ilda: 'Os patos não chegam mais perto da cerca. Bicho sabe das coisas, Kael.',
  nina: 'Sua mãe comprava flores comigo toda semana. Nunca me disse pra quem eram.',
  pipo: 'Vocês entraram na floresta? De verdade? Me leva da próxima vez!',
  lia: 'O Pipo não dorme mais de janela aberta. Não conta que eu contei.',
};
for (const k in VILL) VILL[k].room = 'vila';
for (const k in VILL) { const v = VILL[k]; NPC[k] = { room: 'vila', x: v.x, y: v.y, bx: v.x, img: k, fw: 0, cx: 0, kid: v.kid, ph: Math.random() * 7, talk: () => noAto1() && DEPOIS[k] ? [{ s: k, e: 'neutro', t: DEPOIS[k] }] : v.fala.map(l => ({ ...l, e: 'neutro' })) }; }
let mode = 'title', room = null, fadeA = 1, t0 = 0, sparks = [], dust = [];

// ---------- Roteiro (suposição: avó Maren e pai Doran são os dois NPCs) ----------
const noAto1 = () => !!(flags.prologo || flags.mata); // depois do portão da floresta: o festival acabou
const faseCasa = () => flags.senhor ? 5 : flags.anciao ? 4 : noAto1() ? 3 : flags.guardiao ? 2 : flags.treino ? 1 : 0;
function conversaCasa(quem, falas, curta) { // a conversa inteira uma vez por fase; depois, só um recado
  const chave = 'casa_' + quem, f = faseCasa();
  return flags[chave] === f ? [curta[f]] : [...falas[f], { do: () => { flags[chave] = f; } }];
}
function marenComTrio() {
  const m = (t, e = 'neutro') => ({ s: 'maren', e, t }), k = (t, e = 'neutro') => ({ s: 'kael', e, t }), l = (t, e = 'neutro') => ({ s: 'lira', e, t }), b = (t, e = 'neutro') => ({ s: 'bram', e, t });
  return conversaCasa('vo', [
    [m('Olha só, a casa encheu. Lira, Bram... entrem, mas limpem essas botas.', 'alegre'), b('Dona Maren, esse cheiro é pão de mel?', 'alegre'), m('É o cheiro. O pão é pro festival.'),
      l('A runa do pingente do Kael é igual à da pedra perto da floresta. A senhora sabia?'), m('Sabia. Menina que repara demais acaba achando o que não procurou.'), k('Isso é um sim sobre a pedra, vó?', 'piscando'), m('É um "fiquem do lado de cá da cerca".')],
    [m('Esses joelhos verdes de capim... Andaram brigando nos Campos, não foi?'), b('Treinando, dona Maren! Os Musguitos é que brigaram.', 'alegre'), k('Lutamos juntos, vó. A gente ganhou.', 'alegre'),
      m('Então aprendam cedo: quem volta junto, volta inteiro.'), l('A névoa estava diferente lá fora. Parecia esperar a gente.', 'triste'), m('...Se ela chamar pelo nome de um de vocês, os outros dois respondem. Entenderam?')],
    [m('Deixa eu ver essa sua cara, Kael. Você viu a marca de novo, não viu?', 'surpreso'), k('No Guardião de Musgo, vó. Igualzinha à do pingente.'), l('Ele estava guardando a passagem do rio.'),
      m('Seu avô chamava eles de porteiros. Só abrem caminho pra quem carrega a chave.'), k('O pingente é uma chave?', 'surpreso'), b('Chave de quê? De despensa?'), m('De coisa mais velha que Aurélia. Hoje vocês comem. A resposta pede outra noite.')],
    [m('Folha de samambaia no cabelo. Dos três.', 'triste'), b('A gente pode explicar, dona Maren.'), m('Não precisa. O portão abriu por causa do pingente, não foi?'), k('Você sabia que ele ia abrir.', 'surpreso'),
      m('Sabia que um dia abriria. Rezei pra ser outro dia.'), l('Tem um altar lá dentro, com flores secas. São suas?'), m('Eram da minha filha.', 'triste'), k('Da minha mãe?', 'surpreso'),
      m('Ela levava flores pra quem cuida da mata. Um dia eu conto o resto, Kael. Hoje não me peça.', 'triste')],
    [k('Vó, quando o Ancião dormiu, a gente viu um homem no meio da luz.'), m('Viram, é?', 'surpreso'), l('Ele olhou pra gente como quem agradece.', 'triste'), m('Então descansou um pouco. Muita gente não consegue nem isso.'),
      k('E o nome do vô estava no mapa.'), m('Anselmo.', 'triste'), { s: 'nar', t: 'Ela diz o nome devagar, como quem abre uma gaveta fechada há muito tempo.' }, b('Dona Maren... quer um abraço?', 'triste'), m('Quero, menino. Mas limpa essa mão.', 'alegre')],
    [m('Vocês estão com cheiro de neve.', 'surpreso'), k(flags.ilse ? 'A Ilse conheceu o vô. Ele passou um inverno lá em cima.' : 'O vô subiu a montanha. Ele passou um inverno lá em cima, não foi?'), m('Ele me escreveu naquele inverno inteiro. Procurava um remédio que não existe.', 'triste'), l('Remédio pra quem?'),
      m('Comam antes que esfrie.'), { s: 'nar', t: 'Vó Maren vira o rosto para a janela. Ninguém pergunta de novo.' }],
  ], [m('Fiquem juntos, os três. E limpem as botas.', 'alegre'), m('Quem volta junto, volta inteiro. Não esqueçam.'), m('O pingente fica no pescoço, Kael. Sempre.'), m('Se a névoa chamar um, os outros dois respondem. Prometam.'), m('Anselmo. Agora que eu disse uma vez, não paro de dizer.', 'triste'), m('Eu durmo melhor quando escuto os três na escada.', 'alegre')]);
}
function doranComTrio() {
  const d = (t, e = 'neutro') => ({ s: 'doran', e, t }), k = (t, e = 'neutro') => ({ s: 'kael', e, t }), l = (t, e = 'neutro') => ({ s: 'lira', e, t }), b = (t, e = 'neutro') => ({ s: 'bram', e, t });
  return conversaCasa('pai', [
    [d('Voltaram cedo. O festival acabou ou vocês acabaram com as tortas?', 'alegre'), b('Ainda sobrou torta, seu Doran. Uma.', 'alegre'), l('A gente vai treinar nos Campos do Leste.'),
      d('Nos Campos, pode. Na floresta, não. Os três ouviram.', 'bravo'), k('Ouvimos, pai.')],
    [d('Deixa eu ver essa espada... Marca de casca. Então ela já trabalhou.'), k('Vencemos no capim alto, pai!', 'alegre'), b('Eu segurei os bichos. O Kael bateu. A Lira fez brotar coisa.', 'alegre'),
      d('Escudo na frente, amigo do lado. É assim que se volta pra casa.'), l('A gente volta sempre antes de escurecer.'), d('Se a roda daquele artesão da estrada precisar de ferro, avisem.')],
    [d('Toda a vila está falando que as pedras do rio mudaram de lugar. Foram vocês?', 'surpreso'), k('Foi o Guardião. Depois que a gente venceu.'), d('Um Guardião... com três crianças e uma espada de madeira.'),
      b('E uma machadinha muito boa!', 'bravo'), d('...Seu avô também atravessou aquele rio. Voltou calado por um mês.'), k('Ele achou o que lá?'), d('Pergunte à sua avó. E quando for de novo, me conte antes. Não depois.')],
    [d('A corrente do portão está no chão. Fui eu que forjei aquela corrente.', 'triste'), k('Pai, eu...', 'triste'), d(flags.prometeu ? 'Você prometeu, Kael.' : '"Vou tentar", você disse. Eu devia ter escutado direito.', 'triste'), k('A marca do vô está lá dentro.'),
      d('Eu sei o que está lá dentro. Já perdi gente demais pra aquela névoa.', 'triste'), b('A gente não larga dele, seu Doran. Nunca.'), d('Então não larguem. É só o que eu peço.'), { s: 'nar', t: 'Lira repara nas botas de Doran. Há folhas de samambaia presas na sola.' }],
    [d('A forja apagou ontem à noite. Primeira vez em dez anos.', 'triste'), k('Achei o nome do vô no mapa da floresta.'), d('Onde? Em que parte da mata?', 'surpreso'), k('Com o Ancião. Por quê?'), d('Por nada.'), b('Esse "por nada" foi bem grande.', 'piscando'),
      d('Sua mãe riria de mim agora. Dizia que eu minto igual porta rangendo.', 'alegre'), l('Como ela era, seu Doran?'), d('Helena? Teimosa. Curiosa. Saía sem avisar.', 'alegre'), d('Lembra alguém, Kael?', 'alegre')],
    [d('Neve na bota. Vocês subiram até o pico.', 'surpreso'), k('O vô seguiu pra depois das nuvens.'), d('Ele subiu por causa da sua mãe, Kael.', 'triste'), k('O que ela tinha?', 'triste'), d('Pressa de viver, e pouco tempo. Termine a sua busca. Depois a gente conversa, você e eu.', 'triste')],
  ], [d('Lembrem: Campos, sim. Floresta, não.'), d('Cuidem um do outro. Espada se conserta, gente não.'), d('Antes de atravessar o rio de novo, passem aqui.'), d('Eu devia trancar vocês em casa. Devia.', 'triste'), d('Se forem de novo, levem fogo. A mata de noite não é lugar pra ir sozinho. Eu sei.'), d('A espada aguentou o frio? Traz aqui, que eu confiro o cabo.')]);
}
function talkMaren() {
  if (flags.trio) return marenComTrio();
  if (flags.maren) return [{ s: 'maren', e: 'alegre', t: 'Vai, meu bem. Mostra esse pingente pro seu pai antes de sair.' }];
  return [
    { s: 'maren', e: 'neutro', t: 'Até que enfim, dorminhoco. O sol já passou da janela e você ainda com cara de travesseiro.' },
    { s: 'kael', e: 'piscando', t: 'Eu tava sonhando que derrotava um dragão, vó. Precisava terminar.' },
    { s: 'maren', e: 'neutro', t: 'Hoje é dia de festival, e dez anos é idade de receber isso. Era do seu avô.' },
    { s: 'nar', t: 'Vó Maren entrega a Kael um pingente de ferro, gasto e frio, com uma runa que ele nunca viu.' },
    { s: 'kael', e: 'surpreso', t: 'O pingente do vô? Mas você disse que ele tinha perdido na floresta!' },
    { s: 'maren', e: 'neutro', t: 'Eu disse muita coisa. Quer ouvir a verdade?' },
    { choice: ['Quero!', 'Depois, vó...'], then: [
      [{ s: 'maren', e: 'neutro', t: 'Ele não perdeu nada. A floresta devolveu. Numa noite de névoa, igual à de hoje.' },
       { s: 'kael', e: 'triste', t: '...Isso é uma história de verdade ou uma das suas?' },
       { s: 'maren', e: 'neutro', t: 'Toda história minha é de verdade. Só não são todas desta vida.' }],
      [{ s: 'maren', e: 'surpreso', t: 'Hmpf. Criança com pressa. Tá certo, a história espera. Ela sempre espera.' }],
    ] },
    { s: 'maren', e: 'neutro', t: 'Agora desce. Seu pai separou uma coisa pra você na forja.' },
    { s: 'kael', e: 'alegre', t: 'Tá bom! Valeu, vó!' },
    { do: () => { flags.maren = 1; giveItem('pingente'); toast('Novo item: Pingente de Ferro'); } },
  ];
}
// arcos do trio: cada cena passa uma vez só
function talkDoran() {
  if (flags.anciao && !flags.arcoPai) { flags.arcoPai = 1; setTimeout(autoSalva, 60); return [{ s: 'doran', e: 'bravo', t: 'Você prometeu.' }, { s: 'kael', e: 'triste', t: 'Prometi.' }, { s: 'nar', t: 'Doran fica um bom tempo sem falar. Depois ajoelha e aperta a tira do escudo do filho.' }, { s: 'doran', e: 'triste', t: 'Sua mãe também prometia. E ia do mesmo jeito.' }, { s: 'doran', e: 'neutro', t: 'Não vou pedir outra promessa. Só me avisa antes de ir. Ficar esperando sem saber é o pior.' }, { s: 'kael', e: 'neutro', t: 'Aviso, pai.' }]; }
  if (flags.trio) return doranComTrio();
  if (!flags.maren) return [{ s: 'doran', e: 'neutro', t: 'Bom dia, filho. Sua avó te chamou lá em cima. Vai lá primeiro, que eu termino aqui.' }];
  if (flags.doran) return [{ s: 'doran', e: 'alegre', t: 'Lira e Bram estão te esperando na praça. E nada de entrar na floresta, ouviu?' }];
  return [
    { s: 'doran', e: 'neutro', t: 'Ela te deu o pingente, né? Sabia que hoje era o dia. Ela anda estranha desde que a névoa voltou.' },
    { s: 'kael', e: 'neutro', t: 'Ela disse que a floresta devolveu. Não entendi direito.' },
    { s: 'doran', e: 'triste', t: 'Sua avó e as histórias dela... Sua mãe acreditava em cada uma.' },
    { s: 'kael', e: 'surpreso', t: 'Você quase nunca fala dela.' },
    { s: 'doran', e: 'neutro', t: 'Eu sei, filho. Toma. Fiz ontem à noite.' },
    { s: 'nar', t: 'Kael recebeu uma Espada de Madeira e um Escudo de Tábua.' },
    { s: 'kael', e: 'alegre', t: 'Uma espada de verdade!' },
    { s: 'doran', e: 'neutro', t: 'De madeira. Mas é balanceada como uma de verdade. Escudeiro treina com madeira até merecer ferro.' },
    { s: 'kael', e: 'bravo', t: 'Eu vou merecer. Vou ser o melhor cavaleiro de Aurélia!' },
    { s: 'doran', e: 'neutro', t: 'Então começa merecendo o almoço. Lira e Bram passaram aqui faz um tempo, estão na praça.' },
    { s: 'doran', e: 'bravo', t: 'E Kael... a floresta fica pra outro dia. Promete.' },
    { choice: ['Prometo, pai.', 'Hmm... vou tentar.'], then: [
      [{ do: () => { flags.prometeu = 1; } }, { s: 'doran', e: 'alegre', t: 'Esse é meu garoto. Vai, aproveita o festival.' }],
      [{ s: 'doran', e: 'neutro', t: '"Vou tentar". Igualzinho ao seu avô. Isso é o que me preocupa.' }],
    ] },
    { do: () => { flags.doran = 1; giveItem('espada', 'escudo'); } },
    { s: 'nar', t: 'Equipamento liberado! Abra o inventário (' + tecla('botão da mochila, no alto da tela', 'tecla I') + ') e vá em Equipamentos para vestir a espada e o escudo. Depois use ' + tecla('os botões Espada e Escudo', 'as teclas C (espada) e V (escudo)') + ' para cortar arbustos e se defender.' },
  ];
}
function doorSay() {
  if (!flags.maren || !flags.doran) return [{ s: 'kael', e: 'neutro', t: flags.maren ? 'O pai separou alguma coisa pra mim na forja. Melhor ver antes de sair.' : 'A vó tava me chamando lá em cima. Melhor ir ver primeiro.' }];
  return [];
}
function talkTrio(who) {
  const first = who === 'lira'
    ? [{ s: 'lira', e: 'alegre', t: 'Kael! Achei que você ia dormir até o festival acabar.' }, { s: 'bram', e: 'bravo', t: 'A gente tá esperando faz uma eternidade! Já comi dois espetinhos de maçã de tanto esperar.' }]
    : [{ s: 'bram', e: 'bravo', t: 'Finalmente! A gente tá esperando faz uma eternidade! Já comi dois espetinhos de maçã.' }];
  return [...first,
    { s: 'lira', e: 'piscando', t: 'Foi um espetinho e meio. O meio ele roubou de mim.' },
    ...(flags.pao ? [{ s: 'kael', e: 'alegre', t: 'Toma, Bram. Guardei um pão de mel da vó pra você.' }, { s: 'bram', e: 'alegre', t: 'Você é um herói de verdade, Kael. Um herói!' }] : []),
    { s: 'kael', e: 'alegre', t: 'Desculpa! A vó me deu uma coisa... olha só.' },
    { s: 'nar', t: 'Kael mostra o pingente de ferro. Por um instante, a runa parece brilhar sozinha, mesmo na sombra.' },
    { s: 'lira', e: 'surpreso', t: 'Kael... essa runa. Tem uma igualzinha na pedra velha, lá na cerca da floresta.' },
    { s: 'bram', e: 'alegre', t: 'Então tá decidido! Depois do festival a gente vai lá ver!' },
    { s: 'kael', e: 'neutro', t: 'Eu prometi pro meu pai que não ia entrar na floresta hoje...' },
    { s: 'lira', e: 'neutro', t: 'Ninguém falou em entrar. Só olhar a pedra. Da beirada.' },
    { s: 'bram', e: 'alegre', t: 'Da beiradinha. Palavra de bárbaro.' },
    { choice: ['Tá bom, só da beirada.', 'Primeiro o festival!'], then: [
      [{ s: 'lira', e: 'alegre', t: 'Eu sabia. Você nunca resiste a um mistério.' }],
      [{ s: 'bram', e: 'alegre', t: 'Isso! Primeiro a torta de abóbora. Depois o mistério.' }, { s: 'lira', e: 'piscando', t: 'Depois. Mas hoje.' }],
    ] },
    { s: 'nar', t: 'Além das últimas árvores, a névoa se move devagar. Contra o vento.' },
    { s: 'lira', e: 'triste', t: '...Vocês viram isso?' },
    { s: 'bram', e: 'neutro', t: 'Deve ser só o vento. Ei... antes da beirada, que tal um treino? Meu pai disse que tem Musguito no capim alto dos Campos do Leste.' },
    { s: 'lira', e: 'alegre', t: 'Bom pra testar meus feitiços novos. E a gente pode tentar aquela técnica juntos, Kael.' },
    { s: 'kael', e: 'alegre', t: 'Vamos! A espada de madeira tá doida pra ser usada.' },
    { do: () => { joinParty(); } },
    { s: 'nar', t: 'Lira e Bram entraram no grupo! Siga pela estrada a leste da vila.' },
  ];
}

// ---------- HUD ----------
// ---------- Missões: a tela mostra só o que está em aberto; o que já foi feito fica no Diário ----------
const noElias = () => [NPC.elias.x, NPC.elias.y, 'vila'];
const noNPC = k => () => [NPC[k].x, NPC[k].y, NPC[k].room];
const MISSOES = [ // principais, em ordem: a primeira ainda não feita é a que aparece. alvo = para onde o guia aponta
  { id: 'vo', t: 'Fale com a Vó Maren', ok: () => flags.maren, alvo: noNPC('maren') },
  { id: 'pai', t: 'Desça e fale com seu pai na forja', ok: () => flags.doran, alvo: noNPC('doran') },
  { id: 'trio', t: () => flags.vila ? 'Encontre Lira e Bram na praça' : 'Saia pela porta: Lira e Bram esperam na praça', fim: 'Encontre Lira e Bram na praça', ok: () => flags.trio, alvo: noNPC('lira') },
  { id: 'treino', t: 'Treine com Lira e Bram nos Campos do Leste', ok: () => flags.treino, alvo: () => [2190, 505, 'vila'] },
  { id: 'carroca', t: 'Fale com o homem da carroça, na estrada', ok: () => flags.elias || flags.loja, alvo: noElias },
  { id: 'madeira', t: () => `Leve 2 madeiras ao Elias, na estrada (${Math.min(2, MAT.madeira || 0)}/2)`, fim: 'Levar 2 madeiras ao Elias', ok: () => flags.loja, alvo: () => (MAT.madeira || 0) >= 2 ? noElias() : [2190, 505, 'vila'] },
  { id: 'oficina', t: 'Visite a Oficina do Elias, na praça', ok: () => flags.oficina, alvo: noElias },
  { id: 'ponte', t: 'Siga a estrada até a ponte do rio Claro', ok: () => flags.viuGuardiao || flags.guardiao, alvo: () => [2500, 478, 'vila'] },
  { id: 'guardiao', t: 'Enfrente o Guardião de Musgo na ponte', ok: () => flags.guardiao, alvo: () => [2530, 478, 'vila'] },
  { id: 'runa', t: 'Mostre a runa ao Elias, na Oficina', ok: () => flags.runaVista, alvo: noElias },
  { id: 'mata', t: 'Entre na floresta pelo portão ao sul da praça', ok: () => flags.mata, alvo: () => [882, 736, 'vila'] },
  { id: 'anciao', t: 'Descubra o que a floresta guarda', ok: () => flags.anciao, alvo: () => [ANC[0] - 30, ANC[1] + 8, 'mata'] },
  { id: 'monte', t: 'Suba a montanha pelo leste da floresta', ok: () => flags.monte, alvo: () => [1060, 1044, 'mata'] },
  { id: 'senhor', t: 'Encontre quem vigia o alto do pico', ok: () => flags.senhor, alvo: () => [PICO[0] - 30, PICO[1] + 20, 'monte'] },
  { id: 'rio', t: 'Atravesse o rio Claro', ok: () => flags.travessia, alvo: () => [2645, 478, 'vila'] },
  { id: 'colinas', t: 'Veja aonde leva a estrada das colinas', ok: () => flags.colinas, alvo: () => [VW - 30, 477, 'vila'] },
];
// missões de morador entram em PEDIDOS; aqui ficam as que contam sozinhas. xp: experiência ao concluir
const vitorias = () => Math.min(3, flags.wins || 0);
const SECUNDARIAS = [
  { id: 'pao', ativa: () => !flags.trio || flags.pao, t: () => flags.pao ? 'Leve o pão de mel para o Bram' : 'Pegue o pão de mel na cozinha', fim: 'Levar o pão de mel para o Bram', xp: 10, ok: () => flags.pao && flags.trio },
  { id: 'capim', ativa: () => flags.trio, t: () => `Vença 3 batalhas no capim alto (${vitorias()}/3)`, fim: 'Vencer 3 batalhas no capim alto', xp: 30, ok: () => flags.trio && vitorias() >= 3 },
  { id: 'ilseflor', ativa: () => flags.ilse, t: () => `Leve 2 flores-de-neve à Ilse, na montanha (${Math.min(2, MAT.edelvais || 0)}/2)`, fim: 'Levar 2 flores-de-neve à Ilse', xp: 300, ok: () => flags.ilseFlor },
];
const principal = () => MISSOES.find(m => !m.ok());
// ainda dá para fazer (o pão do Bram se perde quando o trio sai sem ele); no Diário aparece como "..."
const porFazer = m => !flags.feitas?.includes(m.id) && !(m.id === 'pao' && flags.trio && !flags.pao);
const textoM = m => typeof m.t === 'function' ? m.t() : m.t;
function atualizaMissoes() {
  if (P.room === 'vila' && flags.guardiao && P.x > 2620) flags.travessia = 1;
  if (flags.travessia && P.room === 'vila' && P.x > VW - 40) flags.colinas = 1;
  const feitas = [...MISSOES, ...SECUNDARIAS].filter(m => m.ok()).map(m => m.id);
  if (!flags.feitas) flags.feitas = feitas; // jogo recém-carregado: anota sem avisar
  else { const novas = feitas.filter(id => !flags.feitas.includes(id)); if (novas.length) { flags.feitas.push(...novas); const xp = SECUNDARIAS.reduce((s, m) => s + (novas.includes(m.id) && m.xp || 0), 0), ups = []; if (xp) { ganhaExp(xp, ups); updParty(); } setTimeout(() => { toast(xp ? `Missão concluída: +${xp} EXP` : 'Missão concluída · anotada no Diário'); if (ups.length) sfx('lvl'); }, 2000); } }
  const m = principal(), t = m ? textoM(m) : '', sds = SECUNDARIAS.filter(q => q.ativa() && !q.ok()), sd = sds.find(q => q.aqui?.()) || sds.at(-1), ts = sd ? sd.t() : '';
  if (IDIOMA.pt($('qtx')) !== t) setQuest(t);
  if (IDIOMA.pt($('qsd')) !== ts) setSide(ts);
  $('qtx').parentElement.style.display = t ? '' : 'none'; $('qsdr').style.display = ts ? '' : 'none'; $('quest').style.display = t || ts ? '' : 'none';
}
// Guia: vaga-lumes que de tempos em tempos saem do Kael na direção do próximo ponto da missão principal
function alvoGuia() {
  const m = principal(); if (!m?.alvo) return null; const [x, y, sala] = m.alvo();
  if (sala === P.room) return { x, y, final: true };
  const longe = sala === 'monte' ? 'mata' : sala, prox = P.room === 'monte' ? 'mata' : P.room === 'mata' ? (sala === 'monte' ? 'monte' : 'vila') : P.room === 'vila' ? (longe === 'mata' ? 'mata' : 'baixo') : P.room === 'baixo' ? (longe === 'mata' ? 'vila' : sala) : 'baixo', ex = room.exits.find(e => e.to === prox); // cima <-> baixo <-> vila
  return ex ? { x: ex.r[0] + ex.r[2] / 2, y: ex.r[1] + ex.r[3] / 2, final: false } : null;
}
function desenhaGuia(x) {
  if (mode !== 'play' || BT) return; const a = alvoGuia(); if (!a) return;
  const dx = a.x - P.x, dy = a.y - P.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, fase = t0 % 5 / 3; // 3 s de voo, 2 s de pausa
  x.save(); x.globalCompositeOperation = 'lighter';
  if (d > 46 && fase < 1) for (let i = 0; i < 5; i++) {
    const f = fase * 1.35 - i * .08; if (f <= 0 || f >= 1) continue; const r = 14 + f * Math.min(70, d - 20), lado = Math.sin(t0 * 3 + i * 2.1) * (3 + i);
    const X = P.x + ux * r - uy * lado, Y = P.y - 12 + uy * r + ux * lado, al = Math.sin(f * Math.PI);
    glow(x, X, Y, 7, '255,214,130', .38 * al); R(x, `rgba(255,240,190,${.9 * al})`, Math.round(X), Math.round(Y), 1, 1);
  }
  if (a.final) { const Y = a.y - 46 + Math.sin(t0 * 2) * 2, b = .45 + .35 * Math.sin(t0 * 3); glow(x, a.x, Y, 8, '255,214,130', .3 * b); R(x, `rgba(255,236,180,${b})`, a.x - 2, Y, 5, 1); R(x, `rgba(255,236,180,${b})`, a.x, Y - 2, 1, 5); }
  x.restore();
  // seta ao lado do Kael e losango sobre o destino, sempre à vista
  const pulso = Math.sin(t0 * 5) * 2, forma = (X, Y, ang, pts) => { x.save(); x.translate(X, Y); x.rotate(ang); x.beginPath(); pts.forEach(([px, py], i) => x[i ? 'lineTo' : 'moveTo'](px, py)); x.closePath(); x.lineWidth = 2; x.lineJoin = 'round'; x.strokeStyle = '#2a1808'; x.stroke(); x.fillStyle = '#ffd35c'; x.fill(); x.restore(); };
  if (d > 60) forma(P.x + ux * (27 + pulso), P.y - 14 + uy * (24 + pulso), Math.atan2(uy, ux), [[5, 0], [-3, -4.5], [-1, 0], [-3, 4.5]]);
  if (a.final && d > 30) forma(a.x, a.y - 52 + pulso, 0, [[0, 6], [-4.5, 0], [0, -4], [4.5, 0]]);
}
function setSide(t) { $('qsd').textContent = t; $('qsdr').style.display = t ? '' : 'none'; }
function setQuest(t) { const q = $('quest'); $('qtx').textContent = t; q.classList.remove('new'); void q.offsetWidth; q.classList.add('new'); abreMissoes(1, 6000); }
let missoesT = 0; // no toque o painel fica recolhido: abre com um toque ou quando chega missão nova
function abreMissoes(abre, ms) { clearTimeout(missoesT); $('quest').classList.toggle('abre', !!abre); if (abre && ms) missoesT = setTimeout(() => abreMissoes(0), ms); }
$('quest').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); abreMissoes(!$('quest').classList.contains('abre'), 8000); });
function setRoom(id, at, face) {
  if (falta_(id)) return carrega(id).then(() => setRoom(id, at, face), semRede);
  if (id === 'monte' && at && at[1] > ENCOSTA.y - 54 && at[1] < ENCOSTA.y + 6 && Math.abs(at[0] - ENCOSTA.x) > ENCOSTA.vao - 8) at = [at[0], ENCOSTA.y + 12]; // jogo salvo de antes da encosta
  if (id === 'monte' && at && at[0] < MACICO.x + 48 && at[1] > ENCOSTA.y - 6 && at[1] < MACICO.y + 6) at = [Math.max(at[0], 160), 530]; // e de antes do maciço da caverna
  if (AREAS[id] !== AREAS[P.room]) FAUNA.length = 0;
  room = rooms[id]; P.room = id; if (AREAS[id]) arrumaRota(id); if (id === 'vila') arrumaMundo(); if (at) { P.x = at[0]; P.y = at[1]; } if (face) { P.dir = face === 'left' ? 'side' : face; P.flip = face === 'left'; P.dg = 0; }
  if (AREAS[id]) solta();
  $('locf').textContent = AREAS[id] ? room.titulo : room.nome; $('loc').querySelector('b').textContent = AREAS[id] ? room.nome : room.titulo || 'Casa de Kael'; rotuloAto(); if (id === 'vila' && noAto1()) $('locf').textContent = 'Praça de Aurélia'; resize();
  if (!room.bgUrl) { const [c, x] = mk(room.bg.width, room.bg.height); x.drawImage(room.bg, 0, 0); room.bgUrl = c.toDataURL('image/jpeg', .72); }
  $('pfbg').style.backgroundImage = 'url(' + room.bgUrl + ')';
}
// jogo salvo ou chegada em cima de uma base sólida: anda até o ponto livre mais perto
function solta() { if (!hit(P.x, P.y)) return; for (let d = 6; d < 90; d += 6) for (let a = 0; a < 6.28; a += .4) { const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (!hit(x, y)) { P.x = x; P.y = y; return; } } }
// espera o jogo estar solto (sem luta, conversa, pausa ou troca de sala) para abrir uma cena
function quandoLivre(ms, f) { setTimeout(() => mode === 'play' && !BT && !paused ? f() : quandoLivre(300, f), ms); }
function changeRoom(ex) {
  if (ex.to === 'monte' && !flags.monte) quandoLivre(1100, () => startDialog([{ s: 'lira', e: 'surpreso', t: 'Que frio! A trilha sobe até sumir nas nuvens.' }, { s: 'bram', e: 'neutro', t: 'Minha pele de lobo finalmente vai servir pra alguma coisa.' }, { s: 'kael', e: 'neutro', t: 'O mapa do vô aponta lá pro alto. Vamos.' }, { s: 'kael', e: 'triste', t: 'Eu prometi pro meu pai que não ia na floresta. Agora tô subindo uma montanha.' }, { s: 'lira', e: 'neutro', t: 'Você quer voltar?' }, { s: 'kael', e: 'neutro', t: 'Quero. E quero saber do vô. Os dois ao mesmo tempo.' }, { s: 'bram', e: 'neutro', t: 'Então sobe agora e pede desculpa depois. Com pão de mel.' }]));
  if (ex.to === 'mata' && !noAto1()) return cenaPortao(ex);
  if (ex.to === 'mata' && !flags.mata) quandoLivre(1100, () => startDialog([{ s: 'lira', e: 'surpreso', t: 'Escutem. Não tem um passarinho cantando.' }, { do: () => nevoa() }, { s: 'bram', e: 'surpreso', t: '...Alguém falou meu nome.' }, { s: 'kael', e: 'neutro', t: 'Bram.' }, { s: 'lira', e: 'neutro', t: 'Bram.' }, { s: 'bram', e: 'alegre', t: 'Certo. Foram vocês. Melhor assim.' }, { s: 'nar', t: 'Nenhum dos dois tinha falado antes.' }, { s: 'lira', e: 'triste', t: 'Bram... a voz. Ela falou do jeito que a sua mãe fala?' }, { s: 'bram', e: 'surpreso', t: 'Falou. Como você sabe?' }, { s: 'lira', e: 'triste', t: '...Chute. Vamos andando.' }]));
  mode = 'fade'; $('fade').classList.remove('hide'); troca(1);
  setTimeout(async () => { try { await esperaRegiao(ex.to); } catch (e) { return semRede(); } setRoom(ex.to, ex.at, ex.face); espalha(); setTimeout(() => { $('fade').classList.add('hide'); troca(0); mode = 'play'; autoSalva();
    if (ex.to === 'vila' && !flags.vila) { flags.vila = 1; setTimeout(() => startDialog([{ s: 'kael', e: 'alegre', t: 'Uau... a praça tá toda enfeitada pro festival!' }, { s: 'kael', e: 'neutro', t: 'Lira e Bram devem estar perto da fonte.' }]), 450); }
  }, 120); }, 350);
}

// ---------- Diálogo ----------
let D = null; // {q: fila, cur, shown, done, choice, sel}
// a névoa chama: sussurro e tela mais escura. Com número, passa sozinho; com true fica até nevoa(false) ou o fim da conversa
function nevoa(quanto = 3200) {
  const n = $('nevoa'); clearTimeout(nevoa.t); n.classList.toggle('on', !!quanto);
  if (quanto) sfx('sussurro');
  if (quanto > 1) nevoa.t = setTimeout(() => n.classList.remove('on'), quanto);
}
function startDialog(lines) { D = { q: lines.slice(), cur: null }; mode = 'dlg'; document.body.classList.add('talk'); $('prompt').style.display = 'none'; nextLine(); }
// Ilustração de cena atrás da caixa de fala.
const CENAS_ARTE = { portao: '50% 35%', anciao: '50% 92%', mapa: '50% 50%', sonho: '50% 30%' }; // nome: enquadramento quando a tela é mais larga que o desenho
const cena = id => ({ do: () => { const el = $('cena'); if (id && !CENAS_ARTE[id]) return; if (id) { el.style.backgroundImage = `url(titulo/${id === 'mapa' || id === 'sonho' ? '' : 'cena_'}${id}.jpg)`; el.style.backgroundPosition = CENAS_ARTE[id]; } el.classList.toggle('on', !!id); document.body.classList.toggle('ilustra', !!id); } });
function nextLine() {
  const L = D.q.shift();
  if (!L) { D = null; $('nevoa').classList.remove('on'); document.body.classList.remove('talk', 'cenaAlta'); if (mode === 'dlg') mode = BT ? 'battle' : 'play'; $('dlg').style.display = 'none'; $('ch').style.display = 'none'; return; }
  if (L.do) { L.do(); return nextLine(); }
  if (L.choice) { return showChoice(L); }
  D.cur = { ...L, t: IDIOMA.amarra(TR(L.t)) }; D.shown = 0; D.done = false;
  const box = $('dlg'); box.style.display = 'block';
  const who = L.s === 'nar' ? null : L.s, pf = $('pf'), img = $('pimg2');
  const face = who && !CAST[who].pixel; // figurantes: só nome e fala, sem retrato
  pf.style.display = face ? 'block' : 'none';
  box.style.paddingLeft = face ? '92px' : L.ic ? '62px' : '16px';
  let fig = $('dfig'); if (!fig) { fig = document.createElement('img'); fig.id = 'dfig'; fig.alt = ''; fig.style.cssText = 'position:absolute;left:10px;top:50%;width:44px;height:44px;transform:translateY(-50%)'; box.appendChild(fig); }
  fig.style.display = L.ic ? 'block' : 'none'; if (L.ic) fig.src = icone(L.ic);
  $('nmtag').style.display = who ? 'block' : 'none'; $('nmtag').style.left = face ? '82px' : '12px';
  $('txt').style.fontStyle = who ? 'normal' : 'italic';
  if (who) {
    $('nmtag').textContent = CAST[who].nome;
    img.src = portraitSrc(who, L.e || 'neutro'); img.className = CAST[who].pixel ? 'px' : '';
    pf.className = ''; void pf.offsetWidth; pf.className = L.e || 'neutro';
  }
  $('txt').textContent = ''; $('more').style.display = 'none';
}
function showChoice(L) {
  const ch = $('ch'); ch.innerHTML = L.choice.map((c, i) => `<button data-i="${i}">${c}</button>`).join('');
  ch.style.display = 'flex'; D.choice = L; D.sel = 0; markSel(); document.body.classList.add('choose');
  const dl = $('dlg'), uw = $('ui').clientWidth || innerWidth; if (getComputedStyle(dl).display !== 'none') { ch.style.right = Math.round((uw - dl.offsetWidth) / 2) + 'px'; ch.style.bottom = (6 + dl.offsetHeight + 3) + 'px'; } else { ch.style.right = '50%'; ch.style.transform = 'translateX(50%)'; ch.style.bottom = '40%'; }
  [...ch.children].forEach(b => b.onpointerdown = e => { e.stopPropagation(); D.sel = +b.dataset.i; markSel(); pickChoice(); });
}
function markSel() { [...$('ch').children].forEach((b, i) => b.classList.toggle('on', i === D.sel)); }
function pickChoice() { const L = D.choice; D.choice = null; document.body.classList.remove('choose'); $('ch').style.display = 'none'; D.q.unshift(...L.then[D.sel]); nextLine(); }
function advance() {
  if (!D) return;
  if (D.choice) return pickChoice();
  if (!D.done) { D.shown = D.cur.t.length; D.done = true; $('txt').textContent = D.cur.t; $('more').style.display = 'block'; return; }
  nextLine();
}
function tickDialog(dt) {
  if (!D || !D.cur || D.done || D.choice) return;
  const before = D.shown | 0;
  D.shown = Math.min(D.cur.t.length, D.shown + dt * (keys.b || btnB ? Math.max(120, VEL_TEXTO[CONF.vel]) : VEL_TEXTO[CONF.vel]));
  const n = D.shown | 0;
  if (n !== before) { $('txt').textContent = D.cur.t.slice(0, n); if (n % 3 === 0) blip(D.cur.s); }
  if (n >= D.cur.t.length) { D.done = true; $('more').style.display = 'block'; }
}

// ---------- Som (bipes do texto) ----------
let AC = null;
function blip(who) {
  if (!AC) return; const o = AC.createOscillator(), gn = AC.createGain();
  o.type = 'square'; o.frequency.value = { kael: 520, maren: 380, doran: 220, nar: 300, lira: 640, bram: 170, ...VOZ }[who] || 400;
  gn.gain.setValueAtTime(.025, AC.currentTime); gn.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + .05);
  o.connect(gn).connect(AC.destination); o.start(); o.stop(AC.currentTime + .06);
}

// ---------- Entrada ----------
const keys = {}; let stick = { x: 0, y: 0 }, btnB = false, alwaysRun = localStorage.getItem('correrSempre') !== '0'; // ligado de fábrica; só a pausa desliga (Igor, 25/12)
const running = () => alwaysRun !== !!(keys.b || btnB);
const KM = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ShiftLeft: 'b', ShiftRight: 'b', KeyX: 'b' };
addEventListener('keydown', e => {
  if (CF) return teclaCF(e);
  if (SV) return teclaSaves(e);
  if ($('equip').classList.contains('on')) return teclaInv(e);
  if ($('loja').classList.contains('on')) return teclaLoja(e);
  if ($('mapa').classList.contains('on')) return teclaMapa(e);
  if (e.code === 'KeyM' && !e.repeat) { e.preventDefault(); return abreMapa(); }
  if (e.code === 'KeyI' && !e.repeat) { e.preventDefault(); return atalhoInv(); }
  if (numAba(e) >= 0 && !e.repeat && mode === 'play' && !BT && !paused) { e.preventDefault(); invAba = ABAS[numAba(e)][0]; diario = null; return atalhoInv(); }
  if (mode === 'title' && opcoesTitulo().length && ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) { const n = opcoesTitulo().length; e.preventDefault(); tituloSel = (tituloSel + (e.code === 'ArrowUp' || e.code === 'KeyW' ? n - 1 : 1)) % n; if (n > 1) sfx('tick'); return desenhaTitulo(); }
  if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { e.preventDefault(); return togglePause(); }
  if (paused) { if (['ArrowUp','ArrowDown','KeyW','KeyS'].includes(e.code)) { e.preventDefault(); pauseMove(e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : -1); } else if (['Space','Enter','KeyE','KeyZ'].includes(e.code)) { e.preventDefault(); pauseDo(pauseBtns()[pSel].dataset.a); } return; }
  if (mode === 'battle') { if (battleKey(e)) e.preventDefault(); return; }
  if (e.code === 'KeyC' && !e.repeat) { e.preventDefault(); return fieldSlash(); }
  if (e.code === 'KeyV') { e.preventDefault(); FA.guard = !!EQ.kael.escudo; return; }
  if (KM[e.code]) { keys[KM[e.code]] = 1; e.preventDefault(); }
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE' || e.code === 'KeyZ') { e.preventDefault(); if (!e.repeat) pressA(); }
  if (D && D.choice && (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'KeyW' || e.code === 'KeyS')) { const n = D.choice.choice.length; D.sel = (D.sel + (e.code === 'ArrowDown' || e.code === 'KeyS' ? 1 : n - 1)) % n; markSel(); }
  if (e.code === 'KeyR' && !e.repeat) toggleRun();
});
addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; if (e.code === 'KeyV') FA.guard = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; btnB = false; FA.guard = false; }); // trocou de janela: o navegador não avisa que a tecla soltou
function pressA() {
  if (paused) return;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (mode === 'title') { const o = opcoesTitulo(); return SV || CF ? undefined : o.length ? o[tituloSel][1]() : abreTitulo(); }
  if (mode === 'end') return;
  if (mode === 'dlg') return advance();
  if (mode === 'battle') return BT && battleA();
  if (mode === 'play' && target) {
    if (target.door) return startDialog(doorSay());
    if (target.npc) { P.dg = 0; const dx = target.npc.x - P.x, dy = target.npc.y - P.y; if (Math.abs(dx) > Math.abs(dy)) { P.dir = 'side'; P.flip = dx < 0; } else P.dir = dy > 0 ? 'down' : 'up'; }
    startDialog(target.npc ? target.npc.talk() : target.say());
  }
}
// pausa e tela cheia
let paused = false, pSel = 0;
const pauseBtns = () => [...$('pause').querySelectorAll('button')].filter(b => b.style.display !== 'none');
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function goFull() { const d = document.documentElement; try { const r = (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d, { navigationUI: 'hide' }); r?.catch?.(() => {}); } catch (e) {} }
function exitFull() { try { const r = (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); r?.catch?.(() => {}); } catch (e) {} }
function pauseLabels() { let e = ''; try { e = localStorage.getItem('kael_erro') || ''; } catch (x) {} $('erro').textContent = e ? 'Último erro: ' + e : ''; const b = pauseBtns(); const q = a => $('pause').querySelector(`[data-a="${a}"]`); q('full').textContent = isFull() ? (window.AppAndroid ? 'Sair do jogo' : 'Sair da tela cheia') : 'Entrar em tela cheia'; }
function pauseMove(d) { const b = pauseBtns(); pSel = (pSel + d + b.length) % b.length; b.forEach((x, i) => x.classList.toggle('on', i === pSel)); }
function togglePause(force) {
  if (mode === 'title' || mode === 'end') return;
  paused = force !== undefined ? force : !paused; if (!paused) { invDireto = false; $('equip').classList.remove('on'); $('loja').classList.remove('on'); $('mapa').classList.remove('on'); if (SV) fechaSaves(); if (CF) fechaCF(); }
  document.body.classList.toggle('paused', paused); $('pause').classList.toggle('on', paused);
  if (paused) { stick = { x: 0, y: 0 }; for (const k in keys) keys[k] = 0; pSel = 0; pauseMove(0); pauseLabels(); }
}
function pauseDo(a) {
  if (a === 'cont') togglePause(false);
  else if (a === 'full') { isFull() ? exitFull() : goFull(); setTimeout(pauseLabels, 300); }
  else if (a === 'conf') abreConf();
  else if (a === 'equip') openEquip();
  else if (a === 'mapa') { togglePause(false); abreMapa(); MAPA.direto = true; }
  else if (a === 'salvar' || a === 'carregar') abreSaves(a);
  else if (a === 'hora') { passaTempo(180); }
  else if (a === 'reset') confirmaReset();
}
function confirmaReset() { // volta à tela inicial, salvando no automático. Dois toques: um só não tira ninguém do jogo
  const b = document.querySelector('#pause [data-a=reset]');
  if (b.dataset.certeza) { autoSalva(); return location.reload(); }
  const antes = IDIOMA.pt(b); b.dataset.certeza = 1; b.textContent = BT ? 'De novo para sair da batalha' : 'De novo para confirmar';
  setTimeout(() => { delete b.dataset.certeza; b.textContent = antes; }, 3000);
}
$('bPause').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); togglePause(); });
$('bInv').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); atalhoInv(); });
$('pause').addEventListener('pointerdown', e => { e.stopPropagation(); const b = e.target.closest('button'); if (!b) return; e.preventDefault(); pSel = pauseBtns().indexOf(b); pauseMove(0); pauseDo(b.dataset.a); });
document.addEventListener('fullscreenchange', () => { pauseLabels(); setTimeout(resize, 120); });
document.addEventListener('webkitfullscreenchange', () => { pauseLabels(); setTimeout(resize, 120); });
// toque
const tc = $('tc'), sz = $('stickzone'), st = $('stick'), kn = $('knob');
let sid = null, sx = 0, sy = 0;
function placeStick(x, y) { st.style.left = x + 'px'; st.style.top = y + 'px'; }
function homeStick() { { const x = Math.max(90, innerWidth * .13); placeStick(CONF.canhoto ? innerWidth - x : x, innerHeight - 100); }; kn.style.transform = ''; st.classList.remove('act'); }
// avisos de botão seguem o aparelho: no PC mostram a tecla, no toque mostram A e B. Troca na hora se a pessoa mudar de um para o outro.
let KB = null, PAD = false;
const tecla = (toque, pc) => PAD ? noControle(pc) : KB ? pc : toque;
function setInput(kb, pad = false) {
  if (KB === kb && PAD === pad) return; KB = kb; PAD = pad;
  document.body.classList.toggle('kb', kb); document.body.classList.toggle('pad', pad); tc.classList.toggle('on', !kb);
  $('prompt').querySelector('i').textContent = tecla('A', 'Espaço'); $('bPause').title = 'Pausa (Esc)'; rotulos();
}
addEventListener('touchstart', () => setInput(false), { passive: true, capture: true });
addEventListener('keydown', e => { if (e.isTrusted) setInput(true); }, { capture: true }); // as teclas criadas pelo controle não contam
setInput(!matchMedia('(pointer:coarse)').matches);
sz.addEventListener('pointerdown', e => {
  if (mode === 'title') { if (!opcoesTitulo().length) pressA(); return; }
  if (mode === 'dlg' && !D?.choice) { advance(); return; }
  sid = e.pointerId; sx = e.clientX; sy = e.clientY; placeStick(sx, sy); st.classList.add('act'); sz.setPointerCapture(sid);
});
sz.addEventListener('pointermove', e => {
  if (e.pointerId !== sid) return;
  let dx = e.clientX - sx, dy = e.clientY - sy; const m = Math.hypot(dx, dy), M = 48;
  if (m > M) { dx *= M / m; dy *= M / m; }
  kn.style.transform = `translate(${dx}px,${dy}px)`; stick = { x: dx / M, y: dy / M };
  if (D && D.choice) { const n = D.choice.choice.length; if (Math.abs(stick.y) > .55 && !stick.lock) { D.sel = (D.sel + (stick.y > 0 ? 1 : n - 1)) % n; markSel(); stick.lock = 1; } else if (Math.abs(stick.y) <= .55) stick.lock = 0; }
});
const endStick = e => { if (e.pointerId !== sid) return; sid = null; stick = { x: 0, y: 0 }; kn.style.transform = ''; st.classList.remove('act'); }; // o direcional fica onde o dedo o deixou
sz.addEventListener('pointerup', endStick); sz.addEventListener('pointercancel', endStick);
function toggleRun() { alwaysRun = !alwaysRun; localStorage.setItem('correrSempre', alwaysRun ? '1' : '0'); const b = $('bRun'); b.classList.toggle('on', alwaysRun); b.querySelector('span').textContent = alwaysRun ? 'ligado' : 'desligado'; $('bB').querySelector('small').textContent = alwaysRun ? 'Andar' : 'Correr'; }
$('equip').addEventListener('pointerdown', equipClick);
$('loja').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const t = e.target.closest('button'); if (!t) return; if (t.dataset.x) fechaLoja(); else if (t.dataset.r) { lojaSel = +t.dataset.r; sfx('tick'); renderLoja(); } else if (t.dataset.ok) fazReceita(); });
$('bX').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); $('bX').classList.add('dn'); fieldSlash(); });
$('bX').addEventListener('pointerup', () => $('bX').classList.remove('dn'));
$('bY').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); $('bY').classList.add('dn'); FA.guard = !!EQ.kael.escudo; });
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('bY').addEventListener(ev, () => { $('bY').classList.remove('dn'); FA.guard = false; });
$('bRun').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); toggleRun(); });
if (alwaysRun) { alwaysRun = false; toggleRun(); }
for (const [id, fn] of [['bA', () => pressA()], ['bB', () => { if (mode === 'battle') return BT && battleB(); btnB = true; }]]) {
  const b = $(id);
  b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('dn'); fn(); });
  const up = () => { b.classList.remove('dn'); if (id === 'bB') btnB = false; };
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
}
// toque na tela (fora dos controles) também avança diálogo e começa
for (const id of ['wrap', 'dlg']) $(id).addEventListener('pointerdown', () => { if ((mode === 'title' && !opcoesTitulo().length) || (mode === 'dlg' && !D?.choice)) pressA(); });
// sem o A na luta em toque, o combo sai com um toque em qualquer ponto da tela (inclusive sobre os painéis)
addEventListener('pointerdown', () => { if (mode === 'battle' && BT && (BT.comboWin || BT.state === 'end')) battleA(); }, true);

// ---------- Movimento e colisão ----------
function hit(x, y) {
  if (room.mata && !naTrilha(x, y, FOLGA)) return true; // além disso é mata fechada ou penhasco; perto, quem segura é a base de cada peça
  const fr = room.floorRect; const hw = room.outdoor ? 3.5 : 4.5;
  if (x - hw < fr[0] || x + hw > fr[0] + fr[2] || y - 3 < fr[1] || y > fr[1] + fr[3]) return true;
  const ins = room.outdoor ? 1 : 0;
  for (const s of room.solid) { const iy = ins ? Math.min(6, s[3] * .3) : 0, ix = ins ? Math.min(3, s[2] * .15) : 0; if (x + hw > s[0] + ix && x - hw < s[0] + s[2] - ix && y > s[1] + iy && y - 3 < s[1] + s[3]) return true; }
  for (const e of room.solidE || []) if (((x - e[0]) / e[2]) ** 2 + ((y - e[1]) / e[3]) ** 2 < 1) return true;
  // quem já está por cima do Kael não segura o passo: senão um morador parado em cima dele o prendia de vez
  const perto = (o, w, h, X, Y) => Math.abs(o.x - X) < w && Y > o.y - h && Y - 3 < o.y + 1;
  for (const k in NPC) { const n = NPC[k]; if (n.room === P.room && !n.hidden && perto(n, 9, 5, x, y) && !perto(n, 9, 5, P.x, P.y)) return true; }
  if (P.room === 'vila') for (const a of AG) if (!a.hidden && perto(a, 7, 4, x, y) && !perto(a, 7, 4, P.x, P.y)) return true;
  return false;
}
let target = null;
// perto de um retângulo e sem estar de costas para ele
function pertoDe(r, alcance) {
  const px = P.x, py = P.y - 2, f = { down: [0, 1], up: [0, -1], side: [P.flip ? -1 : 1, 0] }[P.dir];
  let dx = Math.max(r[0] - px, 0, px - r[0] - r[2]) * Math.sign(r[0] + r[2] / 2 - px), dy = Math.max(r[1] - py, 0, py - r[1] - r[3]) * Math.sign(r[1] + r[3] / 2 - py);
  const d = Math.hypot(dx, dy); if (d > alcance) return null;
  if (d < 1) { dx = r[0] + r[2] / 2 - px; dy = r[1] + r[3] / 2 - py; }
  const olha = (dx * f[0] + dy * f[1]) / (Math.hypot(dx, dy) || 1); return olha < -.35 ? null : d - olha * 6; // nota menor = melhor
}
function findTarget() {
  const f = { down: [0, 1], up: [0, -1], side: [P.flip ? -1 : 1, 0] }[P.dir];
  const px = P.x + f[0] * 12, py = P.y - 2 + f[1] * 12;
  for (const k in NPC) { const n = NPC[k]; if (n.room === P.room && !n.hidden && Math.hypot(n.x - px, n.y - 3 - py) < 14) return { npc: n, t: 'Falar', x: n.x, y: n.y - IMG[n.img].height - 4 }; }
  const mem = room.acts.find(a => a.mem && a.r[2] && Math.hypot(a.r[0] + a.r[2] / 2 - P.x, a.r[1] + 8 - P.y) < 20); if (mem) return { ...mem, x: mem.r[0] + mem.r[2] / 2, y: mem.r[1] - 8 }; // a memória vem antes da fruta ao lado
  const col = alvoColeta(); if (col) return col;
  let melhor = null, nota = 1e9; for (const a of room.acts) { if (!a.r[2]) continue; const n = pertoDe(a.r, 18); if (n !== null && n < nota) { nota = n; melhor = a; } }
  if (melhor) { const r = melhor.r; return { ...melhor, x: r[0] + r[2] / 2, y: r[1] - 2 }; }
  for (const k in NPC) { const n = NPC[k]; if (n.room === P.room && !n.hidden && Math.hypot(n.x - P.x, n.y - P.y) < 22) return { npc: n, t: 'Falar', x: n.x, y: n.y - IMG[n.img].height - 4 }; }
  return null;
}
function update(dt) {
  if (mode !== 'play') return;
  let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0) + stick.x + padV.x, vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0) + stick.y + padV.y;
  let m = Math.hypot(vx, vy); if (m > 1) { vx /= m; vy /= m; m = 1; }
  if (FA.swing > 0) m *= FA.step === 2 ? 0 : .3; // no golpe, o pé fica firme
  P.moving = m > .18;
  if (P.moving) {
    const sp = (running() ? 105 : 62) * m * dt * (FA.guard ? .35 : 1);
    if (!FA.guard && FA.swing <= 0) {
      const ax = Math.abs(vx), ay = Math.abs(vy); P.dg = ax > ay * .45 && ay > ax * .45 ? Math.sign(vx) : 0; // diagonal: olha em 3/4
      if (!P.dg && ax > ay * .9) { P.dir = 'side'; P.flip = vx < 0; } else P.dir = vy > 0 ? 'down' : 'up';
    }
    const nx = P.x + vx / Math.max(m, .001) * sp, ny = P.y + vy / Math.max(m, .001) * sp;
    const ox0 = P.x, oy0 = P.y; if (!hit(nx, P.y)) P.x = nx; if (!hit(P.x, ny)) P.y = ny; if (room.outdoor) checkEncounter(Math.hypot(P.x - ox0, P.y - oy0));
    P.t += dt * (running() ? 1.6 : 1) * m;
    for (const ex of room.exits) { const r = ex.r; if (P.x > r[0] && P.x < r[0] + r[2] && P.y > r[1] && P.y < r[1] + r[3]) { if (ex.cond && !ex.cond()) { if (ex.side) { P.x = r[0] - 8; P.dir = 'side'; P.flip = true; } else { P.y = r[1] - 6; P.dir = 'up'; } return startDialog(ex.deny()); } if (ex.to) return changeRoom(ex); } }
  } else P.t = 0;
  target = findTarget();
  const pr = $('prompt');
  updCam();
  if (target) { pr.style.display = KB ? 'flex' : 'block'; pr.style.left = (target.x - cam.x) + 'px'; pr.style.top = Math.max(target.y - cam.y, 30) + 'px'; $('ptx').textContent = target.t; }
  else pr.style.display = 'none';
}

// ---------- Desenho ----------
function drawKael(x) {
  if (FA.swing > 0 || (FA.chain > 0 && !P.moving && !FA.guard)) { drawGolpe(x, P.x, P.y, P.dir, P.flip, FA.step, FA.swing > 0 ? 1 - FA.swing / FA.dur : 1); return drawCombo(x, Math.round(P.x), Math.round(P.y)); }
  const dg = P.dir !== 'side' ? P.dg || 0 : 0, flip = dg ? dg < 0 : P.flip;
  const row = dg ? (P.dir === 'up' ? 2 : 0) + (P.moving ? 1 : 0) : SPR.rows[P.dir + (P.moving ? '_walk' : '_idle')];
  const fr = P.moving ? ((P.t * 11) | 0) % SPR.walkN : ((t0 * 1.6) | 0) % 4;
  const im = dg ? IMG.kael_d : IMG.kael, sx = fr * SPR.W, sy = row * SPR.H, X = liso(P.x), Y = liso(P.y);
  shadow(x, X, Y, 7); const bal = balanco(fr, P.moving, P.dir, dg);
  const s = P.flip ? -1 : 1, guard = FA.guard && EQ.kael.escudo;
  drawGear(x, 'kael', X, Y, P.dir, P.flip, 'back', { dg, bal, semEscudo: guard });
  if (guard && P.dir === 'up') escudoErguido(x, X, Y, 'up', s, dg);
  if (flip) { x.save(); x.translate(X, 0); x.scale(-1, 1); x.drawImage(im, sx, sy, SPR.W, SPR.H, -20, Y - 46, SPR.W, SPR.H); x.restore(); }
  else x.drawImage(im, sx, sy, SPR.W, SPR.H, X - 20, Y - 46, SPR.W, SPR.H);
  if (FA.hurt) { x.save(); x.globalCompositeOperation = 'lighter'; glow(x, X, Y - 20, 16, '255,120,80', FA.hurt); x.restore(); }
  drawGear(x, 'kael', X, Y, P.dir, P.flip, 'front', { dg, bal, semEscudo: guard });
  if (guard && P.dir !== 'up') escudoErguido(x, X, Y, P.dir, s, dg);
  drawCombo(x, X, Y);
}
function drawCombo(x, X, Y) {
  if (FA.combo > 0 && FA.comboShow > 0) { x.save(); x.globalAlpha = Math.min(1, FA.comboShow * 3); x.font = '900 9px Nunito, sans-serif'; x.textAlign = 'center'; x.lineWidth = 2.5; x.strokeStyle = '#1a1210'; x.strokeText(FA.combo + 'x', X, Y - 50); x.fillStyle = FA.combo === 3 ? '#ffd860' : '#fff4e0'; x.fillText(FA.combo + 'x', X, Y - 50); x.restore(); }
}
function shadow(x, X, Y, w) { // sombra no chão: contato escuro nos pés e uma projeção para longe da luz
  let dx = 0, dy = 2, a = .24;
  if (room && room.outdoor) {
    const sol = sombraSol(); dx = sol.lado * 17; dy = 1.5 + sol.fundo * 8; a = .34 * (1 - DN.d);
    if (DN.d > .3 && !BT) { let m = 1e9, p = null; for (const L of room.nl || []) if (L.lamp && lampOn(L)) { const q = Math.hypot(L.x - P.x, L.y + 46 - P.y); if (q < m) { m = q; p = L; } }
      const ex = x.getTransform(), wx = X, wy = Y; if (p) { let lm = 1e9, l = null; for (const L of room.nl || []) if (L.lamp) { const q = Math.hypot(L.x - wx, L.y + 46 - wy); if (q < lm) { lm = q; l = L; } }
        if (l && lm < 110) { const f = 1 - lm / 110, n = lm || 1; dx = (wx - l.x) / n * 18 * (.4 + f); dy = (wy - l.y - 46) / n * 7; a = .42 * f * DN.d; } } }
  } else if (room && room.lights) { let lm = 1e9, l = null; for (const L of room.lights) { const q = Math.hypot(L.x - X, L.y - Y); if (q < lm) { lm = q; l = L; } }
    if (l && lm < 170) { const n = lm || 1; dx = (X - l.x) / n * 13; dy = Math.max(-2, (Y - l.y) / n * 5); a = .34 * (1 - lm / 200); }
    const A = room.sol, s = A ? solEm(A, X, Y) * A.f : 0; if (s > .08) { dx = A.lado * 24 * A.esc; dy = 14 * A.esc; a = (A.lua ? .3 : .5) * s; } } // na mancha de sol, a sombra aponta para longe da janela
  const len = Math.hypot(dx, dy);
  x.save(); x.translate(X + dx / 2, Y + dy / 2); x.rotate(Math.atan2(dy, dx)); x.fillStyle = `rgba(14,8,26,${a})`; x.beginPath(); x.ellipse(0, 0, w * .7 + len / 2, w * .42, 0, 0, 7); x.fill(); x.restore();
  soft(x, X, Y, w + 1.5, 3, .55);
}
// Acabamento dos personagens, no mesmo estilo dos ícones: luz quente no alto à esquerda, sombra fria embaixo à
// direita, volume entre as peças, textura leve de tecido e couro e contorno escuro. Roda uma vez, ao carregar.
// Personagens em alta definição: as folhas de sprites_hd/ têm ESC_SPR vezes a resolução (feitas por ferramentas/hd.py). O resto do
// código continua medindo em pixels do jogo: a folha informa o tamanho original e o drawImage ajusta o recorte.
const ESC_SPR = 3;
function emAlta(c, w, h, k = ESC_SPR) { c.__S = k; Object.defineProperty(c, 'width', { get: () => w }); Object.defineProperty(c, 'height', { get: () => h }); return c; }
function mkHD(w, h) { const [c, x] = mk(w * ESC_SPR, h * ESC_SPR); x.setTransform(ESC_SPR, 0, 0, ESC_SPR, 0, 0); return [emAlta(c, w, h), x]; } // tela auxiliar que recebe sprites sem perder nitidez
function folhaHD(im, k = ESC_SPR) { if (!im || im.__S) return im; let c = im; if (!(im instanceof HTMLCanvasElement)) { let x; [c, x] = mk(im.width, im.height); x.drawImage(im, 0, 0); } return emAlta(c, c.width / k, c.height / k, k); }
{ const DI = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (im, ...a) {
    const k = im && im.__S; if (!k) return DI.call(this, im, ...a);
    const antes = this.imageSmoothingEnabled; this.imageSmoothingEnabled = true;
    if (a.length === 8) DI.call(this, im, a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4], a[5], a[6], a[7]);
    else if (a.length === 4) DI.call(this, im, a[0], a[1], a[2], a[3]);
    else DI.call(this, im, a[0], a[1], im.width, im.height);
    this.imageSmoothingEnabled = antes;
  };
}
function drawNPC(x, n) {
  const im = IMG[n.img]; if (!n.fw) { n.fw = im.width / (n.kid ? 4 : 3); n.cx = Math.round(n.fw / 2); if (n.kid) n.idle4 = 1; }
  const X = Math.round(n.x), Y = Math.round(n.y - (n.hopY || 0)), fw = n.fw, h = im.height;
  shadow(x, X, Y, 8);
  const corre = n.corre && IMG[n.img + '_corre'];
  if (corre) { const q = ((n.passo || 0) / 7 | 0) % 6; x.save(); x.translate(Math.round(n.x), 0); if (n.dir === 1 && n.flip) x.scale(-1, 1); x.drawImage(corre, q * 40, n.dir * 48, 40, 48, -20, Y - 48 + 1, 40, 48); x.restore(); return; }
  if (n.idle4) { const sp = (D && D.cur && D.cur.s === n.img && !D.done) || (n.bub && t0 < n.bub.until), hop = sp && Math.sin(t0 * 14) > .6 ? 1 : 0; x.drawImage(im, (((t0 * 1.7 + n.ph) | 0) % 4) * fw, 0, fw, h, X - n.cx, Y - h - hop, fw, h); return; }
  const speaking = (D && D.cur && D.cur.s === n.img && !D.done) || (n.bub && t0 < n.bub.until && ((t0 * 3) % 1) < .7);
  const blink = (t0 + n.x * .01) % 3.4 < .14;
  const fr = speaking ? (((t0 * 9) | 0) % 2 ? 2 : 0) : (blink ? 1 : 0);
  const r = Math.sin(t0 * 2.2 + n.x); // o corpo respira inteiro, com os pés presos no chão, sem cortar o sprite
  x.save(); x.translate(X, Y); x.scale(1 - .006 * r, 1 + .014 * r); x.drawImage(im, fr * fw, 0, fw, h, -n.cx, -h, fw, h); x.restore();
  if (n.hammer) { // martelo do Doran
    const ph = (t0 * 1.4) % 1, up = ph < .7;
    if (!up && !n._hit) { n._hit = 1; for (let i = 0; i < 10; i++) sparks.push({ x: 326, y: 146, vx: (Math.random() - .3) * 70, vy: -Math.random() * 60 - 10, l: .5 + Math.random() * .4 }); }
    if (up) n._hit = 0;
  }
}
// ---------- Iluminação da casa: a luz é traçada do móvel até a janela, o fogo e as lâmpadas ----------
// O que não muda (luz do céu pela janela, fogo e lâmpadas, com a sombra dos móveis) é traçado uma vez, com raios
// saindo de vários pontos de cada luz. O sol e a lua têm conta exata: cada ponto do chão olha para a janela e vê
// quanto do vidro está no caminho, por isso a mancha anda com a hora e a borda fica mais macia longe da janela.
const nivelLuz = () => window.GFX ?? (LEVE ? 1 : 2); // 0 baixo, 1 médio, 2 alto (menu de gráficos)
const PE = 98; // onde a parede encontra o chão nos cômodos
const macio = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);
const vao = (u, a, b, p) => macio((u - a) / p + .5) - macio((u - b) / p + .5); // quanto do vão [a, b] se vê, com penumbra p
function astro() { // sol de dia, lua à noite: lado e alongamento da luz no chão, força e cor
  const S = sunInfo(), dia = clamp(S.up * 3, 0, 1);
  if (dia > .02) { const c = luzDia().sol, b = .35 * S.warm; return { lado: clamp(S.slope * 1.1, -.85, .85), esc: 1.75 - S.up, f: dia, c: c.map(v => (v + (255 - v) * b) / 255) }; }
  const n = (hourF() + 4) % 24; return { lado: clamp((n - 4.5) / 4.5, -1, 1) * .55, esc: 1.15, f: .42 * macio((DN.d - .6) / .4), c: [.44, .58, 1], lua: 1 };
}
function solEm(A, X, Y) { // luz direta que chega ao ponto do chão, passando pelos quatro vidros de cada janela
  const D = Y - PE; if (D < 1 || A.f < .01) return 0; const z = PE - D / A.esc, x = X - A.lado * D, p = 1.6 + D * .045; let s = 0;
  if (z < 34 || z > 72) return 0;
  for (const L of room.lights) if (L.type === 'shaft' && x > L.x - 6 && x < L.x + L.w + 6) { const m = L.x + L.w / 2, h = L.y + 15;
    s += (vao(x, L.x + 2, m - 1.3, p) + vao(x, m + 1.3, L.x + L.w - 2, p)) * (vao(z, L.y, h - 1.2, p / A.esc) + vao(z, h + 1.2, L.y + 30, p / A.esc)); }
  if (s > .01) for (let i = 1; i < 6; i++) { const q = i * 3 * A.esc; for (const r of room.solid) if (Y - q > r[1] && Y - q < r[1] + r[3] && X - A.lado * q > r[0] && X - A.lado * q < r[0] + r[2] && !dentro(r, X, Y)) { s *= .72; break; } } // móvel no caminho
  return Math.min(1, s);
}
const dentro = (r, X, Y) => X >= r[0] && X <= r[0] + r[2] && Y >= r[1] && Y <= r[1] + r[3];
function barra(r, x0, y0, x1, y1) { // o raio de (x0,y0) a (x1,y1) bate no retângulo?
  let a = 0, b = 1; const dx = x1 - x0, dy = y1 - y0;
  if (Math.abs(dx) < 1e-6) { if (x0 < r[0] || x0 > r[0] + r[2]) return false; } else { const u = (r[0] - x0) / dx, v = (r[0] + r[2] - x0) / dx; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
  if (Math.abs(dy) < 1e-6) { if (y0 < r[1] || y0 > r[1] + r[3]) return false; } else { const u = (r[1] - y0) / dy, v = (r[1] + r[3] - y0) / dy; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
  return a < b;
}
function veLuz(X, Y, lx, ly, tam, muros, n = 6) { // fração da luz que o ponto enxerga: n raios até pontos espalhados na fonte
  let v = 0; for (let i = 0; i < n; i++) { const sx = lx + ((i + .5) / n * 2 - 1) * tam; let ok = 1; for (const r of muros) if (barra(r, X, Y, sx, ly) && !dentro(r, X, Y) && !dentro(r, sx, ly)) { ok = 0; break; } v += ok; }
  return v / n;
}
const FONTES = { fire: [105, [1.5, .72, .3], 14, .85, 1], forge: [62, [1.3, .56, .22], 9, .8, 1], candle: [42, [.9, .6, .32], 3, .4, 1], lamp: [56, [.95, .64, .34], 4, .4, 0] }; // alcance, cor, tamanho, peso da sombra, sempre acesa
function buildLight(room) { // traçado único, numa grade de 4 em 4 pixels
  const gw = RW / 4 + 1, gh = Math.ceil(RH / 4) + 1, novo = () => new Float32Array(gw * gh), T = { gw, gh, ceu: novo(), fogo: novo(), fogo2: novo(), lamp: novo(), ao: novo() };
  for (let j = 0, i = 0; j < gh; j++) for (let k = 0; k < gw; k++, i++) {
    const X = k * 4, Y = j * 4, yc = Math.max(Y, PE + 2);
    for (const L of room.lights) {
      if (L.type === 'shaft') { const mx = L.x + L.w / 2, D = Math.max(0, Y - PE), d2 = (X - mx) ** 2 + (Y < PE ? (Y - L.y - 15) ** 2 * 1.6 : (D * 1.25 + 14) ** 2), q = 1 / (1 + d2 / 3600); T.ceu[i] += q * (Y < PE ? 1 : .35 + .65 * veLuz(X, yc, mx, PE + 1, L.w / 2, room.solid)); continue; }
      const [al, , tam, som, sempre] = FONTES[L.type], d2 = (X - L.x) ** 2 + ((Y - L.y) * 1.25) ** 2, q = 1 / (1 + d2 / (al * al * .22)) * Math.max(0, 1 - d2 / (al * al * 5)); if (q < .01) continue;
      const v = q * (1 - som + som * veLuz(X, yc, L.x, Math.max(L.y, PE + 2), tam, room.solid)); (L.type === 'forge' || L.type === 'fire' ? T.fogo : sempre ? T.fogo2 : T.lamp)[i] += v * FONTES[L.type][1][0];
    }
    const canto = d => 1 - Math.exp(-Math.max(0, d) / 16) ; // cantos recebem menos luz rebatida
    T.ao[i] = (.5 + .5 * canto(X - 22)) * (.5 + .5 * canto(458 - X)) * (.6 + .4 * canto(258 - Y)) * (Y >= PE - 2 ? .62 + .38 * canto((Y - PE + 4) * 1.4) : .72 + .28 * canto((PE - Y) * 1.2)) * (Y < 30 ? .7 + Y / 100 : 1);
  }
  room.tr = T; room.lk = null; room.motes = []; const r = rng(99);
  room.lights.forEach((L, i) => { if (L.type === 'shaft') for (let n = 0; n < 26; n++) room.motes.push({ L, u: r(), z: r(), v: r(), sp: .02 + r() * .05, ph: r() * 7, big: r() < .25 }); });
}
function ampliaTraco(room, k) { // leva a grade para a resolução do mapa de luz, sem degraus
  const T = room.tr, w = RW * k, h = RH * k, o = { k, w, h };
  for (const n of ['ceu', 'fogo', 'fogo2', 'lamp', 'ao']) { const s = T[n], d = o[n] = new Float32Array(w * h);
    for (let j = 0, i = 0; j < h; j++) { const y = j / k / 4, y0 = y | 0, fy = y - y0; for (let q = 0; q < w; q++, i++) { const x = q / k / 4, x0 = x | 0, fx = x - x0, p = y0 * T.gw + x0; d[i] = (s[p] * (1 - fx) + s[p + 1] * fx) * (1 - fy) + (s[p + T.gw] * (1 - fx) + s[p + T.gw + 1] * fx) * fy; } } }
  o.gr = new Float32Array(4096).map(() => Math.random() - .5); // grão invisível que evita faixas no degradê
  [o.c, o.x] = mk(w, h); [o.sc, o.sx] = mk(w, h); [o.tc, o.tx] = mk(w, h); o.d = o.x.createImageData(w, h); o.sd = o.sx.createImageData(w, h); return room.lz = o;
}
function luzDaCasa() { // refeita duas vezes por segundo, conforme a hora anda, um pedaço por quadro para não engasgar
  const k = nivelLuz() > 1 ? 1 : .5, id = k + '|' + Math.floor(CLOCK / 2); const mesma = room.lz?.k === k, o = mesma ? room.lz : ampliaTraco(room, k), agora = mesma && Math.abs(CLOCK - o.hora) < 12; // chegou agora no cômodo ou a hora pulou: tudo de uma vez
  if (room.lk === id && o.pj >= o.h) return o; if (room.lk !== id && (o.pj === undefined || o.pj >= o.h || !agora)) { room.lk = id; o.pj = 0; o.hora = CLOCK; o.A = astro(); if (!agora) room.sol = o.A; }
  const j0 = o.pj, j1 = o.pj = agora ? Math.min(o.h, j0 + Math.ceil(o.h / 10)) : o.h, A = o.A, n = DN.d, am = luzDia().amb, mi = (a, b) => a + (b - a) * n, { w, h } = o, d = o.d.data, s = o.sd.data;
  const base = [.27, .275, .315].map((v, i) => mi(v * am[i] / 255, [.085, .10, .19][i])), ceu = [.5, .52, .57].map((v, i) => mi(v * am[i] / 255, [.05, .08, .2][i])), lam = .45 + .55 * n;
  const jan = room.lights.filter(L => L.type === 'shaft').map(L => [L.x + L.w / 2 + A.lado * A.esc * 45, PE + A.esc * 45]), reb = A.lua ? .1 : .34, F = A.f, C = A.c;
  for (let j = j0, i = j0 * w; j < j1; j++) { const Y = j / k; for (let q = 0; q < w; q++, i++) {
    const X = q / k; let b = 0; for (const c of jan) { const dx = X - c[0], dy = (Y - c[1]) * 1.2; b += 1 / (1 + (dx * dx + dy * dy) / 5200); }
    const so = Y > PE ? solEm(A, X, Y) * F : 0, ao = o.ao[i], f1 = o.fogo[i], f2 = o.fogo2[i], l = o.lamp[i] * lam, c0 = o.ceu[i], e = i * 4, g0 = o.gr[(i * 31 + j * 17) & 4095]; b *= reb * F * ao;
    const r = base[0] * ao + ceu[0] * c0 * ao + b * C[0] + so * C[0] * 2.3 + f1 + f2 + l, g = base[1] * ao + ceu[1] * c0 * ao + b * C[1] * .86 + so * C[1] * 2.3 + f1 * .48 + f2 * .66 + l * .67, z = base[2] * ao + ceu[2] * c0 * ao + b * C[2] * .7 + so * C[2] * 2.3 + f1 * .2 + f2 * .36 + l * .36;
    d[e] = 255 * (1 - Math.exp(-1.55 * r)) + g0; d[e + 1] = 255 * (1 - Math.exp(-1.55 * g)) + g0; d[e + 2] = 255 * (1 - Math.exp(-1.55 * z)) + g0; d[e + 3] = 255;
    s[e] = 92 + C[0] * 52; s[e + 1] = 92 + C[1] * 48; s[e + 2] = 92 + C[2] * 36; s[e + 3] = so * 165;
  } }
  if (j1 < h) return o; room.sol = A;
  o.x.putImageData(o.d, 0, 0); o.sx.putImageData(o.sd, 0, 0); o.x.globalCompositeOperation = 'lighter';
  for (const L of room.lights) if (L.type === 'shaft') { const a = clamp(.25 + F * .75, 0, 1) * (A.lua ? .55 : .8); o.x.setTransform(k, 0, 0, k * .92, 0, 0); glow(o.x, L.x + L.w / 2, (L.y + 15) / .92, 34, A.lua ? '110,145,235' : '255,244,226', a); o.x.setTransform(1, 0, 0, 1, 0, 0); } // o vidro e a parede em volta
  o.x.globalCompositeOperation = 'source-over'; return o;
}
let FEIXE = null;
function feixe(cor) { // raio de luz no ar: miolo claro e bordas que somem
  FEIXE ||= {}; if (FEIXE[cor]) return FEIXE[cor]; const [c, x] = mk(64, 128), d = x.createImageData(64, 128), [r, g, b] = cor.split(',');
  for (let y = 0, i = 0; y < 128; y++) for (let q = 0; q < 64; q++, i += 4) { const u = (q + .5) / 32 - 1, v = y / 127; d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = 255 * macio(1 - Math.abs(u)) * macio(v * 7) * (1 - v) ** 1.25 * (.86 + .14 * Math.sin(q * .55)); }
  x.putImageData(d, 0, 0); return FEIXE[cor] = c;
}
function raiosDaJanela(x, A) { // um feixe por vidro, do vidro até a mancha no chão
  const im = feixe(A.lua ? '150,180,255' : '255,228,180'); x.imageSmoothingEnabled = true;
  room.lights.forEach((L, j) => { if (L.type !== 'shaft') return; for (let i = 0; i < 4; i++) {
    const lw = L.w / 2 + 9, x0 = L.x + (i & 1 ? L.w / 2 : 0) - 4.5, y0 = L.y + (i > 1 ? 22 : 8), D = (PE - y0) * A.esc, dx = A.lado * D, dy = PE + D - y0;
    x.globalAlpha = A.f * (A.lua ? .22 : .34) * (.85 + .15 * Math.sin(t0 * .45 + i * 1.9 + j * 2.6)); x.save(); x.transform(lw / 64, 0, dx / 128, dy / 128, x0, y0); x.drawImage(im, 0, 0); x.restore();
  } }); x.globalAlpha = 1;
}
// Brilho de câmera: o que está muito claro vaza um pouco de luz em volta. Só nos gráficos altos, refeito um quadro sim, outro não.
let BLOOM = null, bloomN = 0;
function brilhoDaTela(a) {
  if (nivelLuz() < 2 || a <= 0) return; const w = Math.ceil(W / 6), h = Math.ceil(H / 6); if (!BLOOM || BLOOM[0].width !== w || BLOOM[0].height !== h) BLOOM = [...mk(w, h), ...mk(Math.ceil(w / 2), Math.ceil(h / 2))];
  const [c, x, c2, x2] = BLOOM; if (bloomN++ % 2 === 0) { x.imageSmoothingEnabled = x2.imageSmoothingEnabled = true; x.globalCompositeOperation = 'source-over'; x.imageSmoothingQuality = 'medium'; x.drawImage(cv, 0, 0, w, h);
  x.globalCompositeOperation = 'multiply'; x.drawImage(c, 0, 0); x.drawImage(c, 0, 0); x2.globalCompositeOperation = 'copy'; x2.drawImage(c, 0, 0, c2.width, c2.height); }
  g.save(); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.drawImage(c2, 0, 0, W, H); g.restore();
}
function poly(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.closePath(); }
function lerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
const BRILHOS = new Map(); var PENUMBRA = null;
function glow(x, cx, cy, rad, col, a) { // o clarão é pintado uma vez por cor e depois só carimbado
  if (!(rad > 0) || !(a > 0)) return; let c = BRILHOS.get(col);
  if (!c) { if (BRILHOS.size > 90) BRILHOS.clear(); const [o, y] = mk(64, 64), gr = y.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(.35, `rgba(${col},.55)`); gr.addColorStop(1, `rgba(${col},0)`); y.fillStyle = gr; y.fillRect(0, 0, 64, 64); BRILHOS.set(col, c = o); }
  const al = x.globalAlpha, li = x.imageSmoothingEnabled; x.globalAlpha = al * Math.min(1, a); x.imageSmoothingEnabled = true; x.drawImage(c, cx - rad, cy - rad, rad * 2, rad * 2); x.globalAlpha = al; x.imageSmoothingEnabled = li;
}
// o fogo entra na ordem de profundidade: quem passa na frente encobre as chamas
function chamasNaFila(list) {
  for (const L of room.lights) if (L.type === 'fire' || L.type === 'forge') list.push({ y: L.type === 'fire' ? 99 : 139, f: () => {
    const n = L.type === 'fire' ? 9 : 5;
    for (let i = 0; i < n; i++) {
      const h = 4 + ((Math.sin(t0 * 11 + i * 1.7) + 1) * 4) | 0, xx = L.x - n + i * 2;
      R(g, '#ff7a1a', xx, L.y - h, 2, h); R(g, '#ffc848', xx, L.y - h * .6, 2, h * .6); R(g, '#fff4c0', xx, L.y - h * .25, 1, h * .25);
    }
  } });
}
function drawLights(x, dt) {
  const o = luzDaCasa(), A = room.sol, LD = luzDia(); x.save(); x.imageSmoothingEnabled = true;
  let mapa = o.c;
  if (DN.d > .01) { // à noite, o clarão do Kael (e os esporos da Lira) entra na mesma conta de luz
    const y = o.tx; y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'copy'; y.drawImage(o.c, 0, 0); y.globalCompositeOperation = 'lighter'; y.setTransform(o.k, 0, 0, o.k, 0, 0);
    glow(y, P.x, P.y - 12, 50 + 46 * LUZ + Math.sin(t0 * 1.7) * 2 * LUZ, LUZ > .5 ? '196,210,130' : '150,150,150', (.26 + .4 * LUZ) * DN.d); mapa = o.tc;
  }
  x.globalCompositeOperation = 'multiply'; x.drawImage(mapa, 0, 0, RW, RH);
  // tremulação do fogo e das velas
  x.globalCompositeOperation = 'lighter'; drawEsporos(x, 0, 0);
  for (const L of room.lights) {
    const f = Math.sin(t0 * 9 + L.x) * .5 + Math.sin(t0 * 23 + L.y) * .3, boost = 1 + DN.n * .8;
    if (L.type === 'fire') { glow(x, L.x, L.y - 4, 74 + f * 8, '255,120,40', (.09 + f * .03) * boost); glow(x, L.x, L.y - 6, 26 + f * 3, '255,170,80', .2); }
    if (L.type === 'forge') { glow(x, L.x, L.y, 42 + f * 5, '255,100,30', (.08 + f * .03) * boost); glow(x, L.x, L.y, 15, '255,150,70', .2); }
    if (L.type === 'candle' || L.type === 'lamp') { glow(x, L.x, L.y, 18 + f * 2, '255,200,120', (.12 + f * .03) * boost); glow(x, L.x, L.y, 5, '255,236,190', .3); }
  }
  // luz direta, raios no ar e o vidro claro
  x.globalCompositeOperation = 'color-dodge'; x.drawImage(o.sc, 0, 0, RW, RH); x.globalCompositeOperation = 'screen'; // o que é preto continua preto no sol
  if (A.f > .02) raiosDaJanela(x, A);
  for (const L of room.lights) if (L.type === 'shaft') glow(x, L.x + L.w / 2, L.y + 15, 40, A.lua ? '120,150,240' : LD.sol.join(','), (A.lua ? .18 : .22) * (.3 + .7 * A.f));
  // poeira que só aparece quando atravessa a luz
  x.globalCompositeOperation = 'lighter';
  if (A.f > .02) for (const p of room.motes) {
    p.v = (p.v + p.sp * dt) % 1; const D = (PE - p.L.y - 26 * p.z - 2) * A.esc, X = p.L.x + (p.u + Math.sin(t0 * .6 + p.ph) * .03) * p.L.w + A.lado * D * p.v, y0 = p.L.y + 2 + 26 * p.z, Y = y0 + (PE + D - y0) * p.v;
    const a = (.5 + Math.sin(t0 * 2.3 + p.ph) * .35) * Math.sin(p.v * Math.PI) * A.f; glow(x, X, Y, p.big ? 2.6 : 1.5, A.lua ? '190,210,255' : '255,236,190', a * (p.big ? .55 : .9));
  }
  x.restore();
  for (const p of dust) { // brasas da lareira
    if (room !== rooms.baixo) break;
    p.y -= p.vy * dt * 2; p.x += Math.sin(t0 * 3 + p.ph) * .15; if (p.y < 30) { p.y = 84; p.x = 60 + Math.random() * 20; }
    const a = Math.max(0, (p.y - 30) / 54); if (p.x < 110) { x.fillStyle = `rgba(255,150,60,${a})`; x.fillRect(p.x | 0, p.y | 0, 1, 1); }
  }
  // faíscas da bigorna
  sparks = sparks.filter(s => (s.l -= dt) > 0);
  for (const s of sparks) { s.vy += 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; R(x, s.l > .3 ? '#fff0a0' : '#ff8a2a', s.x, s.y, 1, 1); }
  // gradação de cor: realce quente em cima à esquerda, frio embaixo à direita, vinheta funda
  x.save(); const leve = nivelLuz() < 2; x.globalCompositeOperation = leve ? 'source-over' : 'soft-light'; if (leve) x.globalAlpha = .22;
  const cg = x.createLinearGradient(0, 0, RW, RH); cg.addColorStop(0, `rgba(${DN.d > .5 ? [120, 150, 235] : LD.sol},.3)`); cg.addColorStop(1, `rgba(${LD.somb},.35)`); x.fillStyle = cg; x.fillRect(0, 0, RW, RH);
  x.restore();
  const vg = x.createRadialGradient(RW / 2, RH / 2 - 10, 110, RW / 2, RH / 2, 290);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(4,4,10,.42)');
  x.fillStyle = vg; x.fillRect(0, 0, RW, RH);
}
// Na luta, no toque, a câmera fica parada: o cenário é desenhado uma vez numa foto e, a cada quadro, só os
// lutadores e os efeitos vão por cima. É o que segura o FPS sem perder nitidez.
let FOTO = null, SO_CENA = false;
function renderLutaParada(dt) {
  const tremor = BT.shake; BT.shake = 0; updCam();
  const chave = [P.room, cv.width, cv.height, cam.x, cam.y].join();
  if (!FOTO || FOTO.chave !== chave || FOTO.bt !== BT) {
    SO_CENA = true; (room.mata ? renderMata : renderVila)(0); SO_CENA = false;
    if (!FOTO) FOTO = { c: document.createElement('canvas') };
    FOTO.c.width = cv.width; FOTO.c.height = cv.height; FOTO.c.getContext('2d').drawImage(cv, 0, 0); FOTO.chave = chave; FOTO.bt = BT;
  }
  BT.shake = tremor; const sh = tremor && CONF.tremor ? Math.round(Math.sin(t0 * 90) * tremor * 8) : 0;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(FOTO.c, 0, 0); if (sh) g.drawImage(FOTO.c, -sh * cv.width / W, 0); g.restore();
  g.save(); g.translate(-cam.x - sh, -cam.y);
  const list = BT.units.map(u => ({ y: u.y, f: () => drawUnit(g, u) })); listaImpactos(list);
  list.sort((a, b) => a.y - b.y).forEach(e => e.f());
  drawComboPrompt(g); if (!room.mata) drawField(g); drawRust(g); drawBattleFX(g);
  g.restore();
  if (AREAS[P.room]?.neve) { g.fillStyle = 'rgba(235,245,255,.75)'; for (const m of POEIRA_MATA) { const X = ((m.x + Math.sin(t0 * .7 + m.ph) * 18 - t0 * 14 - cam.x) % 900 + 900) % 900, Y = ((m.y + t0 * (14 + m.v * 3) - cam.y) % 520 + 520) % 520; if (X < W && Y < H) g.fillRect(X, Y, 1.6, 1.6); } }
}
function render(dt) {
  if (lutaLonge !== (!!BT && !document.body.classList.contains('kb'))) resize();
  if (room.outdoor) return LEVE && BT && BT.state !== 'intro' ? renderLutaParada(dt) : room.mata ? renderMata(dt) : renderVila(dt);
  updCam(); g.fillStyle = '#0b0807'; g.fillRect(0, 0, W, H); g.save(); g.translate(-cam.x, -cam.y);
  g.drawImage(room.bg, 0, 0);
  const list = room.props.map(p => ({ y: p.y, f: () => { if (p.cv) g.drawImage(p.cv, p.cx, p.cy); if (p.a) p.a(g); } }));
  for (const k in NPC) { const n = NPC[k]; if (n.room === P.room) list.push({ y: n.y, f: () => { drawNPC(g, n); marcaPedido(g, n); } }); }
  list.push({ y: P.y, f: () => drawKael(g) }); for (const f of FOL) list.push(naFila(f)); chamasNaFila(list); listaImpactos(list);
  list.sort((a, b) => a.y - b.y).forEach(e => e.f());
  drawLights(g, dt); brilhoDaTela(.2 + DN.d * .08); desenhaGuia(g);
  g.restore();
}

// ---------- Vila de Aurélia: área externa com câmera, vento, pássaros e luz do sol ----------
const VW = 2700, VILLW = 1800, VH = 800, cam = { x: 0, y: 0 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function wind(x, y, t) { // vento: ondas lentas + rajadas que atravessam o mapa
  const gust = Math.pow(Math.max(0, Math.sin(t * .31 - x * .004 - y * .002)), 4) * 1.3;
  return Math.sin(t * 1.25 + x * .021 + y * .013) * .5 + Math.sin(t * 2.7 + x * .057 + y * .03) * .2 + gust;
}
function blurC(src, k) {
  const w = src.width, h = src.height, [s, sx] = mk(Math.ceil(w / k), Math.ceil(h / k)); sx.imageSmoothingEnabled = true; sx.drawImage(src, 0, 0, s.width, s.height);
  const [o, ox] = mk(w, h); ox.imageSmoothingEnabled = true; ox.drawImage(s, 0, 0, w, h); return o;
}
function ell(x, cx, cy, rx, ry, c) { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, Math.max(.1, rx), Math.max(.1, ry), 0, 0, 7); x.fill(); }
function rgb(a, v) { return `rgb(${clamp(a[0] + v, 0, 255) | 0},${clamp(a[1] + v, 0, 255) | 0},${clamp(a[2] + v, 0, 255) | 0})`; }
function bez(p0, p1, p2, p3, n) {
  const o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]); } return o;
}
// ruas de pedra (segmentos retos) que se emendam na praça; a máscara vira calçamento com meio-fio
const ROADS = [
  [0, 478, VILLW, 478],        // rua principal, de ponta a ponta (saídas oeste e leste)
  [235, 262, 235, 478],     // casa do Kael
  [895, 244, 895, 478],     // padaria
  [1115, 254, 1115, 478],   // cabana do seu Tobias
  [1240, 40, 1240, 712],    // estrada do norte, descendo até a viela sul
  [1422, 284, 1422, 478],   // Eden Beer
  [1660, 260, 1660, 478],   // casa rosa
  [610, 600, 610, 712],     // saída sul da praça
  [610, 712, 1700, 712],    // viela sul
  [1360, 666, 1360, 712], [1630, 666, 1630, 712], // casas do sul
  [882, 712, 882, 790],     // portão da floresta
];
const PLAZA = [420, 350, 380, 250], POND = [180, 646, 110, 52], FX = 610, FY = 470, ROADW = 26;
let ROADM = null;
function onRoad(X, Y, m = 0) {
  if (!ROADM) return false;
  for (const [dx, dy] of [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m]]) { const xx = X + dx | 0, yy = Y + dy | 0; if (xx >= 0 && yy >= 0 && xx < VW && yy < VH && ROADM[yy * VW + xx]) return true; }
  return false;
}
function paveRoads(x, r) {
  const [rm, rmx] = mk(VW, VH); rmx.fillStyle = '#fff';
  for (const [x0, y0, x1, y1] of ROADS) rmx.fillRect(Math.min(x0, x1) - ROADW / 2, Math.min(y0, y1) - ROADW / 2, Math.abs(x1 - x0) + ROADW, Math.abs(y1 - y0) + ROADW);
  rmx.fillRect(PLAZA[0], PLAZA[1], PLAZA[2], PLAZA[3]);
  const rb = blurC(rm, 6), md = rb.getContext('2d').getImageData(0, 0, VW, VH).data;
  ROADM = new Uint8Array(VW * VH); for (let i = 0; i < VW * VH; i++) ROADM[i] = md[i * 4 + 3] > 120 ? 1 : 0;
  // halo escuro na grama junto ao meio-fio (oclusão)
  const [hl, hlx] = mk(VW, VH); hlx.drawImage(blurC(rb, 4), 0, 0); hlx.globalCompositeOperation = 'source-in'; hlx.fillStyle = 'rgba(20,30,10,.55)'; hlx.fillRect(0, 0, VW, VH);
  x.drawImage(hl, 0, 0);
  // camada de pedras
  const [pv, pvx] = mk(VW, VH);
  pvx.fillStyle = '#433c34'; for (let yy = 0; yy < VH; yy++) { let run = -1; for (let xx = 0; xx <= VW; xx++) { const on = xx < VW && ROADM[yy * VW + xx]; if (on && run < 0) run = xx; if (!on && run >= 0) { pvx.fillRect(run, yy, xx - run, 1); run = -1; } } }
  // paralelepípedos irregulares e arredondados (lêem como calçamento em qualquer direção)
  for (let yy = 0, row = 0; yy < VH; yy += 4, row++) {
    for (let xx = (row % 2) * 2.5 - 3; xx < VW; xx += 5) {
      const X = xx + (r() - .5) * 1.6, Y = yy + (r() - .5) * 1.2, cxp = X | 0, cyp = Y | 0;
      if (cxp < 0 || cxp >= VW || cyp < 0 || cyp >= VH || !ROADM[cyp * VW + cxp]) continue;
      const base = r() < .45 ? [152, 146, 134] : r() < .5 ? [126, 128, 122] : [146, 126, 108], v = (r() * 28 | 0) - 14;
      const rw = 2.1 + r() * .7, rh = 1.55 + r() * .45;
      ell(pvx, X + .5, Y + .7, rw, rh, rgb(base, v - 46));       // sombra embaixo
      ell(pvx, X, Y, rw, rh, rgb(base, v));                         // pedra
      ell(pvx, X - .5, Y - .5, rw * .55, rh * .5, rgb(base, v + 26)); // topo iluminado
      if (r() < .05) R(pvx, 'rgba(90,130,50,.85)', X + 2, Y + 1, 1, 1);
      if (r() < .03) ell(pvx, X, Y, rw, rh, 'rgba(60,40,20,.3)');
    }
  }
  pvx.globalCompositeOperation = 'destination-in'; pvx.drawImage(rb, 0, 0); pvx.globalCompositeOperation = 'source-over';
  // meio-fio: anel de pedras claras na borda, com sombra para dentro
  const id = pvx.getImageData(0, 0, VW, VH), d = id.data, meio = new ImageData(VW, VH), dm = meio.data;
  const inside = (xx, yy) => xx >= 0 && yy >= 0 && xx < VW && yy < VH && ROADM[yy * VW + xx];
  for (let yy = 1; yy < VH - 1; yy++) for (let xx = 1; xx < VW - 1; xx++) {
    if (!ROADM[yy * VW + xx]) continue;
    let e = 0; for (let k = 1; k <= 3 && !e; k++) if (!inside(xx - k, yy) || !inside(xx + k, yy) || !inside(xx, yy - k) || !inside(xx, yy + k)) e = k;
    if (!e) continue; const i = (yy * VW + xx) * 4, n = ((xx * 7 + yy * 13) % 9) - 4;
    const c = e === 1 ? [58, 54, 48] : e === 2 ? [176 + n, 170 + n, 156 + n] : [112 + n, 108 + n, 98 + n];
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    if (e === 2 && (xx + yy * 3) % 7 === 0) { d[i] -= 60; d[i + 1] -= 60; d[i + 2] -= 60; }
    dm[i] = d[i]; dm[i + 1] = d[i + 1]; dm[i + 2] = d[i + 2]; dm[i + 3] = 255;
  }
  { // pedras desenhadas, recortadas na mesma máscara; o meio-fio vai por cima
    const [pt, t] = mk(VW * 2, VH * 2); t.scale(2, 2);
    textura(t, 'calcada', 78, 0, 0, VW, VH); R(t, 'rgba(60,44,30,.14)', 0, 0, VW, VH);
    t.clearRect(PLAZA[0], PLAZA[1], PLAZA[2], PLAZA[3]); textura(t, 'praca', 96, PLAZA[0], PLAZA[1], PLAZA[2], PLAZA[3]);
    t.globalCompositeOperation = 'destination-in'; t.imageSmoothingEnabled = true; t.drawImage(rb, 0, 0, VW, VH);
    x.drawImage(pt, 0, 0, VW, VH);
    pvx.putImageData(meio, 0, 0); x.drawImage(pv, 0, 0);
  }
  // desgaste no centro das ruas e capim nas bordas
  for (const [x0, y0, x1, y1] of ROADS) { const L = Math.hypot(x1 - x0, y1 - y0); for (let t = 0; t < L; t += 3) { const X = x0 + (x1 - x0) * t / L, Y = y0 + (y1 - y0) * t / L; if (r() < .35) R(x, 'rgba(90,70,46,.18)', X + (r() - .5) * 12, Y + (r() - .5) * 12, 3, 2); } }
  for (let i = 0; i < 2600; i++) { const X = r() * VW | 0, Y = r() * VH | 0; if (!ROADM[Y * VW + X] && onRoad(X, Y, 3)) { R(x, '#5d8c38', X, Y - 2, 1, 3); R(x, '#7aaa48', X + 1, Y - 1, 1, 2); } }
}


// ---------- Construção: casas ----------
const TERRA = ['#5a1e0c', '#9a4426', '#c25e36', '#e48a5a'], TERRA2 = ['#4e2414', '#844030', '#a85a3e', '#cc8060'], SLATE = ['#1e2636', '#3c4a62', '#52627e', '#7888a4'];
function stoneWall(x, a, b, w, h, r, base) {
  R(x, '#33302e', a, b, w, h);
  for (let yy = b, row = 0; yy < b + h; yy += 6, row++) {
    let xx = a - (row % 2 ? 5 : 0);
    while (xx < a + w) {
      const sw = 8 + (r() * 7 | 0), v = (r() * 34 | 0) - 17, c = rgb(base, v);
      const x0 = Math.max(a, xx + 1), x1 = Math.min(a + w, xx + sw), hh = Math.min(5, b + h - yy - 1);
      if (x1 > x0 && hh > 0) {
        R(x, c, x0, yy + 1, x1 - x0, hh); R(x, 'rgba(255,245,225,.32)', x0, yy + 1, x1 - x0, 1); R(x, 'rgba(255,245,225,.15)', x0, yy + 1, 1, hh); R(x, 'rgba(10,10,24,.32)', x0, yy + hh, x1 - x0, 1);
        if (r() < .22) R(x, 'rgba(80,110,44,.6)', x0 + r() * (x1 - x0), yy + hh, 2, 1);
      }
      xx += sw;
    }
  }
}
function timberWall(x, a, b, w, h, r) {
  vg(x, a, b, w, h, ['#f0e4c6', '#d6c29a']); tex(x, a, b, w, h, r, .2);
  for (let i = 0; i < w * h * .004; i++) ell(x, a + r() * w, b + r() * h, 2 + r() * 4, 1 + r() * 2, 'rgba(150,120,80,.12)'); // manchas do reboco
  const beam = '#563420', hi = '#7c5234';
  x.strokeStyle = beam; x.lineWidth = 2.5;
  for (let xx = a; xx + 22 <= a + w; xx += 44) { x.beginPath(); x.moveTo(xx + 3, b + h - 3); x.lineTo(xx + 22, b + 3); x.stroke(); x.beginPath(); x.moveTo(xx + 25, b + 3); x.lineTo(xx + 44, b + h - 3); x.stroke(); }
  for (let xx = a; xx <= a + w - 3; xx += 22) { R(x, beam, xx, b, 3, h); R(x, hi, xx, b, 1, h); }
  R(x, beam, a + w - 3, b, 3, h); R(x, beam, a, b, w, 3); R(x, hi, a, b, w, 1); R(x, beam, a, b + h - 3, w, 3); R(x, hi, a, b + h - 3, w, 1);
  grain(x, a, b, w, h, r, true);
}
function winX(x, a, b, w, h, r, lit) {
  for (const sx of [a - 6, a + w]) { R(x, C.out, sx, b - 1, 6, h + 2); vg(x, sx, b, 6, h, ['#5a8a64', '#2e5040']); for (let yy = b + 2; yy < b + h; yy += 3) R(x, 'rgba(0,0,0,.28)', sx + 1, yy, 4, 1); R(x, 'rgba(255,255,255,.2)', sx, b, 1, h); }
  R(x, '#2e1c10', a - 1, b - 1, w + 2, h + 2);
  const gr = x.createLinearGradient(a, b, a + w, b + h); gr.addColorStop(0, '#a8d0e0'); gr.addColorStop(.4, '#3c5a6a'); gr.addColorStop(1, '#18242e'); x.fillStyle = gr; x.fillRect(a, b, w, h);
  if (lit) { const g2 = x.createRadialGradient(a + w * .6, b + h * .7, 0, a + w * .6, b + h * .7, w * .8); g2.addColorStop(0, 'rgba(255,196,110,.9)'); g2.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g2; x.fillRect(a, b, w, h); }
  R(x, 'rgba(8,6,16,.62)', a, b, w, 2); R(x, 'rgba(8,6,16,.5)', a, b, 2, h); R(x, 'rgba(255,236,200,.35)', a + w - 1, b + 2, 1, h - 2); // vão recuado na parede
  R(x, '#5a3820', a + (w >> 1) - 1, b, 2, h); R(x, '#5a3820', a, b + (h >> 1) - 1, w, 2);
  x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(a + 1, b + 5); x.lineTo(a + 5, b + 1); x.stroke();
  box3(x, a - 3, b + h + 1, w + 6, 2, 4, r, { top: ['#8a5a32', '#6a4022'], front: ['#5a3418', '#3a2010'], noShadow: true });
  vg(x, a - 3, b + h + 7, w + 8, 4, ['rgba(8,6,20,.5)', 'rgba(8,6,20,0)']); R(x, 'rgba(8,6,20,.35)', a + w + 3, b + h + 2, 2, 6); // sombra do peitoril
  for (let i = 0; i < w + 4; i += 2) { ell(x, a - 2 + i + r(), b + h - .5 - r() * 2, 1.7, 1.4, r() < .5 ? '#3d6a26' : '#4e8030'); if (r() < .7) px(x, a - 2 + i + (r() * 2 | 0), b + h - 1 - (r() * 3 | 0), ['#e04848', '#f08ab0', '#f0d050', '#ffffff'][(r() * 4) | 0]); }
}
function doorX(x, a, b, w, h, r, col) {
  R(x, '#4a4640', a - 3, b - 1, w + 6, h + 1); ell(x, a + w / 2, b, w / 2 + 3, 7, '#4a4640');
  for (let i = 0; i < 7; i++) { const an = Math.PI + i / 6 * Math.PI; R(x, i % 2 ? '#8a867a' : '#6e6a60', a + w / 2 + Math.cos(an) * (w / 2 + 2) - 1, b + Math.sin(an) * 6 - 1, 3, 2); }
  x.save(); x.beginPath(); x.rect(a, b, w, h); x.ellipse(a + w / 2, b, w / 2, 5, 0, Math.PI, 0); x.clip();
  hg(x, a, b - 5, w, h + 5, col || ['#5a3418', '#8a5a32', '#4a2a14']);
  for (let xx = a + 4; xx < a + w; xx += 4) R(x, 'rgba(30,14,4,.5)', xx, b - 5, 1, h + 5);
  grain(x, a, b - 5, w, h + 5, r, true);
  for (const yy of [b + 4, b + h - 8]) { R(x, '#2a2826', a, yy, w, 2); R(x, '#8a8680', a, yy, w, 1); px(x, a + 2, yy, '#c8c4b8'); }
  vg(x, a, b - 5, w, 10, ['rgba(0,0,0,.6)', 'rgba(0,0,0,0)']); hg(x, a, b - 5, 4, h + 5, ['rgba(0,0,0,.55)', 'rgba(0,0,0,0)']);
  x.restore();
  R(x, 'rgba(255,236,200,.3)', a + w, b, 1, h); R(x, 'rgba(6,4,12,.55)', a - 1, b, 1, h); // batente com profundidade
  R(x, '#d8a848', a + w - 5, b + h / 2, 2, 3); px(x, a + w - 5, b + h / 2, '#fff0b0');
  box3(x, a - 4, b + h, w + 8, 3, 3, r, { top: ['#a8a498', '#848076'], front: ['#5e5a52', '#3e3a34'] });
}
function chimneyX(x, cx, base, r) {
  box3(x, cx - 7, base - 24, 14, 4, 20, r, { top: ['#3a3430', '#2a2420'], front: ['#7a746a', '#4e4a44'], noShadow: true });
  stoneWall(x, cx - 7, base - 20, 14, 18, r, [118, 112, 104]);
  hg(x, cx - 7, base - 20, 14, 18, ['rgba(255,230,200,.12)', 'rgba(10,10,30,.35)']);
  R(x, '#120c0a', cx - 5, base - 23, 10, 2);
}
function plasterWall(x, a, b, w, h, r, cols) {
  vg(x, a, b, w, h, cols); tex(x, a, b, w, h, r, .22);
  for (let i = 0; i < w * h * .005; i++) ell(x, a + r() * w, b + r() * h, 2 + r() * 5, 1 + r() * 2, 'rgba(120,80,40,.12)');
  for (const qx of [a, a + w - 7]) for (let yy = b; yy < b + h - 2; yy += 6) { const ww = (yy / 6 | 0) % 2 ? 7 : 5, xx = qx === a ? a : a + w - ww; R(x, '#5a5650', xx, yy, ww, 6); R(x, rgb([168, 160, 146], (r() * 20 | 0) - 10), xx, yy, ww - 1, 5); R(x, 'rgba(255,250,235,.4)', xx, yy, ww - 1, 1); }
  R(x, '#6a5a48', a, b + h - 4, w, 3); R(x, '#a8927a', a, b + h - 4, w, 1);
}
function logWall(x, a, b, w, h, r) {
  for (let yy = b, i = 0; yy < b + h; yy += 6, i++) {
    const hh = Math.min(6, b + h - yy); vg(x, a, yy, w, hh, ['#b07a46', '#8a5a32', '#4e2e16']); R(x, '#2a160a', a, yy + hh - 1, w, 1);
    for (let k = 0; k < w / 5; k++) R(x, 'rgba(40,20,6,.35)', a + r() * w, yy + 1 + r() * 3, 3 + r() * 8, 1);
    for (const ex of [a - 3, a + w - 2]) { ell(x, ex + 2.5, yy + 3, 3, 3, '#2a160a'); ell(x, ex + 2.5, yy + 3, 2.2, 2.2, '#c89a64'); px(x, ex + 2, yy + 2, '#7a5030'); }
  }
}
function shopWindow(x, a, b, w, h, r) { // vitrine da padaria com pães
  R(x, '#2e1c10', a - 2, b - 2, w + 4, h + 4); R(x, '#6a4220', a - 1, b - 1, w + 2, h + 2);
  const gr = x.createLinearGradient(a, b, a + w, b + h); gr.addColorStop(0, '#b8d8e0'); gr.addColorStop(.5, '#4a6470'); gr.addColorStop(1, '#2a3a44'); x.fillStyle = gr; x.fillRect(a, b, w, h);
  glowW(x, a + w / 2, b + h * .7, w * .6, '255,190,110', .7);
  box3(x, a + 1, b + h - 6, w - 2, 2, 4, r, { top: ['#a87a46', '#86582e'], front: ['#6a4220', '#3a2210'], noShadow: true });
  for (let i = 0; i < 4; i++) bread(x, a + 5 + i * (w - 8) / 3.4, b + h - 7, 3, 2);
  R(x, '#5a3820', a + (w >> 1), b, 1, h - 6); x.strokeStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(a + 1, b + 6); x.lineTo(a + 6, b + 1); x.stroke();
}
function doorAwning(x, a, b, w) { for (let i = 0; i < w; i += 2) { const c = (i / 4 | 0) % 2 ? '#f2e6cc' : '#3a7a4a'; R(x, C.out, a + i, b - 1, 2, 8); R(x, c, a + i, b, 2, 6); if (i % 4 < 2) { R(x, c, a + i, b + 6, 2, 1); } } R(x, 'rgba(0,0,30,.25)', a, b + 7, w, 5); }
// ---------- Telhado de quatro águas: frente e as duas laterais fecham num volume só ----------
function telhas(x, type, pal, X0, Y0, W0, H0, r) { // textura reta de telha, palha ou ardósia num retângulo
  if (type === 'palha') {
    vg(x, X0, Y0, W0, H0, ['#e0c070', '#c49644', '#94702c']);
    for (let i = 0; i < W0 * H0 * .28; i++) R(x, r() < .5 ? 'rgba(255,236,170,.45)' : 'rgba(90,58,18,.4)', X0 + r() * W0, Y0 + r() * H0, 1, 3 + r() * 4);
    for (let yy = Y0 + 8; yy < Y0 + H0; yy += 9) { R(x, 'rgba(80,50,14,.5)', X0, yy, W0, 1); for (let xx = X0; xx < X0 + W0; xx += 3) R(x, r() < .5 ? '#d8b058' : '#8a6424', xx, yy + 1, 1, 1 + (r() * 2 | 0)); }
  } else if (type === 'ardosia') {
    R(x, '#56647e', X0, Y0, W0, H0);
    for (let yy = Y0, row = 0; yy < Y0 + H0; yy += 5, row++) for (let xx = X0 - (row % 2) * 4; xx < X0 + W0; xx += 8) { R(x, rgb([84, 96, 120], (r() * 30 | 0) - 15), xx + 1, yy, 7, 4); R(x, 'rgba(220,230,250,.28)', xx + 1, yy, 7, 1); R(x, '#232a3a', xx, yy, 1, 5); R(x, '#232a3a', xx, yy + 4, 8, 1); }
  } else {
    R(x, pal[1], X0, Y0, W0, H0);
    for (let yy = Y0 + 3, row = 0; yy < Y0 + H0 + 4; yy += 5, row++) {
      for (let xx = X0 - (row % 2) * 3; xx < X0 + W0; xx += 6) { const v = r(); x.fillStyle = v < .18 ? pal[0] : v < .6 ? pal[1] : pal[2]; x.beginPath(); x.ellipse(xx + 3, yy, 3, 3, 0, 0, Math.PI); x.fill(); R(x, 'rgba(255,230,200,.3)', xx + 1, yy - 2, 4, 1); R(x, 'rgba(20,8,4,.5)', xx, yy, 1, 2); }
      R(x, 'rgba(20,8,4,.3)', X0, yy + 3, W0, 1);
    }
  }
}
function hipRoof(x, o, sd, k, r) {
  const { a, b, w, rh } = o, palha = o.roofType === 'palha', pal = o.roof || TERRA, ov = palha ? 8 : 6, dy = sd * k, top = b - rh, inset = Math.round(Math.min(w * .2, rh * .42));
  const FL = [a - ov, b + 6], FR = [a + w + ov, b + 6], BL = [a - sd - ov + 1, b + 5 - dy], BR = [a + w + sd + ov - 1, b + 5 - dy], RL = [a + inset, top], RR = [a + w - inset, top];
  const linha = (pts, cor, lw) => { x.strokeStyle = cor; x.lineWidth = lw; x.lineJoin = 'round'; x.lineCap = 'round'; x.beginPath(); pts.forEach(([u, v], i) => i ? x.lineTo(u, v) : x.moveTo(u, v)); x.stroke(); };
  const contorno = [BL, FL, FR, BR, RR, RL];
  x.fillStyle = C.out; poly(x, contorno); x.fill(); linha([...contorno, BL], C.out, 3);
  const face = (pts, inclina, pivo, luz) => { // cada água: fiadas paralelas ao seu próprio beiral
    x.save(); poly(x, pts); x.clip();
    x.save(); if (inclina) x.transform(1, inclina, 0, 1, 0, -inclina * pivo);
    telhas(x, o.roofType, pal, a - sd - 12, top - dy - 12, w + sd * 2 + 24, rh + dy * 2 + 30, rng(o.a + pivo)); x.restore();
    vg(x, a - sd - 12, top, w + sd * 2 + 24, rh + 8, luz); x.restore();
  };
  face([BL, FL, RL], k, FL[0], ['rgba(255,232,180,.26)', 'rgba(255,232,180,.08)']);      // lateral esquerda, no sol
  face([FR, BR, RR], -k, FR[0], ['rgba(10,12,40,.38)', 'rgba(10,12,40,.52)']);          // lateral direita, na sombra
  face([FL, FR, RR, RL], 0, FL[0], ['rgba(255,240,210,.16)', 'rgba(0,0,0,.14)']);       // frente
  x.save(); poly(x, contorno); x.clip(); for (let i = 0; i < 14; i++) { const mx = a - sd + r() * (w + sd * 2), my = top + rh * .35 + r() * rh * .65; ell(x, mx, my, 2 + r() * 3, 1 + r(), 'rgba(84,112,46,.5)'); px(x, mx - 1, my - 1, 'rgba(150,180,80,.6)'); } x.restore();
  const capa = palha ? ['#6a4614', '#e8c878'] : o.roofType === 'ardosia' ? ['#2a3348', '#9aa8c0'] : [pal[0], pal[3]];
  for (const [p, q] of [[FL, RL], [FR, RR], [RL, RR]]) { const lw = p === RL ? 6 : 4; linha([p, q], C.out, lw + 2); linha([p, q], capa[0], lw); linha([[p[0], p[1] - 1], [q[0], q[1] - 1]], capa[1], 1.5); }
  for (let t = .06; t < 1; t += .09) R(x, 'rgba(20,8,4,.5)', RL[0] + (RR[0] - RL[0]) * t, top - 3, 1, 5);
  const beiral = [BL, FL, FR, BR];
  if (palha) for (let i = 0; i < 3; i++) { const [p, q] = [beiral[i], beiral[i + 1]], n = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2; for (let j = 0; j <= n; j++) { const u = p[0] + (q[0] - p[0]) * j / n, v = p[1] + (q[1] - p[1]) * j / n; R(x, r() < .5 ? '#b88a3c' : '#7a5420', u, v - 1, 1, 2 + (r() * 3 | 0)); } }
  else { linha(beiral, C.out, 3); linha(beiral.map(([u, v]) => [u, v - 1]), 'rgba(255,236,206,.45)', 1); }
}
const fundoCasa = o => Math.max(13, Math.min(20, Math.round(o.w * .09)));
function houseX(x, o, r) {
  const { a, b, w, wh, rh } = o, gy = b + wh, sh = Math.round(wh * (o.stone || .42));
  const sd = fundoCasa(o), k = .72; // profundidade das laterais (projeção oblíqua)
  soft(x, a + w / 2 + 8, gy + 3, w * .62, 9, .7);
  const lateral = sombra => { // parede do lado, recuando para o fundo
    R(x, C.out, -1, -1, sd + 2, wh + 2);
    if (o.wall === 'reboco') plasterWall(x, 0, 0, sd, wh - sh, r, o.paint); else if (o.wall === 'madeira') logWall(x, 0, 0, sd, wh - sh, r); else timberWall(x, 0, 0, sd, wh - sh, r);
    stoneWall(x, 0, wh - sh, sd, sh, r, o.stoneCol || [128, 130, 134]);
    hg(x, 0, 0, sd, wh, sombra);
    vg(x, 0, 0, sd, 16, ['rgba(8,6,20,.7)', 'rgba(8,6,20,0)']);
  };
  x.save(); x.transform(1, k, 0, 1, a - sd, b - sd * k); lateral(['rgba(16,18,46,.2)', 'rgba(16,18,46,.36)']); R(x, 'rgba(255,236,200,.3)', 0, 0, 1, wh); x.restore();
  x.save(); x.transform(1, -k, 0, 1, a + w, b); lateral(['rgba(12,16,44,.62)', 'rgba(12,16,44,.46)']); R(x, 'rgba(255,236,200,.18)', 0, 0, 1, wh); x.restore();
  // fachada
  R(x, C.out, a - 1, b - 1, w + 2, wh + 2);
  if (o.wall === 'reboco') plasterWall(x, a, b, w, wh - sh, r, o.paint); else if (o.wall === 'madeira') logWall(x, a, b, w, wh - sh, r); else timberWall(x, a, b, w, wh - sh, r);
  stoneWall(x, a, gy - sh, w, sh, r, o.stoneCol || [128, 130, 134]);
  // rodapé de pedra saliente: tampo iluminado e sombra logo acima
  R(x, 'rgba(10,8,20,.45)', a, gy - sh - 2, w, 2); R(x, C.out, a - 2, gy - sh, w + 3, 1); R(x, rgb(o.stoneCol || [128, 130, 134], 52), a - 2, gy - sh + 1, w + 3, 2);
  // quinas: pilar claro à esquerda (no sol) e aresta escura à direita
  R(x, 'rgba(255,240,215,.28)', a, b, 2, wh); R(x, 'rgba(8,8,24,.45)', a + w - 2, b, 2, wh);
  vg(x, a, b, w, 18, ['rgba(14,8,30,.78)', 'rgba(14,8,30,.35)', 'rgba(14,8,30,0)']); // sombra funda do beiral
  hg(x, a, b, w, wh, ['rgba(255,224,170,.16)', 'rgba(0,0,0,0)', 'rgba(10,10,40,.34)']);
  vg(x, a, gy - 9, w, 9, ['rgba(10,10,20,0)', 'rgba(10,10,20,.5)']);
  for (const q of o.win) winX(x, a + q[0], b + q[1], q[2] || 14, q[3] || 12, r, q[4]);
  for (const q of o.shop || []) shopWindow(x, a + q[0], b + q[1], q[2], q[3], r);
  const dw = o.dw || 20, dh = o.dh || 27; doorX(x, a + o.door, gy - dh, dw, dh, r, o.doorCol);
  if (o.doorAwn) doorAwning(x, a + o.door - 4, gy - dh - 9, dw + 8);
  hipRoof(x, o, sd, k, r);
  for (const c of o.chim || []) chimneyX(x, a + c, b - rh * .5, r);
}
function hangSign(x, ax, ay, icon) { // placa pendurada que balança com o vento
  R(x, '#2a2826', ax - 1, ay, 12, 2); px(x, ax + 10, ay - 1, '#2a2826');
  const ang = Math.sin(t0 * 1.7 + ax) * .06 + wind(ax, ay, t0) * .1;
  x.save(); x.translate(ax + 8, ay + 2); x.rotate(ang);
  R(x, '#2a2826', -6, 0, 1, 4); R(x, '#2a2826', 5, 0, 1, 4);
  R(x, C.out, -8, 3, 17, 12); vg(x, -7, 4, 15, 10, ['#9a6a3a', '#6a4220']); R(x, 'rgba(255,230,190,.35)', -7, 4, 15, 1);
  if (icon === 'bigorna') { R(x, '#2e2e30', -4, 7, 9, 2); R(x, '#2e2e30', -1, 9, 3, 2); R(x, '#2e2e30', -3, 11, 7, 1); R(x, '#8a8a90', -4, 7, 9, 1); }
  else if (icon === 'caneca') { R(x, '#2a1a0c', -4, 5, 7, 9); hg(x, -3, 6, 5, 7, ['#e8b450', '#a86a20']); R(x, '#fff8e0', -4, 5, 7, 2); R(x, '#2a1a0c', 3, 7, 3, 5); R(x, '#a86a20', 4, 8, 1, 3); }
  else { ell(x, 0, 9, 5, 3, '#3a1c08'); ell(x, 0, 8.5, 4.2, 2.4, '#e0a050'); R(x, '#f6d090', -2, 7, 2, 1); R(x, '#8a4a18', -1, 8, 3, 1); }
  x.restore();
}

// ---------- Construção: objetos da praça ----------
function apple(x, cx, cy, c) { ell(x, cx, cy, 2.4, 2.1, C.out); const g2 = x.createRadialGradient(cx - .8, cy - .8, 0, cx, cy, 2.2); g2.addColorStop(0, c[0]); g2.addColorStop(1, c[1]); x.fillStyle = g2; x.beginPath(); x.arc(cx, cy, 1.8, 0, 7); x.fill(); px(x, cx - 1, cy - 1, '#fff4e0'); }
function pie(x, cx, cy) { ell(x, cx, cy, 5, 2.6, C.out); ell(x, cx, cy - .5, 4.4, 2.1, '#c8823a'); ell(x, cx, cy - 1, 3.2, 1.4, '#e0902a'); for (let i = -2; i <= 2; i += 2) px(x, cx + i, cy - 1, '#f4c070'); px(x, cx - 2, cy - 2, '#fff0c0'); }
function mug(x, cx, cy) { R(x, C.out, cx - 2, cy - 4, 5, 6); hg(x, cx - 1, cy - 3, 3, 4, ['#c8a060', '#8a6230']); R(x, '#fff8e0', cx - 1, cy - 4, 3, 1); R(x, C.out, cx + 2, cy - 2, 2, 2); }
function stallBase(x, a, b, w, r, kind) {
  for (const px_ of [a + 2, a + w - 5]) { R(x, C.out, px_ - 1, b - 62, 5, 62); hg(x, px_, b - 62, 3, 62, ['#8a5a32', '#5a3418']); }
  if (kind === 'tortas') {
    box3(x, a, b, w, 8, 13, r, { top: ['#f2e6cc', '#d8c8a4'], front: ['#c84a5a', '#7a2030'], horizFront: true });
    for (let i = 0; i < w; i += 6) { R(x, '#f2e6cc', a + i, b + 8, 3, 13); }
    for (let i = 0; i < 4; i++) pie(x, a + 8 + i * 11, b + 3); bread(x, a + 12, b - 1, 4, 2.5); bread(x, a + 34, b - 1, 4, 2.5);
    pumpkin(x, a + w + 7, b + 18, 1); return;
  }
  if (kind === 'flores') {
    box3(x, a, b, w, 8, 13, r, { top: ['#c08a52', '#9a6a3c'], front: ['#8a5a32', '#4a2a14'], planksFront: 7 });
    for (let i = 0; i < 4; i++) { const cx = a + 8 + i * 13; cyl(x, cx, b - 1, 5, 6, ['#6a4022', '#a87a46', '#c89a64', '#5a3418'], r); for (let k = 0; k < 9; k++) { const fx = cx - 4 + r() * 8, fy = b - 6 - r() * 6; ell(x, fx, fy + 2, 1.6, 1.2, '#3d6a26'); ell(x, fx, fy, 1.6, 1.5, ['#f05a7a', '#f4d04a', '#ffffff', '#b48ad8', '#ff8a3a'][(r() * 5) | 0]); px(x, fx, fy, '#fff6d0'); } }
    // guirlandas de trigo penduradas na frente
    for (let i = 0; i < 3; i++) { const cx = a + 10 + i * 18; x.strokeStyle = '#c8a050'; x.lineWidth = 2; x.beginPath(); x.arc(cx, b + 14, 5, 0, 7); x.stroke(); x.strokeStyle = '#8a6420'; x.lineWidth = 1; x.beginPath(); x.arc(cx, b + 14, 5, .5, 2.5); x.stroke(); px(x, cx, b + 9, '#c83a30'); }
    for (let i = 0; i < 3; i++) { const bx = a - 8 + i * 4; ell(x, bx, b + 18, 3, 2, '#6a4022'); ell(x, bx, b + 16, 3, 2.4, ['#f05a7a', '#f4d04a', '#ffffff'][i]); }
    return;
  }
  if (kind === 'cidra') {
    box3(x, a, b, w, 8, 13, r, { top: ['#a87a46', '#86582e'], front: ['#5a7a3a', '#2a4a1e'], planksFront: 6 });
    for (let i = 0; i < 5; i++) mug(x, a + 6 + i * 9, b + 4);
    // barril deitado
    ell(x, a + w + 8, b + 12, 8, 8, C.out); ell(x, a + w + 8, b + 12, 7, 7, '#8a5a32'); ell(x, a + w + 8, b + 12, 4.5, 4.5, '#b07a45'); R(x, '#d8a848', a + w + 7, b + 17, 2, 4); x.strokeStyle = '#2e2c2c'; x.lineWidth = 1.5; x.beginPath(); x.arc(a + w + 8, b + 12, 6, 0, 7); x.stroke();
    for (let i = 0; i < 6; i++) apple(x, a - 6 + (i % 3) * 4, b + 16 + (i / 3 | 0) * 3, ['#ff7a5a', '#a01e14']);
    return;
  }
  box3(x, a, b, w, 8, 13, r, { top: ['#c08a52', '#9a6a3c'], front: ['#8a5a32', '#4a2a14'], planksFront: 7 });
  const rr = rng(a);
  if (kind === 'fruta') {
    for (let i = 0; i < 3; i++) { box3(x, a + 3 + i * 18, b - 3, 15, 5, 4, rr, { top: ['#a87a46', '#86582e'], front: ['#6a4220', '#3a2210'], noShadow: true }); for (let j = 0; j < 7; j++) apple(x, a + 6 + i * 18 + (j % 4) * 3 + (j > 3 ? 1.5 : 0), b - 3 + (j > 3 ? 0 : 2), i === 1 ? ['#f0e070', '#a09020'] : ['#ff7a5a', '#a01e14']); }
    pumpkin(x, a + w + 7, b + 18, 1.2); pumpkin(x, a - 6, b + 19, .9);
  } else {
    for (let i = 0; i < 4; i++) { const mx = a + 8 + i * 13; ell(x, mx, b + 1, 5.2, 4.6, C.out); const g2 = x.createRadialGradient(mx - 1, b - 1, 0, mx, b + 1, 5); g2.addColorStop(0, ['#f0d48a', '#e8c070', '#f4e0a0', '#d8a860'][i]); g2.addColorStop(1, '#8a6224'); x.fillStyle = g2; x.beginPath(); x.ellipse(mx, b + 1, 4.6, 4, 0, 0, 7); x.fill(); R(x, '#2a1608', mx - 3, b, 2, 1); R(x, '#2a1608', mx + 1, b, 2, 1); R(x, '#8a3a1a', mx - 1, b + 3, 2, 1); if (i === 2) { R(x, '#6a4a20', mx - 5, b - 4, 2, 3); R(x, '#6a4a20', mx + 3, b - 4, 2, 3); } }
    for (let i = 0; i < 6; i++) R(x, ['#c84a4a', '#4a8ac8', '#e0c040', '#6ab06a', '#c86ac8', '#f08a3a'][i], a + 4 + i * 8, b + 10, 6, 2);
    cyl(x, a + w + 6, b + 10, 5, 8, ['#4a2a14', '#8a5a32', '#b07a45', '#6a4022'], rr);
  }
}
function awning(x, a, b, w, cols) {
  const top = b - 62, n = w + 10, wn = wind(a, b, t0);
  for (let i = 0; i < n; i += 2) {
    const dy = Math.round(Math.sin(t0 * 3.4 + i * .32) * (.5 + Math.max(0, wn) * .7));
    const c = cols[(i / 6 | 0) % 2], xx = a - 5 + i;
    R(x, C.out, xx, top - 1, 2, 13 + dy); R(x, c, xx, top, 2, 11 + dy);
    if (i % 6 < 4) { R(x, c, xx, top + 11 + dy, 2, 2); R(x, C.out, xx, top + 13 + dy, 2, 1); } else R(x, C.out, xx, top + 11 + dy, 2, 1);
    R(x, 'rgba(255,255,240,.35)', xx, top, 2, 1); R(x, 'rgba(0,0,30,.22)', xx, top + 7 + dy, 2, 4);
  }
  x.fillStyle = 'rgba(10,10,40,.22)'; x.fillRect(a, b, w, 9); // sombra do toldo no balcão
}
function tent(x, a, b, w, cols) { // tenda de bico, com franja que balança
  const top = b - 72, wn = wind(a, b, t0);
  for (let i = 0; i <= w + 10; i++) {
    const xx = a - 5 + i, k = 1 - Math.abs(i - (w + 10) / 2) / ((w + 10) / 2), yy = top + Math.round((1 - k) * 12), c = cols[(i / 7 | 0) % 2];
    R(x, C.out, xx, yy - 1, 1, top + 22 - yy + 1); R(x, c, xx, yy, 1, top + 20 - yy); R(x, 'rgba(255,255,240,.25)', xx, yy, 1, 1);
    const dy = Math.round(Math.sin(t0 * 3 + i * .4) * (.5 + Math.max(0, wn) * .7)); if (i % 4 < 2) { R(x, cols[1], xx, top + 20 + dy, 1, 3); R(x, C.out, xx, top + 23 + dy, 1, 1); }
  }
  R(x, '#f0c040', a + w / 2 - 1, top - 6, 2, 6); x.fillStyle = '#c83a30'; x.beginPath(); x.moveTo(a + w / 2 + 1, top - 6); x.lineTo(a + w / 2 + 8 + Math.round(wn * 2), top - 4); x.lineTo(a + w / 2 + 1, top - 2); x.fill();
  x.fillStyle = 'rgba(10,10,40,.22)'; x.fillRect(a, b, w, 9);
}
function lampPost(x, cx, gy, r) {
  soft(x, cx + 3, gy, 6, 2, .5);
  box3(x, cx - 4, gy - 6, 8, 3, 4, r, { top: ['#5a5a60', '#3a3a40'], front: ['#2e2e34', '#18181c'], noShadow: true });
  R(x, C.out, cx - 2, gy - 40, 4, 35); hg(x, cx - 1, gy - 40, 2, 35, ['#5a5a64', '#22222a']);
  R(x, C.out, cx - 5, gy - 50, 10, 11); R(x, '#2a2a30', cx - 4, gy - 49, 8, 9);
  vg(x, cx - 3, gy - 48, 6, 7, ['#fff0c0', '#f0b050']); R(x, '#2a2a30', cx - .5, gy - 48, 1, 7);
  R(x, C.out, cx - 6, gy - 53, 12, 3); R(x, '#4a4a54', cx - 5, gy - 53, 10, 1); px(x, cx, gy - 55, '#2a2a30');
}
function bench(x, a, gy, r) {
  for (const lx of [a + 2, a + 21]) R(x, '#3a2210', lx, gy - 5, 3, 5);
  box3(x, a, gy - 10, 26, 5, 3, r, { top: ['#b07a46', '#8a5a32'], front: ['#6a4022', '#3a2210'], planksTop: 2 });
  R(x, C.out, a, gy - 19, 26, 6); vg(x, a + 1, gy - 18, 24, 4, ['#a8743e', '#6a4022']); for (const lx of [a + 2, a + 21]) R(x, '#4a2a14', lx, gy - 15, 3, 6);
}
function hay(x, a, gy, r) {
  box3(x, a, gy - 18, 26, 7, 11, r, { top: ['#f4d886', '#d8b056'], front: ['#c89a40', '#7a5a1c'], horizFront: true });
  for (let i = 0; i < 40; i++) { const xx = a + r() * 26, yy = gy - 18 + r() * 18; R(x, r() < .5 ? 'rgba(255,240,170,.55)' : 'rgba(110,70,10,.4)', xx, yy, 2 + r() * 3, 1); }
  for (const xx of [a + 7, a + 18]) { R(x, '#6a3a18', xx, gy - 18, 1, 18); }
  for (let i = 0; i < 6; i++) R(x, '#e8c870', a + r() * 26, gy - 19, 1, 2);
}
function cart(x, a, gy, r) {
  soft(x, a + 24, gy + 1, 30, 5, .5);
  R(x, '#3a2210', a + 40, gy - 14, 22, 2); // varal
  box3(x, a, gy - 24, 44, 8, 12, r, { top: ['#5a3418', '#3a2010'], front: ['#9a6a3c', '#5a3418'], planksFront: 8 });
  for (const [cx, cy, s] of [[8, -24, 1], [20, -26, 1.1], [32, -24, .95], [14, -20, .9], [28, -20, 1]]) pumpkin(x, a + cx, gy + cy, s);
  for (const wx of [a + 6, a + 36]) { ell(x, wx, gy - 5, 6.5, 6.5, C.out); ell(x, wx, gy - 5, 5.5, 5.5, '#6a4022'); ell(x, wx, gy - 5, 4, 4, '#3a2210'); for (let k = 0; k < 4; k++) { const an = k * Math.PI / 4; x.strokeStyle = '#8a5a32'; x.lineWidth = 1; x.beginPath(); x.moveTo(wx - Math.cos(an) * 4, gy - 5 - Math.sin(an) * 4); x.lineTo(wx + Math.cos(an) * 4, gy - 5 + Math.sin(an) * 4); x.stroke(); } ell(x, wx, gy - 5, 1.3, 1.3, '#c8a060'); }
}
function fence(x, a, gy, len) { // vãos desenhados emendados de mourão a mourão
  const n = Math.max(1, Math.round((len - 5) / 21)), passo = (len - 5) / n;
  x.fillStyle = 'rgba(24,30,10,.34)'; x.fillRect(a, gy - 1, len, 3);
  for (let i = 0; i < n; i++) { const im = CEN[i & 1 ? 'cerca2' : 'cerca1']; if (im) x.drawImage(im, a + 2 + i * passo, gy - 19, passo + .6, 20); }
  for (let i = 0; i <= n; i++) cen(x, 'mourao', a + 2.5 + i * passo, gy + 1);
}
function runeStone(x, cx, gy, r) {
  soft(x, cx + 5, gy + 1, 16, 4, .6);
  x.fillStyle = C.out; x.beginPath(); x.moveTo(cx - 11, gy); x.lineTo(cx - 9, gy - 22); x.lineTo(cx - 3, gy - 30); x.lineTo(cx + 6, gy - 28); x.lineTo(cx + 11, gy - 18); x.lineTo(cx + 12, gy); x.closePath(); x.fill();
  x.save(); x.clip();
  const g2 = x.createLinearGradient(cx - 10, gy - 30, cx + 12, gy); g2.addColorStop(0, '#a8aca8'); g2.addColorStop(.5, '#6e7472'); g2.addColorStop(1, '#3a403e'); x.fillStyle = g2; x.fillRect(cx - 12, gy - 31, 25, 32);
  tex(x, cx - 12, gy - 31, 25, 32, r, .4);
  for (let i = 0; i < 26; i++) ell(x, cx - 10 + r() * 22, gy - 30 + r() * 12 + (r() < .5 ? 16 : 0), 1.5 + r() * 2.5, 1 + r(), r() < .5 ? 'rgba(70,110,40,.8)' : 'rgba(110,150,60,.7)');
  x.restore();
}
// ---------- Placas de madeira: poste redondo no eixo e tábuas pregadas de frente ----------
function postePlaca(x, cx, gy, alt, r) {
  soft(x, cx + 5, gy + 1, 11, 3, .55);
  R(x, C.out, cx - 4, gy - alt - 1, 8, alt + 1); hg(x, cx - 3, gy - alt, 6, alt, ['#b08050', '#7a4e2a', '#452812']);
  for (let i = 0; i < alt / 3; i++) R(x, 'rgba(30,14,4,.5)', cx - 3 + r() * 5, gy - alt + r() * (alt - 4), 1, 2 + r() * 4);
  ell(x, cx, gy - alt - 1, 4, 2, C.out); ell(x, cx, gy - alt - 1.4, 3, 1.3, '#c89a64'); px(x, cx, gy - alt - 2, '#7a5030');
  for (let i = 0; i < 4; i++) { const X = cx - 8 + i * 5 + r() * 2, s0 = 2 + r() * 1.6; ell(x, X, gy + 1, s0 + .6, s0 * .7 + .6, C.out); ell(x, X, gy + 1, s0, s0 * .7, '#7a766a'); px(x, X - 1, gy, '#b0aca0'); }
  for (let i = 0; i < 16; i++) R(x, r() < .5 ? '#5d8c38' : '#86b450', cx - 11 + r() * 22, gy + 1 - r() * 4, 1, 2 + r() * 2);
}
function tabua(x, cx, y, w, h, dir, r, linhas) { // dir: 1 aponta à direita, -1 à esquerda, 0 reta
  const l = Math.round(cx - w / 2), rt = l + w, m = y + h / 2, tip = dir ? 7 : 0;
  const pts = [[l - (dir < 0 ? tip : 0), dir < 0 ? m : y], ...(dir < 0 ? [[l, y]] : []), [rt, y], ...(dir > 0 ? [[rt + tip, m]] : []), [rt, y + h], [l, y + h]];
  const forma = (ox, oy, c) => { x.fillStyle = c; poly(x, pts.map(([u, v]) => [u + ox, v + oy])); x.fill(); };
  forma(2, 3, 'rgba(14,10,6,.38)'); for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) forma(ox, oy, C.out); forma(0, 2, '#4a2a12');
  x.save(); poly(x, pts); x.clip(); vg(x, l - tip, y, w + tip * 2, h, ['#c8975a', '#a8763e', '#8a5c2c']);
  for (let i = 0; i < w * h / 14; i++) R(x, r() < .6 ? 'rgba(70,38,12,.32)' : 'rgba(255,224,170,.25)', l - tip + r() * (w + tip * 2), y + 1 + r() * (h - 2), 3 + r() * 9, 1);
  if (h > 14) { R(x, 'rgba(50,26,8,.55)', l - tip, m - .5, w + tip * 2, 1); R(x, 'rgba(255,224,170,.3)', l - tip, m + .5, w + tip * 2, 1); }
  R(x, 'rgba(255,232,190,.5)', l - tip, y, w + tip * 2, 1); R(x, 'rgba(30,14,4,.45)', l - tip, y + h - 2, w + tip * 2, 2); x.restore();
  for (const u of [l + 2, rt - 4]) { R(x, '#2a2826', u, m - 1, 2, 2); px(x, u, m - 1, '#b8b4a8'); }
  (linhas || []).forEach((t, n) => { const Y = y + Math.round((h - linhas.length * 8) / 2) + n * 8; letreiro(x, t, l + w / 2, Y + 1, 'rgba(255,230,180,.55)'); letreiro(x, t, l + w / 2, Y, '#2a1406'); });
}
function signPost(x, cx, gy, r) {
  postePlaca(x, cx, gy, 30, r); tabua(x, cx, gy - 28, 28, 12, 1, r);
  R(x, '#3a2210', cx - 8, gy - 24, 15, 1); R(x, '#3a2210', cx - 8, gy - 21, 10, 1);
}
function scarecrowBase(x, cx, gy) { // poste e cruzeta de madeira bruta
  soft(x, cx + 8, gy, 16, 4, .55);
  R(x, C.out, cx - 3, gy - 62, 6, 62); hg(x, cx - 2, gy - 62, 4, 62, ['#a07848', '#6a4a2a', '#3a2414']);
  for (let i = 0; i < 9; i++) R(x, 'rgba(30,16,6,.5)', cx - 2 + (i % 3), gy - 60 + i * 6, 1, 4);
  R(x, C.out, cx - 26, gy - 50, 52, 5); vg(x, cx - 25, gy - 49, 50, 3, ['#a07848', '#5a3a1e']);
  for (let i = 0; i < 6; i++) { R(x, i % 2 ? '#d8b860' : '#b89040', cx - 6 + i * 2, gy - 4 - (i % 3), 1, 4); } // palha no pé
}
function scarecrowTop(x, cx, gy) {
  const w = wind(cx, gy, t0), sw = Math.sin(t0 * 2.2 + cx) * .6 + w * .9;
  x.save(); x.translate(cx, gy - 36); x.rotate(sw * .02); x.translate(-cx, -(gy - 36));
  // camisa xadrez remendada, com mangas caídas e esfarrapadas
  const sh = gy - 52;
  for (const d of [-1, 1]) {
    const tip = Math.round(sw * 2 * d + Math.sin(t0 * 5 + d) * .6);
    x.fillStyle = C.out; x.beginPath(); x.moveTo(cx + d * 8, sh); x.lineTo(cx + d * 27 + tip, sh + 1); x.lineTo(cx + d * 26 + tip, sh + 9); x.lineTo(cx + d * 8, sh + 11); x.fill();
    x.save(); x.beginPath(); x.moveTo(cx + d * 8, sh + 1); x.lineTo(cx + d * 26 + tip, sh + 2); x.lineTo(cx + d * 25 + tip, sh + 8); x.lineTo(cx + d * 8, sh + 10); x.clip();
    R(x, '#9a3a2a', cx - 30, sh, 60, 12); for (let k = -30; k < 30; k += 4) R(x, 'rgba(40,10,6,.45)', cx + k, sh, 1, 12); for (let k = 0; k < 12; k += 4) R(x, 'rgba(40,10,6,.35)', cx - 30, sh + k, 60, 1); R(x, 'rgba(255,220,180,.25)', cx - 30, sh + 1, 60, 1); x.restore();
    for (let k = 0; k < 5; k++) R(x, k % 2 ? '#e8cc70' : '#c8a040', cx + d * (26 + k % 2) + tip - (d < 0 ? 1 : 0), sh + 3 + k, 1 + (k % 2), 1); // palha saindo do punho
  }
  // tronco
  R(x, C.out, cx - 10, sh - 1, 20, 24); hg(x, cx - 9, sh, 18, 22, ['#b84a34', '#9a3a2a', '#6a2418']);
  for (let k = -9; k < 9; k += 4) R(x, 'rgba(40,10,6,.45)', cx + k, sh, 1, 22); for (let k = 0; k < 22; k += 4) R(x, 'rgba(40,10,6,.35)', cx - 9, sh + k, 18, 1);
  R(x, '#6a5a3a', cx + 1, sh + 8, 6, 6); R(x, '#8a7a52', cx + 1, sh + 8, 6, 1); px(x, cx + 2, sh + 9, '#3a2a1a'); px(x, cx + 6, sh + 13, '#3a2a1a'); // remendo
  R(x, '#7a5a30', cx - 9, sh + 15, 18, 2); R(x, '#a8844a', cx - 9, sh + 15, 18, 1); // corda na cintura
  for (let k = 0; k < 9; k++) R(x, k % 2 ? '#e8cc70' : '#b89040', cx - 8 + k * 2, sh + 21 + (k % 3), 1, 3 + (k % 2)); // palha embaixo
  // cabeça de saco de estopa costurada
  const hy = sh - 9;
  ell(x, cx, hy, 8, 8.5, C.out); const gh = x.createRadialGradient(cx - 3, hy - 3, 1, cx, hy, 9); gh.addColorStop(0, '#e4cc98'); gh.addColorStop(.6, '#c4a46c'); gh.addColorStop(1, '#8a6c40'); x.fillStyle = gh; x.beginPath(); x.ellipse(cx, hy, 7, 7.5, 0, 0, 7); x.fill();
  for (let k = 0; k < 10; k++) px(x, cx - 6 + (k * 7) % 12, hy - 5 + (k * 5) % 11, 'rgba(90,64,30,.5)');
  R(x, '#2a1a10', cx - 4, hy - 1, 2, 2); R(x, '#2a1a10', cx + 2, hy - 1, 2, 2); px(x, cx - 4, hy - 2, '#2a1a10'); px(x, cx + 3, hy - 2, '#2a1a10'); // olhos em X
  for (let k = -3; k <= 3; k += 2) { px(x, cx + k, hy + 3, '#2a1a10'); px(x, cx + k + 1, hy + 4, '#2a1a10'); } // boca costurada
  R(x, '#8a6c40', cx - 3, hy + 7, 6, 2); R(x, '#5a3a20', cx - 4, hy + 6, 8, 1); // amarração no pescoço
  // chapéu de palha de aba larga, gasto
  ell(x, cx, hy - 6, 13, 3.6, C.out); ell(x, cx, hy - 6.5, 12, 2.8, '#c8a050'); ell(x, cx - 3, hy - 7.2, 7, 1.4, '#e4c070');
  R(x, C.out, cx - 6, hy - 14, 12, 8); vg(x, cx - 5, hy - 13, 10, 7, ['#e0bc68', '#a8823a']); R(x, '#7a3a2a', cx - 5, hy - 9, 10, 2);
  for (let k = 0; k < 4; k++) R(x, '#e8cc70', cx + 9 + k, hy - 5 + (k % 2), 1, 2);
  x.restore();
  // corvo pousado no braço (às vezes)
  if (Math.sin(t0 * .2) > -.3) { const bx = cx + 20 + Math.round(sw * 2), by = gy - 53; R(x, C.out, bx - 3, by - 4, 7, 5); R(x, '#20222a', bx - 2, by - 3, 5, 3); R(x, C.out, bx + 2, by - 7, 4, 4); R(x, '#2a2c36', bx + 3, by - 6, 2, 2); px(x, bx + 5, by - 5, '#c8a040'); px(x, bx + 3, by - 6, '#e0e0e0'); R(x, '#20222a', bx - 5, by - 2, 2, 1); }
}

// ---------- Fonte ----------
let FONT_PIL = null;
function buildFountain() {
  const r = rng(5), [c, x] = mk(40, 50); const cx = 20;
  cyl(x, cx, 18, 4, 24, ['#5e5c58', '#a8a49a', '#d0ccc0', '#c0bcb0'], r);
  cyl(x, cx, 12, 13, 4, ['#5e5c58', '#a8a49a', '#d8d4c8', '#c8c4b8'], r);
  ell(x, cx, 12, 11, 4, '#3e7a86'); ell(x, cx - 2, 11, 5, 1.5, 'rgba(220,250,255,.5)');
  cyl(x, cx, 4, 2, 7, ['#5e5c58', '#a8a49a', '#d8d4c8', '#c8c4b8'], r);
  FONT_PIL = c;
}
function fountainBase(x, r) { const cx = FX, cy = FY; cyl(x, cx, cy, 37, 10, ['#5a5852', '#a29e94', '#cfcabe', '#bcb8ac'], r); for (let i = 0; i < 12; i++) { const an = Math.PI * i / 11; R(x, 'rgba(20,20,30,.4)', cx - Math.cos(an) * 37, cy + 2 + Math.sin(an) * 14, 1, 9); } ell(x, cx, cy, 33, 11.5, '#1e3e48'); }
function fountainAnim(x) {
  const cx = FX, cy = FY;
  x.save(); x.beginPath(); x.ellipse(cx, cy, 33, 11.5, 0, 0, 7); x.clip();
  const g2 = x.createLinearGradient(0, cy - 12, 0, cy + 12); g2.addColorStop(0, '#2e6470'); g2.addColorStop(1, '#4e9aa4'); x.fillStyle = g2; x.fillRect(cx - 34, cy - 12, 68, 24);
  for (let i = 0; i < 9; i++) { const yy = cy - 10 + ((t0 * 5 + i * 2.6) % 22), xx = cx - 30 + ((i * 23 + t0 * 3) % 60); x.fillStyle = `rgba(210,245,255,${.18 + .12 * Math.sin(t0 * 3 + i)})`; x.fillRect(xx | 0, yy | 0, 6 + i % 3 * 3, 1); }
  for (let k = 0; k < 3; k++) { const rr = (t0 * 9 + k * 7) % 21; x.strokeStyle = `rgba(230,250,255,${(1 - rr / 21) * .55})`; x.lineWidth = 1; x.beginPath(); x.ellipse(cx, cy - 2, rr * 1.4 + 3, rr * .5 + 1, 0, 0, 7); x.stroke(); }
  for (let i = 0; i < 6; i++) if (Math.sin(t0 * 7 + i * 13) > .8) px(x, cx - 28 + i * 11, cy - 6 + (i * 7) % 12, '#ffffff');
  x.restore();
  x.drawImage(FONT_PIL, cx - 20, cy - 40);
  // água que transborda da taça de cima
  for (let i = 0; i < 10; i++) { const sx = cx - 11 + (i < 5 ? i * .6 : 22 - (i - 5) * .6) + (i < 5 ? 0 : 0), ph = (t0 * 2.2 + i * .37) % 1; for (let j = 0; j < 3; j++) { const p = (ph + j / 3) % 1; px(x, sx + (i < 5 ? -p * 2 : p * 2), cy - 25 + p * 24, `rgba(220,245,255,${.75 - p * .5})`); } }
  // jato do topo
  for (let i = 0; i < 22; i++) {
    const p = (t0 * 1.1 + i / 22) % 1, an = i * 2.39, vx = Math.cos(an) * 9;
    const X = cx + vx * p, Y = cy - 40 - 9 * p + 18 * p * p, a = .9 - p * .4;
    x.fillStyle = `rgba(225,248,255,${a})`; x.fillRect(X | 0, Y | 0, 1, 1 + (p > .5));
  }
  R(x, 'rgba(240,252,255,.9)', cx, cy - 45, 1, 6);
}

// ---------- Árvores ----------
const TREES = [];
function leafBlob(cr, P5, r, pine) {
  const S = Math.ceil(cr * 2 + 8), [c, x] = mk(S, S), m = S / 2;
  x.fillStyle = P5[0];
  if (pine) { // camada de pinheiro: triângulo com bordas serrilhadas
    x.beginPath(); x.moveTo(m, m - cr); for (let i = 0; i <= 10; i++) { const t = i / 10, xx = m - cr + t * cr * 2, yy = m + cr * .55 + ((i % 2) ? 2 : -1); x.lineTo(xx, yy); } x.closePath(); x.fill();
  } else {
    for (let i = 0; i < 14; i++) { const a = i / 14 * 7 + r() * .3; x.beginPath(); x.arc(m + Math.cos(a) * cr * .74, m + Math.sin(a) * cr * .66, cr * (.3 + r() * .16) + 1, 0, 7); x.fill(); }
    x.beginPath(); x.arc(m, m, cr * .8 + 1, 0, 7); x.fill();
  }
  x.globalCompositeOperation = 'source-atop';
  const g2 = x.createRadialGradient(m - cr * .45, m - cr * .55, 0, m, m, cr * 1.25); g2.addColorStop(0, P5[3]); g2.addColorStop(.5, P5[2]); g2.addColorStop(1, P5[1]); x.fillStyle = g2; x.fillRect(0, 0, S, S);
  for (let i = 0; i < cr * cr * 1.1; i++) {
    const a = r() * 7, d = Math.sqrt(r()) * cr, X = m + Math.cos(a) * d, Y = m + Math.sin(a) * d * .9;
    const lit = -(Math.cos(a) * .6 + Math.sin(a) * .8) * d / cr, k = lit + (r() - .5) * .9;
    x.fillStyle = k > .6 ? P5[4] : k > .12 ? P5[3] : k > -.4 ? P5[2] : P5[1];
    x.beginPath(); x.ellipse(X, Y, 1.7, 1.1, r() * 3, 0, 7); x.fill();
  }
  for (let i = 0; i < cr * 1.6; i++) { const a = r() * 7, d = Math.sqrt(r()) * cr * .9; R(x, P5[0], m + Math.cos(a) * d, m + Math.sin(a) * d, 1 + (r() < .3), 1); }
  x.globalCompositeOperation = 'source-over';
  return c;
}
function buildTree(t, r) {
  const s = t.s, pine = t.kind === 'pine';
  const P5 = t.kind === 'gold' ? ['#2e1206', '#7a320e', '#c0601c', '#ea9a36', '#ffd878'] : pine ? ['#081610', '#10261a', '#1a3a26', '#2a5236', '#4a7a50'] : ['#0e2414', '#1c4220', '#2e6628', '#4e8c34', '#9ccc5c'];
  const th = Math.round((pine ? 12 : 20) * s), tw = Math.max(4, Math.round((pine ? 4 : 6) * s)), W2 = tw + 18;
  const [tc, tx] = mk(W2, th + 8), mx = W2 / 2;
  tx.fillStyle = C.out; tx.beginPath(); tx.ellipse(mx, th + 3, tw / 2 + 6, 3, 0, 0, 7); tx.fill();
  for (const d of [-1, 1]) { tx.fillStyle = '#4a2e1a'; tx.beginPath(); tx.moveTo(mx + d * tw / 2, th - 5); tx.lineTo(mx + d * (tw / 2 + 6), th + 3); tx.lineTo(mx + d * tw / 4, th + 3); tx.fill(); }
  R(tx, C.out, mx - tw / 2 - 1, 0, tw + 2, th + 4);
  hg(tx, mx - tw / 2, 0, tw, th + 4, pine ? ['#6a4a34', '#4a3020', '#24160c'] : ['#9a7a58', '#6a4a30', '#3a2414']);
  for (let i = 0; i < tw * 2; i++) R(tx, 'rgba(30,16,6,.5)', mx - tw / 2 + r() * tw, r() * th, 1, 2 + r() * 5);
  for (let i = 0; i < 6; i++) R(tx, 'rgba(90,130,50,.7)', mx - tw / 2 + r() * tw * .5, th - r() * 6, 1, 1);
  t.trunk = tc; t.tox = -Math.round(W2 / 2); t.toy = -th - 4;
  t.cl = []; t.h = th;
  if (pine) {
    const n = 4, base = -th;
    for (let i = 0; i < n; i++) { const k = i / (n - 1), cr = (17 - k * 9) * s; t.cl.push({ cv: leafBlob(cr, P5, r, true), ox: 0, oy: base - 6 * s - i * 10 * s, k: .4 + k * .6, ph: i }); }
    t.rx = 18 * s; t.top = -th - 50 * s;
  } else {
    const RX = 22 * s, RY = 17 * s, cy0 = -th - RY * .75, n = 6 + (s * 2 | 0), pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * .4; pts.push([Math.cos(a) * RX * .6, cy0 + Math.sin(a) * RY * .5]); }
    pts.push([-RX * .22, cy0 - RY * .45]); pts.push([RX * .25, cy0 - RY * .38]); pts.push([0, cy0 + RY * .05]); pts.push([r() * 4 - 2, cy0 - RY * .7]);
    pts.sort((p, q) => p[1] - q[1]);
    for (const p of pts) { const cr = (9 + r() * 5) * s; t.cl.push({ cv: leafBlob(cr, P5, r, false), ox: p[0], oy: p[1], k: .55 + clamp((-p[1] - th) / (RY * 2), 0, 1) * .6, ph: r() * 7 }); }
    t.rx = RX * 1.1; t.top = cy0 - RY * 1.4;
  }
  // sombra no chão: copa projetada para a direita e com furos de luz
  const SW = Math.ceil(t.rx * 3 + 40), SH = Math.ceil(t.rx * 1.2 + 20), [sc, sx] = mk(SW, SH);
  sx.fillStyle = '#000';
  for (const c of t.cl) { const cr = c.cv.width / 2 - 4; sx.beginPath(); sx.ellipse(SW / 2 + c.ox * 1.1 - c.oy * .7, SH / 2 + (c.oy + th) * .12, cr * 1.05, cr * .55, 0, 0, 7); sx.fill(); }
  sx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < SW * SH * .01; i++) { sx.beginPath(); sx.ellipse(r() * SW, r() * SH, 1 + r() * 2.2, .8 + r() * 1.2, 0, 0, 7); sx.fill(); }
  sx.globalCompositeOperation = 'source-in'; sx.fillStyle = 'rgb(16,30,52)'; sx.fillRect(0, 0, SW, SH);
  t.sh = blurC(sc, 2); t.shx = -SW / 2 + 4; t.shy = -SH / 2 + 2;
}
function drawTreeShadow(x, t) {
  const w = wind(t.x, t.y, t0);
  x.globalAlpha = (t.kind === 'pine' ? .62 : .74) * (1 - DN.d * .6); x.drawImage(t.sh, Math.round(t.x + t.shx + w * 1.2), Math.round(t.y + t.shy)); x.globalAlpha = 1;
}
// na batalha, o que ficaria na frente de um lutador fica transparente (usa o lugar de origem, para não piscar no golpe)
const tapaLuta = (y, x0, y0, w, h) => !!BT && BT.units.some(u => u.hy < y && u.hx + 12 > x0 && u.hx - 12 < x0 + w && u.hy > y0 && u.hy - 34 < y0 + h);
function drawTree(x, t) {
  const n = t.kind === 'pine' ? 'pinheiro' : t.kind === 'gold' ? 'carvalho_ouro' : t.s <= .75 ? 'macieira' : 'carvalho', im = CEN[n]; if (!im) return;
  const W = im.width * t.s, H = im.height * t.s;
  const behind = P.room === 'vila' && P.y < t.y - 2 && P.y > t.y - H + 10 && Math.abs(P.x - t.x) < W / 2;
  x.save(); if (behind) x.globalAlpha = .5; if (tapaLuta(t.y, t.x - W * .36, t.y - H, W * .72, H)) x.globalAlpha = .3;
  x.translate(Math.round(t.x), Math.round(t.y) + 3); x.transform(1, 0, -wind(t.x, t.y, t0 + t.x * .013) * .022, 1, 0, 0); // o vento entorta a copa, a base fica
  if ((t.x | 0) & 1) x.scale(-1, 1);
  const A = assentado(n, 'relva'); x.drawImage(A, -W / 2 - BORDA * t.s, -H - BORDA * t.s, A.width * t.s, A.height * t.s); x.restore();
}

// ---------- Fonte e bancas ----------
function fonteArte(x) { soft(x, FX + 6, FY + 16, 46, 14, .55); cen(x, 'fonte', FX, FY + 24); } // água parada: só o som (Igor, 25/12)
const BANCAS = { fruta: 'banca_vermelha', flores: 'banca_rosa', mascara: 'banca_azul', tortas: 'banca_roxa', cidra: 'banca_verde' };
// [desenho, largura, altura, posições]: cabe entre a borda do toldo e a quina do balcão; a torta é achatada para deitar no tampo
const MERCADORIA = { flores: ['d_ban_flores', 24, 21, [-12, 12]], mascara: ['d_ban_mascaras', 42, 21, [0]], cidra: ['d_ban_canecas', 25, 18, [-1]] };
let TORTAS = null; // três tortas recortadas do desenho (sem o pano, que ficava em pé e tapava a vendedora)
function tortasNoBalcao(x, cx, base) {
  const im = CEN.d_ban_tortas; if (!im) return;
  TORTAS ||= [[221, 140, 128, 80, 172, 142, 78], [502, 68, 122, 65, 105, 138, 75], [448, 265, 133, 72, 310, 147, 78]].map(([tx, ty, rx, ry, py, prx, pry]) => {
    const fx = im.width / 736, fy = im.height / 464, x0 = tx - prx, y0 = ty - ry, w = prx * 2, h = py + pry - y0, [c, q] = mk(w / 2, h / 2);
    q.imageSmoothingEnabled = true; q.scale(.5, .5); q.translate(-x0, -y0); q.beginPath(); q.ellipse(tx, ty, rx, ry, 0, 0, 7); q.ellipse(tx, py, prx, pry, 0, 0, 7); q.clip();
    q.drawImage(im, x0 * fx, y0 * fy, w * fx, h * fy, x0, y0, w, h); return c; });
  x.imageSmoothingEnabled = true;
  TORTAS.forEach((c, i) => { const w = 13, h = w * c.height / c.width * .82, X = cx + (i - 1) * 14, Y = base + (i === 1 ? 1 : 0); soft(x, X + 1, Y - 1, 8, 2.5, .6); x.drawImage(c, X - w / 2, Y - h, w, h); });
}
function bancaArte(x, t) {
  const cx = t.a + t.w / 2, tampo = t.b - 9;
  soft(x, cx + 6, t.b + 21, 40, 8, .55); cen(x, BANCAS[t.kind], cx, t.b + 23);
  const m = MERCADORIA[t.kind]; // mercadoria apoiada no balcão, com sombra (a banca de frutas já vem cheia)
  if (t.kind === 'tortas') tortasNoBalcao(x, cx, tampo + 5);
  if (m) for (const dx of m[3]) { soft(x, cx + dx + 2, tampo + 5, m[1] * .52, 3, .55); cen(x, m[0], cx + dx, tampo + 6, m[1], m[2]); }
}

// ---------- Grama que balança ----------
const TUFT = {}, TUFTS = [];
function buildTuftSprites() {
  const types = {
    g: { cols: ['#2e5020', '#4a7a2c', '#629a38', '#84b84a'], n: 6, h: [4, 8] },
    G: { cols: ['#2a4a1e', '#3e6a26', '#568c32', '#76aa42'], n: 8, h: [6, 11] },
    y: { cols: ['#2e5020', '#4a7a2c', '#629a38'], n: 6, h: [4, 8], fl: '#f4d04a' },
    w: { cols: ['#2e5020', '#4a7a2c', '#629a38'], n: 6, h: [4, 8], fl: '#f6f2e6' },
    p: { cols: ['#2e5020', '#4a7a2c', '#629a38'], n: 6, h: [5, 9], fl: '#b48ad8' },
    o: { cols: ['#2e5020', '#4a7a2c', '#629a38'], n: 5, h: [5, 9], fl: '#ff7a3a' },
    j: { cols: ['#3e5a26', '#5a7a32', '#8a9a4a', '#b0b060'], n: 6, h: [10, 16], cat: true },
  };
  for (const k in types) {
    const T = types[k], rr = rng(77 + k.charCodeAt(0) * 7); TUFT[k] = [];
    const blades = [];
    for (let i = 0; i < T.n; i++) blades.push({ x: Math.round((i - (T.n - 1) / 2) * 1.5 + (rr() - .5) * 1.5), h: Math.round(T.h[0] + rr() * (T.h[1] - T.h[0])), c: T.cols[1 + ((rr() * (T.cols.length - 1)) | 0)], lean: (rr() - .5) * 2, fl: T.fl && rr() < .55 });
    blades.sort((a, b) => b.h - a.h);
    for (let b = -3; b <= 3; b++) {
      const [c, x] = mk(20, 22);
      for (const B of blades) {
        for (let j = 0; j < B.h; j++) { const f = j / B.h, off = Math.round((b * 1.2 + B.lean) * f * f); R(x, j < 2 ? T.cols[0] : (j > B.h - 3 && !T.cat ? T.cols[T.cols.length - 1] : B.c), 10 + B.x + off, 21 - j, 1, 1); }
        const off = Math.round(b * 1.2 + B.lean);
        if (B.fl) { R(x, T.fl, 10 + B.x + off - 1, 21 - B.h - 1, 2, 2); px(x, 10 + B.x + off, 21 - B.h - 1, '#fff8d0'); px(x, 10 + B.x + off - 1, 21 - B.h, 'rgba(0,0,0,.3)'); }
        if (T.cat) { R(x, '#4a2a12', 10 + B.x + off, 21 - B.h - 3, 2, 4); px(x, 10 + B.x + off, 21 - B.h - 3, '#7a4a22'); }
      }
      TUFT[k].push(c);
    }
  }
}
const TUFO = { g: 'd_capim', G: 'd_capim_alto', y: 'd_flor_a', w: 'd_flor_b', p: 'd_flor_b', o: 'd_flor_a', j: 'junco' };
let TUFOL = null; const PASSOS = 13;
function folhaTufos() { // cada tufo em 13 inclinações, na mesma folha
  const ks = Object.keys(TUFO), w = Math.ceil(Math.max(...ks.map(k => CEN[TUFO[k]].width))) + 8, h = Math.ceil(Math.max(...ks.map(k => CEN[TUFO[k]].height))) + 2, [c, x] = mk(w * PASSOS * 3, h * ks.length * 3); x.imageSmoothingEnabled = true;
  ks.forEach((k, j) => { for (let i = 0; i < PASSOS; i++) { x.setTransform(3, 0, 0, 3, (i * w + w / 2) * 3, (j * h + h - 1) * 3); x.transform(1, 0, -(i / 2 - 3) * .07, 1, 0, 0); cen(x, TUFO[k], 0, 1); } });
  TUFOL = { c: emAlta(c, w * PASSOS, h * ks.length, 3), w, h, l: Object.fromEntries(ks.map((k, j) => [k, j])) };
}
function drawTufts(x, cx, cy) {
  if (!TUFOL) folhaTufos(); const F = TUFOL;
  for (const t of TUFTS) {
    if (t.x < cx - 12 || t.x > cx + W + 12 || t.y < cy || t.y > cy + H + 24) continue;
    let b = wind(t.x, t.y, t0) * 1.6;
    const dx = t.x - P.x, dy = t.y - P.y, d = Math.hypot(dx, dy * 1.6);
    if (d < 14) b += Math.sign(dx || 1) * 3 * (1 - d / 14);
    x.drawImage(F.c, Math.round((clamp(b, -3, 3) + 3) * 2) * F.w, F.l[t.k] * F.h, F.w, F.h, t.x - F.w / 2, t.y - F.h + 1, F.w, F.h);
  }
}

// ---------- Pássaros, borboletas, folhas, fumaça, patos ----------
const BIRDS = [], FLIES = [], LEAVES = [], SMOKE = [], DUCKS = [];
let CONVO = null, callT = 2;
let FLOCK = [], flockT = 2.5, smokeT = 0, chirpT = 2;
function initLife() {
  for (const [hx, hy] of [[540, 590], [552, 594], [660, 432], [672, 438], [760, 470], [470, 470], [640, 590]]) BIRDS.push({ hx, hy, x: hx, y: hy, z: 0, st: 'g', ph: Math.random() * 7, dir: Math.random() < .5 ? -1 : 1, tm: Math.random() * 2, tx: hx, ty: hy });
  for (const [hx, hy] of [[150, 300], [330, 480], [960, 380], [1120, 520], [300, 680], [760, 660], [1120, 300]]) FLIES.push({ hx, hy, ph: Math.random() * 7, c: ['#fff6e0', '#f8d24a', '#ff9a40', '#a8d0ff'][(Math.random() * 4) | 0] });
  DUCKS.push({ a: 0, sp: .12, rx: 54, ry: 20, ph: 0 }, { a: 2.4, sp: .1, rx: 40, ry: 14, ph: 1 }, { a: 2.75, sp: .1, rx: 40, ry: 14, ph: 2, baby: 1 });
}
// Pipo e Lia no pega-pega, ao lado do lago: correm em roda, o ritmo varia, param para tomar fôlego e às vezes invertem quem foge
const PEGA = { a: 0, sentido: 1, t: 0, cx: 356, cy: 622, rx: 44, ry: 30 };
function brincar(dt) {
  const lia = NPC.lia, pipo = NPC.pipo; if (!lia || !pipo || P.room !== 'vila') return;
  const perto = [lia, pipo].some(n => Math.hypot(P.x - n.x, P.y - n.y) < 30) || (D && D.cur && (D.cur.s === 'lia' || D.cur.s === 'pipo'));
  PEGA.t += dt; if (PEGA.t > 8.5) { PEGA.t = 0; PEGA.sentido *= -1; lia.bub = { t: PEGA.sentido > 0 ? 'Não me pega!' : 'Agora é você!', until: t0 + 1.6 }; }
  const para = perto || PEGA.t > 7;
  if (!para) PEGA.a += dt * PEGA.sentido * (1.7 + .5 * Math.sin(t0 * 1.9));
  for (const [n, atraso] of [[lia, 0], [pipo, 1.7]]) {
    const q = PEGA.a - atraso * PEGA.sentido, X = PEGA.cx + Math.cos(q) * PEGA.rx + Math.sin(q * 3) * 5, Y = PEGA.cy + Math.sin(q) * PEGA.ry, dx = X - n.x, dy = Y - n.y, d = Math.hypot(dx, dy);
    const k = d > 3 ? Math.min(1, dt * 90 / d) : 1; // volta à roda andando, sem saltar
    n.x += dx * k; n.y += dy * k; n.corre = !para && d > .05;
    if (n.corre) { n.dir = Math.abs(dx) > Math.abs(dy) * .8 ? 1 : dy > 0 ? 0 : 2; if (n.dir === 1) n.flip = dx < 0; n.passo = (n.passo || 0) + d * k; }
    n.hopY = 0;
  }
}
function updLife(dt) {
  for (const b of BIRDS) {
    if (b.st === 'g') {
      b.tm -= dt; if (b.tm < 0) { b.tm = .8 + Math.random() * 2.2; b.tx = b.hx + (Math.random() - .5) * 18; b.ty = b.hy + (Math.random() - .5) * 10; }
      const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), av = 13 * avancoSalto((t0 * 3 + b.ph) % 1); if (d > 1) { b.x += dx / d * Math.min(d, av * dt); b.y += dy / d * Math.min(d, av * dt); b.dir = dx < 0 ? -1 : 1; b.walk = 1; } else b.walk = 0;
      if (Math.hypot(P.x - b.x, (P.y - b.y) * 1.3) < 36) { b.st = 'f'; const a = Math.atan2(b.y - P.y, b.x - P.x); b.vx = Math.cos(a) * 75 + (Math.random() - .5) * 40; b.vy = Math.sin(a) * 30 - 25; b.vz = 50 + Math.random() * 25; b.dir = b.vx < 0 ? -1 : 1; flap(); }
    } else if (b.st === 'f') { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.z > 170) { b.st = 'w'; b.tm = 7 + Math.random() * 6; } }
    else if (b.st === 'w') { b.tm -= dt; if (b.tm < 0 && Math.hypot(P.x - b.hx, P.y - b.hy) > 70) { b.st = 'l'; b.z = 130; b.x = b.hx - 260; b.y = b.hy - 50; b.dir = 1; } }
    else if (b.st === 'l') { const dx = b.hx - b.x, dy = b.hy - b.y, d = Math.hypot(dx, dy); if (d < 2) { b.st = 'g'; b.z = 0; b.tm = 0; } else { b.x += dx / d * 85 * dt; b.y += dy / d * 85 * dt; b.z = 130 * Math.min(1, d / 260); } if (Math.hypot(P.x - b.hx, P.y - b.hy) < 40) { b.st = 'f'; b.vx = -60; b.vy = -20; b.vz = 60; } }
  }
  flockT -= dt;
  if (flockT < 0 && DN.d < .5) { flockT = 12 + Math.random() * 9; const dir = Math.random() < .5 ? 1 : -1, y0 = cam.y + 40 + Math.random() * 130, x0 = dir > 0 ? cam.x - 40 : cam.x + W + 40; for (let i = 0; i < 7; i++) FLOCK.push({ x: x0 - dir * Math.abs(i - 3) * 10, y: y0 + (i - 3) * 7, z: 60 + Math.random() * 14, dir, vx: dir * (62 + Math.random() * 6), ph: Math.random() * 7, st: 'x' }); }
  FLOCK = FLOCK.filter(b => { b.x += b.vx * dt; b.y += Math.sin(t0 * 1.4 + b.ph) * 5 * dt; return b.x > cam.x - 120 && b.x < cam.x + W + 120; });
  // folhas caindo das árvores (mais nas rajadas)
  const gust = wind(cam.x + W / 2, cam.y + H / 2, t0);
  if (LEAVES.length < 40 && Math.random() < dt * (1.2 + Math.max(0, gust) * 3)) {
    const vis = TREES.filter(t => t.kind !== 'pine' && t.x > cam.x - 40 && t.x < cam.x + W + 40 && t.y > cam.y && t.y < cam.y + H + 80);
    if (vis.length) { const t = vis[(Math.random() * vis.length) | 0], c = t.cl[(Math.random() * t.cl.length) | 0]; LEAVES.push({ x: t.x + c.ox + (Math.random() - .5) * 16, y: t.y + 4 + Math.random() * 24, z: -c.oy - (t.y + 4 - t.y), life: 4, ph: Math.random() * 7, c: t.kind === 'gold' ? ['#ffb040', '#e07020', '#ffd060'][(Math.random() * 3) | 0] : ['#9ccc5c', '#e8c040', '#c07030'][(Math.random() * 3) | 0] }); }
  }
  for (const l of LEAVES) { if (l.z > 0) { l.z -= (9 + Math.sin(t0 * 3 + l.ph) * 4) * dt; l.x += (wind(l.x, l.y, t0) * 14 + Math.sin(t0 * 2.2 + l.ph) * 8) * dt; } else { l.z = 0; l.life -= dt; } }
  for (let i = LEAVES.length - 1; i >= 0; i--) if (LEAVES[i].life <= 0) LEAVES.splice(i, 1);
  // fumaça das chaminés
  smokeT -= dt;
  if (smokeT < 0) { smokeT = .22; for (const s of room.smoke || []) SMOKE.push({ x: s[0] + (Math.random() - .5) * 3, y: s[1], r: 2, a: s[2], vy: -9 - Math.random() * 4, c: s[3] }); }
  for (const p of SMOKE) { p.y += p.vy * dt; p.x += (5 + wind(p.x, p.y, t0) * 9) * dt; p.r += 3.2 * dt; p.a -= .1 * dt; }
  for (let i = SMOKE.length - 1; i >= 0; i--) if (SMOKE[i].a <= 0) SMOKE.splice(i, 1);
  for (const d of DUCKS) d.a += d.sp * dt;
  chirpT -= dt; if (chirpT < 0) { chirpT = 1.5 + Math.random() * 4; chirp(); }
  // vida no festival: conversas entre moradores e vendedores chamando fregueses
  const night = hourF() >= 20 || hourF() < 6.5;
  for (const k in VILL) { const n = NPC[k]; if (!!n.hidden !== night) { const on = n.x > cam.x - 30 && n.x < cam.x + W + 30 && n.y > cam.y - 40 && n.y < cam.y + H + 50; if (!on || P.room !== 'vila' || hourF() >= 21 || hourF() < 6) n.hidden = night; } }
  { const n = NPC.elias, some = !flags.treino || (!!flags.loja && night); if (!!n.hidden !== some && (!(n.x > cam.x - 30 && n.x < cam.x + W + 30 && n.y > cam.y - 40 && n.y < cam.y + H + 50) || hourF() >= 21 || hourF() < 6)) n.hidden = some; }
  if (!CONVO || t0 > CONVO.end) {
    if (Math.random() < dt * .6) {
      const opts = (noAto1() ? CONVOS2 : CONVOS).filter(c => !(c[0][0] === 'bram' && flags.trio) && c.every(l => !NPC[l[0]] || !NPC[l[0]].hidden)); const c = opts[(Math.random() * opts.length) | 0] || [];
      CONVO = { end: t0 + c.length * 2.2 }; c.forEach(([who, t], i) => { const n = NPC[who]; if (n) setTimeout(() => { n.bub = { t, until: t0 + 2.0 }; }, i * 2200); });
    }
  }
  callT -= dt; if (callT < 0) { callT = 3 + Math.random() * 3; const vs = Object.keys(VILL).filter(k => VILL[k].calls && !NPC[k].hidden && !(NPC[k].bub && t0 < NPC[k].bub.until)); const k = vs[(Math.random() * vs.length) | 0]; if (k) NPC[k].bub = { t: VILL[k].calls[(Math.random() * 2) | 0], until: t0 + 2.2, call: 1 }; }
  for (const k in VILL) { const n = NPC[k]; }
  brincar(dt);
}
function chirp() {
  if (!AC || P.room !== 'vila') return; const n = 2 + (Math.random() * 3 | 0), f0 = 2600 + Math.random() * 1600, t = AC.currentTime;
  for (let i = 0; i < n; i++) { const o = AC.createOscillator(), gn = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t + i * .09); o.frequency.exponentialRampToValueAtTime(f0 * 1.35, t + i * .09 + .05); gn.gain.setValueAtTime(.0001, t + i * .09); gn.gain.exponentialRampToValueAtTime(.012, t + i * .09 + .01); gn.gain.exponentialRampToValueAtTime(.0001, t + i * .09 + .07); o.connect(gn).connect(AC.destination); o.start(t + i * .09); o.stop(t + i * .09 + .08); }
}
function flap() {
  if (!AC) return; const t = AC.currentTime, len = .35, buf = AC.createBuffer(1, AC.sampleRate * len, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (.5 + .5 * Math.sin(i / AC.sampleRate * 70)) * (1 - i / d.length);
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(); f.type = 'bandpass'; f.frequency.value = 900; gn.gain.value = .05; s.buffer = buf; s.connect(f).connect(gn).connect(AC.destination); s.start(t);
}
function drawBirdShadow(x, b) {
  if (b.st === 'w' || b.z < 1) return; const a = .3 * (1 - Math.min(1, b.z / 170)); if (a < .03) return;
  x.fillStyle = `rgba(10,20,34,${a})`; x.beginPath(); x.ellipse(b.x + b.z * .45, b.y + 1, 3 + b.z * .015, 1.3, 0, 0, 7); x.fill();
}
function drawBird(x, b) {
  if (b.st === 'w') return; const X = Math.round(b.x), Y = Math.round(b.y - b.z), d = b.dir;
  if (b.z < 1 && CEN.passaro) {
    const u = (t0 * 3 + b.ph) % 1, c = (t0 * .22 + b.ph) % 1, pulo = b.walk ? alturaSalto(u) * 2.6 : 0;
    const q = b.walk ? quadroDe('passaro', SALTO(u)) : quadroDe('bica', c < .4 ? [1, 2, 2, 1, 2, 2, 1, 3][c * 20 | 0] : 0);
    x.fillStyle = 'rgba(10,6,2,.35)'; x.beginPath(); x.ellipse(X + 1, Y, 4, 1.4, 0, 0, 7); x.fill();
    x.save(); x.translate(X, Y - pulo); x.scale(d, 1); cen(x, q || 'passaro', 0, 2); x.restore();
  } else if (b.z < 1) {
    const peck = !b.walk && Math.sin(t0 * 5 + b.ph) > .55, hop = b.walk && Math.sin(t0 * 20 + b.ph) > 0 ? 1 : 0;
    x.fillStyle = 'rgba(10,6,2,.35)'; x.beginPath(); x.ellipse(X + 1, Y, 4, 1.4, 0, 0, 7); x.fill();
    const y = Y - hop;
    R(x, C.out, X - 4, y - 5, 8, 4); R(x, '#8a8e9c', X - 3, y - 5, 6, 3); R(x, '#b8bcc8', X - 3 + (d < 0 ? 2 : 0), y - 5, 3, 1); R(x, '#5e6272', X - 2 - d, y - 4, 3, 1);
    R(x, '#4a4e5c', X - d * 4 - (d > 0 ? 1 : 0), y - 4, 2, 1);
    const hx = X + d * 3, hy = y - (peck ? 3 : 6);
    R(x, C.out, hx - 1, hy - 1, 3, 3); R(x, '#70788a', hx - 1, hy - 1, 2, 2); px(x, hx + d * 2, hy, '#e0a040'); px(x, hx + (d > 0 ? 1 : -1), hy - 1, '#1a1a1a');
    px(x, X + d * 2, y - 4, '#5aa090'); px(x, X + d * 2, y - 3, '#9a6ab0'); px(x, X - 1, y - 1, '#d05040'); px(x, X + 1, y - 1, '#d05040');
  } else if (CEN.b_voa0) {
    const u = (t0 * 4.2 + b.ph) % 1; // o corpo sobe quando a asa desce
    x.save(); x.translate(X, b.y - b.z + Math.cos(u * 6.28) * .9); x.scale(d, 1); cen(x, quadroDe('voa', u * 4 | 0), 5, BICHO.voa.baixo); x.restore();
  } else {
    const fl = ((t0 * 13 + b.ph * 3) | 0) % 3, dark = b.st === 'x';
    const body = dark ? '#23262e' : '#4a4e5c', wing = dark ? '#3a3e4a' : '#7a8090';
    R(x, body, X - 2, Y - 1, 5, 2); px(x, X + d * 3, Y - 1, body); px(x, X - d * 3, Y, body);
    if (fl === 0) { R(x, wing, X - 4, Y - 4, 2, 1); R(x, wing, X - 3, Y - 3, 2, 1); R(x, wing, X + 3, Y - 4, 2, 1); R(x, wing, X + 2, Y - 3, 2, 1); }
    else if (fl === 1) { R(x, wing, X - 6, Y - 1, 4, 1); R(x, wing, X + 3, Y - 1, 4, 1); }
    else { R(x, wing, X - 5, Y + 1, 3, 1); R(x, wing, X + 3, Y + 1, 3, 1); }
  }
}
function flyPos(f) { return [f.hx + Math.sin(t0 * .6 + f.ph) * 26 + Math.sin(t0 * 1.9 + f.ph * 2) * 7, f.hy + Math.cos(t0 * .45 + f.ph) * 15, 9 + Math.sin(t0 * 2.6 + f.ph) * 4]; }
function drawFly(x, f, shadowOnly) {
  if (DN.d > .55) return;
  const [X, Y, z] = flyPos(f);
  if (shadowOnly) { x.fillStyle = 'rgba(10,20,30,.22)'; x.fillRect(Math.round(X + z * .4) - 1, Math.round(Y), 3, 1); return; }
  if (CEN.b_laranja0) {
    const u = (t0 * 3.4 + f.ph) % 1, vai = Math.cos(t0 * .6 + f.ph) * 15.6 + Math.cos(t0 * 1.9 + f.ph * 2) * 13.3; if (Math.abs(vai) > 2.5) f.dir = vai < 0 ? -1 : 1; // olha para onde voa
    x.save(); x.translate(X, Y - z + Math.cos(u * 6.28)); x.scale(f.dir || 1, 1); cen(x, quadroDe('laranja', u * 4 | 0), 0, BICHO.laranja.baixo); x.restore(); return;
  }
  const o = Math.sin(t0 * 22 + f.ph) > 0, xx = Math.round(X), yy = Math.round(Y - z);
  px(x, xx, yy, '#2a1a10'); px(x, xx, yy + 1, '#2a1a10');
  if (o) { R(x, f.c, xx - 2, yy - 1, 2, 2); R(x, f.c, xx + 1, yy - 1, 2, 2); px(x, xx - 2, yy - 1, '#1a1a1a'); }
  else { R(x, f.c, xx - 1, yy - 2, 1, 2); R(x, f.c, xx + 1, yy - 2, 1, 2); }
}
function drawLeaf(x, l) {
  const X = Math.round(l.x), Y = Math.round(l.y - l.z), a = l.z > 0 ? 1 : Math.min(1, l.life / 1.5);
  if (l.z > 0) { x.fillStyle = 'rgba(10,20,30,.18)'; x.fillRect(Math.round(l.x + l.z * .4), Math.round(l.y), 2, 1); }
  x.globalAlpha = a; x.fillStyle = l.c; Math.sin(t0 * 7 + l.ph) > 0 ? x.fillRect(X, Y, 2, 1) : x.fillRect(X, Y, 1, 2); x.globalAlpha = 1;
}
function drawSmoke(x) {
  for (const p of SMOKE) { const c = p.c || '230,228,222'; x.fillStyle = `rgba(${c},${p.a})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); x.fillStyle = `rgba(255,255,255,${p.a * .5})`; x.beginPath(); x.arc(p.x - p.r * .3, p.y - p.r * .3, p.r * .5, 0, 7); x.fill(); }
}
function drawPond(x) {
  const [cx, cy, rx, ry] = POND;
  x.save(); x.beginPath(); x.ellipse(cx, cy, rx - 3, ry - 3, 0, 0, 7); x.clip();
  for (const d of DUCKS) {
    const X = cx + 10 + Math.cos(d.a) * d.rx, Y = cy + Math.sin(d.a) * d.ry, dir = -Math.sin(d.a) > 0 ? 1 : -1, s = d.baby ? .6 : 1;
    x.strokeStyle = 'rgba(230,250,255,.4)'; x.beginPath(); x.moveTo(X - dir * 3, Y + 1); x.lineTo(X - dir * 10, Y - 2); x.moveTo(X - dir * 3, Y + 2); x.lineTo(X - dir * 10, Y + 5); x.stroke();
    const bob = Math.sin(t0 * 2 + d.ph) > 0 ? 0 : 1, Xr = Math.round(X), Yr = Math.round(Y) + bob;
    x.save(); x.translate(Xr, 0); x.scale(dir, 1);
    const c = (t0 * .09 + d.ph * .31) % 1, n = quadroDe('pato', c > .88 ? 3 : [0, 1, 0, 2][(t0 * 1.7 + d.ph) % 4 | 0]) || 'pato', im = CEN[n]; // estica e recolhe o pescoço ao remar; às vezes leva o bico à água
    if (im) cen(x, n, 0, Yr + 3 * s, im.width * s, im.height * s); x.restore();
  }
  x.restore();
}
function bubble(x, n) {
  const im = IMG[n.img]; if (!im) return; x.font = '7px "Pixelify Sans", monospace'; const tw = Math.ceil(x.measureText(n.bub.t).width), w = tw + 8, h = 11;
  const bx = Math.round(n.x - w / 2), by = Math.round(n.y - im.height - 14 - (n.hopY || 0));
  const a = Math.min(1, (n.bub.until - t0) * 4); x.globalAlpha = a;
  x.fillStyle = C.out; x.fillRect(bx - 1, by, w + 2, h); x.fillRect(bx, by - 1, w, h + 2);
  x.fillStyle = n.bub.call ? '#fff4d8' : '#f2ead8'; x.fillRect(bx, by, w, h);
  x.fillStyle = C.out; x.beginPath(); x.moveTo(n.x - 3, by + h); x.lineTo(n.x + 3, by + h); x.lineTo(n.x, by + h + 4); x.fill(); x.fillStyle = n.bub.call ? '#fff4d8' : '#f2ead8'; x.fillRect(Math.round(n.x) - 2, by + h - 1, 4, 2); x.fillRect(Math.round(n.x) - 1, by + h + 1, 2, 1);
  x.fillStyle = '#2a1a10'; x.textBaseline = 'alphabetic'; x.fillText(n.bub.t, bx + 4, by + (h + x.measureText('H').actualBoundingBoxAscent) / 2); x.globalAlpha = 1; // centrado pela maiúscula, igual em qualquer fonte instalada
}
function drawBunting(x, p0, p1, cols) {
  const sag = 16 + Math.max(0, wind(p0[0], p0[1], t0)) * 3, n = Math.round((p1[0] - p0[0]) / 9);
  x.strokeStyle = '#3a2a1a'; x.lineWidth = 1; x.beginPath();
  const pt = t => [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t + Math.sin(t * Math.PI) * sag + Math.sin(t0 * 2 + t * 6) * .8];
  for (let i = 0; i <= 30; i++) { const q = pt(i / 30); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } x.stroke();
  for (let i = 1; i < n; i++) {
    const q = pt(i / n), w = wind(q[0], q[1], t0 + i * .1), sw = Math.round(w * 2 + Math.sin(t0 * 4 + i) * .8);
    x.save(); x.translate(q[0], q[1] - 1); x.transform(1, 0, sw * .06, 1, 0, 0); if (i & 1) x.scale(-1, 1); cen(x, i % 3 === 0 ? tingida('d_bandeira', 'hue-rotate(150deg)') : 'd_bandeira', 0, 10, 8, 10); x.restore();
  }
}

// ---------- Montagem da vila ----------
function inEll(X, Y, e, k = 1) { return ((X - e[0]) / e[2]) ** 2 + ((Y - e[1]) / e[3]) ** 2 < k; }
const STALLS = [
  { a: 470, b: 372, w: 56, kind: 'fruta', cols: ['#c83a30', '#f2e6cc'], v: 'abel' },
  { a: 582, b: 372, w: 56, kind: 'flores', cols: ['#e07aa0', '#f2e6cc'], v: 'nina' },
  { a: 694, b: 372, w: 56, kind: 'mascara', cols: ['#2a7a7a', '#f2e6cc'], v: 'celeste' },
  { a: 462, b: 548, w: 56, kind: 'tortas', cols: ['#7a3a8a', '#f0c040'], v: 'rosa' },
  { a: 694, b: 548, w: 56, kind: 'cidra', cols: ['#3a7a3a', '#f2e6cc'], v: 'hugo' },
];
const LAMPS = [[440, 380], [780, 380], [440, 592], [780, 592]], BENCHES = [[518, 490], [676, 490], [1300, 442], [1580, 442], [318, 586]];
const inPlaza = (X, Y, m = 0) => X > PLAZA[0] - m && X < PLAZA[0] + PLAZA[2] + m && Y > PLAZA[1] - m && Y < PLAZA[1] + PLAZA[3] + m;
// ---------- Vila: cerca viva, jardins, mobiliário da rua ----------
const HEDGE = [], HSOL = [];
const STREETLAMPS = [[200, 456], [282, 456], [960, 456], [1180, 456], [1520, 456], [1740, 456], [760, 692], [1060, 694], [1500, 694]];
const TABLES = [[1352, 324], [1492, 324]];
const BUSHES = [[398, 334, 0], [822, 334, 1], [398, 630, 2], [822, 630, 0], [560, 330, 1], [668, 330, 2], [1386, 292, 0], [1460, 292, 2], [1582, 268, 1], [1750, 268, 0]];
function hedgeChunk(x, cx, gy, w, r) { // cerca viva: tampo de folhas iluminado e frente na sombra
  const a = cx - w / 2;
  soft(x, cx + 3, gy + 1, w * .66, 3.5, .55);
  R(x, '#10240c', a - 1, gy - 16, w + 2, 17);
  vg(x, a, gy - 9, w, 9, ['#2a4e20', '#152a10']);
  for (let i = 0; i < w * .8; i++) { const X = a + r() * w, Y = gy - 8 + r() * 7; px(x, X, Y, r() < .5 ? 'rgba(80,130,50,.55)' : 'rgba(6,16,4,.5)'); }
  for (let i = 0; i < w * 1.7; i++) { const X = a + r() * w, Y = gy - 15 + r() * 7; ell(x, X, Y, 1.7 + r() * 1.5, 1.3 + r(), ['#3a6a2a', '#4a8032', '#5a963a', '#30602a'][(r() * 4) | 0]); }
  for (let i = 0; i < w * .8; i++) px(x, a + r() * w, gy - 16 + r() * 4, r() < .5 ? '#90cc62' : '#b8e47c');
  R(x, 'rgba(6,14,4,.55)', a, gy - 1, w, 1);
  if (r() < .45) { const X = a + 2 + r() * (w - 4), Y = gy - 13 + r() * 5, c = ['#f4f0e0', '#f0a0c0', '#f8d860'][(r() * 3) | 0]; px(x, X, Y, c); px(x, X + 1, Y + 1, c); }
}
function flowerBush(x, cx, gy, kind, r) { // roseira / hortênsia / girassóis
  soft(x, cx + 3, gy + 1, 11, 3.5, .6);
  ell(x, cx, gy - 7, 10, 8, '#10240c');
  for (let i = 0; i < 26; i++) { const a = r() * 7, d = Math.sqrt(r()) * 8; ell(x, cx + Math.cos(a) * d, gy - 7 + Math.sin(a) * d * .8, 2.2, 1.8, ['#2e5a24', '#3e7230', '#4e8a38'][(r() * 3) | 0]); }
  const C2 = [['#e04860', '#ff8aa0', '#fff0f0'], ['#6a7ae0', '#9aa8ff', '#e8ecff'], ['#f0b020', '#ffd860', '#6a3a10']][kind];
  for (let i = 0; i < 14; i++) { const a = r() * 7, d = Math.sqrt(r()) * 7, X = cx + Math.cos(a) * d, Y = gy - 9 + Math.sin(a) * d * .7; ell(x, X, Y, 1.4, 1.2, C2[0]); px(x, X - .5, Y - .5, C2[1]); if (kind === 2) px(x, X, Y, C2[2]); }
  vg(x, cx - 10, gy - 6, 20, 6, ['rgba(6,12,24,0)', 'rgba(6,12,24,.45)']);
}
function tavernTable(x, cx, gy, r) {
  for (const sx of [-16, 12]) box3(x, cx + sx, gy - 6, 6, 3, 4, r, { top: ['#a8743e', '#86582e'], front: ['#5a3418', '#3a2210'] });
  for (const lx of [cx - 9, cx + 7]) R(x, '#3a2210', lx, gy - 8, 2, 8);
  box3(x, cx - 12, gy - 16, 24, 8, 4, r, { top: ['#b88250', '#94643a'], front: ['#6a4022', '#3a2210'], planksTop: 3 });
  mug(x, cx - 5, gy - 10); mug(x, cx + 5, gy - 12);
}
function well(x, cx, gy, r) {
  soft(x, cx + 9, gy + 1, 30, 9, .7);
  ell(x, cx, gy - 1, 24, 8, '#6a6458'); ell(x, cx, gy - 2, 22, 7, '#8a8478'); // calçada em volta
  const rx = 18, ry = 7, boca = gy - 17;
  x.fillStyle = C.out; x.beginPath(); x.ellipse(cx, gy - 4, rx + 1, ry + 1, 0, 0, Math.PI); x.lineTo(cx - rx - 1, boca); x.lineTo(cx + rx + 1, boca); x.fill();
  for (let row = 0; row < 3; row++) for (let i = -1; i < 9; i++) { // parede de pedras, uma a uma, seguindo a curva
    const u0 = Math.max(0, Math.PI * (i + (row % 2) * .5) / 8), u1 = Math.min(Math.PI, Math.PI * (i + 1 + (row % 2) * .5) / 8); if (u1 <= u0) continue;
    const p = (u, h) => [cx - Math.cos(u) * rx, boca + h + Math.sin(u) * ry], h0 = row * 4.4, luz = 26 - (u0 + u1) * 15 + (r() * 18 | 0) - 9;
    poly(x, [p(u0 + .02, h0), p(u1 - .02, h0), p(u1 - .02, h0 + 3.7), p(u0 + .02, h0 + 3.7)]); x.fillStyle = rgb([136, 130, 118], luz); x.fill();
    const [X, Y] = p((u0 + u1) / 2, h0); R(x, 'rgba(255,248,230,.4)', X - 2, Y + .5, 4, 1);
    if (r() < .2 && row === 2) ell(x, X, Y + 3, 2.5, 1.2, '#5a7a30');
  }
  ell(x, cx, boca, rx + 3, ry + 2, C.out); ell(x, cx, boca, rx + 2, ry + 1, '#b8b2a4'); // coroa de pedra
  for (let i = 0; i < 12; i++) { const u = i / 12 * Math.PI * 2; x.strokeStyle = 'rgba(40,36,30,.55)'; x.lineWidth = .8; x.beginPath(); x.moveTo(cx + Math.cos(u) * 13, boca + Math.sin(u) * 4.6); x.lineTo(cx + Math.cos(u) * 20, boca + Math.sin(u) * 8); x.stroke(); }
  ell(x, cx, boca, 13, 4.6, C.out); ell(x, cx, boca + .6, 12, 3.8, '#0a161c'); ell(x, cx - 3, boca + 1.4, 5, 1.3, 'rgba(130,190,210,.4)');
  for (const u of [cx - 17, cx + 14]) { R(x, C.out, u - 1, gy - 50, 5, 36); hg(x, u, gy - 49, 3, 34, ['#b07a46', '#4a2a14']); ell(x, u + 1.5, boca + 1, 3, 1.4, 'rgba(20,16,10,.5)'); }
  R(x, C.out, cx - 14, gy - 37, 28, 6); vg(x, cx - 13, gy - 36, 26, 4, ['#c09060', '#8a5a32', '#4a2a14']); // sarilho com a corda enrolada
  for (let i = -5; i <= 5; i += 2) R(x, '#d8c090', cx + i, gy - 37, 1, 5);
  R(x, '#2a2826', cx + 17, gy - 35, 5, 2); R(x, '#2a2826', cx + 21, gy - 35, 2, 7); R(x, '#8a5a32', cx + 20, gy - 29, 5, 2); // manivela
  R(x, '#c8b080', cx - 1, gy - 32, 1, 8);
  R(x, C.out, cx - 6, gy - 25, 11, 10); hg(x, cx - 5, gy - 24, 9, 8, ['#b07a46', '#6a4022']); R(x, '#3a3a40', cx - 5, gy - 22, 9, 1); R(x, '#3a3a40', cx - 5, gy - 18, 9, 1); ell(x, cx - .5, gy - 24, 4.5, 1.4, '#1a2a30');
  const topo = gy - 68, beira = gy - 47; // telhadinho de duas águas, com telhas
  x.fillStyle = C.out; poly(x, [[cx - 27, beira + 2], [cx - 14, topo - 1], [cx + 14, topo - 1], [cx + 27, beira + 2]]); x.fill();
  x.save(); poly(x, [[cx - 25, beira], [cx - 13, topo], [cx + 13, topo], [cx + 25, beira]]); x.clip(); telhas(x, 'telha', TERRA, cx - 26, topo, 52, beira - topo, r);
  hg(x, cx - 26, topo, 52, beira - topo, ['rgba(255,230,180,.28)', 'rgba(0,0,0,0)', 'rgba(10,10,40,.45)']); x.restore();
  R(x, C.out, cx - 15, topo - 3, 30, 5); R(x, TERRA[3], cx - 14, topo - 2, 28, 1); R(x, TERRA[0], cx - 14, topo - 1, 28, 2);
  R(x, 'rgba(255,236,206,.45)', cx - 25, beira - 1, 50, 1); R(x, C.out, cx - 25, beira, 50, 2);
}
function forestGate(x, a, gy, r) { // portão de tábuas trancado com corrente
  for (const px2 of [a, a + 56]) { soft(x, px2 + 4, gy, 4, 1.5, .5); R(x, C.out, px2 - 1, gy - 26, 7, 27); hg(x, px2, gy - 25, 5, 25, ['#b07a46', '#5a3418']); R(x, '#d8a868', px2, gy - 26, 5, 1); }
  for (let i = 0; i < 2; i++) { const x0 = a + 6 + i * 25; R(x, C.out, x0, gy - 22, 25, 19); for (let k = 0; k < 5; k++) { vg(x, x0 + 1 + k * 5, gy - 21, 4, 17, ['#a8743e', '#6a4022']); R(x, 'rgba(255,230,190,.25)', x0 + 1 + k * 5, gy - 21, 1, 17); } x.strokeStyle = '#5a3418'; x.lineWidth = 2; x.beginPath(); x.moveTo(x0 + 2, gy - 5); x.lineTo(x0 + 23, gy - 20); x.stroke(); }
  for (let k = 0; k < 6; k++) ell(x, a + 28 + (k - 2.5) * 2.4, gy - 13 + Math.abs(k - 2.5) * .8, 1.4, 1.2, k % 2 ? '#8a8a90' : '#4a4a50');
  R(x, '#3a3a40', a + 27, gy - 12, 4, 5); R(x, '#a0a0a8', a + 27, gy - 12, 4, 1);
}
function barricade(x, a, gy, r) { // deslizamento: terra e pedras rolaram da encosta e fecharam a estrada do oeste
  soft(x, a + 40, gy + 4, 58, 10, .7);
  // terra escorrida, em camadas, mais alta no fundo
  for (let k = 0; k < 5; k++) { const yy = gy - 46 + k * 10, w = 40 + k * 9; ell(x, a + 30 + k * 2, yy + 6, w, 12, ['#4a3422', '#5a4028', '#6a4c30', '#5e4429', '#4e3824'][k]); ell(x, a + 26 + k * 2, yy + 3, w * .8, 6, 'rgba(150,110,70,.35)'); }
  for (let i = 0; i < 160; i++) { const X = a - 8 + r() * 86, Y = gy - 50 + r() * 54; R(x, ['#7a5a38', '#3a2818', '#8a6a44', '#2e2014'][(r() * 4) | 0], X, Y, 1, 1); }
  // tronco de pinheiro arrancado, atravessado
  x.save(); x.translate(a + 34, gy - 20); x.rotate(-.18);
  R(x, C.out, -46, -5, 92, 10); hg(x, -45, -4, 90, 8, ['#6a4a2a', '#5a3c22']); vg(x, -45, -4, 90, 8, ['#8a6a44', '#5a3c22', '#3a2414']);
  for (let i = 0; i < 10; i++) R(x, 'rgba(30,18,8,.6)', -44 + r() * 86, -3 + r() * 6, 4 + r() * 6, 1);
  ell(x, 46, 0, 4, 5, '#3a2414'); ell(x, 46, 0, 3, 4, '#c8a070'); ell(x, 46, 0, 1.5, 2, '#a07a4a');
  for (const [rx, ry, ang] of [[-48, -2, 2.6], [-50, 3, 3.4], [-47, 5, 4]]) { x.strokeStyle = '#3a2414'; x.lineWidth = 2; x.beginPath(); x.moveTo(rx, ry); x.lineTo(rx + Math.cos(ang) * 12, ry + Math.sin(ang) * 8); x.stroke(); }
  x.restore();
  // pedras facetadas: sombra, face escura, face iluminada no alto à esquerda, musgo e rachaduras
  const rocks = []; for (let i = 0; i < 24; i++) { const t = r(); rocks.push([a - 6 + r() * 82, gy - 44 + t * 46, 3 + r() * 6 + (1 - t) * 3]); }
  rocks.sort((p, q) => p[1] - q[1]);
  for (const [X, Y, s0] of rocks) {
    const v = (r() * 26 | 0) - 13, base = r() < .5 ? [122, 110, 96] : r() < .5 ? [104, 104, 100] : [132, 118, 98], n = 7, pts = [];
    for (let k = 0; k < n; k++) { const an = k / n * Math.PI * 2, rr = s0 * (.75 + r() * .4); pts.push([X + Math.cos(an) * rr, Y + Math.sin(an) * rr * .72]); }
    ell(x, X + s0 * .45, Y + s0 * .55, s0 * 1.1, s0 * .42, 'rgba(10,14,24,.5)');
    poly(x, pts.map(([px2, py2]) => [px2 + (px2 > X ? .7 : -.7), py2 + (py2 > Y ? .7 : -.7)])); x.fillStyle = C.out; x.fill();
    poly(x, pts); x.fillStyle = rgb(base, v - 36); x.fill();
    poly(x, pts.map(([px2, py2]) => [X + (px2 - X) * .78 - s0 * .14, Y + (py2 - Y) * .7 - s0 * .2])); x.fillStyle = rgb(base, v); x.fill();
    poly(x, [[X - s0 * .7, Y - s0 * .2], [X - s0 * .1, Y - s0 * .62], [X + s0 * .25, Y - s0 * .45], [X - s0 * .2, Y - s0 * .05]]); x.fillStyle = rgb(base, v + 30); x.fill();
    if (r() < .5) { x.strokeStyle = rgb(base, v - 55); x.lineWidth = .7; x.beginPath(); x.moveTo(X + s0 * .1, Y - s0 * .4); x.lineTo(X + s0 * .3, Y + s0 * .1); x.lineTo(X + s0 * .15, Y + s0 * .4); x.stroke(); }
    if (r() < .45) for (let k = 0; k < 6; k++) px(x, X - s0 * .5 + r() * s0, Y - s0 * .55 + r() * 2, r() < .5 ? '#5a8a34' : '#3e6a28');
  }
  // cascalho no pé e placa de aviso torta
  for (let i = 0; i < 22; i++) { const X = a - 6 + r() * 90, Y = gy - 2 + r() * 8; ell(x, X, Y, 1.5 + r() * 2, 1 + r(), rgb([120, 112, 100], (r() * 30 | 0) - 15)); }
  x.save(); x.translate(a + 80, gy + 10); x.rotate(.1);
  postePlaca(x, 0, 0, 42, r); tabua(x, 0, -40, 26, 16, 0, r);
  for (const [c, d] of [['#e8d8b0', 1], ['#7a2a18', 0]]) { R(x, c, -1, -37 + d, 3, 7); R(x, c, -1, -28 + d, 3, 3); }
  x.restore();
}
function fallenLog(x, a, gy, r) { // carvalho caído no Caminho da Serra: raízes arrancadas, tronco grosso e copa tombada
  const L = 190, topo = gy - 34;
  soft(x, a + L / 2 + 8, gy + 1, L * .55, 10, .7);
  const galho = (x0, y0, x1, y1, w) => { x.lineCap = 'round'; for (const [c, l] of [[C.out, w + 2], ['#5a3a1e', w], ['#8a6036', Math.max(1, w * .3)]]) { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo((x0 + x1) / 2, y0 - 6, x1, y1); x.stroke(); } };
  const tufo = (cx, cy, n, raio) => { for (let k = 0; k < n; k++) { const X = cx + (r() - .5) * raio * 2, Y = cy + (r() - .5) * raio, c = [['#2e4a1a', '#4a6a24', '#6e8a30'], ['#5a4a14', '#8a6a1c', '#b8902c'], ['#6a2e10', '#a0501c', '#cc7a30']][r() < .6 ? 0 : r() < .6 ? 1 : 2]; ell(x, X, Y + 1.5, 6.5, 5, C.out); ell(x, X, Y, 5.6, 4.2, c[1]); ell(x, X - 1.5, Y - 1.5, 3, 2, c[2]); ell(x, X + 1.5, Y + 2, 3.4, 1.6, c[0]); } };
  // copa atrás do tronco
  galho(a + 140, gy - 20, a + 176, gy - 50, 7); galho(a + 120, gy - 28, a + 132, gy - 52, 5); tufo(a + 176, gy - 46, 22, 17); tufo(a + 136, gy - 50, 8, 9);
  // raízes arrancadas e o torrão de terra
  ell(x, a + 14, gy - 18, 18, 24, C.out); ell(x, a + 14, gy - 18, 16.5, 22.5, '#4a3018'); for (let k = 0; k < 40; k++) R(x, r() < .5 ? '#6a4826' : '#2e1c0c', a + 2 + r() * 22, gy - 36 + r() * 36, 2 + r() * 3, 2);
  for (const [dx, dy, w] of [[-12, -40, 4], [-18, -22, 5], [-14, -2, 4], [2, -48, 3], [-4, 6, 3], [-20, -34, 2]]) galho(a + 16, gy - 18, a + 14 + dx, gy + dy, w);
  // tronco
  x.save(); x.beginPath(); x.moveTo(a + 18, topo - 2); x.bezierCurveTo(a + 80, topo + 3, a + 120, topo - 3, a + L - 16, topo + 6); x.lineTo(a + L - 12, gy - 3); x.bezierCurveTo(a + 120, gy + 4, a + 70, gy - 2, a + 18, gy + 1); x.closePath();
  x.strokeStyle = C.out; x.lineWidth = 3; x.stroke(); x.clip(); vg(x, a, topo - 3, L, 39, ['#b0804a', '#8a5a30', '#5a3a1c', '#2e1a0a']);
  for (let k = 0; k < 130; k++) { const X = a + r() * L, Y = topo + r() * 34, w = 5 + r() * 14; R(x, 'rgba(34,16,4,.6)', X, Y, w, 1); R(x, 'rgba(255,224,176,.22)', X, Y + 1, w * .7, 1); }
  for (let k = 0; k < 26; k++) ell(x, a + 20 + r() * (L - 40), topo + 1 + r() * r() * 14, 3 + r() * 6, 1.6 + r() * 1.6, r() < .5 ? '#4e7a24' : '#6e9a30');
  ell(x, a + 72, gy - 14, 6, 4.5, '#2a1608'); ell(x, a + 72, gy - 14, 3.5, 2.5, '#0e0602');
  x.restore();
  // ponta quebrada, com os anéis e as lascas
  const ex = a + L - 14; poly(x, [[ex - 2, topo + 5], [ex + 9, topo + 1], [ex + 5, topo + 10], [ex + 13, topo + 14], [ex + 6, gy - 9], [ex + 10, gy - 2], [ex - 2, gy - 2]]); x.fillStyle = C.out; x.fill();
  ell(x, ex, gy - 17, 8, 15, C.out); ell(x, ex, gy - 17, 6.8, 13.8, '#d8aa70'); x.strokeStyle = 'rgba(120,76,36,.75)'; x.lineWidth = 1; for (let k = 1; k < 5; k++) { x.beginPath(); x.ellipse(ex, gy - 17, k * 1.4, k * 2.9, 0, 0, 7); x.stroke(); }
  // galho e folhas na frente, e cogumelos no pé
  galho(a + 150, gy - 14, a + 188, gy - 2, 5); tufo(a + 188, gy - 5, 10, 9);
  for (const [dx, dy] of [[44, -1], [50, 2], [112, 0]]) { R(x, '#e8dcc0', a + dx, gy + dy - 4, 2, 5); ell(x, a + dx + 1, gy + dy - 4, 4, 2.6, C.out); ell(x, a + dx + 1, gy + dy - 4.4, 3.2, 1.9, '#c0502c'); }
}
const TABUAS = {}; // tábua recortada da placa das rotas (mesmo traço), endireitada e esticada na medida do nome
function tabuaArte(w) {
  const im = CEN.d_placa2; if (!im) return null;
  return TABUAS[w] ||= (() => { const L = Math.round(w * 48 / 13), [c, q] = mk(L, 48), k = im.width / 192; q.imageSmoothingEnabled = true;
    const fatia = (sx, sw, dx, esp) => { q.save(); q.beginPath(); q.rect(dx, 0, sw, 48); q.clip(); if (esp) { q.translate(2 * dx + sw, 0); q.scale(-1, 1); } q.transform(1, .1264, 0, 1, dx - sx, -39.7); q.drawImage(im, (sx - 2) * k, 0, (sw + 4) * k, im.height, sx - 2, 0, sw + 4, 240); q.restore(); };
    for (let dx = 10; dx < L - 10; dx += 44) fatia(112, Math.min(44, L - 10 - dx), dx);
    fatia(27, 10, 0); fatia(27, 10, L - 10, 1); return c; })();
}
function tabuaNome(x, cx, y0, nome, w) { // tábua pendurada com o nome no centro exato
  const c = tabuaArte(w);
  if (c) { x.save(); x.imageSmoothingEnabled = true; x.drawImage(c, cx - w / 2, y0 - 1, w, 14); x.restore(); }
  for (const sx of [3.5 - w / 2, w / 2 - 3.5]) { ell(x, cx + sx, y0 + 6, 1.4, 1.4, C.out); ell(x, cx + sx - .2, y0 + 5.8, .8, .8, '#d8d0c0'); }
  x.font = '600 9px "Pixelify Sans", monospace'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  const base = y0 + (12 + x.measureText('H').actualBoundingBoxAscent) / 2;
  x.fillStyle = '#2a1206'; x.fillText(nome, cx + .6, base + .7); x.fillStyle = DN.d > .3 ? '#ffe49a' : '#fff0c8'; x.fillText(nome, cx, base); x.textAlign = 'left';
  if (DN.d > .3) glowW(x, cx, y0 + 6, 30, '255,200,110', .18 * DN.d);
}
function tavernBoard(x, o) { // letreiro da Eden Beer sobre a porta
  cen(x, 'd_tabuleta', o.a + o.door + (o.dw || 32) + 20, o.b + o.wh - 18);
  tabuaNome(x, o.a + o.door + 16, o.letreiroY || o.b + o.wh - 70, 'EDEN BEER', 68);
}
function pumpkin(x, cx, cy, s) { const im = CEN.abobora; if (!im) return; cen(x, 'abobora', cx, cy + 5.4 * s, im.width * s, im.height * s); }
// ---------- Cercas e caminhos escondidos ----------
function fenceV(x, cx, y0, y1) { // cerca vista de lado: os mourões seguem para o fundo
  R(x, 'rgba(24,30,10,.3)', cx + 1, y0 - 2, 5, y1 - y0 + 3);
  const n = Math.max(1, Math.round((y1 - y0) / 24)), passo = (y1 - y0) / n;
  for (let i = 0; i < n; i++) cen(x, 'd_cerca_v', cx, y0 + (i + 1) * passo + 2, 8, passo + 18);
  cen(x, 'mourao', cx, y0 + 2); cen(x, 'mourao', cx, y1 + 1);
}
// Toda cerca fecha alguma coisa (horta, quintal, curral ou a beira do lago); os vãos são os portões
const CERCAS = [[40, 300, 155], [40, 420, 62], [134, 420, 61], [1134, 330, 91], [1134, 396, 30], [1196, 396, 29], [850, 560, 42], [928, 560, 45], [850, 650, 123],
  [1060, 522, 42], [1140, 522, 45], [1060, 606, 45], [1140, 606, 45], [70, 574, 96], [204, 574, 96], [1736, 600, 60], [1736, 684, 60]]; // [x, y, comprimento]
const CERCASV = [[40, 300, 420], [192, 300, 420], [1134, 330, 396], [1222, 330, 396], [850, 560, 650], [970, 560, 650], [1060, 522, 606], [1182, 522, 606], [70, 574, 604], [297, 574, 604], [1793, 600, 684], [1736, 600, 620], [1736, 664, 684]]; // [x, y0, y1]
const HORTAS = [[46, 306, 188, 416], [1140, 336, 1218, 392], [856, 566, 966, 646]];
function canteiros([x0, y0, x1, y1]) { // poucos canteiros, com corredor de terra entre eles
  const bw = 28, bh = 18, nx = x1 - x0 > 100 ? 3 : 2, ny = y1 - y0 >= 100 ? 3 : 2, gx = (x1 - x0 - nx * bw) / (nx + 1), gy = (y1 - y0 - ny * bh) / (ny + 1), L = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) L.push([x0 + gx + i * (bw + gx), y0 + gy + j * (bh + gy), bw, bh]);
  return L;
}
function hortas(x, r) { // terra revolvida e canteiros dentro dos cercados; palha no curral
  for (const [x0, y0, x1, y1] of HORTAS) {
    R(x, '#3e2a18', x0, y0, x1 - x0, y1 - y0); tex(x, x0, y0, x1 - x0, y1 - y0, r, .5); textura(x, 'terra', 90, x0, y0, x1 - x0, y1 - y0);
    for (const [a, b, w, h] of canteiros([x0, y0, x1, y1])) { soft(x, a + w / 2 + 2, b + h - 1, w * .55, 4, .45); cen(x, 'horta', a + w / 2, b + h, w, h); }
  }
  for (let k = 0; k < 260; k++) { const X = 1740 + r() * 50, Y = 606 + r() * 76; R(x, ['#d8b858', '#b89838', '#e8d488', '#8a6a28'][(r() * 4) | 0], X, Y, 2 + r() * 5, 1); }
}
// três recantos fora do caminho, cada um com um baú que abre uma vez só
const SEGREDOS = [
  { id: 'clareira', nome: 'Clareira dos vaga-lumes', x: 690, y: 190, bag: { pocao: 2 }, mat: { moeda: 8 }, fala: 'Uma clareira atrás das árvores... Ninguém nunca me contou disso.' },
  { id: 'pescador', nome: 'Canto do pescador', x: 50, y: 548, bag: { tonico: 1 }, mat: { essencia: 2 }, fala: 'Alguém guardava coisas aqui, atrás do lago. Um pescador, talvez.' },
  { id: 'ruina', nome: 'Círculo das pedras', x: 1892, y: 150, bag: { pocao: 1 }, mat: { runa: 1, metal: 2, moeda: 10 }, fala: 'Pedras em círculo, todas com a mesma runa... Isso é muito mais velho que a vila.' },
];
const TRILHAS = [[[398, 330], [402, 210], [398, 118], [455, 86], [560, 140], [660, 188]], [[64, 712], [34, 660], [30, 600], [46, 562]], [[1868, 446], [1850, 360], [1896, 280], [1886, 176]]];
function pisadas(x, r) { // pedrinhas meio cobertas de capim: quem repara, segue
  for (const t of TRILHAS) for (let i = 1; i < t.length; i++) { const [a, b] = t[i - 1], [c, d] = t[i], n = Math.floor(Math.hypot(c - a, d - b) / 13);
    for (let k = 0; k < n; k++) { const X = a + (c - a) * k / n + (r() - .5) * 6, Y = b + (d - b) * k / n + (r() - .5) * 4; ell(x, X, Y + 1, 4.6, 2.6, 'rgba(20,26,10,.45)'); r(); cen(x, 'd_pedra_chata', X, Y + 3, 9, 5.5); } }
}
function bau(x, cx, gy, aberto) { soft(x, cx + 3, gy + 1, 15, 4, .6); cen(x, aberto ? 'bau_aberto' : 'bau', cx, gy + 1); }
function abreBau(q) {
  if (flags.baus?.[q.id]) return [{ s: 'nar', t: 'O baú está vazio.' }];
  (flags.baus ||= {})[q.id] = 1; const ganho = [];
  for (const k in q.bag) { const onde = k === 'erva' ? BAG : MAT; onde[k] = (onde[k] || 0) + q.bag[k]; ganho.push(`${q.bag[k]} ${k === 'pocao' ? (q.bag[k] > 1 ? 'Poções de Vida' : 'Poção de Vida') : 'Tônico de Raiz'}`); }
  for (const k in q.mat) { MAT[k] = (MAT[k] || 0) + q.mat[k]; ganho.push(`${q.mat[k]} ${MATS[k]}`); } flags.mat = { ...MAT }; sfx('colhe'); autoSalva();
  return [{ s: 'kael', e: 'surpreso', t: q.fala }, { s: 'nar', t: `Kael achou: ${ganho.join(', ')}.` }];
}
function buildVila() {
  const r = rng(2024);
  const HOUSES = [
    { a: 110, b: 126, w: 250, wh: 132, rh: 78, roof: TERRA, win: [[20, 16, 18, 18, 1], [78, 16, 18, 18, 0], [154, 16, 18, 18, 1], [212, 16, 18, 18, 0], [26, 86, 20, 20, 1], [200, 86, 20, 20, 1]], door: 109, dw: 32, dh: 46, chim: [40, 210], sign: [365, 200, 'bigorna'] },
    { a: 780, b: 122, w: 198, wh: 120, rh: 70, wall: 'reboco', paint: ['#f0cc84', '#d8a85c'], roofType: 'ardosia', stone: .2, win: [[20, 16, 18, 18, 1], [90, 16, 18, 18, 1], [160, 16, 18, 18, 0]], shop: [[18, 66, 48, 26], [138, 66, 48, 26]], door: 99, dw: 32, dh: 46, doorCol: ['#2e5a3a', '#4e8a5a', '#24442c'], doorAwn: 1, chim: [176], stoneCol: [150, 140, 126], sign: [767, 160, 'pao'] },
    { a: 1040, b: 152, w: 150, wh: 100, rh: 58, wall: 'madeira', roofType: 'palha', stone: .18, win: [[16, 20, 18, 16, 0], [116, 20, 18, 16, 1]], door: 59, dw: 32, dh: 44, doorCol: ['#4a3a2a', '#6a5a44', '#3a2a1a'], chim: [120], stoneCol: [110, 114, 108] },
    { a: 1290, b: 150, w: 242, wh: 134, rh: 80, roof: TERRA2, win: [[18, 18, 20, 18, 1], [70, 18, 20, 18, 1], [154, 18, 20, 18, 1], [204, 18, 20, 18, 1], [16, 86, 26, 22, 1], [60, 86, 26, 22, 1], [158, 86, 26, 22, 1], [200, 86, 26, 22, 1]], door: 116, dw: 32, dh: 48, doorCol: ['#5a2a18', '#8a4a2a', '#3a1a0c'], chim: [44, 226], sign: [1274, 196, 'caneca'], tavern: 1 },
    { a: 1590, b: 150, w: 150, wh: 108, rh: 62, wall: 'reboco', paint: ['#e8b4a4', '#c48878'], roofType: 'ardosia', stone: .22, win: [[18, 18, 18, 16, 0], [112, 18, 18, 16, 1], [18, 70, 18, 16, 1], [112, 70, 18, 16, 0]], door: 54, dw: 32, dh: 44, doorCol: ['#3a4a6a', '#5a6a8a', '#28304a'], chim: [30], stoneCol: [140, 128, 120] },
    { a: 1290, b: 556, w: 160, wh: 108, rh: 62, roof: TERRA, win: [[18, 18, 18, 16, 1], [122, 18, 18, 16, 0], [18, 70, 18, 16, 0], [122, 70, 18, 16, 1]], door: 54, dw: 32, dh: 44, chim: [128], stoneCol: [120, 124, 118] },
    { a: 1560, b: 556, w: 150, wh: 104, rh: 60, wall: 'madeira', roofType: 'palha', stone: .18, win: [[16, 20, 18, 16, 1], [116, 20, 18, 16, 0]], door: 54, dw: 32, dh: 44, doorCol: ['#4a3a2a', '#6a5a44', '#3a2a1a'], chim: [20], stoneCol: [110, 114, 108] },
  ];
  HOUSES.forEach((o, i) => assentaCasa(o, CASA_ARTE[i]));
  const [bg, x] = mk(VW * 2, VH * 2); x.scale(2, 2);
  vg(x, 0, 0, VW, VH, ['#4e7a30', '#47702c', '#3e6428']);
  for (let i = 0; i < 480; i++) { const cx = r() * VW, cy = r() * VH, rr = 10 + r() * 46, c = r() < .5 ? '96,144,54' : '36,72,30'; const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(${c},.32)`); gr.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gr; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 26000; i++) R(x, ['#5d8c38', '#6c9c40', '#3a5e24', '#7aaa48', '#335420', '#86b450'][(r() * 6) | 0], r() * VW, r() * VH, 1, 1 + (r() * 3 | 0));
  for (let i = 0; i < 420; i++) { const a = r() * VW, b = r() * VH; R(x, ['#f4e8c0', '#f0d050', '#d8a0e0', '#ffffff'][(r() * 4) | 0], a, b, 1, 1); R(x, '#2e5020', a, b + 1, 1, 1); }
  for (let i = 0; i < 200; i++) { const a = r() * VW, b = r() * VH; for (let k = 0; k < 3; k++) ell(x, a + (k - 1) * 1.6, b + (k === 1 ? -1 : 0), 1.2, 1, '#5a9a3a'); }
  // grama desenhada por cima (o trecho acima continua rodando para a sorte das árvores não mudar)
  textura(x, 'grama', 150, 0, 0, VW, VH); R(x, 'rgba(30,66,44,.2)', 0, 0, VW, VH);
  { const q = rng(91);
    for (let i = 0; i < 260; i++) { const cx = q() * VW, cy = q() * VH, rr = 24 + q() * 70, c = q() < .5 ? '132,170,60' : '24,62,40'; const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(${c},.26)`); gr.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gr; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 70; i++) mancha(x, 'flores', 120, q() * VW, 70 + q() * (VH - 160), 26 + q() * 40, 16 + q() * 22, .95);
  }
  paveRoads(x, r); paveDirt(x, r); pisadas(x, rng(61)); hortas(x, rng(62));
  // praça retangular de pedra, com meio-fio
  const [px0, py0, pw, ph] = PLAZA;
  // desenho no chão: anel de pedras claras em volta da fonte
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, X = FX + Math.cos(a) * 64, Y = FY + 6 + Math.sin(a) * 34; ell(x, X + .5, Y + 1, 5.5, 2.8, 'rgba(20,16,10,.35)'); cen(x, 'd_pedra_chata', X, Y + 2.5, 10 + (i % 3), 6); } // pedras no traço novo, assentadas no calçamento
  const gw = x.createRadialGradient(FX - 40, FY - 40, 10, FX, FY, pw * .7); gw.addColorStop(0, 'rgba(255,240,210,.12)'); gw.addColorStop(1, 'rgba(20,20,40,.18)'); x.fillStyle = gw; x.fillRect(px0, py0, pw, ph);
  ell(x, FX, FY + 10, 52, 22, 'rgba(20,30,50,.22)');
  // lago
  const [lx, ly, lrx, lry] = POND;
  ell(x, lx + 2, ly + 3, lrx + 6, lry + 5, '#5a4a30'); ell(x, lx, ly, lrx + 3, lry + 3, '#3a3020');
  x.save(); x.beginPath(); x.ellipse(lx, ly, lrx + 8, lry + 7, 0, 0, 7); x.clip(); textura(x, 'areia', 120, lx - lrx - 9, ly - lry - 8, lrx * 2 + 18, lry * 2 + 16); x.restore();
  ell(x, lx, ly, lrx + 1, lry + 1, '#3a3020');
  const lg = x.createRadialGradient(lx - 20, ly - 10, 4, lx, ly, lrx); lg.addColorStop(0, '#3a8c90'); lg.addColorStop(.6, '#246870'); lg.addColorStop(1, '#163e48');
  x.fillStyle = lg; x.beginPath(); x.ellipse(lx, ly, lrx - 1, lry - 1, 0, 0, 7); x.fill();
  x.save(); x.beginPath(); x.ellipse(lx, ly, lrx - 1, lry - 1, 0, 0, 7); x.clip(); textura(x, 'agua', 140, lx - lrx, ly - lry, lrx * 2, lry * 2, .82); vg(x, lx - lrx, ly - lry, lrx * 2, 14, ['rgba(10,20,20,.55)', 'rgba(10,20,20,0)']); ell(x, lx - 30, ly - 14, 46, 9, 'rgba(200,230,255,.12)'); x.restore();
  for (let i = 0; i < 90; i++) { const a = r() * 7, X = lx + Math.cos(a) * (lrx + 2), Y = ly + Math.sin(a) * (lry + 2); ell(x, X, Y, 2 + r() * 3, 1.5 + r() * 1.5, rgb([110, 106, 96], (r() * 40 | 0) - 20)); px(x, X - 1, Y - 1, 'rgba(255,255,240,.4)'); }
  for (const [px_, py_, s] of [[130, 630, 1], [150, 642, .8], [220, 662, 1.1], [104, 662, .7], [236, 628, .8]]) cen(x, 'd_vitoria', px_, py_ + 5 * s, 15 * s, 11 * s);
  // canteiros na frente das casas
  const BEDS = [[120, 260, 90], [262, 260, 90], [1050, 254, 50], [1132, 254, 50], [1598, 262, 46], [1690, 262, 46], [1296, 668, 46], [1390, 668, 54], [1566, 668, 46], [1660, 668, 44]];
  for (const [a, b, w] of BEDS) { R(x, '#3a2414', a, b, w, 7); for (let i = 0; i < w * 2; i++) R(x, r() < .5 ? '#5a3a20' : '#2a1a0c', a + r() * w, b + r() * 7, 1, 1); }
  // borda da floresta
  for (let X = 20; X < VW; X += 74) { mancha(x, 'folhas', 110, X, VH - 34, 70, 44); mancha(x, 'folhas', 110, X + 30, 30, 70, 44, .9); }
  vg(x, 0, VH - 90, VW, 90, ['rgba(16,30,20,0)', 'rgba(16,30,20,.75)', 'rgba(8,14,12,.95)']);
  for (let i = 0; i < 200; i++) { const X = r() * VW, Y = VH - 54 + r() * 54; for (let k = 0; k < 5; k++) { x.strokeStyle = ['#1e3a22', '#2a4a2a', '#18301e'][(r() * 3) | 0]; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (k - 2) * 3, Y - 5 - r() * 4); x.stroke(); } }
  const GOLD = [[400, 100], [380, 700], [40, 560], [1100, 690], [990, 580], [1580, 330], [1500, 640]];
  for (const [gx, gy] of GOLD) for (let i = 0; i < 70; i++) { const a = r() * 7, d = Math.sqrt(r()) * 34; R(x, ['#e08a30', '#c0601c', '#ffd070', '#a04a14'][(r() * 4) | 0], gx + 14 + Math.cos(a) * d, gy + 6 + Math.sin(a) * d * .5, 2, 1); }

  // cerca viva em volta da praça (aberta onde as ruas entram)
  HEDGE.length = 0;
  const RUNS = []; const hRun = (x0, x1, y) => { RUNS.push({ x0: x0 - 8, x1: x1 + 8, y }); for (let xx = x0; xx <= x1; xx += 14) HEDGE.push([xx, y, 16]); HSOL.push([x0 - 8, y - 6, x1 - x0 + 16, 6]); };
  const vRun = (xx, y0, y1) => { RUNS.push({ v: 1, x: xx, y0, y1 }); for (let yy = y0; yy <= y1; yy += 7) HEDGE.push([xx, yy, 13]); HSOL.push([xx - 6, y0 - 12, 12, y1 - y0 + 12]); };
  HSOL.length = 0;
  hRun(432, 752, 268); vRun(432, 150, 262); vRun(762, 62, 262); // cerca viva que esconde a clareira
  hRun(414, 806, 342); hRun(414, 578, 616); hRun(642, 806, 616); vRun(408, 356, 454); vRun(408, 508, 610); vRun(812, 356, 454); vRun(812, 508, 610);

  // sombras do sol (alto, à esquerda): mais escuras e azuladas
  const [shc, sx] = mk(VW, VH); sx.fillStyle = '#000';
  for (const o of HOUSES) { const gy = o.b + o.wh, R0 = o.a + o.w; poly(sx, [[R0, o.b - o.rh + 14], [R0 + 30, o.b - o.rh + 30], [R0 + 48, o.b + 10], [R0 + 44, gy + 12], [R0 + 10, gy + 9], [R0 - 30, gy + 4], [R0 - 30, gy]]); sx.fill(); }
  ell(sx, FX + 18, FY + 16, 42, 12, '#000'); poly(sx, [[FX, FY - 32], [FX + 40, FY - 12], [FX + 20, FY + 10], [FX - 2, FY]]); sx.fill();
  for (const t of STALLS) { const s1 = t.b + 21; poly(sx, [[t.a + 4, s1 - 70], [t.a + t.w + 36, s1 - 50], [t.a + t.w + 36, s1 + 6], [t.a + 10, s1 + 4]]); sx.fill(); }
  for (const [lx2, ly2] of [...LAMPS, ...STREETLAMPS]) { sx.lineWidth = 3; sx.strokeStyle = '#000'; sx.beginPath(); sx.moveTo(lx2, ly2); sx.lineTo(lx2 + 34, ly2 + 9); sx.stroke(); ell(sx, lx2 + 36, ly2 + 9, 5, 3, '#000'); }
  for (const [a, b] of [[960, 312], [1036, 400], [1058, 412]]) { poly(sx, [[a, b - 10], [a + 44, b - 24], [a + 70, b - 6], [a + 30, b + 4]]); sx.fill(); }
  for (const [hx2, hy2, hw] of HEDGE) ell(sx, hx2 + 7, hy2 + 3, hw * .7, 4, '#000');
  for (const [tx2, ty2] of TABLES) ell(sx, tx2 + 10, ty2 + 4, 18, 5, '#000');
  ell(sx, 1490, 422, 28, 8, '#000'); ell(sx, 950, 736, 18, 5, '#000'); ell(sx, 1126, 560, 22, 5, '#000'); ell(sx, 1250, 96, 34, 8, '#000');
  const shB = blurC(blurC(shc, 3), 3), [st2, stx] = mk(VW, VH); stx.drawImage(shB, 0, 0); stx.globalCompositeOperation = 'source-in'; stx.fillStyle = 'rgb(10,22,60)'; stx.fillRect(0, 0, VW, VH);
  // camada de luz do sol: aquece só o que não está na sombra
  const [sl, slx] = mk(VW, VH); slx.fillStyle = 'rgb(255,206,130)'; slx.fillRect(0, 0, VW, VH); slx.globalCompositeOperation = 'destination-out'; slx.drawImage(shB, 0, 0); slx.drawImage(shB, 0, 0);

  const props = [];
  for (const o of HOUSES) {
    const gy = o.b + o.wh, oo = o;
    props.push({ y: gy, hb: [o.a - 26, o.a + o.w + 26, o.b - o.rh - 40], b: [o.a - 36, o.b - o.rh - 34, o.w + 72, o.rh + o.wh + 46], d: () => {}, a: x2 => { cen(x2, oo.arte, oo.a + oo.w / 2, gy + 3); noiteDaCasa(x2, oo); portaAberta(x2, oo); if (oo.tavern) tavernBoard(x2, oo); if (oo === HOUSES[1]) { const cx = oo.a + oo.door + oo.dw / 2, y0 = gy - 82; R(x2, C.out, cx - 30, y0 - 6, 2, 6); R(x2, C.out, cx + 28, y0 - 6, 2, 6); tabuaNome(x2, cx, y0, 'DONA ROSA', 70); } } });
  }
  props.push({ y: FY + 19, b: [FX - 50, FY - 76, 104, 106], d: () => {}, a: x2 => fonteArte(x2) });
  for (const t of STALLS) props.push({ y: t.b + 21, b: [t.a - 16, t.b - 70, t.w + 36, 96], d: () => {}, a: x2 => bancaArte(x2, t) });
  for (const [lx2, ly2] of [...LAMPS, ...STREETLAMPS]) props.push({ y: ly2, b: [lx2 - 10, ly2 - 60, 22, 64], d: () => {}, a: x2 => { soft(x2, lx2 + 3, ly2, 6, 2, .5); cen(x2, 'lampiao', lx2, ly2 + 1); } });
  for (const [ba, bg2] of BENCHES) props.push({ y: bg2, b: [ba - 4, bg2 - 22, 34, 26], d: () => {}, a: x2 => { cen(x2, 'banco', ba + 13, bg2 + 1); } });
  for (const q of RUNS) {
    if (!q.v) { const L = q.x1 - q.x0, n = Math.max(1, Math.ceil((L - 36) / 28) + 1), passo = n > 1 ? (L - 36) / (n - 1) : 0;
      props.push({ y: q.y, b: [q.x0 - 2, q.y - 24, L + 6, 28], d: () => {}, a: x2 => { soft(x2, q.x0 + L / 2 + 3, q.y + 1, L * .52, 3.5, .45); for (let i = 0; i < n; i++) cen(x2, 'd_sebe_h', q.x0 + 18 + i * passo, q.y + 2, n > 1 ? 36 : L, 20); } }); }
    else { const top = q.y0 - 18, tot = q.y1 + 2 - top, h = Math.min(44, tot), n = Math.max(1, Math.ceil((tot - h) / 26) + 1), passo = n > 1 ? (tot - h) / (n - 1) : 0;
      for (let i = 0; i < n; i++) { const base = top + i * passo + h; props.push({ y: base - 1, b: [q.x - 10, base - h - 2, 22, h + 4], d: () => {}, a: x2 => cen(x2, 'd_sebe_v', q.x, base, 15, h) }); } }
  }
  for (const [fx2, fy2, fc] of BUSHES) props.push({ y: fy2, b: [fx2 - 12, fy2 - 18, 26, 22], d: () => {}, a: x2 => { soft(x2, fx2 + 3, fy2 + 1, 12, 3.5, .55); cen(x2, fc === 1 ? 'arbusto' : 'arbusto_flor', fx2, fy2 + 2); } });
  for (const [tx2, ty2] of TABLES) props.push({ y: ty2, b: [tx2 - 20, ty2 - 24, 44, 30], d: () => {}, a: x2 => { cen(x2, 'd_mesa_taverna', tx2, ty2 + 3); } });
  props.push({ y: 422, b: [1442, 348, 66, 84], d: () => {}, a: x2 => { soft(x2, 1481, 422, 28, 8, .6); cen(x2, 'poco', 1472, 426); } });
  props.push({ y: 312, b: [950, 270, 74, 48], d: () => {}, a: x2 => { soft(x2, 986, 312, 32, 6, .55); cen(x2, 'carroca', 984, 314); } });
  props.push({ y: 400, b: [1032, 374, 34, 30], d: () => {}, a: x2 => { cen(x2, 'feno', 1049, 401); } });
  props.push({ y: 412, b: [1054, 386, 34, 30], d: () => {}, a: x2 => { cen(x2, 'feno', 1071, 413); } });
  const PUMP = [[836, 412, 1.3], [850, 420, 1], [822, 422, .9], [1070, 530, 1.2], [1094, 542, 1.4], [1150, 528, 1], [1080, 576, 1.1], [1160, 570, 1.3], [1130, 596, 1], [400, 640, 1], [412, 648, .8]];
  for (const [a, b, s] of PUMP) props.push({ y: b + 4 * s, b: [a - 14, b - 14, 32, 24], d: () => {}, a: x2 => pumpkin(x2, a, b, s) });
  props.push({ y: 240, b: [700, 206, 40, 40], d: () => {}, a: x2 => { soft(x2, 722, 241, 18, 4, .5); cen(x2, 'barril', 712, 238); cen(x2, 'barril', 729, 242); } });
  props.push({ y: 290, b: [1250, 250, 44, 44], d: () => {}, a: x2 => { cen(x2, 'barril', 1266, 280); cen(x2, 'barril', 1278, 290); } });
  props.push({ y: 266, b: [1004, 236, 30, 34], d: () => {}, a: x2 => { soft(x2, 1021, 265, 13, 3, .55); cen(x2, 'caixote', 1018, 266); cen(x2, 'caixote', 1020, 252, 18, 15); } });
  props.push({ y: 737, b: [804, 704, 34, 36], d: () => {}, a: x2 => { soft(x2, 823, 737, 8, 2.5, .5); cen(x2, 'placa', 820, 739); } });
  props.push({ y: 736, b: [928, 698, 40, 42], d: () => {}, a: x2 => { soft(x2, 953, 737, 15, 4, .55); cen(x2, 'runa', 948, 738); const p = .25 + .2 * Math.sin(t0 * 1.3); glowW(x2, 949, 720, 10, '120,230,220', p); R(x2, `rgba(150,255,240,${p + .2})`, 948, 714, 1, 9); R(x2, `rgba(150,255,240,${p + .2})`, 945, 717, 7, 1); px(x2, 946, 720, `rgba(150,255,240,${p + .2})`); px(x2, 950, 721, `rgba(150,255,240,${p + .2})`); } });
  props.push({ y: 560, b: [1090, 488, 72, 78], d: () => {}, a: x2 => { soft(x2, 1134, 560, 16, 4, .5); cen(x2, 'espantalho', 1126, 562); } });
  for (const [a, len] of [[0, 852], [912, VW - 912]]) props.push({ y: 750, b: [a - 2, 730, len + 8, 24], d: () => {}, a: x2 => fence(x2, a, 750, len) });
  props.push({ y: 752, b: [848, 722, 68, 34], d: x2 => { for (let yy = 716; yy <= 804; yy += 11) mancha(x2, 'terra', 110, 882 + Math.sin(yy * .07) * 5, yy, 27, 13, .92); }, a: x2 => { soft(x2, 884, 752, 36, 4, .5); const im = CEN.portao; if (!flags.guardiao || !im) return cen(x2, 'portao', 882, 755); const w = im.width * .24; for (const lado of [-1, 1]) cen(x2, 'portao', 882 + lado * (im.width / 2 - w / 2), 755, w, im.height); } }); // com o Guardião vencido, as duas folhas ficam abertas
  props.push({ y: 470, b: [0, 420, 110, 96], d: x2 => barricade(x2, 6, 500, rng(19)), a: x2 => { soft(x2, 60, 508, 44, 7, .55); cen(x2, 'barricada', 56, 511); } });
  props.push({ y: 102, b: [1126, 32, 232, 86], d: () => {}, a: x2 => { soft(x2, 1248, 103, 104, 10, .65); cen(x2, 'tronco', 1240, 106); } });
  for (const [a, b, len] of CERCAS) props.push({ y: b, b: [a - 4, b - 20, len + 10, 26], d: () => {}, a: x2 => fence(x2, a, b, len) });
  for (const [a, y0, y1] of CERCASV) props.push({ y: y1, b: [a - 6, y0 - 20, 18, y1 - y0 + 26], d: () => {}, a: x2 => fenceV(x2, a, y0, y1) });
  for (const q of SEGREDOS) props.push({ y: q.y, b: [q.x - 18, q.y - 26, 38, 32], d: () => {}, a: x2 => { bau(x2, q.x, q.y, flags.baus?.[q.id]); if (!flags.baus?.[q.id] && Math.sin(t0 * 2 + q.x) > .6) glowW(x2, q.x, q.y - 12, 12, '255,225,140', .35); } });
  for (const [a, b] of [[1862, 128], [1924, 130], [1892, 104]]) props.push({ y: b, b: [a - 18, b - 38, 40, 44], d: () => {}, a: x2 => { soft(x2, a + 5, b + 1, 15, 4, .55); cen(x2, 'runa', a, b + 2); } });
  // árvores: a vila fica cercada de mata, com uma saída em cada lado
  TREES.length = 0;
  const T = (x0, y0, s, kind = 'green') => TREES.push({ x: x0, y: y0, s, kind });
  const kinds = ['green', 'green', 'green', 'gold'];
  for (let xx = 8; xx < VW; xx += 40 + r() * 12) { if (xx > 1196 && xx < 1290) continue; T(xx, 30 + r() * 8, .95 + r() * .3, kinds[(r() * 4) | 0]); }
  for (let xx = 30; xx < VW; xx += 52 + r() * 14) { if (xx > 1190 && xx < 1294) continue; T(xx, 60 + r() * 8, .9 + r() * .3, kinds[(r() * 4) | 0]); }
  for (let yy = 100; yy < 740; yy += 40 + r() * 8) { T(VW - 14 - r() * 8, yy, .95 + r() * .3, kinds[(r() * 4) | 0]); T(VW - 44 - r() * 10, yy + 18, .9 + r() * .3, kinds[(r() * 4) | 0]); if (yy > 430 && yy < 528) continue; T(14 + r() * 8, yy, .95 + r() * .3, kinds[(r() * 4) | 0]); T(VILLW - 12 - r() * 6, yy, .95 + r() * .3, kinds[(r() * 4) | 0]); }
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i].x > VW - 80 && TREES[i].y > 446 && TREES[i].y < 585) TREES.splice(i, 1); // abre a estrada na outra margem do rio
  for (let i = TREES.length - 1; i >= 0; i--) if (TREES[i].x > 830 && TREES[i].x < 938 && TREES[i].y > 700) TREES.splice(i, 1); // o portão da floresta fica à vista, com a trilha passando por ele
  T(1880, 360, .9); T(1940, 640, 1, 'gold'); T(2300, 690, .95); T(2470, 300, .9, 'gold'); T(2450, 690, 1); T(2060, 260, .85); T(2520, 600, .9);
  T(400, 100, 1, 'gold'); T(470, 104, 1.1); T(560, 110, 1.05); T(650, 100, 1.1); T(730, 112, .95);
  T(380, 700, 1.1, 'gold'); T(520, 690, 1); T(1000, 660, 1.1); T(1100, 690, 1, 'gold'); T(990, 580, .9, 'gold'); T(300, 430, .9); T(860, 560, .85); T(330, 200, .8); T(1010, 200, .7);
  T(1505, 640, .9); T(1200, 600, .9, 'gold'); T(1580, 330, .85, 'gold'); T(1730, 380, .9); T(120, 380, .9);
  T(520, 264, .8); T(640, 262, .85, 'gold'); T(590, 268, .7); // escondem a clareira
  T(88, 528, .9); T(100, 564, 1, 'gold'); T(84, 596, .85); // canto do pescador
  for (const [a, b, k] of [[1832, 118, 'green'], [1826, 166, 'gold'], [1846, 204, 'green'], [1930, 204, 'green'], [1958, 168, 'gold'], [1956, 118, 'green']]) T(a, b, .95, k);
  for (let xx = -10; xx < VW + 20; xx += 30 + r() * 10) { const yp = 776 + r() * 36, sp = .9 + r() * .45; if (xx < 834 || xx > 934) T(xx, yp, sp, 'pine'); } // vão no portão da floresta
  for (const t of TREES) buildTree(t, r);
  for (let i = TREES.length - 1; i >= 0; i--) { const t = TREES[i]; if (t.kind === 'pine') continue;
    if (HORTAS.some(([x0, y0, x1, y1]) => t.x > x0 - 26 && t.x < x1 + 26 && t.y > y0 - 8 && t.y < y1 + 48) || CERCASV.some(([a, y0, y1]) => Math.abs(t.x - a) < 30 && t.y > y0 - 10 && t.y < y1 + 40)) TREES.splice(i, 1); }
  // grama alta, flores e juncos
  TUFTS.length = 0;
  const blocked = (X, Y) => HORTAS.some(([x0, y0, x1, y1]) => X > x0 - 6 && X < x1 + 6 && Y > y0 - 2 && Y < y1 + 10) || onRoad(X, Y, 9) || inTall(X, Y) || (X > RIVER[0] - 18 && X < RIVER[0] + RIVER[2] + 18) || (X > VILLW - 30 && X < 2580 && Y > 452 && Y < 506) || inPlaza(X, Y, 10) || inEll(X, Y, POND, 1.05) || Y > 748 || Y < 70 || HOUSES.some(o => X > o.a - 10 && X < o.a + o.w + 10 && Y > o.b - o.rh - 10 && Y < o.b + o.wh + 4);
  for (let i = 0; i < 1400; i++) { const X = r() * VW, Y = 70 + r() * 678; if (blocked(X, Y)) continue; const q = r(); TUFTS.push({ x: X | 0, y: Y | 0, k: q < .42 ? 'g' : q < .66 ? 'G' : q < .76 ? 'y' : q < .84 ? 'w' : q < .92 ? 'p' : 'o' }); }
  for (let i = 0; i < 54; i++) { const a = r() * 7, k = 1 + r() * .14; const X = POND[0] + Math.cos(a) * POND[2] * k, Y = POND[1] + Math.sin(a) * POND[3] * k; if (Y < POND[1] - 10 || r() < .7) TUFTS.push({ x: X | 0, y: Y | 0, k: 'j' }); }
  for (const [a, b, w] of BEDS) for (let i = 0; i < w / 5; i++) TUFTS.push({ x: a + 3 + i * 5 + (r() * 2 | 0), y: b + 6, k: ['y', 'p', 'w', 'o'][(r() * 4) | 0] });
  TUFTS.sort((a, b) => a.y - b.y);

  const kd = HOUSES[0], kdx = kd.a + kd.door + kd.dw / 2, kgy = kd.b + kd.wh;
  const doorOf = o => [o.a + o.door + (o.dw || 20) / 2, o.b + o.wh + 4];
  // luzes da noite: postes e janelas
  const NL = [];
  for (const [lx2, ly2] of [...LAMPS, ...STREETLAMPS]) NL.push({ x: lx2, y: ly2 - 45, r: 56, c: '255,186,100', a: .6, lamp: 1 });
  HOUSES.forEach((o, i) => { o.i = i; const im = CEN[o.arte], x0 = Math.round(o.a + o.w / 2 - im.width / 2), y0 = Math.round(o.b + o.wh + 3 - im.height), gy = o.b + o.wh;
    for (const [a, b, w4, h4, tipo] of CASA_LUZ[o.arte.slice(5)]) { const w = w4 / 4, h = h4 / 4, X = x0 + a / 4, Y = y0 + b / 4, parede = tipo === 'l';
      NL.push({ x: X + w / 2, y: Y + h / 2, r: parede ? 26 : 12 + Math.max(w, h) * .8, c: parede ? '255,186,100' : '255,172,88', a: parede ? .4 : .34, win: [X, Y, w, h], casa: i, tavern: o.tavern, chao: gy - Y - h < 40 ? gy + 9 : 0 }); } }); // só janela térrea clareia o chão
  buildRoute(x, props, r); emAlta(bg, VW, VH, 2);
  rooms.vila = {
    nome: 'Praça do Festival', titulo: 'Vila de Aurélia', outdoor: 1, bg, props, w: VW, h: VH, sun: sl, nl: NL,
    floorRect: [2, 60, VW - 4, 686], houses: HOUSES, door: [kdx, kgy + 22], doors: HOUSES.map(doorOf),
    solid: [...HOUSES.map(o => [o.a - 1, o.b - o.rh * .12, o.w + 2, o.wh + o.rh * .12]), ...STALLS.map(t => [t.a - 2, t.b - 6, t.w + (t.kind === 'cidra' ? 18 : 6), 28]), ...BENCHES.map(([a, b]) => [a, b - 10, 26, 10]), ...HSOL,
      [952, 288, 66, 26], [1032, 384, 52, 30], [702, 226, 38, 16], [1254, 262, 30, 28], [1004, 240, 24, 24], [838, 730, 18, 8], [934, 724, 30, 14], [1060, 516, 116, 90], [392, 630, 28, 18], [812, 404, 46, 22],
      [1452, 404, 40, 18], ...TABLES.map(([a, b]) => [a - 14, b - 10, 28, 10]), [852, 738, 60, 16], [0, 436, 98, 76], [1128, 0, 224, 106],
      ...[...LAMPS, ...STREETLAMPS].map(([a, b]) => [a - 3, b - 4, 6, 5]), ...CERCAS.map(([a, b, len]) => [a, b - 6, len, 6]), ...CERCASV.map(([a, y0, y1]) => [a - 3, y0 - 6, 6, y1 - y0 + 6]),
      ...HORTAS.flatMap(canteiros).map(([a, b, w, h]) => [a + 1, b + 4, w - 2, h - 5]),
      ...SEGREDOS.map(q => [q.x - 10, q.y - 8, 20, 9]), [1854, 122, 16, 8], [1916, 124, 16, 8], [1884, 98, 16, 8], ...TREES.filter(t => t.kind !== 'pine').map(t => [t.x - 5, t.y - 4, 10, 6]), [0, 0, VW, 60]],
    solidE: [[FX, FY + 4, 40, 17], [POND[0], POND[1], POND[2] - 2, POND[3] - 2]],
    acts: [
      ...SEGREDOS.map(q => ({ bau: q.id, r: [q.x - 11, q.y - 8, 22, 10], t: 'Abrir', say: () => abreBau(q) })),
      { r: [FX - 40, FY + 10, 80, 18], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'A fonte da praça. A vó diz que quem joga uma moeda aqui sempre volta pra Aurélia.' }, { s: 'kael', e: 'alegre', t: 'Eu não tenho moeda. Vou ter que voltar de qualquer jeito.' }] },
      { r: [879, 238, 32, 10], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: isNight() ? 'A padaria tá fechada. Amanhã cedo a dona Rosa acende o forno.' : 'Cheiro de pão de mel... A dona Rosa levou as tortas pra barraca da praça.' }] },
      { r: [1099, 248, 32, 10], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'A cabana do seu Tobias. Dá pra ouvir ele roncando lá de fora.' }] },
      { r: [1406, 284, 32, 10], t: 'Examinar', say: () => isNight() ? [{ s: 'nar', t: 'Lá dentro da Eden Beer alguém toca alaúde, e um coro desafinado canta a canção da colheita.' }, { s: 'kael', e: 'piscando', t: 'O pai disse que eu só entro aqui depois dos quinze. Falta pouco... cinco anos.' }] : [{ s: 'nar', t: 'A Eden Beer. A placa diz: "Abrimos ao entardecer. Cidra, cerveja e boas histórias."' }] },
      { r: [1644, 258, 32, 10], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: isNight() ? 'Tem uma vela acesa lá dentro. Melhor não bater agora.' : 'A casa da dona Tereza, a tecelã. Ela deve estar na praça.' }] },
      { r: [1344, 664, 32, 10], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'A casa do seu Joaquim, o lavrador. Tem cheiro de terra molhada e pão.' }] },
      { r: [1614, 660, 32, 10], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'A cabana da Marta, a pastora. As ovelhas dormem no curral atrás.' }] },
      { r: [814, 404, 46, 22], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'Abóboras gigantes pro concurso. A do Bram ficou em segundo lugar no ano passado.' }, { s: 'kael', e: 'alegre', t: 'Ele ainda não superou.' }] },
      { r: [80, 588, 200, 20], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'Os patos da dona Ilda. Eles mordem. Sei disso por experiência própria.' }] },
      { r: [834, 734, 24, 12], t: 'Ler', say: () => [{ s: 'nar', t: 'A placa diz: "Floresta da Névoa. Não passe da cerca." Embaixo, alguém riscou: "covarde".' }] },
      { r: [856, 734, 52, 10], t: 'Examinar', say: () => flags.guardiao ? [{ s: 'nar', t: 'A corrente está caída no chão. O portão ficou aberto.' }] : [{ s: 'nar', t: 'O portão da floresta está trancado com corrente.' }, { s: 'kael', e: 'neutro', t: 'Prometi pro pai que hoje não passo daqui.' }] },
      { r: [932, 730, 34, 14], t: 'Examinar', say: () => [{ s: 'nar', t: 'Uma pedra velha, coberta de musgo. Há uma runa gravada nela, e ela brilha de leve.' }, { s: 'kael', e: 'bravo', t: 'Espera... essa runa é igual à do pingente do vô!' }] },
      { r: [1100, 600, 50, 12], t: 'Examinar', say: () => [{ s: 'kael', e: 'alegre', t: 'O espantalho do seu Tobias. Até os corvos já perderam o medo dele.' }] },
      { r: [60, 440, 50, 66], t: 'Examinar', say: () => [{ s: 'nar', t: 'Terra, pedras e um pinheiro inteiro desceram da encosta e fecharam a Estrada do Oeste. A placa diz: "Interditada até o degelo. Ordem do capitão da guarda."' }] },
      { r: [1180, 106, 120, 12], t: 'Examinar', say: () => [{ s: 'nar', t: 'Um carvalho enorme caiu no Caminho da Serra durante a tempestade.' }, { s: 'kael', e: 'neutro', t: 'Os lenhadores só vêm tirar depois do festival.' }] },
      { r: [1454, 408, 36, 24], t: 'Examinar', say: () => [{ s: 'kael', e: 'neutro', t: 'O poço da vila. A água é tão gelada que dói o dente.' }] },
    ],
    exits: [{ r: [kdx - 14, kgy, 28, 9], to: 'baixo', at: [240, 232], face: 'up' },
      { r: [VILLW - 14, 452, 14, 52], side: 1, to: null, cond: () => flags.trio, deny: () => flags.trio ? [{ s: 'kael', e: 'neutro', t: 'Os Campos do Leste... A Lira e o Bram querem treinar lá. Vou falar com eles antes.' }] : [{ s: 'kael', e: 'neutro', t: 'A estrada dos Campos do Leste. Primeiro preciso achar a Lira e o Bram na praça.' }] },
      { r: [VW - 26, 440, 26, 74], side: 1, to: null, cond: () => false, deny: () => [{ s: 'kael', e: 'alegre', t: 'A estrada continua até as colinas. Dá pra ver fumaça lá longe.' }, { s: 'nar', t: 'A próxima rota ainda está em construção. Por enquanto, a viagem para aqui.' }] }],
    lights: [], npcs: ['lira', 'bram', 'elias', ...Object.keys(VILL)],
    smoke: HOUSES.flatMap((o, i) => o.chim.map((c, j) => [o.a + c, o.chimY[j] - 2, .45, i === 0 ? '120,116,112' : undefined])),
  };
  const [cl, clx] = mk(512, 512); clx.fillStyle = '#fff'; clx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6; i++) { const cx = r() * 512, cy = r() * 512; for (let k = 0; k < 7; k++) { const bx = cx + (r() - .5) * 120, by = cy + (r() - .5) * 60, br = 30 + r() * 50; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { const gr = clx.createRadialGradient(bx + ox, by + oy, 0, bx + ox, by + oy, br); gr.addColorStop(0, 'rgba(130,140,186,.6)'); gr.addColorStop(1, 'rgba(130,140,186,0)'); clx.fillStyle = gr; clx.fillRect(bx + ox - br, by + oy - br, br * 2, br * 2); } } }
  rooms.vila.cloud = cl;
  const RW2 = 800, RH2 = 420, [ry, ryx] = mk(RW2, RH2);
  for (let i = 0; i < 12; i++) { const x0 = -60 + i * 70 + r() * 30, w = 10 + r() * 28, a = .14 + r() * .18; const gr = ryx.createLinearGradient(x0, -20, x0 + 240, RH2); gr.addColorStop(0, `rgba(255,226,160,${a})`); gr.addColorStop(.6, `rgba(255,210,140,${a * .45})`); gr.addColorStop(1, 'rgba(255,200,130,0)'); ryx.fillStyle = gr; poly(ryx, [[x0, -20], [x0 + w, -20], [x0 + w + 280, RH2 + 20], [x0 + 280, RH2 + 20]]); ryx.fill(); }
  rooms.vila.rays = blurC(ry, 3);
  const [fg, fgx] = mk(VW, 160);
  for (let i = 0; i < 160; i++) { const X = r() * VW, Y = 40 + r() * 110, rr = 20 + r() * 40; for (const ox of [-VW, 0, VW]) { const gr = fgx.createRadialGradient(X + ox, Y, 0, X + ox, Y, rr); gr.addColorStop(0, 'rgba(214,220,240,.22)'); gr.addColorStop(1, 'rgba(214,220,240,0)'); fgx.fillStyle = gr; fgx.fillRect(X + ox - rr, Y - rr, rr * 2, rr * 2); } }
  rooms.vila.fog = fg;
  buildFountain();
  rooms.vila.solid.push(...ROUTE_SOLIDS); rooms.vila.acts.push(...ROUTE_ACTS); buildBushes();
  buildNav(rooms.vila);
}
const BRILHOS_W = new Map();
function glowW(x, cx, cy, rad, col, a) { // como o glow, pintado uma vez por cor: nada de gradiente novo por quadro
  if (!(rad > 0) || !(a > 0)) return; let c = BRILHOS_W.get(col);
  if (!c) { if (BRILHOS_W.size > 40) BRILHOS_W.clear(); const [o, y] = mk(64, 64), gr = y.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(1, `rgba(${col},0)`); y.fillStyle = gr; y.fillRect(0, 0, 64, 64); BRILHOS_W.set(col, c = o); }
  const al = x.globalAlpha, li = x.imageSmoothingEnabled; x.globalAlpha = al * Math.min(1, a); x.imageSmoothingEnabled = true; x.drawImage(c, cx - rad, cy - rad, rad * 2, rad * 2); x.globalAlpha = al; x.imageSmoothingEnabled = li;
}

// ---------- Desenho da vila ----------
const liso = v => { const k = cv.width / W || 1; return Math.round(v * k) / k; };
// na tela de computador o menu da luta fica à esquerda: a câmera anda o bastante para ele não cobrir ninguém
function foraDoMenu(cx) {
  if (!BT.units) return cx;
  const m = $('bAct').getBoundingClientRect(), t = cv.getBoundingClientRect();
  if (t.width && m.width && m.width < t.width * .6 && m.height > t.height * .25) BT.margem = Math.max(BT.margem || 0, (m.right - t.left) / t.width * W);
  if (!BT.margem) return cx;
  const meia = u => (u.side === 'e' ? Math.max(16, (INI[u.k]?.[0] || 40) * .38) : 16), esq = Math.min(...BT.units.map(u => u.hx - meia(u))), dir = Math.max(...BT.units.map(u => u.hx + meia(u)));
  return Math.max(Math.min(cx, esq - BT.margem - 6), Math.min(cx, dir + 6 - W));
}
function updCam() {
  const tr = CONF.tremor && FA.tremor > t0 ? (FA.tremor - t0) / .28 * 3.5 : 0, trx = Math.sin(t0 * 95) * tr, tryy = Math.cos(t0 * 80) * tr;
  if (room && room.outdoor) { const fx = BT ? BT.C.x + 10 : P.x, fy = BT ? BT.C.y + (document.body.classList.contains('kb') ? 10 : 40) : P.y, sh = BT && BT.shake && CONF.tremor ? Math.sin(t0 * 90) * BT.shake * 8 : 0; cam.x = liso(clamp(BT ? foraDoMenu(fx - W / 2) : fx - W / 2, 0, room.w - W) + sh + trx); cam.y = liso(clamp(fy - 24 - H / 2, 0, room.h - H) + tryy); }
  else { // cômodos: a câmera centraliza ou acompanha o Kael quando a tela corta o cômodo
    cam.x = W >= RW ? -liso((W - RW) / 2) : liso(clamp(P.x - W / 2, 0, RW - W));
    cam.y = H >= RH ? -liso((H - RH) / 2) : liso(clamp(P.y - 24 - H / 2, 0, RH - H));
  }
}
function renderVila(dt) {
  const V = room; updLife(dt); updCam();
  const cx = cam.x, cy = cam.y, vis = (b) => !(b[0] > cx + W || b[0] + b[2] < cx || b[1] > cy + H || b[1] + b[3] < cy);
  g.save(); g.translate(-cx, -cy);
  g.drawImage(V.bg, cx, cy, W, H, cx, cy, W, H);
  drawPond(g);
  if (!CASTERS) juntaSombras(V);
  for (const b of BIRDS) drawBirdShadow(g, b); for (const b of FLOCK) drawBirdShadow(g, b); for (const f of FLIES) drawFly(g, f, 1);
  drawTufts(g, cx, cy);
  for (const l of LEAVES) if (l.z <= 0) drawLeaf(g, l);
  desenhaSombras(cx, cy);
  const list = [];
  for (const p of V.props) if (vis(p.b)) list.push({ y: p.y, f: () => { const hb = p.hb, fade = hb && P.y < p.y && P.x > hb[0] && P.x < hb[1] && P.y > hb[2]; if (fade) g.globalAlpha = .45; if (tapaLuta(p.y, ...p.b)) g.globalAlpha = .3; if (p.cv) g.drawImage(p.cv, p.cx, p.cy); if (p.a) p.a(g); g.globalAlpha = 1; } });
  for (const t of TREES) if (t.x > cx - 60 && t.x < cx + W + 60 && t.y + t.top < cy + H && t.y > cy - 10) list.push({ y: t.y, f: () => drawTree(g, t) });
  for (const b of BIRDS) if (b.z < 1 && b.st === 'g') list.push({ y: b.y, f: () => drawBird(g, b) });
  for (const k in NPC) { const n = NPC[k]; if (n.room === P.room && !n.hidden) list.push({ y: n.y, f: () => { drawNPC(g, n); marcaPedido(g, n); } }); }
  for (const a of AG) if (!a.hidden && a.x > cx - 30 && a.x < cx + W + 30 && a.y > cy - 10 && a.y < cy + H + 60) list.push({ y: a.y, f: () => drawAgent(g, a) });
  if (BT && !SO_CENA) for (const u of BT.units) list.push({ y: u.y, f: () => drawUnit(g, u) });
  if (!BT) for (const f of FAUNA) list.push({ y: f.y, f: () => desenhaBicho(g, f) });
  if (!SO_CENA) listaImpactos(list);
  if (BT) { if (!SO_CENA) list.push({ y: 1e9, f: () => drawComboPrompt(g) }); }
  else { list.push({ y: P.y, f: () => drawKael(g) }); for (const f of FOL) list.push(naFila(f)); }
  if (TGS) for (const [row] of TGR) if (row > cy - 6 && row < cy + H + 26) list.push({ y: row + 4.9, f: () => drawTallRow(g, row, cx) });
  for (const b of BUSH) if (b.x > cx - 20 && b.x < cx + W + 20) list.push({ y: b.y, f: () => drawBush(g, b) });
  for (const p of PONTOS) if (p.sala === 'vila' && !p.b && p.x > cx - 20 && p.x < cx + W + 20) list.push({ y: p.y, f: () => { if (tapaLuta(p.y, p.x - 14, p.y - 30, 28, 30)) g.globalAlpha = .3; drawPlanta(g, p); g.globalAlpha = 1; } });
  list.sort((a, b) => a.y - b.y).forEach(e => e.f());
  if (!SO_CENA) { drawField(g); desenhaGuia(g); drawRust(g); drawBattleFX(g); }
  // camada do alto: bandeirinhas, fumaça, folhas no ar, borboletas, pássaros voando
  const cols = ['#c83a30', '#f0c040', '#2a8a8a', '#f2e6cc', '#e07a2a'];
  if (!noAto1()) { for (const t of STALLS) { const c = t.a + t.w / 2, ty = t.b - 24; if (Math.abs(c - FX) < 30) continue; c < FX ? drawBunting(g, [c + 30, ty], [FX, FY - 46], cols) : drawBunting(g, [FX, FY - 46], [c - 30, ty], cols); }
  drawBunting(g, [440, 327], [780, 327], cols); drawBunting(g, [440, 539], [780, 539], cols); } // recolhidas quando o festival acaba
  drawSmoke(g);
  if (window.GFX > 0) { for (const l of LEAVES) if (l.z > 0) drawLeaf(g, l); for (const f of FLIES) drawFly(g, f); }
  for (const b of BIRDS) if (b.z >= 1) drawBird(g, b);
  for (const b of FLOCK) drawBird(g, b);
  // névoa sobre a floresta
  const fo = (t0 * 6) % VW;
  if (window.GFX > 0) { g.globalAlpha = .9; g.drawImage(V.fog, -fo, VH - 140); g.drawImage(V.fog, VW - fo, VH - 140); g.globalAlpha = .6; g.drawImage(V.fog, fo * .6 - VW, VH - 120); g.drawImage(V.fog, fo * .6, VH - 120); g.globalAlpha = 1; }
  g.restore();
  // sombras de nuvens que passam
  g.save(); const leve = nivelLuz() < 2; g.imageSmoothingEnabled = true; if (leve) V.nuvemLeve ||= sombraDeNuvem(V.cloud); else g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1 - DN.d;
  const ox = ((t0 * 9 - cx) % 512 + 512) % 512 - 512, oy = ((t0 * 3 - cy) % 512 + 512) % 512 - 512;
  if (window.GFX > 0) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.drawImage(leve ? V.nuvemLeve : V.cloud, ox + i * 512, oy + j * 512);
  g.restore();
  // luz do período: cor do ambiente, raios, brilho do lado do sol e contraste
  const L = luzDia(), sunK = (1 - DN.d), lado = sunInfo().slope < 0 ? 1 : 0, sx0 = lado * W, ox0 = W - sx0;
  g.save();
  g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${L.amb})`; g.fillRect(0, 0, W, H);
  if (leve) { g.restore(); luzLeve(L, sunK, sx0, ox0); return nightVila(); }
  g.globalCompositeOperation = 'screen'; drawSunRays(sunK * L.raios); g.globalAlpha = 1;
  glow(g, sx0, -20, W * .72, L.sol.join(','), L.forca * sunK);
  g.globalCompositeOperation = 'soft-light'; const fc = .85;
  const cg = g.createLinearGradient(sx0, 0, ox0, H); cg.addColorStop(0, `rgba(${L.sol},${.6 * sunK * fc})`); cg.addColorStop(.55, 'rgba(128,128,128,0)'); cg.addColorStop(1, `rgba(${L.somb},${.75 * sunK * fc})`); g.fillStyle = cg; g.fillRect(0, 0, W, H);
  g.restore();
  nightVila();
  const vgr = g.createRadialGradient(W / 2, H / 2, 140, W / 2, H / 2, 310); vgr.addColorStop(0, `rgba(${L.somb.map(v => v * .6 | 0)},0)`); vgr.addColorStop(1, `rgba(${L.somb.map(v => v * .6 | 0)},${.34 + DN.d * .1})`); g.fillStyle = vgr; g.fillRect(0, 0, W, H); brilhoDaTela(.16 + DN.d * .12);
}
let VEU = null;
function luzLeve(L, sunK, sx0, ox0) {
  const k = .25, w = Math.ceil(W * k), h = Math.ceil(H * k); if (!VEU || VEU[0].width !== w || VEU[0].height !== h) VEU = mk(w, h);
  const [c, x] = VEU, tela = g; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, 0, 0); x.imageSmoothingEnabled = true;
  g = x; drawSunRays(sunK * L.raios); g = tela; x.globalAlpha = 1;
  const r0 = W * .72, br = x.createRadialGradient(sx0, -20, 0, sx0, -20, r0), f = L.forca * sunK; br.addColorStop(0, `rgba(${L.sol},${f})`); br.addColorStop(.35, `rgba(${L.sol},${f * .55})`); br.addColorStop(1, `rgba(${L.sol},0)`); x.fillStyle = br; x.fillRect(0, 0, W, H);
  const cg = x.createLinearGradient(sx0, 0, ox0, H); cg.addColorStop(0, `rgba(${L.sol},${.17 * sunK})`); cg.addColorStop(.55, 'rgba(128,128,128,0)'); cg.addColorStop(1, `rgba(${L.somb},${.21 * sunK})`); x.fillStyle = cg; x.fillRect(0, 0, W, H);
  const vg = x.createRadialGradient(W / 2, H / 2, 140, W / 2, H / 2, Math.max(310, W * .46)); vg.addColorStop(0, `rgba(${L.somb},0)`); vg.addColorStop(1, `rgba(${L.somb.map(v => v * .6 | 0)},${.34 + DN.d * .1})`); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  g.save(); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, W, H); g.restore();
}

// ---------- Grupo: vida, magia e nível do herói ----------
const HERO = { nv: 1, pv: 42, pvMax: 42, pm: 12, pmMax: 12, exp: 0, expNext: 30 };
// experiência para passar do nível n para o seguinte; sobe cada vez menos em proporção, para o ritmo de batalhas por nível ficar entre 2 e 6
function xpNivel(n) { const T = [30, 60, 110, 180, 290, 440, 630, 870, 1150]; return T[n - 1] || Math.round(1150 * 1.2 ** (n - 9)); }
function updParty() {
  const h = HERO, set = (id, v, m) => { $('h' + id).style.width = (100 * v / m).toFixed(1) + '%'; $('t' + id).textContent = v + '/' + m; };
  set('pv', h.pv, h.pvMax); set('pm', h.pm, h.pmMax); set('xp', h.exp, h.expNext); $('hlv').textContent = 'Nv ' + h.nv;
}

// ---------- Raios de sol presos ao mapa: o ângulo e a força seguem a hora ----------
let BEAM = null; const BEAMS = [];
function sunInfo() { const h = hourF(), k = clamp((h - 5.8) / 13, 0, 1); return { slope: (h - 12.2) / 6 * .85, up: Math.max(0, Math.sin(Math.PI * k)), warm: 1 - Math.min(1, Math.abs(h - 12.2) / 6.5) }; }
function drawSunRays(sunK) {
  if (!BEAM) {
    const [c, x] = mk(64, 256), d = x.createImageData(64, 256);
    for (let v = 0, i = 0; v < 256; v++) for (let q = 0; q < 64; q++, i += 4) { const u = (q + .5) / 32 - 1; d.data[i] = 255; d.data[i + 1] = 236; d.data[i + 2] = 196; d.data[i + 3] = 255 * .5 * macio(1 - Math.abs(u)) * (.8 + .2 * Math.sin(q * .5 + v * .012)) * macio(v / 60) * macio((256 - v) / 110); }
    x.putImageData(d, 0, 0);
    BEAM = c; const r2 = rng(91); for (let X = -400; X < VW + 400; X += 70 + r2() * 90) BEAMS.push({ x: X, w: 26 + r2() * 62, a: .45 + r2() * .55, ph: r2() * 7 });
  }
  const S = sunInfo(), k = sunK * Math.min(1, .35 + S.up * .9); if (S.up < .03) return;
  const cx = cam.x, cy = cam.y, yref = 420;
  for (const b of BEAMS) {
    const sx = b.x - cx + S.slope * (cy - yref); // posição na tela no topo
    if (sx + S.slope * H < -60 && sx < -60) continue; if (sx > W + 60 && sx + S.slope * H > W + 60) continue;
    g.globalAlpha = Math.min(1, b.a * k * (.8 + .2 * Math.sin(t0 * .4 + b.ph)));
    g.save(); g.imageSmoothingEnabled = true; g.transform(b.w / 64, 0, S.slope, 1, sx, 0); g.drawImage(BEAM, 0, 0, 64, 256, 0, -20, 64, H + 40); g.restore();
  }
}
// lanternas de papel que sobem da praça nas noites de festival, e luzes mágicas
const SKYL = []; let skyT = 0;
function updSky(dt) {
  const h = hourF(); skyT -= dt;
  if (DN.d > .6 && (h > 19 || h < 1) && !noAto1() && skyT < 0 && SKYL.length < 14) { skyT = 1.6 + Math.random() * 2.5; SKYL.push({ x: FX + (Math.random() - .5) * 300, y: FY + (Math.random() - .5) * 120, z: 0, vz: 5 + Math.random() * 4, ph: Math.random() * 7, c: Math.random() < .25 ? '170,210,255' : '255,180,90' }); }
  for (const l of SKYL) { l.z += l.vz * dt; l.x += (Math.sin(t0 * .3 + l.ph) * 4 + 3) * dt; }
  for (let i = SKYL.length - 1; i >= 0; i--) if (SKYL[i].z > 520) SKYL.splice(i, 1);
}
function lampOn(L) { // cada poste acende num minuto diferente, como se o acendedor passasse um a um
  const h = hourF(), hs = ((L.x * 13 + L.y * 7) % 100) / 100, on = 17.4 + hs * 1.2, off = 5.4 + hs * .9;
  if (h >= on) return Math.min(1, (h - on) / .25); if (h < off) return 1; return 0;
}
// ---------- Relógio: dia e noite (o mundo segue mesmo com o Kael parado) ----------
let CLOCK = 8 * 60; // minutos do dia; começa às 8h, manhã do festival
const MIN_PER_SEC = 4; // 1 hora do jogo = 15 segundos
const DN = { d: 0, dusk: 0, n: 0 }; // n = noite de verdade; d e dusk = o que a tela mostra
// ---------- Luz do dia: cada período tem a sua cor, o seu brilho e a sua sombra ----------
// hora, cor do ambiente (multiplica), cor do brilho do sol, força do brilho, raios, cor da sombra, força da sombra
const LUZES = [
  [0, [255, 255, 255], [90, 120, 200], 0, 0, [6, 10, 34], .22],
  [4.6, [255, 255, 255], [90, 120, 200], 0, 0, [6, 10, 34], .22],
  [5.8, [226, 214, 236], [255, 160, 160], .22, .16, [30, 32, 70], .30],
  [7.2, [255, 230, 204], [255, 192, 124], .24, .34, [34, 36, 72], .44],
  [9.5, [255, 249, 238], [255, 226, 172], .14, .28, [20, 32, 62], .46],
  [12.5, [255, 255, 252], [255, 250, 230], .08, .18, [14, 28, 50], .50],
  [15.5, [255, 242, 218], [255, 210, 136], .20, .5, [26, 32, 58], .47],
  [17.6, [255, 212, 162], [255, 158, 80], .34, .72, [40, 34, 62], .46],
  [18.8, [236, 192, 190], [255, 124, 92], .28, .34, [36, 30, 70], .36],
  [20, [222, 214, 246], [150, 120, 224], .18, .1, [18, 16, 54], .26],
  [21.4, [255, 255, 255], [90, 120, 200], 0, 0, [6, 10, 34], .22],
  [24, [255, 255, 255], [90, 120, 200], 0, 0, [6, 10, 34], .22],
];
function luzDia() {
  const h = hourF(); let i = 1; while (i < LUZES.length - 1 && LUZES[i][0] < h) i++;
  const a = LUZES[i - 1], b = LUZES[i], k = clamp((h - a[0]) / (b[0] - a[0] || 1), 0, 1), m = (u, v) => u + (v - u) * k, c3 = (u, v) => u.map((n, j) => Math.round(m(n, v[j])));
  const L = { amb: c3(a[1], b[1]), sol: c3(a[2], b[2]), forca: m(a[3], b[3]), raios: m(a[4], b[4]), somb: c3(a[5], b[5]), sa: m(a[6], b[6]) };
  if (CLARO > 0) { L.amb = c3(L.amb, L.amb).map((n, j) => Math.round(n + ([255, 250, 240][j] - n) * CLARO)); L.forca *= 1 - .6 * CLARO; }
  return L;
}
// para onde a sombra cai: lado (positivo = direita) e quanto desce, em fração da altura
function sombraSol() { const s = sunInfo().slope; return { lado: clamp(s * 1.3, -1.15, 1.15), fundo: .2 + .1 * Math.abs(s) }; }
let CLARO = 0; // 1 = batalha: a cena fica sempre clara, seja qual for a hora
const hourF = () => CLOCK / 60;
const isNight = () => hourF() >= 19.5 || hourF() < 5.5;
function calcDN() {
  const h = hourF(); let d;
  if (h < 5) d = 1; else if (h < 7) d = 1 - (h - 5) / 2; else if (h < 17.5) d = 0; else if (h < 20) d = (h - 17.5) / 2.5; else d = 1;
  DN.n = d * d * (3 - 2 * d); DN.d = DN.n * (1 - CLARO);
  DN.dusk = h >= 16.5 && h < 20.5 ? Math.sin((h - 16.5) / 4 * Math.PI) : (h >= 5 && h < 7.5 ? Math.sin((h - 5) / 2.5 * Math.PI) * .6 : 0); DN.dusk *= 1 - CLARO;
}
let lastClk = -1;
// relógio de mostrador: metade de cima é o dia (sol e nuvens), metade de baixo é a noite (lua e estrelas)
function drawDial_old(hf) {
  const cv2 = $('dial'), x = cv2.getContext('2d'), S = 96, c = S / 2, R0 = 44;
  x.clearRect(0, 0, S, S); x.save(); x.translate(c, c);
  x.fillStyle = '#16244a'; x.beginPath(); x.arc(0, 0, R0 + 2, 0, 7); x.fill();
  x.fillStyle = '#e8e2d0'; x.beginPath(); x.arc(0, 0, R0 - 1, 0, 7); x.fill();
  const day = x.createLinearGradient(0, -R0, 0, 0); day.addColorStop(0, '#2aa4e0'); day.addColorStop(1, '#7cd0f4');
  x.fillStyle = day; x.beginPath(); x.arc(0, 0, R0 - 4, Math.PI, 0); x.closePath(); x.fill();
  x.fillStyle = '#1e2c64'; x.beginPath(); x.arc(0, 0, R0 - 4, 0, Math.PI); x.closePath(); x.fill();
  // sol
  x.fillStyle = '#f8c020'; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.beginPath(); x.moveTo(-14 + Math.cos(a) * 7, -20 + Math.sin(a) * 7); x.lineTo(-14 + Math.cos(a + .2) * 12, -20 + Math.sin(a + .2) * 12); x.lineTo(-14 + Math.cos(a - .2) * 12, -20 + Math.sin(a - .2) * 12); x.fill(); }
  x.beginPath(); x.arc(-14, -20, 7, 0, 7); x.fill(); x.fillStyle = '#ffe070'; x.beginPath(); x.arc(-15.5, -21.5, 4, 0, 7); x.fill();
  // nuvem
  x.fillStyle = '#ffffff'; for (const [ox, oy, r] of [[12, -12, 5], [17, -14, 6], [22, -12, 4.5], [17, -10, 5]]) { x.beginPath(); x.arc(ox, oy, r, 0, 7); x.fill(); }
  // lua e estrelas
  x.fillStyle = '#f8d040'; x.beginPath(); x.arc(14, 20, 10, 0, 7); x.fill(); x.fillStyle = '#1e2c64'; x.beginPath(); x.arc(19, 16, 9, 0, 7); x.fill();
  x.fillStyle = '#f8d040'; for (const [ox, oy] of [[-18, 12], [-8, 22], [-22, 26], [-4, 10]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 1.4 : 3.4; x.lineTo(ox + Math.cos(a) * r, oy + Math.sin(a) * r); } x.fill(); }
  // marcas: 6 (esquerda), 12 (alto), 18 (direita), 0 (baixo)
  x.strokeStyle = '#ffffff'; x.lineWidth = 2; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, l = i % 6 ? 3 : 7; x.globalAlpha = i % 6 ? .6 : 1; x.beginPath(); x.moveTo(Math.cos(a) * (R0 - 5), Math.sin(a) * (R0 - 5)); x.lineTo(Math.cos(a) * (R0 - 5 - l), Math.sin(a) * (R0 - 5 - l)); x.stroke(); }
  x.globalAlpha = 1;
  // ponteiro: 0h embaixo, 6h à esquerda, 12h no alto, 18h à direita
  const a = Math.PI / 2 + hf / 24 * Math.PI * 2;
  x.strokeStyle = '#0e1630'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * (R0 - 10), Math.sin(a) * (R0 - 10)); x.stroke();
  x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * (R0 - 11), Math.sin(a) * (R0 - 11)); x.stroke();
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(0, 0, 5, 0, 7); x.fill(); x.fillStyle = '#0e1630'; x.beginPath(); x.arc(0, 0, 2, 0, 7); x.fill();
  x.restore();
}
function passaTempo(m) { CLOCK += m; while (CLOCK >= 1440) { CLOCK -= 1440; flags.dia = (flags.dia || 0) + 1; } }
function tickClock(dt) {
  if (mode !== 'title' && mode !== 'end' && !paused) passaTempo(dt * MIN_PER_SEC);
  CLARO = clamp(CLARO + (BT ? dt : -dt) * 1.8, 0, 1); LUZ = clamp(LUZ + (flags.luz ? dt : -dt) * .7, 0, 1); calcDN();
  const m = Math.floor(CLOCK / 10) * 10; if (m === lastClk) return; lastClk = m;
  const h = Math.floor(m / 60), hf = m / 60, per = hf < 5 ? 'Madrugada' : hf < 12 ? 'Manhã' : hf < 17 ? 'Tarde' : hf < 19 ? 'Entardecer' : 'Noite';
  $('clkt').textContent = `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} · ${per}`; const mk2 = $('dmk'); mk2.style.left = (hf / 24 * 100).toFixed(1) + '%'; mk2.classList.toggle('lua', hf < 6 || hf >= 18.5);
}
function nightTint(k = 1) { const d = DN.d * k; return `rgb(${Math.round(255 - 180 * d)},${Math.round(255 - 158 * d)},${Math.round(255 - 92 * d)})`; }
// ---------- Luz do grupo à noite: um clarão fraco sempre, e os esporos da Lira depois que ela ensina a magia ----------
let LUZ = 0, NOITE = null; const ESPOROS = [];
const grupo = () => [P, ...(room.outdoor ? FOL : [])];
function lampiao(L) { // clarão de uma luz da rua no chão, traçado uma vez: casas, barracas, bancos e troncos fazem sombra
  if (L.traco) return L.traco; const R0 = L.lamp ? 112 : L.win ? 30 + L.r * 1.3 : L.r * 1.7, e = .5, w = Math.ceil(R0 * 2 * e), h = Math.ceil(w * .7), Y0 = L.y + (L.lamp ? 46 : L.win ? L.chao - L.y : 8), [c, x] = mk(w, h), d = x.createImageData(w, h), cor = L.c.split(','), perto = [], simples = nivelLuz() < 1;
  if (!simples) { for (const r of room.solid) if (r[0] < L.x + R0 && r[0] + r[2] > L.x - R0 && r[1] < Y0 + R0 && r[1] + r[3] > Y0 - R0) perto.push(r); for (const t of TREES) if (room === rooms.vila && Math.abs(t.x - L.x) < R0 && Math.abs(t.y - Y0) < R0 && Math.abs(t.x - L.x) > 6) perto.push([t.x - 4, t.y - 5, 8, 5]); }
  for (let j = 0, i = 0; j < h; j++) for (let q = 0; q < w; q++, i += 4) {
    const dx = (q + .5) / e - R0, dy = ((j + .5) / h * 2 - 1) * R0 * .7, n = Math.hypot(dx, dy / .7) / R0; if (n >= 1) continue;
    const a = (1 / (1 + n * n * 7) - .125) / .875 * macio((1 - n) * 3), v = perto.length && a > .02 ? .3 + .7 * veLuz(L.x + dx, Y0 + dy, L.x, Y0, 3.5, perto, 5) : 1;
    d.data[i] = cor[0]; d.data[i + 1] = cor[1]; d.data[i + 2] = cor[2]; d.data[i + 3] = 255 * Math.max(0, a) * v; }
  x.putImageData(d, 0, 0); return L.traco = { c, R: R0, Y: Y0 };
}
function acesa(L, h) { // quanto a luz está acesa a esta hora
  if (L.lamp) return lampOn(L);
  if (L.win) return velaDaCasa(L.casa, L.tavern);
  return 1;
}
function escurece(x, k, ox, oy, w, h) { // multiplica a noite sobre a cena, com a claridade de cada luz e em volta de cada um
  const e = LEVE ? .25 : .5, lw = Math.ceil(w * e), lh = Math.ceil(h * e); if (!NOITE || NOITE[0].width !== lw || NOITE[0].height !== lh) NOITE = mk(lw, lh);
  const [c, n] = NOITE; n.setTransform(e, 0, 0, e, 0, 0); n.globalCompositeOperation = 'source-over'; n.fillStyle = nightTint(k); n.fillRect(0, 0, w + 4, h + 4); n.globalCompositeOperation = 'lighter'; n.imageSmoothingEnabled = true;
  const gr = grupo(), raio = 50 + 46 * LUZ + Math.sin(t0 * 1.7) * 2 * LUZ, H0 = hourF();
  for (const L of room.nl || []) { if (L.x < ox - 130 || L.x > ox + w + 130 || L.y < oy - 130 || L.y > oy + h + 130) continue; const on = acesa(L, H0); if (!on) continue;
    if (L.win) { const [a, b, w2, h2] = L.win; n.fillStyle = `rgba(255,236,205,${.95 * on * DN.d})`; n.fillRect(a - ox, b - oy, w2, h2); glow(n, L.x - ox, L.y - oy, L.r * 1.5, L.c, .55 * on * DN.d); if (!L.chao) continue; }
    const t = lampiao(L), f = 1 + Math.sin(t0 * 7 + L.x) * .03 + Math.sin(t0 * 17 + L.y) * .02; n.globalAlpha = Math.min(1, (L.lamp ? .95 : L.a * 1.1) * on * DN.d * f); n.drawImage(t.c, L.x - ox - t.R, t.Y - oy - t.R * .7, t.R * 2, t.R * 1.4); n.globalAlpha = 1;
    if (!L.win) glow(n, L.x - ox, L.y - oy, L.lamp ? 46 : L.r * 1.1, L.c, .7 * on * DN.d); }
  if (P.room === 'vila') { for (const a of AG) if (!a.hidden && (a.lantern || a.orb)) glow(n, a.x - ox + (a.lantern ? a.flip ? -9 : 7 : 0), a.y - oy - 8, 62, a.lantern ? '255,196,120' : a.orbC, .7 * DN.d); glow(n, FX - ox, FY - oy, 90, '110,180,235', .3 * DN.d); }
  gr.forEach((o, i) => glow(n, o.x - ox, o.y - 12 - oy, raio * (i ? .8 : 1), LUZ > .5 ? '196,210,130' : '150,150,150', (.42 + .4 * LUZ) * DN.d * (i ? .55 : 1)));
  x.save(); x.imageSmoothingEnabled = true; x.globalCompositeOperation = 'multiply'; x.drawImage(c, 0, 0, lw / e, lh / e); x.restore();
}
function drawEsporos(x, ox, oy) { // cada esporo flutua em volta do dono e se atrasa quando ele anda
  const a = DN.d * LUZ; if (a < .02) return; const gr = grupo();
  gr.forEach((o, i) => { for (let k = 0; k < (i ? 6 : 9); k++) {
    const e = ESPOROS[i * 9 + k] ||= { x: o.x, y: o.y, ph: k * 2.4 + i, r: 15 + (k * 7) % 17, v: .5 + (k % 4) * .17, s: k % 3 ? 1 : 2 };
    const an = t0 * e.v * (k % 2 ? 1 : -1) + e.ph, tx = o.x + Math.cos(an) * e.r, ty = o.y - 15 + Math.sin(an * 1.3) * e.r * .62 + Math.sin(t0 * 1.1 + e.ph) * 3;
    if (Math.hypot(tx - e.x, ty - e.y) > 140) { e.x = tx; e.y = ty; } e.x += (tx - e.x) * .06; e.y += (ty - e.y) * .06;
    const p = a * (.6 + .4 * Math.sin(t0 * 2.3 + e.ph * 3)), X = e.x - ox, Y = e.y - oy;
    glow(x, X, Y, 5 + e.s * 3, k % 4 ? "190,255,120" : "255,226,130", .36 * p); glow(x, X, Y, .9 + e.s * .7, '246,255,206', p);
  } });
}
function falaDaLuz() { // na primeira noite com o grupo, a Lira mostra a magia
  if (!flags.trio || flags.luz || flags.luzFala || DN.n < .45 || mode !== 'play' || BT || paused || P.room !== 'vila' || ZONE_T > 0) return;
  flags.luzFala = 1; P.moving = false;
  startDialog([
    { s: 'bram', e: 'triste', t: 'Tá ficando escuro... Não que eu tenha medo. É que eu não vejo onde piso.' },
    { s: 'lira', e: 'alegre', t: 'Então chegou a hora! Aprendi uma magia para iluminar os caminhos. Fiquem pertinho.' },
    { do: () => { flags.luz = 1; sfx('heal'); } },
    { s: 'lira', e: 'neutro', t: 'São esporos da natureza. De dia eles dormem debaixo das folhas, e à noite acordam para guiar quem cuida da mata.' },
    { s: 'kael', e: 'surpreso', t: 'Eles estão vindo com a gente! Dá para ver a estrada de novo.' },
    { s: 'bram', e: 'alegre', t: 'Um pousou no meu nariz! Posso ficar com ele?' },
    { s: 'lira', e: 'piscando', t: 'Pode. Só não pode comer.' }]);
}
function nightVila() { // escurece o mundo e acende postes, janelas e vaga-lumes
  const d = DN.d, du = DN.dusk, cx = cam.x, cy = cam.y;
  const h = hourF();
  if (d < .01 && !(h > 17 && h < 20)) return;
  const dd = forcaDaNoite();
  g.save(); if (d > .01) escurece(g, 1, cx, cy, W, H);
  g.globalCompositeOperation = 'lighter';
  for (const L of room.nl || []) { // o chão recebe a luz de postes, janelas e portas
    if (L.x < cx - 90 || L.x > cx + W + 90 || L.y < cy - 90 || L.y > cy + H + 40) continue;
    const on = L.win ? L.chao && acesa(L, h) : L.lamp ? lampOn(L) : (h >= 17 || h < 1) ? 1 : 0; if (!on) continue;
    g.save(); g.translate(L.x - cx, (L.chao || L.y + (L.lamp ? 46 : 26)) - cy); g.scale(1, .46); glow(g, 0, 0, L.lamp ? 62 : 38, '255,166,72', (L.lamp ? .13 : .1) * dd * on); g.restore();
  }
  for (const L of room.nl || []) {
    if (L.x < cx - 80 || L.x > cx + W + 80 || L.y < cy - 80 || L.y > cy + H + 80) continue;
    const on = acesa(L, h);
    if (!on) continue;
    const f = (1 + Math.sin(t0 * 7 + L.x) * .04 + Math.sin(t0 * 17 + L.y) * .03) * on;
    glow(g, L.x - cx, L.y - cy, L.r * f, L.c, L.a * .5 * dd * f);
    if (L.lamp) { glow(g, L.x - cx, L.y - cy, 17, '255,205,130', .4 * dd * on); glow(g, L.x - cx, L.y - cy, 7, '255,240,200', .85 * on); for (let m = 0; m < 3; m++) { const an = t0 * (2 + m) + m * 2 + L.x; g.fillStyle = `rgba(255,240,200,${.6 * dd})`; g.fillRect(L.x - cx + Math.cos(an) * (5 + m * 2), L.y - cy + Math.sin(an * 1.3) * 4, 1, 1); } }
  }
  if (P.room === 'vila') for (const a of AG) if (a.lantern && !a.hidden) { const f = 1 + Math.sin(t0 * 9 + a.ph) * .06; glow(g, a.x - cx + (a.flip ? -9 : 7), a.y - cy - 15, 30 * f, '255,190,100', .36 * dd); }
  if (P.room === 'vila') for (const a of AG) if (a.orb && !a.hidden) { const [ox, oy] = orbPos(a), f = 1 + Math.sin(t0 * 5 + a.ph) * .15; glow(g, ox - cx, oy - cy, 26 * f, a.orbC, .36 * dd); glow(g, ox - cx, oy - cy, 6, '235,250,255', .9 * dd); for (let k = 1; k < 6; k++) { const q = orbPos(a, k * .12); g.fillStyle = `rgba(${a.orbC},${.5 * dd * (1 - k / 6)})`; g.fillRect(q[0] - cx, q[1] - cy, 1, 1); } }
  if (P.room === 'vila') {
    const fr = .5 + .5 * Math.sin(t0 * 1.1); glow(g, FX - cx, FY - cy, 60, '110,200,255', .22 * d * (.7 + .3 * fr)); for (let k = 0; k < 8; k++) { const an = k / 8 * 6.28 + t0 * .25; g.fillStyle = `rgba(150,230,255,${.7 * d * (.5 + .5 * Math.sin(t0 * 2 + k))})`; g.fillRect(FX - cx + Math.cos(an) * 30, FY - cy + Math.sin(an) * 10, 2, 1); }
    glow(g, 949 - cx, 720 - cy, 46, '120,230,220', .35 * d * (.6 + .4 * Math.sin(t0 * 1.3)));
    for (const l of SKYL) { const X = l.x - cx, Y = l.y - l.z - cy, fl = 1 + Math.sin(t0 * 8 + l.ph) * .08, fade = Math.min(1, l.z / 30) * Math.min(1, (520 - l.z) / 120); glow(g, X, Y, 16 * fl, l.c, .45 * d * fade); g.fillStyle = `rgba(255,236,190,${.95 * d * fade})`; g.fillRect(X - 1, Y - 2, 3, 4); }
  }
  for (const f of P.room === 'vila' ? FLIES : []) { const [X, Y, Z] = flyPos(f), p = .5 + .5 * Math.sin(t0 * 2.6 + f.ph * 3); glow(g, X - cx, Y - Z - cy, 9, '190,255,120', .6 * d * p); g.fillStyle = `rgba(240,255,190,${d * p})`; g.fillRect(X - cx, Y - Z - cy, 1, 1); }
  if (P.room === 'vila' && (h > 18 || h < 2)) for (const n of NOTES) { g.fillStyle = `rgba(255,226,150,${n.a * d})`; const X = n.x - cx, Y = n.y - cy; g.fillRect(X, Y, 1, 4); g.fillRect(X - 2, Y + 3, 3, 2); g.fillRect(X + 1, Y, 2, 1); }
  if (P.room === 'vila') brilhoPlantas(cx, cy, d); drawEsporos(g, cx, cy); g.restore();
}
const NOTES = [];
function updNotes(dt) {
  const h = hourF();
  if ((h > 18 || h < 2) && Math.random() < dt * 1.6) NOTES.push({ x: 1380 + Math.random() * 90, y: 240 + Math.random() * 20, vx: (Math.random() - .5) * 8, a: 1 });
  for (const n of NOTES) { n.y -= 10 * dt; n.x += n.vx * dt + Math.sin(t0 * 3 + n.y) * .2; n.a -= .35 * dt; }
  for (let i = NOTES.length - 1; i >= 0; i--) if (NOTES[i].a <= 0) NOTES.splice(i, 1);
}

// ---------- Caminhos para os moradores (grafo das ruas) ----------
let NAV = null;
function buildNav(V) {
  const N = [], E = [];
  const add = (x, y) => { N.push([x, y]); E.push([]); return N.length - 1; };
  const link = (a, b) => { if (a === b || E[a].includes(b)) return; E[a].push(b); E[b].push(a); };
  for (const [x0, y0, x1, y1] of ROADS) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(L / 24)); let prev = -1; for (let i = 0; i <= n; i++) { const t = i / n, X = x0 + (x1 - x0) * t, Y = y0 + (y1 - y0) * t; if (inPlaza(X, Y, -2) || X < 70 || X > VW - 30 || Y < 110 || Y > 730) { prev = -1; continue; } const k = add(X, Y); if (prev >= 0) link(prev, k); prev = k; } }
  const ring = []; for (let k = 0; k < 18; k++) { const an = k / 18 * Math.PI * 2; ring.push(add(FX + Math.cos(an) * 108, FY + 6 + Math.sin(an) * 52)); }
  ring.forEach((i, k) => link(i, ring[(k + 1) % 18]));
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) if (Math.hypot(N[i][0] - N[j][0], N[i][1] - N[j][1]) < 26) link(i, j);
  const nearestOf = (x, y, set) => set.reduce((b, i) => Math.hypot(N[i][0] - x, N[i][1] - y) < Math.hypot(N[b][0] - x, N[b][1] - y) ? i : b, set[0]);
  const street = N.map((_, i) => i).filter(i => !ring.includes(i));
  for (const [ex, ey] of [[410, 478], [810, 478], [610, 606]]) link(nearestOf(ex, ey, street), nearestOf(ex, ey, ring));
  const spot = (x, y) => { const k = add(x, y); link(k, nearestOf(x, y, street)); return k; };
  NAV = { N, E, ring, street, doors: V.doors.map(([x, y]) => spot(x, y)), terrace: [[1330, 330, 1], [1374, 330, -1], [1470, 330, 1], [1514, 330, -1]].map(([x, y, f]) => ({ n: spot(x, y), face: f })), nearest: (x, y) => nearestOf(x, y, N.map((_, i) => i)) };
}
function route(a, b) {
  const { N, E } = NAV, n = N.length, dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), done = new Uint8Array(n);
  dist[a] = 0;
  for (;;) { let u = -1, best = Infinity; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; } if (u < 0 || u === b) break; done[u] = 1; for (const v of E[u]) { const d = best + Math.hypot(N[u][0] - N[v][0], N[u][1] - N[v][1]); if (d < dist[v]) { dist[v] = d; prev[v] = u; } } }
  const out = []; for (let u = b; u >= 0; u = prev[u]) { out.unshift([N[u][0] + (Math.random() - .5) * 8, N[u][1] + (Math.random() - .5) * 6]); if (u === a) break; }
  return out;
}

// ---------- Moradores que andam pela vila (sem diálogo nem retrato) ----------
// suposição: nomes e rotinas inventados para dar vida à vila; casas: 0 Kael, 1 padaria, 2 cabana, 3 Eden Beer, 4 casa rosa, 5 casa sul A, 6 casa sul B
const AGDEF = [
  { img: 'p_lavrador', home: 5, sched: [[6, 'passeio'], [19, 'terraco', 0], [23.5, 'casa']], lanternAtNight: 1 },
  { img: 'p_ferreiro', home: 6, sched: [[0.5, 'casa'], [7, 'passeio'], [19.5, 'terraco', 1], [22, 'bar']] },
  { img: 'p_moleiro', home: 4, sched: [[7, 'passeio'], [21, 'casa']], lanternAtNight: 1 },
  { img: 'p_guarda', home: 3, sched: [[0, 'ronda']], speed: 17, lanternAtNight: 1 },
  { img: 'p_tecela', home: 4, sched: [[7.5, 'passeio'], [20.5, 'casa']], orbAtNight: 1, orbC: '210,160,255' },
  { img: 'p_padeira', home: 1, sched: [[5.5, 'passeio'], [18, 'casa']] },
  { img: 'p_pastora', home: 6, sched: [[1, 'casa'], [7, 'passeio'], [20, 'terraco', 2]], orbAtNight: 1, orbC: '140,210,255' },
  { img: 'p_idosa', home: 5, sched: [[8, 'passeio'], [17, 'casa']], speed: 12 },
  { img: 'p_menino', home: 5, sched: [[8, 'passeio'], [19, 'casa']], speed: 30, kid: 1 },
  { img: 'p_menina', home: 6, sched: [[8, 'passeio'], [19, 'casa']], speed: 28, kid: 1 },
  { img: 'p_lavrador', home: 2, sched: [[9, 'passeio'], [20, 'terraco', 3], [23, 'casa']], tint: 1 },
];
const AG = [];
function orbPos(a, lag = 0) { const t = t0 - lag; return [a.x + Math.cos(t * 1.7 + a.ph) * 9, a.y - 30 + Math.sin(t * 2.3 + a.ph) * 4]; }
const pick = arr => arr[(Math.random() * arr.length) | 0];
const LINES = { get dia() { return noAto1() ? ['Bom dia!', 'Que sol, hein?', 'Viu a névoa hoje?', 'Fecha a janela à noite.', 'Trabalho não espera.', 'O portão abriu sozinho...'] : ['Que festa bonita!', 'Já provou a torta?', 'Olha as bandeirinhas!', 'Bom festival!', 'Que sol, hein?', 'Vou ver o concurso!']; }, noite: ['Saúde!', 'Mais uma rodada!', 'Ha ha ha!', 'À nossa!', '♪ La la la ♪', 'Que noite boa!'], kid: ['Pega!', 'Não vale!', 'Hihi!', 'Corre!'] };
function curAct(a) { const h = hourF(); let cur = a.sched[a.sched.length - 1]; for (const s of a.sched) if (h >= s[0]) cur = s; return cur; }
function initAgents() {
  AG.length = 0;
  for (const d of AGDEF) {
    const im = IMG[d.img], a = { ...d, im, ch: im.height / 6, x: 0, y: 0, dir: 'down', flip: false, t: 0, moving: false, path: [], wait: 0, hidden: false, actKey: '', ph: Math.random() * 7, greet: -99, speed: d.speed || 20, pi: 0 };
    planAgent(a, true); AG.push(a);
  }
}
function planAgent(a, init) {
  const act = curAct(a), key = act.join(':'); if (key === a.actKey && !init) return; a.actKey = key; a.act = act;
  const { N } = NAV, home = NAV.doors[a.home];
  const placeAt = n => { a.x = N[n][0] + (Math.random() - .5) * 10; a.y = N[n][1] + (Math.random() - .5) * 8; };
  if (init) {
    if (act[1] === 'casa' || act[1] === 'bar') { a.hidden = true; a.x = N[home][0]; a.y = N[home][1]; return; }
    placeAt(act[1] === 'terraco' ? NAV.terrace[act[2]].n : act[1] === 'ronda' ? NAV.street[(Math.random() * NAV.street.length) | 0] : (Math.random() < .5 ? NAV.ring : NAV.street)[(Math.random() * (Math.random() < .5 ? NAV.ring : NAV.street).length) | 0] ?? NAV.ring[0]);
  } else if (a.hidden) { a.hidden = false; a.x = N[home][0]; a.y = N[home][1] + 2; abrePorta(a.home); }
  goNext(a);
}
const abrePorta = i => { const o = rooms.vila?.houses?.[i]; if (o) o.portaT = t0; };
function portaAberta(x, o) { // a folha da própria porta gira para dentro, mostra o interior e fecha de novo
  const k = t0 - o.portaT; if (!(k >= 0 && k < 1.5)) return;
  const ab = Math.min(1, k / .3, (1.5 - k) / .4), im = CEN[o.arte]; if (!im) return;
  const w = o.tavern ? 34 : 24, h = o.tavern ? 46 : 43, X = Math.round(o.a + o.door + o.dw / 2 - w / 2), Y = o.b + o.wh - 6 - h;
  const x0 = Math.round(o.a + o.w / 2 - im.width / 2), y0 = Math.round(o.b + o.wh + 3 - im.height);
  vg(x, X, Y, w, h, ['#140a05', '#2a160a', '#6a4020']); // lá dentro
  x.drawImage(im, X - x0, Y - y0, w, h, X, Y, w * (1 - ab * .82), h); R(x, `rgba(10,5,2,${ab * .35})`, X, Y, w * (1 - ab * .82), h);
}
function goNext(a) {
  const act = a.act[1], from = NAV.nearest(a.x, a.y); let to;
  if (act === 'casa') to = NAV.doors[a.home];
  else if (act === 'bar') to = NAV.doors[3];
  else if (act === 'terraco') to = NAV.terrace[a.act[2]].n;
  else if (act === 'ronda') { const R0 = [[235, 300], [410, 478], [610, 660], [882, 712], [1240, 600], [1240, 150], [1422, 330], [1660, 400], [1115, 400], [895, 330], [810, 478], [200, 478]]; a.pi = (a.pi + 1) % R0.length; to = NAV.nearest(...R0[a.pi]); }
  else to = (Math.random() < .55 ? NAV.ring : NAV.street)[(Math.random() * (Math.random() < .55 ? NAV.ring : NAV.street).length) | 0] ?? NAV.ring[0];
  a.path = route(from, to); a.path.push([NAV.N[to][0], NAV.N[to][1]]);
}
function updAgents(dt) {
  const h = hourF();
  for (const a of AG) {
    a.lantern = a.lanternAtNight && (DN.d > .35 || DN.dusk > .5); a.orb = a.orbAtNight && (DN.d > .3 || DN.dusk > .5);
    planAgent(a);
    if (a.hidden) continue;
    if (a.wait > 0) { a.wait -= dt; a.moving = false; if (a.wait <= 0 && a.needNext) { a.needNext = 0; goNext(a); } if (a.act[1] === 'terraco') { a.dir = 'side'; a.flip = NAV.terrace[a.act[2]].face < 0; if (Math.random() < dt * .12) a.bub = { t: LINES.noite[(Math.random() * LINES.noite.length) | 0], until: t0 + 2.2 }; } else if (Math.random() < dt * .04 && DN.d < .5) a.bub = { t: (a.kid ? LINES.kid : LINES.dia)[(Math.random() * (a.kid ? LINES.kid : LINES.dia).length) | 0], until: t0 + 2.2 }; continue; }
    const p = a.path[0];
    if (!p) {
      const act = a.act[1];
      if (act === 'casa' || act === 'bar') { // abre a porta, entra e só então some
        if (!a.entra) { a.entra = t0; abrePorta(act === 'bar' ? 3 : a.home); }
        a.dir = 'up'; a.moving = true; a.t += dt; a.y -= 8 * dt;
        if (t0 - a.entra > .8) { a.hidden = true; a.moving = false; a.entra = 0; a.y += 6; } continue;
      }
      if (act === 'terraco') { a.wait = 9999; continue; }
      a.wait = act === 'ronda' ? 1 + Math.random() * 2 : 2 + Math.random() * 6; a.dir = 'down'; a.needNext = 1; continue;
    }
    const dx = p[0] - a.x, dy = p[1] - a.y, d = Math.hypot(dx, dy);
    if (d < 1.5) { a.path.shift(); continue; }
    // desvia de quem está no caminho (o Kael e os amigos) e segue em frente
    const ux = dx / d, uy = dy / d; let ax = 0, ay = 0;
    if (P.room === 'vila') for (const o of [P, ...FOL]) { const rx = o.x - a.x, ry = o.y - a.y, ahead = rx * ux + ry * uy, lat = -rx * uy + ry * ux; if (ahead > -6 && ahead < 28 && Math.abs(lat) < 14) { const sd = lat >= 0 ? -1 : 1, w = 1 - Math.max(0, ahead) / 28; ax += -uy * sd * w * 1.8; ay += ux * sd * w * 1.8; } }
    a.av = a.av || [0, 0]; a.av[0] += (ax - a.av[0]) * Math.min(1, dt * 8); a.av[1] += (ay - a.av[1]) * Math.min(1, dt * 8);
    let mx = ux + a.av[0], my = uy + a.av[1]; const ml = Math.hypot(mx, my) || 1; mx /= ml; my /= ml;
    const sp = a.speed * dt * (Math.hypot(a.av[0], a.av[1]) > .3 ? .85 : 1); a.x += mx * Math.min(sp, d + 4); a.y += my * Math.min(sp, d + 4); a.moving = true; a.t += dt;
    if (Math.abs(mx) > Math.abs(my) * .9) { a.dir = 'side'; a.flip = mx < 0; } else a.dir = my > 0 ? 'down' : 'up';
    if (P.room === 'vila' && t0 - a.greet > 50 && Math.hypot(P.x - a.x, P.y - a.y) < 34) { a.greet = t0; a.bub = { t: a.kid ? 'Oi, Kael!' : h < 12 ? 'Bom dia, Kael!' : h < 18.5 ? 'Boa tarde!' : 'Boa noite, menino.', until: t0 + 2 }; }
  }
}
function drawAgent(x, a) {
  const row = { down: 0, up: 2, side: 4 }[a.dir] + (a.moving ? 1 : 0), fr = a.moving ? ((a.t * (a.kid ? 12 : 9)) | 0) % 8 : ((t0 * 1.6 + a.ph) | 0) % 4;
  const X = Math.round(a.x), Y = Math.round(a.y), ch = a.ch;
  shadow(x, X, Y, a.kid ? 6 : 7);
  if (a.flip) { x.save(); x.translate(X, 0); x.scale(-1, 1); x.drawImage(a.im, fr * 40, row * ch, 40, ch, -20, Y - ch + 2, 40, ch); x.restore(); }
  else x.drawImage(a.im, fr * 40, row * ch, 40, ch, X - 20, Y - ch + 2, 40, ch);
  if (!a.moving && a.wait > 100 && a.act[1] === 'terraco') cen(x, 'd_caneca', X + (a.flip ? -7 : 7), Y - 9); // bebendo à mesa da taverna
  if (a.lantern && IMG.lanterna_mao) { const lx = X + (a.flip ? -9 : 7), q = a.moving ? [0, 1, 2, 1, 0, 3, 4, 3][(t0 * 7 + a.ph | 0) % 8] : 0; x.drawImage(IMG.lanterna_mao, q * 16, 0, 16, 22, lx - 5, Y - 21, 10, 14); }
}

// ---------- Balões de fala (texto nítido, fora do pixel) ----------
const BUBS = new Map();
function drawBubbles() {
  const live = new Set(), host = $('bubs');
  if (room && room.outdoor && mode !== 'title') {
    const src = [];
    for (const k in NPC) { const n = NPC[k]; if (n.room === P.room && !n.hidden && n.bub && t0 < n.bub.until) src.push([n, IMG[n.img].height + 6 + (n.hopY || 0)]); }
    for (const a of AG) if (!a.hidden && a.bub && t0 < a.bub.until && P.room === 'vila') src.push([a, a.ch - 4]);
    for (const [n, hh] of src) {
      let el = BUBS.get(n); if (!el) { el = document.createElement('div'); el.className = 'bub'; host.appendChild(el); BUBS.set(n, el); }
      if (el.dataset.t !== n.bub.t) { el.textContent = n.bub.t; el.dataset.t = n.bub.t; }
      el.classList.toggle('call', !!n.bub.call);
      el.style.left = (n.x - cam.x) + 'px'; el.style.top = (n.y - hh - cam.y) + 'px'; el.style.opacity = Math.min(1, (n.bub.until - t0) * 4);
      live.add(n);
    }
  }
  for (const [n, el] of BUBS) if (!live.has(n)) { el.remove(); BUBS.delete(n); }
}

// letras de placa: desenhadas pixel a pixel para ficarem nítidas na resolução do mapa
const LETRAS = {
  A: '.##.|#..#|#..#|####|#..#|#..#', C: '.###|#...|#...|#...|#...|.###', D: '###.|#..#|#..#|#..#|#..#|###.', E: '###|#..|##.|#..|#..|###', 'É': '###|#..|##.|#..|#..|###',
  I: '#|#|#|#|#|#', L: '#..|#..|#..|#..|#..|###', M: '#...#|##.##|#.#.#|#...#|#...#|#...#', O: '.##.|#..#|#..#|#..#|#..#|.##.', P: '###.|#..#|#..#|###.|#...|#...', R: '###.|#..#|#..#|###.|#.#.|#..#',
  S: '.###|#...|.##.|...#|...#|###.', T: '###|.#.|.#.|.#.|.#.|.#.', U: '#..#|#..#|#..#|#..#|#..#|.##.', ' ': '..|..|..|..|..|..',
};
function letreiro(x, t, cx, y, cor) {
  const ls = [...t].map(c => [c, LETRAS[c].split('|')]); let X = Math.round(cx - (ls.reduce((s, l) => s + l[1][0].length + 1, -1)) / 2); x.fillStyle = cor;
  for (const [c, m] of ls) { m.forEach((r, j) => [...r].forEach((p, i) => { if (p === '#') x.fillRect(X + i, y + 1 + j, 1, 1); })); if (c === 'É') x.fillRect(X + 1, y - 1, 2, 1); X += m[0].length + 1; }
}

// ---------- Campos do Leste: rota de treino a leste da vila ----------
const TALL = [[2030, 392, 330, 56], [2050, 508, 320, 110], [2150, 290, 140, 64], [2120, 650, 130, 50]];
const inTall = (x, y) => (AREAS[P.room]?.tall || TALL).some(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h);
const RIVER = [2560, 60, 70, 700];
const TL = LEVE ? 19 : 16; let TGS = null; const TG = [], TGR = new Map();
function buildTallSprites() { // 4 variações de touceira x 7 inclinações, numa única folha
  const [c, x] = mk(7 * 48, 4 * 66); x.imageSmoothingEnabled = true;
  for (let v = 0; v < 4; v++) for (let f = -3; f <= 3; f++) { x.save(); x.beginPath(); x.rect((f + 3) * 48, v * 66, 48, 66); x.clip(); x.translate((f + 3) * 48, v * 66); x.scale(3, 3); x.translate(8, 22); x.transform(1, 0, -f * .11, 1, 0, 0); if (v & 1) x.scale(-1, 1); cen(x, 'd_capim_alto', 0, 1, 16, [17, 20, 18, 21][v]); x.restore(); }
  TGS = emAlta(c, 7 * 16, 4 * 22, 3);
}
function buildTall(r, TG0 = TG, TGR0 = TGR, areas = TALL) {
  TG0.length = 0; TGR0.clear();
  for (const [a, b, w, h] of areas) for (let y = b + 4; y < b + h; y += LEVE ? 8 : 6) for (let x = a + 3; x < a + w; x += LEVE ? 11 : 9) { // no toque, menos touceiras e um pouco mais largas
    const X = x + (r() - .5) * 7, Y = y + (r() - .5) * 5;
    const nx = (X - a - w / 2) / (w / 2), ny = (Y - b - h / 2) / (h / 2), onda = Math.sin(X * .11 + b) * .2 + Math.sin(Y * .17 + a) * .2;
    const borda = Math.abs(nx) ** 3 + Math.abs(ny) ** 3 + onda; if (borda > 1.15 || borda > .8 && r() < .5) continue;
    const c = { x: X, y: Y | 0, v: (r() * 4) | 0, ph: r() * 7, push: 0 };
    TG0.push(c); const k = Math.floor(c.y / 5) * 5; if (!TGR0.has(k)) TGR0.set(k, []); TGR0.get(k).push(c);
  }
}
function drawTallRow(x, row, cx, mapa = TGR) {
  for (const c of mapa.get(row)) {
    if (c.x < cx - 20 || c.x > cx + W + 20) continue;
    let bend = wind(c.x, c.y, t0) * 1.4 + Math.sin(t0 * 2.1 + c.ph) * .4 + c.push;
    const fi = clamp(Math.round(bend) + 3, 0, 6);
    if (c.flat) { const k = BT ? .3 : clamp(.3 + (t0 - c.flat) / 20, .3, 1); if (k >= 1) c.flat = 0; x.drawImage(TGS, fi * 16, c.v * 22, 16, 22, c.x - TL / 2, c.y + 1 - 22 * k, TL, 22 * k); }
    else x.drawImage(TGS, fi * 16, c.v * 22, 16, 22, c.x - TL / 2, c.y - 21, TL, 22);
  }
}
const RUST = [];
// ---------- Bichos e seres do capim: aparecem nas rotas e fogem de quem chega perto ----------
const FAUNA = [], TIPOS_FAUNA = ['coelho', 'coelho', 'ourico', 'broto', 'lumim'];
const TIPOS_MONTE = 'marmota lebre raposab cabritinho corujinha gelinho ventinho duende_p salamandra borboleta'.split(' ');
const TIPOS_MATA = 'esquilo esquilo filhote sapo corca texugo cogu_esp lume_esp duende tartaruga mariposa'.split(' ');
let faunaT = 0;
function updFauna(dt) {
  faunaT -= dt;
  const mata = !!AREAS[P.room];
  if (faunaT <= 0 && FAUNA.length < 5 && (mata ? AREAS[P.room].fauna : P.x > VILLW - 40)) {
    faunaT = .7 + Math.random() * 1.6;
    for (let n = 0; n < 12; n++) { const x = cam.x + Math.random() * W, y = cam.y + Math.random() * H;
      if ((mata ? naTrilha(x, y, -12) : x > VILLW + 40 && x < RIVER[0] - 40 && y > 90 && y < 730 && Math.abs(y - 478) > 30) && Math.hypot(x - P.x, y - P.y) > 95 && (inTall(x, y) || n > 6)) {
        const tipos = mata ? AREAS[P.room].tipos : TIPOS_FAUNA; FAUNA.push({ k: tipos[Math.random() * tipos.length | 0], x, y, vx: 0, vy: 0, t: 0, fase: Math.random() * 7, sorte: Math.random() * 7, foge: 0, dir: Math.random() < .5 ? -1 : 1, vida: 9 + Math.random() * 10 }); break; } }
  }
  const ritmo = (f, v) => { // gira o ciclo conforme a velocidade e devolve quanto o bicho avança agora
    const B = BICHO[f.k]; if (!B || B.jeito === 'voa') return 1;
    f.fase += dt * Math.min(v / (B.c * (f.foge && B.jeito === 'pulo' ? 1.5 : 1)), 3.4); return B.jeito === 'pulo' ? avancoSalto(f.fase % 1) : 1;
  };
  for (let i = FAUNA.length - 1; i >= 0; i--) {
    const f = FAUNA[i]; f.t += dt;
    if (!f.foge) {
      const perto = Math.hypot(f.x - P.x, f.y - P.y) < 62;
      if (perto || f.t > f.vida) { const a = perto ? Math.atan2(f.y - P.y, f.x - P.x) + (Math.random() - .5) * .9 : Math.random() * 7, v = perto ? 105 : 45; f.foge = .001; f.fase = .2; f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v * .7; f.dir = f.vx < 0 ? -1 : 1; if (perto) f.susto = .45; }
      else if (!BICHO[f.k]?.pousa && Math.sin(f.t * 1.1 + f.sorte) > .4 || f.anda && BICHO[f.k]?.jeito === 'pulo' && f.fase % 1 > .2) { // quem está no meio do salto termina de pousar
        const v = 14 * (BICHO[f.k]?.lento || 1); if (!f.anda) f.fase = BICHO[f.k]?.jeito === 'pulo' ? .1 : 0; f.anda = 1; f.x += f.dir * v * ritmo(f, v) * dt; if (Math.random() < dt * .4 && f.fase % 1 < .2) f.dir *= -1;
      } else f.anda = 0;
    } else { const q = ritmo(f, Math.hypot(f.vx, f.vy)) * (BICHO[f.k]?.lento || 1); f.foge += dt; f.x += f.vx * q * dt; f.y += f.vy * q * dt; f.anda = 1; if (f.foge > 1.3) FAUNA.splice(i, 1); }
    if (f.susto > 0) f.susto -= dt;
  }
}
function desenhaBicho(x, f) {
  const al = Math.min(1, f.t * 2.5) * (f.foge ? Math.max(0, 1 - Math.max(0, f.foge - .7) / .6) : 1), d = f.dir < 0 ? -1 : 1, X = Math.round(f.x), k = f.k === 'lumim' ? 'lume_esp' : f.k, B = BICHO[k], u = f.fase % 1;
  const parado = !f.anda && B.par !== undefined, voa = B.jeito === 'voa' && !parado; let Y = f.y, n, baixo = 2;
  x.save(); x.globalAlpha = al; soft(x, X, f.y + 1, voa ? 6 : 7, 2.4, voa ? .35 : .5);
  if (parado) { n = typeof B.par === 'string' ? B.par : quadroDe(k, B.par); if (typeof B.par === 'string') baixo = 1; }
  else if (voa) {
    const b = (f.t * B.b * (f.foge ? 1.5 : 1) + f.sorte) % 1, i = b * B.n | 0; n = quadroDe(k, B.ordem ? B.ordem[i] : i); baixo = B.baixo;
    Y -= (B.pousa ? 10 + f.foge * 34 : 18 + Math.sin(f.t * 2.1 + f.sorte) * 3 + f.foge * 14) - Math.cos(b * 6.28) * 1.2; // o corpo sobe quando a asa desce
    if (k === 'lume_esp' || k === 'mariposa' || k === 'borboleta') glow(x, X, Y, f.k === 'lumim' ? 13 : 15, '150,245,255', .4);
  } else if (B.jeito === 'pulo') { n = quadroDe(k, SALTO(u)); Y -= alturaSalto(u) * B.alto * (f.foge ? 1.2 : 1); }
  else n = quadroDe(k, u * B.n | 0);
  const im = CEN[n] || CEN[n = k], z = f.k === 'lumim' ? .72 : 1; // o vaga-lume dos campos é um espírito de luz menor
  if (im) { x.save(); x.translate(X, 0); x.scale(d, 1); cen(x, n, 0, Y + baixo * z, im.width * z, im.height * z); x.restore(); }
  if (f.susto > 0) { const h = Math.round(Y) - 27; R(x, C.out, X - 2, h, 4, 9); R(x, '#ffe070', X - 1, h + 1, 2, 4); R(x, '#ffe070', X - 1, h + 6, 2, 2); }
  x.restore();
}
function updTall(dt) { // o capim se abre para quem passa
  const walkers = [[P.x, P.y, P.moving]]; for (const f of FOL) walkers.push([f.x, f.y, f.moving]);
  for (const c of AREAS[P.room]?.tg || TG) {
    let p = 0; for (const [wx, wy] of walkers) { const dx = c.x - wx, dy = c.y - wy; if (Math.abs(dx) < 11 && Math.abs(dy) < 7) p += Math.sign(dx || 1) * (11 - Math.abs(dx)) / 11 * 3.2; }
    c.push += (clamp(p, -3.2, 3.2) - c.push) * Math.min(1, dt * 10);
  }
  for (const [wx, wy, mv] of walkers) if (mv && inTall(wx, wy) && Math.random() < dt * 9) RUST.push({ x: wx + (Math.random() - .5) * 10, y: wy - 6 - Math.random() * 8, vx: (Math.random() - .5) * 20, vy: -10 - Math.random() * 14, t: 0, c: Math.random() < .5 ? '#7aa83e' : '#c8c060' });
  for (const p of RUST) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; }
  for (let i = RUST.length - 1; i >= 0; i--) if (RUST[i].t > .7) RUST.splice(i, 1);
}
function drawRust(x) { for (const p of RUST) { x.globalAlpha = 1 - p.t / .7; R(x, p.c, p.x, p.y, 2, 1); } x.globalAlpha = 1; }

// chão e enfeites da rota (desenhados no fundo e como objetos)
function paveDirt(x, r) {
  // terra mais escura e úmida sob o capim alto
  for (const [a, b, w, h] of TALL) { // sombra oval sob o capim, que some antes de virar um retângulo
    x.save(); x.translate(a + w / 2, b + h / 2); x.scale(w * .7, h * .85); const gr = x.createRadialGradient(0, 0, .1, 0, 0, 1);
    gr.addColorStop(0, 'rgba(30,50,20,.45)'); gr.addColorStop(1, 'rgba(30,50,20,0)'); x.fillStyle = gr; x.fillRect(-1, -1, 2, 2); x.restore();
  }
  for (const [a, b, w, h] of TALL) mancha(x, 'capim', 100, a + w / 2, b + h / 2, w * .66, h * .8, .95);
  // estrada de terra contínua, da vila até a ponte: bordas irregulares, dois sulcos de carroça e uma faixa de capim gasto no meio
  const X0 = VILLW - 30, X1 = RIVER[0] + 6, Y0 = 448, RH2 = 60, RW2 = X1 - X0;
  const nz = Array.from({ length: 4096 }, () => r()), vn = (a, b) => { const i = Math.floor(a), j = Math.floor(b), f = a - i, k = b - j, s = f * f * (3 - 2 * f), t = k * k * (3 - 2 * k), q = (u, v) => nz[((u & 63) + (v & 63) * 64)]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; };
  const meio = X => 478 + Math.sin(X * .011) * 2.4 + Math.sin(X * .027 + 1) * 1.2, topo = X => meio(X) - 17 - vn(X * .06, 3) * 5 - vn(X * .3, 9) * 2.5, base = X => meio(X) + 16 + vn(X * .055, 17) * 5 + vn(X * .3, 23) * 2.5;
  const [d, dx] = mk(RW2, RH2), im = dx.createImageData(RW2, RH2), D2 = im.data;
  const TONS = [[84, 58, 36], [104, 74, 46], [122, 90, 56], [140, 106, 68], [160, 126, 84]];
  for (let i = 0; i < RW2; i++) {
    const X = X0 + i, t = topo(X), b = base(X), c = meio(X), s1 = c - 8 + Math.sin(X * .05) * .8, s2 = c + 8 + Math.sin(X * .045 + 2) * .8;
    for (let k = 0; k < RH2; k++) {
      const Y = Y0 + k; if (Y < t || Y > b || (X < VILLW + 14 && nz[(X * 7 + Y * 131) & 4095] > (X - X0) / 44)) continue; // na divisa, a terra se mistura ao calçamento
      let v = 2.1 + (vn(X * .09, Y * .16) - .5) * 1.9 + (nz[(X * 31 + Y * 57) & 4095] - .5) * 1.1;
      const e = Math.min(Y - t, b - Y); if (e < 4) v -= (4 - e) * .28;                                   // borda mais escura
      if (Y - t < 2) v -= 1;                                                                               // degrau: o gramado faz sombra na terra
      for (const s of [s1, s2]) { const q = Y - s; if (Math.abs(q) < 2.6) v -= 1.25 - Math.abs(q) * .25; else if (q >= 2.6 && q < 4) v += .8; } // sulco escuro com a beirada clara
      const col = TONS[clamp(Math.round(v), 0, 4)], o = (k * RW2 + i) * 4; D2[o] = col[0]; D2[o + 1] = col[1]; D2[o + 2] = col[2]; D2[o + 3] = 255;
    }
  }
  dx.putImageData(im, 0, 0);
  const [dh, t] = mk(RW2 * 2, RH2 * 2); t.scale(2, 2); t.imageSmoothingEnabled = true; t.drawImage(d, 0, 0);
  t.globalCompositeOperation = 'source-atop'; textura(t, 'terra', 110, 0, 0, RW2, RH2); t.globalAlpha = .7; t.globalCompositeOperation = 'soft-light'; t.drawImage(d, 0, 0); // os sulcos voltam por cima
  x.drawImage(dh, X0, Y0, RW2, RH2); { const w = VW - RIVER[0] - RIVER[2] + 12; x.drawImage(dh, 600, 0, w * 2, RH2 * 2, RIVER[0] + RIVER[2] - 12, Y0, w, RH2); } // e continua na outra margem
  const tufo = (X, Y, h) => { for (let i = -2; i <= 2; i++) { const a = h - Math.abs(i) + (r() * 2 | 0); R(x, i % 2 ? '#4a7a2c' : '#5d8c38', X + i, Y - a, 1, a); px(x, X + i, Y - a, '#8aba50'); } };
  // seixos com volume, mais juntos nas bordas
  for (let i = 0; i < 95; i++) { const X = VILLW + 12 + r() * (RW2 - 50), lado = r(), Y = lado < .35 ? topo(X) + 3 + r() * 4 : lado < .7 ? base(X) - 3 - r() * 4 : meio(X) + (r() - .5) * 26, s = 1 + r() * r() * 2.4; ell(x, X + .8, Y + s * .5, s + .6, s * .55, 'rgba(40,24,12,.5)'); ell(x, X, Y, s, s * .68, '#8a8478'); if (s > 1.4) ell(x, X - .4, Y - .5, s * .6, s * .35, '#b4aea0'); else px(x, X, Y - .5, '#b4aea0'); }
  // capim gasto no meio, em trechos, e capim caindo sobre as bordas
  for (let X = VILLW + 24; X < X1 - 20; X += 3 + r() * 5) if (vn(X * .03, 40) > .5) tufo(X, meio(X) + 1 + (r() - .5) * 4, 2 + r() * 2);
  for (let X = VILLW + 6; X < X1 - 4; X += 2 + r() * 4) { if (r() < .8) tufo(X, topo(X) + 1.5, 3 + r() * 2.5); if (r() < .8) tufo(X, base(X) + 2.5, 3 + r() * 3); }
  // folhas secas
  for (let i = 0; i < 40; i++) { const X = VILLW + 20 + r() * (RW2 - 60), Y = meio(X) + (r() - .5) * 28; R(x, r() < .5 ? '#b8782e' : '#94521e', X, Y, 2, 1); }
  // rio que corta os campos, com margens de pedra
  const [rx0, ry0, rw, rh] = RIVER;
  for (let yy = ry0; yy < ry0 + rh; yy++) { const off = Math.sin(yy * .02) * 8 + Math.sin(yy * .07) * 3; R(x, '#3e3a30', rx0 + off - 6, yy, rw + 12, 1); hg(x, rx0 + off, yy, rw, 1, ['#1c4a4a', '#235e58', '#2a6e66', '#235e58', '#1c4a4a']); }
  { const curso = m => { x.beginPath(); const P0 = []; for (let yy = ry0; yy <= ry0 + rh; yy += 6) P0.push([rx0 + Math.sin(yy * .02) * 8 + Math.sin(yy * .07) * 3, yy]); P0.forEach(([a, b], i) => i ? x.lineTo(a - m, b) : x.moveTo(a - m, b)); for (let i = P0.length - 1; i >= 0; i--) x.lineTo(P0[i][0] + rw + m, P0[i][1]); x.closePath(); };
    x.save(); curso(11); x.clip(); textura(x, 'areia', 120, rx0 - 30, ry0, rw + 60, rh); x.restore();
    x.save(); curso(0); x.clip(); textura(x, 'agua', 150, rx0 - 16, ry0, rw + 32, rh); hg(x, rx0 - 12, ry0, rw + 24, rh, ['rgba(8,30,36,.6)', 'rgba(8,30,36,.15)', 'rgba(8,30,36,.15)', 'rgba(8,30,36,.6)']); x.restore(); }
  for (let i = 0; i < 260; i++) { const yy = ry0 + r() * rh, off = Math.sin(yy * .02) * 8 + Math.sin(yy * .07) * 3, side = r() < .5 ? -4 : rw + 4; ell(x, rx0 + off + side + (r() - .5) * 6, yy, 2 + r() * 3, 1.5 + r() * 1.5, rgb([118, 112, 100], (r() * 30 | 0) - 15)); }
}
function brokenBridge(x, r) { // ponte de tábuas levada pela cheia: sobram as pontas
  const y0 = 462, rx = RIVER[0] + Math.sin(y0 * .02) * 8 + Math.sin(y0 * .07) * 3;
  soft(x, rx + 35, y0 + 34, 60, 6, .4); cen(x, 'd_ponte', rx + 4, y0 + 36, 36, 36);
  x.save(); x.translate(rx + RIVER[2] - 4, 0); x.scale(-1, 1); cen(x, 'd_ponte', 0, y0 + 36, 36, 36); x.restore();
}
function routeSign(x, a, gy) {
  const W0 = 64, H0 = 80, left = a - W0 / 2, top = gy + 2 - H0; cen(x, 'd_placa2', a, gy + 2, W0, H0);
  // letras na escala das tábuas, no centro de cada uma e com a mesma inclinação (medidas tiradas do desenho)
  const T = (linhas, fx, fy, tam) => { x.save(); x.translate(left + W0 * fx, top + H0 * fy); x.rotate(-.12); x.font = `900 ${tam}px Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    linhas.forEach((t, i) => { const y = (i - (linhas.length - 1) / 2) * tam * .98; x.fillStyle = 'rgba(255,228,178,.6)'; x.fillText(t, 0, y + .5); x.fillStyle = '#2a1406'; x.fillText(t, 0, y); }); x.restore(); };
  T(['CAMPOS DO', 'LESTE'], .515, .228, 5.6); T(['AURÉLIA'], .455, .497, 7);
}
function buildRoute(x, props, r) {
  buildTallSprites(); buildTall(r);
  props.push({ y: 470, b: [RIVER[0] - 30, 440, 130, 70], d: () => {}, a: x2 => brokenBridge(x2) });
  props.push({ y: 452, b: [VILLW - 12, 394, 90, 64], d: () => {}, a: x2 => routeSign(x2, VILLW + 30, 452) });
  props.push({ y: 1, b: [RIVER[0] - 20, 440, 120, 70], d: () => {}, a: pedrasDoRio });
  props.push({ y: 494, b: [2480, 440, 100, 64], d: () => {}, a: x2 => { if (!flags.guardiao && !(BT && BT.chefe)) desenhaGuardiao(x2, 2532, 494, { mont: 1 }); } });
  props.push({ y: 442, b: [1930, 396, 110, 54], d: () => {}, a: x2 => { if (flags.treino && !flags.loja) { soft(x2, 1984, 441, 30, 5, .5); cen(x2, 'd_carroca_q', 1982, 443); } } });
  props.push({ y: OFI.b + 21, b: [OFI.a - 14, OFI.b - 76, OFI.w + 34, 102], d: () => {}, a: x2 => { if (!flags.loja) return; soft(x2, OFI.a + OFI.w / 2 + 5, OFI.b + 21, 42, 8, .55); cen(x2, 'ofi_banca', OFI.a + OFI.w / 2, OFI.b + 23); soft(x2, OFI.a - 9, OFI.b + 20, 16, 4, .5); cen(x2, 'bigorna', OFI.a - 9, OFI.b + 22); } });
  for (const [a, b] of [[1880, 600], [2470, 640], [2500, 330]]) props.push({ y: b, b: [a - 16, b - 24, 32, 30], d: () => {}, a: x2 => { soft(x2, a + 3, b + 1, 14, 4, .45); cen(x2, 'd_pedras', a, b + 2); } });
}
const ROUTE_SOLIDS = [[RIVER[0] - 10, RIVER[1], RIVER[2] + 22, 404], [RIVER[0] - 10, 490, RIVER[2] + 22, RIVER[1] + RIVER[3] - 490], [VILLW + 26, 444, 10, 8]]; // o rio, com a passagem das pedras no meio (MUNDO fecha enquanto o Guardião estiver lá)
const ROUTE_ACTS = [
  { ponte: 1, r: [2508, 456, 44, 44], t: 'Examinar', say: () => falaPonte() },
  { r: [VW - 60, 440, 30, 10], t: 'Examinar', say: () => [{ s: 'lira', e: 'neutro', t: 'Do lado de cá o vento tem outro cheiro. Pinho e chuva.' }] },
  { r: [VILLW + 20, 446, 28, 14], t: 'Ler', say: () => [{ s: 'nar', t: 'Campos do Leste →   ← Aurélia. Alguém riscou embaixo: "cuidado com o capim alto".' }] },
];

// ---------- Lira e Bram seguem o Kael depois que entram no grupo ----------
const FOL = []; const TRAIL = [];
// põe Lira e Bram em fila atrás do Kael, com espaço entre eles, no primeiro lado que estiver livre
function espalha() {
  if (!FOL.length) return; const f = P.flip ? -1 : 1, tras = P.dir === 'side' ? [-f, 0] : P.dir === 'up' ? [0, 1] : [0, -1];
  const [dx, dy] = [tras, [-f, 0], [f, 0], [0, 1], [0, -1]].find(([a, b]) => [12, 24, 36, 46].every(d => !hit(P.x + a * d, P.y + b * d))) || tras;
  TRAIL.length = 0; for (let i = 0; i < 60; i++) TRAIL.push({ x: P.x + dx * i * 1.65, y: P.y + dy * i * 1.65, dir: P.dir, flip: P.flip });
  for (const o of FOL) { const s = TRAIL[o.lag]; o.x = s.x; o.y = s.y; o.dir = P.dir; o.flip = P.flip; }
}
function joinParty() {
  flags.trio = 1; giveItem('cajado', 'machadinha'); for (const k of ['lira', 'bram']) if (NPC[k]) NPC[k].hidden = true;
  TRAIL.length = 0; for (let i = 0; i < 40; i++) TRAIL.push({ x: P.x, y: P.y, dir: P.dir, flip: P.flip });
  FOL.length = 0; FOL.push({ id: 'lira', img: 'f_lira', x: P.x, y: P.y, t: 0, dir: 'down', flip: false, moving: false, lag: 14 }, { id: 'bram', img: 'f_bram', x: P.x, y: P.y, t: 0, dir: 'down', flip: false, moving: false, lag: 28 });
  espalha(); for (const f of FOL) { const n = NPC[f.id]; if (n && n.room === P.room && Math.hypot(n.x - P.x, n.y - P.y) < 90) { f.x = n.x; f.y = n.y; } } // no encontro da praça, cada um sai de onde estava
}
function updFollowers(dt) {
  if (!FOL.length) return;
  const last = TRAIL[0]; if (Math.hypot(P.x - last.x, P.y - last.y) > 1.6) { TRAIL.unshift({ x: P.x, y: P.y, dir: P.dir, flip: P.flip, dg: P.dg }); if (TRAIL.length > 60) TRAIL.pop(); }
  for (const f of FOL) {
    const s = TRAIL[Math.min(f.lag, TRAIL.length - 1)], d = Math.hypot(s.x - f.x, s.y - f.y);
    f.moving = d > .4; if (f.moving) { f.x += (s.x - f.x) * Math.min(1, dt * 14); f.y += (s.y - f.y) * Math.min(1, dt * 14); f.dir = s.dir; f.flip = s.flip; f.dg = s.dg; f.t += dt * (running() ? 1.6 : 1); }
  }
}
const naFila = f => ({ y: f.y, f: () => drawSheetUnit(g, IMG[f.img], f.x, f.y, f.dir, f.flip, f.moving, f.t, { ph: f.lag, gear: f.id, dg: f.dir !== 'side' ? f.dg : 0, diag: f.dir !== 'side' && f.dg ? [IMG[f.img + '_d'], f.dg] : null }) });
const TINTA = {};
function drawSheetUnit(x, im, X, Y, dir, flip, moving, t, opt = {}) {
  const ch = im.height / 6, fr = moving ? ((t * 11) | 0) % SPR.walkN : ((t0 * 1.6 + (opt.ph || 0)) | 0) % 4;
  let row = SPR.rows[dir + (moving ? '_walk' : '_idle')];
  if (opt.diag) { im = opt.diag[0]; flip = opt.diag[1] < 0; row = (dir === 'up' ? 2 : 0) + (moving ? 1 : 0); }
  X = liso(X); Y = liso(Y); if (opt.gear) opt.bal = balanco(fr, moving, dir, opt.dg);
  if (!opt.noShadow) shadow(x, X, Y, 7);
  const dy = Y - ch + 2 - (opt.lift || 0);
  if (opt.gear && !opt.ko) drawGear(x, opt.gear, X, Y, dir, flip, 'back', opt);
  if (opt.flash || opt.ko) {
    const [c, cx2] = TINTA[ch] ||= mkHD(40, ch); cx2.globalCompositeOperation = 'source-over'; cx2.clearRect(0, 0, 40, ch); cx2.drawImage(im, fr * 40, row * ch, 40, ch, 0, 0, 40, ch); cx2.globalCompositeOperation = 'source-atop'; cx2.fillStyle = opt.ko ? 'rgba(60,60,80,.55)' : `rgba(255,255,255,${opt.flash})`; cx2.fillRect(0, 0, 40, ch);
    x.save(); x.translate(X, dy + ch); if (opt.ko) x.rotate(flip ? -1.45 : 1.45); if (flip) x.scale(-1, 1); x.drawImage(c, -20, -ch); x.restore(); return;
  }
  if (flip) { x.save(); x.translate(X, 0); x.scale(-1, 1); x.drawImage(im, fr * 40, row * ch, 40, ch, -20, dy, 40, ch); x.restore(); }
  else x.drawImage(im, fr * 40, row * ch, 40, ch, X - 20, dy, 40, ch);
  if (opt.gear) drawGear(x, opt.gear, X, Y, dir, flip, 'front', opt);
}

// ---------- Batalha por turnos no próprio mapa (HUD A "Cobre e petróleo") ----------
// Dano físico = (Atq x 1,6 - Def x 0,8) x variação de 10%. Ninguém cai num golpe só.
const PARTY = [
  Object.assign(HERO, { id: 'kael', nome: 'Kael', cls: 'Escudeiro', img: 'kael', atq: 6, mag: 3, def: 4, vel: 7 }),
  { id: 'lira', nome: 'Lira', cls: 'Aprendiz de druida', img: 'f_lira', nv: 1, pv: 34, pvMax: 34, pm: 24, pmMax: 24, exp: 0, expNext: 30, atq: 5, mag: 7, def: 4, vel: 8 },
  { id: 'bram', nome: 'Bram', cls: 'Bárbaro', img: 'f_bram', nv: 1, pv: 58, pvMax: 58, pm: 10, pmMax: 10, exp: 0, expNext: 30, atq: 9, mag: 2, def: 8, vel: 4 },
];
const BAG = { erva: 3 };
// ----- habilidades de cada classe -----
// v: versões [nível, nome, custo em PM, força]. A versão mais alta que o nível alcança substitui a anterior; nv é o nível em que o poder é aprendido.
// força: no dano, multiplica o golpe; na cura, soma-se à magia; na guarda, é a fração do dano recebido; na fúria, multiplica o ataque.
const HAB = {
  kael: [
    { id: 'corte', nv: 1, tipo: 'fis', alvo: 'inimigo', combo: 1, v: [[1, 'Corte', 0, 1], [4, 'Corte Preciso', 0, 1.15], [8, 'Corte do Cavaleiro', 0, 1.3]], desc: 'Golpe de espada sem custo. Emende golpes apertando no tempo certo.' },
    { id: 'firme', nv: 1, tipo: 'fis', alvo: 'inimigo', v: [[1, 'Golpe Firme', 4, 2.4], [5, 'Golpe Pesado', 6, 2.9], [9, 'Golpe Demolidor', 8, 3.4]], desc: 'Salta e bate com todo o peso do corpo. Forte contra um alvo só.' },
    { id: 'guarda', nv: 1, tipo: 'prot', alvo: 'nenhum', v: [[1, 'Escudo Erguido', 3, .5], [6, 'Escudo Espelhado', 4, .35]], desc: 'Protege o Kael até a próxima vez dele, com %p de chance de devolver o golpe a quem atacou.' },
    { id: 'salto', nv: 3, tipo: 'fis', alvo: 'todos', v: [[3, 'Salto Cortante', 6, 1], [7, 'Salto Trovejante', 9, 1.35]], desc: 'A espada racha o chão e o impacto acerta todos os inimigos.' },
  ],
  lira: [
    { id: 'semente', nv: 1, tipo: 'nat', alvo: 'inimigo', combo: 1, v: [[1, 'Semente de Luz', 0, .75], [4, 'Semente Radiante', 0, .9], [8, 'Semente Solar', 0, 1.05]], desc: 'Magia leve sem custo. Lance mais uma apertando no tempo certo.' },
    { id: 'espinhos', nv: 1, tipo: 'nat', alvo: 'inimigo', v: [[1, 'Espinhos', 4, 1.9], [5, 'Espinheiro', 6, 2.5], [9, 'Jardim de Espinhos', 9, 3.1]], desc: 'Espinhos brotam sob o alvo. Boa contra quem tem casca dura.' },
    { id: 'broto', nv: 1, tipo: 'cura', alvo: 'aliado', v: [[1, 'Broto Curativo', 4, 15], [4, 'Broto Vigoroso', 6, 26], [8, 'Broto Ancestral', 8, 40]], desc: 'Uma semente de luz cura bastante um amigo.' },
    { id: 'orvalho', nv: 1, tipo: 'cura', alvo: 'grupo', v: [[1, 'Orvalho', 7, 4], [6, 'Chuva de Vida', 10, 12]], desc: 'Gotas de luz curam um pouco o time todo.' },
    { id: 'despertar', nv: 3, tipo: 'cura', alvo: 'caido', v: [[3, 'Despertar', 9, .4], [7, 'Renascer', 12, .75]], desc: 'Levanta um amigo desmaiado.' },
  ],
  bram: [
    { id: 'machado', nv: 1, tipo: 'fis', alvo: 'inimigo', combo: 1, v: [[1, 'Machadada', 0, 1], [4, 'Machadada Bruta', 0, 1.15], [8, 'Machadada do Norte', 0, 1.3]], desc: 'Golpe de machado sem custo. Emende golpes apertando no tempo certo.' },
    { id: 'pisao', nv: 1, tipo: 'fis', alvo: 'todos', v: [[1, 'Pisão Sísmico', 5, .9], [5, 'Terremoto', 8, 1.25]], desc: 'Bram pula, o chão treme e todos os inimigos levam dano.' },
    { id: 'provocar', nv: 1, tipo: 'prot', alvo: 'nenhum', v: [[1, 'Brado do Urso', 3, .6], [6, 'Brado do Trovão', 4, .45]], desc: 'Bram chama todos os ataques para si por 2 vezes dele, e pode bater enquanto isso.' },
    { id: 'furia', nv: 3, tipo: 'ref', alvo: 'nenhum', v: [[3, 'Fúria', 2, 1.8], [7, 'Fúria do Urso', 3, 2.1]], desc: 'Os 2 próximos golpes saem mais fortes, mas a defesa cai 30%.' },
  ],
};
const DUPLA = { id: 'seiva', nome: 'Lâmina de Seiva', tipo: 'dupla', alvo: 'inimigo', pm: 4, f: 3.6, nv: 1, quem: ['kael', 'lira'], desc: 'Técnica dupla muito forte: Lira encanta a espada do Kael. Gasta a vez dos dois e cura o Kael em 8.' };
const TETO = .65, DEFESA = .5; // no grupo: nenhum golpe tira mais de 65% da vida cheia; Defender corta o dano pela metade
const TIPOS = { fogo: 'Fogo', luz: 'Luz', raio: 'Raio', fis: 'Físico', nat: 'Natureza', cura: 'Cura', prot: 'Proteção', ref: 'Reforço', dupla: 'Físico + Natureza' };
const ALVOS = { inimigo: '1 inimigo', todos: 'Todos os inimigos', aliado: '1 amigo', grupo: 'O time todo', caido: '1 amigo caído', nenhum: 'O próprio', fuga: 'O time todo' };
function versao(s, nv) { const i = s.v.filter(v => v[0] <= nv).length - 1, v = s.v[i]; return { ...s, nome: v[1], pm: v[2], f: v[3], prox: s.v[i + 1] }; }
// Cada herói tem um golpe grátis fixo (o 1º da lista) e 3 espaços, trocados no inventário. Golpes de elemento são lições: pedem materiais e, algumas, um segredo do mapa.
const ELEM = { fogo: { nome: 'Fogo', cor: '255,130,50', onde: 'musgo, raízes novas e gelo' }, luz: { nome: 'Luz', cor: '255,232,140', onde: 'criaturas da névoa da floresta' }, raio: { nome: 'Raio', cor: '140,200,255', onde: 'bichos de rocha e vento da montanha' } };
const LICOES = {
  fogo: { usa: { essencia: 2, madeira: 2 } },
  luz: { usa: { casca: 2, seiva: 1, moeda: 15 }, segredo: 'ocoMata', pista: 'Procure um oco antigo na Floresta da Névoa.' },
  raio: { usa: { penagelo: 2, chifrepedra: 1, moeda: 25 }, segredo: 'cavernaMonte', pista: 'Procure a caverna na Montanha do Pico.' },
};
const licao = (id, el, nome, alvo, pm, f, desc, mag) => HAB[id].push({ id: nome[0], el, nv: 1, tipo: el, mag, alvo, v: [[1, nome[1], pm, f], [7, nome[1] + ' II', pm + 1, +(f * 1.25).toFixed(2)]], desc });
licao('kael', 'fogo', ['brasa', 'Lâmina de Brasa'], 'inimigo', 3, 1.8, 'A espada pega fogo num golpe só.');
licao('kael', 'luz', ['alvorada', 'Corte da Alvorada'], 'inimigo', 4, 1.6, 'Um corte de luz que atravessa a névoa.');
licao('kael', 'raio', ['trovao', 'Estocada Trovão'], 'inimigo', 5, 1.85, 'A ponta da espada descarrega um raio.');
licao('lira', 'fogo', ['chama', 'Chama do Bosque'], 'inimigo', 4, 2, 'Uma semente em brasa sai do cajado.', 1);
licao('lira', 'luz', ['clarao', 'Clarão'], 'todos', 7, 1.05, 'Uma luz forte acerta todos os inimigos.', 1);
licao('lira', 'raio', ['relampago', 'Raio do Céu'], 'inimigo', 6, 2.1, 'Um raio cai sobre o inimigo.', 1);
licao('bram', 'fogo', ['malho', 'Machado em Brasa'], 'inimigo', 3, 1.9, 'O machado desce em chamas.');
licao('bram', 'luz', ['rugido', 'Rugido Solar'], 'todos', 4, .95, 'O grito de Bram vira uma onda de luz em todos.');
licao('bram', 'raio', ['marreta', 'Martelo Trovejante'], 'todos', 6, 1.25, 'O chão estala em raios debaixo de todos.');
const conhece = m => [...HAB[m.id].filter(s => s.nv <= m.nv && (!s.el || flags.lic?.[s.id])).map(s => versao(s, m.nv)), ...(flags.trio && DUPLA.quem.includes(m.id) ? [DUPLA] : [])];
function equipados(m) { const k = conhece(m).slice(1), sl = flags.slots?.[m.id]; return sl ? sl.map(id => k.find(h => h.id === id)).filter(Boolean) : k.slice(0, 3); }
const habilidades = m => [conhece(m)[0], ...equipados(m)];
function poeNoEspaco(m, id) { const sl = equipados(m).map(h => h.id); if (!sl.includes(id) && sl.length < 3) sl.push(id); (flags.slots ||= {})[m.id] = sl; return sl.includes(id); }
const novidades = m => HAB[m.id].filter(s => !s.el || flags.lic?.[s.id]).flatMap(s => s.v.filter(v => v[0] === m.nv).map(v => v[0] === s.nv ? `${m.nome} aprendeu ${v[1]}!${equipados(m).some(h => h.id === s.id) ? '' : ' Equipe em Golpes, no inventário.'}` : `${m.nome}: ${s.v[s.v.indexOf(v) - 1][1]} virou ${v[1]}!`));
// fraqueza do inimigo: o golpe do elemento certo dói muito mais; na floresta e na montanha a casca das criaturas segura o resto
function afin(a, d) { if (a.side !== 'p' || d.side !== 'e') return 1; return a.el ? (d.m.fraco === a.el ? 1.6 : d.m.casca || d.m.resiste === a.el ? .7 : .85) : d.m.casca ? .85 : 1; }
const ENEMY = {
  musgo: { nome: 'Musguito', pv: 46, atq: 11.5, mag: 4, def: 5, vel: 4, exp: 10, nat: .75 }, // nat: quanto sofre de dano de natureza
  fogo: { nome: 'Fogo-fátuo', pv: 30, atq: 5, mag: 11.5, def: 3, vel: 8, exp: 9, eva: .15 }, // desvia de golpes físicos
  besouro: { nome: 'Besouro-casca', pv: 40, atq: 13, mag: 2, def: 8, vel: 5, exp: 13, nat: 1.25 },
  guardiao: { nome: 'Guardião de Musgo', pv: 820, atq: 26, mag: 6, def: 7, vel: 5.5, exp: 110, nat: 1.15, alto: 74, largo: 18 }, // chefe da Rota 1: não muda com o nível do grupo
};
// Rota 3: Montanha do Pico
Object.assign(ENEMY, {
  cabrito: { nome: 'Cabrito de Rocha', pv: 52, atq: 13, mag: 2, def: 7, vel: 7, exp: 28, dist: 26 },
  aguia: { nome: 'Águia do Vento', pv: 40, atq: 10, mag: 12, def: 5, vel: 9, exp: 32, eva: .14, dist: 28 },
  gelo: { nome: 'Golem de Gelo', pv: 68, atq: 15, mag: 6, def: 10, vel: 4, exp: 38, dist: 26 },
  senhor: { nome: 'Senhor do Pico', pv: 1700, atq: 42, mag: 29, def: 11, vel: 6, exp: 600, nat: .85, alto: 82, largo: 36, dist: 56 },
});
// Rota 2: Floresta da Névoa
Object.assign(ENEMY, {
  raiz: { nome: 'Raiz-andante', pv: 42, atq: 11, mag: 3, def: 6, vel: 5, exp: 17, nat: .8 },
  coruja: { nome: 'Coruja-lume', pv: 32, atq: 6, mag: 11, def: 4, vel: 8, exp: 19, eva: .12 },
  lobo: { nome: 'Lobo de Casca', pv: 52, atq: 13.5, mag: 2, def: 6, vel: 7, exp: 23, dist: 30 },
  anciao: { nome: 'Ancião da Mata', pv: 1150, atq: 30.5, mag: 20, def: 10, vel: 6, exp: 320, nat: .85, alto: 88, largo: 30, dist: 52 },
});
// inimigos acompanham o grupo até o nível máximo da rota; depois disso, o grupo passa a ser mais forte que o lugar
for (const [k, fraco] of Object.entries({ musgo: 'fogo', guardiao: 'fogo', besouro: 'raio', fogo: 'luz', raiz: 'luz', lobo: 'luz', anciao: 'luz', coruja: 'fogo', cabrito: 'raio', aguia: 'raio', senhor: 'raio', gelo: 'fogo' })) ENEMY[k] && (ENEMY[k].fraco = fraco);
ENEMY.fogo.resiste = 'fogo';
// cada criatura deixa o efeito da sua natureza ao ferir (chance baixa): musgo prende, casca e chifre atordoam, asas e olhos cegam
for (const [k, t] of Object.entries({ musgo: ['lento', .1], besouro: ['tonto', .1], coruja: ['cego', .15], cabrito: ['tonto', .12], aguia: ['cego', .12], guardiao: ['lento', .15], anciao: ['cego', .15], senhor: ['tonto', .1] })) ENEMY[k].toque = t;
Object.assign(ENEMY.fogo, { toque: ['queima', .15] }); Object.assign(ENEMY.raiz, { toque: ['veneno', .18] }); Object.assign(ENEMY.gelo, { toque: ['lento', .25] }); Object.assign(ENEMY.lobo, { toque: ['lento', .12] });
for (const k of ['raiz', 'coruja', 'lobo', 'anciao', 'cabrito', 'aguia', 'gelo', 'senhor']) ENEMY[k].casca = 1;
for (const k of ['fogo', 'coruja', 'aguia']) ENEMY[k].voa = 1;
// golpes que correm pelo chão, sem projétil nem arma encostando: passam por baixo de quem voa
const CHAO = new Set(['salto', 'espinhos', 'pisao', 'marreta']);
function voou(e) { if (!e.m.voa) return false; fxNum(e, 'Voa! Errou', '#c8d8e0', ''); sfx('miss'); return true; }
const NV_ROTA = 4;
// ----- raridade: parentes mais raros das criaturas de cada lugar. rar 1 = incomum, 2 = raro; os números multiplicam os da criatura comum -----
// toque: [efeito, chance] ao ferir alguém. foge: vai embora depois de tantas vezes dele. cor: tinge o desenho e o retrato
const PARENTES = {
  musgo: { id: 'espinhento', nome: 'Musguito Espinhento', rar: 1, cor: '#d09a2c', pv: 1.2, atq: 1.1, exp: 1.6, toque: ['veneno', .5], cai: [['essencia', .6, 1, 1]] },
  fogo: { id: 'rubro', nome: 'Fogo-rubro', rar: 1, cor: '#ff4818', pv: 1.15, mag: 1.12, exp: 1.6, toque: ['queima', .5], cai: [['essencia', 1, 1, 1]] },
  besouro: { id: 'dourado', nome: 'Besouro Dourado', rar: 2, cor: '#ffbe00', pv: .8, atq: .8, def: 1.7, exp: 3.5, foge: 3, cai: [['moeda', 1, 12, 20], ['metal', 1, 2, 3]] },
  raiz: { id: 'sombria', nome: 'Raiz Sombria', rar: 1, cor: '#8a3cd8', pv: 1.2, atq: 1.08, exp: 1.6, toque: ['veneno', .5], cai: [['seiva', .6, 1, 1]] },
  coruja: { id: 'lua', nome: 'Coruja da Lua', rar: 1, cor: '#5a78ff', pv: 1.15, mag: 1.1, exp: 1.6, toque: ['cego', .45], cai: [['pena', 1, 1, 2]] },
  lobo: { id: 'nevoa', nome: 'Lobo da Névoa', rar: 2, cor: '#30d8c8', pv: 1.35, atq: 1.12, vel: 1.3, exp: 2.8, cai: [['presa', 1, 1, 2], ['essencia', 1, 1, 2]] },
  cabrito: { id: 'cristal', nome: 'Cabrito de Cristal', rar: 2, cor: '#28a0ff', pv: .85, atq: .85, def: 1.5, exp: 3.2, foge: 3, cai: [['cristal', 1, 2, 3], ['moeda', 1, 15, 25]] },
  aguia: { id: 'tormenta', nome: 'Águia da Tormenta', rar: 1, cor: '#b058ff', pv: 1.15, mag: 1.1, exp: 1.6, toque: ['lento', .45], cai: [['penagelo', 1, 1, 1]] },
  gelo: { id: 'brasa', nome: 'Golem de Brasa', rar: 1, cor: '#ff5a18', pv: 1.1, exp: 1.6, fraco: 'raio', resiste: 'fogo', toque: ['queima', .5], cai: [['nucleo', .6, 1, 1]] },
};
const CHANCE_RAR = [0, .16, .07];
function tinge(k, v) { // parente raro: muda só o musgo, a chama e o brilho (o que já é colorido); pedra, madeira e pelo ficam como são
  const n = `ini_${k}~${v.id}`, im = IMG['ini_' + k]; if (IMG[n] || !im) return IMG[n];
  const q = im.__S || 1, w = im.width, h = im.height, [c, x] = mk(Math.round(w * q), Math.round(h * q)); x.setTransform(q, 0, 0, q, 0, 0); x.drawImage(im, 0, 0, w, h);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data, alvo = [1, 3, 5].map(i => parseInt(v.cor.substr(i, 2), 16)), lum = .3 * alvo[0] + .59 * alvo[1] + .11 * alvo[2];
  for (let i = 0; i < a.length; i += 4) { const r = a[i], g0 = a[i + 1], b = a[i + 2], M = Math.max(r, g0, b), m = Math.min(r, g0, b); if (!a[i + 3] || !M) continue;
    const sat = (M - m) / M, verde = g0 >= r * .95 && g0 > b * 1.12; // no Musguito, só o verde do musgo e dos olhos
    const f = k === 'musgo' ? (verde ? clamp((sat - .3) * 5, 0, 1) : 0) : clamp((sat - .34) * 4, 0, 1); if (!f) continue;
    const t = (.3 * r + .59 * g0 + .11 * b) / lum; for (let z = 0; z < 3; z++) { const novo = t <= 1 ? alvo[z] * t : alvo[z] + (255 - alvo[z]) * Math.min(1, t - 1); a[i + z] += (novo - a[i + z]) * f; } }
  x.putImageData(d, 0, 0);
  if (v.id === 'espinhento' && INI[k]) espinhos(x, a, c.width, INI[k][0] * q, INI[k][1] * q, q);
  INI[`${k}~${v.id}`] = INI[k]; return IMG[n] = emAlta(c, w, h, q);
}
function espinhos(x, a, L, fw, fh, q) { // espinhos brotando do contorno de cima e dos lados, quadro a quadro, para acompanharem o movimento
  x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.lineJoin = 'round';
  const H = a.length / 4 / L, solido = (X, Y) => X >= 0 && Y >= 0 && X < L && Y < H && a[((Y | 0) * L + (X | 0)) * 4 + 3] > 140;
  for (let oy = 0; oy + fh <= H + 1; oy += fh) for (let ox = 0; ox + fw <= L + 1; ox += fw) {
    let x0 = fw, x1 = 0, y0 = fh, y1 = 0; for (let Y = 0; Y < fh; Y += 2) for (let X = 0; X < fw; X += 2) if (solido(ox + X, oy + Y)) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    if (x1 <= x0) continue;
    const cx = ox + (x0 + x1) / 2, cy = oy + y0 + (y1 - y0) * .58, R0 = Math.max(x1 - x0, y1 - y0);
    for (let g0 = 186; g0 <= 354; g0 += 28) { const t = g0 * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t); let k = R0; while (k > 0 && !solido(cx + ux * k, cy + uy * k)) k -= 1; if (k <= 0) continue;
      const bx = cx + ux * (k - 1.5 * q), by = cy + uy * (k - 1.5 * q), l = (g0 % 56 > 27 ? 4.6 : 3.4) * q, e = 1.6 * q;
      x.beginPath(); x.moveTo(bx - uy * e, by + ux * e); x.lineTo(bx + ux * l, by + uy * l); x.lineTo(bx + uy * e, by - ux * e); x.closePath(); x.fillStyle = '#8a6a34'; x.strokeStyle = '#2a1808'; x.lineWidth = .8 * q; x.stroke(); x.fill();
      x.beginPath(); x.moveTo(bx + ux * l * .45, by + uy * l * .45); x.lineTo(bx + ux * l * .92, by + uy * l * .92); x.strokeStyle = '#f0dca0'; x.lineWidth = .9 * q; x.stroke(); } }
  x.restore();
}
function poDoRaro(x, u, X, Y) { // poeira da cor do parente subindo em volta
  x.save(); x.fillStyle = u.m.cor;
  for (let i = 0; i < 9; i++) { const k = (t0 * .45 + i * .111) % 1, a = i * 2.4 + (u.ph || 0); x.globalAlpha = Math.sin(k * Math.PI) * .85 * (u.alpha ?? 1); x.beginPath(); x.arc(X + Math.cos(a) * (13 + i % 3 * 5) + Math.sin(t0 * 2 + i) * 2, Y - 3 - k * 34, i % 3 ? 1 : 1.6, 0, 7); x.fill(); }
  x.restore();
}
function viraParente(e, k) { const v = PARENTES[k]; for (const a of ['pv', 'atq', 'mag', 'def', 'vel', 'exp']) if (v[a]) e[a] *= v[a]; e.pv = e.pvMax = Math.round(e.pv); e.exp = Math.round(e.exp); for (const a of ['nome', 'rar', 'cor', 'toque', 'foge', 'cai', 'fraco', 'resiste']) if (v[a]) e[a] = v[a]; e.esp = v.id; return e; }
// quem está acima do Kael ensina mais; quem ficou muito para trás ensina menos
const difNivel = nv => clamp(1 + (nv - HERO.nv) * .1, .4, 1.4);
function criaInimigo(k, nv) { const e = ENEMY[k], c = 1 + .12 * (nv - 1), pv = Math.round(e.pv * (1 + .16 * (nv - 1))); return { ...e, nv, pv, pvMax: pv, atq: e.atq * c, mag: e.mag * c, def: e.def * (1 + .08 * (nv - 1)), exp: Math.max(1, Math.round(e.exp * (1 + .15 * (nv - 1)) * difNivel(nv))) }; }
// inimigo brilhante: mais forte, e deixa cair o dobro de itens com mais frequência
const CHANCE_BRILHO = .22;
function criaBrilhante(e) { e.brilho = 1; e.nome += ' brilhante'; e.pv = e.pvMax = Math.round(e.pv * 1.4); e.atq *= 1.18; e.mag *= 1.18; e.exp *= 2; return e; }
// o que cada inimigo pode deixar cair (nem sempre); itens iguais vêm de inimigos diferentes
const MATS = { carne: 'Carne', essencia: 'Essência', metal: 'Metal', runa: 'Runa', moeda: 'Moeda', madeira: 'Madeira', amora: 'Amora', cogumelo: 'Cogumelo do bosque', raiz: 'Raiz-d\'água', lume: 'Flor-de-lume', casca: 'Casca resistente', pena: 'Pena azul', presa: 'Presa de lobo', seiva: 'Seiva âmbar', chifre: 'Chifre rúnico', prata: 'Flor-da-noite', mirtilo: 'Mirtilo da mata', dourado: 'Cogumelo dourado', chifrepedra: 'Chifre de pedra', penagelo: 'Pena do vento', nucleo: 'Núcleo de gelo', la: 'Lã cinzenta', garra: 'Garra de cristal', edelvais: 'Flor-de-neve', azulina: 'Fruta azul', liquen: 'Líquen prateado', cristal: 'Cristal azul', pocao: 'Poção de Vida', tonico: 'Tônico de Raiz', espeto: 'Espeto do Campo', brasa: 'Frasco de Brasa', fumaca: 'Bomba de Fumaça', isca: 'Isca de Criaturas', polume: 'Pó de Lume', aurora: 'Elixir da Aurora', unguento: 'Unguento de Casca', trovao: 'Frasco de Trovão', teia: 'Teia de Líquen', elixir: 'Elixir do Pico' };
const DROPS = {
  musgo: [['madeira', .55, 1, 2], ['essencia', .25, 1, 1], ['moeda', .5, 1, 3]],
  fogo: [['essencia', .6, 1, 2], ['runa', .2, 1, 1], ['moeda', .5, 1, 3]],
  besouro: [['metal', .65, 1, 1], ['carne', .4, 1, 2], ['moeda', .6, 2, 4]],
  guardiao: [['moeda', 1, 15, 15], ['runa', 1, 2, 2], ['essencia', 1, 2, 2]],
  raiz: [['casca', .55, 1, 2], ['seiva', .2, 1, 1], ['madeira', .4, 1, 2], ['moeda', .5, 1, 4]],
  coruja: [['pena', .55, 1, 2], ['essencia', .4, 1, 2], ['runa', .25, 1, 1], ['moeda', .5, 2, 4]],
  lobo: [['presa', .5, 1, 1], ['carne', .6, 1, 2], ['metal', .35, 1, 1], ['moeda', .6, 2, 5]],
  cabrito: [['carne', .6, 1, 2], ['chifrepedra', .45, 1, 1], ['la', .4, 1, 2], ['moeda', .6, 3, 6]],
  aguia: [['penagelo', .55, 1, 2], ['essencia', .4, 1, 2], ['runa', .3, 1, 1], ['moeda', .6, 3, 6]],
  gelo: [['nucleo', .5, 1, 1], ['metal', .5, 1, 2], ['runa', .35, 1, 1], ['moeda', .6, 4, 8]],
  senhor: [['garra', 1, 2, 2], ['moeda', 1, 60, 60], ['metal', 1, 6, 6], ['runa', 1, 4, 4], ['essencia', 1, 4, 4]],
  anciao: [['chifre', 1, 1, 1], ['seiva', 1, 2, 2], ['moeda', 1, 30, 30], ['runa', 1, 3, 3], ['essencia', 1, 3, 3]],
};
// cada trecho de capim tem seus inimigos (mais tarde, cada rota e bioma terá os seus)
const ENC_AREAS = [
  { nome: 'estrada', r: [2030, 380, 330, 70], comps: [['musgo', 'musgo'], ['fogo', 'musgo'], ['musgo', 'fogo', 'musgo'], ['musgo'], ['musgo', 'musgo', 'fogo', 'musgo']] },
  { nome: 'campina', r: [2050, 500, 320, 120], comps: [['musgo', 'besouro'], ['besouro', 'musgo', 'musgo'], ['fogo', 'musgo'], ['besouro'], ['musgo', 'besouro', 'musgo', 'fogo']] },
  { nome: 'bosque', r: [2150, 280, 140, 76], comps: [['fogo', 'fogo'], ['fogo', 'besouro'], ['fogo', 'fogo', 'fogo'], ['fogo', 'musgo', 'fogo', 'besouro']] },
  { nome: 'margem', r: [2120, 640, 130, 60], comps: [['besouro', 'besouro'], ['fogo', 'besouro', 'fogo'], ['besouro'], ['besouro', 'musgo', 'besouro'], ['fogo', 'besouro', 'fogo', 'besouro']] },
];
let compAnterior = '';
function encComp() { // sorteia o grupo; não repete o da luta anterior. Bandos de quatro só a partir do nível 3
  const a = AREAS[P.room] || ENC_AREAS.find(a => P.x >= a.r[0] && P.x <= a.r[0] + a.r[2] && P.y >= a.r[1] && P.y <= a.r[1] + a.r[3]) || ENC_AREAS[0];
  let l = a.comps.filter(c => c.length < 4 || HERO.nv >= 3); if (flags.isca) l = l.filter(c => c.length >= (HERO.nv >= 3 ? 4 : 3)); const novos = l.filter(c => c.join() !== compAnterior); if (novos.length) l = novos;
  const c = l[(Math.random() * l.length) | 0]; compAnterior = c.join(); return c;
}
const MAT = {}; // mochila de materiais
function rollDrops() {
  const got = {};
  for (const u of BT.units) if (u.side === 'e' && !u.fugiu) for (const [it, p, a, b] of [...DROPS[u.k] || [], ...u.m.cai || []]) if (Math.random() < p * (u.m.brilho ? 1.7 : 1)) got[it] = (got[it] || 0) + (a + ((Math.random() * (b - a + 1)) | 0)) * (u.m.brilho ? 2 : 1);
  for (const k in got) MAT[k] = (MAT[k] || 0) + got[k]; flags.mat = { ...MAT };
  return got;
}
let BT = null;
const bwait = s => new Promise(res => BT.waits.push({ t: BT.time + s, res }));
const brand = (a, b) => a + Math.random() * (b - a);
function startBattle(chefe) {
  chefe = chefe === 'guardiao' || chefe === 'anciao' || chefe === 'senhor' ? chefe : false; const AR = AREAS[P.room], mata = !!AR, deRota = chefe && chefe !== 'guardiao', C0 = deRota ? { x: AR.ponto[0] - 70, y: AR.ponto[1] + (chefe === 'senhor' ? 14 : -4) } : chefe ? { x: 2436, y: 480 } : mata ? campoNaMata(P.x, P.y) : { x: clamp(P.x, 160, VW - 200), y: clamp(P.y, 360, 640) };
  mode = 'battle'; $('prompt').style.display = 'none'; P.moving = false; stick = { x: 0, y: 0 }; for (const k in keys) keys[k] = 0;
  const first = !flags.treino && !chefe, comp = chefe ? [chefe] : first ? ['musgo', 'fogo', 'musgo'] : encComp();
  const ePos = deRota ? [[-84, 8]] : chefe ? [[-78, 6]] : [[-64, -22], [-92, 4], [-60, 28], [-122, -18]], pPos = { kael: [44, 0], lira: [80, -26], bram: [84, 26] };
  const units = [];
  for (const m of PARTY) { const [ox, oy] = pPos[m.id]; units.push({ side: 'p', m, id: m.id, nome: m.nome, x: C0.x + ox, y: C0.y + oy, hx: C0.x + ox, hy: C0.y + oy, lift: 0, flash: 0, t: 0, moving: false, dir: 'side', flip: true, buf: {}, next: 0 }); }
  const isca = !first && !chefe && flags.isca; if (isca) flags.isca = 0;
  const bri = !first && !chefe && (isca || Math.random() < CHANCE_BRILHO) ? (Math.random() * comp.length) | 0 : -1, [nvMin, nvMax] = AR ? AR.nv : [1, NV_ROTA], sorte = isca ? 2.5 : 1; let raro = false;
  const inimigos = comp.map((k, i) => { // sozinho vem mais forte; em bando de quatro, mais fraco
    const nv = first || chefe ? 1 : Math.max(1, clamp(HERO.nv + ((Math.random() * 3) | 0) - 1, nvMin, nvMax) + (comp.length === 1 ? 2 : comp.length > 3 ? -1 : 0)); let e = criaInimigo(k, nv);
    const v = !first && !chefe && HERO.nv >= 2 && PARENTES[k]; if (v && !(v.rar > 1 && raro) && Math.random() < CHANCE_RAR[v.rar] * sorte) { e = viraParente(e, k); raro ||= v.rar > 1; }
    return i === bri ? criaBrilhante(e) : e; });
  for (const n in IMG) if (n.includes('~')) delete IMG[n]; // os desenhos tingidos valem só para a luta em que aparecem
  comp.forEach((k, i) => { const e = inimigos[i], [ox, oy] = ePos[i], iguais = inimigos.filter(o => o.nome === e.nome); units.push({ side: 'e', k, id: k + i, img: e.esp && tinge(k, PARENTES[k]) ? `${k}~${e.esp}` : k, nome: e.nome + (iguais.length > 1 ? ' ' + 'ABCD'[iguais.indexOf(e)] : ''), m: e, x: C0.x + ox, y: C0.y + oy, hx: C0.x + ox, hy: C0.y + oy, emerge: 0, lift: 0, flash: 0, ph: Math.random() * 7, buf: {}, next: 0, alpha: 1 }); });
  if (chefe === 'guardiao') { const b = units.at(-1); b.m.nv = 4; b.m.exp = ENEMY.guardiao.exp; b.nome = b.m.nome; b.emerge = 1; b.mont = 1; b.x = GUARDA[0]; b.y = GUARDA[1]; }
  if (deRota) { const b = units.at(-1); b.m.nv = AR.nvChefe; b.m.exp = ENEMY[chefe].exp; b.nome = b.m.nome; b.emerge = 1; b.dorme = 1; b.x = AR.ponto[0]; b.y = AR.ponto[1] + (chefe === 'senhor' ? 10 : 0); b.hx = C0.x - 80; b.hy = C0.y + 10; } // acorda onde dorme (no meio de onde o grupo para) e recua para o lado dos inimigos
  for (const u of units) { const pr = u.side === 'p' && !first && flags.prep?.[u.id]; if (pr) { u.est = {}; for (const k in pr) u.est[k] = { n: 4 }; delete flags.prep[u.id]; } u.next = 100 / veloz(u) * brand(.3, 1) * (first && u.side === 'p' ? .35 : 1); if (u.m.pv <= 0) u.ko = true; }
  for (const c of AREAS[P.room]?.tg || TG) if (((c.x - C0.x - 10) / 140) ** 2 + ((c.y - C0.y) / 60) ** 2 < 1) c.flat = 1e9;
  BT = { C: C0, units, fx: [], waits: [], time: 0, state: 'intro', chefe, sel: 0, menu: 'main', pag: 0, feitos: { usados: new Set() }, n0: comp.length, actor: null, shake: 0, first, flash: CONF.clarao ? 1 : 0, camX: cam.x, camY: cam.y };
  sfx('enc');
  $('bhud').classList.add('on'); document.body.classList.add('battle');
  bMsg(chefe === 'senhor' ? 'O chão treme. A espiral no peito do urso se acende...' : chefe === 'anciao' ? 'As runas nos chifres começam a acender...' : chefe ? 'As pedras da ponte começam a se mexer...' : first ? 'O capim alto se mexe... Musguitos e um Fogo-fátuo!' : isca ? 'A isca funcionou: vem um bando!' : inimigos.some(e => e.rar > 1) ? 'Uma criatura rara apareceu!' : comp.includes('aguia') ? 'Um grito corta o vento!' : comp.includes('gelo') ? 'O gelo se levanta do capim!' : comp.includes('lobo') ? 'Um rosnado vem do capim!' : comp.includes('besouro') ? 'Algo de casca dura sai do capim!' : 'Algo salta do capim!');
  renderBattleHUD();
  const br = units.find(u => u.m.brilho);
  (async () => {
    if (chefe === 'anciao') await acordaAnciao(units.at(-1));
    else if (chefe === 'senhor') await acordaSenhor(units.at(-1));
    else if (chefe) await acordaGuardiao(units.at(-1));
    else if (br) { await bwait(.7); sfx('brilho'); BT.fx.push({ k: 'burst', x: br.x, y: br.y - 14, t: 0, life: .7, c: '255,226,120' }); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; BT.fx.push({ k: 'spark', x: br.x, y: br.y - 14, vx: Math.cos(a) * 46, vy: Math.sin(a) * 34, t: 0, life: .8, c: '255,232,140' }); } bMsg(br.nome + ': mais forte, e com mais itens!'); await bwait(1.2); }
    else await bwait(1.4);
    bMsg(''); nextTurn();
  })();
}
function mostraNivel(exp, quem) { // no lugar do quadro de ataques, que está vazio no fim da luta
  const el = $('bMsg'); el.innerHTML = `<b>Subiu de nível!</b><div>${quem.map(m => `<span><img src="${portraitSrc(m.id, 'alegre')}" alt=""><i>${m.nome}</i><em>Nv ${m.nv}</em></span>`).join('')}</div><small>${exp}</small>`; el.classList.add('on', 'nivel');
}
function bMsg(t) { const el = $('bMsg'); el.classList.remove('nivel'); el.textContent = t; el.classList.toggle('on', !!t); }
const alive = side => BT.units.filter(u => u.side === side && !u.ko);
function turnOrder(n = 6) {
  const sim = BT.units.filter(u => !u.ko).map(u => ({ u, t: u.next })), out = [];
  for (let i = 0; i < n && sim.length; i++) { sim.sort((a, b) => a.t - b.t); const s = sim[0]; out.push(s.u); s.t += 100 / veloz(s.u); }
  return out;
}
const proximo = vez => { if (BT && BT.vez === vez) nextTurn(); }; // cada vez só pode passar adiante uma vez
function destrava(vez) { // um golpe falhou no meio: todos voltam ao lugar e a luta segue
  if (!BT || BT.vez !== vez || BT.state === 'end') return; BT.comboWin = null; bMsg('');
  for (const u of BT.units) { u.lunge = 0; u.step = 0; u.moving = false; u.lift = 0; u.cast = null; if (!u.ko) { u.x = u.hx; u.y = u.hy; } } nextTurn();
}
function vigia(dt) { // ninguém escolhendo, nada na fila e o tempo passando: a vez se perdeu
  if (BT.state === 'menu' || BT.state === 'end' || BT.waits.length) { BT.parada = 0; return; } BT.parada = (BT.parada || 0) + dt; if (BT.parada > 1.5) { BT.parada = 0; anotaErro('vez perdida', BT.golpe || BT.state); destrava(BT.vez); }
}
function nextTurn() {
  if (!BT) return; BT.vez = (BT.vez || 0) + 1;
  if (!alive('e').length) return victory(); if (!alive('p').length) return defeat();
  const u = BT.units.filter(v => !v.ko).sort((a, b) => a.next - b.next)[0];
  u.next += 100 / veloz(u) * brand(.94, 1.06);
  BT.actor = u;
  // cada vez que chega a vez de um herói, um pouco de PM volta (6%, no mínimo 1): quem decide o gasto são os golpes escolhidos
  if (u.side === 'p' && u.m.pm < u.m.pmMax) { u.m.pm = Math.min(u.m.pmMax, u.m.pm + Math.max(1, Math.round(u.m.pmMax * .06))); syncHero(); }
  delete u.buf.def; if (u.buf.guardN > 1) u.buf.guardN--; else { delete u.buf.guard; delete u.buf.guardN; delete u.buf.provoca; }
  renderBattleHUD();
  const ef = passaEstados(u); u.firme = ef.includes('tonto'); if (ef.length) { const vez = BT.vez; BT.state = 'anim'; renderMenu(); return mostraEstados(u, ef).then(() => { if (!BT || BT.vez !== vez) return; if (u.ko || ef.includes('tonto')) nextTurn(); else comecaVez(u); }).catch(e => { anotaErro('estado', e); destrava(vez); }); }
  comecaVez(u);
}
function comecaVez(u) {
  if (u.side === 'p') { if (BT.auto) return autoVez(u); BT.state = 'menu'; BT.menu = 'main'; BT.sel = 0; renderMenu(); sfx('turn'); }
  else { const vez = BT.vez; BT.golpe = u.k; BT.state = 'enemy'; renderMenu(); enemyAct(u).catch(e => { anotaErro('inimigo', e); destrava(vez); }); }
}
// ----- efeitos que duram algumas vezes de quem os tem -----
const ESTADOS = {
  regen: { nome: 'Regeneração', s: '+', c: '#7ee06a' }, forca: { nome: 'Força', s: '▲', c: '#ff9a4a' }, pele: { nome: 'Proteção', s: '■', c: '#8ac0f0' }, pressa: { nome: 'Pressa', s: '»', c: '#ffe070' },
  veneno: { nome: 'Veneno', s: '●', c: '#c07af0', ruim: 1 }, queima: { nome: 'Queimadura', s: '♦', c: '#ff7038', ruim: 1 }, lento: { nome: 'Lentidão', s: '«', c: '#9ab8c8', ruim: 1 }, cego: { nome: 'Cegueira', s: '○', c: '#c8c8d8', ruim: 1 }, tonto: { nome: 'Atordoado', s: '✕', c: '#ffe070', ruim: 1 },
};
const ehChefe = u => u.k === 'guardiao' || u.k === 'anciao' || u.k === 'senhor';
const veloz = u => (u.m.vel + (u.side === 'p' ? bonus(u.id, 'vel') : 0)) * (u.est?.pressa ? 1.4 : 1) * (u.est?.lento ? .7 : 1);
const marcas = u => u.ko || !u.est ? '' : Object.keys(u.est).map(k => `<i class="est" style="color:${ESTADOS[k].c}" title="${ESTADOS[k].nome}">${ESTADOS[k].s}</i>`).join('');
function poeEstado(t, k, n = 3) { // quem se defende não pega efeito ruim; chefe nunca fica atordoado
  const E = ESTADOS[k]; if (!BT || t.ko || t.m.pv <= 0) return; if (E.ruim && (t.buf.def || t.buf.guard)) return; if (k === 'tonto' && ehChefe(t)) return fxNum({ ...t, y: t.y - 12 }, 'Imune', '#c8d8e0', '');
  if (k === 'tonto' && (t.firme || t.est?.tonto || (t.side === 'p' && alive('p').some(v => v.est?.tonto)))) return; // ninguém perde duas vezes seguidas, e só um do grupo por vez
  (t.est ||= {})[k] = { n }; fxNum({ ...t, y: t.y - 12 }, E.nome, E.c, ''); renderBattleHUD();
}
function passaEstados(u) { // conta uma vez a menos e devolve o que precisa ser mostrado agora
  const l = []; for (const k in u.est || {}) { if (u.est[k].n-- <= 0) { delete u.est[k]; continue; } if (['veneno', 'queima', 'regen', 'tonto'].includes(k)) l.push(k); } return l;
}
async function mostraEstados(u, l) {
  await bwait(.2); for (const k of l) { if (u.ko) break;
    if (k === 'tonto') { delete u.est.tonto; bMsg(u.nome + ' está atordoado!'); sfx('miss'); await bwait(.8); bMsg(''); }
    else if (k === 'regen') { heal(u, Math.max(3, Math.round(u.m.pvMax * .08))); await bwait(.45); }
    else { let v = Math.max(1, Math.round(u.m.pvMax * (ehChefe(u) ? .012 : u.side === 'e' ? .08 : .05))); if (u.side === 'p') v = Math.min(v, u.m.pv - 1); // no grupo, veneno e fogo machucam, mas não derrubam
      if (v > 0) { fxNum({ ...u, y: u.y - 13 }, ESTADOS[k].nome, ESTADOS[k].c, ''); if (u.side === 'e') applyDmg(u, v); else { u.m.pv -= v; u.flash = .6; fxNum(u, String(v), ESTADOS[k].c, ''); sfx('hit'); syncHero(); renderBattleHUD(); } } await bwait(.45); } }
}
// ----- cálculo -----
function baseDmg(a, d, kind, mult = 1) { // dano médio, sem sorte: a mesma conta aparece na descrição da habilidade
  const A = kind === 'mag' ? stt(a, 'mag') * 1.5 : stt(a, 'atq') * 1.6 * (a.buf.furia || 1), D = stt(d, 'def') * (kind === 'mag' ? .4 : .8) * (d.buf.def && d.side === 'e' ? 2 : 1) * (d.buf.furia ? .7 : 1);
  return Math.max(1, (A - D) * mult * (kind === 'mag' && a.side === 'p' && !a.el ? d.m.nat || 1 : 1) * afin(a, d));
}
function calcDmg(a, d, kind, mult = 1) {
  let v = Math.max(1, baseDmg(a, d, kind, mult) * brand(.9, 1.1)); const crit = kind !== 'mag' && Math.random() < .08; if (crit) v *= 1.5;
  if (a.est?.cego && Math.random() < .35) return { v: 0, crit: false };
  if (a.el && d.side === 'e') { d._marca = d.m.fraco === a.el ? 'Fraco!' : 'Resistiu'; if (d.m.fraco === a.el) BT.feitos.fraco = 1; }
  return { v: Math.round(v), crit };
}
const baseCura = (u, f) => f + stt(u, 'mag') * 1.2;
const danoMag = (u, t, f) => { const { v } = calcDmg(u, t, 'mag', f); applyDmg(t, v, false); const n = u.el ? 1 : t.m.nat || 1; if (n > 1 && v) BT.feitos.fraco = 1; if (n !== 1 && !t.ko && v) fxNum({ ...t, y: t.y + 9 }, n > 1 ? 'Fraco!' : 'Resistiu', n > 1 ? '#ffd860' : '#a8c0b8', ''); };
function applyDmg(t, v, crit, hitX) {
  if (t.ko) return; if (!v) { fxNum(t, 'Errou', '#c8d8e0', ''); return sfx('miss'); }
  if (t.side === 'p') v = Math.min(t.buf.def ? Math.max(1, Math.round(v * DEFESA)) : v, Math.ceil(t.m.pvMax * TETO));
  t.m.pv = Math.max(0, t.m.pv - v); t.flash = 1; t.shake = .25; if (t.side === 'p') vibra(crit ? 90 : 45);
  if (t.side === 'p' && (t.buf.guard || t.buf.def)) { t.recuo = 1; t.flash = .4; t.shake = .1; for (let i = 0; i < 8; i++) BT.fx.push({ k: 'spark', x: t.x - 11, y: t.y - 20, vx: -10 - Math.random() * 30, vy: (Math.random() - .5) * 40, t: 0, life: .35, c: '255,220,150' }); } // aparou: escorrega um pouco e solta faíscas
  fxNum(t, String(v), crit ? '#ffd860' : '#ffffff', crit ? 'Crítico!' : '');
  if (t._marca) { fxNum({ ...t, y: t.y + 9 }, t._marca, t._marca === 'Fraco!' ? '#ffd860' : '#a8c0b8', ''); t._marca = ''; }
  sfx(crit ? 'crit' : 'hit'); BT.shake = Math.max(BT.shake, crit ? .25 : .12);
  if (t.m.pv <= 0) { t.ko = true; t.est = null; if (t.side === 'p') BT.feitos.caiu = 1; if (t.k === 'guardiao') { for (const e of alive('e')) { e.ko = true; e.dying = 1; } anima(t, 'mont', 1, .7); poeira(t.x, t.y); BT.shake = .5; sfx('quake'); } if (t.side === 'e') { t.dying = 1; sfx('ko'); for (let i = 0; i < 22; i++) BT.fx.push({ k: 'dust', x: t.x + (Math.random() - .5) * 18, y: t.y - 10 - Math.random() * 16, vx: (Math.random() - .5) * 30, vy: -10 - Math.random() * 30, t: 0, life: .9, c: t.k === 'fogo' ? '150,240,230' : '120,160,90' }); } else bMsgFlash(t.nome + ' desmaiou!'); }
  if (t.side === 'p') syncHero(); renderBattleHUD();
}
function heal(t, v) { t.m.pv = Math.min(t.m.pvMax, t.m.pv + v); fxNum(t, '+' + v, '#8af07a', ''); sfx('heal'); for (let i = 0; i < 14; i++) BT.fx.push({ k: 'spark', x: t.x + (Math.random() - .5) * 16, y: t.y - Math.random() * 10, vx: 0, vy: -16 - Math.random() * 18, t: -Math.random() * .4, life: 1, c: '150,255,140' }); if (t.side === 'p') syncHero(); renderBattleHUD(); }
function fxNum(t, txt, col, sub) { BT.fx.push({ k: 'num', x: t.x, y: t.y - (t.k === 'anciao' || t.k === 'senhor' ? 76 : t.k === 'guardiao' ? 58 : t.side === 'e' && t.k === 'fogo' ? 34 : 30), txt, col, sub, t: 0, life: 1.1 }); }
function bMsgFlash(t) { bMsg(t); setTimeout(() => { if (BT && IDIOMA.pt($('bMsg')) === t) bMsg(''); }, 1300); }
function syncHero() { updParty(); }
// ----- movimentos -----
async function moveTo(u, x, y, s = .28) { const x0 = u.x, y0 = u.y; u.moving = true; const n = Math.max(1, Math.round(s / .016)); for (let i = 1; i <= n; i++) { const k = i / n, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; u.x = x0 + (x - x0) * e; u.y = y0 + (y - y0) * e; u.t += .03; await bwait(s / n); } u.moving = false; }
async function hop(u, h, s) { const n = Math.max(1, Math.round(s / .016)); for (let i = 1; i <= n; i++) { u.lift = Math.sin(Math.PI * i / n) * h; await bwait(s / n); } u.lift = 0; }
function slash(t, col = '255,255,255', big = 0) { BT.fx.push({ k: 'slash', x: t.x, y: t.y - (t.k === 'guardiao' || t.k === 'anciao' || t.k === 'senhor' ? 30 : 14), t: 0, life: .36, col, big, lado: t.side, dir: Math.random() < .5 ? 1 : -1 }); BT.fx.push({ k: 'arte', n: 'estrela', x: t.x, y: t.y - (t.k === 'guardiao' ? 26 : 14), w: big ? 52 : 34, t: -.07, life: .3 }); }
async function meleeAttack(u, t, mult, after, combo, fim) { // fim: usa o salto da finalização do Kael
  const back = [u.x, u.y], corpoTodo = u.side === 'p', bram = u.id === 'bram', dx = corpoTodo ? (t.k === 'besouro' ? 33 : 26) + (t.m.largo || 0) : u.k === 'besouro' ? -27 : -(u.m.dist || 16);
  bMsg(u.nome + (u.side === 'p' ? ' ataca!' : ' avança!'));
  await moveTo(u, t.x + dx, t.y + 1, .26); u.lunge = 1; const p0 = fim ? 2 : 0; if (corpoTodo) { u.step = p0; u._lt = null; } await bwait(corpoTodo ? SW(u.id, p0).dur * SW(u.id, p0).hit : .07);
  if (fim) { impacto(u.x - PONTA.side[0], u.y, 'side', true); BT.shake = .35; sfx('slam'); }
  if (t.m.eva && !t.ko && Math.random() < t.m.eva) { fxNum(t, 'Errou', '#c8d8e0', ''); sfx('miss'); BT.fx.push({ k: 'blink', u: t, t: 0, life: .3 }); }
  else if (u.side === 'e' && Math.random() < chanceDefletir(t)) await deflete(u, t);
  else { slash(t, u.side === 'p' ? '255,255,255' : '200,255,180'); const { v, crit } = calcDmg(u, t, 'fis', mult); applyDmg(t, v, crit); if (after) after(v);
    // combo: aperte A no tempo certo para encadear golpes (o 3º vem no nível 2)
    if (combo && u.side === 'p' && !BT.auto) {
      const maxH = u.m.nv >= 2 ? 3 : 2, add = [0, .4, .6];
      for (let h = 1; h < maxH && !t.ko; h++) {
        BT.comboWin = { u, ok: 0, t: 0, len: comboTempo() }; if ((flags.comboDicas || 0) < 3) { flags.comboDicas = (flags.comboDicas || 0) + 1; bMsg(tecla('Toque na tela de novo para o combo!', 'Aperte Espaço de novo para o combo!')); } await bwait(.12);
        for (let w = 0; w < 60 && !BT.comboWin.ok && BT.comboWin.t < BT.comboWin.len; w++) await bwait(.02);
        const ok = BT.comboWin.ok; BT.comboWin = null; if (!ok) break;
        u.lunge = 1; u.step = h; u._lt = null; await bwait(SW(u.id, h).dur * SW(u.id, h).hit); if (h === 2) { impacto(u.x - PONTA.side[0], u.y, 'side', true); BT.shake = bram ? .5 : .35; sfx('slam'); }
        slash(t, h === 2 ? '255,220,120' : '255,255,255', h === 2); const r = calcDmg(u, t, 'fis', add[h] * mult); applyDmg(t, r.v, r.crit);
        await bwait(.12);
      }
    }
  }
  await bwait(corpoTodo ? .3 : .22); u.lunge = 0; u.step = 0; await moveTo(u, back[0], back[1], .24); bMsg('');
}
// ----- ações do grupo -----
const poeira = (x, y) => { for (let i = 0; i < 26; i++) BT.fx.push({ k: 'dust', x: x + (Math.random() - .5) * 40, y, vx: (Math.random() - .5) * 90, vy: -20 - Math.random() * 40, t: 0, life: .8, c: '150,120,80' }); };
// o Bram bate o pé, urra e vira o alvo de todos
async function brado(u) {
  u.buf.provoca = 1; sfx('rage'); await hop(u, 7, .22); BT.shake = .3; poeira(u.x, u.y); BT.fx.push({ k: 'rugido', u, t: 0, life: .8 }); await bwait(.25);
  for (const e of alive('e')) { fxNum(e, '!', '#ff7a4a', ''); hop(e, 4, .2); } await bwait(.5);
}
// chance de o Kael defletir: pequena sempre que está com o escudo, maior quando se defende
const chanceDefletir = t => t.id !== 'kael' || t.ko || !EQ.kael.escudo ? 0 : t.buf.guard ? 1 - t.buf.guard : t.buf.def ? .25 : .08;
async function deflete(u, t) {
  t.defl = BT.time; sfx('defl'); fxNum(t, 'Defletiu!', '#ffe6a0', ''); BT.shake = .2; BT.fx.push({ k: 'burst', x: t.x - 14, y: t.y - 18, t: 0, life: .35, c: '255,236,180' });
  for (let i = 0; i < 12; i++) BT.fx.push({ k: 'spark', x: t.x - 14, y: t.y - 18, vx: -20 - Math.random() * 50, vy: (Math.random() - .5) * 60, t: 0, life: .45, c: '255,230,150' });
  if (u.k === 'fogo') { BT.fx.push({ k: 'orb', x0: t.x - 14, y0: t.y - 18, x1: u.x, y1: u.y - 18, t: 0, life: .3 }); await bwait(.3); } else await bwait(.12);
  const { v } = calcDmg(t, u, 'fis', .5); applyDmg(u, v, false); await bwait(.2);
}
const semente = async (u, t) => { const [px, py] = u.id === 'lira' ? pontaCajado(u) : [u.x - 8, u.y - 22]; BT.fx.push({ k: 'seed', x0: px, y0: py, x1: t.x, y1: t.y - 16, t: 0, life: .4 }); await bwait(.4); };
// brilho do elemento no alvo: clarão, fagulhas e, no raio, o traço que cai
const TOQUE_EL = { fogo: ['queima', .3, 3], luz: ['cego', .25, 2], raio: ['tonto', .18, 1] }; // cada elemento pode deixar um efeito
function faisca(t, el, certo) { const c = ELEM[el].cor, y = t.y - 18, [ef, p, n] = TOQUE_EL[el]; if (t.side === 'e' && (certo || Math.random() < p)) poeEstado(t, ef, n); sfx(el === 'raio' ? 'slam' : el === 'fogo' ? 'crit' : 'heal'); BT.fx.push({ k: 'burst', x: t.x, y, t: 0, life: .45, c }); for (let i = 0; i < 18; i++) BT.fx.push({ k: 'spark', x: t.x + (Math.random() - .5) * 26, y: el === 'raio' ? y - 62 + i * 3.6 : y + Math.random() * 16, vx: (Math.random() - .5) * (el === 'raio' ? 6 : 30), vy: el === 'fogo' ? -30 - Math.random() * 30 : el === 'raio' ? 8 : -12, t: el === 'raio' ? -i * .006 : -Math.random() * .2, life: .6, c }); }
async function golpeEl(u, t, h) { u.glow = ELEM[h.el].cor; await bwait(.25); u.glow = 0; await meleeAttack(u, t, h.f, () => faisca(t, h.el)); }
const ACAO = {
  corte: (u, t, h) => meleeAttack(u, t, h.f, null, true),
  machado: (u, t, h) => meleeAttack(u, t, h.f, null, true),
  async firme(u, t, h) { u.glow = '255,220,140'; await bwait(.25); u.glow = 0; await meleeAttack(u, t, h.f, null, false, true); },
  async guarda(u, t, h) { u.buf.guard = h.f; BT.fx.push({ k: 'shield', u, t: 0, life: 1.2, c: '240,200,120', big: 1 }); sfx('guard'); await bwait(.8); bMsgFlash('Kael firma o escudo.'); },
  async provocar(u, t, h) { u.buf.guard = h.f; u.buf.guardN = 2; await brado(u); bMsgFlash('Os inimigos só olham para o Bram!'); },
  async salto(u, t, h) {
    const al = alive('e'), cx = al.reduce((s, e) => s + e.x, 0) / al.length, cy = al.reduce((s, e) => s + e.y, 0) / al.length;
    await moveTo(u, cx + 40, cy + 2, .28); u.lunge = 1; u.step = 2; u._lt = null; await bwait(SWING[2].dur * SWING[2].hit);
    impacto(u.x - PONTA.side[0], u.y, 'side', true); BT.shake = .5; sfx('slam'); BT.fx.push({ k: 'wave', x: u.x - 27, y: u.y, w: 120, t: 0, life: .7 }); poeira(u.x - 27, u.y); await bwait(.08);
    for (const e of alive('e')) { if (voou(e)) continue; const { v, crit } = calcDmg(u, e, 'fis', h.f); applyDmg(e, v, crit); if (Math.random() < .18) poeEstado(e, 'tonto', 1); await bwait(.08); }
    await bwait(.35); u.lunge = 0; u.step = 0; await moveTo(u, u.hx, u.hy, .26);
  },
  async semente(u, t, h) {
    await castAnim(u, '190,255,160', 'lanca'); await semente(u, t); danoMag(u, t, h.f);
    const maxH = u.m.nv >= 2 ? 3 : 2, add = [0, .4, .6];
    for (let n = 1; n < maxH && !t.ko && !BT.auto; n++) { // mesma regra de combo dos golpes
      BT.comboWin = { u, ok: 0, t: 0, len: comboTempo() }; await bwait(.12); for (let w = 0; w < 60 && !BT.comboWin.ok && BT.comboWin.t < BT.comboWin.len; w++) await bwait(.02);
      const ok = BT.comboWin.ok; BT.comboWin = null; if (!ok) break; await castAnim(u, '190,255,160', 'lanca', .42); await semente(u, t); danoMag(u, t, add[n] * h.f); fxCombo(t, n + 1);
    }
    await bwait(.4);
  },
  async espinhos(u, t, h) { await castAnim(u, '150,240,120', 'finca'); BT.fx.push({ k: 'raiz', x0: u.x - 10, y0: u.y, x1: t.x, y1: t.y, t: 0, life: .55 }); await bwait(.26); if (voou(t)) return bwait(.5); BT.fx.push({ k: 'thorns', x: t.x, y: t.y, t: 0, life: .7 }); sfx('thorn'); await bwait(.28); danoMag(u, t, h.f); if (Math.random() < .35) poeEstado(t, 'lento', 2); await bwait(.5); },
  async broto(u, t, h) { await castAnim(u, '170,255,150'); await semente(u, t); BT.fx.push({ k: 'arte', n: 'broto', x: t.x, y: t.y + 2, w: 72, t: 0, life: 1 }); heal(t, Math.round(baseCura(u, h.f) * brand(.92, 1.08))); await bwait(.5); },
  async orvalho(u, t, h) { await castAnim(u, '150,230,255'); for (const p of alive('p')) { const [px, py] = pontaCajado(u); BT.fx.push({ k: 'seed', x0: px, y0: py, x1: p.x, y1: p.y - 18, t: 0, life: .35 }); await bwait(.12); } await bwait(.25); for (const p of alive('p')) { BT.fx.push({ k: 'arte', n: 'orvalho', x: p.x, y: p.y + 1, w: 58, t: 0, life: .95 }); heal(p, Math.round(baseCura(u, h.f) * brand(.92, 1.08))); await bwait(.08); } await bwait(.5); },
  async despertar(u, t, h) { await castAnim(u, '255,240,170'); await semente(u, t); t.ko = false; BT.fx.push({ k: 'arte', n: 'broto', x: t.x, y: t.y + 2, w: 80, t: 0, life: 1.1 }); t.next = Math.max(...BT.units.filter(v => !v.ko && v !== t).map(v => v.next)); heal(t, Math.round(t.m.pvMax * h.f)); BT.fx.push({ k: 'burst', x: t.x, y: t.y - 14, t: 0, life: .5, c: '255,240,170' }); await bwait(.6); },
  async pisao(u, t, h) { await moveTo(u, u.x - 26, u.y, .2); u.lunge = 1; u.step = 3; u._lt = null; await bwait(SWING_BRAM[3].dur * SWING_BRAM[3].hit); impacto(u.x, u.y, 'side', true); BT.shake = .5; sfx('quake'); BT.fx.push({ k: 'wave', x: u.x, y: u.y, t: 0, life: .7 }); poeira(u.x, u.y); await bwait(.2); for (const e of alive('e')) { if (voou(e)) continue; const { v, crit } = calcDmg(u, e, 'fis', h.f); applyDmg(e, v, crit); if (Math.random() < .25) poeEstado(e, 'tonto', 1); await bwait(.08); } await bwait(.4); u.lunge = 0; u.step = 0; await moveTo(u, u.hx, u.hy, .25); },
  async furia(u, t, h) { u.buf.furia = h.f; u.buf.furiaN = 2; BT.fx.push({ k: 'aura', u, t: 0, life: 1, c: '255,90,60' }); sfx('rage'); await hop(u, 6, .25); await bwait(.5); bMsgFlash(`Bram está furioso! Ataque +${Math.round((h.f - 1) * 100)}%.`); },
  brasa: golpeEl, alvorada: golpeEl, trovao: golpeEl, malho: golpeEl,
  async chama(u, t, h) { await castAnim(u, ELEM.fogo.cor, 'lanca'); await semente(u, t); faisca(t, h.el); danoMag(u, t, h.f); await bwait(.45); },
  async relampago(u, t, h) { await castAnim(u, ELEM.raio.cor, 'ergue'); faisca(t, h.el); danoMag(u, t, h.f); await bwait(.55); },
  async clarao(u, t, h) { await castAnim(u, ELEM.luz.cor, 'ergue'); BT.shake = .25; for (const e of alive('e')) { faisca(e, h.el); danoMag(u, e, h.f); await bwait(.1); } await bwait(.4); },
  async rugido(u, t, h) { await hop(u, 7, .22); sfx('rage'); BT.shake = .35; BT.fx.push({ k: 'rugido', u, t: 0, life: .8 }); await bwait(.25); for (const e of alive('e')) { faisca(e, h.el); const { v, crit } = calcDmg(u, e, 'fis', h.f); applyDmg(e, v, crit); await bwait(.08); } await bwait(.4); },
  async marreta(u, t, h) { await moveTo(u, u.x - 26, u.y, .2); u.lunge = 1; u.step = 3; u._lt = null; await bwait(SWING_BRAM[3].dur * SWING_BRAM[3].hit); impacto(u.x, u.y, 'side', true); BT.shake = .5; sfx('quake'); BT.fx.push({ k: 'wave', x: u.x, y: u.y, t: 0, life: .7 }); await bwait(.12); for (const e of alive('e')) { if (voou(e)) continue; faisca(e, h.el); const { v, crit } = calcDmg(u, e, 'fis', h.f); applyDmg(e, v, crit); await bwait(.08); } await bwait(.35); u.lunge = 0; u.step = 0; await moveTo(u, u.hx, u.hy, .26); },
  async seiva(u, t, h) {
    const k = BT.units.find(v => v.id === 'kael'), l = BT.units.find(v => v.id === 'lira'); (u === k ? l : k).m.pm -= h.pm; renderBattleHUD(); $('bDual').classList.add('on'); sfx('dual');
    await castAnim(l, '150,255,130'); k.glow = '140,255,120'; BT.fx.push({ k: 'vine', u: k, t: 0, life: .8 }); await bwait(.6); k.glow = 0;
    await meleeAttack(k, t, h.f, () => { BT.fx.push({ k: 'thorns', x: t.x, y: t.y, t: 0, life: .7 }); slash(t, '150,255,120', 1); }, false, true);
    heal(k, 8); const o = u === k ? l : k; o.next += 100 / veloz(o); // o parceiro gasta a vez dele junto
    await bwait(.6); $('bDual').classList.remove('on');
  },
};
// ----- itens na batalha: o que cada um faz está em INFO[item].usa -----
const quantoCura = (m, k, [min, p]) => Math.max(min, Math.round(m[k + 'Max'] * p));
function danoItem(U, e) { return (U.dano[0] + U.dano[1] * HERO.nv) * afin({ side: 'p', el: U.el }, e); }
async function usaNaLuta(u, id, t) { // devolve true se a luta acabou
  const o = INFO[id], U = o.usa; o.tira(); bMsg(`${u.nome} usa ${o.nome}.`); u._item = BT.time; await hop(u, 4, .2);
  if (U.fuga) { BT.shake = .2; for (let i = 0; i < 50; i++) BT.fx.push({ k: 'dust', x: u.x - 40 + (Math.random() - .5) * 120, y: u.y - Math.random() * 30, vx: (Math.random() - .5) * 60, vy: -14 - Math.random() * 26, t: -Math.random() * .3, life: 1.1, c: '205,210,220' }); sfx('spore'); await bwait(.5); bMsg('O grupo escapou!'); for (const p of alive('p')) moveTo(p, p.x + 70, p.y, .5); await bwait(.7); bMsg(''); endBattle('fuga'); return true; }
  if (U.alvo === 'inimigo' || U.alvo === 'todos') {
    const l = U.alvo === 'todos' ? alive('e') : [t]; for (const e of l) BT.fx.push({ k: 'orb', x0: u.x - 6, y0: u.y - 24, x1: e.x, y1: e.y - 16, t: 0, life: .4 }); await bwait(.4);
    for (const e of l) { if (e.ko) continue; if (U.el) { faisca(e, U.el, !!U.est); e._marca = e.m.fraco === U.el ? 'Fraco!' : ''; if (e._marca) BT.feitos.fraco = 1; applyDmg(e, Math.round(danoItem(U, e) * brand(.92, 1.08))); } else poeEstado(e, U.est, 3); await bwait(.1); }
  } else {
    const l = U.alvo === 'grupo' ? alive('p') : [t];
    if (U.volta) { t.ko = false; t.next = Math.max(...BT.units.filter(v => !v.ko && v !== t).map(v => v.next)); heal(t, Math.round(t.m.pvMax * U.volta)); BT.fx.push({ k: 'burst', x: t.x, y: t.y - 14, t: 0, life: .5, c: '255,240,170' }); }
    for (const p of l) {
      if (U.pv) heal(p, quantoCura(p.m, 'pv', U.pv));
      if (U.pm) { const v = Math.min(quantoCura(p.m, 'pm', U.pm), p.m.pmMax - p.m.pm); p.m.pm += v; fxNum({ ...p, y: p.y + (U.pv ? 13 : 0) }, `+${v} PM`, '#8ac8ff', ''); sfx('heal'); }
      if (U.limpa && p.est) for (const k in p.est) if (ESTADOS[k].ruim) delete p.est[k];
      if (U.est) { poeEstado(p, U.est, 3); sfx('heal'); BT.fx.push({ k: 'aura', u: p, t: 0, life: .7, c: '170,255,190' }); }
    }
    syncHero(); renderBattleHUD();
  }
  await bwait(.6); bMsg('');
}
async function doAction(a) { const vez = BT.vez; BT.golpe = a.h ? a.h.nome : a.k; try { await fazAcao(a, vez); } catch (e) { anotaErro('golpe', e); destrava(vez); } }
async function fazAcao(a, vez) {
  const u = BT.actor; BT.state = 'anim'; renderMenu(); const m = u.m;
  if (a.k === 'defender') { u.buf.def = 1; m.pm = Math.min(m.pmMax, m.pm + 2); renderBattleHUD(); bMsgFlash(u.id === 'bram' ? 'Bram chama os ataques para si! +2 PM' : u.nome + (u.id === 'kael' && EQ.kael.escudo ? ' ergue o escudo. +2 PM' : ' se defende e respira fundo. +2 PM')); if (u.id === 'bram') await brado(u); else { if (u.id === 'lira') castAnim(u, '170,210,255', 'finca'); BT.fx.push({ k: 'shield', u, t: 0, life: .9, c: '170,210,255' }); sfx('guard'); await bwait(.7); } }
  else if (a.k === 'item') { BT.feitos.usados.add(a.item); if (await usaNaLuta(u, a.item, a.t)) return; }
  else if (a.k === 'fugir') {
    const ok = Math.random() < chanceFuga(); BT.fugas = (BT.fugas || 0) + 1; bMsg(ok ? 'O grupo escapou!' : 'Não deu para fugir!'); if (ok) for (const p of alive('p')) moveTo(p, p.x + 70, p.y, .5); await bwait(ok ? .7 : .8); bMsg(''); if (ok) return endBattle('fuga');
  } else if (a.k === 'hab') {
    const h = a.h; BT.feitos.usados.add(h.id); m.pm -= h.pm; renderBattleHUD(); if (!h.combo) bMsg(h.nome + '!'); u.el = h.el; await ACAO[h.id](u, a.t, h); u.el = null;
    if (u.buf.furia && (h.tipo === 'fis' || h.el && !h.mag) && --u.buf.furiaN <= 0) { delete u.buf.furia; delete u.buf.furiaN; }
    if (!h.combo && IDIOMA.pt($('bMsg')) === h.nome + '!') bMsg('');
  }
  for (const v of BT.units) v.flash = 0;
  await bwait(.25); proximo(vez);
}
const media = l => l.reduce((s, v) => s + v, 0) / l.length;
const chanceFuga = () => clamp(.5 + (media(alive('p').map(u => u.m.vel)) - media(alive('e').map(u => u.m.vel))) * .05 + (BT.fugas || 0) * .15, .25, .95);
// ----- automático: jogadas simples, sem combo, técnicas fortes nem estratégia; contra inimigo forte, pode perder -----
function escolhaAuto(u) {
  const hs = habilidades(u.m), al = alive('p'), ferido = al.slice().sort((a, b) => a.m.pv / a.m.pvMax - b.m.pv / b.m.pvMax)[0], broto = hs.find(h => h.id === 'broto');
  if (broto && u.m.pm >= broto.pm && ferido.m.pv / ferido.m.pvMax < .35) return { k: 'hab', h: broto, t: ferido };
  return { k: 'hab', h: hs[0], t: alive('e').sort((a, b) => a.m.pv - b.m.pv)[0] };
}
async function autoVez(u) {
  BT.state = 'auto'; BT.sel = 0; renderMenu(); await bwait(.35); if (!BT || BT.actor !== u) return;
  if (!BT.auto) { BT.state = 'menu'; BT.menu = 'main'; BT.sel = 0; renderMenu(); return sfx('turn'); }
  doAction(escolhaAuto(u));
}
// Magias da Lira: o corpo inteiro acompanha o cajado, e a magia sai da ponta. Mesmo formato de GOLPES, mas o ângulo é o do cajado em pé (0) para a frente.
const GESTO = {
  lanca: { dur: .7, hit: .52, q: [[0, 0, -10, 0, 2, 0, -3, 0, 6, -15, 0, 0, 0, 0], [.32, -4, -8, -5, 2, 1, -6, 0, -6, -22, -.95, 0, 1, 1], [.52, 5, -7.5, 5, 10, 0, -5, 0, 14, -19, 1.2, 0, 1, 1], [.78, 5, -7.5, 4, 10, 0, -5, 0, 13, -18, 1.1, 0, 0, 1], [1, 0, -10, 0, 2, 0, -3, 0, 6, -15, 0, 0, 0, 0]] }, // recua o corpo e estoca com um passo à frente
  finca: { dur: .95, hit: .52, q: [[0, 0, -10, 0, 2, 0, -3, 0, 6, -15, 0, 0, 0, 0], [.36, 0, -10, -3, 3, 2, -3, 3, 4, -30, .12, 0, 8, 1], [.52, 3, -5.5, 5, 8, 0, -5, 0, 10, -12, 0, 0, 0, 1], [.84, 3, -5.5, 5, 8, 0, -5, 0, 10, -12, 0, 0, 0, 1], [1, 0, -10, 0, 2, 0, -3, 0, 6, -15, 0, 0, 0, 0]] }, // salta, ergue e crava no chão dobrando os joelhos
  ergue: { dur: 1.15, hit: .48, q: [[0, 0, -10, 0, 2, 0, -3, 0, 6, -15, 0, 0, 0, 0], [.24, -1, -6.5, 5, 4, 0, -5, 0, 7, -13, .35, 0, 0, 1], [.48, 0, -10, -4, 3, 1, -3, 2, 3, -31, -.2, 0, 5, 1], [.78, 0, -10, -3, 3, 0, -3, 1, 3, -30, .15, 0, 2, 1], [1, 0, -10, 0, 2, 0, -3, 0, 6, -15, 0, 0, 0, 0]] }, // agacha, junta a luz e ergue o cajado na ponta dos pés
};
const kGesto = u => clamp((BT.time - u.cast.t) / u.cast.dur, 0, 1);
const PONTAS = [[[-13, -26], [18, -24], [-14, -32], [-13, -26]], [[-13, -26], [17, -28], [15, -37], [-13, -26]], [[-13, -26], [-14, -30], [16, -3], [15, -18]]]; // ponta do cajado em cada quadro desenhado
function pontaCajado(u) { if (!u.cast) return [u.x - 6, u.y - 38]; const k = kGesto(u), p = pose('side', u.cast.modo, k, 'lira'), [r, c] = quadroGolpe('lira', u.cast.modo, k), [dx, dy] = PONTAS[r][c]; return [u.x - p[1] - dx, u.y + dy - p[12] * .6]; }
function drawCajado(x, u) { // Lira de corpo inteiro e a luz que cresce na ponta (o grupo olha para a esquerda)
  const c = u.cast.col, k = kGesto(u), hitG = GESTO[u.cast.modo].hit, [px, py] = pontaCajado(u); drawGolpe(x, u.x, u.y, 'side', true, u.cast.modo, k, 'lira', u.flash);
  const f = k < hitG ? k / hitG : Math.max(0, 1 - (k - hitG) / (1 - hitG));
  x.save(); x.globalCompositeOperation = 'lighter'; glow(x, px, py, 8 + 16 * f, c, .8 * f); glow(x, px, py, 4 + 3 * f, '255,255,235', .9 * f);
  for (let i = 0; i < 7; i++) { const a = t0 * 7 + i * .9, d = u.cast.modo === 'ergue' ? 9 + Math.sin(t0 * 5 + i) * 2 : 16 * (1 - Math.min(1, k / hitG)) + 3; glow(x, px + Math.cos(a) * d, py + Math.sin(a) * d * .7, 3, c, .8 * f); }
  x.restore();
}
async function castAnim(u, col, modo = 'ergue', dur = GESTO[modo].dur) {
  u.cast = { modo, col, dur, t: BT.time }; sfx('cast'); for (let i = 0; i < 10; i++) BT.fx.push({ k: 'spark', x: u.x + (Math.random() - .5) * 18, y: u.y - Math.random() * 6, vx: 0, vy: -20 - Math.random() * 20, t: -Math.random() * .3, life: .8, c: col });
  await bwait(dur * GESTO[modo].hit); if (modo === 'finca') { BT.fx.push({ k: 'burst', x: u.x - 8, y: u.y, t: 0, life: .4, c: col }); poeira(u.x - 8, u.y); BT.shake = Math.max(BT.shake, .12); }
}
// ----- inimigos -----
async function enemyAct(u) {
  await bwait(.5);
  if (u.m.foge && (u.vezes = (u.vezes || 0) + 1) > u.m.foge) { bMsg(u.nome + ' fugiu!'); sfx('miss'); await moveTo(u, u.x - 110, u.y, .5); u.alpha = 0; u.ko = u.fugiu = true; await bwait(.4); bMsg(''); return nextTurn(); }
  const antes = new Map(alive('p').map(p => [p, p.m.pv]));
  let targets = alive('p'); if (!targets.length) return nextTurn();
  const tank = targets.find(t => t.buf.provoca);
  let t = targets[(Math.random() * targets.length) | 0]; if (Math.random() < .45) t = targets.slice().sort((a, b) => a.m.pv / a.m.pvMax - b.m.pv / b.m.pvMax)[0];
  const avisa = () => { if (tank && t !== tank) { t = tank; BT.fx.push({ k: 'aura', u: tank, t: 0, life: .5, c: '255,170,80' }); } }, mg = () => t.buf.guard || 1; // o Bram, provocando, recebe o golpe no lugar do outro
  if (u.k === 'guardiao') { if (await vezGuardiao(u, t, avisa, mg, () => t)) return; }
  else if (u.k === 'anciao') await vezAnciao(u, avisa, mg, () => t);
  else if (u.k === 'senhor') await vezSenhor(u, avisa, mg, () => t);
  else if (u.k === 'cabrito' || u.k === 'gelo') { avisa(); const forte = Math.random() < .28; bMsg(u.nome + (forte ? (u.k === 'gelo' ? ' desce os dois punhos!' : ' dá uma cabeçada!') : ' ataca!')); if (forte) BT.fx.push(u.k === 'gelo' ? { k: 'arte', n: 'estacas', x: t.x, y: t.y + 3, w: 70, t: 0, life: .7 } : { k: 'arte', n: 'pedras', x: t.x, y: t.y + 3, w: 64, t: 0, life: .7 }); await meleeAttack(u, t, mg() * (forte ? 1.35 : 1)); }
  else if (u.k === 'aguia' && Math.random() < .5) { avisa(); bMsg(u.nome + ' mergulha!'); await meleeAttack(u, t, mg()); }
  else if (u.k === 'raiz') { avisa(); if (Math.random() < .3) { bMsg(u.nome + ' enlaça com raízes!'); BT.fx.push({ k: 'thorns', x: t.x, y: t.y, t: 0, life: .7 }); sfx('thorn'); await bwait(.4); const { v } = calcDmg(u, t, 'fis', 1.2 * mg()); applyDmg(t, v, false); await bwait(.5); bMsg(''); } else await meleeAttack(u, t, mg()); }
  else if (u.k === 'lobo') { if (!u.uivou && Math.random() < .2) { u.uivou = 1; u.m.atq *= 1.15; bMsg(u.nome + ' uiva e fica mais feroz!'); sfx('rage'); BT.fx.push({ k: 'aura', u, t: 0, life: .8, c: '140,255,120' }); await bwait(.9); bMsg(''); } else { avisa(); bMsg(u.nome + ' morde!'); await meleeAttack(u, t, mg()); } }
  else if (u.k === 'coruja' && Math.random() < .4) { avisa(); await meleeAttack(u, t, mg()); }
  else if (u.k === 'musgo') {
    if (Math.random() < .25) { // esporos em todos
      bMsg(u.nome + ' solta Esporos!'); u.glow = '170,220,120'; await hop(u, 5, .3); u.glow = 0;
      BT.fx.push({ k: 'spores', x: BT.C.x + 60, y: BT.C.y, t: 0, life: 1.1 }); sfx('spore'); await bwait(.5);
      for (const p of alive('p')) { applyDmg(p, Math.max(1, Math.round(brand(3, 6) * (1 + .15 * (u.m.nv - 1)) * (p.buf.guard || 1))), false); await bwait(.06); }
      await bwait(.5); bMsg('');
    } else { avisa(); await meleeAttack(u, t, mg()); }
  } else if (u.k === 'besouro') {
    avisa();
    if (Math.random() < .3) { bMsg(u.nome + ' se fecha na casca!'); u.buf.def = 1; sfx('guard'); BT.fx.push({ k: 'shield', u, t: 0, life: .8, c: '190,160,240' }); await bwait(.7); bMsg(''); }
    else { bMsg(u.nome + ' dá uma chifrada!'); await meleeAttack(u, t, .9 * mg()); }
  } else {
    avisa();
    bMsg(u.nome + (u.k === 'coruja' ? ' solta um Clarão!' : u.k === 'aguia' ? ' bate as asas: Rajada Gelada!' : ' lança Chama Fria!')); u.glow = '150,240,255'; await hop(u, 4, .25);
    const luz = u.k === 'coruja' ? 'clarao' : u.k === 'aguia' ? 'vento' : 0;
    BT.fx.push(luz ? { k: 'arte', n: luz, x: t.x, y: t.y - 14, w: 66, t: 0, life: .7 } : { k: 'orb', x0: u.x, y0: u.y - 22, x1: t.x, y1: t.y - 16, t: 0, life: .5 }); sfx('fire'); await bwait(.5); u.glow = 0;
    if (Math.random() < chanceDefletir(t)) await deflete(u, t); else { const { v } = calcDmg(u, t, 'mag', mg()); applyDmg(t, v, false); if (!luz) BT.fx.push({ k: 'arte', n: 'chama', x: t.x, y: t.y - 14, w: 50, t: .15, life: .5 }); }
    await bwait(.5); bMsg('');
  }
  if (u.m.toque && !BT.first) for (const p of alive('p')) if (p.m.pv < antes.get(p) && Math.random() < u.m.toque[1]) { poeEstado(p, u.m.toque[0]); await bwait(.35); }
  for (const v of BT.units) v.flash = 0;
  nextTurn();
}
// ----- chefe da Rota 1: Guardião de Musgo -----
const GUARDA = [2532, 494]; // onde ele dorme, na frente da ponte
async function anima(u, k, ate, s) { const de = u[k] || 0, n = Math.max(1, Math.round(s / .016)); for (let i = 1; i <= n; i++) { const q = i / n; u[k] = de + (ate - de) * q * q * (3 - 2 * q); await bwait(s / n); } }
async function acordaGuardiao(u) {
  await bwait(.7); BT.shake = .5; sfx('quake'); poeira(u.x, u.y); await anima(u, 'mont', 0, .9); bMsg('O Guardião de Musgo acordou!'); BT.shake = .3; BT.fx.push({ k: 'rugido', u: { x: u.x - 6, y: u.y - 26 }, t: 0, life: .8 }); sfx('rage'); await bwait(.9);
  await anima(u, 'ergue', .6, .3); const n = 34, x0 = u.x, y0 = u.y; for (let i = 1; i <= n; i++) { const q = i / n; u.x = x0 + (u.hx - x0) * q; u.y = y0 + (u.hy - y0) * q; u.lift = Math.sin(Math.PI * q) * 74; await bwait(.6 / n); } // salta por cima do grupo e cai do outro lado
  u.lift = 0; u.ergue = 0; batida(u.x, u.y); await bwait(.8);
}
function batida(x, y) { impacto(x, y, 'side', false); BT.fx.push({ k: 'wave', x, y, t: 0, life: .7 }); poeira(x, y); BT.shake = .6; sfx('slam'); sfx('quake'); }
// devolve true se a luta já seguiu por conta própria
async function vezGuardiao(u, t0_, avisa, mg, alvo) {
  const meia = u.m.pv < u.m.pvMax * .5;
  if (meia && !u.furioso) { // metade da vida: fica mais forte e chama ajuda
    u.furioso = 1; u.m.atq *= 1.12; u.carga = 0; await anima(u, 'ergue', 1, .4); bMsg('A runa do Guardião arde! Dois Fogos-fátuos atendem o chamado!'); sfx('rage'); BT.shake = .4;
    ['A', 'B'].forEach((l, i) => { const e = criaInimigo('fogo', 2), x = BT.C.x - 46 + i * 4, y = BT.C.y + (i ? 40 : -32); BT.units.push({ side: 'e', k: 'fogo', id: 'fogo' + l, nome: 'Fogo-fátuo ' + l, m: e, x, y, hx: x, hy: y, emerge: 0, lift: 0, flash: 0, ph: i * 3, buf: {}, next: u.next + 4 + i * 5, alpha: 1 }); });
    await bwait(1.2); await anima(u, 'ergue', 0, .3); bMsg(''); return;
  }
  const r = Math.random();
  if (u.carga) { // golpe anunciado na vez anterior
    u.carga = 0; avisa(); t0_ = alvo(); bMsg('Punho da Montanha!'); await socoGuardiao(u, t0_, 1.75 * mg(), true);
  } else if (r < .3 && !u.ultima) {
    u.carga = 1; u.ultima = 1; bMsg('O Guardião ergue os braços. Vem um golpe forte: defenda-se!'); sfx('rage'); await anima(u, 'ergue', 1, .5); await bwait(1.1); bMsg(''); return;
  } else if (r < .52) {
    bMsg('Tremor!'); await anima(u, 'ergue', 1, .35); await hop(u, 14, .3); u.ergue = 0; u.soco = .8; batida(u.x + 14, u.y); await bwait(.15);
    for (const p of alive('p')) { const { v } = calcDmg(u, p, 'fis', .55 * (p.buf.guard || 1)); applyDmg(p, v, false); await bwait(.08); } await bwait(.4); u.soco = 0;
  } else if (meia && r < .7 && (u.curas || 0) < 2) {
    u.curas = (u.curas || 0) + 1; bMsg('Musgo Vivo: o Guardião fecha as rachaduras!'); BT.fx.push({ k: 'aura', u, t: 0, life: 1, c: '130,240,110' }); await bwait(.5); heal(u, Math.round(u.m.pvMax * .08)); await bwait(.6);
  } else { avisa(); t0_ = alvo(); bMsg('Soco de Pedra!'); await socoGuardiao(u, t0_, .9 * mg(), false); }
  u.ultima = 0; bMsg('');
}
async function socoGuardiao(u, t, mult, forte) {
  const [bx, by] = [u.hx, u.hy]; await moveTo(u, t.x - 46, t.y + 1, .4); if (!forte) await anima(u, 'soco', -.5, .16);
  if (forte) { await hop(u, 20, .3); u.ergue = 0; u.soco = .8; batida(t.x - 8, t.y); } else await anima(u, 'soco', 1, .1);
  if (!forte && Math.random() < chanceDefletir(t)) await deflete(u, t); else { slash(t, '200,255,180', forte); const { v, crit } = calcDmg(u, t, 'fis', mult); applyDmg(t, v, crit); }
  await bwait(.3); await anima(u, 'soco', 0, .15); await moveTo(u, bx, by, .4);
}
// Folhas do Gemini (sprites_arte/ini_*.png): 4 linhas (parado, ataque, dano, derrota) de 4 quadros, virados para o grupo
const INI = { musgo: [64, 56, 50], guardiao: [112, 100, 92], besouro: [64, 56, 50], fogo: [96, 56, 50], raiz: [64, 56, 50], coruja: [96, 64, 54], lobo: [96, 64, 56], anciao: [128, 104, 96], cabrito: [80, 64, 56], aguia: [112, 72, 62], gelo: [80, 72, 64], senhor: [128, 104, 96] }; // largura, altura e linha do chão
function quadroIni(x, k, row, col, X, Y, esc = 1) { const im = IMG['ini_' + k], [w, h, base] = INI[k]; if (im) x.drawImage(im, col * w, row * h, w, h, X - w / 2 * esc, Y - base * esc, w * esc, h * esc); }
function desenhaGuardiao(x, X, Y, o = {}) {
  const m = o.mont || 0, e = o.ergue || 0, so = o.soco || 0, eg = o.furioso ? '255,150,70' : '120,255,215';
  if (!o.icone) soft(x, X, Y + 1, 34 - 6 * m, 6, .6);
  Y -= o.lift || 0;
  let row = 0, col = ((t0 * 2.2) | 0) % 4;
  if (m > .2) { row = 3; col = m > .75 ? 3 : m > .5 ? 2 : 1; } // dormindo, acordando ou desmoronando
  else if (o.flash > 0) { row = 2; col = Math.min(3, ((1 - o.flash) * 4) | 0); }
  else if (so > .4) { row = 1; col = 2; }
  else if (e > .1 || so < -.1) { row = 1; col = e > .6 ? 1 : 0; }
  if (o.icone) { row = 0; col = 0; }
  quadroIni(x, 'guardiao', row, col, X, Y, o.icone ? .46 : 1);
  if (o.icone || m > .2) return;
  x.save(); x.globalCompositeOperation = 'lighter';
  if (o.furioso) glow(x, X, Y - 46, 22, eg, .45 + .2 * Math.sin(t0 * 5)); // a runa arde
  if (e > .5) for (const d of [-22, 22]) glow(x, X + d, Y - 74, 18, eg, (e - .4) * (.5 + .25 * Math.sin(t0 * 9)));
  x.restore();
}
// ----- fim -----
function ganhaExp(gain, ups = []) { // batalhas e missões passam por aqui; devolve os golpes que se abriram
  const novos = []; for (const m of PARTY) { m.exp += gain; while (m.exp >= m.expNext) { m.exp -= m.expNext; m.nv++; m.expNext = xpNivel(m.nv); m.pvMax += m.id === 'bram' ? 7 : 5; m.pmMax += m.id === 'lira' ? 4 : 2; m.atq += 1; m.mag += m.id === 'lira' ? 2 : 1; m.def += 1; m.pv = m.pvMax; m.pm = m.pmMax; ups.push(m.nome); novos.push(...novidades(m)); } } return novos;
}
async function victory() {
  BT.state = 'end'; renderMenu(); bMsg('Vitória!'); sfx('win'); BT.vitoria = BT.time;
  for (const u of alive('p')) hop(u, 8, .35);
  await espera(1.2);
  const dobro = flags.xp?.n > 0 ? flags.xp.x : 1, F = BT.feitos, ups = [], premio = [];
  if (!BT.first && !BT.chefe) {
    if (BT.n0 > 1) premio.push([`Bando de ${BT.n0}`, [0, 0, 10, 25, 45][BT.n0]]);
    if (F.fraco) premio.push(['Ponto fraco', 15]); if (!F.caiu) premio.push(['Ninguém caiu', 10]); if (F.usados.size >= 4) premio.push(['Luta variada', 10]);
    if (flags.ritmo) premio.push(['Sequência', Math.min(5, flags.ritmo) * 5]); flags.ritmo = (flags.ritmo || 0) + 1;
  }
  const gain = Math.round(BT.units.filter(u => u.side === 'e' && !u.fugiu).reduce((s, u) => s + u.m.exp, 0) * (1 + premio.reduce((s, p) => s + p[1], 0) / 100)) * dobro;
  if (dobro > 1) flags.xp.n--;
  for (const m of PARTY) { if (m.pv <= 0) m.pv = 1; m.pv = Math.min(m.pvMax, m.pv + Math.round(m.pvMax * .3)); m.pm = Math.min(m.pmMax, m.pm + Math.round(m.pmMax * .4)); } const novos = ganhaExp(gain, ups);
  updParty(); renderBattleHUD();
  const exp = `+${gain} EXP` + (dobro > 1 ? ` (x${dobro}, faltam ${flags.xp.n})` : '');
  if (ups.length) mostraNivel(exp, PARTY.filter(m => ups.includes(m.nome))); else bMsg(exp); if (gain && premio.length) { const l = no('small', 'premio'); for (const [a, b] of premio) { const i = no('span'); i.append(no('span', '', a), ` +${b}%`); l.append(i); } $('bMsg').append(l); }
  if (ups.length) { sfx('lvl'); for (const u of alive('p')) if (ups.includes(u.nome)) BT.fx.push({ k: 'arte', n: 'nivel', x: u.x, y: u.y + 3, w: 72, t: 0, life: 1.6 }); }
  await espera(2.0); for (const t of novos) { bMsg(t); sfx('ok'); await espera(1.7); }
  const got = rollDrops(), lst = Object.entries(got).map(([k, n]) => `${MATS[k]} x${n}`);
  if (lst.length) { bMsg('Itens: ' + lst.join(', ') + ' → mochila'); sfx('ok'); for (const u of BT.units) if (u.side === 'e') for (let i = 0; i < 6; i++) BT.fx.push({ k: 'spark', x: u.x + (Math.random() - .5) * 14, y: u.y - 4, vx: 0, vy: -24 - Math.random() * 16, t: -Math.random() * .3, life: .9, c: '255,220,120' }); await espera(2.0); }
  endBattle(true);
}
// mensagens do fim da luta: apertar ou tocar passa para a próxima
async function espera(s) { const B = BT; B.pula = 0; await bwait(.25); for (let f = B.time + s - .25; B.time < f && !B.pula;) await bwait(.05); }
async function defeat() { flags.ritmo = 0; BT.state = 'end'; renderMenu(); bMsg('O grupo desmaiou...'); await bwait(1.8); endBattle(false); }
// a derrota ensina: contra um chefe, o grupo comenta o que faltou
function falaDerrota(chefe) {
  const mata = !!AREAS[P.room], sabe = chefe && Object.values(HAB).flat().some(h => h.el === ENEMY[chefe].fraco && flags.lic?.[h.id]);
  const abre = { s: 'nar', t: mata ? 'Kael acorda no começo da trilha, com Lira abanando o rosto dele com uma folha de samambaia.' : 'Kael acorda na beira da estrada, com Lira abanando o rosto dele com uma folha de repolho.' };
  if (!chefe) return [abre, { s: 'lira', e: 'triste', t: 'Da próxima vez a gente se cura antes de ficar no vermelho, tá?' }, { s: 'bram', e: 'neutro', t: 'Eu deixei eles ganharem. Estratégia.' }];
  const dica = sabe ? 'A gente já sabe o golpe certo. Falta ficar mais forte e levar poções.' : { fogo: 'Musgo tem medo de fogo. Com essência e madeira, acho que a gente aprende um golpe desses.', luz: flags.ocoMata ? 'O oco antigo mostrou um golpe de luz. Falta juntar casca, seiva e moedas para aprender.' : 'As nossas pancadas quase não atravessam a névoa em volta dele. Precisamos de luz. Dizem que há um oco antigo aqui na floresta.', raio: flags.cavernaMonte ? 'A caverna mostrou um golpe de raio. Falta juntar os materiais para aprender.' : 'A pele dele é pura rocha. Só um raio abriria caminho. Ouvi falar de uma caverna nesta montanha.' }[ENEMY[chefe].fraco];
  return [abre, { s: 'lira', e: 'triste', t: dica }, { s: 'bram', e: 'neutro', t: 'Então a gente treina no capim, faz umas peças no Elias e volta. Ele que espere.' }];
}
function endBattle(won) {
  const first = BT.first, chefe = BT.chefe; BT = null; $('bA').querySelector('small').textContent = 'Falar'; $('bB').querySelector('small').textContent = alwaysRun ? 'Andar' : 'Correr'; for (const c of [...TG, ...TG_MATA, ...TG_MONTE]) c.flat = 0; /* o capim volta inteiro, para continuar valendo a pena procurar itens nele */ $('bhud').classList.remove('on'); document.body.classList.remove('battle'); bMsg(''); $('bDual').classList.remove('on');
  if (!won) { for (const m of PARTY) { m.pv = m.pvMax; m.pm = m.pmMax; } updParty(); if (AREAS[P.room]) [P.x, P.y] = AREAS[P.room].volta; else { P.x = VILLW + 60; P.y = 478; } joinParty(); mode = 'play'; return startDialog(falaDerrota(chefe)); }
  mode = 'play'; espalha();
  if (won === 'fuga') return;
  flags.wins = (flags.wins || 0) + 1; 
  if (chefe) return chefe === 'anciao' ? fimAnciao() : chefe === 'senhor' ? fimSenhor() : fimGuardiao();
  if (flags.trio && !flags.arco1) { flags.arco1 = 1; quandoLivre(700, () => startDialog([{ s: 'nar', t: 'Depois da luta, Lira fica para trás, olhando o capim se mexer.' }, { s: 'kael', e: 'neutro', t: 'Lira? Que foi?' }, { s: 'lira', e: 'triste', t: 'Nada. Achei que tinha ouvido uma coisa. Deve ser o sino da praça.' }, { s: 'nar', t: 'A praça de Aurélia não tem sino.' }, { s: 'bram', e: 'alegre', t: 'Lutar dá uma fome danada. Alguém trouxe lanche? Ninguém? Que grupo mal organizado.' }])); }
  if (!first) autoSalva();
  if (first) { flags.treino = 1; arrumaMundo(); startDialog([{ s: 'bram', e: 'alegre', t: 'HA! Viram só? Esse capim nunca mais vai mexer com a gente!' }, { s: 'lira', e: 'alegre', t: 'E olha que o Kael e eu ainda temos a Lâmina de Seiva para mostrar.' }, { s: 'kael', e: 'alegre', t: 'A gente faz um bom time. Mais uma rodada no capim?' }, { s: 'lira', e: 'piscando', t: 'Só se o Bram prometer não pisar nas minhas flores.' }, { s: 'bram', e: 'surpreso', t: 'Ei, tem um homem parado ali na estrada, do lado de uma carroça torta.' }, { do: () => setTimeout(autoSalva, 60) }]); }
}
// ----- HUD e menu -----
const poe = (id, h) => { const e = $(id); if (e._h !== h) e.innerHTML = e._h = h; }; // só mexe na página quando algo mudou
function renderBattleHUD() {
  if (!BT) return;
  poe('bEn', BT.units.filter(u => u.side === 'e').map(u => `<div class="en${u.ko ? ' ko' : ''}${u.m.brilho || u.k === 'guardiao' || u.k === 'anciao' || u.k === 'senhor' ? ' bri' : ''}${BT.actor === u ? ' on' : ''}"><span>${u.nome} <small>Nv ${u.m.nv}</small>${marcas(u)}</span><div class="bar"><i style="width:${100 * u.m.pv / u.m.pvMax}%"></i></div></div>`).join(''));
  poe('bOrd', '<small>Ordem</small>' + [...(BT.actor && !BT.actor.ko ? [BT.actor] : []), ...turnOrder(6)].slice(0, 6).map((u, i) => `<img class="${i === 0 ? 'on' : ''}" src="${u.side === 'p' ? portraitSrc(u.id, 'neutro') : enemyIcon(u.k)}"${u.m.cor ? ` style="filter:sepia(1) saturate(3.5) hue-rotate(${matiz(u.m.cor) - 40}deg)"` : ''}>`).join('<b>▸</b>'));
  poe('bParty', '<div class="hd"><span>Grupo</span><span>PV</span><span>PM</span></div>' + BT.units.filter(u => u.side === 'p').map(u => { const m = u.m; return `<div class="pr${BT.actor === u ? ' on' : ''}${u.ko ? ' ko' : ''}"><img src="${portraitSrc(u.id, u.ko ? 'triste' : m.pv / m.pvMax < .35 ? 'ferido' : 'neutro')}"><b>${m.nome}</b><span>${m.pv}/${m.pvMax}<div class="bar" style="background:linear-gradient(90deg,${m.pv / m.pvMax < .3 ? '#e0604a' : '#7bc46a'} ${100 * m.pv / m.pvMax}%,#0a1616 0)"></i></div></span><span>${m.pm}/${m.pmMax}<div class="bar" style="background:linear-gradient(90deg,#5aa0d8 ${100 * m.pm / m.pmMax}%,#0a1616 0)"></i></div></span><span class="efs">${marcas(u)}</span></div>`; }).join(''));
  const a = BT.actor && BT.actor.side === 'p' ? BT.actor : BT.units.find(u => u.id === 'kael');
  { const f = portraitSrc(a.id, a.m.pv / a.m.pvMax < .35 ? 'ferido' : 'neutro'), im = $('bPimg'); if (im._f !== f) im.src = im._f = f; } $('bPnm').textContent = a.m.nome; $('bPcl').textContent = `Nv ${a.m.nv} · ${a.m.cls}`;
  $('bPst').textContent = BT.actor && BT.actor.side === 'p' ? 'Sua vez' : BT.actor ? 'Vez de ' + BT.actor.nome : '';
}
const matiz = c => { const [r, g0, b] = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)), M = Math.max(r, g0, b), d = M - Math.min(r, g0, b) || 1; return Math.round(60 * (M === r ? (g0 - b) / d + 6 : M === g0 ? (b - r) / d + 2 : (r - g0) / d + 4)) % 360; };
let ENICON = {};
function enemyIcon(k) {
  if (['musgo', 'besouro', 'fogo', 'guardiao', 'raiz', 'coruja', 'lobo', 'anciao', 'cabrito', 'aguia', 'gelo', 'senhor'].includes(k)) return 'retratos/ini_' + k + '.webp'; // desenhados (ferramentas/retratos.py)
  if (ENICON[k]) return ENICON[k];
  const [c, x] = mk(32, 32); x.fillStyle = '#20302e'; x.fillRect(0, 0, 32, 32); const u = { k, x: 16, y: 30, lift: 0, flash: 0, ph: 0, alpha: 1, m: {} };
  x.save(); x.translate(0, k === 'fogo' ? 8 : 4); drawEnemy(x, u, true); x.restore(); return ENICON[k] = c.toDataURL();
}
// quanto a habilidade causa ou cura agora, contra um alvo ou contra todos os que estão de pé
const faixa = l => { const a = Math.max(1, Math.round(Math.min(...l) * .9)), b = Math.max(1, Math.round(Math.max(...l) * 1.1)); return a === b ? `${a}` : `${a} a ${b}`; };
function quanto(u, h, t) {
  if (h.tipo === 'cura') return h.id === 'despertar' ? `volta com ${Math.round(h.f * 100)}% do PV` : `${Math.round(baseCura(u, h.f) * .92)} a ${Math.round(baseCura(u, h.f) * 1.08)} PV`;
  if (h.tipo === 'prot') return `${Math.round((1 - h.f) * 100)}% menos dano`; if (h.tipo === 'ref') return `+${Math.round((h.f - 1) * 100)}% de ataque`;
  const k = h.tipo === 'dupla' ? BT.units.find(v => v.id === 'kael') : u; const antes = k.el; k.el = h.el; const al = (t ? [t] : alive('e')).filter(e => !(CHAO.has(h.id) && e.m.voa)), r = al.length ? faixa(al.map(e => baseDmg(k, e, h.tipo === 'nat' || h.mag ? 'mag' : 'fis', h.f))) : 'erra quem voa'; k.el = antes; return r;
}
function detalhe(u, h, t) {
  if (h.item) { const o = INFO[h.item], U = o.usa, al = U.el && (t ? [t] : alive('e')); return `<p>${o.ef}</p><dl>${[al && ['Dano', faixa(al.map(e => danoItem(U, e))), 't-' + U.el], ['Custo', `1 item (tem ${o.tem()})`], ['Alvo', t ? t.nome : ALVOS[U.alvo]]].filter(Boolean).map(([a, b, k]) => `<div><dt>${a}</dt><dd class="${k || ''}">${b}</dd></div>`).join('')}</dl>`; }
  const c = [['Tipo', TIPOS[h.tipo], h.tipo], [h.tipo === 'cura' ? 'Cura' : ['prot', 'ref'].includes(h.tipo) ? 'Efeito' : 'Dano', quanto(u, h, t)], ['Custo', !h.pm ? 'Grátis' : h.tipo === 'dupla' ? `${h.pm} PM de cada` : `${h.pm} PM (dá ${Math.floor(u.m.pm / h.pm)}x)`], ['Alvo', t ? t.nome : ALVOS[h.alvo]]];
  return `<p>${h.desc.replace('%p', Math.round((1 - h.f) * 100) + '%')}</p><dl>${c.map(([a, b, k]) => `<div><dt>${a}</dt><dd class="${k ? 't-' + k : ''}">${b}</dd></div>`).join('')}</dl>${CHAO.has(h.id) ? '<em>Corre pelo chão: não acerta quem voa.</em>' : ''}${h.id === 'salto' || h.id === 'pisao' ? '<em>Pode atordoar.</em>' : h.id === 'espinhos' ? '<em>Pode deixar lento.</em>' : ''}${h.el ? `<em>Forte contra ${ELEM[h.el].onde}</em>` : ''}${h.prox ? `<em>No Nv ${h.prox[0]}, vira ${h.prox[1]}</em>` : ''}`;
}
const volta = (menu, sel) => ({ t: '‹ Voltar', back: 1, desc: menu === 'main' ? 'Volta para Atacar, Itens, Defender, Automático e Fugir.' : menu === 'itens' ? 'Volta para a lista de itens.' : 'Volta para a lista de ataques.', a: () => { BT.menu = menu; BT.sel = sel; BT.tlist = null; renderMenu(); } });
function menuItems() {
  const u = BT.actor; if (!u || BT.state === 'end' || BT.state === 'intro') return [];
  if (BT.auto) return [{ t: 'Parar automático', back: 1, desc: 'O grupo luta sozinho, com golpes simples. Pare quando quiser para voltar a comandar.', a: () => { BT.auto = 0; renderMenu(); } }];
  if (BT.state !== 'menu') return [];
  const nIt = ITENS_BAT.reduce((s, k) => s + INFO[k].tem(), 0);
  if (BT.menu === 'main') return [
    { t: 'Atacar', desc: 'Escolha um golpe, uma magia ou uma cura.', a: () => { BT.menu = 'hab'; BT.sel = 0; renderMenu(); } },
    { t: 'Itens', custo: `x${nIt}`, off: !nIt, desc: 'Curas, reforços e bombas da mochila. Usar um gasta a vez.', a: () => nIt ? (BT.menu = 'itens', BT.sel = 0, BT.pag = 0, renderMenu()) : bMsgFlash('A mochila não tem itens para a luta.') },
    { t: 'Defender', desc: u.id === 'bram' ? 'Bram chama os ataques para si e leva só metade do dano. Recupera 2 PM.' : u.id === 'kael' && EQ.kael.escudo ? 'Kael ergue o escudo: metade do dano e 25% de chance de defletir. Recupera 2 PM.' : 'Leva só metade do dano até a próxima vez e recupera 2 PM.', a: () => doAction({ k: 'defender' }) },
    { t: 'Automático', desc: 'O grupo luta sozinho, com golpes simples. Contra inimigos fortes, pode perder.', a: () => { BT.auto = 1; autoVez(u); } },
    { t: 'Fugir', desc: BT.first ? 'Não dá para fugir do treino.' : `Chance de escapar: ${Math.round(chanceFuga() * 100)}%. Se falhar, perde a vez.`, off: BT.first, a: () => BT.first ? bMsgFlash('É treino! Ninguém foge do treino.') : doAction({ k: 'fugir' }) }];
  if (BT.menu === 'hab') {
    const caidos = BT.units.filter(v => v.side === 'p' && v.ko), l = habilidades(u.m), parc = DUPLA.quem.includes(u.id) && BT.units.find(v => v.id === DUPLA.quem.find(q => q !== u.id));
    const its = l.map((h, i) => {
      const falta = u.m.pm < h.pm ? 'PM insuficiente.' : h.id === 'guarda' && !EQ.kael.escudo ? 'Kael está sem escudo.' : h.id === 'despertar' && !caidos.length ? 'Ninguém está desmaiado.' : h === DUPLA && parc.ko ? `${parc.nome} precisa estar de pé.` : h === DUPLA && parc.m.pm < h.pm ? `${parc.nome} está sem PM.` : '', vai = t => doAction({ k: 'hab', h, t });
      return { t: h.nome, tipo: h.tipo, custo: h.pm ? `${h.pm} PM` : 'Grátis', off: !!falta, h, a: () => falta ? bMsgFlash(falta) : ['inimigo', 'aliado', 'caido'].includes(h.alvo) ? pickTarget(h, vai, i) : vai() };
    });
    return [...its, volta('main', 0)];
  }
  if (BT.menu === 'itens') { // seis por página, para caber no quadro
    const l = ITENS_BAT.filter(k => INFO[k].tem() > 0), pags = Math.ceil(l.length / 6), p = BT.pag % Math.max(1, pags), caidos = BT.units.some(v => v.side === 'p' && v.ko);
    const its = l.slice(p * 6, p * 6 + 6).map((k, i) => { const o = INFO[k], U = o.usa, h = { item: k, nome: o.nome, tipo: U.el || (U.pv || U.pm || U.volta ? 'cura' : 'ref'), alvo: U.alvo, pm: 0 }, falta = U.volta && !caidos ? 'Ninguém está desmaiado.' : U.fuga && (BT.chefe || BT.first) ? 'Não dá para fugir desta luta.' : '', vai = t => doAction({ k: 'item', item: k, t });
      return { t: o.nome, tipo: h.tipo, custo: `x${o.tem()}`, off: !!falta, h, a: () => falta ? bMsgFlash(falta) : ['inimigo', 'aliado', 'caido'].includes(U.alvo) ? pickTarget(h, vai, i, 'itens') : vai() }; });
    return [...its, ...(pags > 1 ? [{ t: `Mais itens (${p + 1}/${pags})`, desc: 'Mostra os outros itens da mochila.', a: () => { BT.pag = p + 1; BT.sel = 0; renderMenu(); } }] : []), volta('main', 1)];
  }
  if (BT.menu === 'alvo') return [...BT.tlist.map(t => ({ t: t.nome, h: BT.th, alvo: t, custo: BT.th.item && INFO[BT.th.item].usa.pm ? `${t.m.pm}/${t.m.pmMax} PM` : `${t.m.pv}/${t.m.pvMax} PV`, a: () => { const cb = BT.tcb; BT.tlist = null; cb(t); } })), volta(BT.tmenu, BT.tsel)];
  return [];
}
const ITENS_BAT = ['erva', 'pocao', 'elixir', 'tonico', 'cogumelo', 'aurora', 'amora', 'espeto', 'mirtilo', 'azulina', 'unguento', 'brasa', 'polume', 'trovao', 'teia', 'fumaca']; // o que dá para usar na batalha
function pickTarget(h, cb, sel, menu = 'hab') { BT.tmenu = menu; BT.tlist = h.alvo === 'inimigo' ? alive('e') : BT.units.filter(u => u.side === 'p' && !!u.ko === (h.alvo === 'caido')); BT.th = h; BT.tsel = sel; BT.tcb = cb; BT.menu = 'alvo'; BT.sel = 0; renderMenu(); }
// os golpes sem arte própria saem de uma folha só, na ordem abaixo
const NOVOS = 'salto furia despertar brasa chama malho alvorada clarao rugido trovao relampago marreta'.split(' '), MEDALHOES = {};
const FOLHA_HAB = Object.assign(new Image(), { src: 'ui/hab_novos.png' });
function medalhao(id) { const i = NOVOS.indexOf(id); if (i < 0 || !FOLHA_HAB.naturalWidth) return ''; if (!MEDALHOES[id]) { const c = document.createElement('canvas'), w = FOLHA_HAB.naturalWidth / 4, h = FOLHA_HAB.naturalHeight / 3; c.width = c.height = 128; c.getContext('2d').drawImage(FOLHA_HAB, i % 4 * w, (i / 4 | 0) * h, w, h, 0, 0, 128, 128); MEDALHOES[id] = c.toDataURL(); } return MEDALHOES[id]; }
function renderMenu() {
  const la = $('bA').querySelector('small'), lb = $('bB').querySelector('small'); if (BT) { la.textContent = 'OK'; lb.textContent = BT.auto ? 'Parar' : 'Voltar'; }
  const items = BT ? menuItems() : [], el = $('bMenu');
  // medalhão da habilidade (ou o ícone do item) ao lado do nome
  const HABS = 'corte firme guarda seiva semente espinhos broto orvalho machado pisao provocar fugir'.split(' '), dono = BT?.actor?.id;
  const figura = it => { const id = it.h && !it.alvo ? (it.h === DUPLA ? 'seiva' : it.h.id) : { Atacar: { lira: 'semente', bram: 'machado' }[dono] || 'corte', Defender: { lira: 'orvalho', bram: 'provocar' }[dono] || 'guarda', Fugir: 'fugir' }[it.t];
    return it.h?.item && !it.alvo ? icone(it.h.item) : medalhao(id) || (HABS.includes(id) ? `ui/hab_${id}.png` : ''); };
  const principal = !!BT && BT.menu === 'main' && !BT.auto; // no menu principal a quantidade vai junto do nome, na mesma linha de base
  el.innerHTML = items.map((it, i) => `<button class="${figura(it) ? 'fig ' : ''}${i === BT.sel ? 'on' : ''}${it.off ? ' off' : ''}${it.back ? ' bk' : ''}" data-i="${i}" data-ic="${figura(it) ? '' : { Atacar: 'espada', Defender: 'escudo', 'Automático': 'brilho', Fugir: 'bota', Itens: 'pocao' }[it.t] || ''}">${figura(it) ? `<img class="hi" src="${figura(it)}" alt="">` : ''}<span>${it.tipo ? `<i class="t-${it.tipo}"></i>` : ''}${it.t}${it.custo && principal ? ` <em>${it.custo}</em>` : ''}</span>${it.custo && !principal ? `<em>${it.custo}</em>` : ''}</button>`).join('');
  el.classList.toggle('one', !!BT && (BT.menu !== 'main' || !!BT.auto)); $('bAct').classList.toggle('lista', items.length > 0 && !!BT && BT.menu !== 'main' && !BT.auto);
  cabeNoBotao(el);
  const cur = items[BT ? BT.sel : 0], d = $('bDesc'); if (cur && cur.h) d.innerHTML = detalhe(BT.actor, cur.h, cur.alvo); else d.textContent = cur && cur.desc || '';
  if (BT && BT.state !== 'anim') $('bDual').classList.remove('on');
}
$('bMenu').addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b || !BT) return; e.preventDefault(); e.stopPropagation();
  const i = +b.dataset.i; const it = menuItems()[i]; if (!it) return; if (BT.auto) return battleB(); const ja = BT.sel === i; BT.sel = i; renderMenu(); if (it.h && !it.alvo && !ja && !KB) return sfx('tick'); battleA(); // no toque, o 1º toque mostra a descrição e o 2º usa
});
// nome que não cabe encolhe até caber: a fonte do celular pode sair maior que a do teste
function cabeNoBotao(el) {
  for (const s of el.querySelectorAll('button span')) {
    s.style.fontSize = ''; let px = parseFloat(getComputedStyle(s).fontSize);
    while (s.clientWidth && s.scrollWidth > s.clientWidth + .5 && px > 7) { px -= .5; s.style.fontSize = px + 'px'; }
  }
}
addEventListener('resize', () => cabeNoBotao($('bMenu')));
function battleSel(d) { const n = menuItems().length; if (!n) return; BT.sel = (BT.sel + d + n) % n; renderMenu(); sfx('tick'); }
function fxCombo(t, n) { BT.fx.push({ k: 'num', x: t.x + 14, y: t.y - 44, txt: n + ' golpes!', col: n === 3 ? '#ffd860' : '#ffe8c0', sub: '', t: 0, life: .9 }); }
function battleA() {
  if (BT && BT.state === 'end') { BT.pula = 1; return; }
  if (BT && BT.comboWin) { if (BT.comboWin.t > .04) BT.comboWin.ok = 1; return; } if (BT && BT.auto) return; const it = menuItems()[BT.sel]; if (it) { sfx('ok'); it.a(); } }
function battleB() { const it = menuItems().find(i => i.back); if (it) { sfx('ok'); it.a(); } }
function battleKey(e) {
  if (!BT) return false;
  const c = e.code;
  if (['ArrowUp', 'KeyW'].includes(c)) { battleSel(BT.menu === 'main' ? -2 : -1); return true; }
  if (['ArrowDown', 'KeyS'].includes(c)) { battleSel(BT.menu === 'main' ? 2 : 1); return true; }
  if (['ArrowLeft', 'KeyA'].includes(c)) { battleSel(-1); return true; }
  if (['ArrowRight', 'KeyD'].includes(c)) { battleSel(1); return true; }
  if (['Space', 'Enter', 'KeyE', 'KeyZ'].includes(c)) { if (!e.repeat) battleA(); return true; }
  if (['KeyX', 'Backspace', 'ShiftLeft', 'ShiftRight'].includes(c)) { battleB(); return true; }
  return false;
}
let stickLatch = 0;
function tickBattle(dt) {
  vigia(dt);
  BT.time += dt; if (BT.comboWin) { BT.comboWin.t += dt; if (CONF.combo === 'auto' && BT.comboWin.t > .2) BT.comboWin.ok = 1; }
  for (let i = BT.waits.length - 1; i >= 0; i--) if (BT.time >= BT.waits[i].t) { const w = BT.waits[i]; BT.waits.splice(i, 1); w.res(); }
  for (const u of BT.units) { u.flash = Math.max(0, u.flash - dt * 3); if (u.shake) u.shake = Math.max(0, u.shake - dt); if (u.dying) { u.queda = (u.queda || 0) + dt; if (!IMG['ini_' + u.k] || u.queda > .9) u.alpha = Math.max(0, u.alpha - dt * (u.k === 'guardiao' ? .7 : 1.6)); } if (u.emerge < 1) u.emerge = Math.min(1, (u.emerge || 0) + dt * 1.6); }
  BT.shake = Math.max(0, BT.shake - dt); BT.flash = Math.max(0, BT.flash - dt * 2.2);
  for (const f of BT.fx) { f.t += dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.k === 'dust') f.vy += 80 * dt; } }
  for (let i = BT.fx.length - 1; i >= 0; i--) if (BT.fx[i].t > BT.fx[i].life) BT.fx.splice(i, 1);
  const sy = stick.y, sx = stick.x; if (Math.abs(sy) > .6 || Math.abs(sx) > .6) { if (!stickLatch) { stickLatch = 1; if (Math.abs(sy) > Math.abs(sx)) battleSel(sy > 0 ? (BT.menu === 'main' ? 2 : 1) : (BT.menu === 'main' ? -2 : -1)); else battleSel(sx > 0 ? 1 : -1); } } else stickLatch = 0;
  if ((BT.time * 4 | 0) !== (BT._hud | 0)) { BT._hud = BT.time * 4 | 0; if (BT.state === 'menu') renderBattleHUD(); }
}
// ----- desenho -----
function drawEnemy(x, u, icon) {
  const X = liso(u.x + (u.shake ? Math.sin(t0 * 80) * 2 : 0)), em = icon ? 1 : (u.emerge ?? 1);
  if (u.k === 'guardiao') { x.save(); x.globalAlpha = u.alpha ?? 1; desenhaGuardiao(x, icon ? X - 2 : X, icon ? u.y + 2 : Math.round(u.y), icon ? { icone: 1 } : u); x.restore(); return; }
  x.save(); x.globalAlpha = (u.alpha ?? 1) * em;
  const voa = u.k === 'fogo' || u.k === 'coruja' || u.k === 'aguia';
  if (!icon) soft(x, X, u.y + 1, u.k === 'anciao' || u.k === 'senhor' ? 44 : u.k === 'lobo' || u.k === 'gelo' || u.k === 'cabrito' ? 22 : voa ? 9 : u.k === 'besouro' ? 19 : 14, voa ? 2.5 : 3, voa ? .35 : .55);
  const passo = t0 * 3 + (u.ph || 0); let row = 0, col = (passo | 0) % 4;
  if (!u.lunge) u._bote = null;
  if (!icon && u.m?.esp && !u.dying) poDoRaro(x, u, X, Math.round(u.y));
  if (u.dying) { row = 3; col = Math.min(3, (u.queda / .2) | 0); }
  else if (u.flash > 0) { row = 2; col = Math.min(3, ((1 - u.flash) * 4) | 0); }
  else if (u.lunge) { u._bote ??= t0; row = 1; col = t0 - u._bote < .07 ? 1 : 2; }
  else if (u.moving) { row = 1; col = (t0 * 8 | 0) % 2; }
  if ((u.k === 'anciao' || u.k === 'senhor') && !u.dying && !u.flash && !u.lunge) { if (u.dorme) { row = 3; col = 2; } else if (u.chama) row = 5; else if (u.prep) { row = 1; col = 0; } else if (u.furioso && !u.moving) row = 4; }
  if (icon) { row = 0; col = 0; }
  const Y = liso(u.y - (u.lift || 0) - (1 - em) * -10 + (voa && !icon ? -5 + Math.sin(t0 * 2.2 + (u.ph || 0)) * 3 : 0));
  if (u.k === 'fogo' && !u.dying) { x.save(); x.globalCompositeOperation = 'lighter'; glow(x, X, Y - 14, 20, '90,220,230', .25); x.restore(); }
  const calmo = !icon && !u.dying && !u.flash && !u.lunge && !u.moving && !u.dorme;
  if (calmo) { // o quadro seguinte entra aos poucos no fim de cada tempo, e o corpo respira sem parar
    const f = clamp((passo % 1 - .6) / .4, 0, 1), r = voa ? 0 : Math.sin(t0 * 2.4 + (u.ph || 0));
    x.save(); x.translate(X, Y); x.scale(1 - .012 * r, 1 + .022 * r); x.translate(-X, -Y);
    quadroIni(x, u.img || u.k, row, col, X, Y); if (f > 0 && !u.prep && (row === 0 || row >= 4)) { x.globalAlpha *= f; quadroIni(x, u.img || u.k, row, (col + 1) % 4, X, Y); } // só funde poses quase iguais, nunca a pose armada do chefe
    x.restore();
  } else quadroIni(x, u.img || u.k, row, col, X, u.moving && !icon && !voa ? Y - Math.abs(Math.sin(t0 * 11)) * 2 : Y, icon && u.k === 'besouro' ? .7 : 1);
  if (u.flash) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = u.flash * .7; glow(x, X, u.y - 14, 18, '255,255,255', .9); }
  x.restore();
}
function drawComboPrompt(x) {
  const w = BT && BT.comboWin; if (!w) return; const u = w.u, k = w.t / w.len;
  x.save(); x.fillStyle = 'rgba(12,24,24,.85)'; x.strokeStyle = '#f0c060'; x.lineWidth = 1; const X = u.x + 2, Y = u.y - 54; x.beginPath();
  if (KB) { // tecla de espaço: larga, com o tempo correndo embaixo
    x.rect(X - 24, Y - 9, 48, 17); x.fill(); x.stroke(); x.fillStyle = '#ffd860'; x.fillRect(X - 24, Y + 10, 48 * (1 - k), 2);
  } else {
    x.arc(X, Y, 10, 0, 7); x.fill(); x.stroke();
    x.strokeStyle = '#ffd860'; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, 12.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); x.stroke();
  }
  x.fillStyle = '#fff4e0'; x.font = `900 ${KB ? 10 : 12}px Nunito, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (!KB) x.font = '900 7px Nunito, sans-serif';
  x.fillText(tecla('TOQUE', 'Espaço'), X, Y + .5); x.restore();
}
// Poses de batalha (sprites_arte/*_poses.png, por ferramentas/poses.py): 8 quadros de 72x64 olhando para a direita, já com a arma
const POSE = { dano: 0, defesa: 1, cansado: 2, caindo: 3, desmaiado: 4, item: 5, vitoria: 6 };
function poseLuta(u) { // qual pose cabe agora (-1: segue o boneco normal)
  if (!BT || !IMG[u.id + '_poses']) return -1; const T = BT.time;
  if (!u.ko) u._cai = null; else { u._cai ??= T < .6 ? -9 : T; return T - u._cai < .32 ? POSE.caindo : POSE.desmaiado; }
  if (u.flash > .85) u._dor = T;
  if (u.moving || u.lunge) return -1;
  if (T - (u._item ?? -9) < 1) return POSE.item;
  const arma = EQ[u.id].arma;
  if (BT.vitoria != null) return !arma || (T - BT.vitoria + u.id.length * .13) % .9 < .3 ? POSE.vitoria : POSE.vitoria + 1;
  if (!arma) return -1; // as poses abaixo mostram a arma na mão
  if (u.buf.def || u.buf.guard || u.buf.provoca || T - (u.defl ?? -9) < .4) return POSE.defesa;
  if (T - (u._dor ?? -9) < .4) return POSE.dano;
  return u.m.pv <= u.m.pvMax * .3 ? POSE.cansado : -1;
}
function desenhaPose(x, u, n) {
  const T = BT.time, im = IMG[u.id + '_poses'], X = Math.round(u.x + (u.shake ? Math.sin(t0 * 80) * 1.5 : 0) + Math.sin((u.recuo || 0) * Math.PI) * 5), Y = Math.round(u.y), L = u.lift || 0;
  if (u.glow) glowW(x, X, Y - 14, 22, u.glow, .35 + .15 * Math.sin(t0 * 12));
  if (u.buf.provoca && !u.ko) { x.save(); x.globalCompositeOperation = 'lighter'; const p = .5 + .5 * Math.sin(t0 * 5); x.strokeStyle = `rgba(255,170,80,${.35 + .3 * p})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(X, Y + 1, 16 + p * 2, 5.5 + p, 0, 0, 7); x.stroke(); glow(x, X, Y - 2, 18, '255,150,60', .22 + .1 * p); x.restore(); }
  shadow(x, X, Y, n === POSE.desmaiado ? 13 : 8);
  const folego = n === POSE.cansado ? 1 + .018 * Math.sin(t0 * 5) : n === POSE.defesa ? 1 + .008 * Math.sin(t0 * 3) : 1, mao = (u.id === 'bram' ? MAO_BRAM : MAO[u.id]).poses[n], esc = escudoLuta(u.id, 'poses', n); let c = im, sx = n * 72;
  if (u.flash > 0) { const [k, q] = TINTA.pose ||= mkHD(72, 64); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, 72, 64); quadroArmado(q, im, sx, 0, u.id, mao, esc); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(255,255,255,${u.flash * .8})`; q.fillRect(0, 0, 72, 64); c = k; sx = 0; }
  x.save(); x.translate(X, Y - L); x.scale(-1, folego); x.translate(-36, -60); if (c === im) quadroArmado(x, im, sx, 0, u.id, mao, esc); else x.drawImage(c, 0, 0, 72, 64, 0, 0, 72, 64); x.restore();
  if (u.ko) return;
  if (n === POSE.defesa && u.id === 'kael' && EQ.kael.escudo) { const d = clamp(1 - (T - (u.defl ?? -9)) / .4, 0, 1), ex = X - 12 - Math.sin(d * Math.PI) * 7, ey = Y - 17 - d * 2; shieldEdge(x, ex, ey, 1, 20); if (d > 0) { x.save(); x.globalCompositeOperation = 'lighter'; glow(x, ex - 4, ey, 16, '255,240,190', d); x.restore(); } }
  if (u.buf.furia) glowW(x, X, Y - 12, 16, '255,80,50', .25 + .1 * Math.sin(t0 * 14));
  if (BT.actor === u && BT.state === 'menu') setaVez(x, u, X);
}
function setaVez(x, u, X) { const yy = u.y - (u.m.img === 'f_bram' ? 58 : 54) + Math.sin(t0 * 6) * 1.5; x.fillStyle = C.out; poly(x, [[X - 4, yy - 1], [X + 4, yy - 1], [X, yy + 5]]); x.fill(); x.fillStyle = '#f0c060'; poly(x, [[X - 3, yy], [X + 3, yy], [X, yy + 4]]); x.fill(); }
// parado ou correndo na luta, cada um segura a sua arma (1º quadro dos golpes), respirando
function emGuarda(x, u) {
  const T = BT.time, anda = u.moving, X = u.x + (u.shake ? Math.sin(t0 * 80) * 1.5 : 0) + Math.sin((u.recuo || 0) * Math.PI) * 5, Y = u.y - (u.lift || 0) - (anda ? Math.abs(Math.sin(t0 * 13)) * 2.5 : 0), resp = anda ? 1 : 1 + .014 * Math.sin(t0 * 2.6 + u.id.length);
  if (u.glow) glowW(x, X, u.y - 14, 22, u.glow, .35 + .15 * Math.sin(t0 * 12));
  const k = u.id === 'lira' ? 'lanca' : 0;
  x.save(); x.translate(X, Y); x.scale(1, resp); x.translate(-X, -Y); drawGolpe(x, X, Y, 'side', true, k, 0, u.id, u.flash); x.restore();
  if (u.buf.def && !u.ko) { x.globalAlpha = .5 + .2 * Math.sin(t0 * 5); ell(x, X - 9, u.y - 14, 4, 6, '#a8d0ff'); x.globalAlpha = 1; }
  if (u.buf.furia) glowW(x, X, u.y - 12, 16, '255,80,50', .25 + .1 * Math.sin(t0 * 14));
  if (BT.actor === u && BT.state === 'menu') setaVez(x, u, Math.round(X));
  u._lt = null;
}
function drawUnit(x, u) {
  if (u.side === 'e') {
    if (!(u.alpha > 0)) return; if (!u.m.brilho) return drawEnemy(x, u);
    const cy = u.y - 14 - u.lift, a = u.alpha * (u.emerge ?? 1), p = .5 + .5 * Math.sin(t0 * 3.4);
    x.save(); x.globalCompositeOperation = 'lighter'; glow(x, u.x, cy, 34 + p * 5, '255,196,70', (.42 + .16 * p) * a); x.restore();
    x.save(); x.translate(u.x, u.y); x.scale(1.14, 1.14); x.translate(-u.x, -u.y); drawEnemy(x, u); x.restore();
    x.save(); x.globalCompositeOperation = 'lighter'; glow(x, u.x - 3, cy - 5, 15, '255,214,110', (.16 + .16 * p) * a);
    for (let i = 0; i < 7; i++) { // estrelinhas que piscam em volta
      const q = (t0 * .75 + i * .37) % 1, n = Math.floor(t0 * .75 + i * .37) + i * 7, sx = u.x + Math.sin(n * 12.9) * 20, sy = cy + Math.sin(n * 7.7) * 15, l = Math.sin(q * Math.PI), s = 1 + l * 3.4;
      x.fillStyle = `rgba(255,240,170,${l * a})`; x.fillRect(sx - s, sy - .5, s * 2, 1); x.fillRect(sx - .5, sy - s, 1, s * 2); glow(x, sx, sy, 5, '255,220,120', .5 * l * a);
    }
    x.restore(); return;
  }
  if (u.id !== 'lira' && u.lunge && !u.ko) { u._lt ??= BT.time; return drawGolpe(x, u.x, u.y, 'side', true, u.step || 0, Math.min(1, (BT.time - u._lt) / SW(u.id, u.step || 0).dur), u.id, u.flash); }
  if (u.cast && BT.time - u.cast.t >= u.cast.dur) u.cast = null; if (u.cast && !u.ko) return drawCajado(x, u); u.recuo = Math.max(0, (u.recuo || 0) - .05);
  const pl = poseLuta(u); if (pl >= 0) return desenhaPose(x, u, pl);
  if (!u.ko && EQ[u.id].arma && IMG[u.id + '_golpes']) return emGuarda(x, u);
  const im = IMG[u.m.img], X = u.x + (u.shake ? Math.sin(t0 * 80) * 1.5 : 0) + (u.lunge ? -4 : 0) + Math.sin((u.recuo || 0) * Math.PI) * 5, s0 = !u.ko && !u.lunge && !u.moving;
  if (u.glow) glowW(x, X, u.y - 14, 22, u.glow, .35 + .15 * Math.sin(t0 * 12));
  const tanque = u.buf.provoca && s0 && EQ.bram.arma, escudo = u.id === 'kael' && !u.ko && !u.lunge && EQ.kael.escudo;
  if (u.buf.provoca && !u.ko) { x.save(); x.globalCompositeOperation = 'lighter'; const p = .5 + .5 * Math.sin(t0 * 5); x.strokeStyle = `rgba(255,170,80,${.35 + .3 * p})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(X, u.y + 1, 16 + p * 2, 5.5 + p, 0, 0, 7); x.stroke(); glow(x, X, u.y - 2, 18, '255,150,60', .22 + .1 * p); x.restore(); }
  if (tanque) { x.save(); x.translate(X, u.y); x.scale(1.08, .94); x.translate(-X, -u.y); } // Bram abre a base e abaixa o corpo
  drawSheetUnit(x, im, X, u.y, 'side', u.moving ? !(u.x < u.hx - 2 ? false : true) && u.x > u.hx - 2 ? false : true : true, u.moving || u.lunge, u.t, { flash: u.flash, ko: u.ko, lift: u.lift, ph: u.id.length, gear: tanque ? null : u.id, semEscudo: escudo }); u._lt = null;
  if (tanque) { const Y = u.y - u.lift; axe(x, X - 13, Y - 31, X - 8, Y - 9, -1); for (const [w, c] of [[5, C.out], [3.4, '#6a4a22']]) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(X - 1, Y - 23); x.lineTo(X - 8, Y - 18); x.stroke(); } x.lineCap = 'butt'; R(x, C.out, X - 12, Y - 20, 5, 5); R(x, '#e8a878', X - 11, Y - 19, 3, 3); x.restore(); }
  if (escudo) { const d = clamp(1 - (BT.time - (u.defl ?? -9)) / .4, 0, 1), sx = X - 8 - Math.sin(d * Math.PI) * 7, sy = u.y - 18 - d * 2; shieldEdge(x, sx, sy, 1, 20); if (d > 0) { x.save(); x.globalCompositeOperation = 'lighter'; glow(x, sx - 4, sy, 16, '255,240,190', d); x.restore(); } }
  else if (u.buf.def && !tanque && !u.ko) { x.globalAlpha = .5 + .2 * Math.sin(t0 * 5); ell(x, X - 9, u.y - 14, 4, 6, '#a8d0ff'); x.globalAlpha = 1; }
  if (u.buf.furia) glowW(x, X, u.y - 12, 16, '255,80,50', .25 + .1 * Math.sin(t0 * 14));
  if (BT && BT.actor === u && BT.state === 'menu') setaVez(x, u, X);
}
// Efeitos desenhados (sprites_arte/efeitos.png, por ferramentas/efeitos.py): 10 animações de 4 quadros, olhando para a direita.
// n: posição na folha; y: altura do ponto de apoio dentro do quadro; w: largura no mapa; chao: fica por baixo dos personagens
const EFX = { corte: { n: 0, y: .53 }, estrela: { n: 1, y: .52 }, pisao: { n: 2, y: .74, chao: 26 }, espinhos: { n: 3, y: .86 }, broto: { n: 4, y: .85, chao: 5 }, orvalho: { n: 5, y: .82 }, seiva: { n: 6, y: .5 }, chama: { n: 7, y: .55 }, esporos: { n: 8, y: .52 }, cupula: { n: 9, y: .8, alto: 1.4 },
  sopro: { n: 0, s: 2, y: .52 }, estilhaco: { n: 1, s: 2, y: .52 }, vento: { n: 2, s: 2, y: .55 }, garra: { n: 3, s: 2, y: .55 }, pancada: { n: 4, s: 2, y: .83 }, estacas: { n: 5, s: 2, y: .84 }, rugido: { n: 6, s: 2, y: .52 }, pedras: { n: 7, s: 2, y: .82 }, clarao: { n: 8, s: 2, y: .52 }, nivel: { n: 9, s: 2, y: .9, alto: 1.3 } };
function quadroEfx(x, nome, q, X, Y, w, o = {}) {
  const e = EFX[nome], h = w * .9 * (e.alto || 1); x.save(); x.translate(X, Y); if (o.gira) x.rotate(o.gira); x.scale(o.flip ? -1 : 1, o.vira ? -1 : 1); x.globalAlpha = o.a ?? 1; x.imageSmoothingEnabled = true;
  x.drawImage(e.s ? IMG.efeitos2 : IMG.efeitos, (e.n % 2 * 4 + q) * 240, (e.n >> 1) * 216, 240, 216, -w / 2, -h * e.y, w, h); x.restore();
}
function qualEfx(f) { // que desenho cada efeito da luta usa
  if (!IMG.efeitos) return null;
  if (f.k === 'arte') return [f.n, f.x, f.y, f.w, f];
  if (f.k === 'slash') return [f.col === '150,255,120' ? 'seiva' : 'corte', f.x, f.y, f.big ? 66 : 50, { flip: f.lado === 'e', vira: f.dir < 0, gira: f.dir * .18 }];
  if (f.k === 'wave') return ['pisao', f.x, f.y, f.w || 150, {}];
  if (f.k === 'thorns') return ['espinhos', f.x, f.y + 3, 58, {}];
  if (f.k === 'spores') return ['esporos', f.x, f.y - 14, 150, {}];
  if (f.k === 'shield') return ['cupula', f.u.x, f.u.y + 5, f.big ? 78 : 70, {}];
  return null;
}
function desenhaEfx(x, f) {
  if (f.k === 'arte' && f.n === 'nivel') { // os 4 desenhos se sobrepõem aos poucos enquanto o brilho sobe
    const k = clamp(f.t / f.life, 0, 1), p = Math.min(2.999, k * 3.6), q = p | 0, m = p - q, fim = Math.min(1, (1 - k) * 2.5, k * 8), w = f.w * (.85 + .25 * (1 - (1 - k) * (1 - k)));
    quadroEfx(x, 'nivel', q, f.x, f.y - 7 * k, w, { a: fim * (1 - m * .6) }); quadroEfx(x, 'nivel', q + 1, f.x, f.y - 7 * k, w, { a: fim * m }); return;
  }
  const [n, X, Y, w, o] = qualEfx(f), k = clamp(f.t / f.life, 0, 1), q = Math.min(3, k < .14 ? 0 : k < .34 ? 1 : k < .72 ? 2 : 3);
  quadroEfx(x, n, q, X, Y, w * (.94 + .1 * k), { ...o, a: q === 3 ? Math.min(1, (1 - k) * 4.5) : 1 });
}
function efxNoChao(list) { if (BT && IMG.efeitos) for (const f of BT.fx) { const e = f.t >= 0 && qualEfx(f); if (e && EFX[e[0]].chao) list.push({ y: f.y - EFX[e[0]].chao, f: () => desenhaEfx(g, f) }); } }
function drawBattleFX(x) {
  for (const u of BT?.units || []) { if (u.ko || !u.est?.tonto) continue; // estrelinhas girando sobre quem está atordoado
    const Y = u.y - (u.k === 'anciao' || u.k === 'senhor' ? 74 : u.k === 'guardiao' ? 60 : 44);
    for (let i = 0; i < 3; i++) { const a = t0 * 4 + i * 2.094, X = u.x + Math.cos(a) * 11, yy = Y + Math.sin(a) * 3.5, r = 3 + Math.sin(a) * .6;
      x.beginPath(); for (let j = 0; j < 10; j++) { const b = -1.571 + j * .628, d = j & 1 ? r * .45 : r; x[j ? 'lineTo' : 'moveTo'](X + Math.cos(b) * d, yy + Math.sin(b) * d); } x.closePath(); x.lineWidth = 1.5; x.strokeStyle = '#3a2408'; x.stroke(); x.fillStyle = '#ffe070'; x.fill(); } }
  if (!BT) return;
  // alvo escolhido
  if (BT.menu === 'alvo' && BT.tlist) { const t = BT.tlist[BT.sel]; if (t) { const yy = t.y - (t.side === 'e' ? t.m.alto || (t.k === 'fogo' ? 46 : 40) : 56) + Math.sin(t0 * 7) * 2; x.fillStyle = C.out; poly(x, [[t.x - 5, yy - 1], [t.x + 5, yy - 1], [t.x, yy + 6]]); x.fill(); x.fillStyle = t.side === 'e' ? '#ff8a5a' : '#8af07a'; poly(x, [[t.x - 4, yy], [t.x + 4, yy], [t.x, yy + 5]]); x.fill(); } }
  x.save();
  for (const f of BT.fx) {
    const k = clamp(f.t / f.life, 0, 1); if (f.t < 0) continue;
    const arte = qualEfx(f); if (arte) { if (!EFX[arte[0]].chao) desenhaEfx(x, f); continue; }
    if (f.k === 'orb' && IMG.efeitos) { const dx = f.x1 - f.x0, dy = f.y1 - f.y0; quadroEfx(x, 'chama', k < .3 ? 0 : 1, f.x0 + dx * k, f.y0 + dy * k - Math.sin(Math.PI * k) * 12, 46, { flip: dx < 0, gira: Math.atan2(dy, Math.abs(dx)) * (dx < 0 ? -1 : 1) }); continue; }
    if (f.k === 'num') { const yy = f.y - 14 * Math.min(1, k * 3) + (k > .3 ? 0 : 0); x.globalAlpha = k > .75 ? (1 - k) * 4 : 1; x.font = `bold ${/^\d/.test(f.txt) || f.txt[0] === '+' ? 8 : 7}px "Pixelify Sans"`; x.textAlign = 'center'; x.lineWidth = 2; x.strokeStyle = '#1a0e06'; x.strokeText(f.txt, f.x, yy); x.fillStyle = f.col; x.fillText(f.txt, f.x, yy); if (f.sub) { x.font = '6px "Pixelify Sans"'; x.strokeText(f.sub, f.x, yy + 6); x.fillStyle = '#ffb040'; x.fillText(f.sub, f.x, yy + 6); } x.globalAlpha = 1; }
    else if (f.k === 'slash') { x.globalCompositeOperation = 'lighter'; x.strokeStyle = `rgba(${f.col},${1 - k})`; x.lineWidth = f.big ? 4 : 2.5; x.beginPath(); const a0 = f.dir > 0 ? -2.4 : -.7; x.arc(f.x, f.y, f.big ? 16 : 12, a0, a0 + f.dir * 2.2 * Math.min(1, k * 2.5), f.dir < 0); x.stroke(); x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'raiz') { const n = 11; for (let i = 0; i < n; i++) { const q = i / n, a = clamp((k * 1.9 - q) * 5, 0, 1) * clamp((1 - k) * 4, 0, 1); if (a <= 0) continue; const X = f.x0 + (f.x1 - f.x0) * q, Y = f.y0 + (f.y1 - f.y0) * q + Math.sin(i * 2.1) * 2, hh = (4 + i % 3 * 2) * a; ell(x, X, Y + 1, 4, 1.4, 'rgba(50,34,16,.5)'); x.fillStyle = '#2e5a1e'; poly(x, [[X - 2, Y + 1], [X + 2, Y + 1], [X - 2, Y - hh]]); x.fill(); R(x, '#7ac040', X - 1, Y - hh * .5, 1, hh * .5); } }
    else if (f.k === 'rugido') { const u = f.u; x.lineWidth = 2; for (let i = 0; i < 4; i++) { const q = k * 1.4 - i * .14; if (q <= 0 || q >= 1) continue; x.strokeStyle = `rgba(255,190,100,${.8 * (1 - q)})`; x.beginPath(); x.arc(u.x - 6, u.y - 30, 6 + q * 62, Math.PI * .78, Math.PI * 1.22); x.stroke(); } }
    else if (f.k === 'thorns') { for (let i = 0; i < 7; i++) { const ox = (i - 3) * 5, hgt = Math.sin(Math.PI * Math.min(1, k * 1.6)) * (12 + (i % 3) * 5); x.fillStyle = '#2e5a1e'; poly(x, [[f.x + ox - 2.5, f.y + 2], [f.x + ox + 2.5, f.y + 2], [f.x + ox + (i % 2 ? 1 : -1), f.y + 2 - hgt]]); x.fill(); x.fillStyle = '#7ac040'; poly(x, [[f.x + ox - 1, f.y + 1], [f.x + ox + 1, f.y + 1], [f.x + ox + (i % 2 ? 1 : -1), f.y + 2 - hgt]]); x.fill(); } }
    else if (f.k === 'spark' || f.k === 'dust') { x.fillStyle = `rgba(${f.c},${1 - k})`; x.fillRect(f.x, f.y, f.k === 'dust' ? 2 : 1, f.k === 'dust' ? 2 : 2); if (f.k === 'spark') { x.globalCompositeOperation = 'lighter'; glow(x, f.x, f.y, 4, f.c, .4 * (1 - k)); x.globalCompositeOperation = 'source-over'; } }
    else if (f.k === 'seed' || f.k === 'orb') { const X = f.x0 + (f.x1 - f.x0) * k, Y = f.y0 + (f.y1 - f.y0) * k - Math.sin(Math.PI * k) * 20, col = f.k === 'seed' ? '170,255,150' : '150,240,255'; x.globalCompositeOperation = 'lighter'; glow(x, X, Y, 12, col, .8); for (let i = 1; i < 6; i++) { const kk = Math.max(0, k - i * .04), X2 = f.x0 + (f.x1 - f.x0) * kk, Y2 = f.y0 + (f.y1 - f.y0) * kk - Math.sin(Math.PI * kk) * 20; glow(x, X2, Y2, 5, col, .4 * (1 - i / 6)); } x.globalCompositeOperation = 'source-over'; x.fillStyle = '#fff'; x.fillRect(X - 1, Y - 1, 3, 3); }
    else if (f.k === 'burst') { x.globalCompositeOperation = 'lighter'; glow(x, f.x, f.y, 10 + k * 18, f.c, .8 * (1 - k)); x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'wave') { x.strokeStyle = `rgba(230,200,150,${.8 * (1 - k)})`; x.lineWidth = 2; x.beginPath(); x.ellipse(f.x, f.y, 10 + k * 110, 4 + k * 34, 0, 0, 7); x.stroke(); x.strokeStyle = `rgba(90,60,30,${.5 * (1 - k)})`; x.beginPath(); x.ellipse(f.x, f.y + 1, 6 + k * 80, 2 + k * 24, 0, 0, 7); x.stroke(); }
    else if (f.k === 'shield') { const u = f.u, a = Math.sin(Math.PI * k); x.globalCompositeOperation = 'lighter'; x.strokeStyle = `rgba(${f.c},${a})`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(u.x, u.y - 16, f.big ? 20 : 14, f.big ? 24 : 18, 0, 0, 7); x.stroke(); glow(x, u.x, u.y - 16, 22, f.c, .3 * a); x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'aura') { const u = f.u; x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + t0 * 4; glow(x, u.x + Math.cos(a) * 10, u.y - 10 - k * 20 + Math.sin(a) * 3, 6, f.c, .5 * (1 - k)); } x.globalCompositeOperation = 'source-over'; }
    else if (f.k === 'vine') { const u = f.u; x.strokeStyle = `rgba(110,200,70,${1 - k * .5})`; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * 12 * k, X = u.x - 10 + Math.cos(a) * 5, Y = u.y - 8 - i * 1.2 + Math.sin(a) * 2; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
    else if (f.k === 'spores') { for (let i = 0; i < 26; i++) { const a = i * 2.4, rr = 10 + k * 60 * ((i % 5) / 5 + .4); x.fillStyle = `rgba(190,220,120,${.7 * (1 - k)})`; x.beginPath(); x.arc(f.x + Math.cos(a) * rr, f.y - 14 + Math.sin(a) * rr * .4, 2 + (i % 3), 0, 7); x.fill(); } }
    else if (f.k === 'blink') { f.u.alpha = .3 + .7 * k; if (k > .95) f.u.alpha = 1; }
  }
  x.restore();
  if (BT.flash > 0) { x.fillStyle = `rgba(255,255,255,${BT.flash * .6})`; x.fillRect(cam.x, cam.y, W, H); }
}
// ----- sons curtos -----
function sfx(k) {
  if (!AC) return; const t = AC.currentTime;
  const tone = (f0, f1, d, type = 'square', v = .03, at = 0) => { const o = AC.createOscillator(), gn = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + at + d); gn.gain.setValueAtTime(v, t + at); gn.gain.exponentialRampToValueAtTime(.0001, t + at + d); o.connect(gn).connect(AC.destination); o.start(t + at); o.stop(t + at + d + .02); };
  const noise = (d, v = .05, f = 1200) => { const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / a.length); const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), gn = AC.createGain(); fl.type = 'lowpass'; fl.frequency.value = f; gn.gain.value = v; s.buffer = b; s.connect(fl).connect(gn).connect(AC.destination); s.start(); };
  ({ enc: () => { tone(220, 880, .25, 'square', .04); tone(330, 990, .25, 'square', .03, .12); }, turn: () => tone(660, 880, .08, 'triangle', .03), tick: () => tone(900, 900, .03, 'square', .015), ok: () => tone(700, 1050, .06, 'square', .02),
    hit: () => { noise(.12, .09, 1800); tone(180, 60, .12, 'square', .03); }, crit: () => { noise(.2, .12, 2600); tone(320, 80, .2, 'sawtooth', .04); }, miss: () => tone(500, 300, .1, 'sine', .03), ko: () => { tone(400, 60, .5, 'sawtooth', .03); noise(.4, .05, 900); },
    heal: () => { tone(520, 780, .15, 'sine', .04); tone(780, 1040, .2, 'sine', .03, .1); }, guard: () => tone(300, 600, .2, 'triangle', .04), thorn: () => noise(.25, .07, 3000), quake: () => { noise(.5, .16, 300); tone(80, 40, .5, 'sine', .08); },
    rage: () => tone(120, 240, .3, 'sawtooth', .05), cast: () => tone(440, 1320, .3, 'sine', .03), fire: () => noise(.35, .06, 1500), spore: () => noise(.4, .04, 700), dual: () => { tone(440, 880, .3, 'triangle', .04); tone(660, 1320, .3, 'triangle', .03, .15); },
    swing: () => { tone(900, 300, .12, 'sawtooth', .02); }, win: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, f, .18, 'square', .03, i * .12)); }, lvl: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, .14, 'triangle', .04, i * .09)); } })[k]?.();
}
// ----- encontros no capim alto -----
let encAcc = 0, encNeed = 160 + Math.random() * 120;
function checkEncounter(dist) {
  if (!flags.trio || !inTall(P.x, P.y) || mode !== 'play') return;
  encAcc += dist; if (encAcc < encNeed) return;
  encAcc = 0; encNeed = flags.treino ? 320 + Math.random() * 200 : 140 + Math.random() * 160;
  const semEspada = OWN.has('espada') && !EQ.kael.arma, semEscudo = OWN.has('escudo') && !EQ.kael.escudo;
  if (!semEspada && !semEscudo) return startBattle();
  P.moving = false; stick = { x: 0, y: 0 }; for (const k in keys) keys[k] = 0;
  startDialog([{ s: 'nar', t: `O capim se mexe... algo vai atacar! Kael está sem ${semEspada && semEscudo ? 'a espada e o escudo' : semEspada ? 'a espada' : 'o escudo'} equipado${semEspada && semEscudo ? 's' : ''}.` },
    { choice: ['Equipar e lutar', 'Lutar assim mesmo', 'Recuar'], then: [
      [{ do: () => { if (semEspada) EQ.kael.arma = melhor('kael', 'arma'); if (semEscudo) EQ.kael.escudo = melhor('kael', 'escudo'); flags.eq = JSON.parse(JSON.stringify(EQ)); toast('Kael equipou a espada e o escudo.'); setTimeout(startBattle, 60); } }],
      [{ do: () => setTimeout(startBattle, 60) }],
      [{ do: () => { const [fx, fy] = facing(); for (let i = 0; i < 20 && inTall(P.x, P.y); i++) { const nx = P.x - fx * 4, ny = P.y - fy * 4; if (hit(nx, ny)) break; P.x = nx; P.y = ny; } encAcc = -60; } }, { s: 'bram', e: 'neutro', t: 'Recuar também é estratégia. Eu acho.' }],
    ] }]);
}

// ---------- Equipamento: itens liberados pela história aparecem no sprite ----------
const ITEMS = {
  espada: { nome: 'Espada de Madeira', slot: 'arma', quem: ['kael'], atq: 3, desc: 'Balanceada como uma de verdade. Presente do pai.' },
  escudo: { nome: 'Escudo de Tábua', slot: 'escudo', quem: ['kael'], def: 2, desc: 'Tábuas de carvalho com aro de ferro.' },
  pingente: { nome: 'Pingente de Ferro', slot: 'acess', quem: ['kael', 'lira', 'bram'], mag: 1, def: 1, desc: 'Era do avô. A runa às vezes brilha sozinha.' },
  cajado: { nome: 'Cajado do Broto', slot: 'arma', quem: ['lira'], mag: 3, desc: 'Uma semente de luz dorme na ponta.' },
  machadinha: { nome: 'Machadinha de Pedra', slot: 'arma', quem: ['bram'], atq: 3, desc: 'Pedra lascada amarrada com couro. Pesada.' },
  // feitos na Oficina do Elias
  espadaref: { nome: 'Espada Reforçada', slot: 'arma', quem: ['kael'], atq: 5, desc: 'Madeira dura com fio de casca de besouro.' },
  cajadoruna: { nome: 'Cajado da Runa', slot: 'arma', quem: ['lira'], mag: 5, desc: 'Uma runa acordada no lugar da semente.' },
  clava: { nome: 'Clava de Carvalho', slot: 'arma', quem: ['bram'], atq: 5, def: 1, desc: 'Um tronco com cabo, cintado de metal.' },
  escudocasca: { nome: 'Escudo de Casca', slot: 'escudo', quem: ['kael'], def: 4, desc: 'Casca de besouro polida. Leve e teimosa.' },
  amuleto: { nome: 'Amuleto de Lume', slot: 'acess', quem: ['kael', 'lira', 'bram'], mag: 2, def: 2, desc: 'Uma flor-de-lume presa em vidro. Não apaga.' },
  // só das missões dos moradores. São peças pequenas: acessório não aparece no sprite
  cordaogude: { nome: 'Cordão de Gude', slot: 'acess', quem: ['kael', 'lira', 'bram'], vel: 2, def: 1, desc: 'As cinco bolinhas do Pipo num cordão. Quem usa não fica parado.' },
  brochecoruja: { nome: 'Broche de Coruja', slot: 'acess', quem: ['kael', 'lira', 'bram'], mag: 3, def: 1, vel: 1, desc: 'Feito pela dona Celeste. Olhar atento, sempre metido onde não deve.' },
  medalhaforja: { nome: 'Medalha da Forja', slot: 'acess', quem: ['kael', 'bram'], atq: 4, def: 2, desc: 'O pai fez com a sobra do metal do sino. Ainda está morna.' },
  brocheflores: { nome: 'Broche das Três Flores', slot: 'acess', quem: ['lira'], mag: 5, def: 3, desc: 'Lume, noite e neve no mesmo nó. Nunca murcha.' },
  sinopico: { nome: 'Sino do Pico', slot: 'acess', quem: ['kael', 'lira', 'bram'], def: 5, atq: 1, mag: 1, desc: 'O sino de guia da Ilse. Quem escuta sabe voltar.' },
};
const melhor = (id, s) => [...OWN].filter(i => ITEMS[i].slot === s && ITEMS[i].quem.includes(id)).sort((a, b) => forca(b) - forca(a))[0], forca = i => (ITEMS[i].atq || 0) + (ITEMS[i].def || 0) + (ITEMS[i].mag || 0) + (ITEMS[i].vel || 0);
const SLOTS = [['arma', 'Arma'], ['escudo', 'Escudo'], ['acess', 'Acessório']];
const OWN = new Set(); const EQ = { kael: {}, lira: { arma: 'cajado' }, bram: { arma: 'machadinha' } };
function giveItem(...ids) { for (const id of ids) OWN.add(id); flags.own = [...OWN]; updEquipBtn(); }
function bonus(id, k) { let v = 0; const e = EQ[id]; if (!e) return 0; for (const s in e) { const it = ITEMS[e[s]]; if (it && it[k]) v += it[k]; } return v; }
const stt = (u, k) => (u.m[k] + (u.side === 'p' ? bonus(u.id, k) : 0)) * (u.est ? k === 'def' ? u.est.pele ? 1.4 : 1 : u.est.forca ? 1.25 : 1 : 1);
const has = (id, item) => EQ[id] && Object.values(EQ[id]).includes(item);
function updEquipBtn() {}
// quanto o corpo sobe em cada quadro parado ou andando (medido nas folhas do trio): a arma e o escudo sobem junto
const balanco = (fr, anda, dir, dg) => anda ? (fr % 4 > 1 ? (dg ? (dir === 'up' ? 1.75 : 1) : dir === 'side' ? 1.3 : .5) : 0) : [0, .25, .5, .25][fr % 4];
// desenho dos itens por cima/atrás do sprite (40x48, pés em Y)
function drawGear(x, id, X, Y, dir, flip, layer, opt = {}) {
  const e = EQ[id]; if (!e) return; const s = flip ? -1 : 1, lift = opt.lift || 0; Y -= lift + (opt.bal || 0);
  const back = layer === 'back';
  const dg = opt.dg || 0; // andando na diagonal o escudo vira junto com o corpo
  // arma guardada nas costas, presa por uma correia (na luta ela já está na mão)
  if (e.arma) {
    const lado = dir === 'side', naFrente = dir === 'up', W0 = dg ? -2 * dg : 0;
    if (back !== naFrente) {
      // [ponta de cima x, y, ponta de baixo x, y], medidos do pé do personagem; de lado o x acompanha para onde olha.
      // De costas é o espelho da vista de frente, porque a arma sai sempre do mesmo ombro
      const [ax, ay, bx, by] = ({ kael: { down: [-11, -31, 6, -9], up: [8, -30, -7, -9], side: [-10, -31, -3, -8] }, lira: { down: [11, -36, -7, -6], up: [-9, -36, 7, -6], side: [-10, -37, -4, -5] }, bram: { down: [12, -32, -5, -10], up: [-11, -32, 5, -10], side: [-11, -32, -4, -10] } }[id] || {})[dir] || [];
      if (ax !== undefined) {
        const tx = X + (lado ? ax * s : ax) + W0, bX = X + (lado ? bx * s : bx) + W0, ty = Y + ay, bY = Y + by;
        if (id === 'kael') blade(x, tx, ty, bX, bY);
        else if (id === 'lira') { peca(x, e.arma, bX, bY, tx, ty, naFrente || lado && s > 0); glowW(x, tx, ty + 3, 6, e.arma === 'cajadoruna' ? '120,230,255' : '170,255,140', .22 + .1 * Math.sin(t0 * 3)); }
        else axe(x, tx, ty, bX, bY, lado ? -s : naFrente ? -1 : 1);
      }
    }
    if (!back && !naFrente) { // a correia (de costas, a arma a cobre): do ombro ao quadril, por cima da roupa
      const d = lado ? s : 1, a = [X - 5 * d, Y - 23], b = [X + 3 * d, Y - 13];
      for (const [w, c] of [[2.2, C.out], [1.2, '#8a5a2c']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
      R(x, '#e8c060', (a[0] + b[0]) / 2 - 1, (a[1] + b[1]) / 2 - 1, 2, 2);
    }
  }
  // escudo nas costas, por cima da arma e da correia
  const nasCostas = e.escudo && !opt.semEscudo;
  if (nasCostas && dg) {
    if (dir === 'up' && !back) shieldDiag(x, X - 2 * dg, Y - 20, -dg, 15);
    if (dir === 'down' && back) shieldDiag(x, X - 6 * dg, Y - 21, -dg);
  } else if (nasCostas) {
    if (dir === 'up' && !back) shieldBack(x, X, Y - 20, 6.5, 5.5);
    if (dir === 'down' && back) shieldBack(x, X, Y - 24, 7.5, 6.5);
    if (dir === 'side' && !back) shieldEdge(x, X - 5 * s, Y - 23, s);
  }
  // acessórios (colares, anéis, pingentes) não aparecem no sprite: são pequenos demais; só roupas e armas aparecem
}
// Armas e escudos são imagens com o mesmo acabamento dos personagens.
const PECA = {};
function peca(x, nome, bx, by, tx, ty, espelha) { // em pé entre a ponta de baixo (b) e a de cima (t)
  const im = PECA[nome]; if (!im) return; const ey = Math.hypot(tx - bx, ty - by) / im.height, ex = clamp(ey, .7, 1);
  x.save(); x.translate(bx, by); x.rotate(Math.atan2(tx - bx, by - ty)); if (espelha) x.scale(-1, 1); x.drawImage(im, -ARMAS[nome][1] * ex, -im.height * ey, im.width * ex, im.height * ey); x.restore();
}
// Regra do Igor (27/12): o que o personagem carrega é igual ao item equipado no inventário, em qualquer nível. Por isso cada arma tem
// aqui o seu desenho em sprites_arte (feito da mesma arte do ícone por ferramentas/armas_itens.py) e o x do cabo na imagem. Arma nova: uma
// linha aqui. arma_espada2 a 4, arma_cajado2 a 4, arma_machado1 a 4 e escudo1 a 4 estão guardados para itens futuros (fazer o ícone deles junto).
const ARMAS = { espada: ['arma_item_espada', 3.4], espadaref: ['arma_item_espadaref', 3.6], cajado: ['arma_item_cajado', 7.1], cajadoruna: ['arma_item_cajadoruna', 6.4], machadinha: ['arma_item_machadinha', 6.5], clava: ['arma_clava', 4] };
// Escudos: três vistas por item, em sprites_arte/escudo<vista><desenho>: frente, 3/4 (q) e perfil (l).
const ESCUDOS = { escudo: '0', escudocasca: 'casca' };
const escudoArte = (item, vista) => PECA['escudo' + vista + ESCUDOS[item]];
function shieldBack(x, cx, cy, rx, ry, item = EQ.kael.escudo) {
  const im = escudoArte(item, ''); if (!im) return; const h = (ry + 1) * 2.1, w = h * im.width / im.height;
  x.drawImage(im, cx - w / 2, cy - h / 2, w, h);
}
function shieldDiag(x, cx, cy, dg, h = 17) { // visto em 3/4, virado para onde ele olha
  const im = escudoArte(EQ.kael.escudo, 'q'); if (!im) return; const w = h * im.width / im.height;
  x.save(); x.translate(cx, cy); x.scale(dg, 1); x.drawImage(im, -w / 2, -h / 2, w, h); x.restore();
}
// Escudo na mão: a face aponta para onde o Kael olha. De lado aparece de perfil, na diagonal em 3/4, de frente inteiro
// e, de costas para nós, só o lado de dentro (escuro) aparece por trás do corpo.
const DENTRO = new Map();
function escudoErguido(x, X, Y, dir, s, dg) {
  if (dir === 'side') return shieldEdge(x, X + 8 * s, Y - 18, -s, 20);
  if (dir === 'down') return dg ? shieldDiag(x, X + 6 * dg, Y - 17, dg, 18) : shieldBack(x, X + 4, Y - 17, 7, 7.5);
  const verso = EQ.kael.escudo === 'escudocasca' && PECA.escudovcasca, im = verso || escudoArte(EQ.kael.escudo, dg ? 'q' : ''); if (!im) return; let c = verso || DENTRO.get(im);
  if (!c) { const w = im.width, h = im.height, [o, y] = mk(w * 4, h * 4); y.imageSmoothingEnabled = true; y.drawImage(im, 0, 0, w * 4, h * 4); y.globalCompositeOperation = 'source-atop'; y.fillStyle = 'rgba(34,20,12,.72)'; y.fillRect(0, 0, w * 4, h * 4); DENTRO.set(im, c = o); }
  const h = 19, w = h * im.width / im.height; x.save(); x.imageSmoothingEnabled = true; x.translate(X + (dg ? 7 * dg : 5), Y - 21); x.scale(dg ? -dg : 1, 1); x.drawImage(c, -w / 2, -h / 2, w, h); x.restore();
}
function shieldEdge(x, cx, cy, s, h = 17) { const im = escudoArte(EQ.kael.escudo, 'l'); if (!im) return; if (EQ.kael.escudo === 'escudocasca') h *= .76; const w = h * im.width / im.height; x.save(); x.translate(cx, cy); x.scale(s > 0 ? 1 : -1, 1); x.drawImage(im, -w / 2, -h / 2, w, h); x.restore(); }
// ----- golpes do Kael com o corpo inteiro -----
// O sprite parado é recortado (cabeça e tronco) e as pernas e os braços são desenhados por cima com joelho e cotovelo (IK),
// então quadril, tronco, passada e espada se movem juntos. Uma linha de GOLPES por pose-chave:
// [k, quadril x, quadril y, inclinação, pé1 x, pé1 alto, pé2 x, pé2 alto, mão x, mão y, ângulo da espada, comprimento, altura do salto, duas mãos]
// Origem no chão, entre os pés; de lado, o personagem olha para a direita. k vai de 0 a 1 e "hit" é o instante do acerto.
const SWING = [
  { dur: .36, hit: .45, mult: 1 },     // 1: passo à frente e corte de cima para baixo
  { dur: .36, hit: .45, mult: 1.25 },  // 2: revés, de baixo para cima
  { dur: .72, hit: .56, mult: 1.8 },   // 3: salto, espada acima da cabeça, e batida no chão
];
const GOLPES = {
  side: [
    [[0, 0, -10, -1, 2, 0, -3, 0, -1, -25, -2.1, 17, 0, 0], [.26, -2, -9, -4, 1, 1, -4, 0, -6, -26, -2.8, 17, 0, 0], [.45, 4, -8, 3, 9, 0, -4, 0, 12, -18, .1, 18, 0, 0], [.64, 4, -7.5, 5, 9, 0, -4, 0, 9, -10, 1.15, 17, 0, 0], [1, 1, -9, 2, 6, 0, -3, 0, 5, -12, 1.5, 17, 0, 0]],
    [[0, 1, -9, 2, 6, 0, -3, 0, 5, -12, 1.5, 17, 0, 0], [.24, 0, -7.5, 4, 5, 0, -4, 0, -2, -11, 2.5, 17, 0, 0], [.45, 4, -8.5, 1, 9, 0, -4, 0, 13, -18, -.1, 18, 0, 0], [.64, 4, -9.5, -3, 9, 0, -3, 1, 7, -28, -1.5, 17, 0, 0], [1, 1, -9.5, 0, 5, 0, -3, 0, 7, -19, -1, 17, 0, 0]],
    [[0, 1, -9.5, 0, 5, 0, -3, 0, 7, -19, -1, 17, 0, 1], [.17, -1, -6.5, 4, 3, 0, -4, 0, 1, -13, -1.2, 17, 0, 1], [.36, 0, -10, -4, 5, 4, -4, 3, -4, -29, -2.5, 17, 17, 1], [.46, 1, -10, -4, 6, 5, -4, 5, -5, -30, -2.7, 17, 15, 1], [.56, 4, -6.5, 7, 9, 0, -5, 0, 13, -10, .42, 19, 0, 1], [.82, 4, -6.2, 7, 9, 0, -5, 0, 13, -9, .4, 19, 0, 1], [1, 1, -9, 2, 4, 0, -3, 0, 8, -14, -.2, 17, 0, 0]],
  ],
  down: [
    [[0, 0, -10, 1, -2, 0, 2, 0, 8, -20, -1, 15, 0, 0], [.26, 1, -9, 3, -2, 0, 3, 1, 11, -25, -1.3, 16, 0, 0], [.45, 0, -8, -1, -5, -1, 4, 0, 4, -11, 1.4, 18, 0, 0], [.64, -1, -7.5, -4, -6, -1, 4, 0, -7, -12, 2.8, 17, 0, 0], [1, 0, -9, -2, -4, 0, 3, 0, -6, -14, 2.9, 16, 0, 0]],
    [[0, 0, -9, -2, -4, 0, 3, 0, -6, -14, 2.9, 16, 0, 0], [.24, -1, -8, -4, -4, 0, 3, 0, -9, -17, 3.3, 16, 0, 0], [.45, 0, -8, 1, -4, 0, 5, -1, 4, -10, 1.5, 18, 0, 0], [.64, 1, -8, 4, -4, 0, 6, -1, 13, -17, .1, 17, 0, 0], [1, 0, -9.5, 1, -3, 0, 3, 0, 9, -18, -.5, 16, 0, 0]],
    [[0, 0, -9.5, 1, -3, 0, 3, 0, 9, -18, -.5, 16, 0, 1], [.17, 0, -6.5, 0, -4, 0, 4, 0, 5, -13, -1, 15, 0, 1], [.36, 0, -10, 0, -4, 4, 4, 3, 1, -33, -1.57, 13, 17, 1], [.46, 0, -10, 0, -4, 5, 4, 4, 1, -34, -1.57, 11, 15, 1], [.505, 0, -8, 0, -5, 2, 5, 2, 1, -23, -1.57, 4, 7, 1], [.51, 0, -8, 0, -5, 2, 5, 2, 1, -22, 1.57, 5, 6, 1], [.56, 0, -6.2, 0, -6, -1, 5, 0, 1, -8, 1.57, 19, 0, 1], [.82, 0, -6, 0, -6, -1, 5, 0, 1, -8, 1.57, 19, 0, 1], [1, 0, -9, 0, -3, 0, 3, 0, 7, -15, .3, 16, 0, 0]],
  ],
  up: [
    [[0, 0, -10, -1, -2, 0, 2, 0, -8, -20, -2.2, 15, 0, 0], [.26, -1, -9, -3, -3, 0, 2, 0, -11, -19, -3.4, 16, 0, 0], [.45, 0, -9, 1, -3, 1, 4, 0, -5, -25, -1.7, 19, 0, 0], [.64, 1, -8.5, 4, -3, 1, 5, 0, 10, -21, -.3, 17, 0, 0], [1, 0, -9.5, 2, -3, 0, 3, 0, 9, -18, .2, 16, 0, 0]],
    [[0, 0, -9.5, 2, -3, 0, 3, 0, 9, -18, .2, 16, 0, 0], [.24, 1, -8.5, 4, -3, 0, 4, 0, 11, -17, .5, 16, 0, 0], [.45, 0, -9, -1, -4, 1, 3, 0, 5, -25, -1.4, 19, 0, 0], [.64, -1, -8.5, -4, -5, 1, 3, 0, -10, -21, -2.8, 17, 0, 0], [1, 0, -9.5, -1, -3, 0, 3, 0, -9, -18, -2.4, 16, 0, 0]],
    [[0, 0, -9.5, -1, -3, 0, 3, 0, -9, -18, -2.4, 16, 0, 1], [.17, 0, -6.5, 0, -4, 0, 4, 0, -5, -14, -2.2, 15, 0, 1], [.36, 0, -10, 0, -4, 4, 4, 3, 0, -33, -1.57, 15, 17, 1], [.46, 0, -10, 0, -4, 5, 4, 4, 0, -33, -1.3, 13, 15, 1], [.56, 0, -6.5, -3, -5, 1, 5, 0, -10, -17, -1.8, 20, 0, 1], [.82, 0, -6.2, -3, -5, 1, 5, 0, -10, -16, -1.8, 20, 0, 1], [1, 0, -9, -1, -3, 0, 3, 0, -8, -16, -2.4, 16, 0, 0]],
  ],
};
// Bram: golpes de machado mais lentos e pesados, sempre com as duas mãos. O passo 3 é o pisão. Só há vista de lado: ele só ataca na batalha.
const SWING_BRAM = [{ dur: .46, hit: .5 }, { dur: .46, hit: .48 }, { dur: .8, hit: .56 }, { dur: .8, hit: .56 }];
GOLPES.bram = [
  [[0, 0, -10, 0, 3, 0, -4, 0, 5, -16, -1.9, 14, 0, 1], [.3, -4, -8, -6, 2, 1, -6, 0, -5, -29, -2.5, 14, 0, 1], [.5, 6, -7, 6, 11, 0, -5, 0, 14, -14, .35, 15, 0, 1], [.68, 6, -6.5, 8, 11, 0, -5, 0, 11, -7, 1.1, 14, 0, 1], [1, 2, -8.5, 3, 7, 0, -4, 0, 4, -11, 1.9, 14, 0, 1]],
  [[0, 2, -8.5, 3, 7, 0, -4, 0, 4, -11, 1.9, 14, 0, 1], [.26, -1, -7, -2, 5, 0, -6, 0, -9, -12, 2.8, 14, 0, 1], [.48, 6, -8, 3, 11, 0, -5, 1, 15, -20, -.15, 15, 0, 1], [.66, 5, -9, -4, 10, 0, -4, 1, 5, -31, -1.7, 14, 0, 1], [1, 1, -9.5, -1, 5, 0, -4, 0, 4, -25, -1.9, 14, 0, 1]],
  [[0, 1, -9.5, -1, 5, 0, -4, 0, 4, -25, -1.9, 14, 0, 1], [.18, -2, -5.5, 5, 3, 0, -5, 0, -2, -11, 2.6, 14, 0, 1], [.38, 0, -10, -6, 6, 5, -5, 4, -5, -31, -2.6, 14, 20, 1], [.47, 1, -10, -6, 7, 6, -5, 5, -6, -32, -2.8, 14, 18, 1], [.56, 6, -5.5, 9, 11, 0, -6, 0, 15, -8, .4, 16, 0, 1], [.82, 6, -5.2, 9, 11, 0, -6, 0, 15, -7.5, .38, 16, 0, 1], [1, 1, -9, 1, 4, 0, -4, 0, 6, -15, -1.6, 14, 0, 1]],
  [[0, 0, -10, 0, 3, 0, -4, 0, 5, -16, -1.9, 14, 0, 0], [.2, 0, -5.5, 4, 5, 0, -6, 0, -3, -10, -2.6, 14, 0, 0], [.4, 0, -10, -3, 8, 8, -5, 7, 8, -27, -1.9, 14, 22, 0], [.48, 0, -10, -2, 8, 8, -5, 7, 9, -26, -1.8, 14, 20, 0], [.56, 0, -4.8, 4, 9, 0, -9, 0, 9, -11, -1.3, 14, 0, 0], [.8, 0, -5, 5, 9, 0, -9, 0, 9, -11, -1.3, 14, 0, 0], [1, 0, -10, 0, 3, 0, -4, 0, 5, -16, -1.9, 14, 0, 0]],
];
const SW = (id, step) => (id === 'bram' ? SWING_BRAM : SWING)[step];
const quadros = (id, dir, step) => id === 'bram' ? [GOLPES.bram[step], SWING_BRAM[step].hit] : id === 'lira' ? [GESTO[step].q, GESTO[step].hit] : [GOLPES[dir][step], SWING[step].hit];
function pose(dir, step, k, id = 'kael') {
  const [K, hitK] = quadros(id, dir, step); let n = 1; while (n < K.length - 1 && k > K[n][0]) n++;
  const a = K[n - 1], b = K[n], q = clamp((k - a[0]) / (b[0] - a[0]), 0, 1), e = b[0] === hitK ? q * q : q * q * (3 - 2 * q); // o golpe acelera até o acerto
  return a.map((v, i) => i === 13 ? v : v + (b[i] - v) * e);
}
// Golpes desenhados (sprites_arte/*_golpes.png, por ferramentas/gemini.py): 3 linhas (corte, de baixo para cima, salto) de 4 quadros
// de 72x64, vistos de lado olhando para a direita, sem a arma (ver MAO). O Kael tem também folhas de frente e de costas; Lira e Bram só usam a vista de lado.
const GOLPE_LIRA = { lanca: 0, ergue: 1, finca: 2 };
function quadroGolpe(id, step, k) {
  const row = id === 'lira' ? GOLPE_LIRA[step] : Math.min(step, 2), h = id === 'lira' ? GESTO[step].hit : SW(id, step).hit;
  const cortes = row === 2 ? [h * .3, h * .85, h + .25] : [h * .5, h * .9, h + .3];
  let n = 0; while (n < 3 && k >= cortes[n]) n++;
  return [row, row === 0 ? [0, 2, 1, 3][n] : n];
}
// Bram na batalha: bram_golpes e bram_poses são só o corpo (ferramentas/bram_arma.py), e a arma equipada entra por trás da mão. Em cada quadro: ponta do cabo x, y e direção da ponta x, y, em pixels da folha; 1 = lâmina para o outro lado.
const GUARDA_BRAM = [134, 188, 99, 127, 1];
const MAO_BRAM = {
  golpes: [[GUARDA_BRAM, [177, 176, 218, 133], [143, 164, 97, 108, 1], GUARDA_BRAM], [GUARDA_BRAM, [175, 191, 213, 129], [182, 158, 203, 88], GUARDA_BRAM], [[133, 191, 101, 130, 1], [148, 72, 96, 106], [147, 198, 206, 213], [148, 213, 200, 171]]],
  poses: [[181, 168, 193, 103], [164, 177, 187, 103], [179, 154, 178, 232, 1], null, [135, 232, 189, 218], null, null, [199, 112, 164, 56]],
};
// Kael e Lira (ferramentas/trio_arma.py lê esta tabela, por isso ela é JSON): guarda da espada ou pé do cajado x, y, ponta x, y e centro de
// cada mão. A arma passa pela frente do corpo e as mãos são redesenhadas por cima. Sem mãos na lista, ela fica atrás do corpo.
const MAO = {"kael":{"golpes":[[[124,172,83,125,130,179,138,188],[190,164,218,142,184,170],[122,146,80,110,130,153],[122,172,81,125,129,178,136,186]],[[124,173,83,126,130,180,139,187],[184,172,222,122,179,182],[190,141,210,86,186,150],[122,173,81,126,130,180,136,188]],[[124,174,84,127,130,181,139,188],[128,94,78,127,136,92],[166,208,224,232,158,204],[164,200,210,166,154,206]]],"golpes_f":[[[112,108,153,47],[116,150,80,92,122,158,130,165],[139,195,78,234,148,191,154,186],[106,191,72,218,114,188]],[[114,166,74,113,122,172,130,180],[178,165,215,108,173,174],[186,128,208,64,182,137],[114,167,75,114,122,174,128,181]],[[115,166,75,112,122,174,129,181],[118,76,68,112,126,72],[166,204,223,232,158,200],[163,194,211,156,154,202]]],"golpes_c":[[[170,112,131,46,176,120],[172,138,207,82,168,145],[165,138,208,94,158,146,151,153],[178,192,213,216,174,188]],[[175,166,213,113,170,174],[109,161,79,105,113,170],[108,124,84,60,112,131],[174,162,204,108,170,172]],[[175,167,213,115,170,176],[172,70,216,102,164,67],[122,208,74,230],[190,167,188,231,190,156]]],"poses":[[185,145,203,92,182,154],[175,144,196,92,170,153,168,161],[178,184,177,235,179,175],null,[155,224,206,236,146,220],null,null,[182,98,162,47,186,107]]},"lira":{"golpes":[[[176,220,86,132,122,170,144,187],[148,201,224,140,186,170],[176,198,80,113,122,150,139,161],[172,220,82,131,120,170,144,187]],[[176,221,84,132,122,171,146,188],[155,218,224,130,178,184,184,174],[164,206,209,86,186,148],[174,221,82,132,120,171,144,188]],[[176,227,85,134,122,171,144,190],[176,70,77,123,133,94],[124,192,216,230,159,206],[142,218,217,168,156,207]]],"poses":[[119,214,205,104,150,172,172,146],[136,220,201,98,156,170,174,148],[179,232,186,109,182,175],null,[110,235,204,228],[166,236,188,114,178,171],null,[209,170,159,61,182,112]]}};
const PUNHO = .71; // altura da guarda na imagem da espada, a partir da ponta
function armaNaMao(x, id, m) { // x na origem do quadro de 72x64
  const nome = EQ[id].arma, im = PECA[nome]; if (!m || !im) return;
  let [bx, by, tx, ty] = m.map(v => v / 4); const d = Math.hypot(tx - bx, ty - by), ux = (tx - bx) / d, uy = (ty - by) / d, h = im.height;
  let L = h * .75; if (id === 'kael') { L = h * clamp(d / (PUNHO * h), .8, 1); bx -= ux * L * (1 - PUNHO); by -= uy * L * (1 - PUNHO); } else if (id === 'lira') L = h * clamp(d / h, .68, .9);
  peca(x, nome, bx, by, bx + ux * L, by + uy * L, id === 'bram' && !!m[4]);
}
// Escudo do Kael na luta: sempre no braço, nunca nas costas. Por quadro: centro x, y e altura, no quadro de 72x64 olhando para a direita;
// 1 = atrás do corpo (o braço dele é o de lá), 2 = largado no chão. A defesa (poses[1]) desenha o próprio, em desenhaPose.
const ESCUDO_LUTA = {
  golpes: [[[45, 45, 15], [46, 46, 16, 1], [45, 44, 15], [45, 45, 15]], [[45, 45, 15], [46, 43, 16, 1], [45, 43, 16, 1], [45, 45, 15]], [[45, 45, 15], [48, 36, 16], [44, 43, 16, 1], [44, 46, 16, 1]]],
  poses: [[26, 46, 16], null, [35, 51, 15], [27, 49, 15], [27, 60, 15, 2], [43, 48, 15], [29, 49, 15], [28, 39, 15]],
};
const escudoLuta = (id, folha, a, b) => { if (!BT || id !== 'kael' || !EQ.kael.escudo) return null; const t = ESCUDO_LUTA[folha]?.[a]; return (b === undefined ? t : t?.[b]) || null; };
function escudoNoBraco(x, [cx, cy, h, modo]) {
  if (modo !== 2) return shieldDiag(x, cx, cy, 1, h);
  x.save(); x.translate(cx, cy); x.scale(1, .42); shieldBack(x, 0, 0, 0, h / 2.1 - 1); x.restore();
}
function quadroArmado(x, im, sx, sy, id, m, esc) { // corpo, arma equipada e, na luta, o escudo (esc) num quadro de 72x64
  if (esc?.[3]) escudoNoBraco(x, esc);
  corpoArmado(x, im, sx, sy, id, m);
  if (esc && !esc[3]) escudoNoBraco(x, esc);
}
function corpoArmado(x, im, sx, sy, id, m) {
  const frente = id !== 'bram' && m?.length > 4 && EQ[id].arma; if (!frente || id === 'lira') armaNaMao(x, id, m); // a copa do cajado fica atrás do cabelo
  x.drawImage(im, sx, sy, 72, 64, 0, 0, 72, 64); if (!frente) return;
  const p = m.map(v => v / 4), maos = []; for (let i = 4; i < p.length; i += 2) maos.push([p[i], p[i + 1]]);
  x.save();
  if (id === 'lira') { // na frente do corpo passa só o cabo, da mão de cima para baixo
    const longe = ([a, b]) => Math.hypot(a - p[2], b - p[3]), [hx, hy] = maos.reduce((a, b) => longe(b) < longe(a) ? b : a, [p[0], p[1]]), d = Math.hypot(hx - p[0], hy - p[1]) || 1, ux = (hx - p[0]) / d, uy = (hy - p[1]) / d, fx = p[0] - ux * 5, fy = p[1] - uy * 5;
    x.beginPath(); for (const [a, b] of [[hx - uy * 6, hy + ux * 6], [hx + uy * 6, hy - ux * 6], [fx + uy * 6, fy - ux * 6], [fx - uy * 6, fy + ux * 6]]) x.lineTo(a, b); x.clip();
  }
  armaNaMao(x, id, m); x.restore(); x.save(); x.beginPath(); for (const [a, b] of maos) { x.moveTo(a + 1.7, b); x.arc(a, b, 1.7, 0, 7); } x.clip(); x.drawImage(im, sx, sy, 72, 64, 0, 0, 72, 64); x.restore();
}
function corpo(x, dir, step, k, id) {
  if (!EQ[id].arma) return x.drawImage(IMG[id === 'kael' ? 'kael' : 'f_' + id], 0, SPR.rows.side_walk * (id === 'bram' ? 52 : 48), 40, id === 'bram' ? 52 : 48, -20, id === 'bram' ? -50 : -46, 40, id === 'bram' ? 52 : 48); // sem arma: só a passada do golpe
  let [row, col] = quadroGolpe(id, step, k);
  const fc = id === 'kael' && (dir === 'down' ? 'f' : dir === 'up' ? 'c' : ''); // de frente e de costas (ferramentas/golpes_fc.py): quadros já em ordem
  if (fc) { if (row === 0) col = [0, 2, 1, 3][col]; if (fc === 'c' && row === 0 && col === 2) row = 2; } // de costas, o acerto do corte usa a espada já embaixo
  const folha = fc ? 'golpes_' + fc : EQ[id].arma === 'clava' ? 'golpes2' : 'golpes'; // a clava tem folha própria, já com ela na mão (ferramentas/golpes_novos.py)
  x.save(); x.translate(-36, -60); quadroArmado(x, IMG[id + '_' + folha], col * 72, row * 64, id, (id === 'bram' ? MAO_BRAM : MAO[id])[folha]?.[row][col], escudoLuta(id, folha, row, col)); x.restore();
}
function drawGolpe(x, X, Y, dir, flip, step, k, id = 'kael', flash = 0) {
  const p = pose(id === 'lira' ? 'side' : dir, step, k, id), L = p[12] * .6; if (id === 'kael' && dir !== 'side') flip = false;
  X = Math.round(X); Y = Math.round(Y); shadow(x, X + (flip ? -1 : 1) * p[1], Y, 8 - L * .2); x.save(); x.translate(X, Y); if (flip) x.scale(-1, 1);
  x.translate(Math.round(p[1]), -Math.round(L));
  corpo(x, dir, step, k, id);
  if (flash > 0) { x.save(); x.globalAlpha = Math.min(1, flash); x.globalCompositeOperation = 'lighter'; corpo(x, dir, step, k, id); corpo(x, dir, step, k, id); x.restore(); }
  x.restore();
}
// ----- impacto da finalização: clarão, corte que corre à frente, rachaduras, onda de poeira e lascas -----
const IMPACTOS = [], PONTA = { side: [27, 0], down: [1, 10], up: [-9, -14] };
function impacto(x, y, dir, flip) {
  const f = dir === 'side' ? (flip ? Math.PI : 0) : dir === 'up' ? -Math.PI / 2 : Math.PI / 2, fora = room.outdoor, cor = fora ? ['#6a4c30', '#8a6a44', '#4a7a2c', '#7aaa48', '#a89a80'] : ['#7a4a28', '#a06a3c', '#5a341c', '#c89a5a'];
  const trinca = (ang, L) => { const p = [[0, 0]]; for (let d = 0, a = ang; d < L; d += 4) { a = ang + (Math.random() - .5) * 1.1; const u = p[p.length - 1]; p.push([u[0] + Math.cos(a) * 4, u[1] + Math.sin(a) * 4 * .6]); } return p; };
  IMPACTOS.push({ x, y, f, t0, tr: [0, -.55, .6, -1.2, 1.25, 2.6, -2.5].map((a, i) => trinca(f + a, i === 0 ? 30 : i < 3 ? 20 : i < 5 ? 13 : 8)), pt: Array.from({ length: 30 }, () => { const a = f + (Math.random() - .5) * 3.4, v = 25 + Math.random() * 75; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, vz: 50 + Math.random() * 100, s: Math.random() < .3 ? 2 : 1, c: cor[(Math.random() * cor.length) | 0] }; }) });
}
function listaImpactos(list) {
  for (let i = IMPACTOS.length - 1; i >= 0; i--) if (t0 - IMPACTOS[i].t0 > 1.3) IMPACTOS.splice(i, 1);
  efxNoChao(list);
  for (const m of IMPACTOS) { list.push({ y: m.y - 24, f: () => impactoChao(g, m) }); list.push({ y: m.y + 40, f: () => impactoAr(g, m) }); }
}
function impactoChao(x, m) {
  const t = t0 - m.t0, some = t > .7 ? Math.max(0, 1 - (t - .7) / .6) : 1, cres = Math.min(1, t / .09); x.save(); x.translate(m.x, m.y);
  ell(x, 0, 0, 10 * cres, 4.5 * cres, `rgba(30,18,10,${.4 * some})`);
  for (const [cor, w, d] of [[`rgba(255,225,170,${.35 * some})`, 1, 1], [`rgba(24,14,8,${.9 * some})`, 1.7, 0]]) { x.strokeStyle = cor; x.lineWidth = w; for (const p of m.tr) { const n = Math.max(2, Math.ceil(p.length * cres)); x.beginPath(); x.moveTo(p[0][0], p[0][1] + d); for (let i = 1; i < n && i < p.length; i++) x.lineTo(p[i][0], p[i][1] + d); x.stroke(); } }
  if (t < .45) { const k = 1 - Math.pow(1 - t / .45, 2); for (const [q, c] of [[1, '255,240,205'], [.72, '190,160,115']]) { x.strokeStyle = `rgba(${c},${.85 * (1 - k)})`; x.lineWidth = 2.6 * (1 - k) + .5; x.beginPath(); x.ellipse(0, 0, 6 + 38 * k * q, 3 + 19 * k * q, 0, 0, 7); x.stroke(); } }
  x.restore();
}
function impactoAr(x, m) {
  const t = t0 - m.t0, c = Math.cos(m.f), s = Math.sin(m.f); x.save(); x.translate(m.x, m.y);
  for (let i = 0; i < 9; i++) { const k = t / .6; if (k > 1) break; const a = i / 9 * 6.28, d = 8 + 26 * (1 - (1 - k) * (1 - k)); ell(x, Math.cos(a) * d, Math.sin(a) * d * .5 - k * 7, 5 * (1 - k * .5), 3.6 * (1 - k * .5), `rgba(214,190,150,${.42 * (1 - k)})`); } // poeira
  for (const p of m.pt) { const z = p.vz * t - 210 * t * t; if (z < 0 && t > .1) continue; R(x, p.c, p.vx * t, p.vy * t - z, p.s, p.s); }
  x.globalCompositeOperation = 'lighter';
  if (t < .24) { const k = t / .24, d = 34 * k; x.strokeStyle = `rgba(255,248,215,${.9 * (1 - k)})`; x.lineCap = 'round'; for (const [w, h] of [[3.4, 15], [1.4, 20]]) { x.lineWidth = w * (1 - k * .6); x.beginPath(); if (Math.abs(c) > .5) { x.moveTo(c * (d - 7), -h); x.quadraticCurveTo(c * (d + 7), -h * .5, c * d, 1); } else { x.moveTo(-h * .7, s * (d - 6) * .7); x.quadraticCurveTo(0, s * (d + 8) * .7, h * .7, s * (d - 6) * .7); } x.stroke(); } } // o corte segue em frente
  if (t < .15) { const k = 1 - t / .15; glow(x, 0, -3, 18 * k + 5, '255,226,170', .8 * k); x.strokeStyle = `rgba(255,255,235,${k})`; x.lineWidth = 1.6; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + .2, L = (i % 2 ? 10 : 18) * (1.3 - k * .5); x.beginPath(); x.moveTo(Math.cos(a) * 4, Math.sin(a) * 3 - 3); x.lineTo(Math.cos(a) * L, Math.sin(a) * L * .75 - 3); x.stroke(); } }
  x.restore();
}
function blade(x, x0, y0, x1, y1, item = EQ.kael.arma) { const L = Math.hypot(x1 - x0, y1 - y0) || 1; peca(x, item || 'espada', x0 - (x1 - x0) / L * 3.5, y0 - (y1 - y0) / L * 3.5, x1, y1); }
function staff(x, sx, y0, y1, item = EQ.lira.arma) {
  peca(x, item || 'cajado', sx, y1, sx, y0 - 6);
  if (item === 'cajadoruna') glowW(x, sx, y0 - 2, 9, '120,230,255', .45 + .15 * Math.sin(t0 * 3)); else glowW(x, sx, y0 - 2, 7, '170,255,140', .35 + .15 * Math.sin(t0 * 3));
}
function axe(x, x0, y0, x1, y1, f, item = EQ.bram.arma) { const L = Math.hypot(x0 - x1, y0 - y1) || 1; peca(x, item || 'machadinha', x1, y1, x0 + (x0 - x1) / L * 4, y0 + (y0 - y1) / L * 4, f < 0); }
// ----- tela de equipamento (menu de pausa) -----
let eqWho = 'kael';
// ---------- Inventário: Mochila, Equipamentos, Itens de missão e Materiais ----------
// usa: o que o consumível faz (alvo; pv e pm: [mínimo, parte do total]; est: efeito de ESTADOS; el e dano: bomba; volta: levanta caído). ef: a frase que explica.
// Regra do Igor (27/12): cada consumível tem função própria, nada de vários itens que só curam. Item novo: uma linha aqui, em ITENS_BAT, em MATS e o desenho em ui/item_*.png (ferramentas/consumiveis.py).
const INFO = {
  erva: { nome: 'Erva Medicinal', aba: 'mochila', tem: () => BAG.erva, tira: () => BAG.erva--, usa: { alvo: 'aliado', pv: [20, .25], limpa: 1 }, ef: 'Cura um pouco e tira veneno, queimadura e outros efeitos ruins.', desc: 'Folhas amargas que fecham feridas e limpam o sangue.' },
  amora: { aba: 'mochila', usa: { alvo: 'aliado', est: 'regen' }, ef: 'Regeneração: recupera um pouco de PV em cada uma das 3 próximas vezes.', desc: 'Doce e madura. Vai dando energia aos poucos.' },
  cogumelo: { aba: 'mochila', usa: { alvo: 'aliado', pm: [6, .2] }, ef: 'Recupera um pouco de PM de um amigo.', desc: 'Tem gosto de terra molhada e clareia a mente.' },
  pocao: { aba: 'mochila', usa: { alvo: 'aliado', pv: [45, .5] }, ef: 'Recupera pelo menos metade do PV de um amigo.', desc: 'Feita na Oficina do Elias, com essência e amoras.' },
  tonico: { aba: 'mochila', usa: { alvo: 'aliado', pm: [15, .5] }, ef: 'Recupera pelo menos metade do PM de um amigo.', desc: 'Feito na Oficina do Elias. Amargo, mas devolve a magia.' },
  espeto: { aba: 'mochila', usa: { alvo: 'aliado', est: 'forca' }, ef: 'Força: ataque e magia 25% maiores nas 3 próximas vezes.', desc: 'Carne assada na brasa. Ninguém luta bem de barriga vazia, diz o Bram.' },
  brasa: { aba: 'mochila', usa: { alvo: 'todos', el: 'fogo', dano: [10, 3.5] }, ef: 'Fogo em todos os inimigos. Pode deixar queimadura.', desc: 'Um frasco que esquenta a mão. Jogue longe.' },
  fumaca: { aba: 'mochila', campo: 'calma', usa: { alvo: 'fuga', fuga: 1 }, ef: 'Na luta, foge na certa. No mapa, afasta os encontros por um bom trecho.', desc: 'Faz uma nuvem grossa e cheira a cogumelo queimado.' },
  isca: { aba: 'mochila', campo: 'isca', ef: 'No capim alto, atrai logo um bando com um inimigo brilhante e mais chance de raros.', desc: 'Um bolinho de carne e amora. As criaturas sentem o cheiro de longe.' },
  polume: { aba: 'mochila', usa: { alvo: 'todos', el: 'luz', dano: [8, 3], est: 'cego' }, ef: 'Luz em todos os inimigos. Eles ficam cegos e erram mais golpes.', desc: 'Pó de pena de coruja-lume. Brilha até de olho fechado.' },
  aurora: { aba: 'mochila', usa: { alvo: 'caido', volta: .5 }, ef: 'Levanta um amigo desmaiado com metade do PV.', desc: 'Feito com a flor que abre à noite. Tem cheiro de manhã.' },
  unguento: { aba: 'mochila', campo: 'grupo', usa: { alvo: 'grupo', est: 'pele' }, ef: 'Proteção no time todo: defesa 40% maior nas 3 próximas vezes.', desc: 'Casca moída com raiz. Deixa a pele dura como tronco.' },
  trovao: { aba: 'mochila', usa: { alvo: 'inimigo', el: 'raio', dano: [22, 8], est: 'tonto' }, ef: 'Raio forte em um inimigo, que perde a vez. Chefes não ficam atordoados.', desc: 'Um cristal da montanha com uma tempestade dentro.' },
  teia: { aba: 'mochila', usa: { alvo: 'todos', est: 'lento' }, ef: 'Lentidão: todos os inimigos demoram mais para agir.', desc: 'Líquen e lã trançados. Gruda em tudo.' },
  elixir: { aba: 'mochila', campo: 'grupo', usa: { alvo: 'grupo', pv: [60, .6], pm: [20, .6], limpa: 1 }, ef: 'Recupera boa parte do PV e do PM do time todo e tira efeitos ruins.', desc: 'Raro. Guarda a neve, o gelo e o sol do Pico em um só gole.' },
  runaguardiao: { nome: 'Runa do Guardião', aba: 'missao', tem: () => flags.guardiao ? 1 : 0, desc: 'Estava no peito do Guardião de Musgo. Tem a mesma marca do pingente do avô do Kael.' },
  pingente: { nome: 'Pingente de Ferro', aba: 'missao', tem: () => OWN.has('pingente') ? 1 : 0, desc: 'Era do avô do Kael. A runa é igual à da pedra velha perto da floresta. Também pode ser equipado como acessório.' },
  pao: { nome: 'Pão de mel', aba: 'missao', tem: () => flags.pao && !flags.trio ? 1 : 0, desc: 'Feito pela Vó Maren. É para levar ao Bram, na praça.' },
  carne: { aba: 'materiais', desc: 'Deixada por animais do campo. Serve para fazer alimentos.' },
  essencia: { aba: 'materiais', desc: 'Um resto de magia que ainda brilha. Serve para fazer poções.' },
  metal: { aba: 'materiais', desc: 'Lascas duras de casca e minério. Bom para os equipamentos do Kael.' },
  runa: { aba: 'materiais', desc: 'Pedra gravada que guarda magia. Boa para os equipamentos da Lira.' },
  madeira: { aba: 'materiais', desc: 'Galhos firmes e secos. Bons para os equipamentos do Bram.' },
  moeda: { aba: 'materiais', desc: 'Dinheiro de Aurélia. Vai servir nas lojas.' },
  raiz: { aba: 'materiais', desc: 'Cresce na margem do rio Claro. Serve para fazer poções.' },
  casca: { aba: 'materiais', desc: 'Casca dura como couro, deixada pelas raízes-andantes. Pode reforçar armaduras.' },
  pena: { aba: 'materiais', desc: 'Pena de coruja-lume. Ainda brilha no escuro.' },
  presa: { aba: 'materiais', desc: 'Presa de um Lobo de Casca. Boa para afiar e reforçar armas.' },
  seiva: { aba: 'materiais', desc: 'Seiva da floresta antiga. Serve para fazer poções fortes.' },
  chifre: { aba: 'materiais', desc: 'Lasca do chifre do Ancião, com a runa ainda acesa.' },
  prata: { aba: 'materiais', desc: 'Flor prateada da Floresta da Névoa. Serve para fazer poções fortes.' },
  mirtilo: { aba: 'mochila', usa: { alvo: 'aliado', est: 'pressa' }, ef: 'Pressa: a vez chega mais rápido por 3 vezes.', desc: 'Azedo e gelado. Desperta o corpo inteiro.' },
  dourado: { aba: 'mochila', xp: [2, 5], desc: 'Cogumelo raro e quente. Quem come aprende mais rápido: o grupo ganha o dobro de experiência nas próximas 5 batalhas.' },
  chifrepedra: { aba: 'materiais', desc: 'Chifre pesado de um Cabrito de Rocha. Serve para reforçar armas.' },
  penagelo: { aba: 'materiais', desc: 'Pena da Águia do Vento. Leve e fria.' },
  nucleo: { aba: 'materiais', desc: 'Coração de um Golem de Gelo. Nunca derrete.' },
  la: { aba: 'materiais', desc: 'Lã grossa da montanha. Daria um bom agasalho.' },
  garra: { aba: 'materiais', desc: 'Garra de cristal do Senhor do Pico.' },
  edelvais: { aba: 'materiais', desc: 'Flor branca que só nasce na neve. Serve para fazer poções fortes.' },
  azulina: { aba: 'mochila', usa: { alvo: 'aliado', est: 'pele' }, ef: 'Proteção: defesa 40% maior nas 3 próximas vezes.', desc: 'Doce e gelada. A pele fica firme como gelo.' },
  liquen: { aba: 'materiais', desc: 'Líquen prateado das pedras altas. Serve para fazer poções.' },
  cristal: { aba: 'materiais', desc: 'Cristal azul da montanha. Guarda um brilho frio.' },
  lume: { aba: 'materiais', desc: 'Flor rara que acende à noite. Serve para fazer poções fortes.' },
};
INFO.mapacampos = { nome: 'Mapa dos Campos do Leste', aba: 'missao', tem: () => temMapaCampos() ? 1 : 0, desc: 'O Guardião de Musgo o protegia. Mostra a rota inteira no mapa (M).' };
INFO.diario = { aba: 'mochila', nome: 'Diário do Kael', desc: 'Um caderno de capa de couro. Tudo o que o grupo encontra fica anotado aqui, por categoria.', tem: () => 1 };
for (const k in INFO) { const o = INFO[k]; o.nome ||= MATS[k]; o.tem ||= () => MAT[k] || 0; o.tira ||= () => { MAT[k]--; if (!MAT[k]) delete MAT[k]; flags.mat = { ...MAT }; }; }
const ABAS = [['mochila', 'Mochila'], ['equip', 'Equipamentos'], ['golpes', 'Golpes'], ['missao', 'Itens de missão'], ['materiais', 'Materiais']], VAZIO = { mochila: 'A mochila está vazia. Colha plantas nos campos para encher.', missao: 'Nenhum item de missão agora.', materiais: 'Nenhum material ainda. Inimigos e plantas raras deixam materiais.' };
let invAba = 'mochila', invItem = '', invFoco = '', invDireto = false; // invDireto: aberto pelo atalho, então fecha direto no jogo
const ICONES_PNG = new Set('obj_gude obj_lingote obj_carta obj_marco obj_embrulho obj_caixinha obj_saquinho cordaogude brochecoruja medalhaforja brocheflores sinopico espeto brasa fumaca isca polume aurora unguento trovao teia elixir diario mapacampos chifrepedra penagelo nucleo la garra edelvais azulina liquen cristal casca pena presa seiva chifre prata mirtilo dourado espada espadaref cajado cajadoruna machadinha clava escudo escudocasca pingente amuleto erva amora cogumelo pocao tonico runaguardiao pao carne essencia metal runa madeira moeda raiz lume'.split(' '));
const icone = k => ICONES_PNG.has(k) ? `ui/item_${k}.png` : desenhaIcone(k); // desenhos em icones.js
// ---------- Mapa (M): o que já foi visto aparece; o resto fica coberto ----------
const LUGARES = [ // [id, nome, x, y] — cada um entra no mapa quando o grupo chega perto
  ['kael', 'Casa de Kael', 235, 200], ['praca', 'Praça e fonte', 610, 470], ['padaria', 'Padaria da Rosa', 895, 200], ['tobias', 'Cabana do Tobias', 1115, 210], ['eden', 'Taverna Eden Beer', 1422, 230], ['tereza', 'Casa da Tereza', 1665, 215],
  ['joaquim', 'Casa do Joaquim', 1370, 630], ['marta', 'Cabana da Marta', 1635, 630], ['poco', 'Poço', 1472, 410], ['lago', 'Lago dos patos', 180, 640], ['aboboras', 'Abóboras do concurso', 836, 415], ['espantalho', 'Espantalho', 1126, 555],
  ['pedra', 'Pedra rúnica', 948, 728], ['portao', 'Portão da floresta', 880, 740], ['oeste', 'Estrada do Oeste (fechada)', 60, 470], ['norte', 'Caminho da Serra (fechado)', 1240, 120],
  ...SEGREDOS.filter(q => q.id !== 'ruina').map(q => [q.id, q.nome, q.x, q.y]),
  ['placa', 'Placa dos Campos', 1830, 450], ['ruina', 'Círculo das pedras', 1892, 140], ['carroca', 'Carroça na estrada', 1970, 430], ['capim', 'Capim alto', 2190, 540], ['ponte', 'Ponte do rio Claro', 2540, 478], ['leste', 'Margem leste', 2660, 470],
];
const CEL = 100;
function marcaMapa() { // chamado a cada quadro: abre o mapa em volta do Kael
  if (AREAS[P.room]) return;
  if (P.room !== 'vila') { const v = flags.mapa ||= {}; for (let i = 0; i <= 4; i++) for (let j = 1; j <= 3; j++) v[i + ',' + j] = 1; return; } // dentro de casa, o quintal já é conhecido
  const v = flags.mapa ||= {}, cx = Math.floor(P.x / CEL), cy = Math.floor(P.y / CEL);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 1; j++) v[(cx + i) + ',' + (cy + j)] = 1;
  const l = flags.lugar ||= {}; for (const [id, nome, x, y] of LUGARES) if (!l[id] && Math.hypot(x - P.x, (y - P.y) * 1.2) < 130) { l[id] = 1; if (l.visto && !naRotaSemMapa(x)) toast('Mapa: ' + nome); }
  l.visto = 1;
}
let MAPA = { vista: 'mundo', sel: null, base: null };
const temMapaCampos = () => !!flags.guardiao; // cada rota: o mapa dela é um dos prêmios do protetor
const naRotaSemMapa = x => x > VILLW && !temMapaCampos();
const achado = id => { const l = LUGARES.find(l => l[0] === id); if (l && l[2] > VILLW) return temMapaCampos(); return id === 'kael' || !!flags.lugar?.[id]; };
function baseMapa() {
  if (MAPA.base) return MAPA.base; const r = rooms.vila, [c, x] = mk(VW, VH); x.drawImage(r.bg, 0, 0);
  for (const it of [...r.props.map(pr => ({ y: pr.y, f: () => { pr.d(x); pr.a?.(x); } })), ...TREES.map(t => ({ y: t.y, f: () => drawTree(x, t) })), ...BUSH.map(b => ({ y: b.y, f: () => drawBush(x, b) })), ...(TGS ? [...TGR].map(([row]) => ({ y: row + 4.9, f: () => { for (let X = 0; X < VW; X += W) drawTallRow(x, row, X); } })) : [])].sort((a, b) => a.y - b.y)) it.f(); // casas, árvores, barracas e cercas como no jogo
  return (MAPA.base = c);
}
const posKael = () => P.room === 'vila' ? [P.x, P.y] : AREAS[P.room] ? [882, 730] : [235, 250];
function desenhaMapa() {
  if (AREAS[MAPA.vista]) return desenhaMapaMata();
  if (MAPA.vista !== 'vila' && MAPA.vista !== 'campos' && ARTE_MAPA.complete && ARTE_MAPA.width) return desenhaMundo();
  const cid = MAPA.vista === 'vila', OX = cid ? 0 : VILLW, W0 = cid ? VILLW : VW - VILLW, k = 900 / W0, cv = $('mapaCv'); cv.width = 900; cv.height = Math.round(VH * k); const x = cv.getContext('2d'), aqui = X => X >= OX && X < OX + W0; // vila e campos: um mapa para cada
  x.imageSmoothingEnabled = true; x.drawImage(baseMapa(), OX, 0, W0, VH, 0, 0, cv.width, cv.height);
  x.fillStyle = 'rgba(232,206,150,.14)'; x.fillRect(0, 0, cv.width, cv.height);
  x.translate(-OX * k, 0); // daqui em diante, coordenadas do mundo
  const [f, fx] = mk(Math.ceil(VW / CEL) + 2, Math.ceil(VH / CEL) + 2); // névoa de baixa resolução, ampliada com bordas suaves
  for (let i = 0; i < f.width; i++) for (let j = 0; j < f.height; j++) if ((i - 1) * CEL >= VILLW ? !temMapaCampos() : !flags.mapa?.[(i - 1) + ',' + (j - 1)]) { fx.fillStyle = '#0d1b1c'; fx.fillRect(i, j, 1, 1); }
  x.drawImage(f, -CEL * k, -CEL * k, f.width * CEL * k, f.height * CEL * k);
  const txt = (t, X, Y, tam, cor) => { x.font = `600 ${tam}px "Pixelify Sans", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4; x.strokeStyle = 'rgba(8,16,16,.9)'; x.lineJoin = 'round'; x.strokeText(t, X, Y); x.fillStyle = cor; x.fillText(t, X, Y); };
  for (const p of PONTOS) if (p.sala === 'vila' && aqui(p.x) && !naRotaSemMapa(p.x) && flags.colhe?.[p.id]) ell(x, p.x * k, p.y * k, 3, 3, falta(p) ? '#8a9a8a' : '#b0f070');
  for (const q of SEGREDOS) if (aqui(q.x) && !naRotaSemMapa(q.x) && flags.baus?.[q.id]) { R(x, '#1a0c04', q.x * k - 6, q.y * k - 6, 12, 10); R(x, '#f0c060', q.x * k - 5, q.y * k - 5, 10, 8); R(x, '#4a2a14', q.x * k - 5, q.y * k - 2, 10, 2); }
  if (cid) { const postos = []; // cada lugar leva o nome escrito; se bater em outro nome, sobe
    listaCidade().forEach(([id, nome, X, Y]) => { const on = MAPA.sel === id, px0 = X * k, py0 = Y * k; ell(x, px0, py0, on ? 8 : 6, on ? 8 : 6, '#10201f'); ell(x, px0, py0, on ? 6 : 4, on ? 6 : 4, on ? '#f0c060' : '#c07a3e');
      const t = nome.replace(/ \(.*\)$/, ''); x.font = '600 13px "Pixelify Sans", monospace'; const w = x.measureText(t).width + 6, tx = clamp(px0, w / 2, 900 - w / 2);
      let ty = py0 + 15; for (const d of [15, -14, 29, -28, 43]) { ty = py0 + d; if (!postos.some(([a, b, c]) => Math.abs(a - tx) < (c + w) / 2 && Math.abs(b - ty) < 13)) break; }
      postos.push([tx, ty, w]); txt(t, tx, ty, 13, on ? '#ffe08a' : '#fff6dc'); }); }
  else {
    if (flags.areas?.campos) { txt('Campos do Leste', 2180 * k, 300 * k, 22, '#f0c060'); if (temMapaCampos()) txt('rio Claro', 2595 * k, 200 * k, 14, '#a8e0e8'); else { txt('sem mapa', 2250 * k, 420 * k, 17, '#d8c8a0'); txt('vença o protetor', 2250 * k, 500 * k, 14, '#d8c8a0'); } }
    txt('?', 2660 * k, 620 * k, 22, '#d8c8a0');
    const sel = LUGARES.find(l => l[0] === MAPA.sel); if (sel && aqui(sel[2])) ell(x, sel[2] * k, sel[3] * k, 7, 7, '#f0c060');
  }
  const am = principal()?.alvo?.(); if (am) { const [ax, ay] = am[2] === 'vila' ? am : [235, 215]; if (aqui(ax)) { const X = ax * k, Y = ay * k - 24; x.save(); x.translate(X, Y); x.rotate(Math.PI / 4); R(x, '#10201f', -9, -9, 18, 18); R(x, '#f0c060', -7, -7, 14, 14); x.restore(); x.font = '900 14px Nunito, sans-serif'; x.fillStyle = '#3a2408'; x.fillText('!', X, Y + 1); } }
  const [px0, py0] = posKael(); if (aqui(px0)) { ell(x, px0 * k, py0 * k, 9, 9, '#10201f'); ell(x, px0 * k, py0 * k, 7, 7, '#fff6dc'); ell(x, px0 * k, py0 * k, 4, 4, '#d83828'); txt('Kael', px0 * k, py0 * k - 17, 13, '#fff6dc'); }
}
// mapa do mundo ilustrado (titulo/mapa.jpg): nuvens cobrem o que ainda não foi visitado
const ARTE_MAPA = new Image(); ARTE_MAPA.src = 'titulo/mapa.jpg';
const noMundo = (X, Y) => X < VILLW ? [.16 + X / VILLW * .28, .30 + Y / VH * .30] : [.44 + (X - VILLW) / (VW - VILLW) * .28, .28 + Y / VH * .30]; // ponto da vila ou dos campos, em fração da ilustração
function desenhaMundo() {
  const cv = $('mapaCv'), w = cv.width = 1200, h = cv.height = 675, x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(ARTE_MAPA, 0, 0, w, h);
  const nuvem = (fx, fy, rx, ry) => { const q = rng((fx * 997 + fy * 131) | 0); for (let i = 0; i < 70; i++) { const X = (fx + (q() - .5) * rx * 1.7) * w, Y = (fy + (q() - .5) * ry * 1.7) * h, R0 = 34 + q() * 46, g0 = x.createRadialGradient(X, Y, 0, X, Y, R0); g0.addColorStop(0, 'rgba(214,208,192,.96)'); g0.addColorStop(.65, 'rgba(196,190,176,.8)'); g0.addColorStop(1, 'rgba(196,190,176,0)'); x.fillStyle = g0; x.fillRect(X - R0, Y - R0, R0 * 2, R0 * 2); } };
  const txt = (t, fx, fy, tam, cor) => { x.font = `600 ${tam}px "Pixelify Sans", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 5; x.strokeStyle = 'rgba(30,18,8,.92)'; x.lineJoin = 'round'; x.strokeText(t, fx * w, fy * h); x.fillStyle = cor; x.fillText(t, fx * w, fy * h); };
  const A = flags.areas || {}, regioes = [['campos', 'Campos do Leste', .57, .44, .13, .15], ['mata', 'Floresta da Névoa', .42, .79, .2, .13], ['monte', 'Montanha do Pico', .80, .64, .13, .2]];
  for (const [id, nome, fx, fy, rx, ry] of regioes) if (!A[id]) { nuvem(fx, fy, rx, ry); txt('?', fx, fy, 40, '#f4ead0'); }
  if (flags.mapa?.['8,4']) txt('Vila de Aurélia', .29, .245, 27, '#ffd27a');
  for (const [id, nome, fx] of regioes) if (A[id]) txt(nome, fx, id === 'campos' ? .27 : id === 'mata' ? .93 : .36, 25, '#ffd27a');
  const sel = LUGARES.find(l => l[0] === MAPA.sel); if (sel && sel[2] >= VILLW) { const [a, b] = noMundo(sel[2], sel[3]); ell(x, a * w, b * h, 11, 11, '#2a1808'); ell(x, a * w, b * h, 8, 8, '#f0c060'); }
  const onde = (X, Y, sala) => sala === 'mata' ? [.45, .79] : sala === 'monte' ? (Y < 500 ? [.855, .47] : [.77, .72]) : sala === 'vila' ? noMundo(X, Y) : noMundo(235, 215);
  const am = principal()?.alvo?.(); if (am) { const [a, b] = onde(am[0], am[1], am[2]); x.save(); x.translate(a * w, b * h - 34); x.rotate(Math.PI / 4); R(x, '#2a1808', -12, -12, 24, 24); R(x, '#f0c060', -9, -9, 18, 18); x.restore(); x.font = '900 20px Nunito, sans-serif'; x.fillStyle = '#3a2408'; x.fillText('!', a * w, b * h - 33); }
  const [a, b] = onde(P.x, P.y, P.room); ell(x, a * w, b * h, 13, 13, '#2a1808'); ell(x, a * w, b * h, 10, 10, '#fff6dc'); ell(x, a * w, b * h, 6, 6, '#d83828'); txt('Kael', a, b - 25 / h, 19, '#fff6dc');
}
const listaCidade = () => LUGARES.filter(l => l[2] < VILLW && achado(l[0]));
function desenhaMapaMata() {
  if (falta_(MAPA.vista)) return carrega(MAPA.vista).then(renderMapa, semRede);
  const r = rooms[MAPA.vista], k = .5, cv = $('mapaCv'); cv.width = r.w * k; cv.height = r.h * k; const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(r.bg, 0, 0, cv.width, cv.height);
  x.save(); x.scale(k, k); for (const p of [...r.props].sort((a, b) => a.y - b.y)) p.a(x); x.restore();
  if (P.room === MAPA.vista) { ell(x, P.x * k, P.y * k, 8, 8, '#10201f'); ell(x, P.x * k, P.y * k, 6, 6, '#fff6dc'); ell(x, P.x * k, P.y * k, 3.5, 3.5, '#d83828'); }
}
function renderMapa() {
  if (AREAS[MAPA.vista]) { $('mapaTit').textContent = AREAS[MAPA.vista].nome; $('mapaL').innerHTML = '<button data-v="mundo" data-k="v:mundo">‹ Voltar ao mundo</button>'; $('mapaDica').textContent = AREAS[MAPA.vista].mapa; desenhaMapa(); const f = $('mapaL').querySelector('button'); if (document.body.classList.contains('kb')) f.classList.add('foco'); return; }
  const cid = MAPA.vista === 'vila', b = (at, t, on) => `<button ${at} class="${on ? 'on' : ''}">${t}</button>`;
  $('mapaTit').textContent = cid ? 'Vila de Aurélia' : MAPA.vista === 'campos' ? 'Campos do Leste' : 'Mapa';
  if (cid) { const l = listaCidade(); $('mapaL').innerHTML = b('data-v="mundo" data-k="v:mundo"', '‹ Voltar ao mundo') + l.map(([id, nome], n) => b(`data-l="${id}" data-k="l:${id}"`, nome, MAPA.sel === id)).join(''); $('mapaDica').textContent = `${l.length} de ${LUGARES.filter(q => q[2] < VILLW).length} lugares descobertos`; }
  else { const campos = LUGARES.filter(l => l[2] > VILLW && achado(l[0]));
    $('mapaL').innerHTML = '<u>Cidades</u>' + b('data-v="vila" data-k="v:vila"', 'Vila de Aurélia <span>›</span>') + (flags.areas?.campos ? '<u>Rotas</u><h5>Campos do Leste</h5>' + (temMapaCampos() ? (MAPA.vista === 'campos' ? b('data-v="mundo" data-k="v:mundo"', '‹ Voltar ao mundo') : b('data-v="campos" data-k="v:campos"', 'Abrir o mapa <span>›</span>')) : '') + campos.map(([id, nome]) => b(`data-l="${id}" data-k="l:${id}"`, nome, MAPA.sel === id)).join('') : '') + (flags.areas?.mata ? '<h5>Floresta da Névoa</h5>' + (flags.anciao ? b('data-v="mata" data-k="v:mata"', 'Abrir o mapa <span>›</span>') : '<button data-k="v:semmata">sem mapa: vença o protetor</button>') : '') + (flags.areas?.monte ? '<h5>Montanha do Pico</h5>' + (flags.senhor ? b('data-v="monte" data-k="v:monte"', 'Abrir o mapa <span>›</span>') : '<button data-k="v:semmonte">sem mapa: vença o protetor</button>') : '');
    $('mapaDica').textContent = tecla('Toque numa cidade para ver o mapa dela', 'Setas escolhem, Espaço abre, M fecha'); }
  desenhaMapa(); const f = $('mapa').querySelector(`[data-k="${MAPA.foco}"]`); if (f && document.body.classList.contains('kb')) { f.classList.add('foco'); f.scrollIntoView({ block: 'nearest' }); }
}
function abreMapa() { // tecla M, botão do mapa ou pausa
  if ($('mapa').classList.contains('on')) return fechaMapa(); if (SV || mode !== 'play' || BT) return;
  if (!paused) { togglePause(true); MAPA.direto = true; } else MAPA.direto = false;
  MAPA.vista = 'mundo'; MAPA.sel = null; MAPA.foco = 'v:vila'; marcaMapa(); $('mapa').classList.add('on'); $('pause').classList.remove('on'); sfx('ok'); renderMapa();
}
function fechaMapa() { $('mapa').classList.remove('on'); if (MAPA.direto) togglePause(false); else $('pause').classList.add('on'); }
function mapaClica(n) {
  if (n.dataset.x) return fechaMapa();
  if (n.dataset.v) { MAPA.vista = n.dataset.v; MAPA.sel = null; MAPA.foco = n.dataset.v === 'vila' ? 'v:mundo' : 'v:vila'; } else if (n.dataset.l) { MAPA.sel = n.dataset.l; MAPA.foco = n.dataset.k; }
  sfx('tick'); renderMapa();
}
function teclaMapa(e) {
  const c = e.code; e.preventDefault();
  if (['Escape', 'KeyP', 'KeyM', 'KeyX', 'Backspace'].includes(c)) { if (e.repeat) return; if (MAPA.vista === 'vila' && c !== 'KeyM') return mapaClica({ dataset: { v: 'mundo' } }); return fechaMapa(); }
  const l = [...$('mapaL').querySelectorAll('button')], i = l.findIndex(b => b.dataset.k === MAPA.foco);
  if (['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(c)) { const b = l[(i + (c === 'ArrowUp' || c === 'KeyW' ? -1 : 1) + l.length) % l.length]; MAPA.foco = b.dataset.k; if (b.dataset.l) MAPA.sel = b.dataset.l; renderMapa(); }
  else if (['Space', 'Enter', 'KeyE', 'KeyZ'].includes(c) && !e.repeat && l[i]) mapaClica(l[i]);
}
$('mapa').addEventListener('click', e => { const n = e.target.closest('button'); if (n) return mapaClica(n); const cv = e.target.closest('#mapaCv'); if (cv && MAPA.vista === 'mundo') { const q = cv.getBoundingClientRect(); if ((e.clientX - q.left) / q.width * VW < VILLW) mapaClica({ dataset: { v: 'vila' } }); } });
$('bMapa').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); abreMapa(); });

// ---------- Memórias: lembranças pelo mapa que contam a origem dos protetores e das criaturas ----------
// g: grupo no Diário; em: sala e lugar no mapa (sem ele, vem de uma cena); ic: desenho; acha: o que se vê; t: o que fica escrito; d: pista de batalha
const MEMORIAS = {
  pagina1: { g: 'Crônicas de Aurélia', nome: 'Página das pedras em círculo', ic: 'mem_pagina', em: ['vila', 1910, 172], acha: 'Uma folha solta, presa sob uma pedra do círculo. A letra é a mesma do livro da vó.', t: 'Antes de Aurélia houve outra vila neste vale. Os antigos erguiam pedras em círculo e contavam o tempo pelas voltas da espiral.' },
  pagina2: { g: 'Crônicas de Aurélia', nome: 'Página dos nomes chamados', ic: 'mem_pagina', em: ['mata', 760, 268], acha: 'Uma folha amarelada, enrolada na coluna caída.', t: 'Quando a névoa veio, chamou cada morador pelo nome. Quem respondeu não voltou. Um deles ficou na mata, para que os outros pudessem fugir.' },
  pagina3: { g: 'Crônicas de Aurélia', nome: 'Página da guarda', ic: 'mem_pagina', em: ['monte', 170, 536], acha: 'Uma folha dura de gelo, na boca da caverna.', t: 'Nenhuma guarda dura para sempre. Quando um porteiro se cansa, o lugar espera por outro.' },
  remo: { g: 'Protetores', nome: 'Remo partido', ic: 'mem_remo', em: ['vila', 2494, 540], acha: 'Um remo partido na margem do rio. O cabo está gasto no lugar das mãos.', t: 'Do Guardião de Musgo. Um barqueiro atravessava gente aqui. Numa noite de névoa prometeu esperar os últimos passageiros. Ainda esperava.' },
  pilao: { g: 'Protetores', nome: 'Pilão do curandeiro', ic: 'mem_pilao', em: ['mata', 850, 334], acha: 'Ao pé do altar, um pilão de pedra com restos de ervas.', t: 'Do Ancião da Mata. Alguém preparava remédios aqui para uma vila que já não existe. Depois que todos partiram, continuou preparando.' },
  cachecol: { g: 'Protetores', nome: 'Cachecol vermelho', ic: 'mem_cachecol', t: 'Do Senhor do Pico. Estava enrolado no mapa da montanha. Quem tricotou remendou cada fio puxado.' },
  cavalinho: { g: 'Criaturas', nome: 'Musguito', ic: 'mem_cavalinho', em: ['vila', 2060, 600], acha: 'Um cavalinho de madeira, quase todo coberto de musgo.', t: 'Brinquedos esquecidos no campo. O musgo cobriu, a névoa passou, e eles voltaram a querer brincar.', d: 'Magia de natureza quase não faz efeito em quem já é musgo. Prefira golpes. O fogo é o seu ponto fraco.' },
  elmo: { g: 'Criaturas', nome: 'Besouro-casca', ic: 'mem_elmo', em: ['vila', 1990, 400], acha: 'Um elmo amassado. Por dentro, marcas de patinhas.', t: 'Insetos que se abrigaram em armaduras deixadas para trás. Cresceram até ficar do tamanho delas.', d: 'A casca segura golpes. A magia de natureza entra pelas frestas. Um raio atravessa a casca.' },
  lanterna: { g: 'Criaturas', nome: 'Fogo-fátuo', ic: 'mem_lanterna', em: ['vila', 2275, 352], acha: 'Uma lanterna velha. A chama azul lá dentro não aquece.', t: 'Lanternas de quem saiu na névoa para procurar alguém. A chama continua procurando.', d: 'Ele se esquiva de espada e machado. Magia não erra. Fogo quase não o afeta, mas a luz o desfaz.' },
  balanco: { g: 'Criaturas', nome: 'Raiz-andante', ic: 'mem_balanco', em: ['mata', 600, 640], acha: 'Um balanço de corda, puxado para baixo por raízes.', t: 'Árvores de quintal. Quando as famílias foram embora, elas tentaram ir atrás.', d: 'A raiz resiste à magia de natureza. Lâmina e machado funcionam melhor. A luz a faz recuar.' },
  bilhete: { g: 'Criaturas', nome: 'Coruja-lume', ic: 'mem_bilhete', em: ['mata', 330, 740], acha: 'Um papel rasgado, cheio de nomes, preso a uma pena azul.', t: 'Corujas que ouviram a névoa chamar e aprenderam os nomes. Repetem todos, à noite, sem saber de quem são.', d: 'Voa e desvia de golpes. Tem pouca vida: uma magia certeira resolve. Fogo a espanta.' },
  coleira: { g: 'Criaturas', nome: 'Lobo de Casca', ic: 'mem_coleira', em: ['mata', 470, 350], acha: 'Uma coleira de couro perto da fogueira. A plaquinha está lisa de tanto uso.', t: 'Cães que ficaram esperando o dono na beira da mata. A casca cresceu, e eles não saíram do lugar.', d: 'Bate forte e aguenta pouco tempo. Deixe o Bram chamar a mordida e acabe rápido. Teme a luz.' },
  sino: { g: 'Criaturas', nome: 'Cabrito de Rocha', ic: 'mem_sino', em: ['monte', 420, 640], acha: 'Um sino de rebanho, meio enterrado na neve.', t: 'O rebanho de um pastor que subiu e não desceu. Eles ainda seguem o caminho de casa, em círculos.', d: 'A testa é de pedra. Aguente a investida na defesa e responda depois. O raio racha a pedra.' },
  carta: { g: 'Criaturas', nome: 'Águia do Vento', ic: 'mem_carta', em: ['monte', 800, 440], acha: 'Uma carta lacrada, presa numa fresta. O lacre tem uma espiral.', t: 'Aves mensageiras com cartas que nunca chegaram. Não pousam enquanto não entregam.', d: 'Desvia de golpes no ar. Magia alcança melhor. O raio a derruba.' },
  boneco: { g: 'Criaturas', nome: 'Golem de Gelo', ic: 'mem_boneco', em: ['monte', 1040, 610], acha: 'Três botões e um graveto na neve, arrumados como um rosto.', t: 'Bonecos de neve que crianças fizeram e esqueceram. Eles lembram das crianças.', d: 'Lento e muito duro. Guarde os golpes caros para ele e não gaste com os outros. O fogo o derrete.' },
};
// desenhos: células de 128 px em ui/memorias.png, 5 por linha, nesta ordem (ferramentas/memorias.py)
const MEM_ORDEM = 'pagina remo pilao cachecol cavalinho elmo lanterna balanco bilhete coleira sino carta boneco'.split(' '), MEM_CV = {}, MEM_URL = {};
const MEM_FOLHA = new Image(); MEM_FOLHA.onload = () => MEM_ORDEM.forEach((n, i) => { const c = MEM_CV['mem_' + n] = document.createElement('canvas'); c.width = c.height = 128; c.getContext('2d').drawImage(MEM_FOLHA, i % 5 * 128, (i / 5 | 0) * 128, 128, 128, 0, 0, 128, 128); }); MEM_FOLHA.src = 'ui/memorias.png';
const iconeMem = m => MEM_CV[m.ic] ? MEM_URL[m.ic] ||= MEM_CV[m.ic].toDataURL() : icone('diario');
function pegaMemoria(id, quieto) {
  (flags.visto ||= {})[id] = 1; (flags.mem ||= {})[id] = 1; const m = MEMORIAS[id]; sfx('colhe'); toast('Nova memória: ' + m.nome); if (!quieto) setTimeout(autoSalva, 60);
}
function poeMemorias(so) { // um brilho no chão marca cada lembrança que ainda não foi pega
  for (const [id, m] of Object.entries(MEMORIAS)) {
    if (!m.em || (so ? m.em[0] !== so : !rooms[m.em[0]])) continue; const [sala, X, Y] = m.em, some = () => !!flags.mem?.[id];
    const r = [X - 9, Y - 8, 18, 10], a = { r, t: 'Pegar', mem: id, say: () => some() ? [] : [{ s: 'nar', t: m.acha }, { do: () => { pegaMemoria(id); a.r = [0, 0, 0, 0]; } }, { s: 'nar', t: m.t }] };
    rooms[sala].acts.push(a); a.volta = () => { a.r = some() ? [0, 0, 0, 0] : r; };
    rooms[sala].props.push({ y: Y, b: [X - 16, Y - 26, 32, 32], d: () => {}, a: x => {
      if (some() || BT) return; const s = Math.sin(t0 * 2 + X); soft(x, X, Y, 7, 2, .5); const im = MEM_CV[m.ic]; if (im) { x.imageSmoothingEnabled = true; x.drawImage(im, X - 9, Y - 17, 18, 18); }
      glowW(x, X, Y - 7, 13, '255,236,170', .28 + .14 * s);
    } });
  }
}
// ---------- Pedidos dos moradores: missões secundárias com experiência. Pedido novo: uma entrada aqui, com tradução ----------
// quem: morador; quando: libera; pontos: o que achar [sala, x, y]; leva: materiais a entregar; premio: mat, bag e item (equipamento único)
// flags.ped[id]: 1 aceito, 2 entregue. flags.achou: pontos já encontrados. Lugares variam de bioma de propósito (Igor, 27/12/2026)
const k_ = (t, e = 'neutro') => ({ s: 'kael', e, t }), l_ = (t, e = 'neutro') => ({ s: 'lira', e, t }), b_ = (t, e = 'neutro') => ({ s: 'bram', e, t });
const PEDIDOS = [
  { id: 'patos', quem: 'ilda', quando: () => flags.trio, t: 'Ache os patos fujões da dona Ilda, na vila', fim: 'Achar os patos da dona Ilda', xp: 40, acao: 'Pegar', pontos: [['vila', 640, 210], ['vila', 1030, 330], ['vila', 1190, 640]], achado: 'O pato grasna, bate as asas e sai correndo na direção do lago.',
    premio: { bag: { erva: 2 }, mat: { moeda: 8 } }, pede: ['Meu bem, três patos meus sumiram do lago! Não foram longe, eles só andam pela vila.', 'Acha eles pra mim? Um gosta de abóbora, outro de cantinho escondido.'], meio: 'Ainda falta pato no lago. Procura nos cantos, longe das ruas.', volta: ['Os três de volta! Olha a cara de quem não fez nada. Toma, é da minha horta.'], extra: [b_('Um deles me mordeu.', 'triste')] },
  { id: 'cartas', quem: 'tomas', quando: () => flags.trio, t: 'Entregue as cartas do seu Tomás nas três casas', fim: 'Entregar as cartas do seu Tomás', xp: 40, acao: 'Entregar', porta: 1, icone: 'obj_carta', pontos: [['vila', 1115, 253], ['vila', 1660, 263], ['vila', 1360, 669]], achado: 'Kael passa a carta por baixo da porta.',
    premio: { mat: { moeda: 12, isca: 1 } }, pede: ['Kael, essas pernas novas servem pra alguma coisa? Tenho três cartas e um joelho só que presta.', 'Uma pro Tobias, uma pra Tereza e uma pro Joaquim. É só passar por baixo da porta.'], meio: 'Tobias, Tereza e Joaquim. O nome de cada um você já conhece de bater na porta.', volta: ['Todas entregues? No meu tempo eu levava uma semana. Pega isto. Era do meu irmão, que caçava nos Campos.'] },
  { id: 'sopa', quem: 'hugo', quando: () => flags.treino, t: 'Leve ao seu Hugo os ingredientes da sopa', fim: 'Levar os ingredientes da sopa ao seu Hugo', xp: 70, leva: { carne: 3, cogumelo: 2, amora: 1 },
    premio: { mat: { espeto: 2, moeda: 10 } }, pede: ['A taverna precisa de uma sopa que levante defunto. Tenho a panela, falta o resto.', 'Carne dos Campos, cogumelo do bosque e uma amora. A amora é segredo, hein?'], meio: 'A panela está quente e vazia. Três carnes, dois cogumelos e uma amora.', volta: ['Isso, sim, é sopa! Leva uns espetos. Quem luta de barriga cheia bate mais forte.'], extra: [b_('Eu provo. Pela ciência.', 'alegre')] },
  { id: 'gude', quem: 'pipo', quando: () => flags.guardiao, t: 'Ache as bolinhas de gude do Pipo', fim: 'Achar as cinco bolinhas de gude do Pipo', xp: 300, acao: 'Pegar', icone: 'obj_gude', pontos: [['vila', 350, 690], ['vila', 2420, 566], ['mata', 420, 540], ['mata', 690, 820], ['monte', 320, 760]], achado: 'Uma bolinha de gude azul, com um redemoinho dentro.',
    premio: { item: 'cordaogude' }, pede: ['Eu tinha cinco bolinhas de gude azuis. Uma gralha roubou TODAS e saiu voando!', 'Uma caiu na vila, uma nos Campos. O resto ela levou pra mata, e uma foi parar lá na montanha. Você vai pra esses lugares, né?'], meio: 'Vila, Campos, duas na mata e uma na montanha. Eu contei as voltas dela!', volta: ['As cinco! Sabe de uma coisa? Fica com elas. Eu amarrei num cordão. Assim nenhuma gralha leva.'], extra: [k_('Pipo... obrigado. De verdade.', 'surpreso')] },
  { id: 'mascara', quem: 'celeste', quando: () => flags.mata, t: 'Leve penas e essência à dona Celeste', fim: 'Levar penas e essência à dona Celeste', xp: 260, leva: { pena: 3, essencia: 2 },
    premio: { item: 'brochecoruja' }, pede: ['Quero fazer uma coruja que pareça viva. Pano não resolve. Preciso de penas de coruja-lume, lá da mata.', 'Três penas e duas essências, para o brilho não morrer. Faço uma peça só pra você.'], meio: 'Três penas de coruja-lume e duas essências. As corujas não vão gostar, então vá com cuidado.', volta: ['Que azul! Segura a respiração... pronto. É única, Kael. Não faço outra.'] },
  { id: 'lingotes', quem: 'doran', quando: () => flags.guardiao && flags.trio, t: 'Ache os lingotes marcados do Doran', fim: 'Achar os lingotes do sino novo', xp: 320, acao: 'Pegar', icone: 'obj_lingote', pontos: [['vila', 2145, 352], ['mata', 368, 500], ['mata', 960, 1050], ['monte', 540, 470]], achado: 'Um lingote pesado, com a marca da forja do pai.',
    premio: { item: 'medalhaforja' }, pede: ['A vila encomendou um sino novo, para tocar quando a névoa descer. O metal vinha pela serra e não chegou.', 'Quatro lingotes com a minha marca. O carroceiro diz que perdeu um nos Campos, dois na mata e um na neve. Se passarem por algum, tragam.'], meio: 'Campos, mata e montanha. São quatro. Não carreguem peso à toa, um de cada vez.', volta: ['Os quatro. Dá pra fundir o sino e ainda sobra um pouco.', 'Com a sobra eu fiz isto. Não é presente. É ferramenta.'], extra: [k_('É presente, pai.', 'alegre')] },
  { id: 'flores', quem: 'nina', quando: () => noAto1(), t: 'Leve três flores raras à dona Nina', fim: 'Levar flores de três lugares à dona Nina', xp: 480, leva: { lume: 1, prata: 1, edelvais: 1 },
    premio: { item: 'brocheflores' }, pede: ['Sua mãe me pediu um arranjo que eu nunca consegui fazer. Três flores que não crescem no mesmo lugar.', 'A flor-de-lume, a flor-da-noite da mata e a flor-de-neve da montanha. Você me ajuda a terminar?'], meio: 'Lume, noite e neve. Demore o que precisar. Esse pedido já esperou dez anos.', volta: ['São essas. Iguais às que ela desenhou.', 'Fiz pequeno, para levar no peito. Dá pra Lira. Ela vai saber cuidar.'], extra: [l_('Eu vou. Prometo.', 'triste')] },
  { id: 'marcos', quem: 'ilse', quando: () => flags.ilseFlor, t: 'Amarre fitas nos marcos da trilha da Ilse', fim: 'Marcar a trilha da montanha', xp: 420, acao: 'Amarrar', fita: 1, mostra: 'obj_marco', pontos: [['monte', 424, 552], ['monte', 246, 872], ['monte', 742, 268]], achado: 'A fita vermelha estala no vento. Agora dá para ver o marco de longe.',
    premio: { item: 'sinopico', mat: { azulina: 2 } }, pede: ['A neve cobriu meus marcos. Sem eles, quem sobe não acha o caminho de volta.', 'São três pilhas de pedra. Amarrem uma fita em cada uma. A última fica lá em cima, depois da escada.'], meio: 'Pilhas de pedra. Uma perto da entrada, uma no meio da trilha e uma depois da escada.', volta: ['Da janela eu já vejo as três. Há anos eu não via.', 'Fiquem com o meu sino. Se a neve fechar, toquem. Eu escuto.'] },
];
const nPed = q => q.leva ? Object.keys(q.leva).filter(k => (MAT[k] || 0) >= q.leva[k]).length : q.pontos.filter((_, i) => flags.achou?.[q.id + i]).length, totPed = q => q.leva ? Object.keys(q.leva).length : q.pontos.length;
const estadoPed = q => { const e = flags.ped?.[q.id] || 0; return e === 2 ? 'feito' : e ? nPed(q) >= totPed(q) ? 'pronto' : 'aceito' : q.quando() ? 'novo' : ''; };
for (const q of PEDIDOS) SECUNDARIAS.push({ id: 'ped_' + q.id, ativa: () => flags.ped?.[q.id], ok: () => flags.ped?.[q.id] === 2, xpFala: 1, fim: q.fim, aqui: () => estadoPed(q) === 'aceito' && q.pontos?.some((p, i) => p[0] === P.room && !flags.achou?.[q.id + i]),
  t: () => estadoPed(q) === 'pronto' ? `Volte e fale com ${CAST[q.quem].nome}` : q.leva ? `${q.t} (${Object.keys(q.leva).map(k => `${MATS[k]} ${Math.min(q.leva[k], MAT[k] || 0)}/${q.leva[k]}`).join(', ')})` : `${q.t} (${nPed(q)}/${totPed(q)})` });
function falaPedido(quem) { // null: o morador segue com a conversa dele
  const lista = PEDIDOS.filter(q => q.quem === quem), q = lista.find(q => estadoPed(q) === 'pronto') || lista.find(q => estadoPed(q) === 'novo') || lista.find(q => estadoPed(q) === 'aceito'); if (!q) return null;
  const f = t => ({ s: quem, e: 'neutro', t }), e = estadoPed(q); if (e === 'aceito') return [f(q.meio)];
  if (e === 'pronto') return [...q.volta.map(f), ...q.extra || [], { do: () => entregaPedido(q) }];
  if (flags.pedNao?.[q.id] === hojeN()) return null; // recusou hoje: só pergunta de novo amanhã
  return [...q.pede.map(f), { choice: ['Pode deixar!', 'Agora não'], then: [[{ do: () => { (flags.ped ||= {})[q.id] = 1; sfx('ok'); toast('Nova missão secundária'); voltaMemorias(); setTimeout(autoSalva, 60); } }, k_('Pode deixar!', 'alegre')], [{ do: () => { (flags.pedNao ||= {})[q.id] = hojeN(); } }, k_('Agora não dá. Eu volto depois.')]] }];
}
const hojeN = () => Math.floor((flags.dia || 0) + CLOCK / 1440);
function entregaPedido(q) {
  if (flags.ped[q.id] === 2) return; flags.ped[q.id] = 2; const g = [], ups = [], r = q.premio;
  for (const k in q.leva || {}) { MAT[k] -= q.leva[k]; if (MAT[k] <= 0) delete MAT[k]; }
  for (const k in r.bag || {}) { BAG[k] = (BAG[k] || 0) + r.bag[k]; g.push(`${r.bag[k]} ${INFO[k].nome}`); }
  for (const k in r.mat || {}) { MAT[k] = (MAT[k] || 0) + r.mat[k]; g.push(`${r.mat[k]} ${MATS[k]}`); } flags.mat = { ...MAT };
  if (r.item) { giveItem(r.item); g.push(ITEMS[r.item].nome); }
  const novos = ganhaExp(q.xp, ups); updParty(); sfx(ups.length ? 'lvl' : 'win');
  D.q.unshift({ s: 'nar', t: `Missão concluída! O grupo ganhou ${q.xp} EXP.` }, { s: 'nar', t: `Você recebeu: ${g.join(', ')}.` }, ...(r.item ? [{ s: 'nar', t: 'É uma peça única. Equipe pelo Inventário, em Equipamentos.' }] : []), ...(ups.length ? [{ s: 'nar', t: `O grupo subiu para o nível ${HERO.nv}!` }] : []), ...novos.map(t => ({ s: 'nar', t })));
  setTimeout(autoSalva, 60);
}
for (const k of new Set(PEDIDOS.map(q => q.quem))) { const fala = NPC[k].talk; NPC[k].talk = () => (k === 'doran' && (flags.casa_pai !== faseCasa() || (flags.anciao && !flags.arcoPai)) ? null : falaPedido(k)) /* a conversa da história vem antes */ || fala(); }
function marcaPedido(x, n) { // sinal sobre quem tem pedido novo (!) ou espera a entrega (losango)
  if (BT || mode !== 'play') return; let e = ''; for (const q of PEDIDOS) if (NPC[q.quem] === n) { const s = estadoPed(q); if (s === 'pronto') { e = s; break; } if (s === 'novo') e = s; } if (!e) return;
  const X = Math.round(n.x), Y = Math.round(n.y - (n.hopY || 0) - IMG[n.img].height - 7 + Math.sin(t0 * 3) * 1.5); glowW(x, X, Y, 9, '255,214,120', .45);
  if (e === 'novo') { R(x, '#3a2008', X - 2, Y - 6, 4, 11); R(x, '#ffdf80', X - 1, Y - 5, 2, 6); R(x, '#ffdf80', X - 1, Y + 2, 2, 2); }
  else for (const [r, c] of [[5, '#3a2008'], [4, '#8af0a0']]) { x.fillStyle = c; poly(x, [[X, Y - r], [X + r, Y], [X, Y + r], [X - r, Y]]); x.fill(); }
}
const PED_IM = {}; const imPed = k => { if (!PED_IM[k]) { PED_IM[k] = new Image(); PED_IM[k].src = icone(k); } return PED_IM[k]; };
function poePedidos(so) {
  for (const q of PEDIDOS) for (const [i, [sala, X, Y]] of (q.pontos || []).entries()) {
    if (so ? sala !== so : !rooms[sala]) continue; const id = q.id + i, tem = () => !!flags.achou?.[id], vale = () => flags.ped?.[q.id] === 1 && !tem();
    const r = q.porta ? [X - 16, Y - 5, 32, 10] : [X - 10, Y - 8, 20, 10], a = { r: [0, 0, 0, 0], t: q.acao, mem: 'ped_' + id, volta: () => { a.r = vale() ? r : [0, 0, 0, 0]; },
      say: () => !vale() ? [] : [{ do: () => { (flags.achou ||= {})[id] = 1; a.volta(); sfx('colhe'); setTimeout(autoSalva, 60); } }, { s: 'nar', t: q.achado, ic: q.icone || q.mostra }, ...(nPed(q) + 1 >= totPed(q) ? [k_(`Pronto! Agora é voltar e falar com ${CAST[q.quem].nome}.`, 'alegre')] : [])] };
    a.volta(); rooms[sala].acts.unshift(a);
    rooms[sala].props.push({ y: Y + (q.fita ? 1 : 0), b: [X - 20, Y - 46, 42, 52], d: () => {}, a: x => {
      if (BT) return; const s = Math.sin(t0 * 2 + X);
      if (q.fita) { if (tem()) { const v = Math.sin(t0 * 4 + X) * 2; x.fillStyle = '#7a1c18'; poly(x, [[X - 7, Y - 33], [X + 7, Y - 34], [X + 7, Y - 30], [X - 7, Y - 29]]); x.fill(); x.fillStyle = '#d8402e'; poly(x, [[X + 5, Y - 34], [X + 18, Y - 36 + v], [X + 16, Y - 32 + v], [X + 5, Y - 30]]); x.fill(); } else if (vale()) glowW(x, X, Y - 14, 18, '255,226,150', .3 + .15 * s); return; }
      if (!vale()) return; if (q.porta) { glowW(x, X, Y - 16, 16, '255,226,150', .3 + .15 * s); const im = imPed(q.icone); if (im.complete && im.width) { x.imageSmoothingEnabled = true; x.drawImage(im, X - 6, Y - 34 + s * 1.5, 12, 12); } return; }
      if (q.icone) { const im = imPed(q.icone); soft(x, X, Y, 7, 2, .5); if (im.complete && im.width) { x.imageSmoothingEnabled = true; x.drawImage(im, X - 8, Y - 15, 16, 16); } }
      else { soft(x, X, Y, 9, 3, .5); const n = quadroDe('pato', [0, 1, 0, 2][(t0 * 1.7 + X) % 4 | 0]) || 'pato'; cen(x, n, X, Y + 1); }
      glowW(x, X, Y - 7, 13, '255,236,170', .22 + .12 * s);
    } });
  }
}
// ---------- Quebra-cabeças da vila: quatro, cada um com a pista em outro lugar. flags.puz[id] = resolvido ----------
const LAMP_ORDEM = [2, 0, 1, 3]; let lampSeq = []; // torta (Rosa), maçã (Abel), máscaras (Celeste), cidra (Hugo): o lampião ao lado de cada barraca
function premioPuz(id, mat, fala) {
  (flags.puz ||= {})[id] = 1; const g = []; for (const k in mat) { MAT[k] = (MAT[k] || 0) + mat[k]; g.push(`${mat[k]} ${MATS[k]}`); } flags.mat = { ...MAT }; sfx('win'); setTimeout(autoSalva, 60);
  const n = Object.keys(flags.puz).length, ic = { espantalho: 'obj_embrulho', poco: 'obj_caixinha', barris: 'obj_saquinho' }[id]; return [{ s: 'nar', t: fala, ic }, { s: 'nar', t: `Você achou: ${g.join(', ')}.` }, ...(n === 4 ? [l_('Foi o último segredo da vila, eu acho. Quem será que escondeu tudo isso?', 'surpreso'), k_('Alguém que gostava de esperar.')] : [])];
}
const nar_ = t => ({ s: 'nar', t });
function tocaLampiao(i) {
  if (flags.puz?.lampioes) return [nar_('O lampião guarda uma chama azul, bem no fundo.')]; if (!flags.trio) return [nar_('Um lampião da praça. O vidro está morno.')];
  if (lampSeq.includes(i)) return [nar_('A chama deste já está azul.')]; lampSeq.push(i);
  if (LAMP_ORDEM[lampSeq.length - 1] !== i) { lampSeq = []; sfx('miss'); return [nar_('A chama fica azul por um instante e se apaga. Os outros lampiões voltam ao normal.'), ...(flags.puzFonte ? [] : [l_('Parece que tem uma ordem. Deve haver uma pista por aqui.')])]; }
  sfx('ok'); if (lampSeq.length < 4) return [nar_('A chama fica azul e não se apaga.')];
  return premioPuz('lampioes', { runa: 1, polume: 2, moeda: 15 }, 'As quatro chamas azuis se acendem juntas. Uma pedra solta desliza na borda da fonte.');
}
function giraEspantalho() {
  if (flags.puz?.espantalho) return [nar_('O espantalho olha para o oeste, satisfeito.')]; const erra = [{ do: () => sfx('miss') }, nar_('Ele gira, range e volta sozinho para o mesmo lugar.')];
  return [nar_('O espantalho do seu Tobias gira em cima do poste. Para onde virar?'), { choice: ['Para o norte', 'Para o leste', 'Para o sul', 'Para o oeste'], then: [erra, erra, erra, [{ do: () => D.q.unshift(...premioPuz('espantalho', { espeto: 2, metal: 2, moeda: 10 }, 'O poste faz um estalo. Do chapéu de palha cai um embrulho amarrado com barbante.')) }]] }];
}
function usaPoco() {
  if (flags.puz?.poco) return [nar_('O balde está vazio. A corda ainda balança.')]; const erra = t => [{ do: () => sfx('miss') }, nar_(t)];
  return [k_('O poço da vila. A água é tão gelada que dói o dente.'), nar_('Dá para descer o balde. Quantas voltas na manivela?'), { choice: ['Três voltas', 'Cinco voltas', 'Sete voltas', 'Deixar quieto'], then: [erra('O balde nem chega à água.'), [{ do: () => D.q.unshift(...premioPuz('poco', { aurora: 1, prata: 1, moeda: 10 }, 'O balde para num nicho da parede. Quando sobe, traz uma caixinha seca.')) }], erra('O balde sobe cheio de água. Só água.'), []] }];
}
function bateBarril() {
  if (flags.puz?.barris) return [nar_('Um dos barris está aberto e vazio.')]; const oco = flags.puzOco ||= 1 + (Math.random() * 3 | 0), nomes = ['Barril da esquerda', 'Barril do meio', 'Barril da direita'];
  const bate = i => [{ do: () => sfx('hit') }, nar_(i === oco ? 'Toc, toc. O som é oco e alguma coisa chacoalha.' : 'Tum. O som é cheio e pesado.')], abre = i => i === oco ? [{ do: () => D.q.unshift(...premioPuz('barris', { fumaca: 2, isca: 1, tonico: 1 }, 'O fundo falso se solta. Tem um saquinho escondido lá dentro.')) }] : [{ do: () => sfx('miss') }, nar_('Vinagre. O cheiro gruda na roupa.'), b_('Ninguém me conta nada, mas eu avisei.', 'triste')];
  return [nar_('Três barris atrás da cerca viva. Quem os deixou aqui não queria que fossem vistos.'), { choice: ['Bater para ouvir', 'Abrir um', 'Deixar quieto'], then: [[{ choice: nomes, then: [bate(1), bate(2), bate(3)] }], [{ choice: nomes, then: [abre(1), abre(2), abre(3)] }], []] }];
}
function poePuzzles() {
  const v = rooms.vila, troca = (x, y, say, t) => { const a = v.acts.find(a => a.r[0] === x && a.r[1] === y); if (a) { const antes = a.say; a.say = () => say(antes); if (t) a.t = t; } };
  LAMPS.forEach(([X, Y], i) => { v.acts.push({ r: [X - 6, Y - 6, 12, 9], t: 'Tocar', say: () => tocaLampiao(i) });
    v.props.push({ y: Y + 1, b: [X - 20, Y - 66, 40, 70], d: () => {}, a: x => { if (flags.puz?.lampioes || lampSeq.includes(i)) glowW(x, X, Y - 45, 15 + Math.sin(t0 * 5 + i), '90,190,255', .85); } }); });
  troca(FX - 40, FY + 10, antes => flags.trio && !flags.puz?.lampioes ? [nar_('Há versos gravados na borda da fonte: "Primeiro a torta esfria. Depois a maçã brilha. A máscara ri. A cidra fecha a festa."'), { do: () => { flags.puzFonte = 1; } }, l_('São as barracas da praça. E tem um lampião do lado de cada uma.', 'surpreso')] : antes());
  troca(1100, 600, antes => flags.trio ? giraEspantalho() : antes()); troca(1454, 408, antes => flags.trio ? usaPoco() : antes());
  troca(1099, 248, antes => [...antes(), ...(flags.trio && !flags.puz?.espantalho ? [nar_('Um bilhete pregado na porta: "Desde a tempestade, meu espantalho olha para o lado errado. Ele sempre vigiou o pôr do sol."')] : [])]);
  v.acts.push({ r: [1300, 432, 26, 10], t: 'Examinar', say: () => [nar_('Um banco de madeira. Alguém riscou com um canivete: "O poço devolve o que se perde, em cinco voltas."')] });
  v.acts.push({ r: [702, 230, 38, 12], t: 'Examinar', say: () => flags.trio ? bateBarril() : [nar_('Barris escondidos atrás da cerca viva.')] });
}
function voltaMemorias() { for (const k in rooms) for (const a of rooms[k].acts) if (a.volta) a.volta(); } // depois de carregar um jogo
function htmlMemorias() {
  const l = Object.entries(MEMORIAS), v = flags.visto || {}, gs = [...new Set(l.map(e => e[1].g))].map(g => {
    const q = l.filter(e => e[1].g === g), a = q.filter(e => v[e[0]]); return `<u>${g} (${a.length}/${q.length})</u>` + (a.length ? `<ul>${a.map(([, m]) => `<li><img src="${iconeMem(m)}" alt=""><div><b>${m.nome}</b><span>${m.t}${m.d ? `<br><i class="pista">${m.d}</i>` : ''}</span></div></li>`).join('')}</ul>` : '<p>Nada encontrado ainda.</p>'); });
  return gs.join('');
}
// ---------- Diário: registro de tudo o que já foi encontrado ----------
let diario = null; // categoria aberta, ou null fora do diário
const PLANTA = { erva: 'erva', amora: 'amora', cogumelo: 'cogumelo', raiz: 'junco', lume: 'lume' }; // item -> tipo em COLETA
const DIARIO = [
  ['missoes', 'Missões', () => []],
  ['plantas', 'Plantas', () => Object.keys(PLANTA)],
  ['materiais', 'Materiais', () => Object.keys(INFO).filter(k => INFO[k].aba === 'materiais' && !PLANTA[k])],
  ['consumo', 'Comida e poções', () => Object.keys(INFO).filter(k => INFO[k].aba === 'mochila' && !PLANTA[k] && k !== 'diario')],
  ['equip', 'Equipamentos', () => Object.keys(ITEMS)],
  ['memorias', 'Memórias', () => Object.keys(MEMORIAS)],
  ['missao', 'Itens de missão', () => Object.keys(INFO).filter(k => INFO[k].aba === 'missao')],
];
function anotaVistos() {
  const v = flags.visto ||= {};
  for (const k in INFO) if (k !== 'diario' && !v[k] && INFO[k].tem() > 0) v[k] = 1;
  for (const k of OWN) v[k] = 1;
  for (const id in flags.colhe || {}) { const p = PONTOS.find(p => p.id === id); if (p) v[p.bag || p.mat] = 1; }
}
function linhaDiario(k) {
  const o = ITEMS[k] || INFO[k], tipo = PLANTA[k];
  let extra = o.desc;
  if (tipo) { const c = COLETA[tipo], l = PONTOS.filter(p => p.tipo === tipo && flags.colhe?.[p.id]), espera = l.map(falta).filter(t => t > 0);
    extra = `Onde: ${c.bioma}. Cresce de novo em ${prazo(c.dias * 1440)}.` + (espera.length ? ` A próxima que você colheu volta em ${prazo(Math.min(...espera))}.` : l.length ? ' As que você colheu já voltaram.' : ''); }
  return `<li><img src="${icone(k)}" alt=""><div><b>${o.nome}</b><span>${extra}</span></div></li>`;
}
function renderDiario() {
  anotaVistos(); const cat = DIARIO.find(c => c[0] === diario) || DIARIO[0], conta = c => c[0] === 'missoes' ? `${(flags.feitas || []).length}/${(flags.feitas || []).length + [...MISSOES, ...SECUNDARIAS].filter(porFazer).length}` : `${c[2]().filter(k => flags.visto[k]).length}/${c[2]().length}`;
  $('invGrade').innerHTML = DIARIO.map(c => `<button data-cat="${c[0]}" data-k="cat:${c[0]}" class="${c === cat ? 'on' : ''}"><span>${c[1]}</span><em>${conta(c)}</em></button>`).join('') + '<button data-cat="" data-k="cat:"><span>‹ Voltar à mochila</span></button>';
  if (cat[0] === 'missoes') {
    const abertas = SECUNDARIAS.filter(m => m.ativa() && !m.ok()), emAberto = abertas.length ? `<u>Em andamento</u><ul>${abertas.map(m => `<li><i>◆</i><div><b>${textoM(m)}</b><span>${m.xp ? `+${m.xp} EXP` : ''}</span></div></li>`).join('')}</ul>` : '';
    const bloco = (nome, lista) => { const l = lista.filter(m => flags.feitas?.includes(m.id)), falta = lista.filter(m => porFazer(m) && !abertas.includes(m)).length; return l.length || falta ? `<u>${nome}</u><ul>${l.map(m => `<li class="feita"><i>✓</i><div><b>${m.fim || textoM(m)}</b><span>Concluída</span></div></li>`).join('')}${'<li class="falta"><i>◇</i><div><b>...</b></div></li>'.repeat(falta)}</ul>` : ''; };
    $('invDet').innerHTML = emAberto + bloco('Principais', MISSOES) + bloco('Secundárias', SECUNDARIAS) || '<u>Missões</u><p>Nenhuma missão concluída ainda.</p>'; return;
  }
  if (cat[0] === 'memorias') return $('invDet').innerHTML = htmlMemorias();
  const l = cat[2]().filter(k => flags.visto[k]);
  $('invDet').innerHTML = `<u>${cat[1]}</u>` + (l.length ? `<ul>${l.map(linhaDiario).join('')}</ul>` : '<p>Nada anotado aqui ainda.</p>');
}
function openEquip(aba) { if (aba) invAba = aba; invFoco = 'aba:' + invAba; $('equip').classList.add('on'); $('pause').classList.remove('on'); renderInv(); }
function closeEquip() { $('equip').classList.remove('on'); updParty(); if (invDireto) { invDireto = false; togglePause(false); } else $('pause').classList.add('on'); }
function atalhoInv() { // tecla I ou botão da mochila
  if ($('equip').classList.contains('on')) return closeEquip(); if (SV || mode !== 'play' || BT) return;
  if (!paused) { togglePause(true); invDireto = true; } openEquip();
}
const grupoInv = () => PARTY.filter(p => p.id === 'kael' || flags.trio);
function renderInv() {
  $('invAbas').innerHTML = ABAS.map(([k, t]) => `<button data-aba="${k}" data-k="aba:${k}" class="${k === invAba ? 'on' : ''}">${KB ? `<kbd>${ABAS.findIndex(a => a[0] === k) + 1}</kbd>` : ''}${t}</button>`).join(''); const eq = invAba === 'equip'; $('invEq').style.display = eq ? '' : 'none'; const go = invAba === 'golpes'; $('invGo').style.display = go ? '' : 'none'; $('invIt').style.display = eq || go ? 'none' : '';
  const livro = !eq && invAba === 'mochila' && diario; $('invIt').classList.toggle('livro', !!livro);
  if (eq) renderEquip(); else if (go) renderGolpes(); else if (livro) renderDiario(); else {
    anotaVistos();
    const l = Object.keys(INFO).filter(k => INFO[k].aba === invAba && INFO[k].tem() > 0); if (!l.includes(invItem)) invItem = l[0] || '';
    $('invGrade').innerHTML = l.length ? l.map(k => `<button data-it="${k}" data-k="it:${k}" class="${k === invItem ? 'on' : ''}" aria-label="${INFO[k].nome}"><img src="${icone(k)}" alt="">${k === 'diario' ? '' : `<em>${INFO[k].tem()}</em>`}</button>`).join('') + '<i></i>'.repeat(Math.max(20, Math.ceil(l.length / 5) * 5) - l.length) : `<p>${VAZIO[invAba]}</p>` + '<i></i>'.repeat(10);
    const o = INFO[invItem], U = o?.usa, naBolsa = U && !BT, membro = naBolsa && U.alvo === 'aliado', pronto = m => U.est && flags.prep?.[m.id]?.[U.est], cheio = m => U.est ? pronto(m) : U.pv ? m.pv >= m.pvMax : m.pm >= m.pmMax, linha = m => U.est ? pronto(m) ? 'Pronto' : 'Próxima batalha' : U.pv ? `${m.pv}/${m.pvMax} PV` : `${m.pm}/${m.pmMax} PM`;
    $('invDet').innerHTML = !o ? '' : `<div class="cab"><img src="${icone(invItem)}" alt=""><div><b>${o.nome}</b><small>${invItem === 'diario' ? 'Registro' : `${o.tem()} ${o.tem() > 1 ? 'unidades' : 'unidade'}`}</small></div></div><p>${o.desc}</p>` + (invItem === 'diario' ? '<button class="abre" data-diario="1" data-k="diario">Abrir o diário</button>' : '') + (o.xp ? (flags.xp?.n > 0 ? `<p class="ef">Experiência x${flags.xp.x}: faltam ${flags.xp.n} batalhas.</p>` : BT ? '' : '<button class="abre" data-xp="1" data-k="xp">Comer</button>') : '')
      + (o.ef ? `<p class="ef">${o.ef}</p>` : '') + (U && BT ? '<p>Na batalha, use os itens pelo menu Itens.</p>' : o.campo ? `<button class="abre" data-xp="1" data-k="xp">${o.campo === 'grupo' ? 'Usar no grupo' : 'Usar agora'}</button>` : membro ? `<u>Usar em</u><div class="qm">${grupoInv().map(m => `<button data-us="${m.id}" data-k="us:${m.id}" class="${cheio(m) ? 'off' : ''}"><img src="${portraitSrc(m.id, 'neutro')}" alt=""><span>${m.nome}<small>${linha(m)}</small></span></button>`).join('')}</div>` : naBolsa ? '<p>Só funciona na batalha, pelo menu Itens.</p>' : '');
  }
  $('invDica').textContent = tecla('', '1 a 5 trocam de aba, setas escolhem, Espaço confirma, I fecha.'); focoInv();
}
function focoInv() { const bs = [...$('equip').querySelectorAll('button')].filter(b => b.offsetParent); let a = bs.find(b => b.dataset.k === invFoco); if (!a) { a = bs.find(b => b.dataset.k === 'aba:' + invAba); invFoco = a?.dataset.k || ''; } for (const b of bs) b.classList.toggle('foco', !!KB && b === a); return [bs, a]; }
function guardaEfeito(m, k) { ((flags.prep ||= {})[m.id] ||= {})[k] = 1; } // comido antes da luta: começa a valer na próxima
function usaNoMapa(o) {
  if (BT || o.tem() < 1) return; const U = o.usa;
  if (o.campo === 'isca') { if (!flags.trio || !flags.treino) return toast('Melhor esperar o grupo estar pronto para lutar.'); if (!inTall(P.x, P.y)) return toast('Use a isca no meio do capim alto.'); flags.isca = 1; encAcc = 0; encNeed = 26; o.tira(); sfx('spore'); closeEquip(); return toast('O cheiro da isca se espalha pelo capim...'); }
  if (o.campo === 'calma') { encAcc = -1600; o.tira(); sfx('spore'); toast('A fumaça afasta as criaturas por um bom trecho.'); return renderInv(); }
  const l = grupoInv(); if (U.est ? l.every(m => flags.prep?.[m.id]?.[U.est]) : l.every(m => m.pv >= m.pvMax && m.pm >= m.pmMax)) return toast('O grupo não precisa disso agora.');
  for (const m of l) { if (U.est) guardaEfeito(m, U.est); for (const k of ['pv', 'pm']) if (U[k]) m[k] = Math.min(m[k + 'Max'], m[k] + quantoCura(m, k, U[k])); } o.tira(); updParty(); sfx('heal'); toast(U.est ? 'Efeito pronto para a próxima batalha!' : 'O grupo recuperou as forças!'); renderInv();
}
function comeXP() {
  const o = INFO[invItem]; if (o?.campo) return usaNoMapa(o); if (!o?.xp || BT || o.tem() < 1 || flags.xp?.n > 0) return; const [x, n] = o.xp; o.tira(); flags.xp = { x, n }; sfx('lvl'); toast(`Experiência x${x} nas próximas ${n} batalhas!`); autoSalva(); renderInv();
}
function usaItem(id) {
  const o = INFO[invItem], m = PARTY.find(p => p.id === id); if (!o?.usa || !m || BT || o.tem() < 1) return; const U = o.usa;
  if (U.est) { if (flags.prep?.[id]?.[U.est]) return toast(`${m.nome} já está com esse efeito pronto.`); guardaEfeito(m, U.est); o.tira(); sfx('heal'); toast(`${m.nome} começa a próxima batalha com ${ESTADOS[U.est].nome}.`); return renderInv(); }
  const k = U.pv ? 'pv' : 'pm', falta = m[k + 'Max'] - m[k];
  if (falta <= 0) return toast(`${m.nome} já está com ${k === 'pv' ? 'o PV' : 'o PM'} cheio.`); const v = Math.min(quantoCura(m, k, U[k]), falta); m[k] += v; o.tira(); updParty(); sfx('heal'); toast(`${m.nome} recuperou ${v} ${k === 'pv' ? 'PV' : 'PM'}`); renderInv();
}
const numAba = e => ['1', '2', '3', '4', '5'].indexOf(/^(Digit|Numpad)/.test(e.code) ? e.code.slice(-1) : '');
function trocaAba(k) { diario = null; invAba = k; invFoco = 'aba:' + k; sfx('tick'); renderInv(); }
function teclaInv(e) {
  const c = e.code; e.preventDefault(); if (['Escape', 'KeyP', 'KeyI', 'KeyX', 'Backspace'].includes(c)) { if (!e.repeat) closeEquip(); return; }
  if (numAba(e) >= 0) return trocaAba(ABAS[numAba(e)][0]);
  if (c === 'Tab') { const i = ABAS.findIndex(a => a[0] === invAba); return trocaAba(ABAS[(i + (e.shiftKey ? ABAS.length - 1 : 1)) % ABAS.length][0]); }
  const [bs, a] = focoInv(); if (!a) return; if (['Space', 'Enter', 'KeyE', 'KeyZ'].includes(c)) { if (!e.repeat) apertaInv(a); return; }
  const d = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[c]; if (!d) return;
  const ce = b => { const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, [ax, ay] = ce(a); let m = 1e9, n = null; // vai para o botão mais próximo naquela direção
  const aba = b => !!b.dataset.aba; for (const b of bs) { if (b === a || b.dataset.x || (d[0] && aba(a) !== aba(b))) continue; const [bx, by] = ce(b), f = (bx - ax) * d[0] + (by - ay) * d[1], l = Math.abs((bx - ax) * d[1]) + Math.abs((by - ay) * d[0]); if (f > 4 && f + l * 2 < m) { m = f + l * 2; n = b; } }
  if (!n) return; invFoco = n.dataset.k; if (n.dataset.it) { invItem = n.dataset.it; renderInv(); } else if (n.dataset.g) { goSel = n.dataset.g; renderInv(); } else if (n.dataset.cat) { diario = n.dataset.cat; renderInv(); } else focoInv(); sfx('tick');
}
function apertaInv(t) {
  const d = t.dataset; if (d.k) invFoco = d.k; if (d.x) return closeEquip(); if (d.aba) return trocaAba(d.aba); if (d.it) { invItem = d.it; sfx('tick'); return renderInv(); }
  if (d.gw) { eqWho = d.gw; goSel = ''; sfx('tick'); return renderInv(); } if (d.g) { goSel = d.g; sfx('tick'); return renderInv(); } if (d.gact) return agirGolpe(d.gact);
  if (d.diario) { diario = 'missoes'; invFoco = 'cat:missoes'; sfx('ok'); return renderInv(); }
  if (d.cat !== undefined) { diario = d.cat || null; invFoco = d.cat ? 'cat:' + d.cat : 'it:diario'; sfx('tick'); return renderInv(); } if (d.xp) return comeXP(); if (d.us) return usaItem(d.us); trocaEquip(t);
}
let goSel = '';
const golpesDe = m => [...HAB[m.id], ...(flags.trio && DUPLA.quem.includes(m.id) ? [DUPLA] : [])];
const faltaMat = l => Object.entries(l.usa).filter(([k, n]) => (MAT[k] || 0) < n);
function estadoGolpe(m, s) {
  if (s === HAB[m.id][0]) return ['fixo', 'Grátis, sempre na luta'];
  if (s.el && !flags.lic?.[s.id]) { const l = LICOES[s.el]; return l.segredo && !flags[l.segredo] ? ['segredo', 'Segredo'] : faltaMat(l).length ? ['licao', 'Falta material'] : ['pode', 'Aprender']; }
  if (s.nv > m.nv) return ['nivel', `Nv ${s.nv}`];
  return equipados(m).some(h => h.id === s.id) ? ['eq', '✓ Equipado'] : ['livre', 'Guardado'];
}
function renderGolpes() {
  const time = ['kael', ...(flags.trio ? ['lira', 'bram'] : [])]; if (!time.includes(eqWho)) eqWho = 'kael';
  const m = PARTY.find(p => p.id === eqWho), lista = golpesDe(m); if (!lista.some(s => s.id === goSel)) goSel = lista[1].id;
  $('goTabs').innerHTML = time.map(id => `<button data-gw="${id}" data-k="gw:${id}" class="${id === eqWho ? 'on' : ''}"><img src="${portraitSrc(id, 'neutro')}">${PARTY.find(p => p.id === id).nome}</button>`).join('') + `<span>Espaços ${equipados(m).length}/3</span>`;
  const nomeDe = s => (!s.v ? s.nome : s.nv <= m.nv ? versao(s, m.nv).nome : s.v[0][1]);
  $('goL').innerHTML = lista.map(s => { const [e, t] = estadoGolpe(m, s); return `<button data-g="${s.id}" data-k="g:${s.id}" class="${s.id === goSel ? 'on ' : ''}${e}"><b><i class="t-${s.tipo}"></i>${nomeDe(s)}</b><small>${t}</small></button>`; }).join('');
  const s = lista.find(x => x.id === goSel), [e] = estadoGolpe(m, s), v = !s.v ? s : s.nv <= m.nv ? versao(s, m.nv) : versao(s, s.nv), l = s.el && LICOES[s.el];
  let h = `<b>${nomeDe(s)}</b><small>${TIPOS[s.tipo]} · ${v.pm ? v.pm + ' PM' : 'Grátis'} · ${ALVOS[s.alvo]}</small><p>${s.desc.replace('%p', Math.round((1 - v.f) * 100) + '%')}</p>`;
  if (CHAO.has(s.id)) h += '<p class="ef">Corre pelo chão: não acerta quem voa.</p>';
  if (s.el) h += `<p class="ef">Forte contra ${ELEM[s.el].onde}.</p>`;
  if (['segredo', 'licao', 'pode'].includes(e)) h += (l.segredo && !flags[l.segredo] ? `<p>${l.pista}</p>` : '') + '<p>' + Object.entries(l.usa).map(([k, n]) => `<span class="${(MAT[k] || 0) >= n ? 'tem' : 'nao'}">${MATS[k]} ${Math.min(n, MAT[k] || 0)}/${n}</span>`).join(' ') + '</p>';
  if (e === 'nivel') h += `<p>${m.nome} aprende no Nv ${s.nv}.</p>`;
  const bt = { pode: ['aprender', 'Aprender'], eq: ['tirar', 'Guardar'], livre: ['equipar', 'Equipar'] }[e];
  $('goD').innerHTML = h + (bt ? `<button class="abre" data-gact="${bt[0]}" data-k="gact">${bt[1]}</button>` : '');
}
function agirGolpe(a) {
  if (BT) return toast('Troque os golpes fora da luta.');
  const m = PARTY.find(p => p.id === eqWho), s = golpesDe(m).find(x => x.id === goSel);
  if (a === 'aprender') { if (estadoGolpe(m, s)[0] !== 'pode') return; const l = LICOES[s.el]; for (const k in l.usa) { MAT[k] -= l.usa[k]; if (!MAT[k]) delete MAT[k]; } flags.mat = { ...MAT }; const antes = equipados(m).map(h => h.id); (flags.lic ||= {})[s.id] = 1; (flags.slots ||= {})[m.id] = antes; const ok = poeNoEspaco(m, s.id); sfx('forja'); toast(`${m.nome} aprendeu ${s.v[0][1]}!${ok ? '' : ' Guarde outro golpe para equipar.'}`); }
  else if (a === 'tirar') { flags.slots ||= {}; flags.slots[m.id] = equipados(m).map(h => h.id).filter(id => id !== s.id); sfx('ok'); }
  else if (!poeNoEspaco(m, s.id)) { sfx('miss'); return toast('Os 3 espaços estão cheios. Guarde um golpe antes.'); } else sfx('ok');
  autoSalva(); renderInv();
}
function renderEquip() {
  const members = ['kael', ...(flags.trio ? ['lira', 'bram'] : [])], m = PARTY.find(p => p.id === eqWho), e = EQ[eqWho];
  const fake = { side: 'p', id: eqWho, m };
  $('eqTabs').innerHTML = members.map(id => `<button data-w="${id}" data-k="w:${id}" class="${id === eqWho ? 'on' : ''}"><img src="${portraitSrc(id, 'neutro')}">${PARTY.find(p => p.id === id).nome}</button>`).join('') + '<button data-set="1" data-k="set" class="sug">✦ Set sugerido</button>';
  $('eqSlots').innerHTML = SLOTS.map(([s, nm]) => { const it = ITEMS[e[s]], opts = [...OWN].filter(i => ITEMS[i].slot === s && ITEMS[i].quem.includes(eqWho)); return `<button data-s="${s}" data-k="s:${s}" class="${opts.length ? '' : 'off'}">${it ? `<img src="${icone(e[s])}" alt="">` : '<i></i>'}<u>${nm}</u><b>${it ? it.nome : '— vazio —'}</b><small>${it ? it.desc : opts.length ? tecla('Toque', 'Aperte Espaço') + ' para equipar.' : 'Nenhum item ainda.'}</small></button>`; }).join('');
  $('eqStats').innerHTML = [['atq', 'Ataque'], ['def', 'Defesa'], ['mag', 'Magia'], ['vel', 'Velocidade']].map(([k, nm]) => { const b = bonus(eqWho, k); return `<div><span>${nm}</span><b>${m[k] + b}</b>${b ? `<em>+${b}</em>` : ''}</div>`; }).join('') + `<div><span>PV</span><b>${m.pv}/${m.pvMax}</b></div><div><span>PM</span><b>${m.pm}/${m.pmMax}</b></div>`;
  const [c, x] = mkHD(40, 56); const im = IMG[m.img]; drawGear(x, eqWho, 20, 52, 'down', false, 'back'); x.drawImage(im, 0, 0, 40, im.height / 6, 0, 52 - im.height / 6 + 2, 40, im.height / 6); drawGear(x, eqWho, 20, 52, 'down', false, 'front');
  $('eqPrev').src = c.toDataURL();
}
function equipClick(ev) {
  ev.stopPropagation(); ev.preventDefault(); const t = ev.target.closest('button'); if (t) apertaInv(t);
}
function setSugerido() { // melhor combinação com o que se tem agora, para os três; cada peça vai para um só
  const time = ['kael', ...(flags.trio ? ['lira', 'bram'] : [])], livres = new Set(OWN), antes = JSON.stringify(EQ);
  const ordem = { arma: time, escudo: time, acess: ['lira', 'kael', 'bram'].filter(id => time.includes(id)) };
  for (const id of time) EQ[id] = {};
  for (const [s] of SLOTS) for (const id of ordem[s]) {
    const c = [...livres].filter(i => ITEMS[i].slot === s && ITEMS[i].quem.includes(id)).sort((a, b) => forca(b) - forca(a))[0];
    if (c) { EQ[id][s] = c; livres.delete(c); }
  }
  const mudou = time.some(id => SLOTS.some(([s]) => JSON.parse(antes)[id]?.[s] !== EQ[id][s]));
  flags.eq = JSON.parse(JSON.stringify(EQ)); sfx('ok'); toast(mudou ? 'Set sugerido equipado' : 'O trio já está com o melhor set'); renderInv();
}
function trocaEquip(t) {
  if (t.dataset.set) return setSugerido();
  if (t.dataset.w) { eqWho = t.dataset.w; sfx('tick'); return renderInv(); }
  if (t.dataset.s) { const s = t.dataset.s, opts = [null, ...[...OWN].filter(i => ITEMS[i].slot === s && ITEMS[i].quem.includes(eqWho))]; if (opts.length < 2) return; // um item só vale para um membro: tira de quem estava usando
    const cur = EQ[eqWho][s] || null, nx = opts[(opts.indexOf(cur) + 1) % opts.length];
    if (nx) for (const k in EQ) if (k !== eqWho && EQ[k][s] === nx) delete EQ[k][s];
    if (nx) EQ[eqWho][s] = nx; else delete EQ[eqWho][s]; flags.eq = JSON.parse(JSON.stringify(EQ)); sfx('ok'); renderInv(); }
}
// ---------- Elias, a Oficina e o que muda no mapa conforme a história ----------
const QUEST_ELIAS = 'Fale com o homem da carroça, na estrada';
const OFI = { a: 566, b: 548, w: 48 }; // barraca da Oficina, na praça
const CARIMBOS = {}; // desenhos parados que só aparecem em parte da história
function carimbo(x, k, [a, b, w, h], f) { if (!CARIMBOS[k]) { const [c, cx] = mk(w, h); cx.translate(-a, -b); f(cx); CARIMBOS[k] = c; } x.drawImage(CARIMBOS[k], a, b); }
const MOVEIS = []; // colisões que entram e saem com a história
function arrumaMundo() {
  if (!rooms.vila) return; const sol = rooms.vila.solid; for (const m of MOVEIS) { const i = sol.indexOf(m); if (i >= 0) sol.splice(i, 1); } MOVEIS.length = 0;
  if (!flags.guardiao) MOVEIS.push([RIVER[0] - 10, 460, RIVER[2] + 22, 36], [GUARDA[0] - 22, 466, 42, 28]);
  if (flags.treino && !flags.loja) MOVEIS.push([1950, 430, 62, 12]);
  { const ex = rooms.vila.exits, tem = ex.find(e => e.to === 'mata'), sol = rooms.vila.solid, g0 = sol.find(q => q[0] === 852 && q[1] === 738); // com o Guardião vencido, a corrente cai
    if (!tem) ex.push({ r: [858, 730, 48, 18], to: 'mata', at: [550, 120], face: 'down', cond: () => !!flags.guardiao, deny: () => [{ s: 'nar', t: 'O portão da floresta está trancado com corrente.' }] });
    if (flags.guardiao && g0) sol.splice(sol.indexOf(g0), 1); }
  if (flags.loja) MOVEIS.push([OFI.a - 20, OFI.b - 6, OFI.w + 24, 28]); // inclui a bigorna
  sol.push(...MOVEIS); const n = NPC.elias, noite = hourF() >= 20 || hourF() < 6.5; [n.x, n.y] = flags.loja ? [OFI.a + OFI.w / 2, OFI.b + 14] : [1934, 452]; n.hopY = flags.loja ? -9 : 0; /* atrás do balcão: mais baixo, para a cara não sumir sob o toldo */ n.hidden = !flags.treino || (!!flags.loja && noite);
  for (const a of ROUTE_ACTS) if (a.ponte) a.r = flags.guardiao ? [RIVER[0] + 4, 446, 60, 8] : [2508, 456, 44, 44];
  if (!rooms.vila.acts.some(a => a.ofi)) rooms.vila.acts.push({ ofi: 1, r: [OFI.a, OFI.b + 6, OFI.w, 16], t: 'Examinar', say: () => flags.loja ? NPC.elias.hidden ? [{ s: 'nar', t: 'A Oficina está fechada. Um papel diz: "Volto quando o sol voltar. Elias."' }] : talkElias() : [] });
}
function falaPonte() {
  if (flags.guardiao) return [{ s: 'bram', e: 'alegre', t: 'As pedras dele viraram caminho. Melhor que a ponte velha!' }];
  const nv = HERO.nv, intro = flags.viuGuardiao ? [{ s: 'nar', t: 'O monte de pedras respira devagar na frente da ponte. A runa no meio dele pulsa.' }] : [{ s: 'kael', e: 'neutro', t: 'Esse monte de pedra não estava aqui na semana passada.' }, { s: 'nar', t: 'No meio do musgo há uma runa. O pingente do Kael esquenta.' }, { s: 'lira', e: 'surpreso', t: 'Gente... a pedra está respirando.' }];
  if (!flags.treino) return [...intro, { s: 'bram', e: 'neutro', t: 'Que tal a gente treinar no capim antes de cutucar isso aí?' }];
  return [...intro, { do: () => { flags.viuGuardiao = 1; } },
    { s: 'bram', e: 'neutro', t: nv < 4 ? 'Parece forte demais pra gente agora. Eu voltaria com mais treino e umas poções.' : 'A gente dá conta. Eu seguro, vocês batem.' },
    { choice: ['Enfrentar o Guardião', 'Ainda não'], then: [[{ do: () => setTimeout(() => startBattle('guardiao'), 60) }], [{ s: 'kael', e: 'neutro', t: 'Vamos nos preparar melhor.' }]] }];
}
// ---------- Fim do prólogo: o portão da floresta se abre ----------
function cenaPortao(ex) {
  const k = (t, e = 'neutro') => ({ s: 'kael', e, t }), l = (t, e = 'neutro') => ({ s: 'lira', e, t }), b = (t, e = 'neutro') => ({ s: 'bram', e, t }), nar = t => ({ s: 'nar', t });
  const escolha = { choice: ['Entrar na floresta', 'Voltar para o festival'], then: [
    [k('Desculpa, pai.', 'triste'), cena(), nar('Na praça, recolhem as últimas bandeirinhas. Ninguém vê três crianças passarem pela cerca.'), { do: () => setTimeout(() => fimPrologo(ex), 60) }],
    [cena(), b('Ótimo. Eu lembro onde ficou a última torta.', 'alegre')],
  ] };
  const parado = () => { P.x = 882; P.y = 722; P.dir = 'down'; P.moving = false; espalha();
    TRAIL.forEach((q, i) => { q.x = 882 + (i < 5 ? 0 : i < 21 ? -20 : 20); q.y = i < 5 ? 722 : 720; q.dir = 'down'; }); FOL.forEach(o => { o.x = TRAIL[o.lag].x; o.y = 720; o.dir = 'down'; }); document.body.classList.add('cenaAlta'); };
  if (flags.viuPortao) { parado(); return startDialog([cena('portao'), nar('A névoa espera do outro lado do portão.'), escolha]); }
  flags.viuPortao = 1; new Image().src = 'titulo/cena_portao.jpg'; mode = 'fade'; $('fade').classList.remove('hide');
  setTimeout(() => {
    const h = hourF(); if (h < 17.5 || h > 19) passaTempo((17.75 * 60 - CLOCK + 1440) % 1440); // a cena é ao entardecer
    parado(); setTimeout(() => { $('fade').classList.add('hide'); startDialog([
      cena('portao'), nar('Fim de tarde. O portão da floresta se move antes que alguém encoste nele.'), l('A runa do Guardião está quente. Foi ela que abriu.', 'surpreso'),
      b('Ainda tem música na praça. Dá tempo de voltar e comer a última torta.'), k(flags.prometeu ? 'Eu prometi pro meu pai que não entrava.' : 'Eu disse pro meu pai que ia tentar não entrar.', 'triste'),
      nar('O pingente brilha. Longe, entre as árvores, dois olhos verdes se acendem. Depois se apagam.'), k('Eu sonhei com isso hoje de manhã. Não era dragão nenhum.', 'surpreso'),
      k('Era um homem indo embora por entre as árvores. Eu chamava, e ele não virava.', 'triste'), l('Por que você não contou?', 'triste'), k('Achei que, se eu contasse, virava verdade.', 'triste'),
      b('Então é assim. Se a névoa chamar um de nós, os outros dois respondem.'), l('Palavra de druida.'), b('Palavra de bárbaro.', 'alegre'), escolha]); }, 500);
  }, 420);
}
function fimPrologo(ex) { // cartão do ato sobre a tela escura, e a floresta aparece atrás dele
  carrega(ex.to).catch(() => {}); // a floresta baixa enquanto o cartão do ato está na tela
  flags.prologo = 1; mode = 'fade'; document.body.classList.add('ato'); $('fade').classList.remove('hide'); sfx('ok');
  setTimeout(() => { const zb = $('zban'); zb.innerHTML = '<small>Fim do prólogo</small><b>Ato 1: Os porteiros</b><span>A Floresta da Névoa</span>'; zb.classList.remove('on'); void zb.offsetWidth; zb.classList.add('on'); }, 500);
  setTimeout(() => { document.body.classList.remove('ato'); changeRoom(ex); }, 3000);
}
let PEDRAS_T = -99; // quando as pedras do Guardião caíram no rio
function fimGuardiao() {
  flags.guardiao = 1; PEDRAS_T = t0; arrumaMundo(); for (let i = 0; i < 4; i++) setTimeout(() => sfx('splash'), i * 350);
  startDialog([{ s: 'nar', t: 'O Guardião se desfaz. As pedras rolam para dentro do rio, uma atrás da outra, e param em fila.' }, { s: 'bram', e: 'surpreso', t: 'Ele... fez um caminho pra gente?' }, { s: 'lira', e: 'neutro', t: 'Acho que ele não queria brigar. Só estava guardando a passagem.' },
    { s: 'nar', t: 'No musgo que sobrou há uma runa lisa e quente.' }, { s: 'kael', e: 'surpreso', t: 'É a mesma marca do pingente do vô!' },
    { s: 'nar', t: 'Preso nas raízes há um rolo de couro: o mapa dos Campos do Leste.' },
    { do: () => { giveItem(); toast('Novos itens: Runa e Mapa dos Campos'); } }, { s: 'bram', e: 'neutro', t: 'Vocês repararam que eu fui na frente? Meu pai ia gostar de ver.' }, { s: 'kael', e: 'neutro', t: 'Você tremia o tempo todo.' }, { s: 'bram', e: 'triste', t: 'Tremer pode. Ele só me pediu pra não sair da frente.' }, { s: 'lira', e: 'alegre', t: flags.loja ? 'O Elias entende de runa. Vamos mostrar pra ele antes de seguir?' : 'Aquele homem da carroça tinha ferramentas de artesão. Será que ele entende disso?' }, { do: () => setTimeout(autoSalva, 60) }]);
}
function talkElias() {
  if (!flags.loja) {
    const n = MAT.madeira || 0, pede = [{ s: 'elias', e: n >= 2 ? 'alegre' : 'neutro', t: n >= 2 ? 'Isso aí na mochila é galho bom! Me dá dois pedaços e a roda fica nova.' : `Preciso de 2 madeiras para a roda. Vocês têm ${n}. Os Musguitos do capim vivem largando galho.` },
      ...(n >= 2 ? [{ choice: ['Dar 2 madeiras', 'Ainda não'], then: [[{ do: () => { MAT.madeira -= 2; if (!MAT.madeira) delete MAT.madeira; MAT.pocao = (MAT.pocao || 0) + 1; flags.mat = { ...MAT }; } }, { s: 'nar', t: 'Elias encaixa a madeira na roda, bate três vezes e a carroça fica de pé.' }, { s: 'elias', e: 'alegre', t: 'Firme como carvalho! Tomem uma Poção de Vida pelo favor.' }, { s: 'elias', t: 'Me procurem na praça de Aurélia. Vou abrir a Oficina lá.' }, { do: () => { toast('Novo item: Poção de Vida'); setTimeout(abreOficina, 60); } }], [{ s: 'elias', t: 'Sem pressa. A carroça não vai a lugar nenhum.' }]] }] : [])];
    if (flags.elias) return pede;
    return [{ s: 'elias', t: 'Cuidado com esse capim, crianças. Já me custou uma roda.' }, { s: 'kael', e: 'surpreso', t: 'O que aconteceu com a carroça?' }, { s: 'elias', t: 'Um Besouro-casca deste tamanho. Sou o Elias, artesão. Eu ia abrir minha oficina em Aurélia, para o festival.' }, { s: 'lira', e: 'alegre', t: 'A gente ajuda!' }, { do: () => { flags.elias = 1; } }, ...pede];
  }
  const abre = { do: () => setTimeout(abreLoja, 30) };
  if (flags.guardiao && !flags.runaVista) return [{ s: 'elias', e: 'surpreso', t: 'Deixa eu ver essa runa... Isso é trabalho dos antigos. Fazia anos que eu não via uma.' }, { s: 'elias', e: 'alegre', t: 'Copiei o traço dela. Com isso já arrisco duas peças novas pra vocês.' }, { do: () => { flags.runaVista = flags.oficina = 1; toast('Oficina: 2 receitas novas'); } }, abre];
  if (!flags.oficina) return [{ s: 'elias', e: 'alegre', t: 'Bem-vindos à Oficina! Vocês trazem o material, eu faço a peça.' }, { s: 'elias', t: 'Por enquanto só o simples, com o que se acha nos Campos do Leste. Quando a estrada abrir, chega coisa melhor.' }, { do: () => { flags.oficina = 1; } }, abre];
  return [abre];
}
function abreOficina() { // a tela escurece, e a carroça vai para a vila
  mode = 'fade'; $('fade').classList.remove('hide'); setTimeout(() => { flags.loja = 1; arrumaMundo(); setTimeout(() => { $('fade').classList.add('hide'); mode = 'play'; autoSalva(); }, 200); }, 420);
}
// receitas: cada etapa libera um grupo. Etapa 1 usa só o que se acha na Rota 1; lugar novo libera a próxima.
const RECEITAS = [
  { id: 'pocao', etapa: 1, usa: { essencia: 1, amora: 2 } }, { id: 'tonico', etapa: 1, usa: { raiz: 1, cogumelo: 1 } },
  { id: 'espeto', etapa: 1, usa: { carne: 2, madeira: 1 } }, { id: 'brasa', etapa: 1, usa: { essencia: 1, madeira: 2 } }, { id: 'fumaca', etapa: 1, usa: { cogumelo: 1, essencia: 1 } }, { id: 'isca', etapa: 1, usa: { carne: 1, amora: 1, moeda: 5 } },
  { id: 'polume', etapa: 3, usa: { pena: 1, essencia: 1 } }, { id: 'unguento', etapa: 3, usa: { casca: 2, raiz: 1 } }, { id: 'aurora', etapa: 3, usa: { prata: 1, seiva: 1 } },
  { id: 'trovao', etapa: 4, usa: { cristal: 1, penagelo: 1 } }, { id: 'teia', etapa: 4, usa: { liquen: 1, la: 1 } }, { id: 'elixir', etapa: 4, usa: { edelvais: 1, nucleo: 1, lume: 1 } },
  { id: 'espadaref', etapa: 1, usa: { metal: 2, madeira: 2, moeda: 6 } }, { id: 'cajadoruna', etapa: 1, usa: { runa: 1, essencia: 2, moeda: 6 } }, { id: 'clava', etapa: 1, usa: { madeira: 4, metal: 1, moeda: 6 } },
  { id: 'escudocasca', etapa: 2, usa: { metal: 4, madeira: 2, moeda: 12 } }, { id: 'amuleto', etapa: 2, usa: { lume: 1, runa: 1, moeda: 12 } },
];
let lojaSel = 0;
const etapaAberta = { 1: () => 1, 2: () => flags.runaVista, 3: () => flags.mata, 4: () => flags.monte }, receitas = () => RECEITAS.filter(r => etapaAberta[r.etapa]()), podeFazer = r => Object.entries(r.usa).every(([k, n]) => (MAT[k] || 0) >= n);
function abreLoja() { if (mode !== 'play') return; togglePause(true); $('pause').classList.remove('on'); $('loja').classList.add('on'); lojaSel = 0; renderLoja(); }
function fechaLoja() { togglePause(false); sfx('ok'); autoSalva(); }
const NOMES_AT = { atq: 'Ataque', def: 'Defesa', mag: 'Magia', vel: 'Velocidade' }, dono = id => Object.keys(EQ).find(k => Object.values(EQ[k]).includes(id));
function renderLoja() {
  const l = receitas(), r = l[lojaSel], it = ITEMS[r.id], tem = it && OWN.has(r.id), usando = tem && dono(r.id), q = PARTY.find(p => p.id === it?.quem[0]);
  $('lojaMo').innerHTML = `<img src="${icone('moeda')}" alt="Moedas">${MAT.moeda || 0}`;
  $('lojaL').innerHTML = l.map((r, i) => { const t = ITEMS[r.id] && OWN.has(r.id), ok = t || podeFazer(r); return `<button data-r="${i}" class="${i === lojaSel ? 'on' : ''}${ok ? '' : ' fal'}"><img src="${icone(r.id)}" alt=""><span>${(ITEMS[r.id] || INFO[r.id]).nome}</span><em>${t ? 'Feito' : ok ? 'Dá para fazer' : 'Falta material'}</em></button>`; }).join('') + `<small>${flags.runaVista ? 'Mais receitas chegam com a próxima rota.' : 'Elias promete peças melhores quando a ponte do rio Claro abrir.'}</small>`;
  let ef; if (it) { const cur = ITEMS[EQ[q.id][it.slot]]; ef = Object.keys(NOMES_AT).filter(k => it[k] || cur?.[k]).map(k => { const d = (it[k] || 0) - (cur && cur !== it ? cur[k] || 0 : 0); return `${NOMES_AT[k]} +${it[k] || 0}${cur && cur !== it ? ` (${d >= 0 ? '+' : ''}${d})` : ''}`; }).join(' · '); } else ef = INFO[r.id].ef;
  $('lojaD').innerHTML = `<div class="cab"><img src="${icone(r.id)}" alt=""><div><b>${(it || INFO[r.id]).nome}</b>${it ? it.quem.length > 1 ? 'Qualquer um do grupo' : 'Para ' + q.nome : `Você tem ${INFO[r.id].tem()}`}</div></div><p>${(it || INFO[r.id]).desc}</p><p class="ef">${ef}</p>` + (tem ? '' : `<ul>${Object.entries(r.usa).map(([k, n]) => `<li class="${(MAT[k] || 0) < n ? 'no' : ''}"><img src="${icone(k)}" alt=""><span>${MATS[k]}</span><i>${MAT[k] || 0}/${n}</i></li>`).join('')}</ul>`) + `<button data-ok="1" class="${tem ? usando ? 'off' : '' : podeFazer(r) ? '' : 'off'}">${tem ? usando ? 'Em uso' : 'Equipar' : 'Fazer'}</button>`;
  $('lojaDica').textContent = tecla('', 'Setas para escolher, Espaço para fazer, X para fechar.'); $('lojaL').querySelector('.on')?.scrollIntoView({ block: 'nearest' });
}
function fazReceita() {
  const r = receitas()[lojaSel], it = ITEMS[r.id];
  if (it && OWN.has(r.id)) { if (dono(r.id)) return; EQ[it.quem[0]][it.slot] = r.id; flags.eq = JSON.parse(JSON.stringify(EQ)); sfx('ok'); toast(`${PARTY.find(p => p.id === it.quem[0]).nome} equipou ${it.nome}`); return renderLoja(); }
  if (!podeFazer(r)) { sfx('miss'); return toast('Falta: ' + Object.entries(r.usa).filter(([k, n]) => (MAT[k] || 0) < n).map(([k, n]) => `${MATS[k]} x${n - (MAT[k] || 0)}`).join(', ')); }
  for (const k in r.usa) { MAT[k] -= r.usa[k]; if (!MAT[k]) delete MAT[k]; } if (it) giveItem(r.id); else MAT[r.id] = (MAT[r.id] || 0) + 1; flags.mat = { ...MAT }; sfx('forja'); toast(`${(it || INFO[r.id]).nome}: pronto!`); renderLoja();
}
function teclaLoja(e) {
  const c = e.code, n = receitas().length; e.preventDefault(); if (['Escape', 'KeyP', 'KeyI', 'KeyX', 'Backspace'].includes(c)) { if (!e.repeat) fechaLoja(); return; }
  if (['Space', 'Enter', 'KeyE', 'KeyZ'].includes(c)) { if (!e.repeat) fazReceita(); return; }
  const d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c]; if (d) { lojaSel = (lojaSel + d + n) % n; sfx('tick'); renderLoja(); }
}
function pedrasDoRio(x) { // as pedras do Guardião, em fila, viram a passagem
  if (!flags.guardiao) return; const rx = RIVER[0] + 4;
  [[4, 482, 9, 21], [18, 478, 8, 22], [31, 484, 9, 23], [45, 479, 8, 24], [58, 483, 9, 25]].forEach(([a, y, s, k], i) => { const q = clamp((t0 - PEDRAS_T - i * .35) / .4, 0, 1); if (q <= 0) return; const X = rx + a, Y = y - (1 - q * q) * 46, r = rng(k * 77);
    if (q < 1 || t0 - PEDRAS_T - i * .35 < .8) ell(x, X, y + 3, 12 + 6 * q, 5, 'rgba(210,245,240,.5)'); ell(x, X, y + 4, s + 2.5 + Math.sin(t0 * 2 + i) * .6, 5.4, 'rgba(200,240,232,.35)'); cen(x, 'd_pedra_chata', X, Y + 8, s * 2.3, 13); });
}
function carrocaQuebrada(x) {
  const a = 1956, gy = 440, r = rng(61); soft(x, a + 24, gy + 1, 34, 5, .5); x.save(); x.translate(a + 22, gy - 10); x.rotate(-.11); x.translate(-a - 22, -gy + 10); // pende para o lado sem roda
  R(x, '#3a2210', a + 42, gy - 16, 24, 2); box3(x, a, gy - 26, 46, 9, 12, r, { top: ['#5a3418', '#3a2010'], front: ['#a0703c', '#5a3418'], planksFront: 8 });
  box3(x, a + 3, gy - 34, 15, 6, 8, r, { top: ['#8a6a44', '#6a4a2a'], front: ['#6a4a2a', '#3a2414'], noShadow: true }); R(x, '#8a96a4', a + 22, gy - 34, 14, 4); R(x, '#c8d4dc', a + 22, gy - 34, 14, 1); R(x, '#5a6470', a + 26, gy - 30, 6, 5); // caixote e bigorna
  x.strokeStyle = '#8a5a30'; x.lineWidth = 2; x.beginPath(); x.moveTo(a + 39, gy - 25); x.lineTo(a + 44, gy - 40); x.stroke(); R(x, '#5a6470', a + 40, gy - 43, 9, 5); x.restore();
  const roda = (wx, wy, ry) => { ell(x, wx, wy, 7.5, ry + 1, C.out); ell(x, wx, wy, 6.5, ry, '#7a4e28'); ell(x, wx, wy, 4.6, ry * .7, '#3a2210'); for (let k = 0; k < 4; k++) { const an = k * Math.PI / 4; x.strokeStyle = '#a8743c'; x.lineWidth = 1; x.beginPath(); x.moveTo(wx - Math.cos(an) * 5, wy - Math.sin(an) * ry * .75); x.lineTo(wx + Math.cos(an) * 5, wy + Math.sin(an) * ry * .75); x.stroke(); } }; roda(a + 38, gy - 6, 6.5); roda(a + 2, gy + 3, 3); // a outra está caída no chão
}
function oficinaBase(x) { // a banca do Elias, com a bigorna ao lado
  const { a, b, w } = OFI, cx = a + w / 2; soft(x, cx + 6, b + 21, 40, 7, .5); cen(x, 'ofi_banca', cx, b + 23); soft(x, a - 14, b + 20, 16, 4, .5); cen(x, 'bigorna', a - 16, b + 22);
}
function placaOficina(x) { const X = OFI.a + OFI.w / 2, Y = OFI.b + 14 + Math.sin(t0 * 1.6) * .4; R(x, C.out, X - 9, Y - 6, 18, 11); R(x, '#e2cb9c', X - 8, Y - 5, 16, 9); R(x, '#8a5a30', X - 1, Y - 2, 2, 6); R(x, '#5a6470', X - 4, Y - 4, 8, 3); }
// ----- espada e escudo durante a exploração -----
const FA = { swing: 0, dur: .26, step: 0, guard: false, hurt: 0 };
const BUSH = []; // arbustos que a espada corta
const SPARKS = []; let WISP = null;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 1800); }
function facing() { return P.dir === 'side' ? [P.flip ? -1 : 1, 0] : P.dir === 'up' ? [0, -1] : [0, 1]; }
function maxCombo() { return 3; } // os três golpes desde o começo (Igor, 24/12): o 3º finaliza
function fieldSlash() {
  if (mode !== 'play') return;
  if (!EQ.kael.arma) return toast(OWN.has('espada') ? `Equipe a espada no inventário${tecla('', ' (I)')}.` : 'Kael ainda não tem uma espada.');
  if (FA.swing > 0) { if (1 - FA.swing / FA.dur > .35 && FA.step + 1 < maxCombo()) FA.queue = 1; return; } // guarda o próximo golpe
  const next = FA.chain > 0 && FA.step + 1 < maxCombo() ? FA.step + 1 : 0;
  startSwing(next);
}
function startSwing(step) {
  const sw = SWING[step]; FA.step = step; FA.dur = sw.dur; FA.swing = sw.dur; FA.queue = 0; FA.hitDone = 0; FA.combo = step + 1; FA.comboShow = step ? .9 : 0;
  sfx(step === 2 ? 'crit' : 'swing');
}
function swingHit() {
  const sw = SWING[FA.step], k = PARTY.find(p => p.id === 'kael'), [fx, fy] = facing(), fim = FA.step === 2, reach = 15, hx = P.x + fx * 12, hy = P.y - 4 + fy * 9;
  const dmg = (stt0('kael', 'atq') / 6) * sw.mult * (1 + (k ? k.nv - 1 : 0) * .1); // dano cresce no combo e com o nível
  // a finalização fatia tudo numa faixa de 44 px à frente; os outros golpes pegam só o que está perto
  const pega = (o, m) => { if (!fim) return Math.hypot(o.x - hx, o.y - hy) < reach - m; const dx = o.x - P.x, dy = o.y - P.y, f = dx * fx + dy * fy, l = Math.abs(dx * fy) + Math.abs(dy * fx); return f > -4 && f < 44 && l < 13; };
  for (const b of BUSH) if (!b.cut && pega(b, 0)) {
    b.hp = fim ? 0 : (b.hp ?? 2.6) - dmg; b.shake = .25; sfx('thorn');
    for (let i = 0; i < 6; i++) RUST.push({ x: b.x + (Math.random() - .5) * 12, y: b.y - 6 - Math.random() * 8, vx: (Math.random() - .5) * 50, vy: -14 - Math.random() * 20, t: 0, c: Math.random() < .5 ? '#3e6a26' : '#6aa03a' });
    if (b.hp <= 0) { b.cut = 1; (flags.colhe ||= {})[b.p.id] = agora() + b.p.dias * 1440; const i = room.solid.indexOf(b.sol); if (i >= 0) room.solid.splice(i, 1); for (let n = 0; n < 18; n++) RUST.push({ x: b.x + (Math.random() - .5) * 14, y: b.y - 8 - Math.random() * 10, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 30, t: 0, c: Math.random() < .5 ? '#3e6a26' : '#6aa03a' }); }
  }
  for (const c of AREAS[P.room]?.tg || TG) if (!c.flat && pega(c, 1)) { c.flat = t0 + 25; for (let n = 0; n < 3; n++) RUST.push({ x: c.x, y: c.y - 6, vx: (Math.random() - .5) * 50, vy: -16 - Math.random() * 20, t: 0, c: '#9cc050' }); }
  const near = [...Object.values(NPC).filter(n => n.room === P.room && !n.hidden), ...(P.room === 'vila' ? AG.filter(a => !a.hidden) : [])].find(n => Math.hypot(n.x - hx, n.y - hy) < 16);
  if (near) near.bub = { t: ['Ei! Cuidado com isso!', 'Olha a espada, menino!', 'Tá treinando, é?'][(Math.random() * 3) | 0], until: t0 + 2 };
}
function stt0(id, k) { const m = PARTY.find(p => p.id === id); return (m ? m[k] : 6) + bonus(id, k); }
function tickSwing(dt) {
  FA.comboShow = Math.max(0, (FA.comboShow || 0) - dt); FA.chain = Math.max(0, (FA.chain || 0) - dt);
  if (FA.swing <= 0) return;
  FA.swing -= dt; const k = 1 - FA.swing / FA.dur;
  const h = SWING[FA.step].hit; if (k > h - .22 && k <= h) { const [fx, fy] = facing(), d = (FA.step === 2 ? 18 : 4) * dt / (.22 * FA.dur), nx = P.x + fx * d, ny = P.y + fy * d; if (!hit(nx, ny)) { P.x = nx; P.y = ny; } } // avança com o golpe
  if (!FA.hitDone && k > h) { FA.hitDone = 1; if (FA.step === 2) { const [a, b] = PONTA[P.dir]; impacto(P.x + a * (P.flip && P.dir === 'side' ? -1 : 1), P.y + b, P.dir, P.flip); FA.tremor = t0 + .28; sfx('slam'); } swingHit(); }
  if (FA.swing <= 0) { FA.swing = 0; if (FA.queue) startSwing(FA.step + 1); else { FA.chain = .32; if (FA.step === maxCombo() - 1) FA.chain = 0; } }
}
function updField(dt) {
  const sw = !!EQ.kael.arma, sh = !!EQ.kael.escudo; if (sw !== FA.sw) { FA.sw = sw; document.body.classList.toggle('sword', sw); } if (sh !== FA.sh) { FA.sh = sh; document.body.classList.toggle('shield', sh); }
  tickSwing(dt); FA.hurt = Math.max(0, FA.hurt - dt); rebrota();
  if (FA.guard && !EQ.kael.escudo) FA.guard = false;
  // inimigos não ficam visíveis no mapa: só aparecem nos encontros do capim alto
  if (true) return;
  if (!WISP) WISP = { x: 2300, y: 560, ph: 0, cd: 3 };
  WISP.ph += dt; WISP.x = 2240 + Math.sin(WISP.ph * .4) * 110; WISP.y = 560 + Math.sin(WISP.ph * .9) * 40;
  const d = Math.hypot(P.x - WISP.x, P.y - WISP.y); WISP.cd -= dt;
  if (mode === 'play' && d < 110 && WISP.cd < 0) { WISP.cd = 2.2 + Math.random() * 1.5; const a = Math.atan2(P.y - 10 - (WISP.y - 18), P.x - WISP.x); SPARKS.push({ x: WISP.x, y: WISP.y - 18, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70, t: 0 }); sfx('fire'); }
  for (const s of SPARKS) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (!s.dead && Math.abs(s.x - P.x) < 7 && Math.abs(s.y - (P.y - 12)) < 12) { s.dead = 1; const [fx, fy] = facing(), blocked = FA.guard && (fx * -s.vx + fy * -s.vy) > 0;
      if (blocked) { sfx('guard'); toast('Bloqueou com o escudo!'); for (let k = 0; k < 10; k++) RUST.push({ x: P.x + fx * 8, y: P.y - 14, vx: (Math.random() - .5) * 60, vy: -20 - Math.random() * 30, t: 0, c: '#b0f8f0' }); }
      else { HERO.pv = Math.max(1, HERO.pv - 2); FA.hurt = .4; sfx('hit'); updParty(); toast('Uma faísca queimou o Kael! (-2 PV) Segure o escudo' + tecla('.', ' (V).')); } } }
  for (let i = SPARKS.length - 1; i >= 0; i--) if (SPARKS[i].dead || SPARKS[i].t > 2) SPARKS.splice(i, 1);
}
function drawField(x) { // faíscas e o fogo-fátuo arisco
  if (false && WISP && flags.trio && !BT) { const u = { k: 'fogo', x: WISP.x, y: WISP.y, lift: 0, flash: 0, ph: 1, alpha: .85 }; drawEnemy(x, u); x.save(); x.globalCompositeOperation = 'lighter'; glow(x, WISP.x, WISP.y - 18, 22, '150,240,255', .35); for (const s of SPARKS) { glow(x, s.x, s.y, 7, '170,250,255', .8); R(x, '#ffffff', s.x - 1, s.y - 1, 2, 2); } x.restore(); }
}
// ---------- Coleta: cada bioma tem seus itens, e cada item leva um tempo para crescer de novo ----------
// dias: dias do jogo (1 dia = 6 minutos). Itens simples voltam em 1 dia; quanto mais raro, mais demora. Lugar novo: some uma linha em PONTOS.
const COLETA = {
  amora: { um: 'Amora', varios: 'Amoras', dias: 1, qtd: [1, 2], mat: 'amora', bioma: 'campina', cresce: 'Os frutos', fim: 'todas as amoras daqui' },
  erva: { um: 'Erva Medicinal', varios: 'Ervas Medicinais', dias: 2, qtd: [1, 1], bag: 'erva', bioma: 'campina', cresce: 'As ervas', fim: 'toda a erva daqui' },
  cogumelo: { um: 'Cogumelo do bosque', varios: 'Cogumelos do bosque', dias: 2, qtd: [1, 2], mat: 'cogumelo', bioma: 'bosque', cresce: 'Os cogumelos', fim: 'todos os cogumelos daqui' },
  junco: { um: 'Raiz-d\'água', varios: 'Raízes-d\'água', dias: 3, qtd: [1, 2], mat: 'raiz', bioma: 'margem do rio', cresce: 'As raízes', fim: 'todas as raízes daqui' },
  prata: { um: 'Flor-da-noite', varios: 'Flores-da-noite', dias: 5, qtd: [1, 1], mat: 'prata', bioma: 'floresta', cresce: 'A flor', fim: 'a flor-da-noite' },
  roxa: { um: 'Mirtilo da mata', varios: 'Mirtilos da mata', dias: 1, qtd: [1, 2], mat: 'mirtilo', bioma: 'floresta', cresce: 'Os frutos', fim: 'todos os mirtilos daqui' },
  dourado: { um: 'Cogumelo dourado', varios: 'Cogumelos dourados', dias: 3, qtd: [1, 2], mat: 'dourado', bioma: 'floresta', cresce: 'Os cogumelos', fim: 'todos os cogumelos dourados daqui' },
  curativa: { um: 'Erva Medicinal', varios: 'Ervas Medicinais', dias: 2, qtd: [1, 2], bag: 'erva', bioma: 'floresta', cresce: 'As raízes', fim: 'toda a raiz curativa daqui' },
  bolota: { um: 'Madeira', varios: 'Madeiras', dias: 2, qtd: [1, 2], mat: 'madeira', bioma: 'floresta', cresce: 'Os galhos', fim: 'os galhos caídos sob o carvalho' },
  edelvais: { um: 'Flor-de-neve', varios: 'Flores-de-neve', dias: 5, qtd: [1, 1], mat: 'edelvais', bioma: 'montanha', cresce: 'A flor', fim: 'a flor-de-neve' },
  azulina: { um: 'Fruta azul', varios: 'Frutas azuis', dias: 1, qtd: [1, 2], mat: 'azulina', bioma: 'montanha', cresce: 'Os frutos', fim: 'todas as frutas azuis daqui' },
  liquen: { um: 'Líquen prateado', varios: 'Líquens prateados', dias: 3, qtd: [1, 2], mat: 'liquen', bioma: 'montanha', cresce: 'O líquen', fim: 'todo o líquen daqui' },
  alpina: { um: 'Erva Medicinal', varios: 'Ervas Medicinais', dias: 2, qtd: [1, 2], bag: 'erva', bioma: 'montanha', cresce: 'As folhas', fim: 'toda a erva alpina daqui' },
  veio: { um: 'Cristal azul', varios: 'Cristais azuis', dias: 4, qtd: [1, 2], mat: 'cristal', bioma: 'montanha', cresce: 'O cristal', fim: 'o veio de cristal' },
  lume: { um: 'Flor-de-lume', varios: 'Flores-de-lume', dias: 5, qtd: [1, 1], mat: 'lume', bioma: 'clareira', cresce: 'A flor', fim: 'a flor-de-lume' },
};
// [tipo, canteiro, x, y]: quando o canteiro inteiro acaba, o jogo avisa
// ---------- Floresta fechada (Rota 2): entra pelo portão ao sul da vila. Protetor: o Ancião da Mata ----------
// O mapa é um cenário próprio. O Kael só anda dentro das trilhas e clareiras; o resto é mata cerrada.
const MATA = { w: 1100, h: 1200 }, ANC = [640, 1036];
const TRILHAS_MATA = [ // [x1, y1, x2, y2, largura para cada lado]
  ...[[550, 20], [545, 210], [420, 330], [385, 500], [520, 620], [700, 700], [695, 860], [580, 950], [560, 1040]].map((p, i, l) => l[i + 1] && [...p, ...l[i + 1], 72]).filter(Boolean),
  [385, 500, 200, 468, 62], [545, 215, 760, 250, 62], [700, 1044, 1092, 1044, 58], [760, 250, 868, 336, 66], [520, 620, 335, 718, 62], [335, 718, 285, 818, 70],
];
const CLAREIRA_MATA = [570, 1044, 210, 104];
const FOLGA = 84;
// base sólida de cada peça: [largura, altura] do apoio em fração do desenho (árvore segura só no tronco)
const APOIO = { m_pico: [.38, .11], m_paredao: [.45, .13], m_rocha: [.38, .18], m_pedras: [.3, .13], m_neve: [.3, .12], m_pinheiro: [.13, .05], m_seca: [.11, .05],
  f_gigante: [.17, .06], f_escura: [.14, .05], f_pinheiro: [.13, .05], f_retorcida: [.14, .05], f_oca: [.22, .08], f_toco: [.26, .13] };
function apoio(solidE, n, X, Y, s) { const a = APOIO[n], im = CEN[n]; if (!a || !im) return; const ry = clamp(im.height * s * a[1], 4, 16); solidE.push([X, Y - ry, Math.max(5, im.width * s * a[0]), ry]); }
// quem alcança o pé ou o vão atrás de uma peça precisa dela viva, para passar na frente ou atrás certo
const aoAlcance = (n, X, Y, s, A) => { const h = CEN[n].height * s, w = CEN[n].width * s; return naTrilha(X, Y - h * .45, FOLGA + w * .3, A); };
function naTrilha(x, y, folga = 0, A = AREAS[P.room] || AREAS.mata) {
  const [cx, cy, rx, ry] = A.clareira; if (((x - cx) / (rx + folga)) ** 2 + ((y - cy) / (ry + folga)) ** 2 < 1) return true;
  return A.trilhas.some(([a, b, c, d, r]) => { const vx = c - a, vy = d - b, k = clamp(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(x - a - vx * k, y - b - vy * k) < r + folga; });
}
// a luta na mata acontece no chão aberto mais perto, para as árvores não cobrirem ninguém
function campoNaMata(px, py) {
  const M = AREAS[P.room];
  const cabe = (x, y) => [[-90, -30], [-90, 30], [-50, 0], [20, 0], [85, -30], [85, 30]].filter(([dx, dy]) => !naTrilha(x + dx, y + dy, -8)).length;
  let melhor = null, nota = 1e9;
  for (let y = py - 140; y <= py + 140; y += 20) for (let x = px - 160; x <= px + 160; x += 20) { const n = cabe(x, y) * 1000 + Math.hypot(x - px, y - py); if (n < nota) { nota = n; melhor = { x: clamp(x, 160, M.w - 200), y: clamp(y, 150, M.h - 100) }; } }
  return melhor;
}
const TALL_MATA = [[586, 214, 130, 60], [212, 486, 130, 44], [352, 372, 84, 76], [596, 704, 120, 82], [288, 704, 104, 92], [430, 596, 96, 56]];
const TG_MATA = [], TGR_MATA = new Map();
const nomeMata = 'gigante escura retorcida oca pinheiro caido toco samambaia espinho cogumelos runa arco coluna altar cervo raizes lanterna cipos'.split(' ').map(n => 'f_' + n);
function buildMata() {
  const r = rng(7707), [bg, x] = mk(MATA.w * 2, MATA.h * 2); x.scale(2, 2); x.imageSmoothingEnabled = true;
  textura(x, 'grama', 150, 0, 0, MATA.w, MATA.h); R(x, 'rgba(10,38,40,.5)', 0, 0, MATA.w, MATA.h);
  for (let i = 0; i < 150; i++) mancha(x, 'folhas', 120, r() * MATA.w, r() * MATA.h, 40 + r() * 50, 26 + r() * 30, .8);
  R(x, 'rgba(6,20,24,.34)', 0, 0, MATA.w, MATA.h);
  // chão batido das trilhas e da clareira
  for (const [a, b, c, d, lg] of TRILHAS_MATA) { const n = Math.ceil(Math.hypot(c - a, d - b) / 18); for (let i = 0; i <= n; i++) { const k = i / n; mancha(x, 'terra', 130, a + (c - a) * k + (r() - .5) * 14, b + (d - b) * k + (r() - .5) * 10, lg * .72, lg * .5, .62); } }
  mancha(x, 'grama', 150, CLAREIRA_MATA[0], CLAREIRA_MATA[1], CLAREIRA_MATA[2] * 1.05, CLAREIRA_MATA[3] * 1.1, .7);
  for (let i = 0; i < 26; i++) mancha(x, 'folhas', 90, 100 + r() * 900, 80 + r() * 1040, 16 + r() * 20, 10 + r() * 12, .5);
  for (let i = 0; i < 60; i++) { const X = r() * MATA.w, Y = r() * MATA.h; if (naTrilha(X, Y, -10, AREAS.mata)) mancha(x, 'flores', 110, X, Y, 14 + r() * 14, 9 + r() * 9, .5); }
  for (let i = 0; i < 420; i++) { const X = r() * MATA.w, Y = r() * MATA.h; if (naTrilha(X, Y, 8, AREAS.mata)) cen(x, r() < .7 ? 'd_capim' : r() < .5 ? 'd_pedras' : 'f_samambaia', X, Y, ...(r() < .7 ? [13, 9] : [14, 9])); }
  const props = [], nl = [], solid = [], solidE = [], sombra = (X, Y, rx) => { const g0 = x.createRadialGradient(X, Y, 0, X, Y, rx); g0.addColorStop(0, 'rgba(4,14,16,.62)'); g0.addColorStop(1, 'rgba(4,14,16,0)'); x.save(); x.translate(X, Y); x.scale(1, .5); x.translate(-X, -Y); x.fillStyle = g0; x.fillRect(X - rx, Y - rx, rx * 2, rx * 2); x.restore(); };
  const poe = (n, X, Y, s = 1, o = {}) => {
    const im = CEN[n]; if (!im) return; const w = im.width * s, h = im.height * s, alto = h > 60;
    props.push({ y: o.y ?? Y, b: [X - w / 2 - 8, Y - h - 8, w + 16, h + 18], a: c => {
      const esconde = q => q.y < Y - 2 && q.y > Y - h + 6 && Math.abs(q.x - X) < w * .4 + 8;
      const tapa = BT ? h > 34 && BT.units.some(esconde) : alto && esconde(P); if (tapa) c.globalAlpha *= BT ? .28 : .45; // na luta, nada pode cobrir heróis e inimigos
      if (o.vento) { c.save(); c.translate(X, Y); c.transform(1, 0, wind(X, Y, t0) * .012, 1, 0, 0); cen(c, n, 0, 0, w, h); c.restore(); } else cen(c, n, X, Y, w, h);
      if (tapa) c.globalAlpha /= .45; } });
  };
  // mata cerrada em volta: perto da trilha é desenhada ao vivo; o fundo é pintado uma vez no chão
  const ARV = ['f_escura', 'f_pinheiro', 'f_retorcida', 'f_gigante', 'f_escura', 'f_pinheiro', 'f_oca'], fundo = [];
  for (let gy = 40; gy < MATA.h + 90; gy += 46) for (let gx = (gy / 46 & 1) * 30; gx < MATA.w + 30; gx += 60) {
    const X = gx + (r() - .5) * 22, Y = gy + (r() - .5) * 18; if (naTrilha(X, Y, 12, AREAS.mata)) continue;
    let n = ARV[(r() * ARV.length) | 0], s = .78 + r() * .3; const H = CEN[n].height * s, W2 = CEN[n].width * s * .42;
    let tapa = false; for (let yy = Y - H + 14; yy < Y - 8 && !tapa; yy += 16) for (const dx of [-W2, 0, W2]) if (naTrilha(X + dx, yy, -6, AREAS.mata)) { tapa = true; break; }
    if (tapa) { n = ['f_samambaia', 'f_espinho', 'f_toco', 'f_samambaia'][(r() * 4) | 0]; s = .9 + r() * .4; }
    apoio(solidE, n, X, Y, s);
    if (aoAlcance(n, X, Y, s, AREAS.mata)) { sombra(X, Y, tapa ? 22 : 46); poe(n, X, Y, s, { vento: !tapa && r() < .5 }); } else fundo.push([n, X, Y, s]);
  }
  for (const [n, X, Y, s] of fundo) { sombra(X, Y, 44); cen(x, n, X, Y, CEN[n].width * s, CEN[n].height * s); }
  // pontos da história
  const chao = (n, X, Y, s) => { const w = CEN[n].width * s; mancha(x, 'terra', 90, X, Y - 2, w * .7 + 4, w * .26 + 4, .55); // a terra em volta e o capim prendem a peça ao chão
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = .55 + r() * .3; cen(x, i % 3 ? 'd_capim' : 'd_pedras', X + Math.cos(a) * w * d, Y + 1 + Math.sin(a) * w * d * .34, 9, 6); } };
  const peca = (n, X, Y, sw, sh, s = 1) => { chao(n, X, Y, s); sombra(X, Y, CEN[n].width * s * .6); poe(n, X, Y, s); if (sw) solid.push([X - sw / 2, Y - sh, sw, sh]); };
  peca('f_arco', 550, 96, 0, 0); solid.push([498, 72, 22, 26], [580, 72, 22, 26]);
  peca('f_oca', 176, 462, 40, 16); peca('f_caido', 260, 512, 68, 16); peca('f_altar', 878, 316, 54, 18);
  peca('f_lanterna', 830, 300, 14, 8); peca('f_lanterna', 926, 352, 14, 8); peca('f_coluna', 772, 214, 18, 10);
  peca('f_cervo', 262, 792, 34, 12); peca('f_runa', 322, 848, 24, 10); peca('f_coluna', 232, 838, 18, 10, .85);
  peca('f_samambaia', 652, 596, 0, 0, 1.4); peca('f_toco', 690, 618, 18, 8); peca('f_samambaia', 718, 604, 0, 0, 1.1); // moita no lugar das raízes e cipós soltos
  solid.push([790, 214, 22, 10], [492, 322, 26, 10]);
  props.push({ y: 224, b: [786, 190, 32, 40], a: c => { soft(c, 802, 224, 16, 4, .55); cen(c, flags.bauMata ? 'bau_musgo_aberto' : 'bau_musgo', 802, 226); } });
  props.push({ y: 332, b: [484, 290, 44, 50], a: c => { soft(c, 505, 331, 18, 5, .45); cen(c, 'fogueira', 505, 334); } });
  nl.push({ x: 505, y: 318, r: 52, c: '255,170,80', a: .75 });
  peca('f_lanterna', 486, 962, 14, 8); peca('f_lanterna', 668, 960, 14, 8);
  for (const [X, Y, s] of [[486, 250, .9], [360, 452, .7], [470, 570, 1], [760, 746, 1.1], [240, 452, .6], [806, 282, .8], [356, 776, .7], [452, 992, 1], [744, 1080, .9], [500, 1120, .7]]) { peca('f_cogumelos', X, Y, 18 * s, 6, s); nl.push({ x: X, y: Y - 12 * s, r: 34 * s, c: '90,190,255', a: .55 }); }
  nl.push({ x: 322, y: 824, r: 40, c: '120,255,170', a: .6 }, { x: 878, y: 296, r: 34, c: '150,255,190', a: .4 });
  for (const X of [830, 926, 486, 668]) nl.push({ x: X, y: (X > 800 ? (X < 900 ? 268 : 320) : 930), r: 40, c: '255,190,100', a: .45 });
  // o Ancião, deitado no meio da clareira (depois de vencido, cobre-se de flores)
  const bloco = [ANC[0] - 40, ANC[1] - 20, 78, 20]; solid.push(bloco);
  props.push({ y: ANC[1], b: [ANC[0] - 70, ANC[1] - 100, 140, 108], a: c => { if (BT && BT.chefe === 'anciao') return; soft(c, ANC[0], ANC[1] - 2, 48, 9, .55); quadroIni(c, 'anciao', 3, flags.anciao ? 3 : 2, ANC[0], ANC[1] + 2); } });
  const nar = t => [{ s: 'nar', t }];
  const acts = [
    { r: [160, 462, 36, 14], t: 'Examinar', say: () => { if (flags.ocoMata) return nar('O oco está vazio. Cheira a chuva.'); flags.ocoMata = 1; setTimeout(() => toast('Lição de Luz encontrada! Veja Golpes no inventário.'), 900); BAG.erva = (BAG.erva || 0) + 3; MAT.runa = (MAT.runa || 0) + 1; MAT.moeda = (MAT.moeda || 0) + 12; flags.mat = { ...MAT }; return nar('Alguém guardou coisas no oco da árvore: 3 ervas, 1 runa e 12 moedas.'); } },
    { r: [308, 846, 28, 10], t: 'Examinar', say: () => [{ s: 'nar', t: 'Uma pedra em pé, com o mesmo traço em espiral do pingente.' }, { s: 'lira', e: 'surpreso', t: 'Ela brilha quando o Kael chega perto. Reparou?' }] },
    { r: [246, 790, 32, 12], t: 'Examinar', say: () => [{ s: 'nar', t: 'Um cervo de pedra coberto de heras, olhando para o fundo da floresta.' }, { s: 'bram', e: 'neutro', t: 'Ele tá apontando o caminho. Ou tá só com fome.' }] },
    { r: [788, 222, 28, 10], t: 'Examinar', say: () => { if (flags.bauMata) return nar('O baú está vazio.'); flags.bauMata = 1; MAT.pocao = (MAT.pocao || 0) + 1; MAT.seiva = (MAT.seiva || 0) + 1; MAT.moeda = (MAT.moeda || 0) + 20; flags.mat = { ...MAT }; sfx('colhe'); return nar('Um baú coberto de musgo: 1 poção, 1 seiva âmbar e 20 moedas.'); } },
    { r: [490, 330, 30, 10], t: 'Examinar', say: () => [{ s: 'nar', t: 'Uma fogueira acesa. Alguém esteve aqui há pouco tempo.' }, { s: 'bram', e: 'neutro', t: 'Marca de bota. Grande. E cheiro de carvão de forja.' }, { s: 'kael', e: 'neutro', t: '...Muita gente usa carvão.' }] },
    { r: [852, 318, 52, 14], t: 'Examinar', say: () => nar('Um altar antigo. Há restos de flores secas, deixados há muito tempo.') },
    { r: [ANC[0] - 46, ANC[1] - 4, 92, 14], t: 'Examinar', say: () => flags.anciao ? nar('O Ancião dorme coberto de flores. A mata respira junto com ele.') : [{ s: 'nar', t: 'Um cervo enorme, feito de pedra e musgo, dorme no meio da clareira. Entre os chifres há um rolo de couro.' }, { s: 'lira', e: 'surpreso', t: 'É o protetor da floresta. Se a gente chegar mais perto, ele acorda.' }, ...(HERO.nv < 6 ? [{ s: 'bram', e: 'neutro', t: 'Ele é enorme. Eu treinaria mais no capim da mata e levaria poções.' }] : []),
      { choice: ['Acordar o Ancião', 'Ainda não'], then: [[{ do: () => setTimeout(() => startBattle('anciao'), 60) }], [{ s: 'kael', e: 'neutro', t: 'Vamos nos preparar melhor.' }]] }] },
  ];
  const [c, q] = mk(MATA.w, 60); const g1 = q.createLinearGradient(0, 0, 0, 60); g1.addColorStop(0, 'rgba(6,16,18,0)'); g1.addColorStop(1, 'rgba(6,16,18,.9)'); q.fillStyle = g1; q.fillRect(0, 0, MATA.w, 60); x.drawImage(c, 0, MATA.h - 60);
  rooms.mata = { nome: 'Floresta da Névoa', titulo: 'Rota 2', outdoor: 1, mata: 1, bg, props, w: MATA.w, h: MATA.h, sun: [], nl, floorRect: [20, 30, MATA.w - 40, MATA.h - 50], houses: [], solid, solidE, acts, bloco,
    porta: [1000, 970, 24, 150], exits: [{ r: [492, 30, 116, 16], to: 'vila', at: [882, 718], face: 'up' }, { r: [1052, 990, 30, 110], to: 'monte', at: [60, 934], face: 'side' }], lights: [], npcs: [], smoke: [], cloud: null, rays: [], fog: null };
}
function arrumaRota(id) {
  const r = rooms[id]; if (!r) return; const s = r.solid, tem = q => s.indexOf(q);
  if (flags[AREAS[id].chefe] && tem(r.bloco) < 0) s.push(r.bloco);
  if (r.porta) { const i = tem(r.porta); if (flags.anciao && i >= 0) s.splice(i, 1); else if (!flags.anciao && i < 0) s.push(r.porta); }
}
const POEIRA_MATA = Array.from({ length: LEVE ? 26 : 44 }, (_, i) => ({ x: (i * 137.5) % 900, y: (i * 89.3) % 520, v: 3 + (i % 5), ph: i * 1.7 }));
function renderMata(dt) {
  const V = room; updCam(); const cx = cam.x, cy = cam.y, vis = b => !(b[0] > cx + W || b[0] + b[2] < cx || b[1] > cy + H || b[1] + b[3] < cy);
  g.save(); g.translate(-cx, -cy);
  g.drawImage(V.bg, cx * 2, cy * 2, W * 2, H * 2, cx, cy, W, H);
  const list = [];
  for (const p of V.props) if (vis(p.b)) list.push({ y: p.y, f: () => { if (tapaLuta(p.y, ...p.b)) g.globalAlpha = .3; p.a(g); g.globalAlpha = 1; } });
  for (const p of PONTOS) if (p.sala === P.room && p.x > cx - 20 && p.x < cx + W + 20) list.push({ y: p.y, f: () => { if (tapaLuta(p.y, p.x - 14, p.y - 30, 28, 30)) g.globalAlpha = .3; drawPlanta(g, p); g.globalAlpha = 1; } });
  if (BT) { if (!SO_CENA) for (const u of BT.units) list.push({ y: u.y, f: () => drawUnit(g, u) }); }
  else { for (const k of V.npcs) { const n = NPC[k]; list.push({ y: n.y, f: () => { drawNPC(g, n); marcaPedido(g, n); } }); } list.push({ y: P.y, f: () => drawKael(g) }); for (const f of FOL) list.push(naFila(f)); for (const f of FAUNA) list.push({ y: f.y, f: () => desenhaBicho(g, f) }); }
  const A = AREAS[P.room];
  if (TGS) for (const [row] of A.tgr) if (row > cy - 6 && row < cy + H + 26) list.push({ y: row + 4.9, f: () => drawTallRow(g, row, cx, A.tgr) });
  if (!SO_CENA) listaImpactos(list);
  if (BT && !SO_CENA) list.push({ y: 1e9, f: () => drawComboPrompt(g) });
  list.sort((a, b) => a.y - b.y).forEach(e => e.f());
  if (!SO_CENA) { desenhaGuia(g); drawRust(g); drawBattleFX(g); }
  g.restore();
  const L = luzDia(), sunK = 1 - DN.d, sx0 = sunInfo().slope < 0 ? W : 0;
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${L.amb.map((v, i) => Math.round(v * A.tint[i]))})`; g.fillRect(0, 0, W, H); g.restore();
  luzLeve({ ...L, forca: L.forca * .75 }, sunK, sx0, W - sx0);
  nightVila();
  // cogumelos, runas e lanternas brilham mesmo de dia; poeira de luz flutua entre as árvores
  g.save(); g.globalCompositeOperation = 'lighter';
  const pulso = .85 + Math.sin(t0 * 1.6) * .15;
  for (const p of PONTOS) if (p.sala === P.room && p.tipo === 'prata' && !falta(p)) glow(g, p.x - cx, p.y - 14 - cy, 26, '190,215,255', .55 * pulso);
  for (const l of V.nl) if (l.x > cx - 50 && l.x < cx + W + 50 && l.y > cy - 50 && l.y < cy + H + 50) glow(g, l.x - cx, l.y - cy, l.r * .8, l.c, l.a * .5 * pulso * (1 - DN.d * .5));
  if (A.neve && SO_CENA) {} else if (A.neve) for (const m of POEIRA_MATA) { const X = ((m.x + Math.sin(t0 * .7 + m.ph) * 18 - t0 * 14 - cx) % 900 + 900) % 900, Y = ((m.y + t0 * (14 + m.v * 3) - cy) % 520 + 520) % 520; if (X < W && Y < H) { g.fillStyle = 'rgba(235,245,255,.75)'; g.fillRect(X, Y, m.v > 5 ? 2 : 1.4, m.v > 5 ? 2 : 1.4); } }
  else for (const m of POEIRA_MATA) { const X = ((m.x + Math.sin(t0 * .3 + m.ph) * 26 - cx) % 900 + 900) % 900, Y = ((m.y - t0 * m.v - cy) % 520 + 520) % 520, a = .35 + .35 * Math.sin(t0 * 1.4 + m.ph); if (X < W && Y < H) { glow(g, X, Y, 5, '170,255,190', a * .5); g.fillStyle = `rgba(230,255,220,${a})`; g.fillRect(X, Y, 1, 1); } }
  g.restore();
}
// ----- o Ancião em batalha -----
async function recuaChefe(u) { sfx('slam'); await Promise.all([moveTo(u, u.hx, u.hy, .5), hop(u, 34, .5)]); batida(u.x, u.y); await bwait(.3); }
async function acordaAnciao(u) {
  await bwait(.8); BT.shake = .4; sfx('quake'); poeira(u.x, u.y); u.dorme = 0; await bwait(.4); u.chama = 1; bMsg('O Ancião da Mata se levanta!'); sfx('rage'); BT.fx.push({ k: 'aura', u, t: 0, life: 1, c: '130,255,170' }); await bwait(1.3); u.chama = 0; await recuaChefe(u);
}
async function vezAnciao(u, avisa, mg, alvo) {
  const meia = u.m.pv < u.m.pvMax * .5, golpe = async (nome, f) => { avisa(); bMsg(nome); await meleeAttack(u, alvo(), f * mg()); };
  if (meia && !u.furioso) {
    u.furioso = 1; u.m.atq *= 1.12; u.carga = 0; u.chama = 1; bMsg('As runas ardem! A mata responde ao chamado do Ancião!'); sfx('rage'); BT.shake = .4;
    ['A', 'B'].forEach((l, i) => { const e = criaInimigo('raiz', 3), x = BT.C.x - 40 + i * 6, y = BT.C.y + (i ? 44 : -36); BT.units.push({ side: 'e', k: 'raiz', id: 'raiz' + l, nome: 'Raiz-andante ' + l, m: e, x, y, hx: x, hy: y, emerge: 0, lift: 0, flash: 0, ph: i * 3, buf: {}, next: u.next + 4 + i * 5, alpha: 1 }); });
    await bwait(1.3); u.chama = 0; bMsg(''); return;
  }
  const r = Math.random();
  if (u.carga) { u.carga = 0; u.prep = 0; await golpe('Investida dos Chifres!', 1.75); }
  else if (r < .28 && !u.ultima) { u.carga = 1; u.ultima = 1; u.prep = 1; bMsg('O Ancião raspa o chão e abaixa os chifres. Defenda-se!'); sfx('rage'); await bwait(1.3); bMsg(''); return; }
  else if (r < .52) {
    bMsg('Raízes da Mata!'); u.chama = 1; await bwait(.6);
    for (const p of alive('p')) { BT.fx.push({ k: 'thorns', x: p.x, y: p.y, t: 0, life: .7 }); const { v } = calcDmg(u, p, 'mag', .55 * (p.buf.guard || 1)); applyDmg(p, v, false); await bwait(.1); } sfx('thorn'); await bwait(.5); u.chama = 0;
  } else if (meia && r < .7 && (u.curas || 0) < 2) { u.curas = (u.curas || 0) + 1; bMsg('Seiva Antiga: o Ancião se refaz!'); u.chama = 1; await bwait(.5); heal(u, Math.round(u.m.pvMax * .07)); await bwait(.7); u.chama = 0; }
  else await golpe('Chifrada!', 1);
  u.ultima = 0; bMsg('');
}
async function acordaSenhor(u) {
  await bwait(.8); BT.shake = .5; sfx('quake'); poeira(u.x, u.y); u.dorme = 0; await bwait(.4); u.chama = 1; bMsg('O Senhor do Pico se levanta!'); sfx('rage'); BT.fx.push({ k: 'aura', u, t: 0, life: 1, c: '120,200,255' }); await bwait(1.3); u.chama = 0; await recuaChefe(u);
}
async function vezSenhor(u, avisa, mg, alvo) {
  const meia = u.m.pv < u.m.pvMax * .5, golpe = async (nome, f) => { avisa(); bMsg(nome); await meleeAttack(u, alvo(), f * mg()); };
  if (meia && !u.furioso) {
    u.furioso = 1; u.m.atq *= 1.14; u.carga = 0; u.chama = 1; bMsg('Os cristais brilham! A montanha responde ao rugido!'); sfx('rage'); BT.shake = .5; BT.fx.push({ k: 'arte', n: 'rugido', x: u.x + 46, y: u.y - 40, w: 110, t: 0, life: 1 });
    ['A', 'B'].forEach((l, i) => { const e = criaInimigo('cabrito', 5), x = BT.C.x - 40 + i * 6, y = BT.C.y + (i ? 46 : -38); BT.units.push({ side: 'e', k: 'cabrito', id: 'cabrito' + l, nome: 'Cabrito ' + l, m: e, x, y, hx: x, hy: y, emerge: 0, lift: 0, flash: 0, ph: i * 3, buf: {}, next: u.next + 4 + i * 5, alpha: 1 }); });
    await bwait(1.3); u.chama = 0; bMsg(''); return;
  }
  const r = Math.random();
  if (u.carga) { u.carga = 0; u.prep = 0; bMsg('Patada da Montanha!'); BT.shake = .5; sfx('quake'); for (const p of alive('p')) { BT.fx.push({ k: 'arte', n: 'pancada', x: p.x, y: p.y + 3, w: 74, t: 0, life: .7 }); const { v } = calcDmg(u, p, 'fis', .8 * mg() * (p.buf.guard || 1)); applyDmg(p, v, false); await bwait(.1); } await bwait(.5); }
  else if (r < .28 && !u.ultima) { u.carga = 1; u.ultima = 1; u.prep = 1; bMsg('O urso se ergue nas patas de trás. Defenda-se!'); sfx('rage'); await bwait(1.3); bMsg(''); return; }
  else if (r < .5) {
    bMsg('Sopro do Inverno!'); u.chama = 1; await bwait(.6);
    for (const p of alive('p')) { BT.fx.push({ k: 'arte', n: 'sopro', x: p.x - 8, y: p.y - 16, w: 70, t: 0, life: .7 }); const { v } = calcDmg(u, p, 'mag', .6 * (p.buf.guard || 1)); applyDmg(p, v, false); await bwait(.1); } sfx('fire'); await bwait(.5); u.chama = 0;
  } else { const p = alvo(); BT.fx.push({ k: 'arte', n: 'garra', x: p.x, y: p.y - 16, w: 58, t: 0, life: .9 }); await golpe('Patada!', 1); }
  u.ultima = 0; bMsg('');
}
// Ilse: conta o que sabe do avô e pede flores-de-neve (a história dela é sugestão)
function talkIlse() {
  const i = (t, e = 'neutro') => ({ s: 'ilse', e, t }), k = (t, e = 'neutro') => ({ s: 'kael', e, t }), l = (t, e = 'neutro') => ({ s: 'lira', e, t }), b = (t, e = 'neutro') => ({ s: 'bram', e, t });
  if (!flags.ilse) { flags.ilse = 1; return [i('Três crianças, nesta altura, sem agasalho? Ou são muito corajosas ou ninguém sabe que estão aqui.', 'surpreso'), k('Procuro um homem que subiu por aqui há muito tempo. Era meu avô.'),
    i('Um homem com um pingente igual a esse? Dormiu nesta cabana um inverno inteiro. Falava com as pedras.'), i('Disse que ia seguir a espiral até onde as nuvens acabam.', 'triste'), l('Então ele pode estar lá em cima.', 'surpreso'),
    i('Pode. Mas o urso do pico não deixa ninguém passar. E os meus joelhos já não sobem até a flor-de-neve.'), i('Me tragam duas flores-de-neve e eu preparo poções para vocês.', 'alegre')]; }
  if (flags.senhor && !flags.ilseCachecol) { flags.ilseCachecol = 1; setTimeout(autoSalva, 60); return [k('Achamos isto na pata do urso.'), { s: 'nar', t: 'Ilse pega o cachecol e procura um remendo com o dedo, sem olhar.' }, i('Fui eu que tricotei.', 'triste'), l('A cama arrumada... era pra ele.', 'triste'),
    i('Trinta invernos. Ele estava a um grito daqui, e eu avisando todo mundo pra não chegar perto do urso.', 'triste'), k('Ele era o protetor?', 'surpreso'), i('Seu avô dizia que alguém sempre precisa ficar. Quando um cansa, outro toma o lugar. Achei que fosse conversa de quem fala com pedra.', 'triste'),
    b('A gente pode levar a senhora até lá.', 'triste'), i('Deixa ele dormir. Eu subo quando o tempo abrir.')]; }
  if (!flags.ilseFlor) {
    if ((MAT.edelvais || 0) < 2) return [i(flags.senhor ? 'Vocês acalmaram o urso! Ainda me devem duas flores-de-neve.' : 'Duas flores-de-neve. Elas brilham, não tem como errar.', flags.senhor ? 'alegre' : 'neutro')];
    MAT.edelvais -= 2; if (!MAT.edelvais) delete MAT.edelvais; MAT.pocao = (MAT.pocao || 0) + 3; MAT.moeda = (MAT.moeda || 0) + 50; flags.mat = { ...MAT }; flags.ilseFlor = 1; sfx('ok'); setTimeout(autoSalva, 60);
    return [i('Ah, que beleza. Tomem: três poções e umas moedas que sobraram do inverno.', 'alegre'), b('Eu aceitaria sopa também.', 'alegre')];
  }
  return [i(flags.senhor ? 'O vento mudou desde que o urso adormeceu. O caminho para as nuvens está abrindo.' : 'Quando ele se ergue nas patas de trás, defendam. Eu vi uma vez.', flags.senhor ? 'surpreso' : 'neutro')];
}
function fimSenhor() {
  flags.senhor = 1; arrumaRota('monte');
  startDialog([{ s: 'nar', t: 'O Senhor do Pico se deita devagar. O vento para, e flores brotam na neve das costas.' }, { s: 'bram', e: 'alegre', t: 'A gente ganhou de um urso. Um URSO. Ninguém vai acreditar.' }, { s: 'nar', t: 'Sob a pata dele há um rolo de couro: o mapa da Montanha do Pico. Enrolado nele, um cachecol vermelho, gasto e muito bem remendado.' }, { s: 'lira', e: 'triste', t: 'Alguém tricotou isto pra alguém. A Ilse devia ver.' }, { do: () => pegaMemoria('cachecol', 1) },
    { do: () => { giveItem(); toast('Novo item: Mapa da Montanha'); } }, { s: 'nar', t: 'No alto do mapa, a espiral aponta para além das nuvens.' }, { s: 'kael', e: 'neutro', t: 'O vô subiu por aqui. Ainda tem caminho pela frente.' },
    { s: 'bram', e: 'triste', t: 'Sabe por que eu como tanto? Quando a boca tá cheia, não dá pra ver que eu tô com medo.' }, { s: 'lira', e: 'surpreso', t: 'Você comeu o caminho inteiro.' }, { s: 'bram', e: 'neutro', t: 'Pois é. E não saí da frente.' },
    cena('mapa'), { s: 'nar', t: 'No fim da tarde, o mapa se abre no colo do Kael. Além do pico, a espiral marca três lugares: as colinas, o pântano e o mar.' },
    { s: 'lira', e: 'triste', t: 'São três caminhos. E cada um vai pra um lado.' }, { s: 'lira', e: 'neutro', t: 'Se a voz que eu ouvi vem de algum lugar, é do pântano. Eu vou querer ir.' }, { s: 'bram', e: 'neutro', t: 'Querer pode. Sozinha, não.' }, { s: 'bram', e: 'neutro', t: 'Então a gente decide junto. Depois do festival.' },
    cena('sonho'), { s: 'nar', t: 'Naquela noite, o sonho volta. Desta vez, o homem de capa para e olha para trás.' }, { s: 'nar', t: '"Cresça primeiro, Kael. Eu espero."' }, cena(),
    { do: () => setTimeout(fimParte1, 250) }]);
}
function fimAnciao() {
  flags.anciao = 1; arrumaRota('mata');
  startDialog([{ s: 'nar', t: 'O Ancião dobra as patas e se deita. Onde o corpo toca o chão, nascem flores.' }, cena('anciao'), { s: 'nar', t: 'Da luz no peito dele surge um homem de avental, ajoelhado. Ele pousa a mão na cabeça do cervo, olha para os três e some.' }, { s: 'lira', e: 'triste', t: 'Ele não morreu. Voltou a dormir.' }, { s: 'bram', e: 'surpreso', t: 'Vocês viram o homem? Digam que viram o homem.' }, { s: 'lira', e: 'triste', t: 'Vi. Parecia cansado.' }, cena(), { s: 'nar', t: 'Entre os chifres, o rolo de couro se solta: o mapa da Floresta da Névoa.' },
    { do: () => { giveItem(); toast('Novo item: Mapa da Floresta'); } }, { s: 'nar', t: 'Na casca do mapa há a mesma marca do pingente, e um nome quase apagado.' }, { s: 'kael', e: 'surpreso', t: 'É o nome do meu avô...' }, { s: 'bram', e: 'neutro', t: 'Então ele passou por aqui. E a gente vai atrás.' }, { do: () => nevoa(true) }, { s: 'lira', e: 'triste', t: 'Eu preciso contar uma coisa. Desde o inverno, a névoa me chama na janela. Com a voz da minha mãe.' }, { s: 'bram', e: 'surpreso', t: 'Mas a sua mãe tava dormindo no quarto do lado!' }, { s: 'lira', e: 'triste', t: 'Eu sei. Por isso uma noite eu perguntei quem era.' }, { s: 'kael', e: 'surpreso', t: 'E o que respondeu?' }, { s: 'lira', e: 'triste', t: 'Nada. De manhã tinha uma espiral molhada no vidro. Do lado de dentro.' }, { do: () => nevoa(false) }, { s: 'bram', e: 'bravo', t: 'Da próxima vez bate na parede. Eu moro do lado. Vou de pijama mesmo.' }, { s: 'kael', e: 'neutro', t: 'Quem volta junto, volta inteiro. Você não fica mais sozinha com isso.' }, { do: () => setTimeout(autoSalva, 60) }]);
}
// ---------- Montanha (Rota 3): entra pelo leste da floresta, depois do Ancião. Protetor: o Senhor do Pico ----------
const MONTE = { w: 1200, h: 1100 }, PICO = [640, 176];
const TRILHAS_MONTE = [
  ...[[20, 934], [300, 900], [470, 762], [360, 592], [520, 452], [760, 472], [828, 332], [706, 224], [644, 190]].map((p, i, l) => l[i + 1] && [...p, ...l[i + 1], 66]).filter(Boolean),
  [360, 592, 178, 520, 66], [760, 472, 996, 522, 62], [996, 522, 1036, 704, 72],
];
const CLAREIRA_MONTE = [576, 184, 215, 100];
const nomeMonte = 'paredao pico rocha caverna arco pinheiro seca arbusto neve pedras cristal cristais runa marco aguia ponte escada cabana fogueira bandeiras'.split(' ').map(n => 'm_' + n);
// refaz um desenho em alta, do mesmo tamanho, uma única vez
function refaz(n, pinta) {
  const im = CEN[n]; if (!im || im.refeito) return;
  const k = im.__S || 1, W = im.width, H = im.height, [c, x] = mk(Math.round(W * k), Math.round(H * k)); x.imageSmoothingEnabled = true; x.setTransform(k, 0, 0, k, 0, 0);
  pinta(x, im, W, H); c.refeito = 1; CEN[n] = emAlta(c, W, H, k);
}
// a base some aos poucos no chão (sem o traço escuro de recorte) e ganha neve e pedras no pé
function noChao(n, alto, pe) {
  refaz(n, (x, im, W, H) => {
    x.drawImage(im, 0, 0, W, H);
    const c = x.canvas, d = x.getImageData(0, 0, c.width, c.height), a = d.data, faixa = Math.round(alto * H * c.height / H);
    for (let X = 0; X < c.width; X++) {
      let b = c.height - 1; while (b >= 0 && a[(b * c.width + X) * 4 + 3] < 90) b--; if (b < c.height * .4) continue;
      for (let y = Math.max(0, b - faixa); y <= b; y++) { const t = (b - y) / faixa; a[(y * c.width + X) * 4 + 3] *= t * t * (3 - 2 * t); }
    }
    x.putImageData(d, 0, 0);
    for (const [nome, fx, larg] of pe) { const o = CEN[nome]; if (!o) continue; const w = W * larg, h = o.height * w / o.width; x.drawImage(o, W * fx - w / 2, H - h, w, h); }
  });
}
function preparaMonte() {
  noChao('m_pico', .2, [['m_neve', .2, .36], ['m_pedras', .5, .3], ['m_neve', .8, .38]]);
  noChao('m_paredao', .12, [['m_neve', .14, .3], ['m_neve', .86, .3]]);
  // a boca da caverna perde as bordas dos lados, para emendar no maciço
  refaz('m_caverna', (x, im, W, H) => {
    x.drawImage(im, 0, 0, W, H); x.globalCompositeOperation = 'destination-in';
    const g0 = x.createLinearGradient(0, 0, W, 0); [[0, 0], [.03, 0], [.15, 1], [.85, 1], [.97, 0], [1, 0]].forEach(([p, a]) => g0.addColorStop(p, `rgba(0,0,0,${a})`)); x.fillStyle = g0; x.fillRect(0, 0, W, H);
  });
  // o mastro: só o poste e o pé de neve, sem cordões nem bandeirinhas
  refaz('m_bandeiras', (x, im, W, H) => {
    x.beginPath(); [[21, 0], [55, 0], [58, 62], [82, 245], [140, 258], [140, 280], [0, 280], [0, 258], [52, 245], [30, 68], [27, 62], [26, 30], [21, 22]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a * W / 250, b * H / 280));
    x.clip(); x.drawImage(im, 0, 0, W, H);
  });
}
function buildMonte() {
  preparaMonte();
  const A = AREAS.monte, r = rng(3301), [bg, x] = mk(MONTE.w * 2, MONTE.h * 2); x.scale(2, 2); x.imageSmoothingEnabled = true;
  textura(x, 'terra', 130, 0, 0, MONTE.w, MONTE.h); R(x, 'rgba(92,108,134,.78)', 0, 0, MONTE.w, MONTE.h);
  const bola = (X, Y, rx, ry, cor, a) => { const g0 = x.createRadialGradient(0, 0, 0, 0, 0, rx); g0.addColorStop(0, `rgba(${cor},${a})`); g0.addColorStop(.6, `rgba(${cor},${a * .7})`); g0.addColorStop(1, `rgba(${cor},0)`); x.save(); x.translate(X, Y); x.scale(1, ry / rx); x.fillStyle = g0; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore(); };
  for (let i = 0; i < 240; i++) bola(r() * MONTE.w, r() * MONTE.h, 24 + r() * 46, 14 + r() * 26, r() < .5 ? '46,58,80' : '150,164,186', .3);
  for (const [a, b, c, d, lg] of TRILHAS_MONTE) { const n = Math.ceil(Math.hypot(c - a, d - b) / 18); for (let i = 0; i <= n; i++) { const k = i / n; mancha(x, 'terra', 130, a + (c - a) * k + (r() - .5) * 14, b + (d - b) * k + (r() - .5) * 10, lg * .7, lg * .48, .55); } }
  // neve: quanto mais alto, mais branco
  for (let i = 0; i < 260; i++) { const Y = r() * r() * MONTE.h * .95, X = r() * MONTE.w, a = .5 - .34 * Y / MONTE.h; for (let k = 0; k < 6; k++) bola(X + (r() - .5) * 62, Y + (r() - .5) * 28, 8 + r() * 30, 4 + r() * 12, '232,241,255', a * (.5 + r() * .5)); }
  for (let i = 0; i < 320; i++) { const X = r() * MONTE.w, Y = r() * MONTE.h; if (naTrilha(X, Y, 6, A)) cen(x, r() < .5 ? 'd_pedras' : r() < .5 ? 'm_pedras' : 'd_capim', X, Y, ...(r() < .5 ? [13, 9] : [11, 8])); }
  const props = [], nl = [], solid = [], solidE = [], sombra = (X, Y, rx) => { bola(X, Y + 3, rx * 1.35, rx * .55, '176,192,220', .5); bola(X, Y - 3, rx * .8, rx * .26, '16,24,42', .42); };
  const poe = (n, X, Y, s = 1) => {
    const im = CEN[n]; if (!im) return; const w = im.width * s, h = im.height * s;
    props.push({ y: Y, b: [X - w / 2 - 8, Y - h - 8, w + 16, h + 18], a: c => {
      const esconde = q => q.y < Y - 2 && q.y > Y - h + 6 && Math.abs(q.x - X) < w * .4 + 8;
      const tapa = BT ? h > 34 && BT.units.some(esconde) : h > 60 && esconde(P); if (tapa) c.globalAlpha *= BT ? .28 : .45;
      cen(c, n, X, Y, w, h);
      if (tapa) c.globalAlpha /= .45; } });
  };
  // paredões e picos cercam a trilha; o fundo é pintado uma vez no chão
  const ROCHAS = ['m_rocha', 'm_pico', 'm_rocha', 'm_pinheiro', 'm_pico', 'm_pinheiro', 'm_seca'], fundo = [], perto = [];
  for (let gy = 46; gy < MONTE.h + 90; gy += 54) for (let gx = (gy / 54 & 1) * 36; gx < MONTE.w + 40; gx += 74) {
    const X = gx + (r() - .5) * 24, Y = gy + (r() - .5) * 18; if (naTrilha(X, Y, 14, A)) continue;
    let n = ROCHAS[(r() * ROCHAS.length) | 0], s = (n === 'm_paredao' ? .66 : .72) + r() * .28; const H = CEN[n].height * s, W2 = CEN[n].width * s * .42;
    let tapa = false; for (let yy = Y - H + 12; yy < Y - 8 && !tapa; yy += 14) for (const dx of [-W2, 0, W2]) if (naTrilha(X + dx, yy, -6, A)) { tapa = true; break; }
    if (tapa) { n = ['m_neve', 'm_arbusto', 'm_pedras', 'm_rocha'][(r() * 4) | 0]; s = n === 'm_rocha' ? .55 : .9 + r() * .4; }
    if (Y > ENCOSTA.y - 70 && Y < ENCOSTA.y + 62) continue; // o pé e o alto da encosta ficam limpos
    if (X < MACICO.x + 60 && Y > ENCOSTA.y && Y < MACICO.y + 6) continue; // lugar do maciço da caverna
    apoio(solidE, n, X, Y, s);
    (aoAlcance(n, X, Y, s, A) ? perto : fundo).push([n, X, Y, s, tapa]);
  }
  // o chão é pintado antes das peças soltas: quem está na frente delas não pode ficar no chão, senão parece que uma pedra está em cima do pico
  const atras = ([, X, Y], [n, bx, by, bs]) => by > Y && Y > by - CEN[n].height * bs - 14 && Math.abs(X - bx) < CEN[n].width * bs * .5 + 12;
  for (let i = perto.length - 1; i >= 0; i--) if (perto[i][4] && fundo.some(b => atras(perto[i], b))) perto.splice(i, 1); // pedrinha que ficaria escondida: sai
  for (let i = 0; i < perto.length; i++) for (let j = fundo.length - 1; j >= 0; j--) if (atras(perto[i], fundo[j])) perto.push(...fundo.splice(j, 1)); // a peça da frente passa a ser ordenada junto
  for (const [n, X, Y, s, tapa] of perto) { sombra(X, Y, tapa ? 22 : 44); poe(n, X, Y, s); }
  const piso = ([, , Y]) => Y < ENCOSTA.y, pinta = ([n, X, Y, s]) => { sombra(X, Y, 42); cen(x, n, X, Y, CEN[n].width * s, CEN[n].height * s); };
  fundo.filter(piso).forEach(pinta); paintEncosta(x, bola); paintMacico(x, bola); fundo.filter(f => !piso(f)).forEach(pinta);
  const chao = (n, X, Y, s) => { const w = CEN[n].width * s; for (let i = 0; i < 8; i++) { const a = r() * 6.28, d = .5 + r() * .3; cen(x, 'm_pedras', X + Math.cos(a) * w * d, Y + 2 + Math.sin(a) * w * d * .32, 10, 6); } }; // cascalho em volta da base
  const peca = (n, X, Y, sw, sh, s = 1) => { chao(n, X, Y, s); sombra(X, Y, CEN[n].width * s * .55); poe(n, X, Y, s); if (sw) solid.push([X - sw / 2, Y - sh, sw, sh]); };
  solid.push([0, ENCOSTA.y - 4, MACICO.quina, MACICO.y - ENCOSTA.y + 4], [MACICO.quina, ENCOSTA.y - 4, MACICO.x - MACICO.quina + 42, MACICO.fundo - ENCOSTA.y + 4]);
  peca('m_cabana', 1040, 660, 76, 24); peca('m_runa', 236, 472, 24, 10);
  peca('m_marco', 250, 872, 16, 8); peca('m_marco', 424, 540, 16, 8); peca('m_marco', 742, 262, 16, 8);
  peca('m_bandeiras', 476, 424, 8, 6); peca('m_bandeiras', 884, 274, 8, 6); peca('m_aguia', 408, 146, 30, 10);
  peca('m_cristal', 806, 156, 22, 8); peca('m_cristais', 396, 206, 28, 8);
  peca('m_arco', 58, 872, 0, 0);
  for (const [X, Y, s] of [[96, 540, .8], [210, 560, .7], [930, 468, .8], [762, 208, .9], [420, 252, .7], [544, 500, .7]]) { peca('m_cristais', X, Y, 18 * s, 6, s); nl.push({ x: X, y: Y - 12 * s, r: 36 * s, c: '110,190,255', a: .55 }); }
  props.push({ y: 700, b: [948, 660, 44, 48], a: c => { soft(c, 970, 699, 18, 5, .45); const h = CEN.m_fogueira?.height || 30; cen(c, 'm_fogueira', 970, 702, CEN.m_fogueira?.width || 28, h); } });
  solid.push([956, 690, 28, 10], [794, 146, 24, 10]);
  solid.push([0, ENCOSTA.y - 48, ENCOSTA.x - ENCOSTA.vao, 46], [ENCOSTA.x + ENCOSTA.vao, ENCOSTA.y - 48, MONTE.w - ENCOSTA.x - ENCOSTA.vao, 46]);
  nl.push({ x: 970, y: 688, r: 48, c: '255,170,80', a: .7 }, { x: 236, y: 448, r: 40, c: '120,190,255', a: .65 }, { x: 806, y: 130, r: 46, c: '110,190,255', a: .6 }, { x: 140, y: 470, r: 30, c: '110,190,255', a: .4 });
  props.push({ y: 512, b: [182, 480, 32, 40], a: c => { soft(c, 198, 512, 16, 4, .55); cen(c, flags.bauMonte ? 'bau_musgo_aberto' : 'bau_musgo', 198, 514); } });
  solid.push([186, 502, 22, 10]);
  const bloco = [PICO[0] - 40, PICO[1] - 20, 78, 20]; solid.push(bloco);
  props.push({ y: PICO[1], b: [PICO[0] - 70, PICO[1] - 100, 140, 108], a: c => { if (BT && BT.chefe === 'senhor') return; soft(c, PICO[0], PICO[1] - 2, 48, 9, .55); quadroIni(c, 'senhor', 3, flags.senhor ? 3 : 2, PICO[0], PICO[1] + 2); } });
  const nar = t => [{ s: 'nar', t }];
  const acts = [
    { r: [118, 492, 44, 12], t: 'Examinar', say: () => { if (flags.cavernaMonte) return nar('Só o eco responde de dentro da caverna.'); flags.cavernaMonte = 1; setTimeout(() => toast('Lição de Raio encontrada! Veja Golpes no inventário.'), 900); MAT.metal = (MAT.metal || 0) + 3; MAT.runa = (MAT.runa || 0) + 1; flags.mat = { ...MAT }; sfx('colhe'); return nar('Na boca da caverna há uma sacola esquecida: 3 metais e 1 runa.'); } },
    { r: [184, 510, 28, 10], t: 'Examinar', say: () => { if (flags.bauMonte) return nar('O baú está vazio.'); flags.bauMonte = 1; MAT.pocao = (MAT.pocao || 0) + 2; MAT.moeda = (MAT.moeda || 0) + 35; flags.mat = { ...MAT }; sfx('colhe'); return nar('Um baú coberto de musgo: 2 poções e 35 moedas.'); } },
    { r: [222, 470, 28, 10], t: 'Examinar', say: () => [{ s: 'nar', t: 'O mesmo traço em espiral, desta vez aceso em azul.' }, { s: 'lira', e: 'surpreso', t: 'Primeiro a floresta, agora aqui. O seu avô seguia essas marcas, Kael.' }] },
    { r: [1000, 658, 80, 16], t: 'Examinar', say: () => [{ s: 'nar', t: 'Uma cabana de montanhista. A porta está só encostada e a cama ainda está arrumada.' }, { s: 'bram', e: 'neutro', t: 'Se ninguém voltar, essa cama é minha.' }, ...(flags.ilse ? [{ s: 'ilse', e: 'triste', t: 'Essa não, menino. Ela está ocupada faz tempo.' }] : [])] },
    { r: [954, 700, 32, 10], t: 'Examinar', say: () => nar('A fogueira ainda está morna.') },
    { r: [PICO[0] - 46, PICO[1] - 4, 92, 14], t: 'Examinar', say: () => flags.senhor ? nar('O Senhor do Pico dorme em paz, coberto de florzinhas.') : [{ s: 'nar', t: 'Um urso gigante dorme no alto, com o símbolo em espiral no peito.' }, { s: 'lira', e: 'surpreso', t: 'É o protetor da montanha. Se a gente chegar mais perto, ele acorda.' }, ...(HERO.nv < 8 ? [{ s: 'bram', e: 'neutro', t: 'Esse aí é forte demais por enquanto. Mais treino na neve e umas poções antes.' }] : []),
      { choice: ['Acordar o Senhor do Pico', 'Ainda não'], then: [[{ do: () => setTimeout(() => startBattle('senhor'), 60) }], [{ s: 'kael', e: 'neutro', t: 'Vamos nos preparar melhor.' }]] }] },
  ];
  rooms.monte = { nome: 'Montanha do Pico', titulo: 'Rota 3', outdoor: 1, mata: 1, bg, props, w: MONTE.w, h: MONTE.h, sun: [], nl, floorRect: [20, 30, MONTE.w - 40, MONTE.h - 50], houses: [], solid, solidE, acts, bloco,
    exits: [{ r: [2, 876, 26, 116], to: 'mata', at: [1036, 1046], face: 'side' }], lights: [], npcs: ['ilse'], smoke: [], cloud: null, rays: [], fog: null };
}
const TG_MONTE = [], TGR_MONTE = new Map();
const ENCOSTA = { x: 800, y: 350, vao: 27 }; // centro da escada, pé do paredão e meia largura da passagem
function paintEncosta(x, bola) {
  const { x: ex, y } = ENCOSTA, r = rng(512), p = CEN.m_paredao; if (!p) return;
  for (let X = 0; X < MONTE.w; X += 18) { bola(X, y - 62 + r() * 8, 22 + r() * 12, 9, '232,241,255', .5); bola(X, y + 2, 24, 11, '10,18,34', .5); } // neve na beira de cima, sombra no pé
  const bloco = (cx, i) => { const s = .74 + r() * .06, w = p.width * s, h = p.height * s; x.save(); if (i & 1) { x.translate(cx * 2, 0); x.scale(-1, 1); } cen(x, 'm_paredao', cx, y + r() * 3, w, h); x.restore(); };
  for (let i = 0, cx = ex - 74; cx > -50; i++, cx -= 74) bloco(cx, i);
  for (let i = 1, cx = ex + 74; cx < MONTE.w + 50; i++, cx += 74) bloco(cx, i);
  const e = CEN.m_escada; if (e) x.drawImage(e, ex - 46, y - 60, 92, 66);
}
// a caverna se abre num maciço que vem da beira do mapa e encosta no paredão de cima
const MACICO = { x: 350, y: 494, quina: 214, fundo: 467 }; // fim à direita, pé na frente da caverna, onde a parede recua e o pé depois disso
function paintMacico(x, bola) {
  const { x: fim, y, quina, fundo } = MACICO, r = rng(77), p = CEN.m_paredao; if (!p || !CEN.m_caverna) return;
  const poe = (n, X, Y, s, vira) => { const i = CEN[n]; if (!i) return; x.save(); if (vira) { x.translate(X * 2, 0); x.scale(-1, 1); } cen(x, n, X, Y, i.width * s, i.height * s); x.restore(); };
  // o alto: neve funda, a montanha onde a caverna entra e uns pinheiros
  for (let X = -10; X < fim + 20; X += 16) for (let Y = ENCOSTA.y + 14; Y < fundo - 60; Y += 13) bola(X + r() * 10, Y + r() * 6, 24 + r() * 14, 10 + r() * 5, r() < .7 ? '226,236,252' : '150,168,198', .5);
  poe('m_pinheiro', 226, 396, .62); poe('m_pinheiro', 318, 398, .68, 1); poe('m_rocha', 272, 398, .6);
  poe('m_pico', 26, 424, .8, 1); poe('m_pico', 138, 420, .82);
  // a parede: primeiro o trecho recuado, depois o da frente
  for (let X = quina; X < fim + 20; X += 40) bola(X, fundo + 2, 30, 11, '10,18,34', .5);
  poe('m_paredao', fim - 50, fundo, 1.04); poe('m_paredao', quina + 40, fundo + 1, 1.06, 1);
  for (let X = -10; X < quina; X += 36) bola(X, y + 1, 30, 11, '10,18,34', .5);
  poe('m_paredao', 30, y, 1.1); poe('m_paredao', quina - 62, y, 1.1, 1);
  poe('m_caverna', 140, y + 2, 1.04);
  // pedras e neve nas emendas, e um pico fechando a ponta
  poe('m_rocha', quina - 4, y + 1, .56); poe('m_neve', quina + 12, y + 3, .5); poe('m_rocha', 70, y + 3, .7); poe('m_neve', 44, y + 6, .7);
  bola(fim + 18, fundo + 8, 74, 16, '10,18,34', .45); poe('m_pico', fim + 16, fundo + 8, .72);
}
// cada rota de trilha tem o seu chão, capim, protetor, lutas e retorno da derrota
const AREAS = {
  mata: { w: MATA.w, h: MATA.h, trilhas: TRILHAS_MATA, clareira: CLAREIRA_MATA, tall: TALL_MATA, tg: TG_MATA, tgr: TGR_MATA, chefe: 'anciao', ponto: ANC, nvChefe: 7, nv: [4, 7], volta: [550, 110], fauna: 1, tipos: TIPOS_MATA,
    nome: 'Floresta da Névoa', tint: [.84, .95, .94], mapa: 'Mapa ganho do Ancião da Mata', comps: [['raiz', 'raiz'], ['coruja', 'raiz'], ['lobo', 'raiz'], ['lobo', 'coruja'], ['raiz', 'coruja', 'raiz'], ['lobo'], ['coruja', 'coruja'], ['lobo', 'lobo'], ['raiz', 'lobo', 'coruja'], ['raiz', 'coruja', 'raiz', 'coruja']] },
  monte: { w: MONTE.w, h: MONTE.h, trilhas: TRILHAS_MONTE, clareira: CLAREIRA_MONTE, tall: [[176, 870, 96, 48], [430, 700, 100, 72], [590, 420, 110, 76], [900, 496, 110, 60], [300, 560, 90, 60], [742, 384, 90, 56]], tg: TG_MONTE, tgr: TGR_MONTE, chefe: 'senhor', ponto: PICO, nvChefe: 8, nv: [6, 10], volta: [70, 934], neve: 1, fauna: 1, tipos: TIPOS_MONTE,
    nome: 'Montanha do Pico', tint: [.9, .94, 1], mapa: 'Mapa ganho do Senhor do Pico', comps: [['cabrito', 'cabrito'], ['aguia', 'cabrito'], ['gelo', 'cabrito'], ['gelo', 'aguia'], ['cabrito', 'aguia', 'cabrito'], ['gelo'], ['aguia', 'aguia'], ['gelo', 'gelo'], ['aguia', 'gelo', 'cabrito'], ['cabrito', 'aguia', 'cabrito', 'aguia']] },
};
const PONTOS = [
  ['amora', 'a', 2434, 350], ['amora', 'a', 2456, 334], ['amora', 'a', 2484, 333], ['amora', 'a', 2508, 346], ['amora', 'a', 2514, 370], ['amora', 'a', 2432, 376], ['erva', 'e', 2464, 362], ['erva', 'e', 2484, 366],
  ['amora', 'b', 2324, 258], ['amora', 'b', 2344, 276], ['amora', 'b', 2326, 294], ['cogumelo', 'c', 2078, 274], ['cogumelo', 'c', 2042, 278], ['cogumelo', 'd', 2128, 322], ['cogumelo', 'd', 2310, 340],
  ['junco', 'r', 2540, 214], ['junco', 'r', 2542, 236], ['junco', 's', 2538, 570], ['junco', 's', 2540, 640], ['lume', 'l', 2236, 196], ['lume', 'm', 2392, 690], ['lume', 'n', 2664, 506],
  ...[['bolota', 'mb', 592, 130], ['bolota', 'mb', 806, 304], ['roxa', 'mr', 858, 348], ['roxa', 'mr', 890, 318], ['dourado', 'md', 268, 818], ['dourado', 'md', 306, 836], ['curativa', 'mc', 214, 452], ['curativa', 'mc', 188, 490], ['prata', 'mp', 736, 692], ['prata', 'mp', 250, 796]].map(p => [...p, 'mata']),
  ...[['edelvais', 'ne', 730, 148], ['edelvais', 'ne', 204, 498], ['azulina', 'na', 262, 930], ['azulina', 'na', 298, 940], ['liquen', 'nl', 476, 690], ['liquen', 'nl', 880, 446], ['alpina', 'nh', 402, 814], ['alpina', 'nh', 372, 838], ['veio', 'nv', 1012, 476], ['veio', 'nv', 562, 126]].map(p => [...p, 'monte']),
].map(([tipo, area, x, y, sala = 'vila'], i) => ({ id: area + i, tipo, area, x, y, sala, ...COLETA[tipo] }));
const agora = () => (flags.dia || 0) * 1440 + CLOCK, falta = p => Math.max(0, (flags.colhe?.[p.id] || 0) - agora()), cresceu = p => 1 - Math.min(1, falta(p) / (p.dias * 1440));
const prazo = m => m > 1380 ? (d => d === 1 ? '1 dia' : d + ' dias')(Math.round(m / 1440)) : (h => h === 1 ? '1 hora' : h + ' horas')(Math.ceil(m / 60));
function alvoColeta() { // vale a planta mais perto, de qualquer lado; as prontas têm preferência
  let m = 42, a = null; if (!AREAS[P.room] && (P.room !== 'vila' || P.x < VILLW)) return null; const f = { down: [0, 1], up: [0, -1], side: [P.flip ? -1 : 1, 0] }[P.dir];
  for (const p of PONTOS) { if (p.sala !== P.room || p.b?.cut) continue; const dx = p.x - P.x, dy = p.y - P.y, d = Math.hypot(dx, dy * 1.15); if (d > 32 || (d > 6 && (dx * f[0] + dy * f[1]) / d < -.35)) continue; const n = d + (falta(p) ? 9 : 0) - (dx * f[0] + dy * f[1]) / (d || 1) * 6; if (n < m) { m = n; a = p; } }
  return a && { t: falta(a) ? 'Examinar' : 'Colher', x: a.x, y: Math.min(a.y - (a.b ? 28 : a.tipo === 'junco' ? 26 : 18), Math.abs(a.x - P.x) < 34 ? P.y - 48 : 1e9), say: () => colhe(a) };
}
function colhe(p) { // o texto do prazo aparece só na primeira vez de cada planta; depois, o diário guarda
  const t = falta(p);
  if (t) { if (flags.avisou?.[p.tipo]) { toast('Ainda crescendo. O prazo está no diário.'); return []; }
    (flags.avisou ||= {})[p.tipo] = 1; return [{ s: 'nar', t: `${p.cresce} ainda ${p.tipo === 'lume' ? 'está crescendo' : 'estão crescendo'}. Volte daqui a ${prazo(t)}. Anotado no diário.` }]; }
  const n = p.qtd[0] + ((Math.random() * (p.qtd[1] - p.qtd[0] + 1)) | 0); if (p.bag) BAG[p.bag] += n; else { MAT[p.mat] = (MAT[p.mat] || 0) + n; flags.mat = { ...MAT }; }
  (flags.colhe ||= {})[p.id] = agora() + p.dias * 1440; sfx('colhe'); toast(`+${n} ${n > 1 ? p.varios : p.um}`); if (p.b) p.b.shake = .25;
  for (let i = 0; i < 9; i++) RUST.push({ x: p.x + (Math.random() - .5) * 14, y: p.y - 6 - Math.random() * 10, vx: (Math.random() - .5) * 34, vy: -18 - Math.random() * 18, t: 0, c: p.tipo === 'prata' ? '#d8e8ff' : p.tipo === 'lume' ? '#ffe9a0' : '#7ab04a' });
  (flags.visto ||= {})[p.bag || p.mat] = 1;
  if (flags.avisou?.[p.tipo]) return [];
  (flags.avisou ||= {})[p.tipo] = 1; // o diário guarda o prazo; o aviso não se repete
  const l = [{ s: 'nar', t: `Kael colheu ${p.fim}. ${p.cresce} ${p.tipo === 'lume' ? 'cresce' : 'crescem'} de novo em ${prazo(p.dias * 1440)}. Anotado no diário.` }];
  if (flags.trio && !flags.dicaColeta) { flags.dicaColeta = 1; l.push({ s: 'lira', e: 'alegre', t: 'A mata devolve tudo, é só dar tempo. O que é raro demora mais.' }); } return l;
}
// folhagem desenhada folha por folha: galhos, miolo escuro e folhas claras do lado da luz
const MOITAS = [];
function fazMoita(seed) {
  const [c, x] = mk(44, 36), r = rng(seed), cx = 22, by = 33, L = [];
  for (let k = 0; k < 9; k++) { const a = Math.PI * (1.08 + k / 8 * .84), d = 7 + r() * 3.5; L.push([cx + Math.cos(a) * d * 1.25, by - 10 + Math.sin(a) * d * .8, 5 + r() * 2]); } L.push([cx - 8, by - 6, 5.5], [cx + 8, by - 6, 5.5], [cx, by - 9, 8]);
  x.strokeStyle = '#3a2614'; x.lineWidth = 1.4; for (let k = 0; k < 5; k++) { x.beginPath(); x.moveTo(cx + (k - 2) * 1.2, by); x.lineTo(cx + (k - 2) * 5, by - 9); x.stroke(); }
  const folha = (X, Y, cor) => { x.fillStyle = cor; X |= 0; Y |= 0; const k = (r() * 4) | 0; if (k === 0) { x.fillRect(X, Y, 3, 1); x.fillRect(X + 1, Y - 1, 1, 1); } else if (k === 1) { x.fillRect(X, Y, 1, 2); x.fillRect(X + 1, Y - 1, 1, 2); } else if (k === 2) { x.fillRect(X, Y, 2, 1); x.fillRect(X + 1, Y + 1, 2, 1); } else x.fillRect(X, Y, 2, 2); };
  const solta = (n, esc, cores, lim) => { for (let i = 0; i < n; i++) { const [lx, ly, lr] = L[(r() * L.length) | 0], a = r() * 6.283, d = Math.sqrt(r()) * lr * esc, X = lx + Math.cos(a) * d, Y = ly + Math.sin(a) * d * .9; if (Y > by - 1) continue; const luz = ((cx - X) * .028 + (by - 13 - Y) * .062) + (r() - .5) * .5; if (luz < lim) continue; folha(X, Y, cores[Math.max(0, Math.min(cores.length - 1, ((luz - lim) * cores.length * .9) | 0))]); } };
  solta(330, 1.18, ['#14240f', '#182c12'], -9); solta(420, 1.02, ['#1f3c17', '#28501c', '#30601f'], -.75); solta(330, .96, ['#386e24', '#45822b', '#579a34'], -.15); solta(150, .9, ['#6fb03e', '#8cc650', '#aedb68'], .28);
  const fr = []; for (let t = 0; t < 200 && fr.length < 8; t++) { const [lx, ly, lr] = L[(r() * L.length) | 0], X = Math.round(lx + (r() - .5) * lr * 1.5), Y = Math.round(ly + (r() - .5) * lr * 1.2); if (Y < by - 4 && Y > 8 && !fr.some(f => Math.hypot(f[0] - X, f[1] - Y) < 5.5)) fr.push([X, Y]); }
  return { c, fr };
}
function drawBush(x, b) {
  if (b.cut) { ell(x, b.x, b.y, 8, 2.5, 'rgba(20,30,10,.4)'); for (let k = -2; k < 3; k++) { R(x, '#3a2614', b.x + k * 2.4 - 1, b.y - 3 - (k & 1) * 2, 2, 4); R(x, '#c8a878', b.x + k * 2.4 - 1, b.y - 3 - (k & 1) * 2, 1, 1); } R(x, '#579a34', b.x - 6, b.y - 2, 2, 1); R(x, '#45822b', b.x + 5, b.y - 1, 2, 1); return; }
  if (!MOITAS.length) for (let k = 0; k < 5; k++) MOITAS.push(fazMoita(31 + k * 17));
  const m = MOITAS[b.i % MOITAS.length], q = cresceu(b.p); soft(x, b.x + 3, b.y + 1, 15, 4, .55); let sk = Math.sin(t0 * 1.5 + b.x * .05) * .035; if (b.shake > 0) { b.shake -= 1 / 60; sk += Math.sin(t0 * 70) * .16 * b.shake / .25; }
  x.save(); x.translate(Math.round(b.x), Math.round(b.y)); x.transform(1, 0, sk, 1, 0, 0); if (b.i & 1) x.scale(-1, 1); cen(x, q >= 1 ? 'amora' : 'arbusto', 0, 1, 34, 29);
  if (q < 1) m.fr.forEach(([a, c2], k) => { // flor, fruto verde e fruto maduro
    const X = a - 22, Y = c2 - 33, e = q - k * .025; if (e < .3) return; if (e < .6) { R(x, '#f6eef0', X - 1, Y, 3, 1); R(x, '#f6eef0', X, Y - 1, 1, 3); R(x, '#f0c860', X, Y, 1, 1); return; }
    const cor = q < 1 ? ['#2a4a16', '#8aa848', '#c4d880'] : ['#3a0c1c', '#c02848', '#ff8a96']; R(x, cor[0], X - 1, Y - 2, 2, 5); R(x, cor[0], X - 2, Y - 1, 4, 3); R(x, cor[1], X - 1, Y - 1, 2, 3); R(x, cor[1], X - 2, Y - 1, 3, 2); R(x, cor[2], X - 1, Y - 1, 1, 1);
  });
  x.restore();
}
function drawPlanta(x, p) { // plantas baixas; enquanto não cresce, aparece pequena
  const q = cresceu(p), X = Math.round(p.x), Y = Math.round(p.y), k = q >= 1 ? 1 : .3 + q * .5, im = CEN[p.tipo]; soft(x, X + 1, Y + 1, 9 * k, 2.6 * k, .4);
  if (!im) return;
  x.save(); x.translate(X, Y + 1); x.transform(1, 0, Math.sin(t0 * 1.6 + p.x) * .04, 1, 0, 0); cen(x, p.tipo, 0, 0, im.width * k, im.height * k); x.restore();
}
function brilhoPlantas(cx, cy, d) { // a flor-de-lume acende à noite
  for (const p of PONTOS) if (p.sala === 'vila' && p.tipo === 'lume' && !falta(p) && p.x > cx - 60 && p.x < cx + W + 60) { const f = .8 + .2 * Math.sin(t0 * 2 + p.x); glow(g, p.x - cx, p.y - 13 - cy, 34, '255,220,120', .5 * d * f); glow(g, p.x - cx, p.y - 13 - cy, 8, '255,250,210', .8 * d * f); }
}
function buildBushes() {
  BUSH.length = 0;
  for (const p of PONTOS) if (p.tipo === 'amora') { const b = { x: p.x, y: p.y, p, i: BUSH.length }; b.sol = [b.x - 9, b.y - 5, 18, 6]; p.b = b; BUSH.push(b); rooms.vila.solid.push(b.sol); }
}
function rebrota() { // o arbusto cortado volta quando o prazo dele acaba, se ninguém estiver em cima
  for (const b of BUSH) if (b.cut && !falta(b.p) && Math.hypot(P.x - b.x, P.y - b.y) > 24) { b.cut = 0; b.hp = undefined; if (!rooms.vila.solid.includes(b.sol)) rooms.vila.solid.push(b.sol); }
}

// ---------- Zona: vila ou campos ----------
let ZONE = 'vila';
// zonas grandes (vilas, cidades) e rotas que as ligam; cruzar o limite faz uma transição curta
const ZONES = { vila: { nome: 'Vila de Aurélia', sub: 'Praça do Festival', tipo: 'Vilarejo' }, campos: { nome: 'Campos do Leste', sub: 'Estrada do rio Claro', tipo: 'Rota 1' } };
let ZONE_T = 0;
function rotuloAto() { $('loc').querySelector('em').textContent = noAto1() ? 'Ato 1 · Os porteiros' : 'Prólogo · Festival da Colheita'; }
function setZoneLabels(z) { $('loc').querySelector('b').textContent = ZONES[z].nome; $('locf').textContent = z === 'vila' && noAto1() ? 'Praça de Aurélia' : ZONES[z].sub; }
function updZone() {
  marcaMapa(); if (P.x > VILLW) (flags.areas ||= {}).campos = 1;
  const z = P.x > VILLW ? 'campos' : 'vila'; if (z === ZONE) return;
  if (!ZONE || mode !== 'play' || t0 - ZONE_T < 1) { ZONE = z; setZoneLabels(z); return; }
  ZONE = z; ZONE_T = t0; zoneTransition(z);
}
function zoneTransition(z) {
  const dirX = z === 'campos' ? 1 : -1, prev = mode; mode = 'fade'; P.moving = false; stick = { x: 0, y: 0 };
  $('fade').classList.remove('hide'); troca(1);
  setTimeout(() => {
    P.x = VILLW + dirX * 70; P.dg = 0; P.dir = 'side'; P.flip = dirX < 0; // entra um pouco depois da divisa, já na estrada
    espalha();
    setZoneLabels(z); encAcc = -40;
    const zb = $('zban'); zb.innerHTML = `<small>${ZONES[z].tipo}</small><b>${ZONES[z].nome}</b><span>${ZONES[z].sub}</span>`; zb.classList.remove('on'); void zb.offsetWidth; zb.classList.add('on');
    sfx('ok');
    setTimeout(() => { $('fade').classList.add('hide'); troca(0); mode = 'play'; autoSalva(); }, 380);
  }, 380);
}

// ---------- Fluxo ----------
// ---------- Abertura: o sonho do Kael, que se desfaz quando a vó o acorda ----------
let SONHO = null;
function acordaKael() {
  startDialog([{ s: 'maren', e: 'neutro', t: 'Kael... Kael, acorde.' }, { s: 'maren', e: 'neutro', t: 'O festival não vai esperar por você. Vem cá, menino!' },
    { do: sonhoDesliga }, { s: 'kael', e: 'surpreso', t: 'Já vou, vó! Já tô acordado!' }]);
}
const ARTE_SONHO = new Image(); ARTE_SONHO.src = 'titulo/sonho.jpg';
function sonhoLiga() { // a ilustração respira devagar: os olhos do cervo, o pingente e as partículas acendem
  const cv = $('sonho'); cv.className = 'on'; document.body.classList.add('sonho');
  const W = 960, H = 540, x = cv.getContext('2d'), t0s = performance.now(), r = rng(91);
  const motas = Array.from({ length: 34 }, () => ({ x: r() * W, y: r() * H, v: 6 + r() * 16, f: r() * 7, s: 1 + r() * 2 }));
  cv.width = W; cv.height = H;
  const passo = () => {
    if (!SONHO) return; const t = (performance.now() - t0s) / 1000, z = 1.02 + Math.min(t, 24) * .0022;
    x.fillStyle = '#0a1614'; x.fillRect(0, 0, W, H);
    if (ARTE_SONHO.complete && ARTE_SONHO.naturalWidth) {
      x.save(); x.translate(W * .56, H * .5); x.scale(z, z); x.translate(-W * .56, -H * .5); x.drawImage(ARTE_SONHO, 0, 0, W, H);
      const olho = clamp((t - 1.2) / 2, 0, 1) * (.75 + .25 * Math.sin(t * 1.3));
      for (const ox of [.617, .641]) glow(x, W * ox, H * .287, 13, '150,255,190', .75 * olho);
      glow(x, W * .54, H * .856, 62, '120,255,170', .2 + .18 * Math.sin(t * 2.1));
      x.restore();
    }
    for (const m of motas) { const Y = ((m.y - t * m.v) % H + H) % H; x.globalAlpha = .25 + .55 * Math.abs(Math.sin(t * 1.4 + m.f)); x.fillStyle = '#b4ffd6'; x.fillRect(m.x + Math.sin(t + m.f) * 12, Y, m.s, m.s); }
    x.globalAlpha = 1;
    requestAnimationFrame(passo);
  };
  SONHO = 1; passo();
}
function sonhoDesliga() { // o Kael abre os olhos: o sonho clareia e some
  const cv = $('sonho'); if (!cv.classList.contains('on')) return; cv.className = 'on sai'; document.body.classList.remove('sonho'); sfx('ok');
  setTimeout(() => { cv.className = ''; SONHO = null; }, 1700);
}
let PRONTO = false; // as imagens e os cenários já foram montados
function startGame(s) { // s: jogo salvo para continuar
  if (mode !== 'title' || !PRONTO) return; if (!s && RETOMA) s = RETOMA;
  if (s && falta_(s.room)) { goFull(); carrega(s.room).then(() => startGame(s), semRede); return; } // a região do jogo salvo ainda não foi baixada
  if (s) desempacota(s);
  mode = 'intro'; sfx('ok'); $('card').classList.add('hide');
  goFull(); document.body.classList.add('playing');
  if (!s) sonhoLiga(); // o sonho já está pronto por baixo quando o preto sai
  setTimeout(() => {
    $('fade').classList.add('hide');
    setTimeout(() => { mode = 'play'; if (s) return; acordaKael(); }, s ? 500 : 3800); // no jogo novo, um instante só com a ilustração
  }, 200);
}
// ---------- Jogo salvo: 3 espaços e um automático ----------
// Fica no navegador e, quando a página oferece, também na conta (para continuar em outro aparelho). Vale sempre o mais novo.
const ESPACOS = ['auto', '1', '2', '3'], SAVES = {}, NUMS = ['nv', 'pv', 'pvMax', 'pm', 'pmMax', 'exp', 'expNext', 'atq', 'mag', 'def'], copia = o => JSON.parse(JSON.stringify(o));
let NUVEM = null, SV = null, tituloSel = 0; // SV: { modo: 'salvar' | 'carregar', sel, certeza }
const saveOk = s => s && s.v === 1 && (rooms[s.room] || REGIOES[s.room]) && Number.isFinite(s.x) && Number.isFinite(s.y) && s.flags && s.grupo;
for (const k of ESPACOS) try { const s = JSON.parse(localStorage.getItem('rpg_save_' + k) || 'null'); if (s) SAVES[k] = s; } catch (e) {}
function empacota() {
  const grupo = {}; for (const m of PARTY) { grupo[m.id] = {}; for (const n of NUMS) grupo[m.id][n] = m[n]; }
  return copia({ v: 1, t: Date.now(), room: P.room, x: P.x, y: P.y, dir: P.dir, flip: !!P.flip, clock: CLOCK, flags, grupo, bag: BAG, mat: MAT, eq: EQ, own: [...OWN], cortados: BUSH.map((b, i) => b.cut ? i : -1).filter(i => i >= 0), quest: IDIOMA.pt($('qtx')), side: $('qsdr').style.display === 'none' ? '' : IDIOMA.pt($('qsd')) });
}
function desempacota(s) {
  s = copia(s); const troca = (o, n) => { for (const k in o) delete o[k]; Object.assign(o, n || {}); };
  troca(flags, s.flags); if (flags.mata) flags.prologo = 1; /* saves de antes do fim do prólogo */ troca(BAG, s.bag); troca(MAT, s.mat); for (const k of ['pocao', 'tonico']) if (BAG[k]) { MAT[k] = (MAT[k] || 0) + BAG[k]; delete BAG[k]; flags.mat = { ...MAT }; } /* de baús antigos, que guardavam no lugar errado */ for (const k of ['kael', 'lira', 'bram']) EQ[k] = s.eq?.[k] || {}; OWN.clear(); for (const i of s.own || []) if (ITEMS[i]) OWN.add(i); updEquipBtn();
  for (const m of PARTY) for (const n of NUMS) if (Number.isFinite(s.grupo[m.id]?.[n])) m[n] = s.grupo[m.id][n];
  for (const m of PARTY) { const q = xpNivel(m.nv); if (m.expNext !== q) { m.exp = Math.min(q - 1, Math.round(m.exp / m.expNext * q)); m.expNext = q; } } // jogos salvos com a escala antiga: mantém a parte do nível já andada
  const sol = rooms.vila.solid; BUSH.forEach((b, i) => { const c = (s.cortados || []).includes(i), j = sol.indexOf(b.sol); b.cut = c ? 1 : 0; b.hp = undefined; if (c && j >= 0) sol.splice(j, 1); if (!c && j < 0) sol.push(b.sol); });
  D = null; $('dlg').style.display = $('ch').style.display = 'none'; document.body.classList.remove('talk', 'cenaAlta', 'ato'); $('cena').classList.remove('on'); document.body.classList.remove('ilustra'); FA.swing = 0; FA.guard = false; ESPOROS.length = 0; voltaMemorias(); LUZ = flags.luz ? 1 : 0; encAcc = -40; lampSeq = [];
  CLOCK = Number.isFinite(s.clock) ? s.clock : 480; for (const k of ['lira', 'bram']) if (NPC[k]) NPC[k].hidden = !!flags.trio; FOL.length = TRAIL.length = 0; ZONE = null;
  setRoom(s.room, [s.x, s.y]); P.dir = ['up', 'down', 'side'].includes(s.dir) ? s.dir : 'down'; P.flip = !!s.flip; P.dg = 0; P.moving = false; if (flags.trio) joinParty();
  if (hit(P.x, P.y)) busca: for (let d = 4; d < 90; d += 4) for (let a = 0; a < 6.28; a += .39) { const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (!hit(x, y)) { P.x = x; P.y = y; break busca; } }
  if (flags.trio) espalha();
  $('qtx').textContent = /^Treino feito/.test(s.quest || '') ? (flags.elias ? s.quest : QUEST_ELIAS) : s.quest || ''; updParty(); calcDN(); updCam();
}
function guarda(k, s) { SAVES[k] = s; let ok = false; try { localStorage.setItem('rpg_save_' + k, JSON.stringify(s)); ok = true; } catch (e) {} if (NUVEM) { NUVEM(k, s); ok = true; } return ok; }
function autoSalva() { if (mode === 'play' && !BT) guarda('auto', empacota()); }
const maisNovo = () => ESPACOS.filter(k => saveOk(SAVES[k])).sort((a, b) => SAVES[b].t - SAVES[a].t)[0];
(async () => { // cópia na conta de quem joga; sem ela, o jogo salvo continua valendo neste navegador
  try {
    const c = window.claude; if (!c?.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = db && user && await user.id(); if (!id) return;
    const doc = k => db.doc(`data/users/${id}/save_${k}`), fila = {}; NUVEM = (k, s) => { fila[k] = (fila[k] || Promise.resolve()).then(() => doc(k).set(s)).catch(() => {}); };
    for (const k of ESPACOS) { try { const r = await doc(k).get(), s = r.exists ? copia(r.data()) : null; if (s && !(SAVES[k]?.t >= s.t)) { SAVES[k] = s; try { localStorage.setItem('rpg_save_' + k, JSON.stringify(s)); } catch (e) {} } else if (SAVES[k] && !(s?.t >= SAVES[k].t) && !r.metadata?.fromCache) NUVEM(k, SAVES[k]); } catch (e) {} }
    if (mode === 'title') desenhaTitulo(); if (SV) desenhaSaves();
  } catch (e) {}
})();
const onde = s => s.room !== 'vila' ? AREAS[s.room]?.nome || 'Casa de Kael' : s.x > VILLW ? ZONES.campos.nome : ZONES.vila.nome, hora2 = c => `${String((c / 60) | 0).padStart(2, '0')}:${String(((c % 60) / 10 | 0) * 10).padStart(2, '0')}`;
const no = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const linhasSave = () => SV.modo === 'salvar' ? ESPACOS.slice(1) : ESPACOS;
function abreSaves(modo) { SV = { modo, sel: 0, certeza: '' }; if (modo === 'carregar') SV.sel = Math.max(0, linhasSave().indexOf(maisNovo())); $('pause').classList.remove('on'); $('saves').classList.add('on'); document.body.classList.toggle('svt', mode === 'title'); desenhaSaves(); }
function fechaSaves() { SV = null; $('saves').classList.remove('on'); document.body.classList.remove('svt'); if (paused) $('pause').classList.add('on'); }
function desenhaSaves() {
  const el = $('saves'), l = linhasSave(); el.replaceChildren(); const cab = no('div', 'eh'); cab.append(no('h2', '', SV.modo === 'salvar' ? 'Salvar jogo' : 'Carregar jogo')); const x = no('button', 'fx', '✕'); x.dataset.f = 1; cab.append(x); el.append(cab);
  l.forEach((k, i) => {
    const s = saveOk(SAVES[k]) ? SAVES[k] : null, row = no('div', 'sv' + (i === SV.sel ? ' on' : '') + (s ? '' : ' vz')); row.dataset.i = i; const tx = no('div', 'st'), nome = k === 'auto' ? 'Automático' : 'Espaço ' + k;
    if (s) { const im = no('img'); im.src = portraitSrc('kael', 'neutro'); im.alt = ''; row.append(im); } else row.append(no('span', 'vi', '+'));
    if (SV.certeza === 's' + k) tx.append(no('b', '', 'Substituir este jogo?'), no('small', '', tecla('Toque', 'Aperte Espaço') + ' de novo para salvar por cima'));
    else if (SV.certeza === 'a' + k) tx.append(no('b', '', 'Apagar este jogo?'), no('small', '', tecla('Toque em Apagar', 'Aperte Delete') + ' de novo para apagar'));
    else if (s) tx.append(no('b', '', `${nome} · ${onde(s)}`), no('small', '', `Nv ${s.grupo.kael.nv} · ${hora2(s.clock)} no jogo · salvo em ${new Date(s.t).toLocaleString(IDIOMA.local, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })}`), no('small', 'sq', s.quest || ''));
    else tx.append(no('b', '', nome), no('small', '', SV.modo === 'salvar' ? 'Vazio: salve aqui' : k === 'auto' ? 'O jogo salva sozinho ao trocar de lugar e depois das batalhas' : 'Vazio'));
    row.append(tx); if (s) { const d = no('button', 'ap', 'Apagar'); d.dataset.d = i; d.setAttribute('aria-label', 'Apagar ' + nome); row.append(d); } el.append(row);
  });
  el.append(no('p', 'dc', SV.aviso || tecla('Toque em um espaço para escolher. Apagar pede confirmação.', 'Setas para escolher, Espaço para confirmar, Delete para apagar, Esc para voltar.')));
}
function usaSave(i) {
  const k = linhasSave()[i], s = saveOk(SAVES[k]) ? SAVES[k] : null; SV.sel = i; SV.aviso = '';
  if (SV.modo === 'salvar') {
    if (mode !== 'play' || BT) SV.aviso = BT ? 'Não dá para salvar durante a batalha.' : 'Termine a conversa antes de salvar.';
    else if (s && SV.certeza !== 's' + k) SV.certeza = 's' + k;
    else { SV.certeza = ''; const ok = guarda(k, empacota()); SV.aviso = ok ? 'Jogo salvo!' : 'Este navegador não deixou salvar.'; if (ok) sfx('ok'); }
    return desenhaSaves();
  }
  if (!s) { SV.aviso = 'Este espaço está vazio.'; return desenhaSaves(); }
  if (BT || (mode !== 'play' && mode !== 'dlg' && mode !== 'title')) { SV.aviso = 'Termine a batalha antes de carregar.'; return desenhaSaves(); }
  if (mode === 'title') { fechaSaves(); return startGame(s); }
  fechaSaves(); togglePause(false); mode = 'fade'; $('fade').classList.remove('hide'); troca(1); setTimeout(() => esperaRegiao(s.room).then(() => { desempacota(s); setTimeout(() => { $('fade').classList.add('hide'); troca(0); mode = 'play'; toast('Jogo carregado'); }, 250); }, semRede), 380);
}
function apagaSave(i) { const k = linhasSave()[i]; SV.sel = i; SV.aviso = ''; if (!saveOk(SAVES[k])) return; if (SV.certeza !== 'a' + k) SV.certeza = 'a' + k; else { SV.certeza = ''; guarda(k, { v: 0, t: Date.now() }); SV.aviso = 'Jogo apagado.'; } desenhaSaves(); }
function teclaSaves(e) {
  const n = linhasSave().length, c = e.code; e.preventDefault(); if (e.repeat) return;
  if (['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'].includes(c)) { SV.sel = (SV.sel + (c === 'ArrowUp' || c === 'KeyW' ? n - 1 : 1)) % n; SV.certeza = SV.aviso = ''; sfx('tick'); desenhaSaves(); }
  else if (['Space', 'Enter', 'KeyE', 'KeyZ'].includes(c)) usaSave(SV.sel); else if (c === 'Delete') apagaSave(SV.sel); else if (['Escape', 'KeyP', 'KeyX', 'Backspace'].includes(c)) fechaSaves();
}
$('saves').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.target.closest('[data-f]')) return fechaSaves(); const d = e.target.closest('[data-d]'), l = e.target.closest('.sv'); if (d) apagaSave(+d.dataset.d); else if (l) usaSave(+l.dataset.i); });
// Tela inicial: o primeiro toque ou tecla libera o som no navegador e abre as opções, já com a trilha do menu.
let tituloAberto = false;
function abreTitulo() { if (!PRONTO || tituloAberto) return; tituloAberto = true; tituloSel = 0; desenhaTitulo(); sfx('ok'); }
const opcoesTitulo = () => { if (!tituloAberto) return []; const k = maisNovo(); return [...(k ? [['Continuar', () => startGame(SAVES[k])], ['Carregar jogo', () => abreSaves('carregar')]] : []), ['Novo jogo', () => startGame()], ['Configurações', () => abreConf()], ['Novidades', () => abreNovid()]]; };
// a tela de início conta em que ponto está o jogo que o "Continuar" abre
const FRASE_INICIO = IDIOMA.pt($('card').querySelector('.menu p'));
function pontoDaHistoria(s) {
  const f = s?.flags || {}, ato = f.prologo || f.mata ? 'Ato 1' : 'Prólogo';
  const frase = f.senhor ? 'O Senhor do Pico descansou. A névoa ainda guarda respostas.' : f.anciao ? 'O Ancião da Mata descansou. A montanha espera.'
    : s?.room === 'monte' ? 'Na neve da Montanha do Pico.' : ato === 'Ato 1' ? 'O festival acabou. A névoa chama na floresta.'
    : f.guardiao ? 'O Guardião de Musgo descansou. A floresta está perto.' : f.treino ? 'Nos Campos do Leste, depois da primeira luta.'
    : f.trio ? 'O trio está reunido. O dia do festival mal começou.' : FRASE_INICIO;
  return [ato, frase];
}
function contaPonto() { const k = maisNovo(), [ato, frase] = pontoDaHistoria(k && SAVES[k]), c = $('card'), a = c.querySelector('.sobre'), p = c.querySelector('.menu p'); if (a) a.textContent = ato; if (p) p.textContent = frase; }
function desenhaTitulo() { contaPonto(); const l = opcoesTitulo(), el = $('tops'); tituloSel = Math.min(tituloSel, Math.max(0, l.length - 1)); $('tgo').style.display = l.length ? 'none' : ''; el.replaceChildren(...l.map(([t], i) => { const b = no('button', (i === tituloSel ? 'on' : '') + (i > l.length - 3 ? ' meia' : '') + (t === 'Novidades' && novidadeNova() ? ' nova' : ''), t); b.dataset.i = i; return b; })); }
$('tops').addEventListener('pointerdown', e => { const b = e.target.closest('button'); e.preventDefault(); e.stopPropagation(); if (!b) return; tituloSel = +b.dataset.i; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (er) {} } opcoesTitulo()[tituloSel][1](); });
desenhaTitulo();
$('bNav').addEventListener('pointerdown', e => e.stopPropagation()); // o link abre fora do jogo, sem começar a partida
$('card').addEventListener('pointerdown', () => { if (mode === 'title' && !opcoesTitulo().length && !SV && !CF) pressA(); });
for (let i = 0; i < 22; i++) { const m = document.createElement('i'), t = 9 + Math.random() * 12; m.style.cssText = `left:${Math.random() * 100}%;animation-duration:${t}s;animation-delay:${-Math.random() * t}s;scale:${.5 + Math.random()}`; $('card').querySelector('.motas').appendChild(m); }
function fimParte1() { // fecho da primeira parte: o jogo continua depois
  autoSalva(); const c = document.createElement('div'); c.id = 'fim1';
  c.innerHTML = '<h2>Fim da primeira parte</h2><p>A névoa recuou da montanha, por enquanto. As colinas, o pântano e o mar esperam no próximo capítulo.</p><p>O mundo continua aberto: termine missões, ache memórias e segredos.</p><button>Continuar explorando</button>';
  document.body.appendChild(c); const antes = mode; mode = 'end';
  const fecha = e => { if (e.type === 'keydown' && !['Space', 'Enter', 'KeyE', 'KeyZ'].includes(e.code)) return; e.preventDefault(); e.stopPropagation(); removeEventListener('keydown', fecha, true); c.remove(); mode = antes === 'end' ? 'play' : antes; };
  setTimeout(() => { c.querySelector('button').onclick = fecha; addEventListener('keydown', fecha, true); }, 900); // um toque apressado não pula o fecho
}
// nunca abaixo de 2 pontos por pixel do jogo: menos que isso serrilha os sprites (Igor, 25/12)
const NITIDEZ = [2.4, 2]; let nitido = 0; const RITMO = { n: 0, t: 0, antes: 0, fim: false };
function mede(ts) { // celular: se ficar abaixo de 50 quadros por segundo, desenha com menos pontos; se não ajudar, volta
  const R0 = RITMO; if (R0.fim || document.hidden || mode === 'title') { R0.n = 0; R0.t = ts; return; } R0.n++; const d = ts - R0.t; if (d < 3000) return;
  const fps = R0.n / d * 1000; R0.n = 0; R0.t = ts; if (d > 5000) return;
  if (R0.antes && fps < R0.antes * 1.08) { if (ficouLento()) { R0.antes = fps; return; } nitido--; R0.fim = true; resize(); R0.antes = 0; return; }
  R0.antes = 0; if (fps < Math.min(50, (tetoFps() || 60) * .83)) { if (CONF.res === 'auto' && nitido < NITIDEZ.length - 1) { R0.antes = fps; nitido++; resize(); R0.t = ts + 500; } else if (!ficouLento()) R0.fim = true; }
}
let escMax = ESC_SPR; // cai para 2 se o computador não der conta do triplo
{ let n = 0, t = performance.now(); const medir = () => { n++; const d = performance.now() - t; if (d > 4000) { if (!document.hidden && d < 6000 && n / d < .040) { if (escMax > 2) { escMax = 2; resize(); } else ficouLento(); } n = 0; t = performance.now(); } requestAnimationFrame(medir); }; requestAnimationFrame(medir); }
let lutaLonge = false;
let ZOOM = 1, zoomPede = 0, pinca = null, toque1 = 0; try { ZOOM = clamp(+localStorage.getItem('kael_zoom') || 1, .8, 1.6); } catch (e) {}
function mudaZoom(z) { // guarda a escolha e redesenha no máximo uma vez por quadro
  z = clamp(z, .8, 1.6); if (Math.abs(z - 1) < .04) z = 1; if (z === ZOOM) return; ZOOM = z; try { localStorage.setItem('kael_zoom', z.toFixed(2)); } catch (e) {}
  zoomPede ||= requestAnimationFrame(() => { zoomPede = 0; resize(); });
}
addEventListener('wheel', e => { if (mode !== 'play' && mode !== 'dlg') return; e.preventDefault(); if (e.deltaY) mudaZoom(ZOOM * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
const doisDedos = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
addEventListener('touchstart', e => {
  const t = e.touches; if (t.length === 1) toque1 = e.timeStamp;
  // pinça: os dois dedos chegam quase juntos e fora dos botões (quem anda e aperta um botão não dá zoom)
  if (t.length !== 2 || mode !== 'play' || e.timeStamp - toque1 > 350 || [...t].some(q => q.target.closest?.('button,.pan,#bA,#bB,#bX,#bY,#bRun,#bMapa,#bPause,#bInv'))) return;
  pinca = { d: Math.max(1, doisDedos(t)), z: ZOOM }; sid = null; stick = { x: 0, y: 0 }; kn.style.transform = ''; st.classList.remove('act');
}, { passive: true, capture: true });
addEventListener('touchmove', e => { if (pinca && e.touches.length === 2) mudaZoom(pinca.z * doisDedos(e.touches) / pinca.d); }, { passive: true, capture: true });
for (const ev of ['touchend', 'touchcancel']) addEventListener(ev, e => { if (e.touches.length < 2) pinca = null; }, { passive: true, capture: true });
function resize() { // tela cheia sem barras: a resolução interna segue o formato da tela
  document.documentElement.style.setProperty('--hz', Math.min(1, innerWidth / 1000, innerHeight / 600).toFixed(3)); // quadros menores em janelas pequenas
  lutaLonge = !!BT && !document.body.classList.contains('kb'); // batalha no toque: câmera mais afastada
  const asp = innerWidth / innerHeight, out = room && room.outdoor, base = out ? (lutaLonge ? 390 : 312) : RH;
  if (out) { H = base; W = Math.round(H * asp); if (W < 420) { W = 420; H = Math.round(W / asp); } }
  else if (asp >= RW / RH) { W = RW; H = Math.round(RW / asp); } else { H = RH; W = Math.round(RH * asp); }
  // em tela cheia no computador (botão ou F11) a câmera se afasta, para os personagens não aparecerem tão ampliados (Igor, 24/12)
  if (!matchMedia('(pointer: coarse)').matches && (isFull() || innerHeight >= screen.height * .97)) { W = Math.round(W * 1.3); H = Math.round(H * 1.3); }
  if (!BT && ZOOM !== 1) { // zoom do jogador (pinça ou rodinha); na batalha a câmera é a da luta. Na rua nunca passa do tamanho do mapa
    const z = out ? Math.max(ZOOM, W / room.w, H / room.h) : ZOOM; W = Math.round(W / z); H = Math.round(H / z); }
  const esc = CONF.res !== 'auto' ? CONF.res : LEVE ? NITIDEZ[nitido] : clamp(Math.round(innerWidth * (devicePixelRatio || 1) / W), 2, escMax); // telas pequenas não precisam do triplo
  if (cv.width !== Math.round(W * esc) || cv.height !== Math.round(H * esc)) { cv.width = Math.round(W * esc); cv.height = Math.round(H * esc); g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.setTransform(esc, 0, 0, esc, 0, 0); cv.style.imageRendering = 'auto'; }
  const s = innerWidth / W, w = $('wrap');
  for (const el of [w, cv]) { el.style.width = W + 'px'; el.style.height = H + 'px'; }
  w.style.transform = `translate(${-W * s / 2}px,${-H * s / 2}px) scale(${s})`;
  const k = Math.max(1, Math.min(1.7, Math.min(innerHeight / 330, innerWidth / 620))) * CONF.ui, ui = $('ui');
  ui.style.width = innerWidth / k + 'px'; ui.style.height = innerHeight / k + 'px'; ui.style.transform = `scale(${k})`; ui.style.setProperty('--k', k);
  updCam(); homeStick();
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); document.addEventListener('fullscreenchange', () => setTimeout(resize, 120)); if (window.visualViewport) visualViewport.addEventListener('resize', resize);

// ---------- Controle externo (Bluetooth ou cabo): reconhecido sozinho, no computador e no celular ----------
// Usa o mapeamento padrão do navegador. Nos menus o controle "aperta" as mesmas teclas do teclado; no mapa, o analógico anda direto.
let padMarca = 'xbox', padV = { x: 0, y: 0 }; const padAntes = {}, padRep = {};
const NOMES = { // botão do controle para cada função, conforme a marca
  xbox: { ok: 'A', volta: 'B', espada: 'X', bolsa: 'Y', le: 'LB', re: 'RB', escudo: 'RT', mapa: 'View', pausa: 'Menu' },
  ps: { ok: '✕', volta: '○', espada: '□', bolsa: '△', le: 'L1', re: 'R1', escudo: 'R2', mapa: 'Share', pausa: 'Options' },
  nin: { ok: 'B', volta: 'A', espada: 'Y', bolsa: 'X', le: 'L', re: 'R', escudo: 'ZR', mapa: '−', pausa: '+' },
};
function noControle(pc) { // troca o nome das teclas pelo nome dos botões nos textos
  const n = NOMES[padMarca], so = { 'Espaço': n.ok, Shift: n.volta, Esc: n.pausa, I: n.bolsa, M: n.mapa, C: n.espada, V: n.escudo, X: n.volta }; if (so[pc]) return so[pc];
  return TR(pc).replace(/1 (a|to) \d/, `${n.le} / ${n.re}`).replace(/(Setas|Arrows|Flechas) (ou|or|o) WASD/g, TR('Analógico')).replace(/Setas|Arrows|Flechas/g, TR('Direcional')).replace(/setas|arrows|flechas/g, TR('Direcional').toLowerCase()).replace(/Espaço|Space|Espacio/g, n.ok).replace(/Shift/g, n.volta).replace(/\bEsc\b/g, n.pausa).replace(/\bI\b/g, n.bolsa).replace(/\bM\b/g, n.mapa);
}
function rotulos() { // letras fixas na tela: dicas do rodapé
  for (const el of document.querySelectorAll('#teclas i, .ky')) { if (el.children.length) continue; el.dataset.pc ||= IDIOMA.pt(el); el.textContent = PAD ? noControle(el.dataset.pc) : el.dataset.pc; }
}
const emMenu = () => !!CF || mode === 'title' || mode === 'battle' || paused || !!SV || !!(D && D.choice);
const manda = (code, sobe, shift) => dispatchEvent(new KeyboardEvent(sobe ? 'keyup' : 'keydown', { code, shiftKey: !!shift, bubbles: true, cancelable: true }));
function padTick(dt) {
  let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected && p.buttons.length > 3); } catch (e) {}
  if (!g) { padV = { x: 0, y: 0 }; return; }
  const b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5));
  let ax = g.axes[0] || 0, ay = g.axes[1] || 0; const m = Math.hypot(ax, ay); if (m < .25) ax = ay = 0;
  const hx = (b(15) ? 1 : 0) - (b(14) ? 1 : 0), hy = (b(13) ? 1 : 0) - (b(12) ? 1 : 0); if (hx || hy) { ax = hx; ay = hy; }
  if (ax || ay || g.buttons.some((_, i) => b(i))) { padMarca = /054c|dualsense|dualshock|playstation|^wireless controller/i.test(g.id) ? 'ps' : /057e|nintendo|joy-con|pro controller/i.test(g.id) ? 'nin' : 'xbox'; setInput(true, true); }
  const menu = emMenu(); padV = menu ? { x: 0, y: 0 } : { x: ax, y: ay };
  // direções nos menus: um passo ao empurrar, e repete se segurar
  for (const [code, on] of [['ArrowUp', ay < -.55], ['ArrowDown', ay > .55], ['ArrowLeft', ax < -.55], ['ArrowRight', ax > .55]]) {
    if (!on || !menu) { padRep[code] = 0; continue; }
    if (!padRep[code]) { manda(code); padRep[code] = .36; } else if ((padRep[code] -= dt) <= 0) { manda(code); padRep[code] = .14; }
  }
  const aperta = (i, fn, solta) => { const on = b(i); if (on && !padAntes[i]) fn(); else if (!on && padAntes[i] && solta) solta(); padAntes[i] = on; };
  aperta(0, () => { if (mode === 'end') return location.reload(); manda('Space'); });
  aperta(1, () => { if (emMenu() && !(D && D.choice)) manda($('pause').classList.contains('on') ? 'Escape' : 'Backspace'); else keys.b = 1; }, () => { keys.b = 0; }); // no mapa, segurar corre e acelera o texto
  aperta(2, () => manda('KeyC'));
  aperta(3, () => manda('KeyI'));
  aperta(4, () => { if (CF || $('equip').classList.contains('on')) manda('Tab', false, true); });
  aperta(5, () => { if (CF || $('equip').classList.contains('on')) manda('Tab'); });
  aperta(7, () => manda('KeyV'), () => manda('KeyV', true));
  aperta(8, () => manda('KeyM'));
  aperta(9, () => manda('Escape'));
  aperta(10, () => manda('KeyR'));
}
addEventListener('gamepadconnected', () => toast('Controle conectado'));
addEventListener('gamepaddisconnected', () => { padV = { x: 0, y: 0 }; keys.b = 0; if (PAD) setInput(!matchMedia('(pointer:coarse)').matches); });

let last = 0, RETOMA = null; // RETOMA: a página recarregou no meio do jogo
// Um erro num quadro nunca para o jogo: ele fica anotado, o desenho é refeito do zero e o próximo quadro segue normalmente.
function anotaErro(onde, e) {
  const t = `${onde}: ${(e && e.message) || e}`; if (anotaErro.t === t) return; anotaErro.t = t; console.error(onde, e);
  try { localStorage.setItem('kael_erro', `${t} | ${mode} ${BT ? BT.state + ' ' + (BT.actor ? BT.actor.nome : '') + ' ' + (BT.golpe || '') : ''} | ${String(e && e.stack || '').split('\n').slice(1, 3).join(' ').replace(/https?:\S+\//g, '')}`.slice(0, 400)); } catch (x) {}
}
function limpaTela() { const e = cv.width / W; g = cv.getContext('2d'); if (g.reset) g.reset(); g.setTransform(e, 0, 0, e, 0, 0); g.imageSmoothingEnabled = false; CASTING = null; }
cv.addEventListener('contextrestored', limpaTela); // o celular pode tomar a tela de volta quando falta memória
cv.addEventListener('contextlost', () => anotaErro('tela perdida', 'o aparelho tomou a memória de vídeo')); // fica em "Último erro", no menu de pausa
function loop(ts) {
  requestAnimationFrame(loop);
  const teto = tetoFps(); if (teto && ts - last < (teto === 30 ? 28 : 10)) return; // telas de 120 Hz: 60 quadros firmes em vez de 120 instáveis
  if (LEVE) mede(ts);
  contaFps(ts);
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts; t0 += dt;
  try {
  padTick(dt);
  if (mode === 'play' && !BT) atualizaMissoes();
  vigiaTela(dt); tickClock(dt); if (!paused && !TUT) { update(dt); tickDialog(dt); if (NAV) updAgents(dt); updNotes(dt); updSky(dt); if (BT) tickBattle(dt); falaDaLuz(); updField(dt); if (!BT) updFollowers(dt); if (room === rooms.vila) { updFauna(dt); if (TGS) updTall(dt); updZone(); } else if (AREAS[P.room]) { updFauna(dt); if (TGS) updTall(dt); (flags.areas ||= {})[P.room] = 1; flags[P.room] = 1; } } } catch (e) { anotaErro('jogo', e); }
  try { render(dt); drawBubbles(); } catch (e) { anotaErro('desenho', e); limpaTela(); }
}
// ---------- Tutoriais: um quadro curto na primeira vez de cada novidade ----------
const TUTORIAIS = {
  luta: ['Sua primeira batalha', ['Cada herói age na sua vez. A fila no alto mostra quem vem depois.', 'Atacar abre golpes e magias (PM é a energia). Itens cura, Defender corta o dano pela metade.', '#No toque, o 1º toque mostra o que o golpe faz e o 2º usa.#Setas escolhem, Espaço confirma, X volta.', 'No golpe sem custo, #toque na tela#aperte Espaço# de novo no tempo certo para emendar outro.']],
  memoria: ['Memórias', ['Lembranças espalhadas pelo mapa contam quem foram os protetores e de onde vieram as criaturas.', 'Elas ficam no Diário do Kael, na mochila. Os relatos das criaturas dão pistas para as batalhas.']],
  chefe: ['Chefe à frente', ['Chefes aguentam muito e têm golpes fortes.', 'Use Defender quando ele estiver se preparando e cure antes de a vida ficar no fim.']],
  brilhante: ['Inimigo brilhante', ['Ele é mais forte que o normal, mas deixa mais itens quando cai.']],
  dupla: ['Técnica dupla', ['Ela ocupa um dos 3 espaços de Golpes. Dois heróis atacam juntos. Os dois gastam PM, e o parceiro precisa estar de pé.']],
  poder: ['Poder novo', ['Subindo de nível o grupo aprende golpes novos. Veja a lista em Atacar.']],
  espada: ['Espada em mãos', ['No mapa, #toque no botão Espada#aperte C# para golpear. Repita para fazer o combo.', 'A espada corta o capim alto.']],
  mochila: ['Mochila', ['Aqui ficam itens, equipamentos, missões e materiais.', 'O botão Set sugerido veste o melhor conjunto no grupo.']],
  oficina: ['Oficina do Elias', ['Troque materiais e moedas por equipamentos melhores. Os materiais vêm das batalhas.', 'Elias também faz comidas, bombas, iscas e elixires. Cada lugar novo libera receitas.']],
  efeitos: ['Efeitos na batalha', ['Os sinais sob o nome mostram os efeitos, que duram algumas vezes.', 'Bons: Regeneração e Força. Ruins: Veneno e Lentidão.', 'Defender evita os ruins. A Erva Medicinal tira todos.']],
  caca: ['Experiência', ['Cada criatura vale uma experiência diferente. Lugares difíceis, inimigos raros e bandos maiores ensinam mais.', 'Acertar o ponto fraco, variar os golpes, não deixar ninguém cair e vencer em sequência aumentam o ganho. Voltar à vila zera a sequência.', 'Uma Isca de Criaturas, feita pelo Elias, chama um bando na hora.']],
  licoes: ['Pontos fracos', ['Cada criatura tem um elemento que a fere muito mais. O número mostra Fraco! quando você acerta.', 'Novos golpes são lições: abra o inventário, aba Golpes. Elas pedem materiais das batalhas e, às vezes, um segredo do mapa.']],
  golpes: ['Golpes', ['Cada herói leva o golpe grátis e mais 3 para a luta.', 'Troque os 3 conforme o lugar. Com o golpe errado, a viagem fica bem mais difícil.']],
  mapa: ['Mapa', ['Só aparece o que você já descobriu. O mapa de cada rota vem do chefe dela.']],
};
let TUT = null, tutT = 0, tutAbriu = 0;
function mostraTutorial(id) {
  if (TUT || !CONF.tuts || flags['tut_' + id]) return; flags['tut_' + id] = 1; TUT = id; tutAbriu = performance.now(); const [titulo, linhas] = TUTORIAIS[id];
  const el = $('tut'); el.querySelector('h2').textContent = titulo;
  el.querySelector('ul').replaceChildren(...linhas.map(t => no('li', '', TR(t).replace(/#([^#]*)#([^#]*)#/g, (m, toque, tecl) => tecla(toque, tecl)).replace(/^#(.*)#(.*)$/, (m, toque, tecl) => tecla(toque, tecl)))));
  el.classList.add('on'); document.body.classList.add('tut'); for (const k in keys) keys[k] = 0; stick = { x: 0, y: 0 }; P.moving = false; sfx('tick');
}
function fechaTutorial() { if (!TUT) return; TUT = null; $('tut').classList.remove('on'); document.body.classList.remove('tut'); sfx('ok'); }
$('tut').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (e.target.closest('button') || performance.now() - tutAbriu > 1200) fechaTutorial(); }); // depois de dar tempo de ler, tocar em qualquer lugar (o A, por exemplo) também fecha
addEventListener('keydown', e => { if (!TUT) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && ['Space', 'Enter', 'KeyE', 'KeyZ', 'Escape'].includes(e.code)) fechaTutorial(); }, { capture: true });
function vigiaTutorial() {
  const aberto = id => $(id).classList.contains('on');
  if (BT) {
    if (BT.state !== 'menu' || BT.auto) return;
    const t = BT.units.some(u => u.est && Object.keys(u.est).length) && !flags.tut_efeitos ? 'efeitos' : BT.chefe ? 'chefe' : BT.units.some(u => u.m && u.m.brilho) ? 'brilhante' : BT.menu === 'hab' && menuItems().some(i => i.h === DUPLA) ? 'dupla' : PARTY.some(m => m.nv >= 3) ? 'poder' : '';
    mostraTutorial(!flags.tut_luta ? 'luta' : t || 'luta');
  } else if (aberto('equip')) mostraTutorial(invAba === 'golpes' && flags.tut_mochila ? 'golpes' : 'mochila');
  else if (aberto('loja')) mostraTutorial('oficina');
  else if (aberto('mapa')) mostraTutorial('mapa');
  else if (mode === 'play' && !paused && flags.treino && !flags.tut_licoes) mostraTutorial('licoes');
  else if (mode === 'play' && !paused && flags.wins >= 3 && !flags.tut_caca) mostraTutorial('caca');
  else if (mode === 'play' && !paused && flags.mem && !flags.tut_memoria) mostraTutorial('memoria');
  else if (mode === 'play' && !paused && EQ.kael.arma) mostraTutorial('espada');
}
// ---------- A HUD fica transparente quando há um personagem por baixo, como as casas ----------
const HUD_VAZA = ['party', 'loc', 'quest', 'bParty', 'bEn', 'bOrd', 'bMapa', 'bPause', 'bInv', 'bRun'];
function vazaHud() {
  const r = cv.getBoundingClientRect(), ex = r.width / W, ey = r.height / H;
  const gente = BT ? BT.units.filter(u => !u.ko).map(u => [u.x, u.y, u.side === 'e' && BT.chefe ? 44 : 14, u.side === 'e' && BT.chefe ? 84 : 40])
    : [P, ...FOL, ...Object.values(NPC).filter(n => n.room === P.room && !n.hidden), ...(P.room === 'vila' ? AG.filter(a => !a.hidden) : [])].map(p => [p.x, p.y, 11, 38]);
  const caixas = gente.map(([x, y, w, h]) => [r.left + (x - w - cam.x) * ex, r.top + (y - h - cam.y) * ey, r.left + (x + w - cam.x) * ex, r.top + (y + 2 - cam.y) * ey]);
  for (const id of HUD_VAZA) { const el = $(id); if (!el) continue; const q = el.getBoundingClientRect();
    el.classList.toggle('sob', q.width > 0 && caixas.some(c => c[0] < q.right && c[2] > q.left && c[1] < q.bottom && c[3] > q.top)); }
}
function vigiaTela(dt) { if ((tutT += dt) < .2) return; tutT = 0; if (mode === 'title' || mode === 'end') return; if (flags.ritmo && !BT && !AREAS[P.room] && (P.room !== 'vila' || P.x < VILLW)) flags.ritmo = 0; /* a sequência de vitórias acaba ao voltar para a vila */ vigiaTutorial(); vazaHud(); }
// ---------- Quadros por segundo, bem pequeno, para acompanhar no aparelho ----------
let fpsN = 0, fpsT = 0;
function contaFps(ts) { fpsN++; if (ts - fpsT < 500) return; if (ts - fpsT < 2000) $('fps').textContent = Math.round(fpsN * 1000 / (ts - fpsT)) + ' FPS'; fpsN = 0; fpsT = ts; }
window.MENU = { toggleRun, isFull, goFull, exitFull, resize, homeStick, pauseLabels, desenhaTitulo, tecla, sfx: n => sfx(n), get alwaysRun() { return alwaysRun; }, get mode() { return mode; }, get flags() { return flags; }, get paused() { return paused; }, get KB() { return KB; }, get PAD() { return PAD; } }; // para config.js
// ponte para o som.js: lê o estado e pode embrulhar as funções abaixo, sem mudar o jogo
window.JOGO = {
  P, NPC, AG, VILL, VILLW, FX, FY, POND, RIVER, STALLS, BUSHES, BUSH, TREES, TG, BIRDS, DUCKS, FOL, FAUNA, VOZ, DN, cam, flags, $, hourF, wind, inPlaza, onRoad, inTall, running, lampOn,
  get BT() { return BT; }, get mode() { return mode; }, get paused() { return paused; }, get room() { return room; }, get t0() { return t0; }, get FLOCK() { return FLOCK; }, get D() { return D; }, get AC() { return AC; }, get pSel() { return pSel; }, get W() { return W; }, get H() { return H; },
  set AC(v) { AC = v; }, set pSel(v) { pSel = v; },
  get sfx() { return sfx; }, set sfx(f) { sfx = f; },
  get blip() { return blip; }, set blip(f) { blip = f; },
  get chirp() { return chirp; }, set chirp(f) { chirp = f; },
  get flap() { return flap; }, set flap(f) { flap = f; },
  get applyDmg() { return applyDmg; }, set applyDmg(f) { applyDmg = f; },
  get slash() { return slash; }, set slash(f) { slash = f; },
  get heal() { return heal; }, set heal(f) { heal = f; },
  get fxCombo() { return fxCombo; }, set fxCombo(f) { fxCombo = f; },
  get moveTo() { return moveTo; }, set moveTo(f) { moveTo = f; },
  get enemyAct() { return enemyAct; }, set enemyAct(f) { enemyAct = f; },
  get defeat() { return defeat; }, set defeat(f) { defeat = f; },
  get swingHit() { return swingHit; }, set swingHit(f) { swingHit = f; },
  get changeRoom() { return changeRoom; }, set changeRoom(f) { changeRoom = f; },
  get giveItem() { return giveItem; }, set giveItem(f) { giveItem = f; },
  get setQuest() { return setQuest; }, set setQuest(f) { setQuest = f; },
  get markSel() { return markSel; }, set markSel(f) { markSel = f; },
  get pickChoice() { return pickChoice; }, set pickChoice(f) { pickChoice = f; },
  get advance() { return advance; }, set advance(f) { advance = f; },
  get togglePause() { return togglePause; }, set togglePause(f) { togglePause = f; },
  get pauseMove() { return pauseMove; }, set pauseMove(f) { pauseMove = f; },
  get pauseDo() { return pauseDo; }, set pauseDo(f) { pauseDo = f; },
};
(async () => {
  IMG.efeitos = await load('sprites_arte/efeitos.png'); IMG.efeitos2 = await load('sprites_arte/efeitos2.png');
  await Promise.all(CEN_NOMES.filter(n => !deRegiao(n)).map(poeCen));
  await Promise.all(['doran', 'maren', 'elias', 'ilse', ...Object.keys(VILL), ...new Set(AGDEF.map(d => d.img))].map(async n => { IMG[n] = folhaHD(await load('sprites_arte/' + n + '.png'), 4); }).concat(['pipo_corre', 'lia_corre', 'lanterna_mao'].map(async n => { IMG[n] = folhaHD(await load('sprites_arte/' + n + '.png'), 4); })).concat(['kael', 'lira', 'bram', 'f_lira', 'f_bram', 'kael_d', 'f_lira_d', 'f_bram_d', 'kael_golpes', 'lira_golpes', 'bram_golpes', 'bram_golpes2', 'kael_golpes_f', 'kael_golpes_c', 'kael_poses', 'lira_poses', 'bram_poses', 'ini_musgo', 'ini_guardiao', 'ini_besouro', 'ini_fogo'].map(async n => { IMG[n] = folhaHD(await load('sprites_arte/' + n + '.png'), 4); }), Object.keys(ARMAS).map(async n => { PECA[n] = folhaHD(await load('sprites_arte/' + ARMAS[n][0] + '.png'), 4); }), ['escudovcasca'].map(async n => { PECA[n] = folhaHD(await load('sprites_arte/' + n + '.png'), 4); }), ['', 'q', 'l'].flatMap(v => Object.values(ESCUDOS).map(async n => { PECA['escudo' + v + n] = folhaHD(await load('sprites_arte/escudo' + v + n + '.png'), 4); }))));
  for (const k in VILL) { // retrato provisório: rosto do sprite ampliado
    const im = IMG[k], fw = im.width / (VILL[k].kid ? 4 : 3), [c, x] = mk(64, 64); x.fillStyle = '#20302e'; x.fillRect(0, 0, 64, 64);
    x.drawImage(im, 0, 0, fw, 20, (64 - fw * 2.6) / 2, 4, fw * 2.6, 52); CAST[k] = { nome: VILL[k].nome, tem: ['neutro'], pixel: true, data: c.toDataURL() };
  }
  await Promise.all(TEX_NOMES.split(' ').map(async n => { TEX[n] = await load('sprites_arte/tex_' + n + '.jpg'); }));
  buildCima(); buildBaixo(); cacheProps(rooms.cima); cacheProps(rooms.baixo); for (const q of [rooms.cima, rooms.baixo]) buildLight(q);
  buildTuftSprites(); buildVila(); cacheProps(rooms.vila); poeMemorias(); poePedidos(); poePuzzles(); initLife(); initAgents(); calcDN(); updParty();
  for (let i = 0; i < 40; i++) dust.push({ x: 160 + Math.random() * 220, y: 90 + Math.random() * 160, vy: 2 + Math.random() * 4, ph: Math.random() * 7 });
  const hot = window.claude?.hot, sv = hot?.data;
  setRoom('cima'); P.dir = 'down';
  if (saveOk(sv?.save)) { RETOMA = sv.save; await carrega(sv.save.room).then(() => desempacota(sv.save), semRede); }
  hot?.snapshot?.(() => mode === 'title' ? { save: RETOMA } : { save: empacota() }); desenhaTitulo();
  PRONTO = true; prepara(); resize(); requestAnimationFrame(loop); $('card').classList.remove('carregando');
  window.__demo = { carrega, give: giveItem, MEMORIAS, rooms_ok: (x, y) => hit(x, y), P, flags, rooms, NPC, AG, PARTY, BUSH, EQ, HERO, FA, startDialog, joinParty, startBattle, get BT() { return BT; }, get mode() { return mode; }, get t0() { return t0; }, pressA, setRoom, setClock: h => { CLOCK = h * 60; } }; // usado em testes
})();
}
