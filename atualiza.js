// Avisos de versão nova na tela inicial, e o que muda quando o jogo roda no app Android (AppAndroid). Carregado antes do game.js.
// versao.json (lista de arquivos com sha256 e tamanho) é gerado por apk-android/atualizar-tudo.sh; não editar à mão.
{
  const app = window.AppAndroid, $i = id => document.getElementById(id), modo = () => window.__demo?.mode;
  if (self !== top && !app) document.documentElement.classList.add('quadro'); // só dentro do Claude vale oferecer "abrir no navegador"

  // ---------- Aviso: quanto falta baixar e o tempo estimado ----------
  let t0 = 0;
  const mega = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + ' KB' : (b / 1e6).toFixed(b < 1e7 ? 1 : 0).replace('.', ',') + ' MB';
  const prazo = s => s < 5 ? 'quase pronto' : s < 55 ? `cerca de ${Math.ceil(s / 5) * 5} segundos` : `cerca de ${Math.max(1, Math.round(s / 60))} min`;
  const escreve = (txt, f) => { const e = $i('baixa'); if (!e) return; e.classList.toggle('on', !!txt); e.firstElementChild.textContent = txt; e.lastElementChild.style.setProperty('--f', f); };
  function mostra(oque, feito, total) {
    const s = (performance.now() - (t0 ||= performance.now())) / 1000;
    escreve(`${oque}: ${mega(feito)} de ${mega(total)}, ${s > 1 && feito ? prazo((total - feito) * s / feito) : 'calculando o tempo'}`, total ? feito / total : 0);
  }
  const some = () => { t0 = 0; escreve('', 0); };

  if (app) {
    // ---------- App Android ----------
    const html = document.documentElement, saves = () => $i('saves')?.classList.contains('on');
    Object.defineProperty(document, 'fullscreenElement', { get: () => html }); // o app já é tela cheia
    html.requestFullscreen = () => Promise.resolve();
    window.appPausa = () => { try { if (modo() === 'play') autoSalva(); } catch (e) {} };
    document.exitFullscreen = () => { appPausa(); app.sair(); return Promise.resolve(); };
    // botão voltar: fecha painéis ou abre a pausa; na tela inicial, sai do app
    window.appVoltar = () => {
      const m = modo();
      if (!m || m === 'end' || (m === 'title' && !saves())) return 'sair';
      dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }));
      return 'ok';
    };
    window.appBaixando = (feito, total) => total ? mostra('Baixando atualizações', feito, total) : some(); // total 0: parou no meio, tenta de novo depois
    // 1: versão nova baixada; 2: grande demais para dados móveis; 3: precisa de outro APK (valores de Atualiza.java)
    window.appAtualiza = r => {
      const m = modo();
      if (!m || $i('card')?.classList.contains('carregando') || /\b(battle|talk)\b/.test(document.body.className)) return 'espera'; // não cobre a luta nem a conversa
      if (r === 1 && m === 'title' && !saves()) { escreve('Atualização pronta. Reabrindo o jogo...', 1); return 'recarrega'; }
      some();
      const d = document.createElement('div');
      d.textContent = { 1: 'Versão nova pronta: entra quando você abrir o jogo de novo.', 2: 'Há uma versão nova. Ela baixa quando você estiver no Wi-Fi.', 3: 'Há uma versão nova que precisa de outro APK.' }[r];
      d.style.cssText = 'position:fixed;left:50%;' + (m === 'title' ? 'top' : 'bottom') + ':10px;transform:translateX(-50%);z-index:9999;pointer-events:none;padding:6px 12px;border:1px solid #C07A3E;border-radius:6px;background:rgba(20,38,38,.92);color:#EFE3C8;font:700 13px Nunito,sans-serif';
      document.body.append(d); setTimeout(() => d.remove(), 6000);
      return 'ok';
    };
  } else {
    // ---------- Navegador: compara com a última visita, renova o que mudou e mostra o andamento ----------
    let tem = null; try { tem = JSON.parse(localStorage.getItem('kael_arquivos')); } catch (e) {}
    const novato = !tem; tem ||= {};
    const guarda = () => { try { localStorage.setItem('kael_arquivos', JSON.stringify(tem)); return true; } catch (e) { return false; } };
    const versao = (async () => {
      const r = await fetch('versao.json', { cache: 'no-store' }); if (!r.ok) throw 0;
      const v = await r.json(), a = v.arquivos, muda = c => tem[c] !== a[c].slice(0, 12);
      const codigo = Object.keys(a).filter(c => /\.(js|css|html|json)$/.test(c) && muda(c));
      const troca = !novato && codigo.length;
      if (troca) await Promise.all(codigo.map(c => fetch(c === 'index.html' ? location.pathname : c, { cache: 'reload' }).then(r => r.arrayBuffer())));
      for (const c in a) if (!/^folhas\/.*webp$/.test(c)) tem[c] = a[c].slice(0, 12);
      if (guarda() && troca) { location.reload(); await new Promise(() => {}); } // recarrega já com o código novo
      return { a, t: v.tamanhos, muda };
    })().catch(() => null); // sem versao.json ou sem rede: o jogo abre como sempre

    const grupos = {}; // as folhas de uma mesma região ('s', 'm', 't') contam juntas
    // chamada pelo game.js no lugar de <img>, para medir os bytes; devolve a folha pronta para createImageBitmap
    window.baixaFolha = src => folha(src).catch(e => { some(); throw e; });
    const folha = async src => {
      const v = await versao; if (!v?.t[src]) throw 0;
      const letra = src[7], g = grupos[letra] ||= (() => {
        const l = Object.keys(v.a).filter(c => c.startsWith('folhas/' + letra) && c.endsWith('.webp')), n = novato ? [] : l.filter(v.muda), conta = n.length ? n : l;
        return { conta, feito: 0, total: conta.reduce((s, c) => s + v.t[c], 0), ini: performance.now(), novas: n.length };
      })();
      const conta = g.conta.includes(src);
      const r = await fetch(src, { cache: g.novas && conta ? 'reload' : 'default' }); if (!r.ok) throw 0;
      const l = r.body.getReader(), partes = [];
      for (let p; !(p = await l.read()).done;) {
        partes.push(p.value); if (!conta) continue;
        g.feito = Math.min(g.total, g.feito + p.value.length);
        // o que já estava guardado no aparelho abre rápido e não merece aviso
        if (g.feito >= g.total) some(); else if (performance.now() - g.ini > (novato || g.novas ? 400 : 1500)) { t0 ||= g.ini; mostra(g.novas ? 'Baixando atualizações' : 'Baixando o jogo', g.feito, g.total); }
      }
      // o Artifact regrava as imagens um pouco menores: acerta a conta para o aviso sempre terminar
      if (conta && (g.feito += v.t[src] - partes.reduce((s, b) => s + b.length, 0)) >= g.total) some();
      tem[src] = v.a[src].slice(0, 12); guarda();
      return new Blob(partes, { type: 'image/webp' });
    };
  }
}
