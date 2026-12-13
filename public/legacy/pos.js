/* One-Screen POS: catalog on the left, one ticket on the right, no pop-ups.
   Payment happens in the ticket rail: saved card, new card entry, pay by bank, cash, check, texted link and custom amounts.
   Opens as a takeover and closes back to where you were. */
(function(){
  var esc=M.esc, money=M.fm, fd=M.fd, TODAY=DB.TODAY, root=document.getElementById("takeover");
  var ITEMS=DB.ITEMS, TABS=["All"].concat(ITEMS.map(function(i){return i.svc}).filter(function(v,i,a){return a.indexOf(v)===i}));
  var BANKS=["Chase","Bank of America","Wells Fargo","Capital One","U.S. Bank","Commerce Bank"];
  var MLABEL={card:"Card",bank:"Bank",cash:"Cash",check:"Check",link:"Text a link"};
  var CUSTOM_CAP=500;
  var S, O={}, customSeq=0;
  function fresh(){return {tab:"All",q:"",cart:{},customs:{},cust:null,custQ:"",adding:false,newName:"",view:"ticket",tipMode:"none",tipCustom:"",promoOpen:false,promo:false,promoErr:"",
    method:"card",newCard:false,cardFilled:false,saveCard:true,ownPay:false,bank:null,bankManual:false,newBank:false,bankFilled:false,bankBusy:"",
    customOpen:false,customErr:"",busy:false,paid:null,when:"now",laterDate:"",extra:null}}
  function resetPay(){S.method="card"; S.newCard=false; S.cardFilled=false; S.saveCard=true; S.ownPay=false; S.bank=null; S.bankManual=false; S.newBank=false; S.bankFilled=false; S.bankBusy=""; S.busy=false}
  function q(s){return root.querySelector(s)}
  function item(id){ if(S.extra&&S.extra.id===id) return S.extra; if(S.customs[id]) return S.customs[id]; return ITEMS.filter(function(i){return i.id===id})[0] }
  function cust(){return S.cust?M.person(S.cust):null}
  /* The household payer pays for this person unless the desk switches it */
  function familyPayer(c){var hh=c&&M.household(c), py=hh&&hh.members.filter(function(x){return x.pays})[0]; return py&&py.id!==c.id?M.person(py.id):null}
  function payer(){var c=cust(), fp=familyPayer(c); return fp&&!S.ownPay?fp:c}
  function cartIds(){return Object.keys(S.cart)}
  function isPkg(it){return it.kind==="pack"||it.kind==="membership"}
  function pkgIds(){return cartIds().filter(function(id){return isPkg(item(id))})}
  function later(){return S.when==="later"&&pkgIds().length>0}
  function laterOk(){return !!S.laterDate&&S.laterDate>TODAY}
  function label(it){return /^(\d+-pack|Drop-in)$/.test(it.name)?it.svc+" "+it.name:it.name}
  function customTotal(){return cartIds().reduce(function(s,id){var it=item(id); return s+(it.custom?it.price:0)},0)}
  function startedMsg(){var ids=pkgIds(); return (ids.length===1?label(item(ids[0])):ids.length+" packages")+" started. First charge "+fd(S.laterDate)+"."}
  function totals(){
    var sub=0,subNow=0,subLater=0,tipBase=0,renew=[],L=later(),promoBase=0;
    cartIds().forEach(function(id){
      var it=item(id),n=S.cart[id],amt=it.price*n; sub+=amt;
      if(L&&isPkg(it)) subLater+=amt; else subNow+=amt;
      if(it.tip) tipBase+=amt;
      if(it.kind!=="product") promoBase+=amt;
      if(it.kind==="membership") renew.push(money(it.price)+" every "+it.per);
    });
    if(L) tipBase=0;
    var rate=S.promo?0.10:0, tip=0;
    if(tipBase>0){ if(typeof S.tipMode==="number") tip=tipBase*S.tipMode/100; else if(S.tipMode==="custom") tip=Math.max(0,parseFloat(S.tipCustom)||0) }
    var discNow=cartIds().reduce(function(t,id){var it=item(id); return t+((it.kind!=="product"&&!(L&&isPkg(it)))?it.price*S.cart[id]*rate:0)},0);
    return {sub:sub,disc:promoBase*rate,tip:tip,tipBase:tipBase,total:subNow-discNow+tip,laterAmt:subLater*(1-rate),later:L,renew:renew};
  }
  function tabsHTML(){return TABS.map(function(s){return '<button class="tab" role="tab" data-pa="tab" data-v="'+esc(s)+'" aria-selected="'+(S.tab===s)+'">'+esc(s)+'</button>'}).join("")}
  function gridHTML(){
    var qq=S.q.trim().toLowerCase();
    var list=ITEMS.filter(function(it){return !it.hidden&&it.status!=="Draft"&&it.status!=="Archived"&&(S.tab==="All"||it.svc===S.tab)&&(!qq||(it.name+" "+it.svc).toLowerCase().indexOf(qq)>=0)});
    if(!list.length) return '<p class="m" style="padding:24px 4px">Nothing matches that search.</p>';
    return list.map(function(it){
      var n=S.cart[it.id]||0, sub=it.sub;
      if(it.stock!=null) sub='<span class="'+(it.stock<=5?"low":"")+'">'+it.stock+' left</span>';
      return '<button class="tile'+(n?" on":"")+'" data-pa="add" data-v="'+it.id+'">'+(n?'<span class="qty num">'+n+'</span>':"")+'<span class="svc">'+esc(it.svc)+'</span><span class="name">'+esc(it.name)+'</span>'+(sub?'<span class="sub2">'+sub+'</span>':"")+'<span class="price num">'+money(it.price)+(it.per?" <small>/ "+it.per+"</small>":"")+'</span></button>';
    }).join("");
  }
  function custBlock(){
    var c=cust();
    if(c){
      var bits=c.plans.filter(function(p){return !p.unlimited}).map(function(p){return p.open+" "+p.service.toLowerCase()+" left to book"});
      var fp=familyPayer(c);
      if(c.card) bits.push(c.card+" on file");
      else if(c.bank) bits.push(c.bank+" on file");
      else if(fp) bits.push("Family payer: "+fp.name);
      else bits.push("No card on file");
      return '<div class="cust"><span class="av">'+c.initials+'</span><div class="who"><b>'+esc(c.name)+'</b><span>'+esc(bits.join(" · "))+'</span></div>'+(S.view==="ticket"?'<button class="link" data-pa="changeCust">Change</button>':"")+'</div>';
    }
    if(S.adding) return '<div style="display:grid;gap:8px"><div class="k">New customer</div><input class="pfield" id="newName" placeholder="Full name" value="'+esc(S.newName)+'" autocomplete="off"><input class="pfield" id="newPhone" placeholder="Mobile number" inputmode="tel" autocomplete="off"><div class="pay"><button class="pbtn" data-pa="cancelNew">Cancel</button><button class="pbtn primary" data-pa="saveNew">Add and select</button></div><p class="perr" id="newErr" hidden>Enter a name to add this customer.</p></div>';
    return '<div class="k">Customer</div><input class="pfield" id="custSearch" type="search" placeholder="Name, email or phone" value="'+esc(S.custQ)+'" autocomplete="off"><div id="custResults">'+custResults()+'</div>';
  }
  function custResults(){
    var qq=S.custQ.trim().toLowerCase(); if(!qq) return "";
    var hits=M.people().filter(function(c){return (c.name+" "+c.email+" "+c.phone).toLowerCase().indexOf(qq)>=0}).slice(0,4);
    return '<div class="results">'+hits.map(function(c){return '<button class="res" data-pa="pickCust" data-v="'+c.id+'"><b>'+esc(c.name)+'</b><span>'+esc(c.email||c.phone||M.status(c))+'</span></button>'}).join("")+'<button class="res new" data-pa="startNew"><b>Add "'+esc(S.custQ.trim())+'" as a new customer</b><span>Name and mobile number, nothing else</span></button></div>';
  }
  function linesBlock(edit){
    var ids=cartIds(), c=cust();
    if(!ids.length) return '<div class="blank">Tap an item to start the sale, or add a custom amount.</div>';
    return '<div>'+ids.map(function(id){
      var it=item(id), n=S.cart[id], note="", ctl;
      if(c&&it.kind==="pack") c.plans.forEach(function(p){ if(p.service===it.svc&&!p.unlimited&&p.open>0) note='<div class="pnote">'+esc(c.first)+" has "+M.plural(p.open,it.svc.toLowerCase()+" credit")+' left to book.</div>' });
      if(!edit) ctl='<div class="s num">x'+n+'</div>';
      else if(it.kind==="session"||it.custom) ctl='<button class="link" data-pa="dec" data-v="'+id+'">Remove</button>';
      else ctl='<div class="step"><button data-pa="dec" data-v="'+id+'" aria-label="Remove one '+esc(it.name)+'">&minus;</button><span class="num">'+n+'</span><button data-pa="inc" data-v="'+id+'" aria-label="Add one '+esc(it.name)+'">+</button></div>';
      return '<div class="line"><div><div class="n">'+esc(it.name)+'</div><div class="s">'+esc(it.svc)+(it.per?" · renews every "+it.per:"")+'</div></div>'+ctl+'<div class="p num">'+money(it.price*n)+'</div>'+note+'</div>';
    }).join("")+'</div>';
  }
  function customBlock(){
    if(!S.customOpen) return '<button class="link" data-pa="customOpen" style="align-self:flex-start">+ Custom amount</button>';
    return '<div class="pcustom"><div class="k">Custom amount</div><div class="cu2"><input class="pfield num" id="cuAmt" inputmode="decimal" placeholder="$0.00" autocomplete="off" aria-label="Amount in dollars"><input class="pfield" id="cuDesc" placeholder="What is it for?" autocomplete="off" aria-label="Description"></div>'
      +'<div class="prow"><button class="pill on" data-pa="customAdd">Add to sale</button><button class="link" data-pa="customClose">Cancel</button></div>'
      +(S.customErr?'<div class="perr" role="alert">'+esc(S.customErr)+'</div>':'<p class="fine">The description shows on the receipt. Up to '+money(CUSTOM_CAP)+' in custom amounts per sale.</p>')+'</div>';
  }
  function extrasBlock(t){
    if(!cartIds().length) return "";
    var h="";
    if(t.tipBase>0) h+='<div><div class="k" style="margin-bottom:6px">Tip</div><div class="prow">'+[["none","None"],[15,"15%"],[20,"20%"],[25,"25%"],["custom","Custom"]].map(function(o){return '<button class="pill'+(S.tipMode===o[0]?" on":"")+'" data-pa="tip" data-v="'+o[0]+'">'+o[1]+'</button>'}).join("")+(S.tipMode==="custom"?'<input class="mini num" id="tipCustom" inputmode="decimal" placeholder="$0.00" aria-label="Custom tip" value="'+esc(S.tipCustom)+'">':"")+'</div></div>';
    if(S.promo) h+='<div class="prow"><span class="pill on">WELCOME10 applied</span><button class="link" data-pa="promoRemove">Remove</button></div>';
    else if(S.promoOpen) h+='<div><div class="prow"><input class="pfield" id="promoCode" style="height:38px;width:170px" placeholder="Try WELCOME10" aria-label="Promo code" autocomplete="off"><button class="pill" data-pa="promoApply">Apply</button><button class="link" data-pa="promoClose">Cancel</button></div>'+(S.promoErr?'<div class="perr">'+esc(S.promoErr)+'</div>':"")+'</div>';
    else h+='<button class="link" data-pa="promoOpen" style="align-self:flex-start">Add promo code</button>';
    return h+whenBlock(t);
  }
  function whenBlock(t){
    var n=pkgIds().length; if(!n) return "";
    var L=S.when==="later";
    var h='<div style="display:grid;gap:8px"><div class="k">When to charge</div><div class="pseg" role="group" aria-label="When to charge"><button data-pa="when" data-v="now" aria-pressed="'+(!L)+'">Charge now</button><button data-pa="when" data-v="later" aria-pressed="'+L+'">Charge on a later date</button></div>';
    if(L){
      h+='<label class="m" for="laterDate">First charge</label><input class="pfield" id="laterDate" type="date" min="'+M.addDays(TODAY,1)+'" value="'+esc(S.laterDate)+'"><div class="prow"><button class="pill" data-pa="addWeeks" data-v="1">Add 1 week</button><button class="pill" data-pa="addWeeks" data-v="2">Add 2 weeks</button></div>'+(laterOk()?"":'<div class="perr">Pick a first charge date after today.</div>');
      h+='<div class="warnbox">'+(n===1?"The package starts today.":"The packages start today.")+' Sessions can be used before the first charge.</div><p class="m" style="margin:0">'+(t.total>0?"Only the products are charged today. If the first charge fails, it follows your failed renewal setting.":"Nothing is charged today. If the charge fails, it follows your failed renewal setting.")+'</p>';
    }
    return h+'</div>';
  }
  function sumBlock(t){
    var r="";
    if(t.disc>0||t.tip>0) r+='<div><span>Subtotal</span><span class="num">'+money(t.sub)+'</span></div>';
    if(t.disc>0) r+='<div><span>Promo WELCOME10</span><span class="num">&minus;'+money(t.disc)+'</span></div>';
    if(t.tip>0) r+='<div><span>Tip</span><span class="num">'+money(t.tip)+'</span></div>';
    r+='<div class="total"><span>Due today</span><span class="num">'+money(t.total)+'</span></div>';
    if(t.later&&laterOk()) r+='<div class="firstc"><span>First charge '+fd(S.laterDate)+'</span><span class="num">'+money(t.laterAmt)+'</span></div>';
    if(t.renew.length) r+='<div><span>Then '+esc(t.renew.join(", "))+'</span></div>';
    return '<div class="sum">'+r+'</div>';
  }
  function tenderOptions(total){var out=[],seen={}; [5,10,20,50,100].forEach(function(step){var v=Math.ceil(total/step)*step; if(v>total+0.001&&!seen[v]&&out.length<3){seen[v]=1;out.push(v)}}); return out}

  /* Which ways to pay fit this sale */
  function methods(t,c){
    if(familyPayer(c)&&!S.ownPay) return ["card"];
    var ms=t.later?["card","bank"]:(t.renew.length?["card","bank","link"]:["card","bank","cash","check","link"]);
    return c.phone?ms:ms.filter(function(m){return m!=="link"});
  }
  function goLabel(t,verb,entry){
    if(S.busy) return "Working...";
    if(t.later){
      if(!laterOk()) return "Pick a first charge date";
      if(t.total>0) return verb+' <span class="num">'+money(t.total)+'</span> today, rest '+fd(S.laterDate);
      return (entry?"Save and start, ":"Start now, ")+verb.toLowerCase()+" "+fd(S.laterDate);
    }
    return verb+' <span class="num">'+money(t.total)+'</span>'+(entry?" and save card":"");
  }
  function goBtn(t,verb,entry,ready){
    var dis=S.busy||!ready||(t.later&&!laterOk());
    return '<button class="pbtn primary wide" data-pa="charge"'+(dis?" disabled":"")+'>'+goLabel(t,verb,entry)+'</button>';
  }
  function termsLine(t,p,lbl){
    var bits=[];
    if(t.later&&laterOk()) bits.push("First charge "+fd(S.laterDate)+" on "+lbl+".");
    if(t.renew.length) bits.push("Renews "+t.renew.join(", ")+" on "+lbl+" until canceled.");
    if(!bits.length) return "";
    bits.push("A receipt with these terms goes to "+p.first+".");
    return '<p class="terms">'+esc(bits.join(" "))+'</p>';
  }
  var CARD_ICON='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/></svg>';
  var BANK_ICON='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9.5l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/></svg>';
  var LOCK='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 018 0v3.5"/></svg>';
  function fake(f,full,empty){return '<span class="fake'+(f?" full":"")+'">'+(f?full:empty)+'</span>'}

  function cardBody(t,p){
    var mustSave=t.renew.length>0||t.later;
    if(p.card&&!S.newCard) return '<div class="onfile">'+CARD_ICON+'<b>'+esc(p.card)+'</b><button class="link" data-pa="newCard">Use a different card</button></div>'+termsLine(t,p,p.card)+goBtn(t,"Charge",false,true);
    var f=S.cardFilled, saving=mustSave||S.saveCard;
    var h='<button class="entry" data-pa="fillCard" aria-label="Card entry. Tap to fill a test card.">'
      +'<span class="secure">'+LOCK+' Secured by the payment processor</span>'
      +fake(f,"4242 4242 4242 4242","Card number")
      +'<span class="e3">'+fake(f,"07 / 29","MM / YY")+fake(f,"&bull;&bull;&bull;","CVC")+fake(f,"67202","ZIP")+'</span></button>';
    if(f&&mustSave) h+='<p class="fine">Saved to '+esc(p.first)+'&apos;s profile for '+(t.renew.length?"renewals":"the first charge")+'. Only the brand and last four digits are kept.</p>';
    else if(f) h+='<p class="fine">'+(S.saveCard?"Saves to "+esc(p.first)+"&apos;s profile for next time.":"This card will not be saved.")+' <button class="link" data-pa="saveToggle" style="padding:0">'+(S.saveCard?"Don&apos;t save":"Save it")+'</button></p>';
    if(p.card) h+='<button class="link" data-pa="oldCard" style="align-self:flex-start">Use '+esc(p.card)+'</button>';
    return h+termsLine(t,p,"this card")+goBtn(t,"Charge",saving,f);
  }
  function bankBody(t,p){
    var acct=S.bank||(!S.newBank&&p.bank), who=esc(p.first);
    function mandate(){
      var s="By tapping Debit, "+p.first+" authorizes the gym to debit this account";
      if(t.later&&laterOk()) s+=" for "+money(t.laterAmt)+" on "+fd(S.laterDate)+(t.total>0?" and "+money(t.total)+" today":"");
      else s+=" for "+money(t.total)+" today";
      if(t.renew.length) s+=", then "+t.renew.join(", ")+" until canceled";
      return '<p class="terms">'+esc(s+". A confirmation goes to "+p.first+".")+'</p>';
    }
    if(acct) return '<div class="onfile">'+BANK_ICON+'<b>'+esc(acct)+'</b><button class="link" data-pa="newBank">Use a different account</button></div>'
      +(S.bankFilled&&!p.bank?'<p class="fine">Verified with two small deposits in 1 to 2 business days. Until then this shows as Not paid yet.</p>':"")+mandate()+goBtn(t,"Debit",false,true);
    if(S.bankBusy) return '<div class="waiting" role="status">'+who+' signs in to '+esc(S.bankBusy)+' in a window over this screen. Milton never sees the login.</div>'+goBtn(t,"Debit",false,false);
    if(S.bankManual) return '<button class="entry" data-pa="fillBank" aria-label="Bank entry. Tap to fill a test account."><span class="secure">'+LOCK+' Secured by the payment processor</span><span class="e2">'+fake(false,"","Routing number")+fake(false,"","Account number")+'</span></button>'
      +'<button class="link" data-pa="bankFind" style="align-self:flex-start">Find their bank instead</button>'+goBtn(t,"Debit",false,false);
    return '<div class="k">Find '+who+'&apos;s bank</div><div class="bankgrid">'+BANKS.map(function(b){return '<button data-pa="bankPick" data-v="'+esc(b)+'">'+esc(b)+'</button>'}).join("")+'</div>'
      +'<p class="fine">Hand the iPad to '+who+' to sign in. It opens over this screen and comes right back.</p>'
      +'<div class="prow"><button class="link" data-pa="bankManual" style="padding-left:0">Enter routing and account numbers</button>'+(methods(t,cust()).indexOf("link")>=0?'<button class="link" data-pa="method" data-v="link">Text them a link</button>':"")+'</div>'
      +goBtn(t,"Debit",false,false);
  }
  function cashBody(t){
    return '<div class="k">Cash received</div><div class="tender"><button class="pbtn primary" data-pa="tender" data-v="'+t.total+'">Exact<small class="num">'+money(t.total)+'</small></button>'+tenderOptions(t.total).map(function(v){return '<button class="pbtn" data-pa="tender" data-v="'+v+'"><span class="num">'+money(v)+'</span><small class="num">Change '+money(v-t.total)+'</small></button>'}).join("")+'</div><div class="prow"><input class="pfield num" id="cashOther" style="flex:1;min-width:0" inputmode="decimal" placeholder="Other amount" aria-label="Other cash amount"><button class="pbtn" data-pa="tenderOther" style="height:46px">Record</button></div><p class="perr" id="cashErr" hidden>That is less than the '+money(t.total)+' due.</p>';
  }
  function footBlock(t){
    var c=cust(), has=cartIds().length>0;
    if(!has||!c){
      var hint=!has&&!c?"Add an item and a customer to take payment.":!has?"Add an item to take payment.":"Pick a customer so this lands in their purchase history.";
      return sumBlock(t)+'<button class="pbtn primary wide" disabled>Take payment</button><p class="hint">'+hint+'</p>';
    }
    if(!t.later&&t.total===0) return sumBlock(t)+'<button class="pbtn primary wide" data-pa="free">Complete, nothing to pay</button><p class="hint">A free item skips payment and still lands in their purchase history.</p>';
    var p=payer(), fp=familyPayer(c), ms=methods(t,c), h=sumBlock(t);
    if(ms.indexOf(S.method)<0) S.method=ms[0];
    if(fp) h+=S.ownPay
      ?'<div class="payline"><span><b>'+esc(c.first)+'</b> pays</span><button class="link" data-pa="ownPay">'+esc(fp.first)+' pays instead</button></div>'
      :'<div class="payline"><span><b>'+esc(fp.name)+'</b> pays for '+esc(c.first)+'</span><button class="link" data-pa="ownPay">'+esc(c.first)+' pays instead</button></div>';
    if(ms.length>1) h+='<div class="pseg" role="group" aria-label="Payment method">'+ms.map(function(m){return '<button data-pa="method" data-v="'+m+'" aria-pressed="'+(S.method===m)+'">'+MLABEL[m]+'</button>'}).join("")+'</div>';
    if(S.method==="card") return h+cardBody(t,p);
    if(S.method==="bank") return h+bankBody(t,p);
    if(S.method==="cash") return h+cashBody(t);
    if(S.method==="check") return h+'<input class="pfield" id="checkNo" inputmode="numeric" placeholder="Check number (optional)" aria-label="Check number" autocomplete="off"><button class="pbtn primary wide" data-pa="recordCheck">Record check · <span class="num">'+money(t.total)+'</span></button>';
    return h+'<button class="pbtn primary wide" data-pa="sendLink">Text link to '+esc(c.phone)+'</button><p class="hint">'+esc(c.first)+' pays on their phone. Their items unlock when the payment clears.</p>';
  }
  function doneBlock(){
    var p=S.paid, link=p.method==="link", bank=p.method==="bank", pending=link||bank;
    var tick=link?'<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/></svg>':'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    return '<div class="done'+(pending?" pending":"")+'" role="status"><div class="tick">'+tick+'</div><h2>'+(link?"Link sent":bank?"Bank payment started":"Paid")+'</h2><div class="bigp num">'+money(p.total)+'</div><p>'+esc(p.detail)+'</p>'
      +(p.change>0?'<div class="change num">Change due '+money(p.change)+'</div>':"")
      +(p.laterLine?'<div class="warnbox" style="text-align:left;max-width:320px">'+esc(p.laterLine)+' Not paid yet.</div>':"")
      +(p.note?'<p>'+esc(p.note)+'</p>':"")
      +(p.extra?'<p>'+esc(p.extra)+'</p>':"")
      +'<p>'+(link?"Waiting on "+esc(p.first)+". You can start the next sale now.":"Saved to "+esc(p.first)+"&apos;s purchase history.")+'</p>'
      +(p.receiptTo?'<p>Receipt with the renewal terms sent to '+esc(p.receiptTo)+'.</p>':"")
      +'<button class="pbtn primary" data-pa="newSale" id="newSaleBtn">New sale</button>'
      +(pending||p.receiptTo||!p.phone?"":'<button class="link" data-pa="receipt">Text receipt to '+esc(p.first)+'</button>')+'</div>';
  }
  function renderRail(focusId){
    var rail=q("#rail");
    if(S.view==="done"){rail.innerHTML=doneBlock(); var b=q("#newSaleBtn"); if(b) b.focus(); return}
    var t=totals();
    rail.innerHTML='<div class="rail-scroll">'+custBlock()+linesBlock(true)+customBlock()+extrasBlock(t)+'</div><div class="rail-foot">'+footBlock(t)+'</div>';
    if(focusId){var el=document.getElementById(focusId); if(el) el.focus()}
  }
  function renderAll(f){q("#ptabs").innerHTML=tabsHTML(); q("#pgrid").innerHTML=gridHTML(); renderRail(f)}

  /* what a completed sale does to the person's record */
  function grant(c,method,t,isLater){
    var names=[];
    cartIds().forEach(function(id){
      var it=item(id), n=S.cart[id], nm=label(it); names.push(nm);
      if(it.stock!=null) it.stock=Math.max(0,it.stock-n);
      if(it.kind==="session"){O.appt.paid=true; if(method!=="link") c.tx.unshift(["Nov 20",it.name,method,money(it.price)]); return}
      var lat=isLater&&isPkg(it);
      if(method!=="link"&&!lat) c.tx.unshift(["Nov 20",nm,method,money(it.price*n*(S.promo&&it.kind!=="product"?0.9:1))]);
      if(!isPkg(it)||method==="link") return;
      var pl=c.plans.filter(function(p){return p.name.toLowerCase()===nm.toLowerCase()})[0];
      if(pl&&it.kind==="pack"){ if(pl.open===0&&pl.booked===0){pl.open=it.size*n; pl.used=0} else pl.open+=it.size*n; pl.when="Bought Nov 20"; pl.queued=false }
      else if(!pl){
        pl={id:"p"+Date.now()+id,name:nm,kind:it.kind==="pack"?"Pack":(it.svc==="Nutrition"?"Subscription":"Membership"),service:it.svc,price:money(it.price)+(it.per?" a "+it.per:""),amt:it.price,booked:0,used:0};
        if(it.unlimited) pl.unlimited=true; else {pl.open=it.size*n; pl.size=it.size}
        if(it.kind==="membership"){pl.start=TODAY; pl.next=lat?S.laterDate:"2026-12-20"; pl.dates=true} else pl.when=lat?"Started Nov 20":"Bought Nov 20";
        if(lat){pl.first=true; pl.next=S.laterDate}
        c.plans.push(pl);
      }
      /* a credit that arrives covers a session that was waiting on payment */
      c.appts.forEach(function(a){ if(a.due&&!a.paid&&!a.plan&&a.title.toLowerCase().indexOf(it.svc.toLowerCase().split(" ")[0])===0&&(pl.unlimited||pl.open>0)){a.plan=pl.id; delete a.due; if(!pl.unlimited){pl.open--; pl.booked++}} });
    });
    if(!c.since&&method!=="link") c.since="Nov 20";
    if(c.stage&&method!=="link") c.stage=cartIds().some(function(id){return item(id).kind==="membership"})?"Joined":(c.stage==="Joined"?"Joined":"Came in");
    return names;
  }
  /* The part of a sale that changes records: charges, credits, history. The Charge button and Milton both run this.
     detail is the card or bank label for card and bank, and the check label for checks. */
  function settle(method,detail){
    var t=totals(), c=cust();
    var mlabel=method==="cash"?"Cash":method==="free"?"No payment required":method==="link"?"link":(detail||c.card);
    var names=grant(c,mlabel,t,t.later), extra="";
    if(method==="link") c.links.push({id:"l"+Date.now(),text:names.join(", ")+", "+money(t.total),meta:"Payment link sent today. Not paid yet. Expires Mon, Nov 23."});
    c.thread.push({k:"event",day:"Today",t:"just now",body:method==="link"?"Payment link sent: "+names.join(", ")+", "+money(t.total):M.you().name+(method==="bank"?" started a bank payment: ":" took payment: ")+names.join(", ")+", "+money(t.total)+(t.tip>0?" including a "+money(t.tip)+" tip":"")+". "+mlabel+"."});
    if(O.appt&&O.checkout&&method!=="link"&&O.appt.status==="in"){M.sess.set(c,O.appt,"out"); extra="Checked out."}
    if(t.later) c.thread.push({k:"event",day:"Today",t:"just now",body:M.you().name+" started a package. First charge set for "+fd(S.laterDate)+"."});
    return {names:names,total:t.total,tip:t.tip,method:mlabel,extra:extra,later:t.later,renew:t.renew};
  }
  function finish(method,detail,change,note){
    var c=cust(), p=payer(), r=settle(method,detail);
    S.paid={method:method,total:r.total,detail:detail,change:change||0,first:c.first,phone:c.phone,note:note||"",
      laterLine:r.later?startedMsg():"",extra:r.extra,receiptTo:(r.renew.length&&(method==="card"||method==="bank"))?p.first:""};
    if(r.later) M.toast(S.paid.laterLine);
    S.view="done"; S.busy=false; renderAll();
  }
  function load(o){
    O=o||{}; S=fresh();
    if(O.cust) S.cust=O.cust;
    if(O.appt){S.extra={id:"appt",svc:O.appt.day+" · "+O.appt.time,name:O.appt.title,price:O.appt.due,kind:"session",tip:/Massage|Personal/.test(O.appt.title)}; S.cart.appt=1}
    if(O.item) S.cart[O.item]=1;
    (O.items||[]).forEach(function(x){S.cart[x.id]=(S.cart[x.id]||0)+(x.qty||1)});
    if(O.renew){var it=ITEMS.filter(function(i){return label(i).toLowerCase()===O.renew.name.toLowerCase()})[0]; if(it) S.cart[it.id]=1}
  }
  /* Runs a sale without the POS screen, then puts any open POS ticket back as it was. */
  function aside(o,fn){var keepS=S, keepO=O; try{load(o); return fn()} finally{S=keepS; O=keepO}}
  function sellable(it){return !it.hidden&&it.status!=="Draft"&&it.status!=="Archived"}
  M.posOps={
    items:function(){return ITEMS.filter(sellable).map(function(it){return {item_id:it.id,name:label(it),price:it.price,kind:it.kind,stock:it.stock==null?null:it.stock,renews_every:it.per||null}})},
    renewItem:function(pl){var it=ITEMS.filter(function(i){return label(i).toLowerCase()===pl.name.toLowerCase()})[0]; return it&&sellable(it)?it:null},
    quote:function(o){return aside(o,function(){
      var c=cust(); if(!c) throw new Error("Pick who the sale is for.");
      var ids=cartIds(); if(!ids.length) throw new Error("There is nothing in the sale.");
      ids.forEach(function(id){var it=item(id); if(!it) throw new Error("No item "+id+". Use pos.list_items."); if(id!=="appt"&&!sellable(it)) throw new Error(it.name+" is not for sale."); if(it.stock!=null&&it.stock<S.cart[id]) throw new Error("Only "+it.stock+" "+it.name+" left.")});
      var t=totals();
      return {customer:c.name,card:c.card||null,lines:ids.map(function(id){var it=item(id); return {name:label(it),qty:S.cart[id],amount:it.price*S.cart[id]}}),total:t.total,renew:t.renew}
    })},
    /* method is "card" (the card on file) or "cash". Same records as pressing Charge. */
    sell:function(o,method){return aside(o,function(){
      var c=cust(); if(method==="card"&&!c.card) throw new Error(c.name+" has no card on file. Take it in the point of sale, or use cash.");
      return settle(method)
    })}
  };
  function open(o){
    load(o);
    root.innerHTML='<div class="pos"><header class="ptop"><button class="ico" data-pa="close" aria-label="Close the POS and go back to where you were">&#10005;</button><h1>Point of sale</h1></header><div class="pmain"><section class="catalog" aria-label="Catalog"><input class="isearch" id="itemSearch" type="search" placeholder="Search services, packages or products" aria-label="Search the catalog" autocomplete="off"><div class="tabs" id="ptabs" role="tablist"></div><div class="pgrid" id="pgrid"></div></section><aside class="rail" id="rail" aria-label="Current sale"></aside></div></div>';
    root.hidden=false; renderAll(S.cust?null:"custSearch");
  }
  function close(){var f=O&&O.after; root.hidden=true; root.innerHTML=""; M.render(); if(f) f()}
  M.pos={open:open,close:close,isOpen:function(){return !root.hidden}};

  function charge(){
    var t=totals(), c=cust(), p=payer(), m=S.method, lbl, note="";
    if(m==="card"){
      if(!p.card||S.newCard){
        if(!S.cardFilled) return;
        if(S.saveCard||t.renew.length||t.later) p.card="Visa ending 4242";
        lbl="Visa ending 4242";
      } else lbl=p.card;
    } else {
      var acct=S.bank||(!S.newBank&&p.bank); if(!acct) return;
      note=S.bankFilled&&!p.bank?"The account verifies with two small deposits in 1 to 2 business days, then the debit runs.":"Clears in up to 4 business days. The package starts today.";
      p.bank=acct; lbl=acct;
    }
    if(p!==c) lbl+=", "+p.name;
    S.busy=true; renderRail();
    setTimeout(function(){
      if(!S.busy||S.view!=="ticket") return;
      if(t.later&&t.total===0){
        var msg=startedMsg(); grant(c,"later",t,true);
        c.thread.push({k:"event",day:"Today",t:"just now",body:M.you().name+" started a package. First charge set for "+fd(S.laterDate)+" on "+lbl+"."});
        O={}; S=fresh(); renderAll("custSearch"); M.toast(msg);
      } else finish(m,lbl,0,m==="bank"?note:"");
    },700);
  }

  root.addEventListener("click",function(e){
    var b=e.target.closest("[data-pa]"); if(!b||b.disabled) return;
    var a=b.getAttribute("data-pa"), v=b.getAttribute("data-v"), t, c=cust(), it, n;
    if(a==="close") return close();
    if(S.view==="done"&&a!=="newSale"&&a!=="receipt"){O={}; S=fresh()}
    switch(a){
      case "tab": S.tab=v; q("#ptabs").innerHTML=tabsHTML(); q("#pgrid").innerHTML=gridHTML(); return;
      case "add": it=item(v); n=S.cart[v]||0; if(it.kind==="membership"&&n>=1) return; if(it.stock!=null&&n>=it.stock) return; S.cart[v]=n+1; q("#pgrid").innerHTML=gridHTML(); renderRail(); return;
      case "inc": it=item(v); if(it.kind==="membership"||it.custom) return; if(it.stock!=null&&S.cart[v]>=it.stock) return; S.cart[v]++; q("#pgrid").innerHTML=gridHTML(); renderRail(); return;
      case "dec": S.cart[v]--; if(S.cart[v]<=0){delete S.cart[v]; delete S.customs[v]; if(v==="appt"){S.extra=null; O.appt=null}} if(!pkgIds().length) S.when="now"; if(!totals().tipBase){S.tipMode="none"; S.tipCustom=""} q("#pgrid").innerHTML=gridHTML(); renderRail(); return;
      case "customOpen": S.customOpen=true; S.customErr=""; renderRail("cuAmt"); return;
      case "customClose": S.customOpen=false; S.customErr=""; renderRail(); return;
      case "customAdd":
        var rawA=q("#cuAmt").value, rawD=q("#cuDesc").value, amt=parseFloat(String(rawA).replace(/[$,\s]/g,"")), desc=rawD.trim();
        var bad=!(amt>0)?"Enter an amount.":!desc?"Add a short description for the receipt.":customTotal()+amt>CUSTOM_CAP+0.001?"Custom amounts are limited to "+money(CUSTOM_CAP)+" per sale.":"";
        if(bad){S.customErr=bad; renderRail(!(amt>0)?"cuAmt":"cuDesc"); q("#cuAmt").value=rawA; q("#cuDesc").value=rawD; return}
        var cid="cu"+(++customSeq);
        S.customs[cid]={id:cid,svc:"Custom amount",name:desc,sub:"",price:Math.round(amt*100)/100,kind:"product",custom:true};
        S.cart[cid]=1; S.customOpen=false; S.customErr=""; renderRail(); return;
      case "when": S.when=v; if(v==="later"){ if(!S.laterDate) S.laterDate=M.addDays(TODAY,14); S.tipMode="none"; S.tipCustom=""} renderRail(); return;
      case "addWeeks": S.laterDate=M.addDays(laterOk()?S.laterDate:TODAY,7*parseInt(v,10)); renderRail(); return;
      case "pickCust": S.cust=v; S.custQ=""; resetPay(); renderRail(); return;
      case "changeCust": S.cust=null; S.custQ=""; resetPay(); renderRail("custSearch"); return;
      case "startNew": S.adding=true; S.newName=S.custQ.trim(); renderRail("newPhone"); return;
      case "cancelNew": S.adding=false; renderRail("custSearch"); return;
      case "saveNew":
        var nm=q("#newName").value.trim(), ph=q("#newPhone").value.trim();
        if(!nm){q("#newErr").hidden=false; q("#newName").focus(); return}
        var id="n"+Date.now(); DB.people.unshift({id:id,name:nm,phone:ph,email:"",source:"Front desk",added:TODAY,stage:"New"});
        S.cust=id; S.adding=false; S.custQ=""; resetPay(); renderRail(); return;
      case "tip": S.tipMode=(v==="none"||v==="custom")?v:parseInt(v,10); renderRail(S.tipMode==="custom"?"tipCustom":null); return;
      case "promoOpen": S.promoOpen=true; S.promoErr=""; renderRail("promoCode"); return;
      case "promoClose": S.promoOpen=false; S.promoErr=""; renderRail(); return;
      case "promoRemove": S.promo=false; renderRail(); return;
      case "promoApply": var code=q("#promoCode").value.trim().toUpperCase(); if(code==="WELCOME10"){S.promo=true; S.promoOpen=false; S.promoErr=""; renderRail()} else {S.promoErr=code?"That code is not live. Check the spelling.":"Enter a code first."; renderRail("promoCode")} return;
      case "method": S.method=v; S.busy=false; renderRail(v==="check"?"checkNo":null); return;
      case "ownPay": S.ownPay=!S.ownPay; S.newCard=false; S.cardFilled=false; S.bank=null; S.bankFilled=false; S.method="card"; renderRail(); return;
      case "newCard": S.newCard=true; S.cardFilled=false; renderRail(); return;
      case "oldCard": S.newCard=false; renderRail(); return;
      case "fillCard": if(S.cardFilled) return; S.cardFilled=true; renderRail(); return;
      case "saveToggle": S.saveCard=!S.saveCard; renderRail(); return;
      case "newBank": S.newBank=true; S.bank=null; S.bankManual=false; S.bankFilled=false; renderRail(); return;
      case "bankManual": S.bankManual=true; S.bankFilled=false; renderRail(); return;
      case "bankFind": S.bankManual=false; renderRail(); return;
      case "fillBank": S.bankFilled=true; S.bank="Bank account ending 6789"; renderRail(); return;
      case "bankPick":
        S.bankBusy=v; renderRail();
        setTimeout(function(){ if(S.bankBusy===v){S.bankBusy=""; S.bank=v+" checking ending 6789"; renderRail()} },1100);
        return;
      case "free": finish("free","No payment required"); return;
      case "tender": t=totals(); var got=parseFloat(v); finish("cash",got>t.total+0.001?"Cash, "+money(got)+" received":"Cash, exact amount",got-t.total); return;
      case "tenderOther": t=totals(); var other=parseFloat(q("#cashOther").value); if(!(other>=t.total-0.001)){q("#cashErr").hidden=false; q("#cashOther").focus(); return} finish("cash","Cash, "+money(other)+" received",other-t.total); return;
      case "charge": charge(); return;
      case "recordCheck": var no=q("#checkNo").value.trim(); finish("check",no?"Check #"+no:"Check"); return;
      case "sendLink": finish("link","Payment link texted to "+c.phone); return;
      case "receipt": b.textContent="Receipt texted. Prototype only."; b.disabled=true; return;
      case "newSale": O={}; S=fresh(); renderAll("custSearch"); return;
    }
  });
  root.addEventListener("input",function(e){
    var id=e.target.id;
    if(id==="itemSearch"){S.q=e.target.value; q("#pgrid").innerHTML=gridHTML()}
    else if(id==="custSearch"){S.custQ=e.target.value; q("#custResults").innerHTML=custResults()}
    else if(id==="newName") S.newName=e.target.value;
    else if(id==="tipCustom"){S.tipCustom=e.target.value; q(".rail-foot").innerHTML=footBlock(totals())}
  });
  root.addEventListener("change",function(e){ if(e.target.id==="laterDate"){S.laterDate=e.target.value; renderRail()} });
  root.addEventListener("keydown",function(e){
    if(e.key!=="Enter"||e.isComposing||e.keyCode===229) return;
    var id=e.target.id, btn=null;
    if(id==="custSearch"&&S.custQ.trim()) btn=q("#custResults [data-pa]");
    else if(id==="newName"||id==="newPhone") btn=q('[data-pa="saveNew"]');
    else if(id==="promoCode") btn=q('[data-pa="promoApply"]');
    else if(id==="cashOther") btn=q('[data-pa="tenderOther"]');
    else if(id==="checkNo") btn=q('[data-pa="recordCheck"]');
    else if(id==="cuAmt"){e.preventDefault(); q("#cuDesc").focus(); return}
    else if(id==="cuDesc") btn=q('[data-pa="customAdd"]');
    if(btn){e.preventDefault(); btn.click()}
  });
  M.acts.pos=function(){open({})};
})();
