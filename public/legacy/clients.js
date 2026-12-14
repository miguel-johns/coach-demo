/* Clients list and the Client Profile: what needs attention today, what the plan is, and whether it is working.
   Follows the Client Profile spec. Short tasks open in the side panel, per the Rule Sheet. */
(function(){
  var esc=M.esc, $=M.$, CP=DB.CP, F=CP.f, TODAY=DB.TODAY, NOW=DB.NOW, SW=CP.SW;
  var st={q:"",coach:"all"}, V=null, C=null, S=null, PID=null;
  function fresh(){return {view:"week",anchor:TODAY,day:null,macros:false,rows:{},wk:null,prog:null,nrange:7,nmetric:"kcal",nday:null,ptab:"results",res:null,rview:"chart",mkind:"photos",pose:"Front",before:null,after:null,afilt:"all",adays:10,notesAll:false,composing:false,pmenu:false,wm:null,cap:null,draft:null}}
  function P(){return M.person(PID)}
  function pr(){return C.pron}
  function Pos(){var x=pr().pos; return x.charAt(0).toUpperCase()+x.slice(1)}
  function ev(t,text){C.events.unshift({iso:TODAY,t:t,time:"just now",text:text,fresh:true})}
  function firstName(n){return n==="Renee Castillo"?"Renee":M.first(n)}
  var ICON={hit:"&#10003;",under:"!",over:"!",sofar:"&#9719;",none:"",goal:""};
  function sword(s){return s==="none"||s==="goal"?"":'<span class="cp-st s-'+s+'"><i aria-hidden="true">'+ICON[s]+'</i>'+SW[s]+'</span>'}
  function meter(v,t,s){var w=v&&t?Math.max(4,Math.min(100,Math.round(v/t*100))):0; return '<span class="cp-meter s-'+s+'" aria-hidden="true"><i style="width:'+w+'%"></i></span>'}

  /* ================= Clients list ================= */
  function listHTML(){
    var all=CP.clients(), q=st.q.toLowerCase(), coaches=DB.TEAM.filter(function(t){return all.some(function(p){return p.coach===t.name})});
    var L=all.filter(function(p){return (!q||p.name.toLowerCase().indexOf(q)>=0)&&(st.coach==="all"||(st.coach==="none"?!p.coach:p.coach===st.coach))});
    var nn=all.filter(function(p){return !p.coach}).length;
    var h='<div class="rbar" style="margin-bottom:12px"><div class="filters" style="margin:0;padding:0"><button data-act="clcoach" data-id="all" aria-pressed="'+(st.coach==="all")+'">All <span class="n">'+all.length+'</span></button>'+coaches.map(function(t){return '<button data-act="clcoach" data-id="'+esc(t.name)+'" aria-pressed="'+(st.coach===t.name)+'">'+esc(firstName(t.name))+' <span class="n">'+all.filter(function(p){return p.coach===t.name}).length+'</span></button>'}).join("")+'<button data-act="clcoach" data-id="none" aria-pressed="'+(st.coach==="none")+'"'+(nn?' class="dupf" style="margin-left:0"':"")+'>Needs a coach <span class="n">'+nn+'</span></button></div><span class="sp"></span><input class="search" id="clq" type="search" placeholder="Search clients" aria-label="Search clients" value="'+esc(st.q)+'"></div>';
    h+='<section class="card flush"><div class="tw" style="border-top:0"><table class="pin"><thead><tr><th>Client</th><th>Coach</th><th>Program</th><th>Next session</th><th>Package</th><th></th></tr></thead><tbody id="clrows">'+rowsHTML(L)+'</tbody></table></div></section>';
    return h;
  }
  function rowsHTML(L){
    if(!L.length) return '<tr><td colspan="6"><div class="none">No clients match.</div></td></tr>';
    return L.map(function(p){var c=CP.get(p.id), g=CP.progOn(c,TODAY), a=p.appts[0], pl=p.plans[0];
      return '<tr class="go" data-act="clopen" data-id="'+p.id+'"><td><div class="nmc">'+avatar(p,c,"")+'<b>'+esc(p.name)+'</b></div></td><td><select class="csel" data-clcoach="'+p.id+'" aria-label="Coach for '+esc(p.name)+'"><option value="">Needs a coach</option>'+DB.TEAM.map(function(t){return '<option'+(p.coach===t.name?" selected":"")+'>'+esc(t.name)+'</option>'}).join("")+'</select></td><td>'+(g?esc(g.name)+' <span class="m">week '+(Math.floor(F.diff(g.start,TODAY)/7)+1)+'</span>':'<span class="m">No program yet</span>')+'</td><td>'+(a?esc(a.day+", "+a.time):'<span class="m">Nothing booked</span>')+'</td><td>'+(pl?esc(pl.name):'<span class="m">None</span>')+'</td><td><div class="ract"><button class="btn sm quiet" data-act="clopen" data-id="'+p.id+'">Open</button></div></td></tr>'}).join("");
  }
  function avatar(p,c,cls){return c&&c.photo?'<span class="av '+cls+'" style="background-image:url('+c.photo+');background-size:cover;background-position:center;color:transparent">'+p.initials+'</span>':'<span class="av '+cls+'">'+p.initials+'</span>'}

  /* ================= Client Profile ================= */
  function nextSession(){return S.filter(function(s){return s.kind==="session"&&s.status==="planned"})[0]||null}
  function coachesLine(){var by={}; C.booked.forEach(function(b){(by[b.coach]=by[b.coach]||[]).push(F.WD[b.dow])}); var k=Object.keys(by); return k.length?k.map(function(n){return firstName(n)+" on "+by[n].join(" and ")}).join(", "):(P().coach?"Coach "+firstName(P().coach):"")}
  function briefHTML(){
    var p=P(), ns=nextSession(), bits=[]; if(C.age) bits.push(C.age); if(p.since){var sm=/^(\w+) \d+(?:, (\d{4}))?$/.exec(p.since); bits.push("Client since "+(sm?sm[1]+" "+(sm[2]||TODAY.slice(0,4)):p.since))} var cl=coachesLine(); if(cl) bits.push(cl);
    var h='<section class="card cp-brief"><div class="cp-id"><span class="pswrap"><button class="cp-pic" data-act="cppic" aria-label="Profile photo for '+esc(p.name)+'" aria-expanded="'+V.pmenu+'">'+avatar(p,C,"lg")+(C.photo?"":'<span class="cp-cam" aria-hidden="true">+</span>')+'</button>'+(V.pmenu?'<span class="menu" style="left:0;right:auto"><label class="cp-mi"><b>'+(C.photo?"Upload a new photo":"Upload photo")+'</b><input type="file" accept="image/*" class="vh" data-cpphoto="1"></label><button data-act="later" data-id="Taking a photo with the camera, and the crop step,"><b>'+(C.photo?"Take a new photo":"Take photo")+'</b></button>'+(C.photo?'<button data-act="cppicrm"><b>Remove photo</b></button>':'<button data-act="cppicask"'+(C.photoAsked?" disabled":"")+'><b>'+(C.photoAsked?"Asked "+esc(p.first)+" today":"Ask "+esc(p.first)+" to add one")+'</b></button>')+'<span class="m" style="padding:6px 10px;max-width:250px;white-space:normal">Your team sees it on the schedule and at check-in, so anyone can spot '+esc(p.first)+'.</span></span>':"")+'</span><div style="min-width:0"><h2 class="name">'+esc(p.name)+'</h2><div class="m">'+esc(bits.join(" · "))+'</div></div></div><div class="acts"><button class="btn" data-act="inboxp" data-id="'+p.id+'">Message</button><button class="btn pri" data-act="cpbook">Book</button><button class="btn" data-act="cpnote">Note</button><button class="btn" data-act="cpcap" data-id="photo">Photos</button></div>';
    if(ns){var mins=ns.iso===TODAY?ns.time-NOW:null; h+='<div class="cp-next"><span><b>Next session</b> '+F.rel(ns.iso)+", "+F.tm(ns.time)+" with "+esc(firstName(ns.coach||""))+(ns.workout?" · Workout "+ns.workout:"")+'</span>'+(mins!=null&&mins>0&&mins<=90?'<span class="chip mist">in '+mins+' min</span>':(mins!=null&&mins<=0?'<span class="chip warn">Started '+(-mins)+' min ago</span>':""))+'<button class="link" data-act="cpday" data-id="'+ns.iso+'">See workout</button>'+(ns.iso===TODAY&&ns.workout?'<button class="btn sm hl" data-act="lwopen" data-id="'+p.id+'">Start workout</button>':"")+'</div>'}
    return h+'</section>';
  }
  function notesHTML(){
    var p=P(), N=C.notes.slice().sort(function(a,b){return (b.pinned?1:0)-(a.pinned?1:0)||(a.iso<b.iso?1:-1)}), pinned=N.filter(function(n){return n.pinned}), rest=N.filter(function(n){return !n.pinned}), show=V.notesAll?rest:rest.slice(0,3);
    var h='<aside class="cp-rail" aria-label="Coach notes"><div class="cp-rh"><b>Notes</b> <span class="m">'+N.length+'</span></div><div class="cp-notes">';
    h+=V.composing?'<form class="cp-note new" id="cpNoteForm"><textarea id="cpNoteText" rows="3" placeholder="Add a note for the next coach" aria-label="Add a note for the next coach"></textarea><label class="cp-pin"><input type="checkbox" class="pick" id="cpNotePin"> Pin to top</label><div class="acts"><button class="btn sm hl" type="submit">Add</button><button class="btn sm quiet" type="button" data-act="cpnotex">Cancel</button></div></form>':'<button class="cp-note add" data-act="cpnote">Add a note for the next coach</button>';
    if(!C.health.ok) h+='<div class="cp-note alert">'+(C.health.sent?"Health history form sent today. Waiting on "+esc(p.first)+".":"<b>Health history needs an update.</b> "+(C.health.last?"Last updated "+C.health.last+", over a year ago.":"Nothing is on file.")+'<div style="margin-top:6px"><button class="btn sm" data-act="cphealth">Send the form</button></div>')+'</div>';
    pinned.concat(show).forEach(function(n){var i=C.notes.indexOf(n), me=n.by===M.you().name;
      h+='<div class="cp-note'+(n.pinned?" pinned":"")+(n.fresh?" in":"")+'"><button class="cp-pinb" data-act="cppin" data-id="'+i+'" aria-pressed="'+!!n.pinned+'" aria-label="'+(n.pinned?"Unpin":"Pin to top")+'">'+(n.pinned?"&#9733;":"&#9734;")+'</button><div>'+esc(n.text)+'</div><div class="m"><span class="cp-ini">'+(me?"You":M.initials(n.by))+'</span> '+esc(me?"You":firstName(n.by))+" · "+F.sd(n.iso)+'</div></div>'});
    if(rest.length>3) h+='<button class="link cp-older" data-act="cpolder">'+(V.notesAll?"Show fewer notes":"Show "+M.plural(rest.length-3,"older note"))+'</button>';
    if(C.health.ok) h+='<div class="m cp-hh">Health history on file. '+esc(C.health.sub)+'. <button class="link" data-act="later" data-id="Opening the health history form">View</button></div>';
    return h+'</div></aside>';
  }
  /* ---------- plan calendar ---------- */
  function weekStart(iso){return F.add(iso,-F.dow(iso))}
  function range(){ if(V.view==="week"){var a=weekStart(V.anchor); return [a,F.add(a,6)]} var m=V.anchor.slice(0,8)+"01", n=new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).getUTCDate(); return [m,m.slice(0,8)+("0"+n).slice(-2)] }
  function rangeLabel(r){ if(V.view==="month") return F.MONL[+r[0].slice(5,7)-1]+" "+r[0].slice(0,4); if(r[0]<=TODAY&&r[1]>=TODAY) return "This week"; return F.sd(r[0])+" to "+(r[0].slice(5,7)===r[1].slice(5,7)?(+r[1].slice(8)):F.sd(r[1])) }
  function days(r){var o=[],d; for(d=r[0];d<=r[1];d=F.add(d,1)) o.push(d); return o}
  function HAB(){var o=[]; if(C.tracks.n) o.push(["kcal","Calories","n","kcal"]); if(C.tracks.s) o.push(["sleep","Sleep","s","sleep"]); if(C.tracks.st) o.push(["steps","Steps","st","steps"]); return o}
  function val(L,k){return !L?null:(k==="kcal"?(L.meals&&L.meals.length?L.kcal:null):(k==="protein"?(L.meals&&L.meals.length?L.p:null):(k==="carbs"?(L.meals&&L.meals.length?L.c:null):(k==="fat"?(L.meals&&L.meals.length?L.f:null):L[k]))))}
  function avg(ds,k){var vs=ds.filter(function(d){return k==="sleep"?d<=TODAY:d<TODAY}).map(function(d){return val(CP.logFor(C,d),k)}).filter(function(v){return v!=null}); return vs.length?vs.reduce(function(a,b){return a+b},0)/vs.length:null}
  function fmtv(k,v){return k==="sleep"?(Math.round(v*10)/10)+" h":F.num(v)}
  function tgt(k){return C.targets[k]}
  function dayStat(d,k){var L=CP.logFor(C,d), v=val(L,k); return CP.stat(k,v,tgt(k),d===TODAY)}
  function tile(k,label,logs,ds,future){
    var t=tgt(k), unit=k==="kcal"?"":(k==="sleep"?"":""), btn=k==="kcal";
    var inner, s;
    if(!C.logs[logs]){s="none"; inner='<div class="v">No logs yet</div><div class="m">Goal '+fmtv(k,t)+'</div>'}
    else if(future){s="goal"; inner='<div class="v">'+fmtv(k,t)+'</div><div class="m">Daily goal</div>'}
    else {var a=avg(ds,k); if(a==null){s="none"; inner='<div class="v">No logs yet</div><div class="m">Goal '+fmtv(k,t)+'</div>'} else {s=CP.stat(k,a,t,false); inner='<div class="v">'+fmtv(k,a)+' <span class="m">of '+fmtv(k,t).replace(" h","")+'</span></div>'+meter(a,t,s)}}
    return (btn?'<button class="cp-tile" data-act="cpmacros" aria-expanded="'+V.macros+'">':'<div class="cp-tile">')+'<div class="cp-th"><span class="k">'+label+(btn?" &#9662;":"")+'</span>'+sword(s)+'</div>'+inner+(btn?"</button>":"</div>");
  }
  function scorecard(r){
    var ds=days(r), sl=S.filter(function(s){return s.iso>=r[0]&&s.iso<=r[1]}), future=r[0]>TODAY;
    var done=sl.filter(function(s){return s.status==="done"}).length, miss=sl.filter(function(s){return s.status==="missed"||s.status==="late_cancel"}).length, open=sl.filter(function(s){return s.status==="open"}).length, left=sl.filter(function(s){return s.status==="planned"}).length;
    var h='<div class="cp-tiles"><div class="cp-tile"><div class="cp-th"><span class="k">Workouts</span><span class="cp-st s-'+(miss?"under":"plain")+'">'+(!sl.length?"":(miss?"<i>!</i>"+miss+" missed":(open?open+" open":(left?left+" left":"All done"))))+'</span></div><div class="v">'+(sl.length?done+' <span class="m">of '+sl.length+'</span>':"None planned")+'</div><span class="cp-segs" aria-hidden="true">'+sl.map(function(s){return '<i class="'+(s.status==="done"?"d":(s.status==="planned"?"p":(s.status==="open"?"o":"m")))+'"></i>'}).join("")+'</span></div>'+HAB().map(function(x){return tile(x[0],x[1],x[2],ds,future)}).join("")+'</div>';
    if(V.macros&&C.tracks.n) h+='<div class="cp-macros"><div class="k">'+(future?"Macro goals":"Macros, daily average")+'</div><div class="cp-mrow">'+[["protein","Protein"],["carbs","Carbs"],["fat","Fat"]].map(function(m){var a=future?null:avg(ds,m[0]), t=tgt(m[0]), s=a==null?"goal":CP.stat(m[0],a,t,false); return '<div><div class="cp-th"><span>'+m[1]+'</span>'+sword(s)+'</div><b>'+(a==null?t+" g":Math.round(a)+" g <span class=\"m\">of "+t+"</span>")+'</b>'+(a==null?"":meter(a,t,s))+'</div>'}).join("")+'</div></div>';
    return h;
  }
  function chipLine(s){ if(s.status==="late_cancel") return "Late cancel"+(s.movedTo?", moved to "+F.WD[F.dow(s.movedTo)]:""); if(s.status==="missed") return "Missed"+(s.movedTo?", moved to "+F.WD[F.dow(s.movedTo)]:""); if(s.status==="open") return s.kind==="solo"?"Not logged":"Not checked out"; if(s.movedFrom&&s.status!=="planned") return "Moved from "+F.WD[F.dow(s.movedFrom)]; return s.kind==="solo"?"On "+pr().pos+" own":F.tm(s.time,true)+" "+firstName(s.coach||"") }
  function chip(s){var sw=s.status==="planned"&&CP.exercises(C,s,S).filter(function(e){return e[4]&&e[4].live}).length; return '<span class="cp-chip '+(s.status==="done"?"done":(s.status==="missed"||s.status==="late_cancel"?"miss":""))+'"><b>'+(s.workout?"Workout "+s.workout:"Session")+(s.status==="done"?" &#10003;":"")+'</b><span>'+esc(chipLine(s))+'</span></span>'}
  function dots(d){ if(d>TODAY) return ""; return '<span class="cp-dots" aria-hidden="true">'+HAB().map(function(x){var s=C.logs[x[2]]?dayStat(d,x[0]):"none"; return '<i class="h-'+x[2]+" "+(s==="hit"?"f":(s==="none"?"g":"r"))+'"></i>'}).join("")+'</span>'}
  function spoken(d,sl){var b=[F.wd(d)+(d===TODAY?", today":"")]; sl.forEach(function(s){b.push((s.workout?"Workout "+s.workout:"Session")+" "+({done:"done",planned:"planned",open:"open",missed:"missed",late_cancel:"late cancel"})[s.status])}); if(!sl.length) b.push("Rest day"); return b.join(". ")}
  function calendar(){
    var r=range(), ds=days(r), first=C.programs.length?C.programs[0].start:F.add(TODAY,-28), last=F.add(TODAY,56), step=V.view==="week"?7:30;
    var h='<section class="card" id="cpPlan"><div class="ch"><div class="rbar"><h3>Plan</h3><button class="btn sm quiet" data-act="cpnav" data-id="-1" aria-label="Previous"'+(r[0]<=first?" disabled":"")+'>&#8249;</button><b aria-live="polite">'+rangeLabel(r)+'</b><button class="btn sm quiet" data-act="cpnav" data-id="1" aria-label="Next"'+(r[1]>=last?" disabled":"")+'>&#8250;</button>'+(r[0]<=TODAY&&r[1]>=TODAY?"":'<button class="link" data-act="cpnav" data-id="0">Back to today</button>')+'</div><div class="rbar"><div class="seg" role="group" aria-label="Calendar view"><button data-act="cpview" data-id="week" aria-pressed="'+(V.view==="week")+'">Week</button><button data-act="cpview" data-id="month" aria-pressed="'+(V.view==="month")+'">Month</button></div><button class="btn sm" data-act="cpwm" data-id="targets">Targets</button></div></div>'+scorecard(r);
    if(V.view==="week") h+='<div class="cp-week">'+ds.map(function(d){var sl=S.filter(function(s){return s.iso===d}); return '<button class="cp-day'+(d===TODAY?" today":"")+(V.day===d?" on":"")+'" data-act="cpday" data-id="'+d+'" aria-label="'+esc(spoken(d,sl))+'" aria-pressed="'+(V.day===d)+'"><span class="cp-dh"><b>'+F.WD[F.dow(d)]+'</b> '+(+d.slice(8))+'</span><span class="cp-dc">'+sl.map(chip).join("")+dots(d)+'</span></button>'}).join("")+'</div>';
    else {var a=weekStart(r[0]), cells="", d; for(d=a; d<=r[1]||F.dow(d)!==0; d=F.add(d,1)){ var inM=d>=r[0]&&d<=r[1], sl=S.filter(function(s){return s.iso===d}), sh=0;
        if(inM&&d<TODAY){var hb=HAB().filter(function(x){return C.logs[x[2]]}), hit=hb.filter(function(x){return dayStat(d,x[0])==="hit"}).length+(sl.some(function(s){return s.status==="done"})?1:0), tot=hb.length+(sl.length?1:0); var f=tot?hit/tot:0; sh=f>=1?3:(f>=0.5?2:(f>0?1:0))}
        cells+='<button class="cp-mc sh'+sh+(inM?"":" out")+(d===TODAY?" today":"")+(V.day===d?" on":"")+'" data-act="cpday" data-id="'+d+'" aria-label="'+esc(spoken(d,sl))+'"'+(inM?"":" disabled")+'><span>'+(+d.slice(8))+'</span><span class="cp-mb">'+sl.map(function(s){return '<i class="'+(s.status==="done"?"d":(s.status==="planned"?"p":(s.status==="open"?"o":"m")))+'"></i>'}).join("")+'</span>'+(inM?dots(d):"")+'</button>'}
      h+='<div class="cp-month"><div class="cp-mh">'+F.WD.map(function(w){return '<span>'+w+'</span>'}).join("")+'</div><div class="cp-mg">'+cells+'</div></div>'}
    h+=V.day?dayPanel(V.day):'<div class="m cp-hint">Tap a day to see the workout, meals and notes.</div>';
    return h+'<div class="cp-key"><span><i class="h-n f"></i>Nutrition</span><span><i class="h-s f"></i>Sleep</span><span><i class="h-st f"></i>Steps</span><span><i class="g"></i>Not logged</span><span class="m">A ring means under or over.</span></div></section>';
  }
  function exList(s){var ex=CP.exercises(C,s,S); if(!ex.length) return '<div class="m">The exercises are in Workout Builder.</div>'; return '<div class="cp-ex">'+ex.map(function(e){return '<div><b>'+esc(e[0])+'</b><span>'+esc(e[1])+(e[2]?" · "+esc(e[2]):"")+'</span>'+(e[4]?'<span class="m">Swapped from '+esc(e[4].from)+" · "+esc(e[4].why)+'</span>':"")+'</div>'}).join("")+'</div>'}
  function mealRows(L){return L.meals.map(function(m){return '<div class="cp-meal"><span class="m">'+F.tm(m.time)+'</span><div><b>'+m.meal+'</b> <span class="m">'+(m.via==="photo"?"photo":"text")+(m.edited?" · Edited, was "+esc(m.edited):"")+'</span><div>'+esc(m.text)+'</div><div class="m">'+m.p+" g protein · "+m.c+" g carbs · "+m.f+' g fat</div></div><b>'+F.num(m.kcal)+'</b></div>'}).join("")}
  function dayPanel(d){
    var sl=S.filter(function(s){return s.iso===d}), L=CP.logFor(C,d), today=d===TODAY, fut=d>TODAY, p=P();
    var h='<div class="cp-panel"><div class="ch"><h3>'+F.longd(d)+(today?' <span class="chip mist">Today</span>':"")+'</h3><button class="btn sm quiet" data-act="cpday" data-id="'+d+'">Close</button></div><div class="cp-tiles sm">';
    HAB().forEach(function(x){var k=x[0], t=tgt(k), v=fut?null:val(L,k);
      if(k==="kcal"&&!fut&&C.logs.n&&v==null){h+='<div class="cp-tile"><div class="cp-th"><span class="k">Food</span></div><div class="v">Nothing logged</div></div>'; return}
      var s=fut?"goal":(C.logs[x[2]]?CP.stat(k,v,t,today):"none");
      h+='<div class="cp-tile"><div class="cp-th"><span class="k">'+x[1]+'</span>'+sword(s)+'</div><div class="v">'+(v==null?(fut?fmtv(k,t):"No logs yet"):fmtv(k,v)+' <span class="m">of '+fmtv(k,t).replace(" h","")+'</span>')+'</div>'+(v==null?(fut?'<div class="m">Goal</div>':""):meter(v,t,s))+'</div>'});
    h+='</div><div class="cp-two">';
    if(!sl.length) h+='<div class="box">'+(d<TODAY?"Rest day, no workout planned.":'Rest day. Book a session and the next workout moves here. <button class="link" data-act="cpbook">Book session</button>')+'</div>';
    sl.forEach(function(s){
      var tag={done:["Done","ok"],planned:[today?"Today":"Planned","mist"],open:["Open","warn"],missed:["Missed","warn"],late_cancel:["Late cancel","warn"]}[s.status];
      var lw=!s.workout||s.status==="missed"||s.status==="late_cancel"?"":(M.live.has(PID,s.iso)?'<button class="btn sm" data-act="lwopen" data-id="'+PID+"|"+s.iso+'">View the logged sets</button>':(s.iso===TODAY&&s.status!=="done"?'<button class="btn sm hl" data-act="lwopen" data-id="'+PID+"|"+s.iso+'">Start workout</button>':""));
      h+='<div class="box"><div class="cp-boxtop"><span class="chip '+tag[1]+'">'+tag[0]+'</span>'+lw+'</div><div class="t" style="margin-top:6px">'+(s.workout?"Workout "+s.workout+(s.wname?" · "+esc(s.wname):""):"Session")+'</div><div class="m">'+(s.kind==="solo"?"On "+pr().pos+" own, on a training day":F.tm(s.time)+" with "+esc(s.coach||""))+(s.prog?" · "+esc(s.prog.name):"")+'</div>';
      if(s.status==="missed"||s.status==="late_cancel") h+='<div style="margin-top:6px">'+esc(s.reason||"")+(s.movedTo?". Moved to "+F.wd(s.movedTo)+".":".")+'</div>';
      else {
        if(s.movedFrom) h+='<div class="m" style="margin-top:4px">Moved here from '+F.wd(s.movedFrom)+'.</div>';
        if(s.status==="open") h+=s.kind==="solo"?'<div style="margin-top:6px">'+esc(p.first)+' has not logged this workout yet.</div>':'<div style="margin-top:6px">'+(s.checkedIn?"Checked in. Not checked out yet.":"Not checked out yet.")+' <button class="btn sm" data-act="cpout" data-id="'+(s.appt?s.appt.id:"")+'">Check out</button></div>';
        h+=exList(s);
      }
      h+='</div>'});
    if(!fut&&C.tracks.n&&C.logs.n&&L&&L.meals&&L.meals.length) h+='<div class="box"><div class="t">'+M.plural(L.meals.length,"meal")+(today?" so far":"")+" · "+F.num(L.kcal)+' kcal</div><div class="cp-mm">'+[["protein","Protein","p"],["carbs","Carbs","c"],["fat","Fat","f"]].map(function(m){var s=CP.stat(m[0],L[m[2]],tgt(m[0]),today); return '<div><span>'+m[1]+'</span>'+meter(L[m[2]],tgt(m[0]),s)+'<span>'+L[m[2]]+" / "+tgt(m[0])+' g</span>'+(today?"":sword(s))+'</div>'}).join("")+'</div>'+mealRows(L)+'</div>';
    h+='</div>';
    var nd=C.notes.filter(function(n){return n.iso===d}); if(nd.length) h+='<div class="k" style="margin-top:12px">Notes that day</div>'+nd.map(function(n){return '<div class="cp-note pinned" style="margin-top:6px">'+esc(n.text)+'<div class="m">'+esc(firstName(n.by))+'</div></div>'}).join("");
    return h+'</div>';
  }
  /* ---------- the five rows ---------- */
  function monotonePath(xy){
    var n=xy.length;
    if(!n) return "";
    var d="M"+xy[0].join(",");
    if(n<3) return n===2?d+" L"+xy[1].join(","):d;

    var width=[], slope=[], tangent=[], i;
    for(i=0;i<n-1;i++){
      width[i]=xy[i+1][0]-xy[i][0];
      slope[i]=width[i]?(xy[i+1][1]-xy[i][1])/width[i]:0;
    }
    tangent[0]=slope[0]; tangent[n-1]=slope[n-2];
    for(i=1;i<n-1;i++){
      var left=slope[i-1], right=slope[i];
      tangent[i]=left*right>0?(left+right)/2:0;
    }
    // The Fritsch–Carlson bound prevents overshoot even across very unequal date gaps.
    for(i=0;i<n-1;i++){
      if(!slope[i]) continue;
      var norm=Math.hypot(tangent[i]/slope[i],tangent[i+1]/slope[i]);
      if(norm>3){tangent[i]*=3/norm; tangent[i+1]*=3/norm}
    }
    for(i=0;i<n-1;i++){
      var a=xy[i], b=xy[i+1], h=width[i]/3;
      // Same-date measurements have a real vertical segment, not an invented date gap.
      if(!h){d+=" L"+b.join(","); continue}
      d+=" C"+[a[0]+h,a[1]+h*tangent[i]]+" "+[b[0]-h,b[1]-h*tangent[i+1]]+" "+b.join(",");
    }
    return d;
  }
  function spark(pts,w,h){
    if(!pts.length) return "";
    var vs=pts.map(function(p){return p[1]}), lo=Math.min.apply(null,vs), hi=Math.max.apply(null,vs);
    var start=pts[0][0], days=F.diff(start,pts[pts.length-1][0]);
    var xy=pts.map(function(p){return [days?2+F.diff(start,p[0])/days*(w-4):w/2,pts.length===1?h/2:h-3-(p[1]-lo)/(hi-lo||1)*(h-6)]});
    return '<svg class="cp-spark" viewBox="0 0 '+w+" "+h+'" width="'+w+'" height="'+h+'" aria-hidden="true">'+(xy.length===1?'<circle cx="'+xy[0][0]+'" cy="'+xy[0][1]+'" r="2" fill="#0B5A78"/>':'<path d="'+monotonePath(xy)+'" fill="none" stroke="#0B5A78" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')+'</svg>';
  }
  function cur(){return CP.progOn(C,TODAY)}
  function charted(){var ord={Strength:0,Tests:1,Body:2,Activity:3,"Check-ins":4}; return C.results.filter(function(r){return !r.archived}).sort(function(a,b){return ord[a.kind]-ord[b.kind]})}
  function change(r){var a=r.pts[0], b=r.pts[r.pts.length-1], d=Math.round((b[1]-a[1])*10)/10, good=r.better==="steady"?"flat":((r.better==="up")===(d>0)?"good":(d===0?"flat":"bad")); return {d:d,cls:good,text:(d>0?"+":"")+d+(r.unit&&r.unit!=="%"?" "+r.unit:r.unit)+" since "+F.sd(a[0])}}
  function last7(){var o=[],i; for(i=7;i>=1;i--) o.push(F.add(TODAY,-i)); return o}
  function rowHead(k,title,sum,pic){return '<button class="cp-rowh" data-act="cprow" data-id="'+k+'" aria-expanded="'+!!V.rows[k]+'"><span class="cp-rt"><b>'+title+'</b><span class="m">'+sum+'</span></span>'+(pic||"")+'<span class="cp-chev" aria-hidden="true">'+(V.rows[k]?"&#9652;":"&#9662;")+'</span></button>'}
  function programRow(){
    var g=cur(), ns=S.filter(function(s){return s.status==="planned"&&s.workout})[0], p=P();
    var sum=g?esc(g.name)+" · week "+(Math.floor(F.diff(g.start,TODAY)/7)+1)+(ns?" · next Workout "+ns.workout+" "+(ns.iso===TODAY?"today":F.WD[F.dow(ns.iso)]):""):"No program yet";
    var h='<section class="card cp-row">'+rowHead("program","Program",sum); if(!V.rows.program) return h+'</section>';
    h+='<div class="cp-rb">';
    if(!g) return h+'<div class="empty"><span>No program yet. Booked sessions show on the calendar without a workout.</span><button class="btn sm" data-act="go" data-id="workouts">Open in Workout Builder</button></div></div></section>';
    var ended=S.filter(function(s){return s.prog===g&&s.status!=="planned"}), doneN=ended.filter(function(s){return s.status==="done"}).length, tab=V.wk||(ns&&ns.prog===g?ns.workout:g.rot[0]), W=g.workouts||{};
    h+='<div class="ch"><div><div class="t">'+esc(g.name)+'</div><div class="m">'+esc(g.focus)+'</div></div><div class="m">Week '+(Math.floor(F.diff(g.start,TODAY)/7)+1)+" since "+F.sd(g.start)+" · "+doneN+" of "+ended.length+' workouts done</div></div><div class="seg" role="tablist">'+g.rot.map(function(w){return '<button data-act="cpwk" data-id="'+w+'" aria-pressed="'+(tab===w)+'">'+w+(W[w]?" · "+esc(W[w].name):"")+'</button>'}).join("")+'</div>';
    var fake={prog:g,workout:tab,status:"planned"}, real=S.filter(function(s){return s.prog===g&&s.workout===tab&&s.status==="planned"})[0]; h+=exList(real||fake);
    h+='<div class="acts" style="margin-top:12px"><button class="btn sm hl" data-act="lwopen" data-id="'+PID+"||"+tab+'">Start Workout '+tab+'</button><button class="btn sm" data-act="go" data-id="workouts">Open in Workout Builder</button><button class="btn sm" data-act="cpadjust">Ask Milton to adjust</button></div>';
    /* history */
    var t0=C.programs[0].start, span=F.diff(t0,TODAY)*1.08, pct=function(iso){return Math.max(0,Math.min(100,F.diff(t0,iso)/span*100))};
    h+='<div class="k" style="margin-top:18px">Program history</div><div class="cp-tlw"><div class="cp-tl">'+C.programs.map(function(x,i){var a=pct(x.start), b=pct(x.end||TODAY); return '<button class="cp-seg'+(x===g?" now":"")+(V.prog===i?" on":"")+'" style="left:'+a+"%;width:"+Math.max(3,b-a)+'%" data-act="cpprog" data-id="'+i+'" title="'+esc(x.name)+'">'+esc(x.name)+'</button>'}).join("")+C.gaps.map(function(x){return '<span class="cp-gap" style="left:'+pct(x.start)+"%;width:"+Math.max(1,pct(x.end)-pct(x.start))+'%" title="'+esc(x.name)+'"></span>'}).join("")+'</div><div class="cp-ax">'+(function(){var o="", d=t0.slice(0,8)+"01", n=0; while(d<=TODAY&&n<40){ if(d>=t0) o+='<span style="left:'+pct(d)+'%">'+F.MON[+d.slice(5,7)-1]+'</span>'; var m=+d.slice(5,7), y=+d.slice(0,4); m++; if(m>12){m=1;y++} d=y+"-"+("0"+m).slice(-2)+"-01"; n++} return o})()+'</div></div><div class="acts" style="margin-top:8px"><button class="btn sm" data-act="cpdraft">Draft an update</button></div>';
    if(V.prog!=null){var x=C.programs[V.prog], e=x.end||TODAY, sl=S.filter(function(s){return s.prog===x&&s.status!=="planned"}), wk=Math.max(1,Math.round(F.diff(x.start,e)/7));
      h+='<div class="box" style="margin-top:10px"><div class="t">'+esc(x.name)+(x===g?' <span class="chip mist">Now</span>':"")+'</div><div class="m">'+F.sd(x.start)+" to "+(x.end?F.sd(x.end):"today")+" · "+M.plural(wk,"week")+" · "+sl.filter(function(s){return s.status==="done"}).length+" of "+sl.length+' workouts done</div><div style="margin-top:6px">'+esc(x.focus)+'</div>'+(x.why?'<div style="margin-top:8px"><span class="k">Why it changed</span><div>'+esc(x.why)+' <span class="m">'+esc(firstName(x.whyBy))+" · "+F.sd(x.whyDay)+'</span></div></div>':"");
      var kr=charted().map(function(r){var inr=r.pts.filter(function(pt){return pt[0]>=x.start&&pt[0]<=e}); if(inr.length<2) return ""; var a=inr[0][1], b=inr[inr.length-1][1], d=Math.round((b-a)*10)/10, good=r.better==="steady"?"flat":((r.better==="up")===(d>0)?"good":"bad"); return '<div>'+esc(r.label)+": "+a+(r.unit?" "+r.unit:"")+" to "+b+(r.unit?" "+r.unit:"")+' <b class="cp-d '+good+'">'+(d>0?"+":"")+d+'</b></div>'}).join("");
      if(kr) h+='<div style="margin-top:8px"><span class="k">Key results</span>'+kr+'</div>'; h+='</div>'}
    return h+'</div></section>';
  }
  function nutritionRow(){
    var p=P(), ds7=last7(), a7=C.logs.n?avg(ds7.concat([TODAY]),"kcal"):null, tl=CP.logFor(C,TODAY);
    var sum=!C.tracks.n?"Not logging meals yet":(!C.logs.n?"Targets set, no meals logged yet":"Calories "+(a7?F.num(a7):"none")+" a day of "+F.num(tgt("kcal"))+", past week · "+M.plural(tl.meals.length,"meal")+" logged today");
    var pic=C.tracks.n&&C.logs.n?'<span class="cp-mini" aria-hidden="true">'+ds7.map(function(d){var v=val(CP.logFor(C,d),"kcal"), s=dayStat(d,"kcal"); return '<i class="'+(s==="hit"?"":"w")+'" style="height:'+(v?Math.min(100,Math.round(v/tgt("kcal")*70)):4)+'%"></i>'}).join("")+'</span>':"";
    var h='<section class="card cp-row">'+rowHead("nutrition","Nutrition",sum,pic); if(!V.rows.nutrition) return h+'</section>';
    h+='<div class="cp-rb">';
    if(!C.tracks.n||!C.logs.n) return h+'<div class="empty"><span>'+(!C.tracks.n?esc(p.first)+" is not logging meals in the app.":"Targets are set: "+F.num(tgt("kcal"))+" kcal a day, with "+tgt("protein")+" g protein, "+tgt("carbs")+" g carbs and "+tgt("fat")+" g fat.")+'</span><span class="acts"><button class="btn sm" data-act="cpinvite"'+(C.invited?" disabled":"")+'>'+(C.invited?"Invite sent":"Invite "+esc(pr().name?p.first:pr().obj)+" to log meals")+'</button><button class="btn sm" data-act="cpwm" data-id="targets">'+(C.tracks.n?"Edit targets":"Set targets")+'</button></span></div></div></section>';
    var n=V.nrange, ds=[], i; for(i=n;i>=1;i--) ds.push(F.add(TODAY,-i)); var logged=ds.filter(function(d){return val(CP.logFor(C,d),"kcal")!=null}).length, ak=avg(ds.concat([TODAY]),"kcal"), sk=CP.stat("kcal",ak,tgt("kcal"),false);
    h+='<div class="rbar"><div class="seg">'+[7,30].map(function(x){return '<button data-act="cpnr" data-id="'+x+'" aria-pressed="'+(n===x)+'">'+x+' days</button>'}).join("")+'</div><span class="sp"></span><button class="btn sm" data-act="cpwm" data-id="targets">Edit targets</button></div><div class="cp-tiles" style="margin-top:10px"><div class="cp-tile"><div class="cp-th"><span class="k">Calories a day</span>'+sword(sk)+'</div><div class="v">'+F.num(ak)+' <span class="m">of '+F.num(tgt("kcal"))+'</span></div>'+meter(ak,tgt("kcal"),sk)+'</div><div class="cp-tile"><div class="cp-th"><span class="k">Days logged</span><span class="cp-st s-plain">'+(logged===n?"Every day":(n-logged)+" missed")+'</span></div><div class="v">'+logged+' <span class="m">of '+n+'</span></div><span class="cp-segs">'+ds.map(function(d){return '<i class="'+(val(CP.logFor(C,d),"kcal")!=null?"d":"m")+'"></i>'}).join("")+'</span></div></div>';
    h+='<div class="cp-macros" style="margin-top:10px"><div class="k">Macros, daily average</div><div class="cp-mrow">'+[["protein","Protein"],["carbs","Carbs"],["fat","Fat"]].map(function(m){var a=avg(ds.concat([TODAY]),m[0]), t=tgt(m[0]), s=CP.stat(m[0],a,t,false); return '<div><div class="cp-th"><span>'+m[1]+'</span>'+sword(s)+'</div><b>'+Math.round(a)+' g <span class="m">of '+t+'</span></b>'+meter(a,t,s)+'</div>'}).join("")+'</div></div>';
    var mk=V.nmetric, unit=mk==="kcal"?"kcal":"g", goal=tgt(mk), all=ds.concat([TODAY]), vals=all.map(function(d){return val(CP.logFor(C,d),mk)}), top=Math.max(goal*1.15,Math.max.apply(null,vals.map(function(v){return v||0})))*1.12, sel=V.nday||TODAY;
    h+='<div class="rbar" style="margin-top:14px"><div class="seg">'+[["kcal","Calories"],["protein","Protein"],["carbs","Carbs"],["fat","Fat"]].map(function(x){return '<button data-act="cpnm" data-id="'+x[0]+'" aria-pressed="'+(mk===x[0])+'">'+x[1]+'</button>'}).join("")+'</div><span class="m">Dashed line: '+F.num(goal)+" "+unit+' goal</span></div><div class="cp-bars n'+n+'"><span class="cp-goal" style="bottom:'+(goal/top*100)+'%"></span>'+all.map(function(d,ix){var v=vals[ix], s=CP.stat(mk,v,goal,d===TODAY); return '<button class="cp-bar'+(sel===d?" on":"")+'" data-act="cpnd" data-id="'+d+'" aria-label="'+F.wd(d)+": "+(v==null?"no log":F.num(v)+" "+unit+", "+SW[s].toLowerCase())+'" title="'+F.wd(d)+": "+(v==null?"No log":F.num(v)+" "+unit)+'">'+(n===7&&v!=null?'<span class="cp-bv">'+F.num(v)+'</span>':"")+'<i class="'+(v==null?"nolog":(d===TODAY?"today":(s==="hit"?"":"w")))+'" style="height:'+(v==null?2:Math.max(3,v/top*100))+'%"></i><span class="cp-bl">'+(n===7||ix%7===0||d===TODAY?(n===7?F.WD[F.dow(d)]+" "+(+d.slice(8)):F.sd(d)):"")+'</span></button>'}).join("")+'</div>';
    var L=CP.logFor(C,sel); h+='<div class="k" style="margin-top:14px">'+F.rel(sel)+'</div>'+(L.meals.length?'<div class="m">'+M.plural(L.meals.length,"meal")+(sel===TODAY?" so far":"")+" · "+F.num(L.kcal)+" kcal · "+L.p+" g protein · "+L.c+" g carbs · "+L.f+' g fat</div>'+mealRows(L):'<div class="m">Nothing logged that day.</div>');
    return h+'</div></section>';
  }
  function chart(r){
    var W=660,H=240,l=44,rt=16,t=16,b=30, pts=r.pts, x0=F.add(pts[0][0],-5), sp=Math.max(1,F.diff(x0,TODAY)), vs=pts.map(function(p){return p[1]}), lo=Math.min.apply(null,vs), hi=Math.max.apply(null,vs), pad=(hi-lo||hi||1)*0.2; lo=Math.max(0,lo-pad); hi=hi+pad;
    var X=function(iso){return l+F.diff(x0,iso)/sp*(W-l-rt)}, Y=function(v){return t+(1-(v-lo)/(hi-lo))*(H-t-b)}, g=cur();
    var bands=C.programs.map(function(x){var a=Math.max(X(x.start),l), e=Math.min(X(x.end||TODAY),W-rt); if(e<=a) return ""; return '<rect x="'+a.toFixed(1)+'" y="'+t+'" width="'+(e-a).toFixed(1)+'" height="'+(H-t-b)+'" fill="'+(x===g?"#C5DFEA":"#EDF2F6")+'" opacity="'+(x===g?".55":".8")+'"/>'+(e-a>90?'<text x="'+(a+6).toFixed(1)+'" y="'+(t+14)+'" font-size="11" fill="#5B6F80">'+esc(x.name)+'</text>':"")}).join("");
    var ticks="", i; for(i=0;i<=3;i++){var v=lo+(hi-lo)*i/3; ticks+='<line x1="'+l+'" x2="'+(W-rt)+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="#DFE7EE"/><text x="'+(l-6)+'" y="'+(Y(v)+4).toFixed(1)+'" font-size="11" text-anchor="end" fill="#5B6F80">'+(Math.round(v*10)/10)+'</text>'}
    var months="", d=x0.slice(0,8)+"01", n=0; while(d<=TODAY&&n<30){ if(d>=x0) months+='<text x="'+X(d).toFixed(1)+'" y="'+(H-10)+'" font-size="11" fill="#5B6F80">'+F.MON[+d.slice(5,7)-1]+'</text>'; var m=+d.slice(5,7), y=+d.slice(0,4); m++; if(m>12){m=1;y++} d=y+"-"+("0"+m).slice(-2)+"-01"; n++}
    var xy=pts.map(function(p){return [+X(p[0]).toFixed(1),+Y(p[1]).toFixed(1)]}), paths="";
    if(xy.length>1){
      var line=monotonePath(xy), baseline=H-b;
      var area="M"+[xy[0][0],baseline]+" L"+line.slice(1)+" L"+[xy[xy.length-1][0],baseline]+" Z";
      paths='<path fill="#0B5A78" opacity=".08" d="'+area+'"/><path fill="none" stroke="#0B5A78" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="'+line+'"/>';
    }
    var dots=pts.map(function(p,ix){
      var lastp=ix===pts.length-1, g2=CP.progOn(C,p[0]), x=xy[ix][0], y=xy[ix][1];
      var label=esc(p[1]+(r.unit?" "+r.unit:"")+", "+F.sd(p[0])+(g2?", "+g2.name:""));
      return '<circle cx="'+x+'" cy="'+y+'" r="'+(lastp?5:4)+'" fill="#0B5A78" stroke="#fff" stroke-width="1.5" role="img" tabindex="'+(ix===0?0:-1)+'" aria-label="'+label+'"/>'+(ix===0||lastp?'<text x="'+x+'" y="'+(y-9).toFixed(1)+'" font-size="12" font-weight="600" text-anchor="'+(lastp?"end":"start")+'" fill="#0D2B40">'+p[1]+'</text>':"");
    }).join("");
    var guide='<line class="cp-chart-guide" y1="'+t+'" y2="'+(H-b)+'" stroke="#5B6F80" stroke-dasharray="3 3" visibility="hidden" pointer-events="none" aria-hidden="true"/>';
    return '<div class="cp-chart-frame"><svg class="cp-chart" viewBox="0 0 '+W+" "+H+'" role="group" aria-label="'+esc(r.label+" from "+pts[0][1]+" to "+pts[pts.length-1][1]+" "+r.unit)+'. Use left and right arrow keys to explore results.">'+bands+ticks+months+paths+guide+dots+'</svg><span class="cp-chart-tip" aria-hidden="true" hidden></span></div>';
  }
  function bindResultChart(){
    var svg=document.querySelector(".cp-chart");
    if(!svg) return;
    var dots=Array.from(svg.querySelectorAll("circle")), guide=svg.querySelector(".cp-chart-guide"), tip=svg.nextElementSibling, active=null;
    function show(dot){
      if(active===dot) return;
      active=dot;
      guide.setAttribute("visibility",dot?"visible":"hidden"); tip.hidden=!dot;
      if(!dot) return;
      var x=Number(dot.getAttribute("cx")), y=Number(dot.getAttribute("cy")), box=svg.viewBox.baseVal;
      var xp=100*x/box.width, yp=100*y/box.height;
      guide.setAttribute("x1",x); guide.setAttribute("x2",x);
      tip.textContent=dot.getAttribute("aria-label");
      tip.style.left=xp+"%"; tip.style.top=yp+"%";
      tip.style.transform="translate("+(-xp)+"%, "+(yp<30?"8px":"calc(-100% - 8px)")+")";
    }
    function inspect(event){
      if(event.target.tagName==="circle") return show(event.target);
      var ctm=svg.getScreenCTM(); if(!ctm) return;
      var at=new DOMPoint(event.clientX,event.clientY).matrixTransform(ctm.inverse());
      show(dots.reduce(function(best,dot){
        var dx=Math.abs(dot.cx.baseVal.value-at.x), bestDx=Math.abs(best.cx.baseVal.value-at.x);
        return dx<bestDx||(dx===bestDx&&Math.abs(dot.cy.baseVal.value-at.y)<Math.abs(best.cy.baseVal.value-at.y))?dot:best;
      }));
    }
    svg.onpointermove=svg.onpointerdown=inspect;
    svg.onpointerleave=function(event){if(event.pointerType!=="touch") show(dots.includes(document.activeElement)?document.activeElement:null)};
    var tabStop=dots[0];
    svg.addEventListener("focusin",function(event){
      if(!dots.includes(event.target)) return;
      tabStop.setAttribute("tabindex","-1"); tabStop=event.target; tabStop.setAttribute("tabindex","0"); show(tabStop);
    });
    svg.addEventListener("focusout",function(event){if(!svg.contains(event.relatedTarget)) show(null)});
    svg.onkeydown=function(event){
      if(event.key==="Escape"){show(null); return}
      if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight") return;
      var i=dots.indexOf(event.target); if(i<0) return;
      event.preventDefault();
      var next=dots[Math.max(0,Math.min(dots.length-1,i+(event.key==="ArrowRight"?1:-1)))];
      next.focus({preventScroll:true}); show(next);
    };
  }
  var HOW={workouts:"From "+"logged workouts",tests:"Recorded on test days",check_ins:"Recorded at check-ins",milton_asks:"Milton asks the client",files:"Read from uploaded files",phone:"From a phone or watch"};
  function figure(pose,tone){return '<svg viewBox="0 0 120 180" class="cp-fig" aria-hidden="true"><rect width="120" height="180" rx="10" fill="'+(tone?"#E5F2F7":"#EDF2F6")+'"/><circle cx="60" cy="38" r="16" fill="#8DBBD0"/><path d="'+(pose==="Side"?"M52 60h16l4 54-6 50h-10l-6-50z":"M36 62h48l-6 54 2 48H66l-6-40-6 40H40l2-48z")+'" fill="#8DBBD0"/></svg>'}
  function progressRow(){
    var p=P(), R=charted(), f=R.find(function(r){return r.pts.length>1})||R.find(function(r){return r.pts.length});
    var sum=f?esc(f.label)+" "+f.pts[f.pts.length-1][1]+(f.unit?" "+esc(f.unit):"")+", "+(f.pts.length>1?esc(change(f).text):"first result "+F.sd(f.pts[0][0])):(R.length?"Results are set up, waiting on the first ones":"No results charted yet");
    var h='<section class="card cp-row">'+rowHead("progress","Progress",sum,f?spark(f.pts.slice(-12),72,28):""); if(!V.rows.progress) return h+'</section>';
    h+='<div class="cp-rb"><div class="cp-goals">'+(C.goals.client||C.goals.coach?'<div class="box"><div class="k">'+Pos()+' goal</div><div>'+(C.goals.client?"&ldquo;"+esc(C.goals.client)+"&rdquo;":'<span class="m">Not set</span>')+'</div></div><div class="box"><div class="k">Coach goal</div><div>'+(C.goals.coach?esc(C.goals.coach):'<span class="m">Not set</span>')+'</div></div><div class="m" style="grid-column:1/-1">Set by '+esc(firstName(C.goals.by||M.you().name))+(C.goals.on?" on "+F.sd(C.goals.on):"")+'. <button class="link" data-act="cpwm" data-id="goals">Edit</button></div>':'<div class="empty" style="grid-column:1/-1"><span>No goals yet.</span><button class="btn sm" data-act="cpwm" data-id="goals">Set goals</button></div>')+'</div>';
    h+='<div class="seg" style="margin-top:14px">'+[["results","Results"],["media","Photos and videos"],["files","Files"]].map(function(x){return '<button data-act="cpptab" data-id="'+x[0]+'" aria-pressed="'+(V.ptab===x[0])+'">'+x[1]+'</button>'}).join("")+'</div>';
    if(V.ptab==="results"){
      h+='<div class="cp-rtiles">'+R.map(function(r){var n=r.pts.length, lastv=n?r.pts[n-1][1]:null, ch=n>1?change(r):null;
        return '<button class="cp-tile'+(V.res===r.key?" on":"")+'" data-act="cpres" data-id="'+r.key+'"><div class="k">'+esc(r.label)+'</div>'+(n?'<div class="v">'+lastv+' <span class="m">'+esc(r.unit)+'</span></div>'+spark(r.pts.slice(-12),110,26)+'<div class="cp-d '+(ch?ch.cls:"flat")+'">'+(ch?(ch.d>0?"&#9650; ":(ch.d<0?"&#9660; ":""))+esc(ch.text.replace(/^[+-]/,"")):"First result "+F.sd(r.pts[0][0]))+'</div>':'<div class="v">No results yet</div><div class="m">'+HOW[r.how]+'</div>')+'</button>'}).join("")+'<button class="cp-tile add" data-act="cpwm" data-id="results"><div class="k">Choose results</div><div class="m">Add, edit or stop charting</div></button></div>';
      var r=R.filter(function(x){return x.key===V.res})[0];
      if(r){h+='<div class="box" style="margin-top:10px"><div class="ch"><div><div class="t">'+esc(r.label)+'</div><div class="m">'+esc(r.sub||"")+(r.pts.length>1?" · "+r.pts[0][1]+" to "+r.pts[r.pts.length-1][1]+(r.unit?" "+r.unit:"")+" since "+F.sd(r.pts[0][0]):"")+'</div></div><div class="seg"><button data-act="cprv" data-id="chart" aria-pressed="'+(V.rview==="chart")+'">Chart</button><button data-act="cprv" data-id="table" aria-pressed="'+(V.rview==="table")+'">Table</button></div></div>';
        if(!r.pts.length) h+='<div class="m">No '+esc(r.label.toLowerCase())+" results yet. "+HOW[r.how]+'. The first result starts the chart.</div>';
        else if(V.rview==="chart") h+=chart(r)+'<div class="m">Shaded blocks are '+pr().pos+' programs. Hover a point to read each result.</div>';
        else h+='<div class="tw"><table><thead><tr><th>Date</th><th>Result</th><th>Program</th></tr></thead><tbody>'+r.pts.slice().reverse().map(function(pt){var g=CP.progOn(C,pt[0]); return '<tr><td>'+F.sd(pt[0])+'</td><td><b>'+pt[1]+"</b> "+esc(r.unit)+'</td><td>'+(g?esc(g.name):"")+'</td></tr>'}).join("")+'</tbody></table></div>';
        h+='<div class="m" style="margin-top:8px">'+esc(r.by==="Milton"?"Milton":firstName(r.by))+" added it on "+F.sd(r.on)+". "+esc(r.why)+". "+HOW[r.how]+'. <button class="link" data-act="cpwm" data-id="results:'+r.key+'">Edit</button></div></div>'}
    } else if(V.ptab==="media"){
      var md=C.media, ph=V.mkind==="photos", sets=md.sets, lastSet=sets[sets.length-1], due=lastSet?F.add(lastSet,28):null;
      h+='<div class="rbar" style="margin-top:12px"><div class="seg"><button data-act="cpmk" data-id="photos" aria-pressed="'+ph+'">Progress photos <span class="m">'+sets.length+'</span></button><button data-act="cpmk" data-id="videos" aria-pressed="'+!ph+'">Movement videos <span class="m">'+md.videos.length+'</span></button></div><span class="sp"></span><button class="btn sm" data-act="cpcap" data-id="'+(ph?"photo":"video")+'">'+(ph?"Take photos":"Record video")+'</button></div>';
      if(ph){
        if(!sets.length) h+='<div class="none">No progress photos of '+esc(p.first)+" yet. Front, side and back, about every 4 weeks. The first time, "+esc(p.first)+' agrees before you take them.</div>';
        else {var bf=V.before||(sets.length>3?sets[1]:sets[0]), af=V.after||lastSet;
          h+='<div class="m" style="margin-top:8px">Last set '+F.sd(lastSet)+' · <span'+(due<=TODAY?' style="color:var(--warn);font-weight:600">next set is due now':">next set due "+F.sd(due))+'</span></div><div class="rbar" style="margin-top:8px"><div class="seg">'+["Front","Side","Back"].map(function(x){return '<button data-act="cppose" data-id="'+x+'" aria-pressed="'+(V.pose===x)+'">'+x+'</button>'}).join("")+'</div>'+(sets.length>1?'<label class="m" for="cpBf">Before</label><select class="csel" id="cpBf" data-cpset="before">'+sets.map(function(s){return '<option value="'+s+'"'+(s===bf?" selected":"")+'>'+F.sd(s)+'</option>'}).join("")+'</select><label class="m" for="cpAf">After</label><select class="csel" id="cpAf" data-cpset="after">'+sets.map(function(s){return '<option value="'+s+'"'+(s===af?" selected":"")+'>'+F.sd(s)+'</option>'}).join("")+'</select>':"")+'</div>';
          h+=sets.length>1?'<div class="cp-cmp"><div>'+figure(V.pose,false)+'<div class="m">'+F.sd(bf)+'</div></div><div>'+figure(V.pose,true)+'<div class="m">'+F.sd(af)+'</div></div><div class="cp-cmpr">'+charted().map(function(r){var a=r.pts.filter(function(x){return x[0]<=bf}).pop(), b=r.pts.filter(function(x){return x[0]<=af}).pop(); if(!a||!b||a===b) return ""; var d=Math.round((b[1]-a[1])*10)/10; return '<div>'+esc(r.label)+" "+a[1]+" to "+b[1]+(r.unit?" "+r.unit:"")+' <b>'+(d>0?"+":"")+d+'</b></div>'}).join("")+'<div class="m">Example figures stand in for the photos in this prototype.</div></div></div>':'<div class="cp-cmp"><div>'+figure(V.pose,true)+'<div class="m">'+F.sd(lastSet)+'</div></div><div class="m">Take another set to compare side by side.</div></div>'}
      } else h+=md.videos.length?'<div class="cp-cmp">'+md.videos.slice(-2).map(function(v,i){return '<div><div class="cp-vid">&#9654;</div><div class="m">'+esc(v[1])+" · "+F.sd(v[0])+'</div></div>'}).join("")+(md.videos.length<2?'<div class="m">Record another to compare side by side.</div>':"")+'</div>':'<div class="none">No movement videos of '+esc(p.first)+' yet. One clip, up to 59 seconds.</div>';
    } else h+=C.files.length?C.files.map(function(f){return '<div class="row"><div class="what"><div class="t">'+esc(f.name)+'</div><div class="m">'+F.sd(f.iso)+" · "+f.type+". Milton read it: "+esc(f.got)+'</div></div><button class="btn sm" data-act="go" data-id="library">Open</button></div>'}).join(""):'<div class="none">No files for '+esc(p.first)+' yet.</div>';
    return h+'</div></section>';
  }
  var TAG={training:"Training",test:"Test",program:"Program",booking:"Booking",photo:"Photos",note:"Note",message:"Message",milton:"Milton",account:"Account",nutrition:"Nutrition"}, FILT={training:"training",test:"training",program:"training",booking:"training",photo:"training",note:"notes",message:"messages",milton:"messages",account:"account",nutrition:"nutrition"};
  function events(){
    var E=C.events.slice(), p=P();
    S.forEach(function(s){ if(s.iso>TODAY||s.status==="planned") return; var w=s.workout?"Workout "+s.workout:"Session", who=s.kind==="solo"?"on "+pr().pos+" own":"with "+firstName(s.coach||"");
      E.push({iso:s.iso,t:"training",time:s.time!=null?F.tm(s.time):"",ord:s.time||0,text:s.status==="done"?"<b>Done:</b> "+w+" "+who+(s.movedFrom?". Moved from "+F.wd(s.movedFrom):"")+".":(s.status==="open"?"<b>Open:</b> "+w+" "+who+". "+(s.kind==="solo"?"Not logged yet.":"Not checked out yet."):"<b>"+(s.status==="late_cancel"?"Late cancel":"Missed")+":</b> "+w+" "+who+". "+esc(s.reason||"")+"."+(s.movedTo?" Moved to "+F.wd(s.movedTo)+".":""))})});
    C.notes.forEach(function(n){E.push({iso:n.iso,t:"note",time:"",ord:600,text:"<b>"+esc(n.by===M.you().name?"You":n.by)+"</b> added a "+(n.pinned?"pinned ":"")+"note: "+esc(n.text)})});
    if(C.tracks.n&&C.logs.n){var i; for(i=0;i<45;i++){var d=F.add(TODAY,-i), L=CP.logFor(C,d); if(L.meals&&L.meals.length) E.push({iso:d,t:"nutrition",time:"",ord:1300,text:"<b>"+M.plural(L.meals.length,"meal")+"</b> · "+F.num(L.kcal)+" kcal · "+L.p+" g protein"+(L.meals.some(function(m){return m.edited})?" · 1 edited":"")})}}
    return E.sort(function(a,b){return a.iso===b.iso?((b.fresh?1:0)-(a.fresh?1:0)||(b.ord||0)-(a.ord||0)):(a.iso<b.iso?1:-1)});
  }
  function activityRow(){
    var E=events(), top=E[0], sum=top?F.rel(top.iso)+": "+top.text.replace(/<[^>]+>/g,"").slice(0,64)+(top.text.length>70?"...":""):"Nothing yet";
    var h='<section class="card cp-row">'+rowHead("activity","Activity",sum); if(!V.rows.activity) return h+'</section>';
    var fl=[["all","All"],["training","Training"]].concat(C.tracks.n&&C.logs.n?[["nutrition","Nutrition"]]:[]).concat([["notes","Notes"],["messages","Messages"],["account","Account"]]);
    var since=F.add(TODAY,-V.adays), L=E.filter(function(e){return e.iso>=since&&(V.afilt==="all"||FILT[e.t]===V.afilt)}), first=E.length?E[E.length-1].iso:TODAY, day=null;
    h+='<div class="cp-rb"><div class="filters" style="margin:0;padding:0">'+fl.map(function(x){return '<button data-act="cpaf" data-id="'+x[0]+'" aria-pressed="'+(V.afilt===x[0])+'">'+x[1]+'</button>'}).join("")+'</div>';
    if(!L.length) h+='<div class="none">Nothing in these days. Try All or show older activity.</div>';
    L.forEach(function(e){ if(e.iso!==day){day=e.iso; h+='<div class="k" style="margin-top:12px">'+F.rel(day)+'</div>'} h+='<div class="cp-ev'+(e.fresh?" in":"")+'"><span class="chip '+(e.t==="note"?"warn":(e.t==="milton"?"glow":""))+'">'+TAG[e.t]+'</span><span>'+e.text+'</span><span class="m">'+esc(e.time||"")+'</span></div>'});
    h+=since>first?'<div style="margin-top:12px"><button class="btn sm" data-act="cpmore">Show 10 more days</button></div>':'<div class="m" style="margin-top:12px">That is everything since '+F.sd(first)+'.</div>';
    return h+'</div></section>';
  }
  var APP=[["program","Show {pos} program","{Name} sees published workouts before each session."],["ask","Let Milton build workouts on request","Off keeps {name} on your plan. Milton still answers questions."],["rule","Hide the program while paused or with nothing booked for 21 days","Scheduling, reminders and birthday messages stay on."]];
  function memberRow(){
    var p=P(), pl=p.plans[0], custom=Object.keys(C.access).filter(function(k){return C.access[k]!=null}).length;
    var sum=(pl?esc(pl.name)+(pl.unlimited?"":" · "+pl.open+" of "+(pl.size||pl.open+pl.booked+pl.used)+" left")+(pl.next?" · "+(pl.first?"first charge ":"renews ")+F.sd(pl.next):""):"No active package")+(custom?" · "+M.plural(custom,"custom app setting"):"");
    var h='<section class="card cp-row">'+rowHead("member","Membership and app",sum); if(!V.rows.member) return h+'</section>';
    h+='<div class="cp-rb">'+(pl?'<dl class="vrows">'+[["Package",esc(pl.name)],["Price",esc(pl.price)],["Sessions left",pl.unlimited?"Unlimited":pl.open+" left to book, "+pl.booked+" booked, "+pl.used+" used"],[pl.first?"First charge":"Renews",pl.next?F.sd(pl.next):esc(pl.when||"Does not renew")],["Pays with",esc(p.card||"No card on file")],["Status",pl.state||"Live"]].map(function(x){return '<div><dt>'+x[0]+'</dt><dd>'+x[1]+'</dd></div>'}).join("")+'</dl>':'<div class="m">No active package.</div>')+'<div class="acts" style="margin-top:10px"><button class="btn sm" data-act="record" data-id="'+p.id+'">Open contact record</button><button class="btn sm quiet" data-act="zgo" data-id="payments:subs">Open in Payments</button></div><div class="k" style="margin-top:16px">In '+esc(p.first)+"'s app</div>";
    APP.forEach(function(a){var on=C.access[a[0]]==null?true:C.access[a[0]], t=a[1].replace("{pos}",pr().name?p.first+"'s":pr().pos), d=a[2].replace("{Name}",p.first).replace("{name}",p.first);
      h+='<div class="setrow"><div><b>'+esc(t)+'</b><div class="m">'+esc(d)+(C.access[a[0]]!=null?" <b>"+(on?"On":"Off")+" for "+esc(p.first)+". Your default is on.</b>":"")+'</div></div><button class="sw" role="switch" data-act="cpapp" data-id="'+a[0]+'" aria-checked="'+on+'" aria-label="'+esc(t)+'"></button></div>'});
    return h+'<div class="m" style="margin-top:10px">Defaults live in Customize Milton. Changes here only apply to '+esc(p.first)+'.</div></div></section>';
  }
  function profileHTML(){
    return '<button class="backl" data-act="clopen" data-id="">&#8249; All clients</button><div class="cp-wrap">'+briefHTML()+notesHTML()+'<div class="cp-body">'+calendar()+programRow()+nutritionRow()+progressRow()+activityRow()+(M.studio?M.studio.clientRow(PID,V.rows.studio):"")+memberRow()+'</div></div>';
  }
  function load(id){ if(PID!==id||!V){PID=id; V=fresh()} C=CP.get(id); S=CP.slots(C) }

  /* ---------- What we measure ---------- */
  function wmOpen(arg){var a=String(arg||"targets").split(":"); V.wm={tab:a[0],goals:JSON.parse(JSON.stringify(C.goals)),tracks:JSON.parse(JSON.stringify(C.tracks)),targets:JSON.parse(JSON.stringify(C.targets)),results:JSON.parse(JSON.stringify(C.results)),edit:a[1]||null,log:[]}; if(a[1]) V.wm.e=JSON.parse(JSON.stringify(V.wm.results.filter(function(r){return r.key===a[1]})[0])); M.openPanel("cpwm")}
  function wmGrab(){var w=V.wm, e, g=function(id){e=$(id); return e?e.value:null}, v;
    if((v=g("wmGc"))!==null) w.goals.client=v.trim(); if((v=g("wmGk"))!==null) w.goals.coach=v.trim();
    ["kcal","protein","carbs","fat","sleep","steps"].forEach(function(k){ if((v=g("wm_"+k))!==null){var n=parseFloat(v); if(!isNaN(n)) w.targets[k]=n} });
    if(w.e){ if((v=g("wmRn"))!==null) w.e.label=v.trim(); if((v=g("wmRu"))!==null) w.e.unit=v.trim(); if((v=g("wmRd"))!==null) w.e.sub=v.trim(); if((v=g("wmRw"))!==null) w.e.why=v.trim(); if((v=g("wmRh"))!==null) w.e.how=v } }
  var KD={Strength:["lb","workouts","up"],Tests:["sec","tests","down"],Body:["lb","check_ins","steady"],Activity:["","phone","up"],"Check-ins":["","milton_asks","down"]};
  M.panels.cpwm=function(){
    var w=V.wm, p=P(), n=w.results.filter(function(r){return !r.archived}).length, body="";
    if(w.edit){var e=w.e, isNew=w.edit==="new";
      return '<div class="sph"><div><h3>'+(isNew?"Add a result":"Edit "+esc(e.label))+'</h3><div class="m">What we measure for '+esc(p.first)+'</div></div>'+M.px+'</div><div class="spb"><div class="field"><label for="wmRn">Name</label><input id="wmRn" value="'+esc(e.label)+'" autocomplete="off"><div class="errmsg" id="wmErr" hidden>Give it a name.</div></div><div class="field"><label>Kind</label><div class="pills">'+Object.keys(KD).map(function(k){return '<button data-act="cpwmk" data-id="'+k+'" aria-pressed="'+(e.kind===k)+'">'+k+'</button>'}).join("")+'</div></div><div class="field"><label for="wmRh">How it gets logged</label><select id="wmRh">'+Object.keys(HOW).map(function(k){return '<option value="'+k+'"'+(e.how===k?" selected":"")+'>'+HOW[k]+'</option>'}).join("")+'</select></div><div class="two"><div class="field"><label for="wmRu">Unit</label><input id="wmRu" value="'+esc(e.unit)+'"></div><div class="field"><label>Better when it goes</label><div class="pills">'+[["up","Up"],["down","Down"],["steady","Holds steady"]].map(function(x){return '<button data-act="cpwmb" data-id="'+x[0]+'" aria-pressed="'+(e.better===x[0])+'">'+x[1]+'</button>'}).join("")+'</div></div></div><div class="field"><label for="wmRd">Details</label><input id="wmRd" value="'+esc(e.sub||"")+'"><div class="m">Shows under the name, like the reps or the test rules.</div></div><div class="field"><label for="wmRw">Why we track it</label><input id="wmRw" value="'+esc(e.why||"")+'"><div class="m">Every coach sees this, so the next coach knows how it was decided.</div></div>'+(!isNew&&e.pts.length?'<div class="m">Its '+M.plural(e.pts.length,"past result")+' stay on the chart.</div>':"")+'</div><div class="spf"><button class="btn pri" data-act="cpwmdone">'+(isNew?"Add result":"Done")+'</button><button class="btn" data-act="cpwmback">Back</button></div>'}
    if(w.tab==="goals") body='<div class="field"><label for="wmGc">'+esc(p.first)+"'s goal, in "+pr().pos+' own words</label><textarea id="wmGc" class="fld" rows="3">'+esc(w.goals.client)+'</textarea></div><div class="field"><label for="wmGk">Coach goal</label><textarea id="wmGk" class="fld" rows="3">'+esc(w.goals.coach)+'</textarea></div><div class="m">'+(C.goals.by?"Last set by "+esc(firstName(C.goals.by))+" on "+F.sd(C.goals.on)+". ":"")+"Milton's suggested results draw on these goals and the notes.</div>";
    else if(w.tab==="targets"){var T=w.targets, kc=T.protein*4+T.carbs*4+T.fat*9, off=(kc-T.kcal)/T.kcal;
      var num=function(k,label,step){return '<div class="field"><label for="wm_'+k+'">'+label+'</label><input id="wm_'+k+'" type="number" step="'+step+'" value="'+T[k]+'"></div>'};
      var rowx=function(k,title,desc,fields,extra){return '<div class="setrow" style="align-items:flex-start"><div style="flex:1"><b>'+title+'</b><div class="m">'+desc+'</div>'+(w.tracks[k]?fields+(extra||"")+(C.logs[k]?"":'<div class="m" style="margin-top:6px">'+esc(p.first)+" has not logged this yet. Milton will ask "+pr().obj+' to start.</div>'):"")+'</div><button class="sw" role="switch" data-act="cpwmt" data-id="'+k+'" aria-checked="'+w.tracks[k]+'" aria-label="'+title+'"></button></div>'};
      body=rowx("n","Nutrition","Meals "+esc(p.first)+" logs by photo or text. Calories lead, macros sit underneath.",'<div class="two" style="margin-top:8px">'+num("kcal","Calories",50)+num("protein","Protein, g",5)+num("carbs","Carbs, g",5)+num("fat","Fat, g",5)+'</div>','<div class="m" id="wmSum" style="margin-top:6px">Protein, carbs and fat add up to '+F.num(kc)+" kcal, "+(Math.abs(off)<=0.05?"in line with":(off>0?"above":"below"))+' the calorie target.</div>')+rowx("s","Sleep","From "+pr().pos+" phone or watch.",'<div class="two" style="margin-top:8px">'+num("sleep","Hours a night",0.25)+'</div>')+rowx("st","Steps","From "+pr().pos+" phone or watch.",'<div class="two" style="margin-top:8px">'+num("steps","Steps a day",500)+'</div>')}
    else {var live=w.results.filter(function(r){return !r.archived}), arch=w.results.filter(function(r){return r.archived}), g=cur(), have=live.map(function(r){return r.label.toLowerCase()}), inprog=[];
      if(g&&g.workouts) Object.keys(g.workouts).forEach(function(k){(g.workouts[k].ex||[]).forEach(function(e){ if(/lb/.test(e[2]||"")&&have.indexOf(e[0].toLowerCase())<0&&inprog.every(function(x){return x[0]!==e[0]})) inprog.push([e[0],k,e[1]]) })});
      var sug=[["Sleep quality","Check-ins","for "+pr().pos+" recovery, from the notes"],["Vertical jump","Tests","a simple power test, from "+pr().pos+" goal"]].filter(function(x){return have.indexOf(x[0].toLowerCase())<0});
      body='<div class="m">Every result shows who added it and why, so any coach can see how it was decided.</div>'+live.map(function(r){return '<div class="row"><div class="what"><div class="t">'+esc(r.label)+' <span class="chip">'+r.kind+'</span>'+(r.isNew?' <span class="chip mist">New</span>':(r.edited?' <span class="chip mist">Edited</span>':""))+'</div><div class="m">'+esc((r.unit||"No unit")+(r.sub?" · "+r.sub:"")+" · "+({up:"higher is better",down:"lower is better",steady:"steady is the aim"})[r.better])+'</div><div class="m">'+esc(firstName(r.by))+" added it"+(r.on?" on "+F.sd(r.on):"")+". "+esc(r.why||"")+'</div></div><div class="acts"><button class="btn sm" data-act="cpwme" data-id="'+r.key+'">Edit</button><button class="btn sm quiet" data-act="cpwmstop" data-id="'+r.key+'">Stop charting</button></div></div>'}).join("")
        +'<div style="margin-top:6px"><button class="btn sm" data-act="cpwme" data-id="new">Add your own result</button></div>'
        +(sug.length?'<div class="k" style="margin-top:14px">Milton suggests</div>'+sug.map(function(x){return '<div class="row"><div class="what"><div class="t">'+x[0]+'</div><div class="m">'+esc(x[2])+'</div></div><button class="btn sm" data-act="cpwmadd" data-id="s:'+x[0]+"|"+x[1]+"|"+esc(x[2])+'">Add</button></div>'}).join(""):"")
        +(inprog.length?'<div class="k" style="margin-top:14px">In '+pr().pos+' current program</div>'+inprog.slice(0,5).map(function(x){return '<div class="row"><div class="what"><div class="t">'+esc(x[0])+'</div><div class="m">Workout '+x[1]+" · "+esc(x[2])+'</div></div><button class="btn sm" data-act="cpwmadd" data-id="p:'+esc(x[0])+"|"+x[1]+"|"+esc(x[2])+'">Add</button></div>'}).join(""):"")
        +(arch.length?'<div class="k" style="margin-top:14px">Charted before</div>'+arch.map(function(r){return '<div class="row"><div class="what"><div class="t">'+esc(r.label)+'</div><div class="m">'+M.plural(r.pts.length,"past result")+'</div></div><button class="btn sm" data-act="cpwmback2" data-id="'+r.key+'">Chart again</button></div>'}).join(""):"")}
    return '<div class="sph"><div><h3>What we measure for '+esc(p.first)+'</h3><div class="m">Changes apply to '+esc(p.first)+' only.</div></div>'+M.px+'</div><div class="spb"><div class="seg">'+[["goals","Goals"],["targets","Daily targets"],["results","Results "+n]].map(function(x){return '<button data-act="cpwmtab" data-id="'+x[0]+'" aria-pressed="'+(w.tab===x[0])+'">'+x[1]+'</button>'}).join("")+'</div>'+body+'</div><div class="spf"><button class="btn pri" data-act="cpwmsave">Save</button><button class="btn" data-act="pclose">Cancel</button></div>';
  };
  /* ---------- capture and drafted update ---------- */
  M.panels.cpcap=function(){
    var k=V.cap, p=P(), ph=k.kind==="photo", g=cur(), poses=["Front","Side","Back"], n=Object.keys(k.shots).length;
    if(k.step==="consent") return '<div class="sph"><div><h3>'+esc(p.first)+' agrees first</h3><div class="m">Asked once. One consent covers photos and videos.</div></div>'+M.px+'</div><div class="spb"><div class="infobox">Progress photos are private. Only '+esc(p.first)+" and "+pr().pos+" coaches see them, and they are never shared without "+pr().pos+' OK.</div><div class="field"><label for="capName">'+esc(p.first)+' types '+pr().pos+' full name</label><input id="capName" autocomplete="off" value="'+esc(k.name)+'"></div><label class="pk" style="border:1px solid var(--line);border-radius:10px"><input type="checkbox" class="pick" id="capAgree"'+(k.agree?" checked":"")+'><span>I agree</span></label><div class="errmsg" id="capErr" style="color:var(--err)" hidden>Type a full name and tick I agree.</div></div><div class="spf"><button class="btn pri" data-act="cpcapok">Continue</button><button class="btn" data-act="pclose">Cancel</button></div>';
    if(k.step==="shoot"){ if(!ph) return '<div class="sph"><div><h3>Record a movement video</h3><div class="m">One clip, up to 59 seconds</div></div>'+M.px+'</div><div class="spb"><div class="cp-cam2"><div class="cp-vid" style="width:120px;height:120px">&#9679;</div><div class="m">The camera is simulated in this prototype.</div></div><div class="m">Same angle as last time helps the two clips compare.</div></div><div class="spf"><button class="btn pri" data-act="cpshot" data-id="video">Record and stop</button><button class="btn" data-act="pclose">Cancel</button></div>';
      var pose=poses.filter(function(x){return !k.shots[x]})[0]; return '<div class="sph"><div><h3>'+pose+' photo</h3><div class="m">'+(n+1)+' of 3</div></div>'+M.px+'</div><div class="spb"><div class="cp-cam2">'+figure(pose,true)+'<div class="m">'+(C.media.sets.length?"Line "+esc(p.first)+" up with "+F.sd(C.media.sets[C.media.sets.length-1])+".":"The camera is simulated in this prototype.")+'</div></div><ul class="tlist"><li>Same spot and light as last time</li><li>Phone at chest height, about 8 feet back</li><li>Fitted clothes, arms slightly out</li></ul></div><div class="spf"><button class="btn pri" data-act="cpshot" data-id="'+pose+'">Take '+pose.toLowerCase()+' photo</button><button class="btn" data-act="cpcapx">Cancel</button></div>'}
    var bw=C.results.filter(function(r){return r.label==="Bodyweight"})[0];
    return '<div class="sph"><div><h3>Review</h3><div class="m">'+(ph?"3 photos":"1 video")+'</div></div>'+M.px+'</div><div class="spb">'+(ph?'<div class="cp-cmp three">'+poses.map(function(x){return '<div>'+figure(x,true)+'<div class="m">'+x+'</div></div>'}).join("")+'</div>':'<div class="field"><label for="capMove">Movement</label><input id="capMove" value="'+esc((C.media.videos.slice(-1)[0]||[null,(g&&g.workouts&&g.workouts[g.rot[0]].ex?g.workouts[g.rot[0]].ex[0][0]:"")])[1])+'"></div>')+'<div class="k">Milton tags</div><div class="rbar" style="gap:6px"><span class="chip glow">'+F.sd(TODAY)+'</span>'+(g?'<span class="chip glow">'+esc(g.name)+", week "+(Math.floor(F.diff(g.start,TODAY)/7)+1)+'</span>':"")+(bw?'<span class="chip glow">'+bw.pts[bw.pts.length-1][1]+' lb</span>':"")+'</div><div class="field"><label for="capVis">Who can see them</label><select id="capVis"><option>'+esc(p.first)+" and "+pr().pos+' coaches</option><option>Coaches only</option></select></div></div><div class="spf"><button class="btn pri" data-act="cpcapsave">Save to '+esc(p.first)+"'s progress</button>"+'<button class="btn" data-act="cpcapx">Discard</button></div>';
  };
  function draftText(to){var p=P(), g=cur(), f=charted().filter(function(r){return r.pts.length>1})[0], ended=S.filter(function(s){return s.iso>=F.add(TODAY,-28)&&s.iso<=TODAY&&s.status!=="planned"}), dn=ended.filter(function(s){return s.status==="done"}).length, me=to===p.name;
    return "Hi "+M.first(to)+", a quick update"+(me?"":" on "+p.first)+". "+(me?"You are":p.first+" is")+" in week "+(g?Math.floor(F.diff(g.start,TODAY)/7)+1:1)+" of "+(g?g.name:"training")+" and made "+dn+" of "+ended.length+" workouts in the last four weeks."+(f?" "+f.label+" went from "+f.pts[0][1]+" to "+f.pts[f.pts.length-1][1]+(f.unit?" "+f.unit:"")+" since "+F.sd(f.pts[0][0])+".":"")+(C.goals.coach?" Next we are working toward this: "+C.goals.coach.charAt(0).toLowerCase()+C.goals.coach.slice(1):"")+" Reply here with any questions."}
  M.panels.cpdraft=function(){
    var p=P(), tos=[p.name].concat(DB.TEAM.filter(function(t){return C.booked.some(function(b){return b.coach===t.name})&&!t.you}).map(function(t){return t.name})), d=V.draft;
    return '<div class="sph"><div><h3>Update drafted by Milton</h3><div class="m">Written from '+esc(p.first)+"'s program history, coach notes and results. Edit anything before you send it.</div></div>"+M.px+'</div><div class="spb"><div class="field"><label for="cpTo">To</label><select id="cpTo" data-cpto="1">'+tos.map(function(t){return '<option'+(d.to===t?" selected":"")+'>'+esc(t)+'</option>'}).join("")+'</select></div><div class="field"><label for="cpMsg">Message</label><textarea id="cpMsg" class="fld" rows="9">'+esc(d.text)+'</textarea></div><div class="m">Sends as a message from your gym number, '+DB.GYM.num+'.</div></div><div class="spf"><button class="btn pri" data-act="cpdraftsend">Send</button><button class="btn" data-act="cpdraftcopy">Copy</button></div>';
  };

  M.pages.clients={
    title:"Clients",
    render:function(r){ if(r.id&&M.person(r.id)){load(r.id); return profileHTML()} PID=null; V=null; return listHTML() },
    after:function(){ bindResultChart(); if(V&&V.scrollTo){var e=$(V.scrollTo); V.scrollTo=null; if(e&&e.scrollIntoView) e.scrollIntoView({block:"start"})} if(V&&V.focusNote){V.focusNote=false; var t=$("cpNoteText"); if(t) t.focus()} },
    brief:function(r){
      if(r.id&&M.person(r.id)){load(r.id); var p=P(), rd=C.read;
        if(rd&&rd.state==="open") return {hd:"Milton's read: "+rd.lead,items:["<b>"+esc(rd.ask)+"</b>"],hint:"Ask Milton about this client",sugg:[rd.label,"Why?","Not now"]};
        var ns=nextSession(); return {hd:esc(p.name)+(ns?" is next in "+F.rel(ns.iso).toLowerCase().replace("today","today at")+" "+F.tm(ns.time)+".":" has nothing booked."),items:C.notes.filter(function(n){return n.pinned}).slice(0,2).map(function(n){return "<b>Pinned.</b> "+esc(n.text)}),hint:"Ask Milton about this client",sugg:["Draft an update","note: "]}}
      var all=CP.clients(), nn=all.filter(function(p){return !p.coach}).length;
      return {hd:M.plural(all.length,"client")+". "+(nn?M.plural(nn,"needs","need").replace(/^\d+ /,nn+" ")+" a coach.":"Everyone has a coach."),items:all.filter(function(p){var c=CP.get(p.id); return c.read&&c.read.state==="open"}).map(function(p){return '<button class="link" data-act="clopen" data-id="'+p.id+'">'+esc(p.name)+'</button> '+esc(CP.get(p.id).read.lead)}),hint:"Ask Milton about your clients",sugg:["Who needs a coach?","Who trains today?"]};
    },
    ask:function(q){
      if(!PID){ if(/needs a coach/i.test(q)){st.coach="none"; M.render(); var nn=CP.clients().filter(function(p){return !p.coach}); M.say(q,nn.length?nn.map(function(p){return p.name}).join(", ")+". I filtered the list. Pick a coach in the Coach column.":"Everyone has a coach."); return true}
        if(/today/i.test(q)){var t=CP.clients().filter(function(p){return p.appts.some(function(a){return a.day==="Today"})}); M.say(q,t.length?t.map(function(p){var a=p.appts.filter(function(x){return x.day==="Today"})[0]; return p.name+" at "+a.time+", "+a.title.split(",")[0].toLowerCase()}).join(". ")+".":"No clients are booked today."); return true} return false}
      var p=P(), rd=C.read, m;
      if((m=/^note:\s*(.+)/i.exec(q))){addNote(m[1],false); M.say(q,"Added. Every coach who works with "+p.first+" sees it."); return true}
      if(rd&&rd.state==="open"&&q===rd.label){rd.state="done";
        if(rd.action==="swaps"){var g=cur(); Object.keys(C.swapPool).forEach(function(k){C.swaps.push({workout:"A",key:k,to:C.swapPool[k],why:"back note"})}); ev("milton","Milton swapped Romanian deadlift and farmer carry in the next Workout A, linked to Tori's note."); var nx=S.filter(function(s){return s.status==="planned"&&s.workout==="A"})[0]; V.day=nx?nx.iso:null; if(nx){V.anchor=nx.iso; V.view="week"} M.render(); M.say(q,"Done. "+Pos()+" next Workout A"+(nx?", "+F.wd(nx.iso)+" with "+firstName(nx.coach||""):"")+", has hip thrusts and Pallof press holds instead, linked to Tori's note. If the workout moves, the swaps move with it. I opened that day on the calendar.")}
        else if(rd.action==="checkin"){var msg="Hi "+p.first+", nice work getting Sunday's workout in. Two easy protein adds for work days: a shake with breakfast, and jerky or Greek yogurt at 3. That alone gets you close to 160 g. Want me to send a reminder at 3 on work days?"; p.thread.push({k:"out",day:"Today",t:"just now",ch:"App",by:M.you().name,body:msg}); ev("milton","Milton sent "+p.first+" a check-in about protein on work days, approved by "+M.you().name+"."); M.render(); M.say(q,"Sent in the app, from you. It reads: \""+msg+"\" Prototype only, nothing was sent.")}
        else {M.render(); openDraft(); M.say(q,"I drafted it on the right. Edit anything, then Send.")}
        return true}
      if(rd&&rd.state==="open"&&/^why\??$/i.test(q)){M.say(q,rd.why); return true}
      if(rd&&rd.state==="open"&&/^not now$/i.test(q)){rd.state="dismissed"; M.render(); M.say(q,"Okay. I will bring it up again tomorrow if it still applies."); return true}
      if(/update|report/i.test(q)){openDraft(); M.say(q,"I drafted an update on the right. Edit anything, then Send."); return true}
      if(/photos|pictures/i.test(q)){A.cpcap("photo"); M.say(q,"I opened progress photos."); return true}
      return false;
    }
  };
  function addNote(text,pin){var p=P(); C.notes.push({by:M.you().name,iso:TODAY,text:text,pinned:!!pin,fresh:true}); p.thread.push({k:"note",day:"Today",t:"just now",by:M.you().name,body:text,profile:true}); M.render()}
  function openDraft(){var p=P(); V.draft={to:p.name,text:draftText(p.name)}; M.openPanel("cpdraft")}

  var A=M.acts;
  function re(m){M.render(); if(m) M.toast(m)}
  A.clopen=function(id){M.go(id?{page:"clients",id:id}:{page:"clients"})};
  A.clcoach=function(id){st.coach=id; M.render()};
  A.cppic=function(){V.pmenu=!V.pmenu; M.render()};
  A.cppicrm=function(){var old=C.photo; C.photo=null; V.pmenu=false; ev("account","Profile photo removed."); M.render(); M.toast("Photo removed.",function(){C.photo=old; M.render()})};
  A.cppicask=function(){C.photoAsked=true; V.pmenu=false; ev("milton","Milton asked "+P().first+" to add a profile photo in the app."); re("Asked "+P().first+" to add a photo in the app.")};
  A.cpbook=function(){M.sess.book(PID)};
  A.cpnote=function(){V.composing=true; V.focusNote=true; M.render()};
  A.cpnotex=function(){V.composing=false; M.render()};
  M.submits.cpNoteForm=function(){var t=$("cpNoteText").value.trim(); if(!t) return; var pin=$("cpNotePin").checked; V.composing=false; addNote(t,pin); M.toast("Note added. Every coach who works with "+P().first+" sees it.")};
  A.cppin=function(id){var n=C.notes[+id]; n.pinned=!n.pinned; re(n.pinned?"Pinned. Every coach sees it first.":"Unpinned.")};
  A.cpolder=function(){V.notesAll=!V.notesAll; M.render()};
  A.cphealth=function(){C.health.sent=true; ev("account","Health history form sent to "+P().first+"."); re("Health history form sent to "+P().first+". Prototype only, nothing was sent.")};
  A.cpnav=function(id){var n=+id; if(!n) V.anchor=TODAY; else if(V.view==="week") V.anchor=F.add(V.anchor,7*n); else {var y=+V.anchor.slice(0,4), m=+V.anchor.slice(5,7)+n; if(m<1){m=12;y--} if(m>12){m=1;y++} V.anchor=y+"-"+("0"+m).slice(-2)+"-15"} V.day=null; M.render()};
  A.cpview=function(id){V.view=id; if(V.day) V.anchor=V.day; M.render()};
  A.cpday=function(id){ if(V.day===id&&V.view) V.day=null; else {V.day=id; var r=range(); if(id<r[0]||id>r[1]){V.anchor=id; V.view="week"}} V.scrollTo=V.day?"cpPlan":null; M.render()};
  A.cpmacros=function(){V.macros=!V.macros; M.render()};
  A.cpout=function(id){var p=P(), a=p.appts.filter(function(x){return x.id===id})[0]; if(!a) return M.toast("Open the session on Schedule to check out."); if(a.status!=="in") M.sess.checkIn(p,a); re(M.sess.checkOut(p,a))};
  A.cprow=function(id){V.rows[id]=!V.rows[id]; M.render()};
  A.cpwk=function(id){V.wk=id; M.render()};
  A.cpprog=function(id){V.prog=V.prog===+id?null:+id; M.render()};
  A.cpadjust=function(){var i=$("chatInput"); i.value="Adjust "+P().first+"'s next workout because "; $("chat").classList.add("up"); i.focus()};
  A.cpdraft=function(){openDraft()};
  A.cpdraftsend=function(){var p=P(), to=$("cpTo").value, txt=$("cpMsg").value.trim(); if(!txt) return; if(to===p.name) p.thread.push({k:"out",day:"Today",t:"just now",ch:"Text",by:M.you().name,body:txt}); ev("milton","Update sent to "+esc(to)+", drafted by Milton from "+esc(p.first)+"'s program history and notes."); M.closePanel(); re("Update sent to "+to+". Prototype only, nothing was sent.")};
  A.cpdraftcopy=function(){var t=$("cpMsg").value; try{navigator.clipboard.writeText(t).then(function(){M.toast("Copied.")},function(){M.toast("Select the text to copy it.")})}catch(e){M.toast("Select the text to copy it.")}};
  A.cpnr=function(id){V.nrange=+id; V.nday=null; M.render()};
  A.cpnm=function(id){V.nmetric=id; M.render()};
  A.cpnd=function(id){V.nday=id; M.render()};
  A.cpinvite=function(){C.invited=true; ev("milton","Milton to "+P().first+": Invite sent to start logging meals by photo or text."); re("Invite sent to "+P().first+".")};
  A.cpptab=function(id){V.ptab=id; M.render()};
  A.cpres=function(id){V.res=V.res===id?null:id; M.render()};
  A.cprv=function(id){V.rview=id; M.render()};
  A.cpmk=function(id){V.mkind=id; M.render()};
  A.cppose=function(id){V.pose=id; M.render()};
  A.cpaf=function(id){V.afilt=id; M.render()};
  A.cpmore=function(){V.adays+=10; M.render()};
  A.cpapp=function(id){var on=C.access[id]==null?true:C.access[id]; C.access[id]=on?false:null; ev("account","App setting changed for "+P().first+": "+APP.filter(function(a){return a[0]===id})[0][1].replace("{pos}",pr().pos)+" is "+(on?"off":"on")+"."); re(on?"Turned off for "+P().first+".":"Back to your default for "+P().first+".")};
  /* what we measure */
  A.cpwm=function(id){wmOpen(id)};
  A.cpwmtab=function(id){wmGrab(); V.wm.tab=id; M.renderPanel()};
  A.cpwmt=function(id){wmGrab(); V.wm.tracks[id]=!V.wm.tracks[id]; M.renderPanel()};
  A.cpwme=function(id){wmGrab(); var w=V.wm; w.edit=id; w.e=id==="new"?{key:"r"+Date.now(),label:"",kind:"Strength",unit:"lb",how:"workouts",better:"up",sub:"",why:"",pts:[],by:M.you().name,on:TODAY,rec:"weight",isNew:true}:JSON.parse(JSON.stringify(w.results.filter(function(r){return r.key===id})[0])); M.renderPanel()};
  A.cpwmk=function(id){wmGrab(); var e=V.wm.e; e.kind=id; if(V.wm.edit==="new"){e.unit=KD[id][0]; e.how=KD[id][1]; e.better=KD[id][2]} M.renderPanel()};
  A.cpwmb=function(id){wmGrab(); V.wm.e.better=id; M.renderPanel()};
  A.cpwmback=function(){V.wm.edit=null; V.wm.e=null; V.wm.tab="results"; M.renderPanel()};
  A.cpwmdone=function(){wmGrab(); var w=V.wm, e=w.e; if(!e.label){$("wmErr").hidden=false; return} if(w.edit==="new"){w.results.push(e); w.log.push("Added "+e.label)} else {e.edited=true; w.results=w.results.map(function(r){return r.key===e.key?e:r}); w.log.push("Edited "+e.label)} A.cpwmback()};
  A.cpwmstop=function(id){var r=V.wm.results.filter(function(x){return x.key===id})[0]; r.archived=true; V.wm.log.push("Stopped charting "+r.label); M.renderPanel()};
  A.cpwmback2=function(id){var r=V.wm.results.filter(function(x){return x.key===id})[0]; r.archived=false; V.wm.log.push("Charting "+r.label+" again"); M.renderPanel()};
  A.cpwmadd=function(id){var a=id.slice(2).split("|"), prog=id.charAt(0)==="p", kind=prog?"Strength":a[1]; V.wm.results.push({key:"r"+Date.now(),label:a[0],kind:kind,unit:KD[kind][0],how:KD[kind][1],better:KD[kind][2],rec:"weight",sub:prog?a[2]:"",why:prog?"It is in "+pr().pos+" current program, Workout "+a[1]:"Milton suggested it: "+a[2],by:prog?M.you().name:"Milton",on:TODAY,pts:prog?[[F.add(TODAY,-14),null],[F.add(TODAY,-3),null]].map(function(x,i){var ex=cur().workouts[a[1]].ex.filter(function(e){return e[0]===a[0]})[0], v=parseFloat(ex[2]); return [x[0],i?v:v-10]}):[],isNew:true,filled:prog}); V.wm.log.push("Added "+a[0]); M.renderPanel()};
  A.cpwmsave=function(){
    wmGrab(); var w=V.wm, T=w.targets, cl=function(v,lo,hi,r){return Math.round(Math.max(lo,Math.min(hi,v))/r)*r}, log=w.log.slice(), p=P();
    T.kcal=cl(T.kcal,800,6000,10); T.protein=cl(T.protein,20,400,1); T.carbs=cl(T.carbs,0,800,1); T.fat=cl(T.fat,0,300,1); T.sleep=cl(T.sleep,4,12,0.25); T.steps=cl(T.steps,500,40000,100);
    if(JSON.stringify(T)!==JSON.stringify(C.targets)) log.push("Changed the daily targets");
    [["n","nutrition"],["s","sleep"],["st","steps"]].forEach(function(x){ if(w.tracks[x[0]]!==C.tracks[x[0]]) log.push(w.tracks[x[0]]?"Now tracking "+x[1]:"Stopped tracking "+x[1]) });
    if(w.goals.client!==C.goals.client) log.push("Changed "+p.first+"'s goal"); if(w.goals.coach!==C.goals.coach) log.push("Changed the coach goal");
    if(w.goals.client!==C.goals.client||w.goals.coach!==C.goals.coach){w.goals.by=M.you().name; w.goals.on=TODAY}
    var added=w.results.filter(function(r){return r.isNew})[0], filled=w.results.filter(function(r){return r.filled}), never=[["n","meals"],["s","sleep"],["st","steps"]].filter(function(x){return w.tracks[x[0]]&&!C.tracks[x[0]]&&!C.logs[x[0]]});
    w.results.forEach(function(r){delete r.isNew; delete r.edited; delete r.filled});
    C.targets=T; C.tracks=w.tracks; C.goals=w.goals; C.results=w.results; V.wm=null; M.closePanel();
    if(!log.length) return re("Nothing changed.");
    ev("program","<b>Updated what we measure.</b> "+esc(log.join(". "))+"."); if(added){V.res=added.key; V.rows.progress=true; V.ptab="results"}
    var follow=[]; if(filled.length) follow.push("I filled in "+M.plural(filled.reduce(function(a,r){return a+r.pts.length},0),"past result")+" for "+filled.map(function(r){return r.label}).join(" and ")+" from "+pr().pos+" logged workouts."); never.forEach(function(x){follow.push(p.first+" gets a nudge to start logging "+x[1]+" in the app.")});
    if(follow.length) M.chatLog.push({text:follow.join(" ")});
    re("Saved. "+p.first+"'s targets and results are updated.");
  };
  /* capture */
  A.cpcap=function(id){V.cap={kind:id,step:C.media.consent?"shoot":"consent",shots:{},name:"",agree:false}; M.openPanel("cpcap")};
  A.cpcapok=function(){var n=$("capName").value.trim(), ok=$("capAgree").checked; if(n.length<3||!ok){$("capErr").hidden=false; return} C.media.consent=true; var p=P(); if(p.dsig&&p.dsig.photo) p.dsig.photo={s:"signed",on:"Nov 20, 2026",v:1,how:"In person"}; ev("account",esc(p.first)+" agreed to progress photos and videos. Saved to "+pr().pos+" documents."); V.cap.step="shoot"; M.renderPanel()};
  A.cpshot=function(id){var k=V.cap; k.shots[id]=true; if(k.kind==="video"||Object.keys(k.shots).length>=3) k.step="review"; M.renderPanel()};
  A.cpcapx=function(){var n=Object.keys(V.cap.shots).length; if(!n){V.cap=null; return M.closePanel()} M.confirm({title:"Discard "+M.plural(n,V.cap.kind==="video"?"video":"photo")+"?",body:"Nothing is saved until you press Save.",no:"Keep shooting",yes:"Discard",run:function(){V.cap=null; M.closePanel()}})};
  A.cpcapsave=function(){var k=V.cap, p=P(), vis=$("capVis").value; if(k.kind==="photo"){C.media.sets.push(TODAY); V.after=TODAY; V.before=null; V.mkind="photos"; ev("photo","<b>Progress photos taken:</b> front, side and back. Visible to "+esc(vis.charAt(0).toLowerCase()+vis.slice(1))+".")} else {C.media.videos.push([TODAY,$("capMove").value.trim()||"Movement"]); V.mkind="videos"; ev("photo","<b>Movement video recorded.</b> Visible to "+esc(vis.charAt(0).toLowerCase()+vis.slice(1))+".")}
    V.cap=null; V.rows.progress=true; V.ptab="media"; M.closePanel(); if(k.kind==="photo") M.chatLog.push({text:"I will remind you about the next set on "+F.sd(F.add(TODAY,28))+"."}); re(k.kind==="photo"?"Saved 3 photos to "+p.first+"'s progress.":"Saved the video to "+p.first+"'s progress.")};

  M.changes.push(function(el){
    var d=el.dataset||{};
    if(d.clcoach){var p=M.person(d.clcoach), old=p.coach; p.coach=el.value; if(!el.value) p.wasClient=true; p.thread.push({k:"event",day:"Today",t:"just now",body:el.value?"Coach set to "+el.value+" by "+M.you().name+".":"Coach removed by "+M.you().name+"."}); return re(el.value?p.first+" is now with "+el.value+".":p.first+" needs a coach.")}
    if(!V) return;
    if(d.cpset){V[d.cpset]=el.value; return M.render()}
    if(d.cpto){V.draft.to=el.value; V.draft.text=draftText(el.value); return M.renderPanel()}
    if(d.cpphoto&&el.files&&el.files[0]){ if(!/^image\//.test(el.files[0].type)) return M.toast("Pick a photo file, like a JPG or PNG."); try{C.photo=URL.createObjectURL(el.files[0])}catch(e){return M.toast("That photo could not be opened. Try a JPG or PNG.")} V.pmenu=false; ev("account","Profile photo added. Uploaded from your device."); return re("Saved "+P().first+"'s profile photo.")}
  });
  M.inputs.push(function(el){
    if(el.id==="clq"&&$("clrows")){st.q=el.value; var q=st.q.toLowerCase(); $("clrows").innerHTML=rowsHTML(CP.clients().filter(function(p){return (!q||p.name.toLowerCase().indexOf(q)>=0)&&(st.coach==="all"||(st.coach==="none"?!p.coach:p.coach===st.coach))})); return}
    if(V&&V.wm&&/^wm_(kcal|protein|carbs|fat)$/.test(el.id)&&$("wmSum")){var g=function(k){return parseFloat($("wm_"+k).value)||0}, kc=g("protein")*4+g("carbs")*4+g("fat")*9, off=(kc-g("kcal"))/(g("kcal")||1); $("wmSum").textContent="Protein, carbs and fat add up to "+F.num(kc)+" kcal, "+(Math.abs(off)<=0.05?"in line with":(off>0?"above":"below"))+" the calorie target."}
  });
  var ob=M.onBlank; M.onBlank=function(){ if(V&&V.pmenu){V.pmenu=false; if(M.route.page==="clients") M.render()} if(ob) ob() };
})();
