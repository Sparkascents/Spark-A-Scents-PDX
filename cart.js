(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const panel=$('cartPanel'), rows=$('cartRows'), key='spark-storefront-cart-v1';
  const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  const currentPrice = (style,size) => style==='Custom 8 oz' ? (CUSTOM_PRICE[parseInt(size,10)]||0)*100 :
    Math.round(Number((PRICING[style]?.variants.find(v=>v.label===size)?.price||'$0').slice(1))*100);
  let items=[], promo='';
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'{}');
    if(Array.isArray(saved.items)) items=saved.items.filter(i=>i&&typeof i.scent==='string'&&i.scent.trim()&&i.scent.length<=100&&
      typeof i.style==='string'&&typeof i.size==='string'&&Number.isInteger(i.qty)&&i.qty>=1&&i.qty<=99&&
      typeof i.details==='string'&&i.details.length<=800&&currentPrice(i.style,i.size)>0).slice(0,40).map(i=>({...i,cents:currentPrice(i.style,i.size)}));
    promo=saved.promo==='FREESHIP50'?'FREESHIP50':'';
  }catch{}
  $('promoCode').value=promo;
  const subtotal=()=>items.reduce((total,i)=>total+i.cents*i.qty,0);
  const shipping=()=>promo==='FREESHIP50'&&subtotal()>=5000?0:900;
  function persist(){try{localStorage.setItem(key,JSON.stringify({items,promo}));}catch{}render();}
  function orderText(){
    return ['Hello Spark A Scents PDX! I would like to request this order:','',
      ...items.map(i=>i.qty+' × '+i.scent+' | '+i.style+' | '+i.size+' | '+money(i.cents*i.qty)+(i.details?'\n  '+i.details:'')),
      '', 'Merchandise subtotal: '+money(subtotal()),'Estimated US shipping: '+money(shipping()),
      ...(promo&&shipping()===0?['Promo code: '+promo]:[]),'Estimated total before any applicable tax: '+money(subtotal()+shipping()),
      'Please confirm availability and send me a payment request. Thank you!'].join('\n');
  }
  function action(label, aria, fn, disabled=false){
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=label;btn.setAttribute('aria-label',aria);
    btn.onclick=fn;btn.disabled=disabled;return btn;
  }
  function render(){
    $('cartCount').textContent=items.reduce((n,i)=>n+i.qty,0);
    rows.replaceChildren();
    $('cartEmpty').hidden=items.length!==0;$('cartSummary').hidden=items.length===0;
    $('cartTotal').textContent=money(subtotal());$('cartShipping').textContent=money(shipping());$('cartGrand').textContent=money(subtotal()+shipping());
    $('promoStatus').textContent=promo?(subtotal()>=5000?'Free shipping applied.':'Add '+money(5000-subtotal())+' to qualify for free shipping.'):'';
    $('orderEmail').href='mailto:sparkascentspdx@gmail.com?subject='+encodeURIComponent('Spark A Scents PDX order request')+'&body='+encodeURIComponent(orderText());
    // Avoid creating extremely long mailto URLs; copying remains available.
    if($('orderEmail').href.length>6500){$('orderEmail').href='mailto:sparkascentspdx@gmail.com?subject=Spark%20A%20Scents%20PDX%20order%20request';$('orderEmail').textContent='Open email (copy order first)';}
    else $('orderEmail').textContent='Request checkout by email';
    for(const [index,i] of items.entries()){
      const row=document.createElement('li');row.className='cart-row';
      const heading=document.createElement('strong');heading.textContent=i.scent;
      const sub=document.createElement('small');sub.textContent=[i.style,i.size,money(i.cents)+' each'].join(' · ');
      row.append(heading,sub);
      if(i.details){const detail=document.createElement('small');detail.textContent=i.details;row.append(detail);}
      const controls=document.createElement('div');controls.className='cart-actions';
      const qty=document.createElement('span');qty.textContent='Qty '+i.qty;
      const price=document.createElement('strong');price.className='line-total';price.textContent=money(i.cents*i.qty);
      controls.append(action('−','Decrease quantity for '+i.scent,()=>{if(i.qty>1)i.qty--;else items.splice(index,1);persist();}),
        qty,action('+','Increase quantity for '+i.scent,()=>{i.qty++;persist();},i.qty>=99),
        action('Remove','Remove '+i.scent,()=>{items.splice(index,1);persist();}),price);
      row.append(controls);rows.append(row);
    }
  }
  function openCart(){render();if(!panel.open)panel.showModal();}
  function addItem(i){
    const same=items.find(x=>x.scent===i.scent&&x.style===i.style&&x.size===i.size&&x.details===i.details);
    if(same&&same.qty+i.qty>99){alert('Quantity limit reached for this item (99). Please reduce the quantity.');return false;}
    if(!same&&items.length>=40){alert('Your cart has reached 40 different items. Please request checkout before adding more.');return false;}
    if(same)same.qty+=i.qty;else items.push(i);
    persist();return true;
  }
  $('cartOpen').onclick=openCart;$('cartClose').onclick=()=>panel.close();
  $('cartContinue').onclick=()=>panel.close();
  $('applyPromo').onclick=()=>{
    const val=$('promoCode').value.trim().toUpperCase();
    if(val==='FREESHIP50'){promo=val;$('promoCode').value=promo;persist();}
    else {promo='';persist();if(val)$('promoStatus').textContent='That code is not recognized.';}
  };
  $('copyOrder').onclick=async()=>{
    try{await navigator.clipboard.writeText(orderText());$('copyStatus').textContent='Order details copied. Paste into an email or message to Spark A Scents PDX.';}
    catch{const t=document.createElement('textarea');t.value=orderText();t.setAttribute('aria-label','Order details to copy');t.readOnly=true;t.style.width='100%';t.rows=8;$('copyStatus').replaceChildren(t);t.focus();t.select();}
  };
  window.addSelectedToCart=()=>{
    if(!selectedType||!selectedVariant)return;
    const qty=$('productQty');if(!qty.reportValidity())return;
    const scent=$('modalTitle').textContent.trim(),style=selectedType,size=selectedVariant.label,cents=currentPrice(style,size);
    const details=selectedDetailsType?['Fragrance: '+($('scentPreference').value.trim()||'Please confirm'),$('colorPreference').value.trim()?'Color: '+$('colorPreference').value.trim():''].filter(Boolean).join('; '):'';
    if(!scent||!cents)return;
    if(addItem({scent,style,size,cents,qty:Number(qty.value),details})){closeModal();openCart();}
  };
  window.addCustomToCart=i=>{if(addItem(i)){closeCustom();openCart();}};
  $('productQty').addEventListener('input',updateSummary);
  document.querySelectorAll('.catalog-button').forEach(btn=>btn.addEventListener('click',()=>{
    const name=btn.dataset.name, type=btn.dataset.kind;
    openModal(name,type==='Wax Melts'?'Choose a pack and preferred fragrance. This design is shown as an example; shape, color and scent availability will be confirmed at checkout.':'Choose a preferred size, fragrance and color. Exact dimensions and availability will be confirmed before payment.','',type);
  }));
  document.querySelectorAll('[role="button"][tabindex="0"]').forEach(el=>el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click();}}));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();closeCustom();}});
  // Keep header anchors clear of the responsive sticky navigation.
  const header=document.querySelector('.store-header');
  if('ResizeObserver' in window)new ResizeObserver(()=>document.documentElement.style.setProperty('--header-space',(header.offsetHeight+12)+'px')).observe(header);
  const modals=[$('productModal'),$('customModal')];
  const opener=new Map();
  for(const modal of modals){
    const observer=new MutationObserver(()=>{
      const active=modal.classList.contains('open');
      if(active&&!opener.has(modal)){opener.set(modal,document.activeElement);modal.querySelector('.modal-close').focus();}
      if(!active&&opener.has(modal)){const prev=opener.get(modal);opener.delete(modal);if(!panel.open&&prev?.isConnected&&!modal.contains(prev))prev.focus();}
      document.body.classList.toggle('overlay-open',modals.some(m=>m.classList.contains('open'))||panel.open);
    });
    observer.observe(modal,{attributes:true,attributeFilter:['class']});
    modal.addEventListener('keydown',e=>{
      if(e.key!=='Tab')return;
      const focusable=[...modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]')].filter(el=>el.offsetWidth&&el.offsetHeight);
      if(!focusable.length)return;
      const first=focusable[0],last=focusable[focusable.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    });
  }
  panel.addEventListener('close',()=>{document.body.classList.remove('overlay-open');$('cartOpen').focus();});
  render();
})();
