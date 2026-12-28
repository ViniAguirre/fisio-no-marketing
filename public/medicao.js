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

  // Janela no centro da tela. Aceitar e Recusar têm o mesmo tamanho e ficam lado a
  // lado: pela LGPD o aceite precisa ser livre, então recusar é tão fácil quanto.
  var CSS = '#adc,#adc *{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:normal;text-transform:none}'
    + 'html.adc-aberto{overflow:hidden;scrollbar-gutter:stable}'
    + '#adc dialog{position:fixed;inset:0;margin:auto;width:calc(100% - 32px);max-width:480px;height:fit-content;max-height:calc(100% - 32px);overflow:auto;background:#0F2240;color:#F1F6FB;border:1px solid rgba(241,246,251,.18);border-radius:18px;padding:28px 24px 22px;box-shadow:0 30px 80px rgba(0,0,0,.55)}'
    + '#adc dialog::backdrop{background:rgba(6,18,37,.78)}'
    + '#adc h2{margin:0 0 10px;font-size:21px;line-height:1.3;font-weight:600;color:#F1F6FB;outline:none}'
    + '#adc p{margin:0 0 20px;font-size:15px;line-height:1.55;color:#C9D5E4}#adc a{color:#5FD3EC;text-decoration:underline}'
    + '#adc .ln{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
    + '#adc label{display:flex;gap:12px;align-items:flex-start;font-size:15px;line-height:1.45;color:#F1F6FB;margin:0 0 16px;cursor:pointer}#adc input{width:20px;height:20px;margin:1px 0 0;accent-color:#00B4D8;flex-shrink:0}'
    + '#adc button{min-height:48px;border-radius:10px;padding:10px 12px;font-size:15px;font-weight:600;cursor:pointer;border:1px solid #F1F6FB;background:transparent;color:#F1F6FB}'
    + '#adc button.ok{background:#00B4D8;border-color:#00B4D8;color:#061225}'
    + '#adc button.tx{display:block;width:100%;min-height:44px;margin-top:8px;border-color:transparent;font-size:14px;font-weight:500;color:#C9D5E4;text-decoration:underline}'
    + '#adc button.pf{position:fixed;z-index:900;left:12px;bottom:12px;min-height:32px;padding:6px 12px;font-size:12px;border:1px solid rgba(249,250,251,.25);background:#0F2240;color:#AAB9CE;border-radius:999px;box-shadow:0 6px 18px rgba(31,41,55,.12)}'
    + '#adc button:focus-visible,#adc a:focus-visible,#adc input:focus-visible{outline:3px solid #F5C77E;outline-offset:2px}';

  var escolha = lerEscolha();
  var raiz;

  function ao(id, fn) { raiz.querySelector(id).addEventListener('click', fn); }

  // <dialog> nativo: prende o foco e deixa a página de trás inativa.
  function abrirJanela(titulo, conteudo) {
    raiz.innerHTML = '<dialog aria-labelledby="adc-t"><h2 id="adc-t" tabindex="-1" autofocus>' + titulo + '</h2>' + conteudo + '</dialog>';
    var janela = raiz.querySelector('dialog');
    // Esc fecha sem aceitar nada; sem escolha salva, a pergunta volta na próxima visita.
    janela.addEventListener('cancel', function (e) { e.preventDefault(); mostrarBotao(); });
    if (janela.showModal) janela.showModal(); else janela.setAttribute('open', '');
    document.documentElement.classList.add('adc-aberto');
  }

  function mostrarBotao() {
    document.documentElement.classList.remove('adc-aberto');
    raiz.innerHTML = '<button type="button" class="pf" id="adc-r">Preferências de cookies</button>';
    ao('#adc-r', function () { desenhar(true); });
  }

  function desenhar(preferencias) {
    if (preferencias) {
      abrirJanela('Preferências de cookies', '<p>Os cookies essenciais ficam sempre ativos. Escolha os opcionais:</p>'
        + '<label><input type="checkbox" id="adc-a"><span>Analytics: medição de uso das páginas</span></label>'
        + '<label><input type="checkbox" id="adc-m"><span>Publicidade: medir e melhorar campanhas de anúncios</span></label>'
        + '<button type="button" class="ok" id="adc-s" style="width:100%">Salvar escolha</button>');
      var a = raiz.querySelector('#adc-a');
      var m = raiz.querySelector('#adc-m');
      a.checked = !!(escolha && escolha.analytics);
      m.checked = !!(escolha && escolha.marketing);
      ao('#adc-s', function () { salvar(a.checked, m.checked); });
    } else if (!escolha) {
      abrirJanela('Podemos usar cookies?', '<p>Eles medem as visitas e ajudam a melhorar a página e os anúncios. Só são ativados se você aceitar. <a href="https://antidotodigital.com.br/privacidade" target="_blank" rel="noopener">Política de Privacidade</a></p>'
        + '<div class="ln"><button type="button" class="ok" id="adc-y">Aceitar</button><button type="button" id="adc-n">Recusar</button></div>'
        + '<button type="button" class="tx" id="adc-p">Personalizar</button>');
      ao('#adc-y', function () { salvar(true, true); });
      ao('#adc-n', function () { salvar(false, false); });
      ao('#adc-p', function () { desenhar(true); });
    } else {
      mostrarBotao();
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
