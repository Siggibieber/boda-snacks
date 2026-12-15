/* BODA Kontakt – feste Empfängerliste. Keine Speicherung, kein Tracking. */
(() => {
  'use strict';
  const menus = Array.from(document.querySelectorAll('.boda-contact-menu'));
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (menu.open) for (const other of menus) if (other !== menu) other.open = false;
    });
    menu.addEventListener('keydown', e => {
      if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    });
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
  }
  document.addEventListener('click', e => { for (const menu of menus) if (!menu.contains(e.target)) menu.open = false; });
  const form = document.getElementById('boda-general-contact');
  if (!form) return;
  const routes = Object.freeze({
    allgemein: ['kontakt','Allgemeine Anfrage'],
    angebot: ['vertrieb','Mitarbeiterverpflegung & Angebote'],
    kooperation: ['vertrieb','Kooperationen & Partnerschaften'],
    service: ['service','Service, Befüllung & technische Störungen'],
    snackbox: ['vertrieb','Snackboxen & Bestellungen'],
    buchhaltung: ['buchhaltung','Rechnungen & Buchhaltung'],
    bewerbung: ['bewerbung','Karriere & Bewerbungen']
  });
  const select = form.elements.namedItem('Anliegen');
  const fieldset = form.querySelector('fieldset');
  const status = document.getElementById('boda-contact-status');
  const notice = document.getElementById('boda-contact-sensitive');
  const subject = form.elements.namedItem('_subject');
  const button = form.querySelector('[type=submit]');
  let busy = false, timeout;
  function update() {
    const route = Object.hasOwn(routes,select.value) ? routes[select.value] : null;
    if (route) {
      form.action = 'https://formsubmit.co/' + route[0] + '@boda-snacks.de';
      subject.value = 'BODA Kontakt – ' + route[1];
    } else { form.removeAttribute('action'); subject.value = ''; }
    notice.hidden = !['buchhaltung','bewerbung'].includes(select.value);
    if (!notice.hidden) notice.textContent = select.value === 'bewerbung' ? 'Bitte senden Sie hier nur eine erste Kontaktanfrage. Bewerbungsunterlagen können Sie direkt an bewerbung@boda-snacks.de senden.' : 'Bitte geben Sie hier keine Bankdaten, Zugangsdaten oder vertraulichen Rechnungsunterlagen ein.';
    return route;
  }
  function reset() { clearTimeout(timeout); busy = false; button.disabled = false; button.textContent = 'Nachricht senden →'; form.removeAttribute('aria-busy'); }
  fieldset.disabled = false;
  select.addEventListener('change', update);
  function preset() {
    const key = new URLSearchParams(location.search).get('anliegen');
    if (key && Object.hasOwn(routes,key)) { select.value = key; update(); }
  }
  preset(); update();
  form.addEventListener('submit', e => {
    if (busy) { e.preventDefault(); return; }
    if (!update() || !form.reportValidity()) { e.preventDefault(); return; }
    if (location.protocol === 'file:') { e.preventDefault(); status.hidden = false; status.textContent = 'Lokale Vorschau – kein Versand. Bitte verwenden Sie die veröffentlichte Website oder den direkten E-Mail-Kontakt.'; return; }
    if (form.elements.namedItem('_honey').value) { e.preventDefault(); return; }
    busy = true; button.disabled = true; button.textContent = 'Weiter zur Sicherheitsprüfung …';
    form.setAttribute('aria-busy','true'); status.hidden = false;
    status.textContent = 'Ihre Nachricht wird an den Formulardienst übergeben. Schließen Sie gegebenenfalls die Sicherheitsprüfung ab. Eine Zustellung ist damit noch nicht bestätigt.';
    timeout = setTimeout(() => { reset(); status.textContent = 'Keine Weiterleitung? Prüfen Sie Ihre Verbindung und nutzen Sie bei Bedarf den direkten E-Mail-Kontakt. Bitte vermeiden Sie doppelte Anfragen.'; }, 25000);
    // Native POST an die fest zugeordnete FormSubmit-Adresse; keine Erfolgsmeldung im Browser vor der Antwort des Dienstes.
  });
  window.addEventListener('pageshow', () => { reset(); status.hidden = true; update(); });
})();
