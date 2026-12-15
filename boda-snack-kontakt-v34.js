/* BODA 3.4 – explicit toggle in both directions, local contact only. */
(() => {
  'use strict';
  const panel=document.getElementById('boda-kontakt-vor-ort');
  const form=document.getElementById('boda-general-contact');
  if(!panel||!form)return;
  const summary=panel.querySelector('summary');
  const select=form.elements.namedItem('Anliegen');
  const menus=[...document.querySelectorAll('.boda-contact-menu')];
  function setOpen(details, open){details.open=open;}
  // Cancel native default for this click, so there is exactly one toggle.
  for(const details of [panel,...menus]){
    const trigger=details.querySelector('summary');
    trigger.addEventListener('click',e=>{
      e.preventDefault();
      setOpen(details,!details.open);
    });
    details.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&details.open){e.preventDefault();setOpen(details,false);trigger.focus({preventScroll:true});}
    });
  }
  for(const menu of menus){
    menu.querySelector('[data-boda-menu-close]').addEventListener('click',()=>{
      setOpen(menu,false);menu.querySelector('summary').focus({preventScroll:true});
    });
  }
  function openContact(category){
    setOpen(panel,true);
    if(category && Array.from(select.options).some(option=>option.value===category)){
      select.value=category;
      select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    for(const menu of menus)setOpen(menu,false);
    requestAnimationFrame(()=>{
      if(!panel.open)return;
      panel.scrollIntoView({block:'start',behavior:'auto'});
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
    setOpen(panel,false);summary.focus({preventScroll:true});summary.scrollIntoView({block:'nearest'});
  });
  if(location.hash==='#boda-kontakt-vor-ort')openContact('');
  addEventListener('hashchange',()=>{if(location.hash==='#boda-kontakt-vor-ort')openContact('');});
})();
