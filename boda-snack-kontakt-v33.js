/* BODA – Kontakt direkt auf der geöffneten Snackautomaten-Seite. */
(() => {
  'use strict';
  const panel=document.getElementById('boda-kontakt-vor-ort');
  const form=document.getElementById('boda-general-contact');
  if(!panel||!form)return;
  const summary=panel.querySelector('summary');
  const select=form.elements.namedItem('Anliegen');
  function openContact(category){
    panel.open=true;
    if(category && Array.from(select.options).some(option=>option.value===category)){
      select.value=category;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    for(const menu of document.querySelectorAll('.boda-contact-menu'))menu.open=false;
    requestAnimationFrame(()=>{
      const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
      panel.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'});
      summary.focus({preventScroll:true});
    });
  }
  for(const link of document.querySelectorAll('a[data-boda-local]')){
    link.addEventListener('click',e=>{
      if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();openContact(link.dataset.bodaLocal);
    });
  }
  panel.querySelector('[data-boda-close]').addEventListener('click',()=>{
    panel.open=false;summary.focus({preventScroll:true});summary.scrollIntoView({block:'nearest'});
  });
  if(location.hash==='#boda-kontakt-vor-ort')openContact('');
  addEventListener('hashchange',()=>{if(location.hash==='#boda-kontakt-vor-ort')openContact('');});
})();
