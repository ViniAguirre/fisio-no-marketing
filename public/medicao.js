// Medição: Google Analytics 4 e Meta Pixel.
// Os IDs vêm do env.js, gerado quando o container sobe. Sem ID, nada é carregado.
(function () {
  var cfg = window.__APP_CONFIG__ || {};
  var gaId = String(cfg.VITE_GA_ID || '').trim();
  var pixelId = String(cfg.VITE_META_PIXEL_ID || '').trim();
  var temGa = /^G-[A-Z0-9]+$/.test(gaId);
  var temPixel = /^\d+$/.test(pixelId);

  if (gaId && !temGa) console.warn('[medicao] VITE_GA_ID inválido, esperado G-XXXXXXXXXX');
  if (pixelId && !temPixel) console.warn('[medicao] VITE_META_PIXEL_ID inválido, esperado só números');
  if (!temGa && !temPixel) return;

  function carregar(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  if (temGa) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', gaId);
    carregar('https://www.googletagmanager.com/gtag/js?id=' + gaId);
  }

  if (temPixel) {
    var fbq = window.fbq = function () {
      fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments);
    };
    window._fbq = fbq;
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = '2.0';
    fbq.queue = [];
    fbq('init', pixelId);
    fbq('track', 'PageView');
    carregar('https://connect.facebook.net/en_US/fbevents.js');
  }

  function registrar(eventoGa, eventoMeta, dados) {
    if (temGa) window.gtag('event', eventoGa, dados);
    if (temPixel) window.fbq('track', eventoMeta, dados);
  }

  var cliques = {
    comunidade: ['clique_comunidade', 'Lead'],
    pacote_anual: ['clique_pacote_anual', 'Contact']
  };

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('[data-medir]');
    var evento = link && cliques[link.getAttribute('data-medir')];
    if (evento) registrar(evento[0], evento[1], { posicao: link.getAttribute('data-posicao') });
  });

  // Conta uma vez por visita quando a seção de preços aparece na tela.
  var oferta = document.getElementById('caminhos');
  if (oferta && 'IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (itens) {
      if (!itens.some(function (i) { return i.isIntersecting; })) return;
      obs.disconnect();
      registrar('ver_oferta', 'ViewContent', { content_name: 'Oferta' });
    }, { rootMargin: '0px 0px -40% 0px' });
    obs.observe(oferta);
  }
})();
