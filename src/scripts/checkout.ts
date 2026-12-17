type Order = {plan:string; order:string; checkout:string};
type Progress = {status:string; total:number; bookings:{start:string;uid:string|null}[]; calLink?:string; rejected?:boolean; calendarStatus?:string};

export function startCheckout(pay:HTMLButtonElement, selected:()=>HTMLInputElement, status:HTMLElement, update:()=>void, key:string) {
  const lang=document.documentElement.lang;
  const tr=(ru:string,en:string)=>lang==='ru'?ru:en;
  const dialog=document.querySelector<HTMLDialogElement>('[data-flow]')!;
  const title=document.getElementById('flow-title')!;
  const message=document.getElementById('message')!;
  const pending=document.getElementById('pending')!;
  const continueOrder=document.querySelector<HTMLButtonElement>('#continue-order')!;
  const resume=document.querySelector<HTMLAnchorElement>('#resume')!;
  const leave=document.querySelector<HTMLButtonElement>('#leave')!;
  const check=document.querySelector<HTMLButtonElement>('#check')!;
  const schedule=document.getElementById('schedule')!;
  const calendar=document.getElementById('calendar')!;
  const list=document.getElementById('bookings')!;
  const day=new Intl.DateTimeFormat(lang,{weekday:'short',day:'numeric',month:'short'});
  const hour=new Intl.DateTimeFormat(lang,{hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
  let active:Order|null=null;
  let busy=false, paid=false, timer=0;
  const storage=key+'-active';
  const attemptKey=key+'-attempt';
  const restore=():Order|null=>JSON.parse(localStorage.getItem(storage)||'null');
  function forgetOrder() {
    if (restore()?.order !== active?.order) return;
    localStorage.removeItem(storage);
    localStorage.removeItem(attemptKey);
  }
  dialog.oncancel=e=>e.preventDefault();

  function lock(){
    pay.disabled=true;
    document.querySelectorAll<HTMLInputElement>('input[name=plan]').forEach(input=>input.disabled=true);
    title.textContent=tr('Ожидаем оплату','Waiting for payment');
    message.textContent=tr('Завершите оплату в окне Flitt. Статус обновится автоматически.','Finish payment in Flitt. The status will update automatically.');
    list.replaceChildren();
    schedule.hidden=leave.hidden=check.hidden=pending.hidden=true;
    if(!dialog.open) dialog.showModal();
    document.body.classList.add('overflow-hidden');
    if(active){
      if(new URL(active.checkout).origin==='https://pay.flitt.com') resume.href=active.checkout;
      pending.hidden=leave.hidden=check.hidden=false;
      leave.textContent=tr('Закрыть и продолжить позже','Close and resume later');
    }
  }
  function close(){
    clearTimeout(timer);
    calendar.replaceChildren();
    dialog.close();
    document.body.classList.remove('overflow-hidden');
    pay.hidden=pay.disabled=Boolean(active);
    continueOrder.hidden=!active;
    document.querySelectorAll<HTMLInputElement>('input[name=plan]').forEach(input=>input.disabled=Boolean(active));
    if(active) status.textContent=tr('Заказ сохранён. Нажмите, чтобы продолжить.','Order saved. Click to resume.');
    else update();
  }
  leave.onclick=()=>{if(!busy) close()};
  async function api(body:object){
    const res=await fetch('/buy/flitt',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({...body,lang}),signal:AbortSignal.timeout(32000)});
    if(!res.ok) throw new Error(String(res.status));
    return res.json();
  }
  function showBookings(progress:Progress){
    paid=true;
    pending.hidden=true;
    const confirmed=progress.bookings.filter(row=>row.uid);
    const complete=confirmed.length===progress.total;
    title.textContent=complete?tr('Все уроки записаны','All lessons booked'):tr('Запись на уроки','Schedule your lessons');
    message.textContent=tr('Тестовая оплата подтверждена. Записано','Test payment approved. Booked')+' '+confirmed.length+' / '+progress.total;
    list.replaceChildren();
    for(const row of confirmed){
      const item=document.createElement('li');
      const start=new Date(row.start);
      item.textContent='✓ '+day.format(start)+' · '+hour.format(start);
      list.append(item);
    }
    leave.hidden=false;
    check.hidden=complete;
    schedule.hidden=true;
    if(complete){
      forgetOrder();
      active=null;
      leave.textContent=tr('Готово','Done');
      return;
    }
    if(confirmed.length<progress.bookings.length){
      message.textContent=tr('Запись проверяется. Проверьте приглашение в почте перед повторной попыткой.','Booking pending. Check your email for an invitation before trying again.');
      return;
    }
    if (!progress.calLink) {
      if (progress.calendarStatus === 'notConfigured') {
        message.textContent=tr('Оплата подтверждена. Календарь пока не настроен.','Payment approved. The calendar is not configured yet.');
      } else {
        message.textContent=tr('Cal.com готовит или проверяет запись…','Cal.com is preparing or verifying your booking…');
        timer=window.setTimeout(()=>refresh(),5000);
      }
      return;
    }
    if (progress.rejected) {
      message.textContent+=tr('. Предыдущая запись не подтверждена. Проверьте календарь и приглашение в почте.',
        '. Previous booking could not be verified. Check the calendar and your email invitation.');
    }
    check.hidden=true;
    schedule.hidden=false;
    const mount=document.createElement('div');
    calendar.replaceChildren(mount);
    document.dispatchEvent(new CustomEvent('open-paid-calendar',{detail:{element:mount,calLink:progress.calLink}}));
  }
  document.addEventListener('calendar-unavailable',()=>{
    if(!paid || !dialog.open) return;
    schedule.hidden=true;
    check.hidden=false;
    message.textContent=tr('Не удалось загрузить Cal.com. Повторите проверку.','Unable to load Cal.com. Please retry.');
  });
  document.addEventListener('paid-lesson-booked',event=>{
    if(!active || busy || !paid || schedule.hidden || !dialog.open) return;
    const uid=(event as CustomEvent<string>).detail;
    if(!uid) return;
    localStorage.setItem(storage+active.order,uid);
    calendar.replaceChildren();
    schedule.hidden=true;
    message.textContent=tr('Проверяем запись в Cal.com…','Checking your Cal.com booking…');
    refresh();
  });
  async function refresh(){
    if(!active||busy||!dialog.open) return;
    clearTimeout(timer);
    busy=check.disabled=leave.disabled=true;
    const {plan,order}=active;
    const bookingUid=localStorage.getItem(storage+order) || undefined;
    try{
      const result:Progress=await api({plan,order,bookingUid});
      if(result.status==='approved'){
        if (bookingUid && (result.rejected || result.bookings.some(booking => booking.uid === bookingUid))) {
          localStorage.removeItem(storage+order);
        }
        showBookings(result);
      }else if(['declined','expired','reversed'].includes(result.status)){
        forgetOrder();
        active=null;
        close();
        status.textContent=tr('Оплата не прошла. Можно выбрать другой тариф или повторить оплату.','Payment unsuccessful. Choose a different plan or try again.');
      }else if(!paid){
        message.textContent=tr('Завершите оплату в окне Flitt. Проверяем статус автоматически.','Complete payment in Flitt. Checking automatically.');
        timer=window.setTimeout(()=>refresh(),5000);
      }
    }catch{
      schedule.hidden=true;
      check.hidden=false;
      message.textContent=tr('Не удалось обновить заказ. Проверьте статус ещё раз.','Unable to refresh your order. Check the status again.');
    }finally{
      busy=check.disabled=leave.disabled=false;
    }
  }
  check.onclick=()=>refresh();
  function resumeOrder(){
    clearTimeout(timer);
    active=restore();
    if(!active) return false;
    const saved=Array.from(document.querySelectorAll<HTMLInputElement>('input[name=plan]')).find(el=>el.value===active?.plan);
    if(saved) {saved.checked=true; update();}
    paid=false;
    lock();
    refresh();
    return true;
  }
  continueOrder.onclick=()=>{if(!resumeOrder()) close()};
  pay.onclick=async()=>{
    if(pay.disabled||resumeOrder()) return;
    if (!navigator.locks) {
      status.textContent=tr('Обновите браузер, чтобы безопасно открыть оплату.','Update your browser to open checkout safely.');
      return;
    }
    const plan=selected().value;
    const tab=window.open('about:blank','_blank');
    if(tab) tab.opener=null;
    lock();
    message.textContent=tr('Открываем Flitt…','Opening Flitt…');
    try{
      await navigator.locks.request(storage, async () => {
        active=restore();
        if (!active) {
          const saved=JSON.parse(localStorage.getItem(attemptKey) || 'null') as {plan:string; attempt:string} | null;
          const draft=saved ?? {plan,attempt:crypto.randomUUID().replaceAll('-','')};
          localStorage.setItem(attemptKey,JSON.stringify(draft));
          const result=await api(draft);
          active={plan:draft.plan,order:result.order,checkout:result.checkout};
          localStorage.setItem(storage,JSON.stringify(active));
        } else {
          tab?.close();
          return;
        }
        if(tab && !tab.closed) tab.location.replace(active.checkout);
      });
      resumeOrder();
    }catch{
      tab?.close();
      active=null;
      close();
      status.textContent=tr('Не удалось открыть Flitt. Попробуйте ещё раз.','Could not open Flitt. Try again.');
    }
  };
  window.addEventListener('focus',()=>{if(!paid) refresh()});
  window.addEventListener('pageshow',()=>{
    const requested=new URLSearchParams(location.search).get('plan');
    const plan=restore()?.plan || requested || sessionStorage.getItem(key);
    const previous=Array.from(document.querySelectorAll<HTMLInputElement>('input[name=plan]')).find(el=>el.value===plan);
    if(previous) {
      previous.checked=true;
      sessionStorage.setItem(key,previous.value);
    }
    update();
    resumeOrder();
  });
}

const pay = document.querySelector<HTMLButtonElement>('#pay')!;
const status = document.getElementById('status')!;
const plans = Array.from(document.querySelectorAll<HTMLInputElement>('input[name=plan]'));
const selected = () => plans.find(input => input.checked)!;
const storageKey = 'flitt-test-order';
const isRussian = document.documentElement.lang === 'ru';

function updateOrderSummary() {
  const { title, count, price } = selected().dataset;
  const subtotal = Number(count) * Number(plans[0].dataset.price);
  const discount = subtotal - Number(price);

  document.getElementById('title')!.textContent = title!;
  document.getElementById('duration')!.textContent = count + ' × 60 ' + (isRussian ? 'мин' : 'min');
  document.getElementById('subtotal')!.textContent = '$' + subtotal;
  document.querySelector<HTMLElement>('[data-discount]')!.hidden = discount === 0;
  document.getElementById('discount')!.textContent = '−$' + discount;

  for (const id of ['price', 'pay-price']) {
    document.getElementById(id)!.textContent = '$' + price;
  }
  status.textContent = '';
}

for (const input of plans) {
  input.addEventListener('change', () => {
    sessionStorage.setItem(storageKey, input.value);
    updateOrderSummary();
  });
}

startCheckout(pay, selected, status, updateOrderSummary, storageKey);
