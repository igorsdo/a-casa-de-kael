// Carregado antes do game.js. Dentro do app a tela já é cheia, então "sair da tela cheia" vira "sair do jogo".
if (window.AppAndroid) {
  const html = document.documentElement;
  Object.defineProperty(document, 'fullscreenElement', { get: () => html });
  html.requestFullscreen = () => Promise.resolve();
  window.appPausa = () => { try { if (window.__demo?.mode === 'play') autoSalva(); } catch (e) {} };
  document.exitFullscreen = () => { appPausa(); AppAndroid.sair(); return Promise.resolve(); };
  const saves = () => document.getElementById('saves')?.classList.contains('on');
  // botão voltar do Android: fecha painéis ou abre a pausa; na tela inicial, sai do app
  window.appVoltar = () => {
    const m = window.__demo?.mode;
    if (!m || m === 'end' || (m === 'title' && !saves())) return 'sair';
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', bubbles: true, cancelable: true }));
    return 'ok';
  };
  // 1: versão nova baixada; 2: grande demais para dados móveis; 3: precisa de outro APK (valores de Atualiza.java)
  window.appAtualiza = r => {
    const m = window.__demo?.mode;
    if (!m || document.getElementById('card')?.classList.contains('carregando')) return 'espera';
    if (r === 1 && m === 'title' && !saves()) return 'recarrega';
    const d = document.createElement('div');
    d.textContent = { 1: 'Versão nova pronta: entra quando você abrir o jogo de novo.', 2: 'Há uma versão nova. Ela baixa quando você estiver no Wi-Fi.', 3: 'Há uma versão nova que precisa de outro APK.' }[r];
    d.style.cssText = 'position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:9999;pointer-events:none;padding:6px 12px;border:1px solid #C07A3E;border-radius:6px;background:rgba(20,38,38,.92);color:#EFE3C8;font:700 13px Nunito,sans-serif';
    document.body.append(d); setTimeout(() => d.remove(), 6000);
    return 'ok';
  };
}
