/* BODA Formularversand 3.0 – keine API-Schlüssel im Browser. */
(() => {
  'use strict';
  const endpoint = 'https://boda-formularversand.kontakt-bde.workers.dev/';
  const sitekey = '0x4AAAAAAGw83w0BUhkhuFc4';
  const categories = Object.freeze({allgemein:'kontakt',angebot:'vertrieb',kooperation:'kooperation',service:'service',snackbox:'snackbox',buchhaltung:'buchhaltung',bewerbung:'bewerbung'});
  let loader;
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (loader) return loader;
    loader = new Promise((resolve,reject) => {
      const s = document.createElement('script');
      s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async=true;
      const timer=setTimeout(()=>{s.remove();reject(new Error('Sicherheitsdienst nicht erreichbar.'));},20000);
      s.onload=()=>{clearTimeout(timer); if(window.turnstile) window.turnstile.ready(()=>resolve(window.turnstile)); else reject(new Error('Sicherheitsdienst nicht verfügbar.'));};
      s.onerror=()=>{clearTimeout(timer);s.remove();reject(new Error('Sicherheitsdienst konnte nicht geladen werden.'));};
      document.head.append(s);
    }).catch(e=>{loader=null;throw e;});
    return loader;
  }
  async function send(form, data, category, notify, onAttempt) {
    if (!['https://boda-snacks.de','https://www.boda-snacks.de'].includes(location.origin)) throw new Error('Versand nur auf boda-snacks.de möglich.');
    const honeypot=Array.from(form.elements).find(e=>['_honey','_honeypot'].includes(e.name));
    if(honeypot?.value) throw new Error('Sicherheitsprüfung fehlgeschlagen.');
    const controls=Array.from(form.elements);
    const privacy=controls.some(e=>e.type==='checkbox'&&e.required&&e.checked&&(!e.name||/datenschutz/i.test(e.name)));
    const name=String(data.get('name')||data.get('Name')||data.get('Ansprechpartner')||'').trim();
    const email=String(data.get('email')||data.get('E-Mail')||'').trim();
    const lines=['Anfragequelle: '+location.pathname];
    if(form.dataset.bodaSubject)lines.push('Anfrageart: '+form.dataset.bodaSubject);
    for (const [key,value] of data) {
      if(key.startsWith('_')||key==='cf-turnstile-response'||/datenschutz/i.test(key)||typeof value!=='string'||!value.trim()) continue;
      lines.push(key+': '+value);
    }
    const message=lines.join('\n\n');
    if(!name||name.length>150||email.length>254||!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)||!privacy||message.length>12000) throw new Error('Bitte Name, E-Mail, Datenschutz und Länge der Angaben prüfen.');
    let widget, ts, challenge;
    try {
      notify('Sicherheitsprüfung wird geladen …');
      ts=await loadTurnstile();
      challenge=document.createElement('div');challenge.style.cssText='width:100%;max-width:100%;grid-column:1/-1;flex-basis:100%;margin:12px 0;';
      const submit=form.querySelector('[type=submit]');
      if(submit&&submit.parentElement) submit.before(challenge); else form.append(challenge);
      const token=await new Promise((resolve,reject)=>{
        let settled=false;
        const finish=(fn,value)=>{if(settled)return;settled=true;clearTimeout(timer);fn(value);};
        const timer=setTimeout(()=>finish(reject,new Error('Sicherheitsprüfung abgelaufen. Bitte erneut absenden.')),120000);
        try {
          widget=ts.render(challenge,{sitekey,action:'boda_formular',size:'flexible',appearance:'interaction-only','response-field':false,callback:t=>finish(resolve,t),'error-callback':()=>finish(reject,new Error('Sicherheitsprüfung fehlgeschlagen. Bitte erneut versuchen.')),'expired-callback':()=>finish(reject,new Error('Sicherheitsprüfung abgelaufen.')),'timeout-callback':()=>finish(reject,new Error('Sicherheitsprüfung hat zu lange gedauert.'))});
        }catch(e){finish(reject,e);}
      });
      notify('Anfrage wird übermittelt … Bitte nicht doppelt senden.');
      onAttempt?.();
      let res, result;
      try {
        res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,email,message,category,token,privacy:true}),credentials:'omit',cache:'no-store',redirect:'error'});
        result=await res.json();
      } catch (_) { const e=new Error('Versandstatus unbekannt. Bitte nicht erneut absenden; kontaktieren Sie BODA direkt.'); e.uncertain=true;throw e; }
      if(!res.ok||result.success!==true){
        const e=new Error(result.message||'Anfrage konnte nicht bestätigt werden.');
        if(res.status>=500&&res.status!==503)e.uncertain=true;
        throw e;
      }
      return result;
    } finally { if(ts&&widget!==undefined)try{ts.remove(widget);}catch(_){} challenge?.remove(); }
  }
  window.BodaVersand=Object.freeze({send});
  function setup() {
    for (const form of document.querySelectorAll('form[data-boda-versand]')) {
      if(form.dataset.bodaVersand==='shop')continue;
      let busy=false, locked=false;
      const submit=form.querySelector('[type=submit]');
      if(!submit)continue;
      const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.hidden=true;status.style.cssText='width:100%;grid-column:1/-1;flex-basis:100%;margin:12px 0;line-height:1.5;overflow-wrap:anywhere;';submit.before(status);
      const notify=msg=>{status.hidden=false;status.textContent=msg;};
      submit.disabled=false;
      form.addEventListener('submit',async e=>{
        e.preventDefault();
        if(busy||locked||!form.reportValidity())return;
        const data=new FormData(form);
        const category=form.dataset.bodaVersand==='general'?categories[data.get('Anliegen')]:form.dataset.bodaVersand;
        if(!category){notify('Bitte wählen Sie ein Anliegen.');return;}
        busy=true;submit.disabled=true;form.setAttribute('aria-busy','true');
        try {
          const result=await send(form,data,category,notify);
          locked=true;
          if(result.confirmation){
            notify('Vielen Dank! Ihre Anfrage wurde zum Versand angenommen.');
            if(form.dataset.bodaThanks) location.assign(form.dataset.bodaThanks);
          } else notify('Ihre Anfrage wurde zum Versand angenommen. Die automatische Bestätigung konnte nicht versendet werden. Bitte nicht erneut absenden.');
        } catch(e) { locked=!!e.uncertain; notify(e.message+(locked?' Bitte nicht erneut absenden.':'')); }
        finally {busy=false;submit.disabled=locked;form.removeAttribute('aria-busy');}
      });
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
