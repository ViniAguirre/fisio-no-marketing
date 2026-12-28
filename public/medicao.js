/*
 * Medição da landing: mesmo contêiner GTM, mesmo banner de consentimento e mesmo
 * Tracking Hub de antidotodigital.com.br. Adaptado de apps/web/public/medicao.js
 * do repositório do site; se o GTM_ID mudar lá, mude aqui também.
 * Nada do Google ou da Meta carrega sem aceite. Por ser outro subdomínio, a
 * escolha feita no site não vale aqui: o banner pergunta de novo.
 */
(function () {
  'use strict';
  var STORAGE_KEY = 'ad_cookie_consent_v1';
  var GTM_ID = 'GTM-KZFKRM5W';

  window.dataLayer = window.dataLayer || [];
  // O GTM só reconhece comandos de consentimento enviados como `arguments`.
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  function consentimentoGoogle(analytics, marketing, modo) {
    window.gtag('consent', modo, {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: marketing ? 'granted' : 'denied',
      ad_user_data: marketing ? 'granted' : 'denied',
      ad_personalization: marketing ? 'granted' : 'denied',
      functionality_storage: 'granted',
      security_storage: 'granted',
    });
  }

  function carregarGtm() {
    if (document.getElementById('gtm-consented')) return;
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var s = document.createElement('script');
    s.id = 'gtm-consented';
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
    document.head.appendChild(s);
  }

  function limparCookiesGoogle() {
    document.cookie.split(';').forEach(function (parte) {
      var nome = parte.split('=')[0].trim();
      if (nome.indexOf('_ga') === 0 || nome === '_gid' || nome === '_gat') {
        document.cookie = nome + '=; Max-Age=0; path=/; SameSite=Lax';
        // O GA grava o cookie no domínio principal, não no subdomínio.
        var partes = location.hostname.split('.');
        for (var i = 0; i < partes.length - 1; i++) {
          document.cookie = nome + '=; Max-Age=0; path=/; domain=.' + partes.slice(i).join('.') + '; SameSite=Lax';
        }
      }
    });
  }

  function aplicar(c) {
    consentimentoGoogle(c.analytics, c.marketing, 'update');
    if (window.ade) window.ade('consent', c.analytics ? 'granted' : 'denied', { marketing: c.marketing });
    if (c.analytics || c.marketing) carregarGtm();
  }

  function lerEscolha() {
    try {
      var c = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (c && c.version === 1 && typeof c.analytics === 'boolean') {
        return { analytics: c.analytics, marketing: c.marketing === true };
      }
    } catch (e) { /* escolha ilegível ou armazenamento bloqueado: pergunta de novo */ }
    return null;
  }

  function salvar(analytics, marketing) {
    escolha = { analytics: analytics, marketing: marketing };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1, necessary: true, analytics: analytics, marketing: marketing, updatedAt: new Date().toISOString(),
      }));
    } catch (e) { /* sem armazenamento, vale só nesta visita */ }
    aplicar(escolha);
    if (!analytics) limparCookiesGoogle();
    desenhar(false);
  }

  var CSS = '#adc,#adc *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:normal;text-transform:none}'
    + '#adc .cx{position:fixed;z-index:1000;left:12px;right:12px;bottom:12px;max-width:760px;margin:0 auto;background:#1F2937;color:#F9FAFB;border:1px solid rgba(249,250,251,.2);border-radius:14px;padding:16px 18px;box-shadow:0 24px 60px rgba(31,41,55,.28)}'
    + '#adc p{margin:0 0 12px;font-size:14px;line-height:1.5;color:#E5E7EB}#adc a{color:#F5C77E;text-decoration:underline}'
    + '#adc .ln{display:flex;gap:8px;flex-wrap:wrap}#adc label{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;color:#F9FAFB;margin:0 0 10px}#adc input{width:18px;height:18px;margin:1px 0 0;accent-color:#D97706;flex-shrink:0}'
    + '#adc button{min-height:40px;border-radius:8px;padding:8px 14px;font-size:14px;font-weight:600;cursor:pointer;border:1px solid rgba(249,250,251,.3);background:transparent;color:#F9FAFB}'
    + '#adc button.ok{background:#D97706;border-color:#D97706;color:#1F2937;font-weight:700}'
    + '#adc button.pf{position:fixed;z-index:900;left:12px;bottom:12px;min-height:32px;padding:6px 12px;font-size:12px;border:1px solid rgba(249,250,251,.25);background:#0F2240;color:#AAB9CE;border-radius:999px;box-shadow:0 6px 18px rgba(31,41,55,.12)}'
    + '#adc button:focus-visible,#adc a:focus-visible,#adc input:focus-visible{outline:3px solid #F5C77E;outline-offset:2px}';

  var escolha = lerEscolha();
  var raiz;

  function ao(id, fn) { raiz.querySelector(id).addEventListener('click', fn); }

  function desenhar(preferencias) {
    if (preferencias) {
      raiz.innerHTML = '<section class="cx" role="dialog" aria-label="Preferências de cookies"><p>Os cookies essenciais ficam sempre ativos. Escolha os opcionais:</p>'
        + '<label><input type="checkbox" id="adc-a"><span>Analytics: medição de uso das páginas</span></label>'
        + '<label><input type="checkbox" id="adc-m"><span>Publicidade: medir e melhorar campanhas de anúncios</span></label>'
        + '<div class="ln"><button type="button" class="ok" id="adc-s">Salvar escolha</button></div></section>';
      var a = raiz.querySelector('#adc-a');
      var m = raiz.querySelector('#adc-m');
      a.checked = !!(escolha && escolha.analytics);
      m.checked = !!(escolha && escolha.marketing);
      ao('#adc-s', function () { salvar(a.checked, m.checked); });
      a.focus();
    } else if (!escolha) {
      raiz.innerHTML = '<section class="cx" role="dialog" aria-label="Consentimento de cookies"><p>Usamos cookies opcionais para medir as visitas e melhorar os anúncios. Eles só são ativados se você aceitar. <a href="https://antidotodigital.com.br/privacidade" target="_blank" rel="noopener">Política de Privacidade</a></p>'
        + '<div class="ln"><button type="button" class="ok" id="adc-y">Aceitar cookies</button><button type="button" id="adc-n">Recusar</button><button type="button" id="adc-p">Personalizar</button></div></section>';
      ao('#adc-y', function () { salvar(true, true); });
      ao('#adc-n', function () { salvar(false, false); });
      ao('#adc-p', function () { desenhar(true); });
    } else {
      raiz.innerHTML = '<button type="button" class="pf" id="adc-r">Preferências de cookies</button>';
      ao('#adc-r', function () { desenhar(true); });
    }
  }

  function host(link) {
    try { return new URL(link.href).hostname.toLowerCase(); } catch (e) { return ''; }
  }

  // Só o dataLayer (GTM): o track.js já manda ao Tracking Hub o whatsapp_click e,
  // para o convite do grupo, o outbound_click. Repetir aqui contaria em dobro.
  document.addEventListener('click', function (e) {
    var link = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!link) return;
    var h = host(link);
    var evento = h === 'chat.whatsapp.com' ? 'community_click'
      : (h === 'wa.me' || h === 'api.whatsapp.com' || h === 'web.whatsapp.com') ? 'whatsapp_click' : null;
    if (evento) window.dataLayer.push({ event: evento, cta_location: link.getAttribute('data-cta') || 'landing_page' });
  }, true);

  // Chegou à seção de preços (uma vez por carregamento). O Tracking Hub não
  // recebe isso de outra fonte, então vai para os dois.
  var oferta = document.getElementById('caminhos');
  if (oferta && 'IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (itens) {
      if (!itens.some(function (i) { return i.isIntersecting; })) return;
      obs.disconnect();
      // Zera a posição: o GTM guarda o valor do último botão clicado.
      window.dataLayer.push({ event: 'offer_view', cta_location: undefined });
      if (window.ade) window.ade('track', 'offer_view', {});
    }, { rootMargin: '0px 0px -40% 0px' });
    obs.observe(oferta);
  }

  consentimentoGoogle(false, false, 'default');
  if (escolha) aplicar(escolha);

  var estilo = document.createElement('style');
  estilo.textContent = CSS;
  document.head.appendChild(estilo);
  raiz = document.createElement('div');
  raiz.id = 'adc';
  document.body.appendChild(raiz);
  desenhar(false);
})();
