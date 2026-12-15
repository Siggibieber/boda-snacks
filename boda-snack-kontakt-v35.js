/* BODA 3.5: one independent header toggle; native details for the form. */
(() => {
  'use strict';
  const menus=[...document.querySelectorAll('.boda-snack-menu')];
  function setMenu(menu,open){
    menu.querySelector('.boda-snack-menu-toggle').setAttribute('aria-expanded',String(open));
    menu.querySelector('.boda-snack-menu-panel').hidden=!open;
  }
  function closeMenus(){for(const menu of menus)setMenu(menu,false);}
  for(const menu of menus){
    const trigger=menu.querySelector('.boda-snack-menu-toggle');
    trigger.addEventListener('click',()=>{
      const open=trigger.getAttribute('aria-expanded')!=='true';
      closeMenus();setMenu(menu,open);
    });
    menu.querySelector('[data-boda-menu-close]').addEventListener('click',()=>{setMenu(menu,false);trigger.focus({preventScroll:true});});
    menu.addEventListener('keydown',e=>{if(e.key==='Escape'&&trigger.getAttribute('aria-expanded')==='true'){e.preventDefault();e.stopPropagation();setMenu(menu,false);trigger.focus({preventScroll:true});}});
  }
  document.addEventListener('click',e=>{for(const menu of menus)if(!menu.contains(e.target))setMenu(menu,false);});
  const panel=document.getElementById('boda-kontakt-vor-ort');
  const form=document.getElementById('boda-general-contact');
  if(!panel||!form)return;
  const summary=panel.querySelector('summary');
  const select=form.elements.namedItem('Anliegen');
  function openContact(category){
    panel.open=true;
    if(category && Array.from(select.options).some(option=>option.value===category)){
      select.value=category;select.dispatchEvent(new Event('change',{bubbles:true}));
    }
    closeMenus();
    requestAnimationFrame(()=>{if(panel.open){panel.scrollIntoView({block:'start',behavior:'auto'});summary.focus({preventScroll:true});}});
  }
  for(const link of document.querySelectorAll('a[data-boda-local]')){
    link.addEventListener('click',e=>{if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();openContact(link.dataset.bodaLocal);});
  }
  panel.querySelector('[data-boda-close]').addEventListener('click',()=>{panel.open=false;summary.focus({preventScroll:true});summary.scrollIntoView({block:'nearest'});});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.open){e.preventDefault();panel.open=false;summary.focus({preventScroll:true});}});
  if(location.hash==='#boda-kontakt-vor-ort')openContact('');
  addEventListener('hashchange',()=>{if(location.hash==='#boda-kontakt-vor-ort')openContact('');});
  addEventListener('pageshow',closeMenus);
})();
