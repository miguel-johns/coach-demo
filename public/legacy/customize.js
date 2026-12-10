/* Customize Milton: the gym's own documents become what Milton knows about how this gym coaches and talks.
   Replicates the live page, with skills named in plain words and the delete moved to the bottom. */
(function(){
  var esc=M.esc, $=M.$, G=DB.GYM;
  G.appDefaults=G.appDefaults||{program:true,ask:true,rule:true};
  var files=[{id:"f1",name:"Northline Programming SOP.pdf",kind:"PDF",on:"Oct 6",skills:5},{id:"f2",name:"New client intake form.docx",kind:"DOCX",on:"Oct 6",skills:3},{id:"f3",name:"How we talk to members.md",kind:"MD",on:"Oct 14",skills:4},{id:"f4",name:"Knee and shoulder return to training.pdf",kind:"PDF",on:"Nov 3",skills:3}];
  var areas=[
    {id:"a1",name:"How you program",from:["f1"],skills:[["Block length","Four-week blocks, with a lighter fourth week for anyone over 40 or new to lifting."],["Session order","Warm-up, one main lift, two paired accessories, then a carry or a finisher."],["Progression","Add 5 lb when every set hits the top of the rep range twice in a row."],["Semi-private rule","Everyone shares the warm-up and finisher. Main lifts come from each client's own program."],["When to deload","After a missed week, travel or a pain note, repeat the last good week before progressing."]]},
    {id:"a2",name:"Assessment and testing",from:["f2"],skills:[["Intake screen","Squat, hinge, push and carry, plus a 2 minute bike test, at the first session."],["Retest timing","Retest the main lift and bodyweight every four weeks."],["Health history","Ask about surgeries, medications and pain in the last 12 months before the first workout."]]},
    {id:"a3",name:"Recovery and injury",from:["f4"],skills:[["Knee pain","No jumping or deep lunges. Box squats and sled work until pain is 2 out of 10 or less for two weeks."],["Shoulder pain","No overhead pressing. Landmine and cable pressing are fine."],["Who decides","A coach changes the plan. Milton suggests swaps and never clears someone to return on its own."]]},
    {id:"a4",name:"How you talk to members",from:["f3"],skills:[["Tone","Warm and direct. First names. No exclamation marks in a first message."],["Missed sessions","Never guilt. Offer the next two open times."],["Prices","Milton shares list prices. Discounts and exceptions go to a person."],["Sign-off","Messages from Milton end with the gym's name, never a coach's."]]}
  ];
  var st={step:null,pending:null,open:{a1:true},edit:null};
  var SAMPLE={name:"Nutrition coaching guide.pdf",kind:"PDF",area:{name:"Nutrition coaching",skills:[["Protein target","0.7 to 1 g per pound of bodyweight, rounded to the nearest 10."],["Logging","Photo logs are fine. Never ask a member to weigh food."],["What Milton will not do","No meal plans for medical conditions. Those go to a coach."]]}};
  function uploadHTML(){
    if(st.step){var n=st.step, lab=["Upload","Analyze","Build"]; return '<div class="cz-steps">'+lab.map(function(l,i){return '<div class="'+(i+1<n?"done":(i+1===n?"on":""))+'"><span>'+(i+1<n?"&#10003;":i+1)+'</span>'+l+'</div>'}).join("")+'</div><div class="m" style="margin-top:10px" aria-live="polite">'+(n===1?"Uploading "+esc(st.pending.name)+".":(n===2?"Milton is reading "+esc(st.pending.name)+" and finding how it is organized.":"Milton is turning what it found into skills."))+'</div>'}
    return '<div class="ddrop"><b>Add what your gym already has</b><div class="m">Programs, intake forms, client notes, progressions and how you talk to members. PDF, DOCX, MD, TXT, CSV or images.</div><div class="acts" style="justify-content:center;margin-top:10px"><label class="btn hl" style="cursor:pointer">Choose files<input type="file" class="vh" data-czfile="1" accept=".pdf,.docx,.md,.txt,.csv,image/*"></label><button class="btn" data-act="czsample">Use a sample file</button></div></div>';
  }
  /* Programming templates: the gym's own programs become templates Milton builds from, after the owner approves them. */
  var pg={paste:false,msg:""};
  function isOwner(){var y=M.you&&M.you(); return !y||y.role==="Admin"}
  function progHTML(){
    var W=M.wbOps; if(!W) return "";
    var tps=W.templates(), wait=tps.filter(function(t){return t.status==="needs_approval"}), mine=tps.filter(function(t){return t.source==="Your gym"}), note=W.note(), own=isOwner();
    var h='<section class="card"><div class="ch"><h3>Programming templates</h3><span class="m">'+M.plural(mine.length,"approved template")+(wait.length?", "+wait.length+" waiting":"")+'</span></div>';
    h+='<div class="m" style="margin-bottom:10px">Add the programs your gym already runs. Milton turns them into templates in the Workout Builder and a short note about how you program. Nothing is used until '+(own?"you approve it":"the owner approves it")+'.</div>';
    if(own){
      h+=pg.paste?'<div class="inplace" style="margin:0 0 10px"><textarea class="fld" id="pgT" rows="7" aria-label="Paste a program" placeholder="Strength A:&#10;Back Squat 4x6&#10;Romanian Deadlift 3x8&#10;&#10;Strength B:&#10;Bench Press 4x6" style="flex:1 1 100%"></textarea><button class="btn sm hl" data-act="pgimport">Import</button><button class="btn sm quiet" data-act="pgpaste">Cancel</button></div>'
        :'<div class="acts" style="margin-bottom:10px"><label class="btn hl" style="cursor:pointer">Upload a program<input type="file" class="vh" data-pgfile="1" accept=".txt,.md,.csv"></label><button class="btn" data-act="pgpaste">Paste one</button></div>';
      if(pg.msg) h+='<div class="m" role="status" style="margin-bottom:10px">'+esc(pg.msg)+'</div>';
    }
    h+=wait.length?wait.map(function(t){return '<div class="row"><div class="what"><div class="t" style="font-weight:600">'+esc(t.name)+'</div><div class="m">Needs approval · '+M.plural((t.workouts||[]).length,"workout")+" · "+M.plural(t.weeks,"week")+'</div></div>'+(own?'<button class="btn sm quiet" data-act="pgopen" data-id="'+esc(t.template_id)+'">Review</button><button class="btn sm hl" data-act="pgok" data-id="'+esc(t.template_id)+'">Approve</button>':'<span class="m">Waiting for the owner</span>')+'</div>'}).join(""):'<div class="none">No templates waiting for approval.</div>';
    if(note.text){
      h+='<div style="margin-top:14px"><div class="ch" style="padding:0 0 6px"><b>How your gym programs</b><span class="m">'+(note.status==="approved"?"Approved · Milton follows it":"Draft from "+esc(note.from))+'</span></div>';
      h+=own&&note.status!=="approved"?'<textarea class="fld" id="pgN" rows="5" aria-label="Programming note" style="width:100%">'+esc(note.text)+'</textarea><div class="acts" style="margin-top:8px"><button class="btn sm hl" data-act="pgnote">Approve note</button></div>':'<div class="m" style="white-space:pre-wrap">'+esc(note.text)+'</div>';
      h+='</div>';
    }
    return h+'</section>';
  }
  function pgImport(text,file){
    text=String(text||"").trim(); if(!text) return M.toast("Paste a program first.");
    if(text.length>20000) return M.toast("That is too long. Import one program at a time.");
    try{var r=M.wbOps.importUpload(text,file); pg.paste=false; pg.msg=r.templates.length?"Milton found "+M.plural(r.templates.length,"template")+(r.note?" and a programming note":"")+". Review and approve below.":"Milton could not find any workouts in that. Put each workout name on its own line, ending with a colon."; re()}
    catch(e){M.toast(e.message)}
  }
  M.pages.customize={
    title:"Customize Milton",
    render:function(){
      var ns=areas.reduce(function(a,x){return a+x.skills.length},0);
      var h='<div class="stack"><section class="card"><div class="ch"><h3>Teach Milton</h3><span class="m">Upload, analyze, build</span></div>'+uploadHTML()+'</section>';
      h+='<section class="card"><div class="ch"><h3>What Milton knows</h3><span class="m">'+M.plural(areas.length,"area")+", "+M.plural(ns,"skill")+'</span></div>'+(areas.length?"":'<div class="none">Nothing yet. Add a document above and Milton builds this for you.</div>')+areas.map(function(a){var open=st.open[a.id];
        return '<div class="cz-area"><button class="cp-rowh" style="padding:12px 0" data-act="czopen" data-id="'+a.id+'" aria-expanded="'+!!open+'"><span class="cp-rt"><b>'+esc(a.name)+'</b><span class="m">'+M.plural(a.skills.length,"skill")+" · from "+esc(a.from.map(function(f){var x=files.filter(function(y){return y.id===f})[0]; return x?x.name:"a removed file"}).join(", "))+'</span></span><span class="cp-chev">'+(open?"&#9652;":"&#9662;")+'</span></button>'+(open?a.skills.map(function(s,i){var key=a.id+":"+i; return st.edit===key?'<div class="inplace" style="margin:0 0 8px"><input class="fld" id="czN" value="'+esc(s[0])+'" aria-label="Skill name" style="flex:1 1 160px;width:auto"><textarea class="fld" id="czT" rows="2" aria-label="What Milton does" style="flex:1 1 100%">'+esc(s[1])+'</textarea><button class="btn sm hl" data-act="czsave" data-id="'+key+'">Save</button><button class="btn sm quiet" data-act="czedit" data-id="">Cancel</button><button class="btn sm quiet" style="color:var(--err)" data-act="czrm" data-id="'+key+'">Remove skill</button></div>':'<div class="row" style="padding:9px 0"><div class="what"><div class="t" style="font-weight:600">'+esc(s[0])+'</div><div class="m">'+esc(s[1])+'</div></div><button class="btn sm quiet" data-act="czedit" data-id="'+key+'">Edit</button></div>'}).join(""):"")+'</div>'}).join("")+'</section>';
      h+=progHTML();
      h+='<section class="card"><div class="ch"><h3>Your documents</h3><span class="m">'+M.plural(files.length,"file")+'</span></div>'+(files.map(function(f){return '<div class="row"><span class="av" style="border-radius:10px;font-size:10px">'+f.kind+'</span><div class="what"><div class="t" style="font-weight:500">'+esc(f.name)+'</div><div class="m">Added '+f.on+" · "+M.plural(f.skills,"skill")+' came from it</div></div><button class="btn sm quiet" data-act="czfilerm" data-id="'+f.id+'">Remove</button></div>'}).join("")||'<div class="none">No documents yet.</div>')+'</section>';
      h+='<section class="card"><div class="ch"><h3>In your clients\' app</h3><span class="m">The defaults. A coach can change them for one client on the Client Profile.</span></div>'+[["program","Show each client their program","Clients see published workouts before each session."],["ask","Let Milton build workouts on request","Off keeps clients on your plan. Milton still answers questions."],["rule","Hide the program while paused or with nothing booked for 21 days","Scheduling, reminders and birthday messages stay on."]].map(function(a){return '<div class="setrow"><div><b>'+a[1]+'</b><div class="m">'+a[2]+'</div></div><button class="sw" role="switch" data-act="czapp" data-id="'+a[0]+'" aria-checked="'+G.appDefaults[a[0]]+'" aria-label="'+a[1]+'"></button></div>'}).join("")+'<div class="m" style="margin-top:10px">The assistant\'s name, your brand color and the AI switches are in <button class="link" data-act="zgo" data-id="settings:milton">Settings</button>.</div></section>';
      h+='<section class="card"><div class="ch"><h3>Start over</h3></div><div class="m">Removes every skill and document here. Milton goes back to coaching the general way until you teach it again.</div><div class="acts" style="margin-top:10px"><button class="btn sm danger" data-act="czwipe"'+(areas.length||files.length?"":" disabled")+'>Delete everything Milton learned</button></div></section></div>';
      return h;
    },
    brief:function(){var ns=areas.reduce(function(a,x){return a+x.skills.length},0); return {hd:areas.length?"I know "+M.plural(ns,"skill")+" across "+M.plural(areas.length,"area")+", from "+M.plural(files.length,"document")+".":"I have not learned anything about your gym yet.",items:areas.slice(0,4).map(function(a){return "<b>"+esc(a.name)+".</b> "+esc(a.skills[0][1])}),hint:"Ask Milton what it knows",sugg:["What does my SOP say about deload weeks?","How do you handle knee pain?","What are you not allowed to do?"]}},
    ask:function(q){
      var all=[]; areas.forEach(function(a){a.skills.forEach(function(s){all.push([a,s])})});
      var hit=function(re){return all.filter(function(x){return re.test(x[1][0]+" "+x[1][1])})};
      var m=/deload/i.test(q)?hit(/deload|lighter/i):(/knee/i.test(q)?hit(/knee/i):(/not allowed|will not|never/i.test(q)?hit(/never|not |no /i).slice(0,4):[]));
      if(m.length){m.forEach(function(x){st.open[x[0].id]=true}); M.render(); M.say(q,m.map(function(x){return x[1][1]}).join(" ")+" That comes from "+m[0][0].name+", which I opened on the right."); return true}
      if(/deload|knee|allowed/i.test(q)){M.say(q,"I do not have anything on that yet. Add a document that covers it and I will learn it."); return true}
      return false;
    }
  };
  var A=M.acts;
  function re(m){M.render(); if(m) M.toast(m)}
  function run(file,area){ if(st.step) return; st.pending=file; st.step=1; M.render(); setTimeout(function(){st.step=2; if(M.route.page==="customize") M.render()},900); setTimeout(function(){st.step=3; if(M.route.page==="customize") M.render()},2000); setTimeout(function(){var id="f"+Date.now(), a=area||{name:file.name.replace(/\.[^.]+$/,""),skills:[["What it covers","Milton read this file and will use it when a question touches it."]]}; files.push({id:id,name:file.name,kind:file.kind,on:"today",skills:a.skills.length}); areas.push({id:"a"+Date.now(),name:a.name,from:[id],skills:a.skills.map(function(s){return s.slice()})}); st.open[areas[areas.length-1].id]=true; st.step=null; st.pending=null; if(M.route.page==="customize") M.render(); M.toast("Milton learned "+M.plural(a.skills.length,"skill")+" from "+file.name+".")},3100) }
  A.czsample=function(){ if(files.some(function(f){return f.name===SAMPLE.name})) return M.toast("That sample is already added."); run({name:SAMPLE.name,kind:SAMPLE.kind},SAMPLE.area)};
  A.czopen=function(id){st.open[id]=!st.open[id]; st.edit=null; M.render()};
  A.czedit=function(id){st.edit=id||null; M.render()};
  A.czsave=function(id){var a=id.split(":"), ar=areas.filter(function(x){return x.id===a[0]})[0], n=$("czN").value.trim(), t=$("czT").value.trim(); if(!n||!t) return M.toast("A skill needs a name and what Milton does."); ar.skills[+a[1]]=[n,t]; st.edit=null; re("Saved. Milton follows it from the next message.")};
  A.czrm=function(id){var a=id.split(":"), ar=areas.filter(function(x){return x.id===a[0]})[0], s=ar.skills.splice(+a[1],1)[0]; st.edit=null; M.render(); M.toast("Skill removed.",function(){ar.skills.splice(+a[1],0,s); M.render()})};
  A.czfilerm=function(id){var f=files.filter(function(x){return x.id===id})[0], gone=areas.filter(function(a){return a.from.length===1&&a.from[0]===id}); M.confirm({title:"Remove "+f.name+"?",body:gone.length?"Milton forgets "+M.plural(gone.reduce(function(n,a){return n+a.skills.length},0),"skill")+" that came only from this file: "+esc(gone.map(function(a){return a.name}).join(", "))+".":"The skills that came from it stay, because other files back them up.",no:"Keep it",yes:"Remove",run:function(){files=files.filter(function(x){return x!==f}); areas=areas.filter(function(a){return gone.indexOf(a)<0}); re(f.name+" removed.")}})};
  A.pgpaste=function(){pg.paste=!pg.paste; pg.msg=""; M.render(); if(pg.paste) setTimeout(function(){var t=$("pgT"); if(t) t.focus()},0)};
  A.pgimport=function(){var t=$("pgT"); pgImport(t&&t.value,"Pasted text")};
  A.pgopen=function(){M.go({page:"workouts"})};
  A.pgok=function(id){ if(!isOwner()) return M.toast("Only the owner can approve templates."); var name=M.wbOps.approve({template_ids:[id]})[0]; pg.msg=""; re('"'+name+'" approved. Milton can build from it now.')};
  A.pgnote=function(){ if(!isOwner()) return M.toast("Only the owner can approve the note."); var t=$("pgN"), v=t?t.value.trim():""; if(!v) return M.toast("The note is empty."); M.wbOps.approve({note:v}); re("Note approved. Milton follows it from the next message.")};
  A.czapp=function(id){G.appDefaults[id]=!G.appDefaults[id]; re("Default turned "+(G.appDefaults[id]?"on":"off")+". Clients with their own setting keep it.")};
  A.czwipe=function(){M.confirm({title:"Delete everything Milton learned?",body:"This removes "+M.plural(areas.reduce(function(a,x){return a+x.skills.length},0),"skill")+" and "+M.plural(files.length,"document")+". It cannot be undone. Your programs, clients and messages are not touched.",no:"Keep it all",yes:"Delete everything",run:function(){areas=[]; files=[]; re("Deleted. Milton is back to coaching the general way.")}})};
  M.changes.push(function(el){ if(!(el.dataset&&el.dataset.pgfile&&el.files&&el.files[0])) return; var f=el.files[0]; el.value=""; if(f.size>200000) return M.toast("That file is too big. Use a text, Markdown or CSV file under 200 KB."); var r=new FileReader(); r.onload=function(){pgImport(r.result,f.name)}; r.onerror=function(){M.toast("Could not read "+f.name+".")}; r.readAsText(f)});
  M.changes.push(function(el){ if(el.dataset&&el.dataset.czfile&&el.files&&el.files[0]){var f=el.files[0], ext=(f.name.split(".").pop()||"").toUpperCase(); run({name:f.name,kind:ext.slice(0,4)||"FILE"},null)} });
})();
