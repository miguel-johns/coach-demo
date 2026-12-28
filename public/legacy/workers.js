/* AI Workers. A worker is the same Milton with a focus and starting skills; it has no tools of its own.
   The role decides the tools. Workers live in chat: there is no worker screen and no Site, Calendar or Ads screen.
   Anything to look at comes back as a link that opens it, or a small card in chat (workers.show_work).
   The Milton tools (src/milton/workersActions.js) call these functions. */
(function(){
  var SITE="/sites/free-trial.html";

  /* work: what the worker shares in chat. kind "link" opens outside Milton; kind "card" is a small card. */
  var CATALOG=[
    {id:"desk",t:"Front Desk",s:"I answer messages, remind people and fill missed spots.",reads:["inbox","schedule"],connects:"Milton only",asks:"Sending a message",skills:["inbox","schedule"]},
    {id:"bill",t:"Billing Manager",s:"I collect what is owed and catch problems early.",reads:["payments"],connects:"Milton only",asks:"Charges, refunds and payment links",skills:["payments"]},
    {id:"coach",t:"Assistant Coach",s:"I write programs and get coaches ready for the day.",reads:["coaching","programming rules"],connects:"Milton only",asks:"Changing a live program",skills:["coaching","programming-rules"]},
    {id:"sales",t:"Sales Manager",s:"I sell more to the members you have, and keep them.",reads:["packages","CRM","reports"],connects:"Milton only",asks:"Publishing or pricing a package",skills:["packages","crm","reports"],
      starter:{t:"Sell 30 gym shirts in the app",kind:"once",g:30,u:"sold",x:"I post the shirt in the member app once you OK the price.",work:{kind:"card",title:"Northline gym shirt",sub:"$28.00 in the member app",lines:["Sizes S to XXL","Members pick it up at the front desk","Draft. Not in the app until you OK it"]}}},
    {id:"web",t:"Website Manager",s:"I build your site and help people find it.",reads:["website"],connects:"v0",asks:"Going live, starting a v0 design",skills:[],adminOnly:true,
      starter:{t:"Build a free trial page",kind:"once",g:0,u:"",x:"The draft is ready. Open the link and tell me what to change.",work:{kind:"link",title:"Free trial week page",sub:"Draft, not live yet",url:SITE,lines:["Hero with the free trial week offer","Sign up form that adds a lead to the CRM","Hours, address and three member wins"]}}},
    {id:"content",t:"Content Creator",s:"I turn what happens in your gym into posts and emails.",reads:["content"],connects:"Resend",asks:"Approving content, sending a test",skills:[],adminOnly:true,
      starter:{t:"Write a post about our Saturday camp",kind:"once",g:0,u:"",x:"Here is the draft. Nothing posts until you OK it.",work:{kind:"card",title:"Instagram post, Saturday camp",sub:"Draft for Fri, Jan 1",image:"/workers/content.webp",lines:["Saturday camp is back. 9:00 AM, all levels, bring a friend free.","#northlinestrength #saturdaycamp"]}}},
    {id:"ads",t:"Ads Manager",s:"I run your ads and spend where it works.",reads:["ads"],connects:"Meta Ads",asks:"Spending more, turning an ad on",skills:[],adminOnly:true,
      starter:{t:"Get 20 sign ups for the January challenge",kind:"once",g:20,u:"sign ups",x:"The ad is paused. I turn it on when you OK the budget.",work:{kind:"card",title:"Meta ad, January challenge",sub:"$15.00 a day, paused",image:"/workers/ads.webp",lines:["Start the year strong. 6 weeks, coached, $99.","Shows to people within 10 miles","18 sign ups so far at $11.22 each"]}}},
    {id:"setter",t:"Appointment Setter",s:"I follow up with every lead until they book.",reads:["CRM","inbox"],connects:"Built later",asks:"Built later",skills:[],later:true}
  ];
  var BY={}; CATALOG.forEach(function(w){BY[w.id]=w});
  /* What the hiring screen says about each worker: the jobs it does and the parts of the app it works in. */
  var PITCH={
    desk:{job:["Answer every message within minutes","Remind people the night before a session","Rebook anyone who misses a spot"],in:["Inbox","Schedule"]},
    bill:{job:["Collect everything owed each month","Send payment links you OK first","Warn people before their pack runs out"],in:["Payments","Services & Packages","Inbox"]},
    coach:{job:["Write programs for your groups","Get coaches ready before every session","Tell you when a client falls off their program"],in:["Workout Builder","Clients","Library"]},
    sales:{job:["Close training packages and renewals","Win back members before they quit","Sell gear, drinks and challenges in your app"],in:["Member app","Services & Packages","Clients","Inbox"]},
    web:{job:["Build and update your pages","Get you found on Google","Turn visitors into leads"],in:["Website","Google","CRM"]},
    content:{job:["Turn member wins into posts and stories","Write your newsletter","Keep a plan so you never run out"],in:["Instagram","Studio","Inbox"]},
    ads:{job:["Make and test new ads","Move money to the ads that work","Tell you what each sign up costs"],in:["Meta Ads","CRM"]},
    setter:{job:["Answer new leads in minutes","Keep following up until they book","Bring quiet leads back to life"],in:["CRM","Inbox","Schedule"]}
  };

  /* kind: once | always. permission: ask (every write shows first) | tell_after (writes run, then a note).
     Money, publishing and group messages always show a card, whatever the permission. */
  DB.WORKERS=DB.WORKERS||{
    hired:["web","content","ads","desk","bill","coach"], seq:20,
    jobs:[
      {id:"j1",w:"desk",t:"Answer every message within 10 minutes",kind:"always",n:26,g:29,u:"answered this week",x:"I keep watching the inbox and tell you if someone needs a coach.",permission:"ask",log:["Read 4 new messages this morning","Left Nina's injury question for a coach"],
        review:{say:"Here is what I would send. Change anything you like.",rows:[["Dana Whitfield","Is camp still on for Saturday?","Hi Dana, yes, camp is still on for Saturday. See you there."],["Marcus Hale","Do I need to bring anything to my massage?","Hi Marcus, nothing to bring. Just wear something comfortable."],["Leah Ortiz","Can I switch Monday to Tuesday?","Hi Leah, Tuesday at the same time is open. Want me to move you?"]],b:"Send",one:"reply",many:"replies",done:"sent",tier:"message"}},
      {id:"j2",w:"desk",t:"Get emergency contacts for 12 members",kind:"once",n:8,g:12,u:"filled in",x:"I text the last 4 again tomorrow at 10:00 AM.",permission:"tell_after",log:["Texted all 12 on Monday","8 replied with a contact"]},
      {id:"j3",w:"desk",t:"Rebook anyone who misses a session",kind:"always",n:4,g:5,u:"rebooked this week",x:"1 person is left. I try again at 5:00 PM.",permission:"tell_after",log:["Rebooked Sam into Thursday"]},
      {id:"j4",w:"desk",t:"Remind everyone the night before a session",kind:"always",n:9,g:9,u:"reminded",x:"The next reminders go out tonight at 7:00 PM.",permission:"tell_after",log:[]},
      {id:"j5",w:"bill",t:"Collect everything owed this month",kind:"once",n:1240,g:1335,u:"collected",money:true,x:"I check on Marcus's payment Tuesday morning.",permission:"ask",log:["Sent 6 reminders","4 people paid"],
        review:{say:"Marcus has $95.00 due at his massage on Tue, Nov 24. Nothing is charged until he pays.",rows:[["Marcus Hale","$95.00 payment link","Hi Marcus, here is your link to pay the $95.00 for Tuesday's massage."]],b:"Send",one:"payment link",many:"payment links",done:"sent",tier:"money"}},
      {id:"j6",w:"bill",t:"Warn people before their pack runs out",kind:"always",n:8,g:8,u:"reminded this month",x:"Their packs run out this week.",permission:"tell_after",log:[]},
      {id:"j7",w:"coach",t:"Write December programs for small group",kind:"once",n:1,g:4,u:"weeks approved",x:"I write week 3 next and send it to you.",permission:"ask",log:["Week 1 approved by you"],
        review:{head:"Week 2 of the December small group program is ready for you.",say:"Week 2 builds on week 1. Change anything you like.",rows:[["Day 1","Lower body strength","Goblet squat 3 x 10, split squat 3 x 8 each side, farmer carry 3 x 40 yards"],["Day 2","Upper body strength","Dumbbell bench press 3 x 10, one arm row 3 x 10 each side, plank 3 x 40 seconds"]],b:"Approve",one:"day",many:"days",done:"approved",tier:"program",step:1}},
      {id:"j8",w:"coach",t:"Get coaches ready before every session",kind:"always",n:5,g:9,u:"done today",x:"Dana's notes go out at 6:00 PM.",permission:"tell_after",log:[]},
      {id:"j9",w:"web",t:"Build a free trial page",kind:"once",n:0,g:0,u:"",x:"The draft is ready. Open the link and tell me what to change.",permission:"ask",log:["Started the design in v0 from your brief"],work:BY.web.starter.work},
      {id:"j10",w:"content",t:"Write a post about our Saturday camp",kind:"once",n:0,g:0,u:"",x:"Here is the draft. Nothing posts until you OK it.",permission:"ask",log:[],work:BY.content.starter.work},
      {id:"j11",w:"content",t:"Turn every member win into a post",kind:"always",n:3,g:4,u:"posted this month",x:"I draft one each Friday.",permission:"ask",log:[]},
      {id:"j12",w:"ads",t:"Get 20 sign ups for the January challenge",kind:"once",n:18,g:20,u:"sign ups",x:"I check the ads again tomorrow morning.",permission:"ask",log:["18 sign ups at $11.22 each"],
        review:{head:"Your free trial video is winning.",say:"Raise it $10.00 a day and pause the gym tour ad? Nothing changes until you OK it.",rows:[["Free trial video","Raise to $25.00 a day","18 sign ups this week at $11.22 each."],["Gym tour video","Pause","$9.00 a day and no sign ups this week."]],b:"Do it",one:"ad change",many:"ad changes",done:"made",tier:"money"}}
    ],
    done:[]
  };
  var S=DB.WORKERS;

  function role(){var y=M.you&&M.you(); return y?y.role:"Admin"}
  /* Coaches see only the Assistant Coach. Website, Content and Ads workers are Admin only. */
  function visible(w){var r=role(); if(r==="Coach") return w.id==="coach"; if(r==="Manager") return !w.adminOnly; return true}
  function need(id){var w=BY[id]; if(!w) throw new Error("No worker "+id+". Use workers.list."); if(!visible(w)) throw new Error("NEEDS_ADMIN"); return w}
  function job(id){var j=S.jobs.filter(function(x){return x.id===id})[0]; if(!j) throw new Error("No job "+id+". Use workers.get to see the jobs."); need(j.w); return j}
  function copy(o){return JSON.parse(JSON.stringify(o))}

  var ops=M.workerOps={
    catalog:CATALOG, byId:BY, visible:visible,
    list:function(){return CATALOG.filter(visible)},
    hired:function(id){return S.hired.indexOf(id)>=0},
    jobsOf:function(id){return S.jobs.filter(function(j){return j.w===id})},
    pending:function(){return S.jobs.filter(function(j){return j.review&&ops.hired(j.w)&&visible(BY[j.w])})},
    get:need, job:job,
    snapshot:function(){var c=JSON.stringify(S); return function(){var o=JSON.parse(c); Object.keys(o).forEach(function(k){S[k]=o[k]})}},
    /* Hiring a worker with a starter job gives it that job, with its first piece of work ready to show. */
    hire:function(id){
      var w=need(id); if(w.later) throw new Error("The "+w.t+" is built later."); if(ops.hired(id)) return w.t+" is already on your team.";
      S.hired.push(id);
      if(w.starter&&!ops.jobsOf(id).length){var st=w.starter; S.jobs.push({id:"j"+(++S.seq),w:id,t:st.t,kind:st.kind,n:0,g:st.g,u:st.u,x:st.x,permission:"ask",log:[],work:copy(st.work)})}
      return "Hired the "+w.t+".";
    },
    letGo:function(id){var w=need(id); S.hired=S.hired.filter(function(x){return x!==id}); S.jobs=S.jobs.filter(function(j){return j.w!==id}); return "Let the "+w.t+" go. Their jobs ended."},
    addJob:function(id,title,kind,permission){
      var w=need(id); if(!ops.hired(id)) throw new Error("Hire the "+w.t+" first."); title=String(title||"").trim(); if(!title) throw new Error("A job needs a goal.");
      var j={id:"j"+(++S.seq),w:id,t:title.slice(0,140),kind:kind==="always"?"always":"once",n:0,g:0,u:"",x:"I start on this next. Ask me for the first step.",permission:permission==="tell_after"?"tell_after":"ask",log:[]};
      S.jobs.push(j); return j;
    },
    setPermission:function(jid,p){var j=job(jid); j.permission=p==="tell_after"?"tell_after":"ask"; return j},
    endJob:function(jid){var j=job(jid); S.jobs=S.jobs.filter(function(x){return x!==j}); S.done.unshift({w:j.w,t:j.t,when:"Today"}); return j},
    editRow:function(jid,i,text){var j=job(jid); if(!j.review||!j.review.rows[i]) throw new Error("That draft is not there."); j.review.rows[i][2]=String(text).slice(0,1000); return j},
    /* What a job has to look at: its link or card, or the drafts waiting on it. Null when there is nothing yet. */
    work:function(jid){
      var j=job(jid), w=BY[j.w];
      if(j.work) return Object.assign({worker:w.id,by:w.t,job:j.t},copy(j.work));
      if(j.review) return {worker:w.id,by:w.t,job:j.t,kind:"card",title:j.t,sub:j.review.say,lines:j.review.rows.map(function(r){return r[0]+": "+r[2]})};
      return null;
    },
    /* The approve step. Messages, money and live programs always come here through a card. */
    approve:function(jid){
      var j=job(jid), r=j.review; if(!r) throw new Error("Nothing is waiting on that job.");
      var k=r.rows.length; j.n+=r.step||k; j.log.unshift((r.done==="approved"?"You approved ":"You "+r.done+" ")+M.plural(k,r.one,r.many)+(r.tier==="program"?"":" (prototype, nothing left the app)"));
      j.review=null; return {count:k,word:k===1?r.one:r.many,done:r.done,title:j.t};
    }
  };

  function ask(q){try{window.dispatchEvent(new CustomEvent("milton:ask",{detail:q}))}catch(e){}}
  M.acts.wask=function(){ask("What are my AI Workers doing?")};

  /* What a worker is waiting on, in a few words: "3 replies ready", "Week 2 is ready". */
  function ready(j){var r=j.review; return r.tier==="program"?"Week "+(j.n+1)+" is ready":M.plural(r.rows.length,r.one,r.many)+" ready"}
  function waiting(id){return ops.jobsOf(id).filter(function(j){return j.review})[0]}
  function team(){return CATALOG.filter(function(w){return ops.hired(w.id)&&visible(w)})}
  ops.team=team; ops.waiting=waiting; ops.ready=ready;
  ops.status=function(id){var p=waiting(id); if(p) return ready(p); var n=ops.jobsOf(id).length; return n?"Working on "+M.plural(n,"job"):"No jobs yet"};
  /* The workers waiting on you, in the order the screen and the brief show them. */
  ops.needs=function(){return team().filter(function(w){return waiting(w.id)})};
  ops.face=function(id,cls){var w=BY[id]; return '<img class="awf'+(cls?" "+cls:"")+'" src="/workers/'+id+'-face.webp" alt="'+(w?M.esc(w.t):"")+'" width="54" height="54">'};
  /* The list of workers waiting on you, used in the Home brief. */
  ops.needList=function(){
    return '<div class="wl">'+ops.needs().map(function(w){return '<button data-act="wopen" data-id="'+w.id+'">'+ops.face(w.id)+'<span><b>'+M.esc(w.t)+'</b><small>'+M.esc(ops.status(w.id))+'</small></span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>'}).join("")+'</div>';
  };

  var SUGG={desk:["Who still needs a reply?","Fill the open spots on Saturday"],bill:["Who still owes?","Send every overdue reminder"],coach:["Tell me when a client falls off their program","Is Devon following his program?","Build a 6 week program"],
    web:["Change the hero photo","Make the sign up form shorter"],content:["Write a post about a member win","Draft the January newsletter"],ads:["How are my ads doing?","Spend less on weekends"]};
  var CHECK='<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  var OUT='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
  var done={};

  function pick(r){var L=team(); var id=r.id&&BY[r.id]&&ops.hired(r.id)&&visible(BY[r.id])?r.id:((ops.needs()[0]||L[0]||{}).id); return id}
  function bar(j){return j.g>0?'<div class="wbar"><i style="width:'+Math.min(100,Math.round(j.n/j.g*100))+'%"></i></div><div class="wpr">'+j.n+' of '+j.g+' '+M.esc(j.u)+'</div>':''}
  function okWord(j){var r=j.review; if(r.tier==="program") return "Approve week "+(j.n+1); if(r.b==="Do it") return "Do it"; return r.b+" "+M.plural(r.rows.length,r.one,r.many)}

  function thread(w){
    var j=waiting(w.id), h='';
    if(done[w.id]) h+='<div class="wok"><i>'+CHECK+'</i><span>'+M.esc(done[w.id])+'</span></div>';
    if(j){
      var r=j.review;
      h+='<h3 class="wq">'+M.esc(r.head||(ready(j)+"."))+'</h3><p class="wd">'+M.esc(j.x)+'</p><p class="wd">'+M.esc(r.say)+'</p>'+
        '<div class="wcd">'+r.rows.map(function(x){return '<div class="wrw"><b>'+M.esc(x[0])+'</b><small>'+M.esc(x[1])+'</small><p>'+M.esc(x[2])+'</p></div>'}).join("")+
        '<div class="wac"><button class="btn pri" data-act="wok" data-id="'+j.id+'">'+M.esc(okWord(j))+'</button><button class="btn" data-act="ask" data-id="'+M.esc("Ask the "+w.t+" to change the "+(r.rows.length===1?r.one:r.many))+'">Change something</button></div></div>';
      return h;
    }
    var wk=ops.jobsOf(w.id).filter(function(x){return x.work})[0];
    if(wk){
      var o=wk.work;
      h+='<h3 class="wq">'+M.esc(wk.x)+'</h3><div class="wcd">'+(o.image?'<img class="wim" src="'+M.esc(o.image)+'" alt="">':'')+'<div class="wrw"><b>'+M.esc(o.title)+'</b><small>'+M.esc(o.sub)+'</small>'+(o.lines||[]).map(function(l){return '<p>'+M.esc(l)+'</p>'}).join("")+'</div>'+
        (o.kind==="link"?'<div class="wac"><a class="btn pri" href="'+M.esc(o.url)+'" target="_blank" rel="noopener">Open '+M.esc(o.title)+OUT+'</a></div>':'')+'</div>';
      return h;
    }
    var all=ops.jobsOf(w.id);
    return h+'<h3 class="wq">'+(all.length?'Nothing needs your OK right now.':'Give me my first job.')+'</h3><p class="wd">'+(all.length?'I keep going on '+M.plural(all.length,"job")+'. Tell me what else to do.':M.esc(w.s))+'</p>';
  }

  function rail(w){
    var J=ops.jobsOf(w.id), need=J.filter(function(j){return j.review}), on=J.filter(function(j){return !j.review&&j.kind==="always"}), rest=J.filter(function(j){return !j.review&&j.kind!=="always"});
    function card(j,nd){return '<div class="wa"><div class="wt"><small><span>'+(j.kind==="always"?"Always on":"One time")+'</span><span>'+(j.permission==="ask"?"Asks first":"Tells you after")+'</span></small><h4>'+M.esc(j.t)+'</h4>'+bar(j)+'</div>'+(nd?'<div class="wnd"><span>'+M.esc(ready(j))+'</span><button class="btn pri" data-act="wrev">Review</button></div>':'')+'</div>'}
    function sec(t,L,nd){return L.length?'<h3 class="wrh">'+t+'<span>'+L.length+'</span></h3>'+L.map(function(j){return card(j,nd)}).join(""):''}
    var h=sec("Needs your OK",need,true)+sec("Working on",rest,false)+sec("Always on",on,false);
    return h||'<p class="wd">No jobs yet.</p>';
  }

  M.acts.wopen=function(id){M.go({page:"workers",id:id})};
  M.acts.whire=function(id){M.go({page:"workers",hire:true,hid:id||""})};
  M.acts.whired=function(id){
    try{var msg=ops.hire(id); done[id]="You hired the "+BY[id].t+". Here is where I start."; M.go({page:"workers",id:id}); M.toast(msg)}
    catch(e){M.toast(String(e.message||e))}
  };
  function forHire(){return CATALOG.filter(function(w){return visible(w)&&!ops.hired(w.id)})}
  function hireView(hid){
    var L=forHire(), w=hid&&BY[hid]&&visible(BY[hid])&&!ops.hired(hid)?BY[hid]:null;
    if(w){
      var p=PITCH[w.id]||{job:[],in:[]};
      return '<section class="whv"><button class="hbk" data-act="whire">&#8249; See all workers</button>'+
        '<div class="hp"><span class="hpt"><img src="/workers/'+w.id+'.webp" alt=""></span><div>'+
        '<h2>'+M.esc(w.t)+'</h2><p class="hd">'+M.esc(w.s)+'</p>'+
        '<ul>'+p.job.map(function(j){return '<li>'+CHECK+'<span>'+M.esc(j)+'</span></li>'}).join("")+'</ul>'+
        '<p class="hwi">Works in '+p.in.map(M.esc).join(", ")+'</p>'+
        (w.later?'<button class="btn pri hgo" disabled>Coming later</button><p class="hwi hnote">The '+M.esc(w.t)+' is still being built. You can hire him soon.</p>'
          :'<button class="btn pri hgo" data-act="whired" data-id="'+w.id+'">Hire him</button><p class="hwi hnote">Nothing is charged. He asks before he sends, spends or posts anything.</p>')+
        '</div></div></section>';
    }
    if(!L.length) return '<section class="whv"><h2 class="hh">You hired the whole team.</h2><p class="wd">Every AI Worker is already working for you.</p></section>';
    return '<section class="whv"><h2 class="hh">Hire a worker</h2><div class="hg">'+L.map(function(q){return '<button class="hc" data-act="whire" data-id="'+q.id+'"><span class="hpt"><img src="/workers/'+q.id+'.webp" alt=""></span><b>'+M.esc(q.t)+(q.later?' <em>Coming later</em>':'')+'</b><small>'+M.esc(q.s)+'</small></button>'}).join("")+'</div></section>';
  }
  M.acts.wrev=function(){var e=document.querySelector(".wthread .wcd"); if(e) e.scrollIntoView({behavior:"smooth",block:"center"})};
  M.acts.wok=function(jid){
    try{var j=job(jid), wk=j.review&&j.review.tier==="program"?j.n+1:0, res=ops.approve(jid); done[j.w]=wk?"You approved week "+wk+".":(res.done==="approved"?"You approved ":"Done. You "+res.done+" ")+M.plural(res.count,res.word.replace(/s$/,""),res.word)+"."+(res.done==="approved"?"":" This is a prototype, so nothing left the app."); M.render()}
    catch(e){M.toast(String(e.message||e))}
  };

  M.pages.workers={
    title:"AI Workers",
    render:function(r){
      var L=team(), admin=role()==="Admin", hiring=admin&&(r.hire||!L.length);
      if(!L.length&&!admin) return '<div class="stack"><section class="card"><div class="empty"><span><b>No AI Workers yet</b><br>An Admin at '+M.esc(DB.GYM.name)+' hires them.</span></div></section></div>';
      var id=hiring?"":pick(r), w=BY[id], sg=SUGG[id]||[];
      var nav='<nav class="wros" aria-label="AI Workers">'+L.map(function(x){var p=waiting(x.id); return '<button data-act="wopen" data-id="'+x.id+'"'+(x.id===id?' class="on" aria-current="page"':'')+'>'+ops.face(x.id)+'<span><b>'+M.esc(x.t)+'</b><small'+(p?' class="need"':'')+'>'+M.esc(ops.status(x.id))+'</small></span></button>'}).join("")+
        (admin&&forHire().length?'<button class="whire'+(hiring?' on':'')+'" data-act="whire"'+(hiring?' aria-current="page"':'')+' aria-label="Hire a worker"><i aria-hidden="true">+</i><span>Hire a worker</span></button>':'')+'</nav>';
      if(hiring) return '<div class="awk">'+nav+'<div class="wmain">'+hireView(r.hid)+'</div></div>';
      return '<div class="awk">'+nav+
        '<div class="wmain"><header class="whero"><div class="wht"><h2>'+M.esc(w.t)+'</h2><p>'+M.esc(w.s)+'</p><div class="wpills">'+w.reads.map(function(x){return '<span>'+M.esc(x.charAt(0).toUpperCase()+x.slice(1))+'</span>'}).join("")+'</div></div><img src="/workers/'+id+'.webp" alt=""></header>'+
        '<div class="wbody"><section class="wcv"><div class="wthread" aria-live="polite">'+thread(w)+'</div><div class="wft"><div class="wchips">'+sg.map(function(s){return '<button data-act="ask" data-id="'+M.esc("Ask the "+w.t+": "+s)+'">'+M.esc(s)+'</button>'}).join("")+'</div>'+
          '<form class="wsay" id="wForm" data-w="'+id+'"><input id="wInput" type="text" autocomplete="off" placeholder="Tell your '+M.esc(w.t)+' what to do" aria-label="Tell your '+M.esc(w.t)+' what to do"><button class="btn pri" type="submit" aria-label="Send"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg></button></form></div></section>'+
        '<aside class="wrail" aria-label="Jobs">'+rail(w)+'</aside></div></div></div>';
    },
    after:function(){
      var f=document.getElementById("wForm"); if(!f) return;
      f.addEventListener("submit",function(e){e.preventDefault(); var i=document.getElementById("wInput"), t=i.value.trim(); if(!t) return; ask("Ask the "+BY[f.dataset.w].t+" to: "+t); i.value=""});
    },
    brief:function(){
      var n=ops.needs().length;
      return {hd:n?M.plural(n,"worker")+" "+(n===1?"needs":"need")+" your OK.":"Your workers are on it. Nothing needs your OK.",items:[],hint:"Ask Milton about your workers",sugg:["What are my AI Workers doing?"]};
    }
  };
})();
