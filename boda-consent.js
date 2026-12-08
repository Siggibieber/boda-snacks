/* =========================================================
   BODA SNACKS
   Zentrale Einwilligungssteuerung
   Version 2026-12-08

   Google Analytics 4 / Basic Consent Mode
   Automatisches Cookie-Banner
   Bestehende Einwilligungen bleiben erhalten.
   Hauptdomain und Kaffee-Subdomain bleiben getrennt.
========================================================= */

(() => {

  'use strict';

  if (window.BodaConsent) return;

  const GA = 'G-6RJ6RX8XWZ';
  const KEY = 'boda-consent-v2';
  const MAX_AGE = 180 * 86400000;

  const preview =
    location.protocol === 'file:' ||
    document.documentElement.dataset.preview === 'true';

  const production =
    location.protocol === 'https:' &&
    [
      'boda-snacks.de',
      'www.boda-snacks.de',
      'kaffee.boda-snacks.de'
    ].includes(location.hostname);

  let state = null;
  let configured = false;
  let scriptLoading = false;
  let expiryTimer = null;

  let panel;
  let settings;
  let accept;
  let decline;
  let close;
  let returnFocus = null;

  window['ga-disable-' + GA] = true;

  /* =====================================================
     EINWILLIGUNG AUSLESEN UND SPEICHERN
  ===================================================== */

  function normalize(value) {

    if (!value || typeof value !== 'object') {
      return null;
    }

    const at = Number.isFinite(value.at)
      ? value.at
      : value.timestamp;

    let analytics = value.analytics;

    if (analytics === 'accepted') analytics = true;
    if (analytics === 'declined') analytics = false;

    const age = Date.now() - at;

    if (
      typeof analytics !== 'boolean' ||
      !Number.isFinite(at) ||
      at <= 0 ||
      age < 0 ||
      age >= MAX_AGE
    ) {
      return null;
    }

    return {
      analytics,
      at,
      version: 3
    };

  }

  function read() {

    try {

      return normalize(
        JSON.parse(localStorage.getItem(KEY))
      );

    } catch (_) {

      return null;

    }

  }

  function persist(value) {

    try {

      localStorage.removeItem('bodaCookiesAccepted');

      if (value) {

        localStorage.setItem(
          KEY,
          JSON.stringify(value)
        );

      } else {

        localStorage.removeItem(KEY);

      }

    } catch (_) {

      // Bei gesperrtem Speicher gilt die Auswahl
      // nur auf der aktuellen Seite.

    }

  }

  function allowed() {

    return (
      !preview &&
      production &&
      !!normalize(state)?.analytics
    );

  }

  /* =====================================================
     DATENMINIMIERUNG
  ===================================================== */

  function cleanURL(raw) {

    if (!raw) return '';

    try {

      const url = new URL(raw, location.href);

      return /^https?:$/.test(url.protocol)
        ? url.origin + url.pathname
        : '';

    } catch (_) {

      return '';

    }

  }

  function queueTag() {

    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(arguments);

  }

  window.gtag = function () {

    if (
      allowed() &&
      !window['ga-disable-' + GA]
    ) {

      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push(arguments);

    }

  };

  /* =====================================================
     ANALYTICS-COOKIES ENTFERNEN
  ===================================================== */

  function eraseCookies() {

    const domains = [

      '',
      location.hostname,
      '.' + location.hostname,
      'boda-snacks.de',
      '.boda-snacks.de'

    ];

    document.cookie.split(';').forEach(cookie => {

      const name =
        cookie.split('=')[0].trim();

      if (/^(_ga(?:_|$)|_gid$|_gat)/.test(name)) {

        domains.forEach(domain => {

          document.cookie =

            name +
            '=; Max-Age=0;' +
            ' expires=Thu, 01 Jan 1970 00:00:00 GMT;' +
            ' path=/' +

            (domain
              ? '; domain=' + domain
              : '') +

            '; SameSite=Lax';

        });

      }

    });

  }

  /* =====================================================
     GOOGLE ANALYTICS DEAKTIVIEREN
  ===================================================== */

  function off() {

    window['ga-disable-' + GA] = true;

    eraseCookies();

    // Kein Reload:
    // Bereits eingegebene Formularangaben bleiben erhalten.

  }

  /* =====================================================
     GOOGLE ANALYTICS AKTIVIEREN
     Erst nach ausdrücklicher Einwilligung.
  ===================================================== */

  function on() {

    if (!allowed()) {

      off();
      return;

    }

    window['ga-disable-' + GA] = false;

    if (!configured) {

      configured = true;

      queueTag('consent', 'default', {

        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'

      });

      queueTag('consent', 'update', {

        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'

      });

      window.gtag('js', new Date());

      window.gtag('config', GA, {

        allow_google_signals: false,

        allow_ad_personalization_signals: false,

        cookie_domain: 'none',

        cookie_flags: 'SameSite=Lax;Secure',

        page_location: cleanURL(location.href),

        page_referrer: cleanURL(document.referrer),

        send_page_view: true

      });

    }

    if (
      !scriptLoading &&
      !document.getElementById('boda-analytics')
    ) {

      scriptLoading = true;

      const script =
        document.createElement('script');

      script.id = 'boda-analytics';

      script.async = true;

      script.src =

        'https://www.googletagmanager.com/gtag/js?id=' +

        encodeURIComponent(GA);

      script.onerror = () => {

        scriptLoading = false;

        script.remove();

      };

      document.head.appendChild(script);

    }

  }

  /* =====================================================
     ZENTRALES DESIGN
     Schwarz · Gold · Weiß
  ===================================================== */

  function installStyles() {

    if (
      document.getElementById('boda-consent-style')
    ) {
      return;
    }

    const style =
      document.createElement('style');

    style.id = 'boda-consent-style';

    style.textContent = `

      [data-boda-consent-panel][hidden] {
        display: none !important;
      }

      [data-boda-consent-panel] {

        position: fixed !important;

        bottom: 20px;
        left: 20px;

        z-index: 99999;

        box-sizing: border-box;

        width: min(460px, calc(100% - 40px));

        max-height: calc(100dvh - 40px);

        overflow: auto;

        overscroll-behavior: contain;

        padding: 26px;

        background: #ffffff;

        color: #151515;

        border: 1px solid #e6e2d9;

        border-top: 3px solid #b89b42;

        border-radius: 14px;

        box-shadow:
          0 12px 50px rgba(0,0,0,.15);

        font-family:
          Arial, Helvetica, sans-serif;

        text-align: left;

      }

      [data-boda-consent-panel] h2 {

        font-size: 21px;

        font-weight: 800;

        line-height: 1.25;

        letter-spacing: -.02em;

        color: #151515;

        margin: 0 0 14px;

      }

      [data-boda-consent-panel] p {

        font-size: 14px;

        line-height: 1.65;

        color: #595959;

        margin: 0 0 12px;

      }

      [data-boda-consent-panel] a {

        color: #80631a;

        text-decoration: underline;

        font-size: 13px;

      }

      .boda-consent-brand {

        color: #151515;

        font-size: 18px;

        font-weight: 900;

        letter-spacing: -.02em;

        margin-bottom: 15px;

      }

      .boda-consent-brand span {

        color: #b89b42;

      }

      [data-boda-consent-panel] .cookie-actions {

        display: grid;

        grid-template-columns:
          minmax(0, 1fr) minmax(0, 1fr);

        gap: 12px;

        margin-top: 20px;

      }

      [data-boda-consent-panel]
      .cookie-actions button {

        min-height: 48px;

        padding: 12px 10px;

        border: 1px solid #b89b42;

        border-radius: 8px;

        background: #f8f6f0;

        color: #151515;

        font: 700 14px Arial, sans-serif;

        cursor: pointer;

        box-shadow: none;

      }

      [data-boda-consent-panel]
      .cookie-actions button:hover {

        background: #eee5cf;

      }

      #cookie-close {

        margin-top: 15px;

        padding: 0;

        background: none;

        border: none;

        color: #595959;

        font: 13px Arial, sans-serif;

        text-decoration: underline;

        cursor: pointer;

      }

      #cookie-close[hidden] {

        display: none !important;

      }

      [data-boda-consent-panel]
      button:focus-visible,

      [data-boda-consent-settings]:focus-visible {

        outline: 3px solid #80631a;

        outline-offset: 3px;

      }

      [data-boda-consent-settings] {

        padding: 0;

        border: 0;

        background: none;

        color: inherit;

        font: inherit;

        text-decoration: underline;

        text-underline-offset: 4px;

        cursor: pointer;

      }

      [data-boda-consent-settings].floating {

        position: fixed;

        bottom: 10px;

        left: 10px;

        z-index: 9998;

        padding: 9px 13px;

        border: 1px solid #dddddd;

        border-radius: 7px;

        background: #ffffff;

        color: #595959;

        font: 12px Arial, sans-serif;

      }

      @media (max-width: 600px) {

        [data-boda-consent-panel] {

          bottom: 12px;

          left: 12px;

          width: calc(100% - 24px);

          max-height: calc(100dvh - 24px);

          padding: 21px;

        }

      }

    `;

    document.head.appendChild(style);

  }

  /* =====================================================
     AUTOMATISCHES COOKIE-BANNER

     Wird nur erstellt, wenn die HTML-Seite
     noch kein funktionsfähiges Banner enthält.
  ===================================================== */

  function createBanner() {

    const element =
      document.createElement('aside');

    element.id = 'cookie-panel';

    element.hidden = true;

    element.dataset.bodaConsentPanel = '';

    element.innerHTML = `

      <div class="boda-consent-brand">

        BODA <span>SNACKS</span>

      </div>

      <h2>Ihre Datenschutzeinstellungen</h2>

      <p>

        Mit Ihrer freiwilligen Einwilligung
        verwenden wir Google Analytics 4,
        um die Nutzung unserer Website
        statistisch auszuwerten und unser
        Angebot zu verbessern.

      </p>

      <p>

        Dabei können Nutzungsdaten
        und Online-Kennungen an Google
        übermittelt werden.

        Ohne Ihre Zustimmung bleibt
        Google Analytics ausgeschaltet.

      </p>

      <p>

        Sie können Ihre Entscheidung
        jederzeit über die Cookie-Einstellungen
        ändern oder widerrufen.

      </p>

      <p>

        <a href="/datenschutz.html">

          Weitere Informationen zum Datenschutz

        </a>

      </p>

      <div class="cookie-actions">

        <button id="cookie-decline"
                type="button">

          Ohne Analyse

        </button>

        <button id="cookie-accept"
                type="button">

          Analyse erlauben

        </button>

      </div>

      <button id="cookie-close"
              type="button"
              hidden>

        Schließen

      </button>

    `;

    document.body.appendChild(element);

    return element;

  }

  /* =====================================================
     COOKIE-EINSTELLUNGEN IM FOOTER
  ===================================================== */

  function createSettings() {

    const button =
      document.createElement('button');

    button.id = 'cookie-settings';

    button.type = 'button';

    button.dataset.bodaConsentSettings = '';

    button.textContent = 'Cookie-Einstellungen';

    const footer = document.querySelector(

      '.footer-legal, .footlinks, .footer-links, footer'

    );

    if (footer) {

      footer.appendChild(button);

    } else {

      button.classList.add('floating');

      document.body.appendChild(button);

    }

    return button;

  }

  /* =====================================================
     BANNER ANZEIGEN UND AUSBLENDEN
  ===================================================== */

  function show(visible, focus = false) {

    if (!panel) return;

    panel.hidden = !visible;

    panel.style.display =
      visible ? 'block' : 'none';

    panel.classList.toggle('open', visible);

    if (settings) {

      settings.setAttribute(
        'aria-expanded',
        String(visible)
      );

    }

    if (close) {

      close.hidden = !state;

    }

    if (visible && focus && decline) {

      decline.focus();

    }

  }

  /* =====================================================
     ABLAUF DER EINWILLIGUNG
  ===================================================== */

  function scheduleExpiry() {

    clearTimeout(expiryTimer);

    if (!state) return;

    expiryTimer = setTimeout(() => {

      if (!normalize(state)) {

        state = null;

        persist(null);

        show(true);

        apply();

      } else {

        scheduleExpiry();

      }

    }, Math.min(

      Math.max(

        1,

        state.at + MAX_AGE - Date.now()

      ),

      2147483647

    ));

  }

  function apply() {

    if (allowed()) {

      on();

    } else {

      off();

    }

    scheduleExpiry();

    window.dispatchEvent(

      new CustomEvent('boda:consent', {

        detail: {

          analytics: allowed()

        }

      })

    );

  }

  /* =====================================================
     EINWILLIGUNG ERTEILEN ODER WIDERRUFEN
  ===================================================== */

  function choose(analytics) {

    state = {

      analytics,

      at: Date.now(),

      version: 3

    };

    persist(state);

    show(false);

    apply();

    const target =
      returnFocus?.isConnected
        ? returnFocus
        : settings;

    target?.focus();

    returnFocus = null;

  }

  function open(event) {

    if (event) {

      event.preventDefault();

    }

    returnFocus =

      event?.currentTarget ||

      settings ||

      document.activeElement;

    show(true, true);

  }

  /* =====================================================
     BESTEHENDE BODA-SCHNITTSTELLE
     Hotelshop- und Standortformular bleiben kompatibel.
  ===================================================== */

  window.BodaConsent = Object.freeze({

    hasAnalyticsConsent: allowed,

    open,

    track(name, params) {

      if (!allowed()) return false;

      const supported = [

        'form_submit_attempt',

        'form_success_redirect'

      ];

      if (!supported.includes(name)) {

        return false;

      }

      window.gtag('event', name, {

        form_id:

          params?.form_id === 'hotelshop'

            ? 'hotelshop'

            : 'standort'

      });

      return true;

    }

  });

  /* =====================================================
     INITIALISIERUNG
  ===================================================== */

  function init() {

    installStyles();

    panel = document.querySelector(

      '#cookie-panel, ' +

      '#boda-cookie-panel, ' +

      '#cookie-banner, ' +

      '#cookieBanner, ' +

      '#cookie, #consent'

    );

    accept = panel?.querySelector(

      '#cookie-accept, ' +

      '#boda-cookie-accept, ' +

      '#cookieAccept, ' +

      '#cookie-yes, ' +

      '#yes-analytics'

    );

    decline = panel?.querySelector(

      '#cookie-decline, ' +

      '#boda-cookie-decline, ' +

      '#cookieDecline, ' +

      '#cookie-no, ' +

      '#no-analytics'

    );

    /* Neues Banner auf Seiten ohne eigenes Banner */

    if (!panel || !accept || !decline) {

      if (panel) {

        panel.remove();

      }

      panel = createBanner();

      accept =
        panel.querySelector('#cookie-accept');

      decline =
        panel.querySelector('#cookie-decline');

    }

    /* Vorhandene Cookie-Einstellungen übernehmen */

    settings = document.querySelector(

      '#cookie-settings, ' +

      '#boda-cookie-settings, ' +

      '#cookieSettings, ' +

      '#cookieSettingsButton, ' +

      '#privacy-settings'

    );

    if (!settings) {

      settings = createSettings();

    }

    close =
      panel.querySelector('#cookie-close');

    panel.dataset.bodaConsentPanel = '';

    panel.setAttribute('role', 'dialog');

    panel.setAttribute(

      'aria-label',

      'Datenschutzeinstellungen'

    );

    panel.setAttribute('aria-modal', 'false');

    settings.hidden = false;

    settings.dataset.bodaConsentSettings = '';

    settings.setAttribute(

      'aria-controls',

      panel.id

    );

    settings.addEventListener('click', open);

    accept.addEventListener(

      'click',

      () => choose(true)

    );

    decline.addEventListener(

      'click',

      () => choose(false)

    );

    if (close) {

      close.addEventListener('click', () => {

        if (!state) return;

        show(false);

        (returnFocus || settings)?.focus();

        returnFocus = null;

      });

    }

    panel.addEventListener('keydown', event => {

      if (event.key === 'Escape' && state) {

        show(false);

        (returnFocus || settings)?.focus();

        returnFocus = null;

      }

    });

    /* Bestehende Einwilligungen übernehmen */

    let old = null;

    try {

      old = JSON.parse(

        localStorage.getItem(KEY)

      );

    } catch (_) {}

    state = normalize(old);

    if (old?.version !== 3) {

      eraseCookies();

    }

    persist(state);

    show(!state);

    apply();

    /* Änderungen in anderen Tabs übernehmen */

    window.addEventListener('storage', event => {

      if (

        event.key === KEY ||

        event.key === null

      ) {

        state = read();

        show(!state);

        apply();

      }

    });

    /* Zurück-Navigation im Browser */

    window.addEventListener('pageshow', event => {

      if (event.persisted) {

        state = read();

        show(!state);

        apply();

      }

    });

    /* Einwilligung bei Rückkehr zum Tab überprüfen */

    document.addEventListener(

      'visibilitychange',

      () => {

        if (

          !document.hidden &&

          state &&

          !normalize(state)

        ) {

          state = null;

          persist(null);

          show(true);

          apply();

        }

      }

    );

  }

  if (document.readyState === 'loading') {

    document.addEventListener(

      'DOMContentLoaded',

      init,

      { once: true }

    );

  } else {

    init();

  }

})();
