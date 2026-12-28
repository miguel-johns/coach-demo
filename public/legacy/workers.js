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

  /* kind: once | always. permission: ask (every write shows first) | tell_after (writes run, then a note).
     Money, publishing and group messages always show a card, whatever the permission. */
  DB.WORKERS=DB.WORKERS||{
    hired:["desk","bill","coach","web"], seq:20,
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
        review:{say:"Week 2 builds on week 1. Change anything you like.",rows:[["Day 1","Lower body strength","Goblet squat 3 x 10, split squat 3 x 8 each side, farmer carry 3 x 40 yards"],["Day 2","Upper body strength","Dumbbell bench press 3 x 10, one arm row 3 x 10 each side, plank 3 x 40 seconds"]],b:"Approve",one:"day",many:"days",done:"approved",tier:"program",step:1}},
      {id:"j8",w:"coach",t:"Get coaches ready before every session",kind:"always",n:5,g:9,u:"done today",x:"Dana's notes go out at 6:00 PM.",permission:"tell_after",log:[]},
      {id:"j9",w:"web",t:"Build a free trial page",kind:"once",n:0,g:0,u:"",x:"The draft is ready. Open the link and tell me what to change.",permission:"ask",log:["Started the design in v0 from your brief"],work:BY.web.starter.work}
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

  /* The Home tile only starts a chat. */
  M.acts.wask=function(){try{window.dispatchEvent(new CustomEvent("milton:ask",{detail:"What are my AI Workers doing?"}))}catch(e){}};
})();
