/**
 * limpeza-img.js — imagem "Limpeza do salão" do Canva, com os dois grupos editáveis.
 *
 * A base (img/limpeza-base.png, 1920×1080) é a página do Canva sem a linha dos
 * grupos. Aqui só desenhamos "Grupo e Grupo" sublinhado por cima, na mesma
 * posição e fonte do original, e baixamos o resultado como PNG.
 */
(function () {
  const W = 1920, H = 1080;

  // Posição/tamanho do texto no original (medidos na exportação do Canva).
  const TEXTO = {
    cx: 941.5,          // centro horizontal
    baseline: 288,      // linha de base das letras
    fonte: '700 {px}px "Open Sans", "Segoe UI", Arial, sans-serif',
    tamanho: 89.4,      // px — calibrado para "Pérola e Esmeralda" ocupar 853 px, como no original
    sublinhadoY: 294,   // topo do sublinhado
    sublinhadoH: 8,
  };

  const GRUPOS = ['Ametista', 'Esmeralda', 'Crisólito', 'Topázio', 'Jacinto', 'Pérola'];

  const base = new Image();
  const baseCarregada = new Promise((ok, erro) => {
    base.onload = ok;
    base.onerror = () => erro(new Error('Não foi possível carregar a imagem base.'));
    base.src = '/img/limpeza-base.png';
  });

  async function fonteCarregada() {
    try { await document.fonts.load(TEXTO.fonte.replace('{px}', '100'), 'Pérola e Esmeralda'); } catch (_) {}
  }

  function legenda(g1, g2) {
    return [g1, g2].filter(Boolean).join(' e ');
  }

  async function desenhar(canvas, g1, g2) {
    await Promise.all([baseCarregada, fonteCarregada()]);
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(base, 0, 0, W, H);

    const texto = legenda(g1, g2);
    if (!texto) return;

    ctx.fillStyle = '#000';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = TEXTO.fonte.replace('{px}', TEXTO.tamanho);
    const largura = ctx.measureText(texto).width;
    const x = TEXTO.cx - largura / 2;
    ctx.fillText(texto, x, TEXTO.baseline);
    ctx.fillRect(x, TEXTO.sublinhadoY, largura, TEXTO.sublinhadoH);
  }

  function nomeArquivo(g1, g2) {
    const slug = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return `limpeza-${[g1, g2].filter(Boolean).map(slug).join('-e-')}.png`;
  }

  function baixar(canvas, g1, g2) {
    canvas.toBlob(blob => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nomeArquivo(g1, g2);
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }, 'image/png');
  }

  window.LimpezaImg = { GRUPOS, TEXTO, desenhar, baixar, legenda };
})();
