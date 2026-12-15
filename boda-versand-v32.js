/* BODA Formularversand 3.7 – keine API-Schlüssel im Browser. */
(() => {
  'use strict';
  const endpoint = 'https://boda-formularversand.kontakt-bde.workers.dev/';
  const sitekey = '0x4AAAAAAGw83w0BUhkhuFc4';
  const categories = Object.freeze({allgemein:'kontakt',angebot:'vertrieb',kooperation:'kooperation',service:'service',snackbox:'snackbox',bewerbung:'bewerbung'});
  let loader;
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (loader) return loader;
    loader = new Promise((resolve,reject) => {
      const s = document.createElement('script');
      s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async=true;
      const timer=setTimeout(()=>{s.remove();reject(new Error('Sicherheitsdienst nicht erreichbar. Bitte prüfen Sie Ihre Verbindung oder kontaktieren Sie uns direkt per E-Mail.'));},12000);
      s.onload=()=>{if(window.turnstile) window.turnstile.ready(()=>{clearTimeout(timer);resolve(window.turnstile);}); else {clearTimeout(timer);s.remove();reject(new Error('Sicherheitsdienst nicht verfügbar.'));}};
      s.onerror=()=>{clearTimeout(timer);s.remove();reject(new Error('Sicherheitsdienst konnte nicht geladen werden.'));};
      document.head.append(s);
    }).catch(e=>{loader=null;throw e;});
    return loader;
  }
  // Prepare near the viewport, before the visitor starts typing. No form data is sent yet.
  const prepared = new WeakMap();
  const near = new WeakSet();
  const completed = new WeakSet();
  const inFlight = new WeakSet();
  function dispose(form, state) {
    if (!state || state.closed) return;
    state.closed=true;
    clearTimeout(state.expiryTimer);
    if (prepared.get(form)===state) prepared.delete(form);
    if(state.ts && state.widget!==undefined) try {state.ts.remove(state.widget);} catch (_) {}
    state.challenge?.remove();
  }
  function prepare(form) {
    const existing=prepared.get(form);
    if(existing && !existing.closed) return existing;
    const state={closed:false,token:null,created:0};
    prepared.set(form,state);
    state.promise=(async()=>{
      state.ts=await loadTurnstile();
      if(state.closed) throw new Error('Sicherheitsprüfung wurde beendet.');
      const challenge=state.challenge=document.createElement('div');
      challenge.style.cssText='width:100%;max-width:100%;grid-column:1/-1;flex-basis:100%;margin:12px 0;';
      const submit=form.querySelector('[type=submit]');
      if(submit&&submit.parentElement) submit.before(challenge); else form.append(challenge);
      return await new Promise((resolve,reject)=>{
        let settled=false;
        const finish=(fn,value)=>{if(settled)return;settled=true;clearTimeout(timer);fn(value);};
        const fail=msg=>{finish(reject,new Error(msg));};
        const timer=setTimeout(()=>fail('Sicherheitsprüfung dauert zu lange. Bitte erneut versuchen oder direkt per E-Mail Kontakt aufnehmen.'),60000);
        try {
          state.widget=state.ts.render(challenge,{sitekey,action:'boda_formular',size:'flexible',appearance:'interaction-only',execution:'render',language:'de','response-field':false,retry:'auto','refresh-expired':'never','refresh-timeout':'never',
            callback:t=>{
              if(settled||state.closed)return;
              state.token=t;state.created=Date.now();
              state.expiryTimer=setTimeout(()=>{dispose(form,state);if(near.has(form)&&!document.hidden)warm(form);},240000);
              finish(resolve,t);
            },
            'error-callback':()=>true,
            'expired-callback':()=>{if(settled){dispose(form,state);if(near.has(form)&&!document.hidden)warm(form);}else fail('Sicherheitsprüfung abgelaufen. Bitte erneut versuchen.');},
            'timeout-callback':()=>fail('Sicherheitsprüfung hat zu lange gedauert. Bitte erneut versuchen.')
          });
        }catch(e){finish(reject,e);}
      });
    })().catch(e=>{dispose(form,state);throw e;});
    // Background errors are handled on submit; never report success early.
    state.promise.catch(()=>{});
    return state;
  }
  function warm(form) {
    if (!['https://boda-snacks.de','https://www.boda-snacks.de'].includes(location.origin)) return;
    if (completed.has(form)||inFlight.has(form)||form.getAttribute('aria-busy')==='true'||!form.getClientRects().length) return;
    prepare(form);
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
    let state;
    inFlight.add(form);
    try {
      state=prepare(form);
      if(!state.token) notify('Sicherheitsprüfung läuft …');
      let token=await state.promise;
      if(state.closed || Date.now()-state.created>=240000){
        dispose(form,state);state=prepare(form);
        notify('Sicherheitsprüfung wird erneuert …');
        token=await state.promise;
      }
      notify('Anfrage wird übermittelt … Bitte nicht doppelt senden.');
      onAttempt?.();
      let res, result;
      try {
        res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,email,message,category,token,privacy:true}),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(45000)});
        result=await res.json();
      } catch (_) { const e=new Error('Versandstatus unbekannt. Bitte nicht erneut absenden; kontaktieren Sie BODA direkt.'); e.uncertain=true;throw e; }
      if(!res.ok||result.success!==true){
        const e=new Error(result.message||'Anfrage konnte nicht bestätigt werden.');
        if(res.status>=500&&res.status!==503)e.uncertain=true;
        throw e;
      }
      return result;
    } finally { inFlight.delete(form); dispose(form,state); }
  }
  window.BodaVersand=Object.freeze({send});
  function setup() {
    const forms = [...document.querySelectorAll('form[data-boda-versand]')];
    const observer = typeof IntersectionObserver==='function' ? new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){near.add(entry.target);warm(entry.target);}else near.delete(entry.target);}}, {rootMargin:'500px 0px'}) : null;
    for (const form of forms) {
      if(observer)observer.observe(form);else warm(form);
      for (const event of ['focusin','input','change']) {
        form.addEventListener(event,e=>{if(e.target.matches('input:not([type=hidden]),textarea,select'))warm(form);});
      }
      if(form.dataset.bodaVersand==='shop')continue;
      let busy=false, locked=false;
      const submit=form.querySelector('[type=submit]');
      if(!submit)continue;
      const status=form.querySelector('#boda-contact-status')||document.createElement('p');
      status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('tabindex','-1');status.hidden=true;
      status.style.cssText='width:100%;grid-column:1/-1;flex-basis:100%;margin:12px 0;line-height:1.5;overflow-wrap:anywhere;box-sizing:border-box;';submit.before(status);
      const notify=(msg,kind='progress')=>{status.hidden=false;status.textContent=msg;status.style.cssText+=';display:block;padding:14px 16px;border:1px solid '+(kind==='error'?'#a21b1b':kind==='success'?'#287342':'#b8b8b8')+';border-radius:8px;background:'+(kind==='error'?'#fff1f1':kind==='success'?'#eaf6ed':'#f4f4f4')+';color:#171717;font-weight:600;';};
      const reveal=()=>{status.focus({preventScroll:true});status.scrollIntoView({block:'nearest',behavior:'auto'});};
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
          locked=true;completed.add(form);observer?.unobserve(form);
          const thanks='Vielen Dank für Ihre Anfrage! Wir bearbeiten Ihr Anliegen schnellstmöglich und melden uns bei Ihnen.';
          const detail=result.confirmation===true?' Eine automatische Eingangsbestätigung wurde zum Versand angenommen. Bitte prüfen Sie auch Ihren Spamordner.':result.confirmationPending===true?' Die Eingangsbestätigung wird separat versendet.':result.confirmation===false?' Der Versand der automatischen Eingangsbestätigung konnte nicht bestätigt werden. Bitte senden Sie Ihre Anfrage nicht erneut.':' Der Status der automatischen Eingangsbestätigung ist unbekannt. Bitte senden Sie Ihre Anfrage nicht erneut.';
          notify(thanks+detail,'success');submit.textContent='Anfrage übermittelt ✓';reveal();
          // Stay on the current page; no redirect can hide the confirmation.
        } catch(e) { locked=!!e.uncertain; notify(e.message+(locked&&!e.message.includes('nicht erneut')?' Bitte nicht erneut absenden.':''),'error');reveal(); }
        finally {busy=false;submit.disabled=locked;form.removeAttribute('aria-busy');}
      });
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
