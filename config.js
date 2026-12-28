// ============================================================
// CONFIGURAÇÕES e NOVIDADES: painéis abertos pela tela inicial e pela pausa.
// Carregado antes do game.js, de quem recebe o estado pela ponte window.MENU. As escolhas ficam em CONF (guardadas no aparelho) e o jogo as lê quando precisa.
// Opção nova: um valor em PADRAO e uma linha em ABAS_CONF. Textos em português; a tradução vai em idiomas/.
// ============================================================
const $ = id => document.getElementById(id), no = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
const TOQUE = matchMedia('(pointer: coarse)').matches;
const PADRAO = { lingua: '', gfx: 'auto', res: 'auto', fps: 'auto', verFps: true, brilho: 100, vel: 'normal', tuts: true, falas: 1, ui: 1, fonte: false, contraste: false, cores: '', tremor: true, clarao: true, anima: !matchMedia('(prefers-reduced-motion:reduce)').matches, combo: 'normal', vibra: false, canhoto: false, btTam: 1, btVis: 100 };
const CONF = { ...PADRAO }; try { const s = JSON.parse(localStorage.getItem('kael_cfg') || '{}'); for (const k in PADRAO) if (typeof s[k] === typeof PADRAO[k] || k === 'gfx' || k === 'res' || k === 'fps') s[k] !== undefined && (CONF[k] = s[k]); } catch (e) {}
const guardaConf = () => { try { localStorage.setItem('kael_cfg', JSON.stringify(CONF)); } catch (e) {} };

// ---------- gráficos ----------
// GFX: 0 baixo, 1 médio, 2 alto. Lida pelas camadas de luz e pelos efeitos do cenário. No automático, cai sozinha se o aparelho não acompanhar.
let gfxAuto = TOQUE ? 1 : 2; window.GFX = 1;
const aplicaGfx = () => { window.GFX = CONF.gfx === 'auto' ? gfxAuto : CONF.gfx; }; aplicaGfx();
function ficouLento() { if (CONF.gfx !== 'auto' || gfxAuto <= 0) return false; gfxAuto--; aplicaGfx(); return true; }
const tetoFps = () => CONF.fps === 'auto' ? (TOQUE ? 60 : 0) : CONF.fps; // 0: sem limite

// ---------- acessibilidade ----------
function vibra(ms, forte = .6) {
  if (!CONF.vibra) return; try { navigator.vibrate?.(ms); } catch (e) {}
  try { for (const p of navigator.getGamepads?.() || []) p?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms * 2, strongMagnitude: forte, weakMagnitude: forte }).catch?.(() => {}); } catch (e) {}
}
const VEL_TEXTO = { lenta: 24, normal: 42, rapida: 85, ja: 1e5 }, comboTempo = () => CONF.combo === 'longo' ? 1.1 : .55;
// correção de cores: o que a pessoa não distingue é passado para as cores que ela vê
const FALTA = { prota: [[.152286, 1.052583, -.204868], [.114503, .786281, .099216], [-.003882, -.048116, 1.051998]], deute: [[.367322, .860646, -.227968], [.280085, .672501, .047413], [-.01182, .04294, .968881]], trita: [[1.255528, -.076749, -.178779], [-.078411, .930809, .147602], [.004733, .691367, .3039]] };
function filtroCores(tipo) {
  const S = FALTA[tipo], E = tipo === 'trita' ? [[1, 0, .7], [0, 1, .7], [0, 0, 0]] : [[0, 0, 0], [.7, 1, 0], [.7, 0, 1]], I = (i, j) => +(i === j);
  const v = [0, 1, 2].map(i => [0, 1, 2].map(j => (I(i, j) + [0, 1, 2].reduce((s, k) => s + E[i][k] * (I(k, j) - S[k][j]), 0)).toFixed(4)).join(' ') + ' 0 0').join(' ');
  let e = document.getElementById('fcores'); if (!e) { document.body.insertAdjacentHTML('beforeend', '<svg id="fcores" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="fc" color-interpolation-filters="sRGB"><feColorMatrix type="matrix"/></filter></svg>'); e = document.getElementById('fcores'); }
  e.querySelector('feColorMatrix').setAttribute('values', v + ' 0 0 0 1 0');
}
function aplicaConf() { // tudo o que é classe ou variável de CSS
  const b = document.body.classList, r = document.documentElement.style, f = [];
  b.toggle('semfps', !CONF.verFps); b.toggle('fleg', CONF.fonte); b.toggle('contraste', CONF.contraste); b.toggle('parado', !CONF.anima); b.toggle('canhoto', CONF.canhoto);
  r.setProperty('--ft', CONF.falas); r.setProperty('--bt', CONF.btTam); r.setProperty('--bv', CONF.btVis / 100);
  if (CONF.brilho !== 100) f.push(`brightness(${CONF.brilho / 100})`); if (CONF.cores) { filtroCores(CONF.cores); f.push('url(#fc)'); }
  document.getElementById('c').style.filter = f.join(' '); document.getElementById('ui').style.filter = CONF.cores ? 'url(#fc)' : '';
  aplicaGfx();
}
aplicaConf();
{ // idioma: o escolhido; na primeira vez, só troca se o navegador não falar português
  const n = navigator.languages || [navigator.language || 'pt'], l = CONF.lingua || (n.some(x => /^pt/i.test(x)) ? 'pt' : /^es/i.test(n[0]) ? 'es' : 'en'); if (l !== 'pt') IDIOMA.usa(l);
}

