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
  const keys=['allgemein','angebot','kooperation','service','snackbox','buchhaltung','bewerbung'];
  const select=form.elements.namedItem('Anliegen');
  const notice=document.getElementById('boda-contact-sensitive');
  function update(){
    notice.hidden=!['buchhaltung','bewerbung'].includes(select.value);
    if(!notice.hidden) notice.textContent=select.value==='bewerbung'?'Bitte senden Sie hier nur eine erste Kontaktanfrage. Bewerbungsunterlagen können Sie direkt an bewerbung@boda-snacks.de senden.':'Bitte geben Sie hier keine Bankdaten, Zugangsdaten oder vertraulichen Rechnungsunterlagen ein.';
  }
  form.querySelector('fieldset').disabled=false;
  const key=new URLSearchParams(location.search).get('anliegen');
  if(keys.includes(key))select.value=key;
  select.addEventListener('change',update);update();
})();
