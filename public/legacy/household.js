/* Households: the Household card on the Contact Record, the household page, the Create / Edit household panel and Move credits.
   M.hhOps is the one set of functions the screen and the Milton tools both call. */
(function(){
  var esc=M.esc, $=M.$, plural=M.plural, A=M.acts;
  var hst={menu:null,d:null,mv:null,focus:null};

  function isChild(m){return m.kind!=="Adult"}
  function clone(x){return x==null?x:JSON.parse(JSON.stringify(x))}
  function ctx(){return M.person(M.route.id)}
  function ownerOf(hh){var o=DB.people.filter(function(x){return x.household===hh})[0]; return o?M.person(o.id):null}
  function households(){return M.people().filter(function(x){return x.household&&x.household.members}).map(function(x){return {owner:x,hh:x.household}})}
  function credits(p){return p?p.plans.filter(function(x){return !x.unlimited&&x.open>0}):[]}
  function left(id){return credits(M.person(id)).reduce(function(a,x){return a+x.open},0)}
  function sum(o){return Object.keys(o).reduce(function(a,k){return a+(o[k]||0)},0)}
  function memberKind(c){return (c.tags||[]).indexOf("Youth")>=0?"Minor":"Adult"}
  /* A moved credit points back at the package it came from, so it keeps that package's dates. */
  function rootOf(p,pl){
    if(!pl.from) return {p:p,pl:pl};
    var o=M.person(pl.from), r=o&&o.plans.filter(function(x){return x.id===pl.src})[0];
    return r?{p:o,pl:r}:{p:p,pl:pl};
  }
  function datesOf(pl){var m=/expires (.+)$/i.exec(pl.when||""); return m?"expires "+m[1]:(pl.kind==="Membership"||pl.dates?"renews monthly":"same dates as the original package")}
  function ev(p,body){p.thread.push({k:"event",day:"Today",t:"just now",body:body})}

  /* Undo for every household change: puts people, households, credits and new contacts back as they were. */
  function snap(){
    var keep=DB.people.slice(), st=DB.people.map(function(x){return {x:x,household:clone(x.household),hhRef:x.hhRef,plans:clone(x.plans),tn:x.thread?x.thread.length:0}});
    return function(){
      DB.people.splice(0,DB.people.length); keep.forEach(function(x){DB.people.push(x)});
      st.forEach(function(s){s.x.household=s.household; s.x.hhRef=s.hhRef; if(s.plans!==undefined) s.x.plans=s.plans; if(s.x.thread) s.x.thread.length=s.tn});
    };
  }
  /* The household lives on one owner record; everyone else points at it. */
  function place(hh,owner){
    hh.members.forEach(function(m){var c=M.person(m.id); if(!c) return; if(c.id===owner.id){c.household=hh; c.hhRef=null} else {c.household={ref:owner.id}; c.hhRef=owner.id}});
  }
  function drop(id){var c=M.person(id); if(c){c.household=null; c.hhRef=null}}

  M.hhOps={
    /* Create or edit the household of contact pid. Members: [{id, n, kind:"Adult"|"Minor", guardian, isNew, phone, email}]. Nothing is charged. */
    save:function(pid,d){
      var p=M.person(pid); if(!p) throw new Error("No contact with that id.");
      var name=String(d.name||"").trim(), ms=d.members||[], old=M.household(p);
      if(!name) throw new Error("Give the household a name.");
      if(!ms.length) throw new Error("A household needs at least one person.");
      ms.forEach(function(m){
        if(m.isNew){ if(!String(m.n||"").trim()) throw new Error("A new person needs a name."); return }
        var c=M.person(m.id); if(!c) throw new Error("No contact with id "+m.id+".");
        var h=M.household(c); if(h&&h!==old) throw new Error(c.name+" is already in "+h.name+".");
      });
      var adults=ms.filter(function(m){return m.kind==="Adult"}).map(function(m){return m.id});
      if(d.primary&&adults.indexOf(d.primary)<0) throw new Error("Only an adult can be the account holder.");
      if(d.payer&&adults.indexOf(d.payer)<0) throw new Error("Only an adult can pay for the household.");
      if(adults.length&&!d.primary) throw new Error("Choose an account holder.");
      var undo=snap(), oldOwner=old?ownerOf(old):null;
      var list=ms.map(function(m,i){
        var id=m.id;
        if(m.isNew){id="n"+Date.now()+"_"+i; DB.people.unshift({id:id,name:String(m.n).trim(),phone:String(m.phone||"").trim(),email:String(m.email||"").trim(),source:"Added to "+name,added:DB.TODAY,stage:"New",tags:m.kind==="Adult"?[]:["Youth"]})}
        return {tmp:m.id,id:id,n:M.person(id).name,kind:m.kind==="Adult"?"Adult":"Minor",guardian:m.guardian||null};
      });
      var rid=function(x){var f=list.filter(function(l){return l.tmp===x})[0]; return f?f.id:null};
      var primary=rid(d.primary), payer=rid(d.payer), ok=adults.map(rid);
      var hh=old||{}; hh.name=name; hh.log=hh.log||[];
      var before=old?old.members.map(function(m){return m.id}):[];
      hh.members=list.map(function(l){var g=l.kind==="Minor"?rid(l.guardian):null; return {id:l.id,n:l.n,kind:l.kind,guardian:g&&ok.indexOf(g)>=0?g:null,primary:l.id===primary,pays:l.id===payer}});
      var ids=hh.members.map(function(m){return m.id});
      before.forEach(function(id){if(ids.indexOf(id)<0) drop(id)});
      var owner=oldOwner&&ids.indexOf(oldOwner.id)>=0?oldOwner:M.person(primary||(ids.indexOf(pid)>=0?pid:ids[0]));
      if(oldOwner&&oldOwner!==owner) drop(oldOwner.id);
      place(hh,owner);
      ev(p,M.you().name+" "+(old?"updated ":"created ")+name+". Nothing was charged.");
      return {hh:hh,created:!old,undo:undo};
    },
    /* Add contact pid to the household that lives on ownerId's record. */
    join:function(pid,ownerId,kind){
      var p=M.person(pid), o=M.person(ownerId), hh=o&&o.household&&o.household.members?o.household:null;
      if(!p) throw new Error("No contact with that id.");
      if(!hh) throw new Error("No household on that record.");
      if(M.household(p)) throw new Error(p.name+" is already in "+M.household(p).name+".");
      var undo=snap(), k=kind==="Minor"||kind==="Adult"?kind:memberKind(p), m={id:p.id,n:p.name,kind:k};
      if(k==="Minor"){var g=hh.members.filter(function(x){return x.primary&&!isChild(x)})[0]||hh.members.filter(function(x){return !isChild(x)})[0]; if(g) m.guardian=g.id}
      hh.members.push(m); place(hh,o);
      ev(p,M.you().name+" added "+p.name+" to "+hh.name+".");
      return {hh:hh,undo:undo};
    },
    /* Take memberId out of the household that contact pid is in. Their credits stay with them. */
    remove:function(pid,memberId){
      var p=M.person(pid), hh=p&&M.household(p); if(!hh) throw new Error("Not in a household.");
      var m=hh.members.filter(function(x){return x.id===memberId})[0]; if(!m) throw new Error("That person is not in "+hh.name+".");
      var undo=snap(), owner=ownerOf(hh);
      hh.members=hh.members.filter(function(x){return x.id!==memberId});
      hh.members.forEach(function(x){if(x.guardian===memberId) x.guardian=null});
      drop(memberId);
      if(hh.members.length){
        if(m.primary){var np=hh.members.filter(function(x){return !isChild(x)})[0]; if(np) np.primary=true}
        var no=owner&&owner.id!==memberId?owner:M.person((hh.members.filter(function(x){return x.primary})[0]||hh.members[0]).id);
        place(hh,no);
      }
      return {hh:hh,name:m.n,undo:undo};
    },
    /* Move credits left to book from one member's package to others in the same household. give: {contactId: count}. Nothing is charged. */
    moveCredits:function(fromId,planId,give){
      var fp=M.person(fromId), hh=fp&&M.household(fp); if(!hh) throw new Error("Credits can only move inside a household.");
      var pl=fp.plans.filter(function(x){return x.id===planId})[0]; if(!pl||pl.unlimited) throw new Error("No package with credits to move.");
      var ids=hh.members.map(function(m){return m.id}), parts=[], total=0;
      Object.keys(give||{}).forEach(function(to){
        var n=give[to]; if(!n) return;
        if(n<0||Math.floor(n)!==n) throw new Error("Credits must be whole numbers.");
        if(to===fromId||ids.indexOf(to)<0) throw new Error("Credits can only move to someone else in "+hh.name+".");
        total+=n;
      });
      if(!total) throw new Error("Choose how many credits to move.");
      if(total>pl.open) throw new Error("Only "+plural(pl.open,"credit")+" left to book can move.");
      var undo=snap(), r=rootOf(fp,pl);
      Object.keys(give).forEach(function(to){
        var n=give[to]; if(!n) return; var tp=M.person(to);
        pl.open-=n;
        if(to===r.p.id&&r.pl!==pl){ r.pl.open+=n; r.pl.moved=Math.max(0,(r.pl.moved||0)-n) }
        else {
          var x=tp.plans.filter(function(y){return y.from===r.p.id&&y.src===r.pl.id})[0];
          if(!x){x={id:"mv_"+r.p.id+"_"+r.pl.id,name:r.pl.name,kind:r.pl.kind,service:r.pl.service,price:r.pl.price,from:r.p.id,src:r.pl.id,open:0,booked:0,used:0}; tp.plans.push(x)}
          x.open+=n; if(pl===r.pl) r.pl.moved=(r.pl.moved||0)+n;
        }
        parts.push(n+" to "+tp.name);
      });
      if(pl.from&&!pl.open&&!pl.booked&&!pl.used) fp.plans=fp.plans.filter(function(x){return x!==pl});
      var text=plural(total,"credit")+" from "+fp.name+"'s "+r.pl.name+": "+parts.join(", ")+".";
      hh.log=hh.log||[]; hh.log.unshift({when:"Today",by:M.you().name,text:text});
      ev(fp,M.you().name+" moved "+text+" Nothing was charged.");
      return {moved:total,text:text,summary:"Moved "+plural(total,"credit")+".",undo:undo};
    }
  };

  /* ---------- the card on the Contact Record ---------- */
  function avatar(m){return '<div class="av'+(isChild(m)?" minor":"")+'" aria-hidden="true">'+esc(M.initials(m.n))+'</div>'}
  function tags(m){return '<span class="chip">'+(isChild(m)?"Child":"Adult")+'</span>'+(m.primary?'<span class="chip mist">Account holder</span>':"")+(m.pays?'<span class="chip ok">Pays for the household</span>':"")}
  function payer(hh){return hh.members.filter(function(x){return x.pays})[0]}
  function payLine(hh){var py=payer(hh), pr=py&&M.person(py.id); return py?esc(M.first(py.n))+" pays"+(pr&&pr.card?" with "+esc(pr.card):", no card on file yet")+".":"No one pays for this household yet. Each person pays for themselves."}
  function anyLeft(hh){return hh.members.some(function(m){return left(m.id)>0})}
  function cardHTML(p){
    var hh=M.household(p), h='<section class="card"><div class="ch"><h3>Household</h3>'+(hh?'<button class="link" data-act="hhopen" data-id="'+p.id+'">Open household</button>':"")+'</div>';
    if(!hh) return h+'<div class="hhnone">Not in a household.</div><div class="hhacts"><button class="btn pri sm" data-act="hhform" data-id="create">Create a household</button><button class="btn sm" data-act="panel" data-id="hhjoin">Add to a household</button></div></section>';
    h+='<div class="hhsum"><b>'+esc(hh.name)+'</b><span class="m">'+plural(hh.members.length,"member")+'</span></div>';
    hh.members.forEach(function(m){
      var me=m.id===p.id, c=M.person(m.id);
      h+='<div class="hhm">'+avatar(m)+'<div class="what"><div class="t">'+(me||!c?esc(m.n)+(me?' <span class="m">this record</span>':""):'<button class="link hhname" data-act="record" data-id="'+m.id+'">'+esc(m.n)+'</button>')+'</div><div class="hhtags">'+tags(m)+'</div></div>'
        +'<div class="hhleft" title="Credits left to book"><b>'+left(m.id)+'</b> <span class="m">left</span></div></div>';
    });
    return h+'<div class="hhacts"><button class="btn pri sm" data-act="hhmove" data-id="'+p.id+'"'+(anyLeft(hh)?"":" disabled")+'>Move credits</button><button class="btn sm" data-act="hhform" data-id="add">Add a person</button><button class="btn sm" data-act="hhform" data-id="edit">Edit</button></div><div class="m hhpay">'+payLine(hh)+'</div></section>';
  }

  /* ---------- the household page, inside the CRM card ---------- */
  function pageHTML(p){
    var hh=M.household(p); if(!hh) return M.recordHTML(p);
    var py=payer(hh), pr=py&&M.person(py.id), name=function(id){var x=hh.members.filter(function(y){return y.id===id})[0]; return x?x.n:""};
    var h='<button class="backl" data-act="record" data-id="'+p.id+'">&#8249; Back to '+esc(p.name)+'</button>';
    h+='<section class="head"><div class="id"><div><div class="k">Household</div><h2 class="name">'+esc(hh.name)+'</h2><div class="m">'+plural(hh.members.length,"member")+'</div></div></div>'
      +'<div class="acts"><button class="btn pri" data-act="hhmove" data-id="'+p.id+'"'+(anyLeft(hh)?"":" disabled")+'>Move credits</button><button class="btn" data-act="hhform" data-id="add">Add a person</button><button class="btn" data-act="hhform" data-id="edit">Edit</button></div></section>';
    h+='<section class="card flush"><div class="tw hhtw'+(hst.menu?" hhopen":"")+'"><table><thead><tr><th>Name</th><th>Role</th><th>Age group</th><th>Guardian</th><th>Coach</th><th>Left to book</th><th>Credits</th><th aria-label="Actions"></th></tr></thead><tbody>';
    hh.members.forEach(function(m){
      var c=M.person(m.id), role=[m.primary?"Account holder":"",m.pays?"Pays":""].filter(Boolean).join(", "), n=left(m.id), cl=credits(c).map(function(x){return x.service+" "+x.open}).join(", "), open=hst.menu===m.id;
      h+='<tr><td><div class="hhwho">'+avatar(m)+'<button class="link" data-act="record" data-id="'+m.id+'">'+esc(m.n)+'</button></div></td>'
        +'<td>'+(role||'<span class="m">Member</span>')+'</td><td>'+(isChild(m)?"Child":"Adult")+'</td>'
        +'<td>'+(isChild(m)&&m.guardian?esc(name(m.guardian)):'<span class="m">None</span>')+'</td>'
        +'<td>'+(c&&c.coach?esc(c.coach):'<span class="m">None</span>')+'</td>'
        +'<td class="hhnum">'+n+'</td><td>'+(cl?esc(cl):'<span class="m">None</span>')+'</td>'
        +'<td><div class="hhmenu"><button class="ico" data-act="hhmenu" data-id="'+m.id+'" aria-label="More for '+esc(m.n)+'" aria-haspopup="menu" aria-expanded="'+open+'">&#8943;</button>'
        +(open?'<div class="menu" role="menu"><button role="menuitem" data-act="record" data-id="'+m.id+'"><b>Open record</b></button>'+(n?'<button role="menuitem" data-act="hhmove" data-id="'+m.id+'"><b>Move credits</b></button>':"")+'<button role="menuitem" data-act="hhrm" data-id="'+m.id+'"><b>Remove from household</b></button></div>':"")
        +'</div></td></tr>';
    });
    h+='</tbody></table></div></section>';
    h+='<section class="card hhstrip"><div><div class="k">Pays for the household</div><b>'+(py?esc(py.n):"No one yet")+'</b></div><div><div class="k">Card on file</div><b>'+(py?(pr&&pr.card?esc(pr.card):"No card yet"):"None")+'</b></div><button class="link" data-act="hhform" data-id="edit">Change</button></section>';
    var log=hh.log||[];
    h+='<section class="card"><div class="ch"><h3>Credit moves</h3></div>'+(log.length?log.map(function(l){return '<div class="tx"><span class="d">'+esc(l.when)+'</span><span>'+esc(l.text)+'</span><span class="m">'+esc(l.by)+'</span></div>'}).join(""):'<div class="empty"><span>No credits moved yet.</span></div>')+'</section>';
    return h;
  }

  /* Packages and credits rows on the record use these. */
  M.hh={
    cardHTML:cardHTML,
    pageHTML:pageHTML,
    movedLine:function(p,pl){var r=rootOf(p,pl); return "Moved from "+esc(r.p.name)+", "+datesOf(r.pl)},
    canMove:function(p,pl){return !!M.household(p)&&!pl.unlimited&&pl.open>0}
  };

  /* ---------- Create / Edit household panel ---------- */
  function adultsOf(d){return d.members.filter(function(m){return m.kind==="Adult"})}
  function tidy(d){
    var ok=adultsOf(d).map(function(m){return m.id});
    if(ok.indexOf(d.primary)<0) d.primary=ok.length===1?ok[0]:"";
    if(d.payer&&ok.indexOf(d.payer)<0) d.payer="";
    d.members.forEach(function(m){ if(m.kind!=="Minor"){m.guardian="";return} if(ok.indexOf(m.guardian)<0||m.guardian===m.id) m.guardian=ok.length===1?ok[0]:"" });
  }
  function draftFrom(mode){
    var p=ctx(), hh=M.household(p), d={mode:mode,pid:p.id,adding:mode==="add",q:"",nn:"",na:"Adult",np:"",ne:"",n:0,err:""};
    if(!hh){
      var k=memberKind(p); d.mode="create"; d.name=(p.unnamed?"New":p.name.split(" ").slice(-1)[0])+" household";
      d.members=[{id:p.id,n:p.name,kind:k,guardian:""}]; d.primary=k==="Adult"?p.id:""; d.payer=d.primary;
    } else {
      d.mode="edit"; d.name=hh.name;
      d.members=hh.members.map(function(m){return {id:m.id,n:m.n,kind:m.kind==="Adult"?"Adult":"Minor",guardian:m.guardian||""}});
      d.primary=(hh.members.filter(function(x){return x.primary})[0]||{}).id||""; d.payer=(payer(hh)||{}).id||"";
    }
    return d;
  }
  function results(d){
    var q=d.q.trim().toLowerCase(), inn=d.members.map(function(m){return m.id}), cur=M.household(M.person(d.pid));
    var r=M.people().filter(function(c){
      if(c.unnamed||inn.indexOf(c.id)>=0) return false;
      var h=M.household(c); if(h&&h!==cur) return false;
      return !q||[c.name,c.phone,c.email].join(" ").toLowerCase().indexOf(q)>=0;
    }).slice(0,5);
    return r.map(function(c){return '<button class="opt hhpick" data-act="hhpick" data-id="'+c.id+'"><span><b>'+esc(c.name)+'</b> <span class="m">'+esc(c.phone||c.email||M.status(c))+'</span></span><span class="link">Add</span></button>'}).join("")||'<div class="m">No one found. Add them as new below.</div>';
  }
  function addBox(d){
    var sel=function(v){return '<option value="Adult"'+(v==="Adult"?" selected":"")+'>Adult</option><option value="Minor"'+(v==="Minor"?" selected":"")+'>Child</option>'};
    return '<div class="hhadd"><div class="hhedtop"><b>Add a person</b><button class="link" data-act="hhdadd">Done</button></div>'
      +'<div class="field"><label for="hhq">Find a contact</label><input id="hhq" type="search" autocomplete="off" data-hhf="q" placeholder="Name, phone or email" value="'+esc(d.q)+'"></div><div class="hhres" id="hhres">'+results(d)+'</div>'
      +'<div class="k">Or add someone new</div>'
      +'<div class="hhedf"><div class="field"><label for="hhNn">Name</label><input id="hhNn" type="text" autocomplete="off" data-hhf="nn" value="'+esc(d.nn)+'"></div><div class="field"><label for="hhNa">Age group</label><select id="hhNa" data-hhf="na">'+sel(d.na)+'</select></div></div>'
      +'<div class="hhedf"><div class="field"><label for="hhNp">Phone, optional</label><input id="hhNp" type="tel" autocomplete="off" data-hhf="np" value="'+esc(d.np)+'"></div><div class="field"><label for="hhNe">Email, optional</label><input id="hhNe" type="email" autocomplete="off" data-hhf="ne" value="'+esc(d.ne)+'"></div></div>'
      +'<div><button class="btn sm" data-act="hhdnew">Add to household</button></div></div>';
  }
  M.panels.hhform=function(){
    var d=hst.d; if(!d) return "";
    var ad=adultsOf(d), create=d.mode==="create";
    var opt=function(sel,blank){return '<option value="">'+blank+'</option>'+ad.map(function(a){return '<option value="'+esc(a.id)+'"'+(a.id===sel?" selected":"")+'>'+esc(a.n)+'</option>'}).join("")};
    var h='<div class="sph"><div><h3>'+(create?"Create a household":"Edit household")+'</h3><div class="m">Who is in it, who holds the account and who pays.</div></div>'+M.px+'</div><div class="spb">';
    h+='<div class="field"><label for="hhName">Household name</label><input id="hhName" type="text" autocomplete="off" data-hhf="name" value="'+esc(d.name)+'"></div>';
    h+='<div class="k">Members '+d.members.length+'</div><div class="hhed">'+d.members.map(function(m,i){
      var ch=m.kind==="Minor", gs=ad.filter(function(a){return a.id!==m.id});
      return '<div class="hhedrow"><div class="hhedtop"><div><b>'+esc(m.n)+'</b>'+(m.id===d.pid?'<div class="m">This record</div>':(m.isNew?'<div class="m">New contact</div>':""))+'</div>'+(d.members.length>1?'<button class="btn sm rm" data-act="hhdrm" data-id="'+i+'">Remove</button>':"")+'</div>'
        +'<div class="hhedf"><div class="field"><label for="hhAge'+i+'">Age group</label><select id="hhAge'+i+'" data-hhm="'+i+'" data-hhk="kind"><option value="Adult"'+(ch?"":" selected")+'>Adult</option><option value="Minor"'+(ch?" selected":"")+'>Child</option></select></div>'
        +(ch?'<div class="field"><label for="hhG'+i+'">Guardian</label><select id="hhG'+i+'" data-hhm="'+i+'" data-hhk="guardian"><option value="">'+(gs.length?"Choose a guardian":"Add an adult first")+'</option>'+gs.map(function(a){return '<option value="'+esc(a.id)+'"'+(a.id===m.guardian?" selected":"")+'>'+esc(a.n)+'</option>'}).join("")+'</select></div>':"")
        +'</div></div>';
    }).join("")+'</div>';
    h+=d.adding?addBox(d):'<div><button class="btn sm" data-act="hhdadd">+ Add a person</button></div>';
    h+='<div class="field"><label for="hhPrim">Account holder</label><select id="hhPrim" data-hhf="primary">'+opt(d.primary,"Choose an adult")+'</select></div>';
    h+='<div class="field"><label for="hhPay">Pays for the household</label><select id="hhPay" data-hhf="payer">'+opt(d.payer,"No one, each person pays")+'</select></div>';
    if(!ad.length) h+='<div class="warnbox">Add an adult so someone can hold the account and pay.</div>';
    else if(d.payer){var pm=ad.filter(function(a){return a.id===d.payer})[0], pr=M.person(d.payer), fn=M.first(pm.n); h+='<div class="m">'+(pr&&pr.card?esc(fn)+" pays with "+esc(pr.card)+".":esc(fn)+" has no card on file yet. Add one from Take payment.")+'</div>'}
    h+='<div class="errmsg" id="hhErr" role="alert"'+(d.err?"":" hidden")+'>'+esc(d.err)+'</div>';
    return h+'</div><div class="spf"><button class="btn pri" data-act="hhsave">'+(create?"Create household":"Save changes")+'</button><button class="btn" data-act="pclose">Cancel</button></div>';
  };

  /* ---------- Move credits panel ---------- */
  M.panels.hhmove=function(){
    var v=hst.mv, fp=v&&M.person(v.from), hh=fp&&M.household(fp);
    var head='<div class="sph"><div><h3>Move credits</h3>'+(hh?'<div class="m">'+esc(hh.name)+'</div>':"")+'</div>'+M.px+'</div>';
    var pks=credits(fp);
    if(!hh||!pks.length) return head+'<div class="spb"><div class="m">No one in this household has credits left to book.</div></div>';
    var src=hh.members.filter(function(m){return left(m.id)>0}), pl=pks.filter(function(x){return x.id===v.plan})[0]||pks[0]; v.plan=pl.id;
    var avail=pl.open, giving=sum(v.give), r=rootOf(fp,pl), others=hh.members.filter(function(m){return m.id!==fp.id});
    var h=head+'<div class="spb"><div class="hhedf"><div class="field"><label for="hmFrom">Whose credits</label><select id="hmFrom" data-hmv="from">'+src.map(function(m){return '<option value="'+m.id+'"'+(m.id===fp.id?" selected":"")+'>'+esc(m.n)+'</option>'}).join("")+'</select></div>'
      +'<div class="field"><label for="hmPk">Package</label><select id="hmPk" data-hmv="plan">'+pks.map(function(x){return '<option value="'+x.id+'"'+(x.id===pl.id?" selected":"")+'>'+esc(x.name)+(x.from?", moved from "+esc(M.first(rootOf(fp,x).p.name)):"")+'</option>'}).join("")+'</select></div></div>';
    h+='<div class="infobox"><div class="big">'+(avail-giving)+' left to book</div><div>'+esc(pl.service)+', '+datesOf(r.pl)+(giving?' · moving '+giving:"")+'</div></div>';
    h+='<div class="k">Move to</div><div>';
    h+=others.map(function(m){
      var g=v.give[m.id]||0;
      return '<div class="hhmv">'+avatar(m)+'<div class="what"><div class="t">'+esc(m.n)+'</div><div class="m">'+(isChild(m)?"Child":"Adult")+' · has '+left(m.id)+' left to book</div></div>'
        +'<div class="hhstep"><button class="ico" data-act="hhdec" data-id="'+m.id+'" aria-label="One fewer for '+esc(m.n)+'"'+(g?"":" disabled")+'>&minus;</button><span class="num" aria-live="polite">'+g+'</span><button class="ico" data-act="hhinc" data-id="'+m.id+'" aria-label="One more for '+esc(m.n)+'"'+(giving<avail?"":" disabled")+'>+</button></div></div>';
    }).join("")||'<div class="m">Add another person to this household first.</div>';
    h+='</div><div class="m">Only credits left to book can move. They keep this package\'s dates and can be moved back. Nothing is charged.</div></div>';
    return h+'<div class="spf"><button class="btn pri" data-act="hhmvsave"'+(giving?"":" disabled")+'>'+(giving?"Move "+plural(giving,"credit"):"Move credits")+'</button><button class="btn" data-act="pclose">Cancel</button></div>';
  };

  /* ---------- Add to a household panel ---------- */
  M.panels.hhjoin=function(){
    var p=ctx(), hs=households();
    return '<div class="sph"><div><h3>Add to a household</h3><div class="m">'+esc(p.name)+'</div></div>'+M.px+'</div><div class="spb">'
      +(hs.length?hs.map(function(x){return '<div class="opt hhpick"><span><b>'+esc(x.hh.name)+'</b><br><span class="m">'+x.hh.members.map(function(m){return esc(m.n)}).join(", ")+'</span></span><button class="btn sm" data-act="hhjoin" data-id="'+x.owner.id+'">Add '+esc(p.first)+'</button></div>'}).join(""):'<div class="m">No households yet. Create one instead.</div>')
      +'<div class="m">'+esc(p.first)+' joins as '+(memberKind(p)==="Adult"?"an adult":"a child")+'. You can change it under Edit.</div></div>';
  };

  /* ---------- wiring ---------- */
  function rp(){
    M.renderPanel();
    var f=hst.focus; hst.focus=null; if(!f) return;
    var e=f.charAt(0)==="["?document.querySelector("#spanel "+f):$(f);
    if(e&&!e.disabled) e.focus();
  }
  function undoable(msg,r){M.toast(msg,function(){r.undo(); M.render()})}

  A.hhopen=function(id){hst.menu=null; M.go({page:"crm",tab:"contacts",id:id,hh:1})};
  A.hhmenu=function(id){hst.menu=hst.menu===id?null:id; M.render()};
  A.hhform=function(mode){if(!ctx()) return; hst.d=draftFrom(mode); hst.focus=mode==="add"?"hhq":"hhName"; M.openPanel("hhform"); rp()};
  A.hhdadd=function(){var d=hst.d; d.adding=!d.adding; hst.focus=d.adding?"hhq":null; rp()};
  A.hhdrm=function(i){var d=hst.d; d.members.splice(+i,1); tidy(d); rp()};
  A.hhpick=function(id){var d=hst.d, c=M.person(id); if(!c) return; d.members.push({id:c.id,n:c.name,kind:memberKind(c),guardian:""}); d.q=""; d.err=""; tidy(d); hst.focus="hhq"; rp()};
  A.hhdnew=function(){
    var d=hst.d, nm=d.nn.trim(); if(!nm){$("hhNn").focus(); return}
    d.n++; d.members.push({id:"new"+d.n,isNew:true,n:nm,kind:d.na,guardian:"",phone:d.np,email:d.ne});
    d.nn=d.np=d.ne=""; d.err=""; tidy(d); hst.focus="hhNn"; rp();
  };
  A.hhsave=function(){
    var d=hst.d, r; d.name=$("hhName").value;
    try{r=M.hhOps.save(d.pid,{name:d.name,members:d.members,primary:d.primary,payer:d.payer})}catch(e){d.err=e.message; hst.focus="hhErr"; rp(); return}
    hst.d=null; M.closePanel(); M.render(); undoable(r.created?r.hh.name+" created.":"Household saved.",r);
  };
  A.hhjoin=function(ownerId){
    var p=ctx(), r; try{r=M.hhOps.join(p.id,ownerId)}catch(e){M.toast(e.message);return}
    M.closePanel(); M.render(); undoable(p.name+" added to "+r.hh.name+".",r);
  };
  A.hhrm=function(id){
    var p=ctx(), r; hst.menu=null;
    try{r=M.hhOps.remove(p.id,id)}catch(e){M.toast(e.message);return}
    if(M.route.hh&&!M.household(p)) M.go({page:"crm",tab:"contacts",id:p.id}); else M.render();
    undoable(r.name+" removed from "+r.hh.name+".",r);
  };
  A.hhmove=function(id){
    var a=String(id||"").split("|"), p=M.person(a[0])||ctx(), hh=p&&M.household(p); if(!hh) return;
    var from=left(p.id)>0?p.id:(hh.members.filter(function(m){return left(m.id)>0})[0]||{}).id;
    var pks=credits(M.person(from)), plan=a[1]&&pks.some(function(x){return x.id===a[1]})?a[1]:(pks[0]||{}).id;
    if(hst.menu){hst.menu=null; M.render()}
    hst.mv={from:from,plan:plan,give:{}}; M.openPanel("hhmove");
  };
  A.hhinc=function(id){var v=hst.mv, pl=credits(M.person(v.from)).filter(function(x){return x.id===v.plan})[0]; if(pl&&sum(v.give)<pl.open) v.give[id]=(v.give[id]||0)+1; hst.focus='[data-act="hhinc"][data-id="'+id+'"]'; rp()};
  A.hhdec=function(id){var v=hst.mv; v.give[id]=Math.max(0,(v.give[id]||0)-1); hst.focus='[data-act="hhdec"][data-id="'+id+'"]'; rp()};
  A.hhmvsave=function(){
    var v=hst.mv, r; try{r=M.hhOps.moveCredits(v.from,v.plan,v.give)}catch(e){M.toast(e.message);return}
    hst.mv=null; M.closePanel(); M.render(); undoable(r.summary,r);
  };

  M.inputs.push(function(t){
    var d=hst.d, f=t.dataset&&t.dataset.hhf; if(!d||!f||t.tagName==="SELECT"||!M.panel||M.panel.name!=="hhform") return;
    d[f]=t.value;
    if(f==="q"){var el=$("hhres"); if(el) el.innerHTML=results(d)}
  });
  M.changes.push(function(t){
    if(!M.panel||!t.dataset) return;
    if(M.panel.name==="hhform"&&hst.d){
      var d=hst.d;
      if(t.dataset.hhm!=null){d.members[+t.dataset.hhm][t.dataset.hhk]=t.value; tidy(d); hst.focus=t.id; rp(); return}
      if(t.dataset.hhf&&t.tagName==="SELECT"){d[t.dataset.hhf]=t.value; if(t.dataset.hhf==="payer"){hst.focus=t.id; rp()}}
      return;
    }
    if(M.panel.name==="hhmove"&&hst.mv&&t.dataset.hmv){
      var v=hst.mv;
      if(t.dataset.hmv==="from"){v.from=t.value; v.plan=(credits(M.person(v.from))[0]||{}).id} else v.plan=t.value;
      v.give={}; hst.focus=t.id; rp();
    }
  });
  /* Close the row menu on the household page when anything else is clicked. */
  document.addEventListener("click",function(e){
    if(hst.menu&&!e.target.closest("[data-act='hhmenu']")){hst.menu=null; if(M.route.hh) M.render()}
  });
})();