// ---------- as opções ----------
const LIGA = [[true, 'Ligado'], [false, 'Desligado']], PORC = (a, b, p) => { const l = []; for (let v = a; v <= b; v += p) l.push([v, v + '%']); return l; };
const op = (k, nome, op, desc, dep) => ({ nome, op, desc, le: () => CONF[k], poe: v => { CONF[k] = v; guardaConf(); aplicaConf(); dep?.(v); } });
const som = (k, nome, desc) => ({ nome, op: PORC(0, 100, 10), barra: true, desc, le: () => Math.round(SOM.CFG[k] / 10) * 10, poe: v => { SOM.CFG[k] = v; SOM.aplica(); }, so: () => !!window.SOM });
const pontos = () => `Agora: ${$('c').width} × ${$('c').height} pontos na tela.`;
const ABAS_CONF = [
  ['Jogo', [
    { nome: 'Idioma · Language', op: Object.entries(IDIOMA.LINGUAS).map(([k, l]) => [k, l[0]]), desc: 'Vale para falas, menus e mapas.', le: () => IDIOMA.lingua, poe: v => IDIOMA.usa(v).then(ok => { if (ok) { CONF.lingua = v; guardaConf(); } else CF.aviso = 'Não deu para baixar o idioma. Confira a conexão.'; if (CF) desenhaConf(); }) },
    op('vel', 'Velocidade das falas', [['lenta', 'Lenta'], ['normal', 'Normal'], ['rapida', 'Rápida'], ['ja', 'Instantânea']], 'O ritmo em que o texto aparece nas conversas.'),
    { nome: 'Sempre correr', op: LIGA, desc: 'O trio corre sem precisar segurar botão.', le: () => MENU.alwaysRun, poe: v => { if (v !== MENU.alwaysRun) MENU.toggleRun(); } },
    op('tuts', 'Tutoriais', LIGA, 'Um quadro curto na primeira vez de cada novidade.'),
    { nome: 'Rever tutoriais', act: 'Rever', desc: 'Os tutoriais aparecem de novo nesta partida.', so: () => MENU.mode !== 'title', faz: () => { for (const k in MENU.flags) if (k.startsWith('tut_')) delete MENU.flags[k]; CF.aviso = 'Pronto: eles voltam a aparecer.'; } },
    { nome: 'Restaurar padrões', act: 'Restaurar', desc: 'Volta todas as opções ao que eram. Os jogos salvos e o idioma não mudam.', faz: () => { if (!CF.certeza) { CF.certeza = 1; CF.aviso = 'Escolha de novo para confirmar.'; return; } const l = CONF.lingua; Object.assign(CONF, PADRAO, { lingua: l }); guardaConf(); aplicaConf(); MENU.resize(); if (!MENU.alwaysRun) MENU.toggleRun(); if (window.SOM) { Object.assign(SOM.CFG, SOM.PADRAO); SOM.aplica(); } CF.certeza = 0; CF.aviso = 'Opções restauradas.'; } },
  ]],
  ['Vídeo', [
    op('gfx', 'Qualidade dos gráficos', [['auto', 'Automática'], [0, 'Baixa'], [1, 'Média'], [2, 'Alta']], 'Luzes, névoa, nuvens e partículas. Baixa deixa o jogo mais leve.'),
    op('res', 'Resolução', [['auto', 'Automática'], [2, 'Baixa'], [2.5, 'Média'], [3, 'Alta'], [4, 'Máxima']], pontos, () => MENU.resize()),
    op('fps', 'Limite de quadros', [['auto', 'Automático'], [30, '30 FPS'], [60, '60 FPS'], [0, 'Sem limite']], '30 FPS gasta menos bateria e esquenta menos o aparelho.'),
    op('brilho', 'Brilho', PORC(70, 140, 10), 'Clareia ou escurece o cenário.'),
    { nome: 'Tela cheia', op: LIGA, desc: 'Usa a tela inteira do aparelho.', so: () => !window.AppAndroid, le: () => MENU.isFull(), poe: () => { MENU.isFull() ? MENU.exitFull() : MENU.goFull(); setTimeout(() => CF && desenhaConf(), 350); } },
    op('verFps', 'Mostrar FPS', LIGA, 'O contador de quadros no canto da tela.'),
  ]],
  ['Som', [
    som('ger', 'Volume geral', 'Todos os sons do jogo.'), som('mus', 'Música', 'As trilhas dos lugares e das batalhas.'), som('amb', 'Ambiente', 'Vento, água, fogo, bichos e vozes ao longe.'),
    som('fx', 'Efeitos', 'Passos, golpes, menus e objetos.'), som('voz', 'Voz das falas', 'O som que acompanha o texto nas conversas.'),
    { nome: 'Saída', op: [[true, 'Fones (3D)'], [false, 'Alto-falante']], desc: 'Com fones, cada som vem do lugar certo ao seu redor.', le: () => SOM.CFG.fones, poe: v => { SOM.CFG.fones = v; SOM.aplica(); }, so: () => !!window.SOM },
  ]],
  ['Acessibilidade', [
    op('falas', 'Tamanho das falas', [[1, 'Normal'], [1.2, 'Grande'], [1.4, 'Muito grande']], 'Aumenta o texto das conversas, avisos e missões.'),
    op('ui', 'Tamanho dos painéis', [[.88, 'Pequeno'], [1, 'Normal'], [1.1, 'Grande']], 'Muda o tamanho das barras, menus e janelas.', () => MENU.resize()),
    op('fonte', 'Letra simples', LIGA, 'Troca a letra de pixel por uma mais fácil de ler.'),
    op('contraste', 'Alto contraste', LIGA, 'Painéis escuros e lisos, com texto branco.'),
    op('cores', 'Ajuste para daltonismo', [['', 'Desligado'], ['prota', 'Protanopia'], ['deute', 'Deuteranopia'], ['trita', 'Tritanopia']], 'Troca as cores difíceis de separar por outras mais distintas.'),
    op('combo', 'Tempo do combo', [['normal', 'Normal'], ['longo', 'Mais longo'], ['auto', 'Automático']], 'Quanto tempo você tem para emendar o golpe. No automático, ele emenda sozinho.'),
    op('tremor', 'Tremor da tela', LIGA, 'A tela sacode nos golpes fortes.'),
    op('clarao', 'Clarões na luta', LIGA, 'O clarão branco que abre as batalhas.'),
    op('anima', 'Painéis animados', LIGA, 'O leve balanço dos painéis e dos enfeites do menu.'),
  ]],
  ['Controles', [
    op('vibra', 'Vibração', LIGA, 'O celular ou o controle vibra quando um herói leva dano.', v => v && vibra(80)),
    { ...op('canhoto', 'Botões para canhoto', LIGA, 'O direcional vai para a direita e os botões para a esquerda.', () => MENU.homeStick()), so: () => !MENU.KB },
    { ...op('btTam', 'Tamanho dos botões', [[.85, 'Pequeno'], [1, 'Normal'], [1.15, 'Grande']], 'Os botões de toque na tela.'), so: () => !MENU.KB },
    { ...op('btVis', 'Visibilidade dos botões', PORC(30, 100, 10), 'Menos deixa ver mais do cenário por baixo.'), so: () => !MENU.KB },
    ...[['Andar', 'Direcional à esquerda', 'Setas ou WASD'], ['Falar, examinar e golpear', 'A', 'Espaço'], ['Correr', 'B', 'Shift'], ['Espada', '⚔', 'C'], ['Escudo', '◈', 'V'], ['Inventário', 'Mochila no alto', 'I'], ['Mapa', 'Mapa no alto', 'M'], ['Pausa', '‖ no alto', 'Esc']].map(([nome, toque, pc]) => ({ nome, info: () => MENU.PAD && nome === 'Andar' ? 'Analógico' : MENU.tecla(toque, pc) })),
  ]],
];

// ---------- painel ----------
let CF = null; // { tipo: 'conf' | 'novid', aba, sel, aviso, certeza }
const linhasConf = () => ABAS_CONF[CF.aba][1].filter(l => !l.so || l.so()), escolhiveis = () => linhasConf().filter(l => !l.info);
const somMenu = n => MENU.sfx(n);
function abreConf(aba = 0) { CF = { tipo: 'conf', aba, sel: 0, aviso: '', certeza: 0 }; mostraCF(); desenhaConf(); }
function abreNovid() { CF = { tipo: 'novid' }; mostraCF(); desenhaNovid(); try { localStorage.setItem('kael_novid', NOVIDADES[0].d); } catch (e) {} }
function mostraCF() { $('pause').classList.remove('on'); $(CF.tipo).classList.add('on'); document.body.classList.toggle('svt', MENU.mode === 'title'); }
function fechaCF() { if (!CF) return; $('conf').classList.remove('on'); $('novid').classList.remove('on'); CF = null; document.body.classList.remove('svt'); if (MENU.paused) { $('pause').classList.add('on'); MENU.pauseLabels(); } if (MENU.mode === 'title') MENU.desenhaTitulo(); }
function cabecaCF(titulo) { const h = no('div', 'eh'), x = no('button', 'fx', '✕'); x.dataset.f = 1; x.setAttribute('aria-label', 'Fechar'); h.append(no('h2', '', titulo), x); return h; }
function desenhaConf() {
  if (!CF || CF.tipo !== 'conf') return; const el = $('conf'), rol = el.querySelector('.cl')?.scrollTop || 0, abas = no('div', 'ca'), lista = no('div', 'cl'), es = escolhiveis(); CF.sel = Math.min(CF.sel, es.length - 1);
  ABAS_CONF.forEach(([n], i) => { const b = no('button', i === CF.aba ? 'on' : '', n); b.dataset.aba = i; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === CF.aba); abas.append(b); }); abas.setAttribute('role', 'tablist');
  for (const l of linhasConf()) {
    const i = es.indexOf(l), row = no('div', 'cr' + (l.info ? ' info' : i === CF.sel ? ' on' : '')); row.append(no('span', 'nm', l.nome));
    if (l.info) row.append(no('b', '', l.info()));
    else {
      row.dataset.i = i;
      if (l.act) row.append(no('button', 'ac', l.act));
      else {
        const v = l.le(), n = Math.max(0, l.op.findIndex(o => o[0] === v)), val = no('div', 'vl'), a = no('button', 'st', '‹'), b = no('button', 'st', '›'), t = no('b', '', l.op[n][1]);
        a.dataset.d = -1; b.dataset.d = 1; a.setAttribute('aria-label', 'Anterior'); b.setAttribute('aria-label', 'Próximo');
        if (l.barra) { const m = no('i', 'mt'); m.style.setProperty('--v', v + '%'); t.prepend(m); if (!v) a.classList.add('fim'); if (v === 100) b.classList.add('fim'); }
        val.append(a, t, b); row.append(val);
      }
    }
    lista.append(row);
  }
  const s = es[CF.sel], d = no('p', 'dc' + (CF.aviso ? ' av' : ''), CF.aviso || (s ? typeof s.desc === 'function' ? s.desc() : s.desc : ''));
  const dica = no('small', 'ky', MENU.tecla('', '1 a 5 trocam de aba, setas escolhem e mudam, Esc fecha.'));
  el.replaceChildren(cabecaCF('Configurações'), abas, lista, d, dica); lista.scrollTop = rol; if (CF.rola) { lista.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); CF.rola = 0; }
}
function mudaConf(i, d) { // d: -1 ou 1; volta ao começo depois do fim, menos nas barras de volume
  const l = escolhiveis()[i]; if (!l) return; if (CF.sel !== i) CF.certeza = 0; CF.sel = i; CF.aviso = '';
  if (l.act) l.faz(); else { const n = l.op.findIndex(o => o[0] === l.le()), q = l.op.length, p = l.barra ? Math.max(0, Math.min(q - 1, n + d)) : (n + d + q) % q; l.poe(l.op[p][0]); }
  somMenu('tick'); desenhaConf();
}
function abaConf(i) { CF.aba = (i + ABAS_CONF.length) % ABAS_CONF.length; CF.sel = 0; CF.aviso = ''; CF.certeza = 0; $('conf').querySelector('.cl').scrollTop = 0; somMenu('tick'); desenhaConf(); }
function teclaCF(e) {
  const c = e.code; if (['F5', 'F11', 'F12'].includes(c)) return; e.preventDefault();
  if (['Escape', 'KeyP', 'Backspace'].includes(c) || (CF.tipo === 'novid' && ['Space', 'Enter'].includes(c))) { if (!e.repeat) { somMenu('tick'); fechaCF(); } return; }
  const cima = c === 'ArrowUp' || c === 'KeyW', baixo = c === 'ArrowDown' || c === 'KeyS';
  if (CF.tipo === 'novid') { if (cima || baixo) $('novid').querySelector('.cl').scrollBy({ top: cima ? -60 : 60 }); return; }
  const n = escolhiveis().length;
  if (cima || baixo) { CF.sel = (CF.sel + (cima ? n - 1 : 1)) % n; CF.aviso = ''; CF.certeza = 0; CF.rola = 1; somMenu('tick'); desenhaConf(); if (baixo && CF.sel === n - 1) $('conf').querySelector('.cl').scrollTop = 1e4; }
  else if (c === 'ArrowLeft' || c === 'KeyA') mudaConf(CF.sel, -1);
  else if (c === 'ArrowRight' || c === 'KeyD' || (!e.repeat && ['Space', 'Enter', 'KeyE', 'KeyZ'].includes(c))) mudaConf(CF.sel, 1);
  else if (c === 'Tab') abaConf(CF.aba + (e.shiftKey ? -1 : 1));
  else if (/^Digit[1-5]$/.test(c)) abaConf(+c[5] - 1);
}
for (const id of ['conf', 'novid']) {
  const el = document.getElementById(id); el.addEventListener('pointerdown', e => { e.stopPropagation(); el.baixo = CF; }); // o toque que abriu o painel não escolhe nada
  el.addEventListener('click', e => { // clique, e não o toque inicial, para poder rolar a lista com o dedo
    e.stopPropagation(); if (!CF || (e.detail && el.baixo !== CF)) return; const t = e.target; if (t.closest('[data-f]')) { somMenu('tick'); return fechaCF(); }
    const a = t.closest('[data-aba]'), l = t.closest('[data-i]'); if (a) abaConf(+a.dataset.aba); else if (l) mudaConf(+l.dataset.i, +(t.closest('[data-d]')?.dataset.d || 1));
  });
}
addEventListener('idioma', () => { if (CF?.tipo === 'conf') desenhaConf(); else if (CF) desenhaNovid(); });

// ---------- novidades (os textos ficam em novidades.js) ----------
const novidadeNova = () => { try { return localStorage.getItem('kael_novid') !== NOVIDADES[0].d; } catch (e) { return false; } };
function desenhaNovid() {
  const l = IDIOMA.lingua, lista = no('div', 'cl');
  for (const v of NOVIDADES) {
    const [titulo, ...itens] = v[l] || v.pt, s = no('section'), ul = no('ul'), dia = new Date(v.d.slice(0, 10) + 'T12:00').toLocaleDateString(IDIOMA.local, { day: 'numeric', month: 'long', year: 'numeric' });
    s.append(no('small', '', dia), no('h3', '', titulo)); for (const i of itens) ul.append(no('li', '', i)); s.append(ul); lista.append(s);
  }
  lista.dataset.tr = 'no'; $('novid').replaceChildren(cabecaCF('Novidades'), lista);
}
