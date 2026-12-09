/* Workout Builder: a week-by-week canvas for writing programs, and the shared exercise list behind it.
   Replicates the live builder in the Rule Sheet look. The page, the button and the window all say "program". */
(function(){
  var esc=M.esc, $=M.$, TODAY=DB.TODAY, DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  /* ---------- exercise library (shared with the Library page) ---------- */
  var EXR=[["Trap bar deadlift","Hinge","Lower","Trap bar","Glutes, hamstrings, back",3,5,1],["Romanian deadlift","Hinge","Lower","Barbell","Hamstrings, glutes",3,8,1],["Deadlift","Hinge","Lower","Barbell","Glutes, hamstrings, back",3,5,1],["Hip thrust","Hinge","Lower","Barbell, bench","Glutes",3,10,1],["Single-leg Romanian deadlift","Hinge","Lower","Dumbbell","Hamstrings, glutes",3,8,0],["Kettlebell swing","Hinge","Conditioning","Kettlebell","Glutes, hamstrings",4,15,1],
    ["Back squat","Squat","Lower","Barbell, rack","Quads, glutes",4,5,1],["Front squat","Squat","Lower","Barbell, rack","Quads, core",3,6,1],["Box squat","Squat","Lower","Barbell, box","Quads, glutes",3,8,1],["Goblet squat","Squat","Lower","Dumbbell","Quads, glutes",3,10,1],["Leg press","Squat","Lower","Machine","Quads, glutes",3,10,0],
    ["Split squat","Lunge","Lower","Dumbbells","Quads, glutes",3,8,1],["Reverse lunge","Lunge","Lower","Dumbbells","Quads, glutes",3,8,1],["Step-up","Lunge","Lower","Dumbbells, box","Quads, glutes",3,8,0],["Walking lunge","Lunge","Lower","Dumbbells","Quads, glutes",3,12,0],
    ["Bench press","Push","Upper","Barbell, bench","Chest, triceps",4,5,1],["Dumbbell bench press","Push","Upper","Dumbbells, bench","Chest, triceps",4,8,1],["Overhead press","Push","Upper","Barbell","Shoulders, triceps",3,8,1],["Landmine press","Push","Upper","Barbell, landmine","Shoulders, chest",4,8,0],["Half-kneeling cable press","Push","Upper","Cable","Chest, core",3,10,1],["Push-up","Push","Upper","Bodyweight","Chest, triceps",3,10,1],["Machine chest press","Push","Upper","Machine","Chest",3,10,0],
    ["Single-arm cable row","Pull","Upper","Cable","Lats, upper back",3,10,1],["Chest-supported row","Pull","Upper","Dumbbells, bench","Upper back",3,10,1],["Dumbbell row","Pull","Upper","Dumbbell, bench","Lats",3,10,1],["Seated cable row","Pull","Upper","Cable","Upper back",3,10,0],["Lat pulldown","Pull","Upper","Cable","Lats",3,10,1],["Pull-up","Pull","Upper","Bar","Lats, biceps",3,6,1],["Face pull","Pull","Upper","Cable","Rear shoulders",3,15,0],
    ["Pallof press","Core","Core","Cable or band","Core",3,10,1],["Pallof press hold","Core","Core","Cable or band","Core",3,20,0],["Dead bug","Core","Core","Bodyweight","Core",3,8,1],["Plank","Core","Core","Bodyweight","Core",3,45,1],["Side plank","Core","Core","Bodyweight","Obliques",3,30,0],["Copenhagen plank","Core","Core","Bench","Adductors, core",3,20,0],
    ["Farmer carry","Carry","Conditioning","Dumbbells","Grip, core",3,40,1],["Sled push","Carry","Conditioning","Sled","Legs, lungs",4,20,1],["Assault bike","Conditioning","Conditioning","Bike","Lungs",5,15,1],["Row erg","Conditioning","Conditioning","Rower","Lungs",4,250,0],["Jump rope","Conditioning","Conditioning","Rope","Calves, lungs",5,60,0],
    ["Calf raise","Isolation","Lower","Bodyweight","Calves",3,12,0],["Band external rotation","Isolation","Upper","Band","Rotator cuff",2,15,1],["Biceps curl","Isolation","Upper","Dumbbells","Biceps",3,12,0],["Triceps pressdown","Isolation","Upper","Cable","Triceps",3,12,0],
    ["World's greatest stretch","Other","Core","Bodyweight","Hips, thoracic spine",1,5,1],["Cat-cow","Other","Core","Bodyweight","Spine",1,10,0],["90/90 breathing","Other","Core","Bodyweight","Diaphragm",1,5,0]];
  var UNIT={"Plank":"s","Side plank":"s","Copenhagen plank":"s","Pallof press hold":"s","Farmer carry":"yd","Sled push":"yd","Assault bike":"cal","Row erg":"m","Jump rope":"s"};
  var REVIEW={"Machine chest press":"Filed under Pull by the import. Check the movement.","Leg press":"No coaching cues yet.","Walking lunge":"No video.","Seated cable row":"Possible duplicate of Single-arm cable row.","Row erg":"No coaching cues yet.","Cat-cow":"No video."};
  DB.EX=EXR.map(function(e,i){return {id:"x"+i,name:e[0],move:e[1],cat:e[2],equip:e[3],muscles:e[4],sets:e[5],target:e[6],unit:UNIT[e[0]]||"reps",video:!!e[7],status:REVIEW[e[0]]?"Needs review":"Active",why:REVIEW[e[0]]||"",source:i%7===3?"Your gym":"Milton library",cues:e[7]?"Set up square. Brace before you move. Own the last inch of every rep.":"",updated:"2026-"+(i%3?"10":"11")+"-"+("0"+(1+i%19)).slice(-2)}});
  function exDef(name){return DB.EX.filter(function(x){return x.name.toLowerCase()===String(name).toLowerCase()})[0]}
  function mkEx(name,sets,target,unit,load,opt){var d=exDef(name)||{sets:3,target:10,unit:"reps"}; var e={uid:"e"+(++uid),name:name,measure:unit==="s"||unit==="min"?"Time":(unit==="yd"||unit==="m"?"Distance":(unit==="cal"?"Calories":"Reps")),sets:sets||d.sets,target:target||d.target,unit:unit||d.unit,side:false,loadKind:load!=null?"Weight":"Bodyweight",load:load!=null?load:"",tempo:"",rest:90}; if(opt) Object.keys(opt).forEach(function(k){e[k]=opt[k]}); return e}
  var uid=0;
  function parse(e){var m=/(\d+) × (\d+)(?: (sec|yd))?( each)?/.exec(e[1])||[0,3,10], lb=/(\d+(?:\.\d+)?) lb/.exec(e[2]||""), u=m[3]==="sec"?"s":(m[3]||null); return mkEx(e[0],+m[1],+m[2],u||(exDef(e[0])||{}).unit||"reps",lb?+lb[1]:null,{side:!!m[4],note:lb?"":(e[2]||"")})}
  function warm(){return {uid:"g"+(++uid),g:true,kind:"Warm-Up",name:"Warm-up",rounds:1,rest:0,hold:true,items:[mkEx("World's greatest stretch",1,5,"reps",null,{side:true,rest:0}),mkEx("Cat-cow",1,10,"reps",null,{rest:0})]}}
  function fromCP(pid,type,goal){
    var c=DB.CP.get(pid), p=M.person(pid), g=DB.CP.progOn(c,TODAY); if(!g) return null;
    var dows=c.booked.map(function(b){return (b.dow+6)%7}).concat(c.solo.map(function(d){return (d+6)%7})).sort(), weeks=[], w, i;
    for(w=0;w<4;w++){var days=[null,null,null,null,null,null,null]; dows.forEach(function(d,ix){var L=g.rot[(w*dows.length+ix)%g.rot.length], W=g.workouts[L]; days[d]={name:"Workout "+L+" · "+W.name,items:[warm()].concat(W.ex.map(parse))}}); weeks.push({days:days})}
    return {id:"pg_"+pid,name:g.name,type:type,clients:[p.name],pid:pid,goal:goal||g.focus,weeks:weeks,status:"Active",coach:p.coach,start:g.start,time:c.booked[0]?DB.CP.f.tm(c.booked[0].time):"",mins:60};
  }
  function simple(name,items){return {name:name,items:[warm()].concat(items)}}
  var PROGS=[fromCP("dana","Private"),fromCP("devon","Private"),fromCP("leah","Private"),
    {id:"pg_sgt",name:"Small Group Training",type:"Group",clients:["Leah Ortiz","Chris Whitfield","Billy Tran","Devon Marsh"],cap:7,goal:"Full body strength and conditioning, three evenings a week.",status:"Active",coach:"Tori Lane",start:"2026-11-02",time:"5:30 PM",mins:60,enroll:"Self-enroll",weeks:[0,1,2,3].map(function(w){return {days:[simple("Lower + Carry",[mkEx("Goblet squat",3,10,"reps",35+w*5),mkEx("Kettlebell swing",4,15,"reps",35),mkEx("Farmer carry",3,40,"yd",40)]),null,simple("Upper + Core",[mkEx("Push-up",3,10),mkEx("Dumbbell row",3,10,"reps",30+w*5,{side:true}),mkEx("Plank",3,45,"s")]),null,simple("Conditioning",[{uid:"g"+(++uid),g:true,kind:"Circuit",name:"Engine",rounds:4,rest:60,items:[mkEx("Assault bike",1,15,"cal",null,{rest:0}),mkEx("Sled push",1,20,"yd",90,{rest:0}),mkEx("Jump rope",1,60,"s",null,{rest:0})]}]),null,null]}})},
    {id:"pg_semi",name:"Semi-Private Strength, 5:30 AM",type:"Semi",clients:["Dana Whitfield","Leah Ortiz","Billy Tran"],cap:4,goal:"Shared warm-up, individual lifts from each client's own program.",status:"Active",coach:"Tori Lane",start:"2026-11-02",time:"5:30 AM",mins:60,enroll:"Assigned",weeks:[0,1,2,3].map(function(){return {days:[simple("Shared warm-up and finisher",[mkEx("Sled push",4,20,"yd",90)]),null,simple("Shared warm-up and finisher",[mkEx("Farmer carry",3,40,"yd",35)]),null,null,null,null]}})},
    {id:"pg_jan",name:"January Kickoff",type:"Group",clients:[],cap:10,goal:"A four-week start for new members.",status:"Draft",coach:"Andre Lewis",weeks:[{days:[simple("Full body A",[mkEx("Goblet squat",3,10,"reps",25),mkEx("Push-up",3,8),mkEx("Seated cable row",3,10,"reps",50)]),null,null,simple("Full body B",[mkEx("Trap bar deadlift",3,5,"reps",95),mkEx("Dumbbell bench press",3,8,"reps",20),mkEx("Dead bug",3,8,"reps",null,{side:true})]),null,null,null]}]},
    {id:"pg_old1",name:"Knee Friendly Strength",type:"Private",clients:["Dana Whitfield"],pid:"dana",goal:"Keep training while the knee settles.",status:"Archived",coach:"Tori Lane",start:"2026-09-08",weeks:[{days:[simple("Lower + Pull",[mkEx("Box squat",3,8,"reps",50),mkEx("Sled push",4,20,"yd",70)]),null,simple("Upper + Core",[mkEx("Dumbbell bench press",4,8,"reps",27.5)]),null,null,null,null]}]},
    {id:"pg_old2",name:"Strength Block 1",type:"Private",clients:["Devon Marsh"],pid:"devon",goal:"Learn the squat, bench and deadlift.",status:"Archived",coach:"Andre Lewis",start:"2026-06-29",weeks:[{days:[null,simple("Squat + Pull",[mkEx("Back squat",4,5,"reps",235)]),null,null,simple("Bench + Hinge",[mkEx("Bench press",4,5,"reps",180)]),null,null]}]}
  ].filter(Boolean);
  var TEMPLATES=[{id:"tp1",name:"Beginner Full Body, 3 days",type:"Private",goal:"Three full body days for someone new to lifting.",weeks:[{days:[simple("Day 1",[mkEx("Goblet squat",3,10,"reps",25),mkEx("Dumbbell bench press",3,8,"reps",20),mkEx("Seated cable row",3,10,"reps",50),mkEx("Plank",3,30,"s")]),null,simple("Day 2",[mkEx("Trap bar deadlift",3,5,"reps",95),mkEx("Push-up",3,8),mkEx("Lat pulldown",3,10,"reps",70),mkEx("Dead bug",3,8,"reps",null,{side:true})]),null,simple("Day 3",[mkEx("Split squat",3,8,"reps",15,{side:true}),mkEx("Landmine press",3,8,"reps",25,{side:true}),mkEx("Dumbbell row",3,10,"reps",25,{side:true}),mkEx("Farmer carry",3,40,"yd",30)]),null,null]}]},
    {id:"tp2",name:"Upper and Lower, 4 days",type:"Private",goal:"Two upper and two lower days a week.",weeks:[{days:[simple("Lower 1",[mkEx("Back squat",4,5,"reps",135),mkEx("Romanian deadlift",3,8,"reps",95)]),simple("Upper 1",[mkEx("Bench press",4,5,"reps",115),mkEx("Dumbbell row",3,10,"reps",40,{side:true})]),null,simple("Lower 2",[mkEx("Deadlift",3,5,"reps",155),mkEx("Split squat",3,8,"reps",25,{side:true})]),simple("Upper 2",[mkEx("Overhead press",3,8,"reps",65),mkEx("Pull-up",3,6)]),null,null]}]}];
  DB.PROGS=PROGS;
  var st={type:"All",client:"",week:0,day:null,view:"week",sel:{},edit:null,menu:null,q:"",cat:"All",recent:[],swap:null,neu:null,copy:null,asg:null};
  function prog(id){return PROGS.filter(function(p){return p.id===id})[0]||TEMPLATES.filter(function(p){return p.id===id})[0]}
  function cur(){return prog(M.route.id)}
  function perWeek(p){return p.weeks[0].days.filter(Boolean).length}
  function flat(w){var o=[]; (w.items||[]).forEach(function(i){ if(i.g) i.items.forEach(function(x){o.push(x)}); else o.push(i)}); return o}
  function totals(w){var ex=flat(w), sets=0, secs=0; (w.items||[]).forEach(function(i){ if(i.g){i.items.forEach(function(x){var s=(+x.sets||0)*i.rounds; sets+=s; secs+=s*40}); secs+=i.rounds*(+i.rest||0)} else {var s=+i.sets||0; sets+=s; secs+=s*(45+(+i.rest||0))} }); return {n:ex.length,sets:sets,mins:Math.max(5,Math.round(secs/60/5)*5)}}
  function rest(s){return !s?"no rest":(s%60===0?(s/60)+" min":(s<60?s+" sec":Math.floor(s/60)+" min "+(s%60)+" sec"))}
  function has(v){return v!==""&&v!=null}
  function isUnset(e){return !has(e.target)}
  function rx(e){var u=e.unit||"reps", lk=e.loadKind, t=e.perSet?e.perSet.map(function(x){return x[0]}).join(", ")+" "+u:(has(e.sets)?e.sets+" × ":"")+e.target+" "+u; t+=e.side?" each side":"";
    var l; if(e.perSet){var ls=e.perSet.map(function(x){return x[1]}).filter(has); l=ls.length?ls.join(", ")+(lk==="Weight"?" lb":""):""} else l=lk==="Weight"?(has(e.load)?e.load+" lb":""):(lk==="% 1RM"?(has(e.load)?e.load+"% of 1RM":""):(lk==="RPE"?(has(e.load)?"RPE "+e.load:""):(lk==="Bodyweight"?"bodyweight":"")));
    return t+(l?" · "+l:"")+(e.note?" · "+e.note:"")+(e.tempo?" · tempo "+e.tempo:"")+(+e.rest?" · rest "+rest(+e.rest):"")}
  function tchip(t){return '<span class="chip '+(t==="Group"?"mist":(t==="Semi"?"":"solid"))+'">'+(t==="Semi"?"Semi-private":t)+'</span>'}
  function schip(s){return '<span class="chip '+(s==="Active"?"ok":(s==="Draft"?"mist":""))+'">'+(s==="Active"?"Live":s)+'</span>'}

  /* ---------- the list ---------- */
  function listHTML(tab){
    if(tab==="templates") return '<section class="card">'+TEMPLATES.map(function(t){return '<div class="row"><div class="what"><div class="t">'+esc(t.name)+" "+tchip(t.type)+'</div><div class="m">'+esc(t.goal)+" "+M.plural(t.weeks.length,"week")+", "+perWeek(t)+' days a week.</div></div><div class="acts"><button class="btn sm" data-act="wnew" data-id="'+t.id+'">Use template</button><button class="btn sm quiet" data-act="wopen" data-id="'+t.id+'">Open</button></div></div>'}).join("")+'</section>';
    var S={active:"Active",drafts:"Draft",archived:"Archived"}[tab], names=[]; PROGS.forEach(function(p){p.clients.forEach(function(c){ if(names.indexOf(c)<0) names.push(c) })});
    var L=PROGS.filter(function(p){return p.status===S&&(st.type==="All"||p.type===st.type)&&(!st.client||p.clients.indexOf(st.client)>=0)});
    return '<div class="rbar" style="margin-bottom:12px"><div class="seg">'+["All","Private","Semi","Group"].map(function(t){return '<button data-act="wtype" data-id="'+t+'" aria-pressed="'+(st.type===t)+'">'+(t==="Semi"?"Semi-private":t)+'</button>'}).join("")+'</div><span class="sp"></span><button class="btn sm" data-act="panel" data-id="wsess">Start a session</button><select class="csel" data-wclient="1" aria-label="Show one client\'s programs"><option value="">All clients</option>'+names.sort().map(function(n){return '<option'+(st.client===n?" selected":"")+'>'+esc(n)+'</option>'}).join("")+'</select></div><section class="card flush"><div class="tw" style="border-top:0"><table class="pin"><thead><tr><th>Program</th><th>Type</th><th>For</th><th>Length</th><th>Days a week</th><th>Coach</th><th>Status</th><th></th></tr></thead><tbody>'+(L.map(function(p){return '<tr class="go" data-act="wopen" data-id="'+p.id+'"><td><b>'+esc(p.name)+'</b></td><td>'+tchip(p.type)+'</td><td>'+(p.type==="Private"?esc(p.clients[0]||"Not assigned yet"):(p.clients.length?p.clients.length+" enrolled"+(p.cap?", room for "+p.cap:""):"Not assigned yet"))+'</td><td>'+M.plural(p.weeks.length,"week")+'</td><td>'+perWeek(p)+'</td><td>'+esc(p.coach||"None yet")+'</td><td>'+schip(p.status)+'</td><td><div class="ract"><button class="btn sm quiet" data-act="wopen" data-id="'+p.id+'">Open</button></div></td></tr>'}).join("")||'<tr><td colspan="8"><div class="none">'+(tab==="drafts"?"No drafts. Start one with New program.":"No programs here.")+'</div></td></tr>')+'</tbody></table></div></section>';
  }
  /* ---------- the builder ---------- */
  function exRow(e,p,di,inGroup){
    var open=st.edit===e.uid, un=isUnset(e), sid="wbsw-"+e.uid;
    var h='<div class="wb-ex'+(open?" on":"")+'" data-drop="e:'+e.uid+'" data-uid="'+e.uid+'">'+grip("e:"+e.uid,"Drag to move this exercise")+(inGroup?'':'<input type="checkbox" class="pick" data-wsel="'+e.uid+'"'+(st.sel[e.uid]?" checked":"")+' aria-label="Select '+esc(e.name)+'">')+'<div class="what"><div class="wb-nm"><input id="'+sid+'" class="wb-exname" data-addin="swap:'+e.uid+'" value="'+esc(e.name)+'" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+sid+'-l" aria-label="'+esc(e.name)+'. Type to swap the exercise"><div class="wb-ac" id="'+sid+'-l" role="listbox" aria-label="Matching exercises" hidden></div></div>'+tagHTML(e.name)+'</div><button class="wb-rxc'+(un?" unset":"")+'" data-act="wedit" data-id="'+e.uid+'" aria-expanded="'+open+'" aria-label="'+(un?"Set target for ":"Edit prescription for ")+esc(e.name)+'">'+(un?"Set target":esc(rx(e)))+'</button><button class="wb-rmx" data-act="wrm" data-id="'+e.uid+'" aria-label="Remove '+esc(e.name)+'">&times;</button></div>';
    if(open){
      var units={Reps:["reps"],Time:["s","min"],Distance:["yd","m"],Calories:["cal"]}[e.measure];
      h+='<div class="wb-rx"><div class="field"><label>Measure by</label><div class="seg">'+["Reps","Time","Distance","Calories"].map(function(m){return '<button data-act="wrxm" data-id="'+m+'" aria-pressed="'+(e.measure===m)+'">'+m+'</button>'}).join("")+'</div></div><div class="wb-rxg"><div class="field"><label for="rxSets">Sets</label><input id="rxSets" type="number" min="1" value="'+e.sets+'"></div><div class="field"><label for="rxT">Target</label><input id="rxT" type="number" min="1" value="'+e.target+'" placeholder="Not set"'+(e.perSet?" disabled":"")+'></div><div class="field"><label for="rxU">Unit</label><select id="rxU" data-wrx="unit">'+units.map(function(u){return '<option'+(e.unit===u?" selected":"")+'>'+u+'</option>'}).join("")+'</select></div><div class="field"><label for="rxLK">Load</label><select id="rxLK" data-wrx="loadKind">'+["None","Weight","% 1RM","RPE","Bodyweight"].map(function(u){return '<option'+((e.loadKind||"None")===u?" selected":"")+'>'+u+'</option>'}).join("")+'</select></div>'+(e.loadKind==="Bodyweight"||!e.loadKind||e.loadKind==="None"?"":'<div class="field"><label for="rxL">'+(e.loadKind==="Weight"?"Weight, lb":(e.loadKind==="RPE"?"RPE, 1 to 10":"Percent"))+'</label><input id="rxL" type="number" value="'+esc(e.load)+'"'+(e.perSet?" disabled":"")+'></div>')+'<div class="field"><label for="rxTempo">Tempo</label><input id="rxTempo" value="'+esc(e.tempo)+'" placeholder="3-1-1"></div><div class="field"><label for="rxRest">Rest, seconds</label><input id="rxRest" type="number" min="0" step="15" value="'+(has(e.rest)?e.rest:"")+'" placeholder="None"></div></div><div class="rbar" style="margin-top:8px"><button class="sw" role="switch" data-act="wrxside" aria-checked="'+!!e.side+'" aria-label="Per side"></button><span>Per side</span><span style="width:12px"></span><button class="sw" role="switch" data-act="wrxper" aria-checked="'+!!e.perSet+'" aria-label="Different reps or load per set"></button><span>Different reps or load per set</span></div>';
      if(e.perSet) h+='<div class="wb-sets">'+e.perSet.map(function(s,i){return '<div><span class="m">Set '+(i+1)+'</span><input class="fld" type="number" data-wps="'+i+':0" value="'+s[0]+'" aria-label="Set '+(i+1)+" "+e.unit+'"><input class="fld" type="number" data-wps="'+i+':1" value="'+esc(s[1])+'" aria-label="Set '+(i+1)+' load" placeholder="load"></div>'}).join("")+'</div>';
      h+='<div class="rbar" style="margin-top:10px"><button class="btn sm pri" data-act="wedit" data-id="'+e.uid+'">Done</button></div></div>';
    }
    return h;
  }
  function dayView(p,w,di,full){
    var d=w.days[di], t=totals(d), nsel=Object.keys(st.sel).filter(function(k){return st.sel[k]}).length, live=p.status==="Active";
    var lab=colLabel(p,w,di);
    var letter=LET[order(w).indexOf(di)]||"", showDay=layout(p)==="days"||(p.clients&&p.clients.length>0), menu=st.menu==="wday", canRun=p.status==="Active"&&p.clients.length;
    var h='<section class="wb-col wb-open'+(full?" wb-full":"")+'" data-drop="w:'+di+'" aria-label="'+esc(lab)+', open for editing"><div class="wb-wh">'+grip("w:"+di,"Drag to move this workout")+'<span class="wb-letter" aria-hidden="true">'+letter+'</span><input id="wbName" class="wb-wname" value="'+esc(d.name)+'" aria-label="Workout name" autocomplete="off">'+(showDay?'<span class="wb-wday">'+DAYS[di]+'</span>':"")+(full?"":'<button class="btn sm" data-act="wclose">Close</button>')+'<span class="pswrap"><button class="btn sm quiet wb-dots" data-act="wmenu" data-id="wday" aria-label="Workout options" aria-haspopup="menu" aria-expanded="'+menu+'">&middot;&middot;&middot;</button>'+(menu?'<span class="menu" role="menu">'+(canRun?'<button role="menuitem" data-act="wrun" data-id="'+di+'"><b>Start this workout</b></button>':"")+'<button role="menuitem" data-act="wdupday"><b>Duplicate workout</b></button><button role="menuitem" data-act="wallweeks"><b>Copy to all weeks</b></button><button role="menuitem" data-act="wpaste"><b>Paste workout</b></button><button role="menuitem" class="wb-danger" data-act="wrmday"><b>Remove workout</b></button></span>':"")+'</span></div><div class="wb-ed">';
    h+=nsel>1?'<div class="wb-grow"><select class="csel" data-wgroup="1" aria-label="Group the selected exercises"><option value="">Group '+nsel+' as</option>'+["Group","Warm-Up","Superset","Circuit","Giant Set","AMRAP","EMOM","Cool-Down"].map(function(k){return '<option>'+k+'</option>'}).join("")+'</select></div>':(d.items.filter(function(i){return !i.g}).length>1?'<div class="wb-grow m">Tick two or more to group them.</div>':"");
    if(!d.items.length) h+='<div class="none">Nothing here yet. Type an exercise below or paste a workout.</div>';
    d.items.forEach(function(it){
      if(!it.g){h+=exRow(it,p,di,false); return}
      h+='<div class="wb-group" data-drop="g:'+it.uid+'"><div class="wb-gh">'+grip("g:"+it.uid,"Drag to move this group")+'<span class="chip mist">'+it.kind+'</span><input class="fld" style="flex:1 1 120px;width:auto" data-wg="'+it.uid+':name" value="'+esc(it.name)+'" aria-label="Group name"><label class="m">Rounds <input class="fld" type="number" min="1" style="width:60px" data-wg="'+it.uid+':rounds" value="'+it.rounds+'"></label><label class="m">Rest between, sec <input class="fld" type="number" min="0" step="15" style="width:70px" data-wg="'+it.uid+':rest" value="'+it.rest+'"></label><button class="sw" role="switch" data-act="whold" data-id="'+it.uid+'" aria-checked="'+!!it.hold+'" aria-label="Hold when copying with progression"></button><span class="m">Hold</span><button class="btn sm quiet" data-act="wungroup" data-id="'+it.uid+'">Ungroup</button><button class="btn sm quiet" data-act="wmove" data-id="'+it.uid+':-1" aria-label="Move group up">&#8593;</button><button class="btn sm quiet" data-act="wmove" data-id="'+it.uid+':1" aria-label="Move group down">&#8595;</button></div>'+it.items.map(function(e){return exRow(e,p,di,true)}).join("")+'<div class="wb-addrow">'+addBox("g:"+it.uid,"Add exercise to this group")+'</div></div>'});
    h+='<div class="wb-addrow">'+addBox("day","Add exercise","Add exercise, like Bench press 3x10")+'</div>';
    h+='<div class="wb-quick" role="group" aria-label="Add a group">'+["Warm-Up","Superset","Circuit","EMOM"].map(function(k){return '<button class="btn sm" data-act="wqg" data-id="'+k+'">+ '+k+'</button>'}).join("")+'<button class="btn sm" data-act="wpaste">Paste workout</button></div>';
    h+='<div class="wb-stats">'+M.plural(t.n,"exercise")+" · "+t.sets+" total sets · about "+t.mins+' min</div>';
    h+=(live?'<div class="m" style="margin-top:6px">This program is live. Changes save as you make them and show in the client\'s app.</div>':"")+'</div></section>';
    return h;
  }
  function resHTML(R){return R.length?R.slice(0,40).map(function(x){return '<button data-act="wadd" data-id="'+x.id+'"><b>'+esc(x.name)+(x.custom?' <span class="wb-tag cus">Custom</span>':"")+'</b><span class="m">'+x.move+" · "+x.sets+" × "+x.target+(x.unit==="reps"?"":" "+x.unit)+'</span></button>'}).join(""):'<div class="m" style="padding:10px 4px">'+(st.cat==="Recent"?"Nothing added yet in this session.":"No exercise matches. Add it in Library.")+'</div>'}
  function builderHTML(p){
    var tpl=p.id.indexOf("tp")===0, w=p.weeks[Math.min(st.week,p.weeks.length-1)]; if(st.week>=p.weeks.length) st.week=p.weeks.length-1;
    var h='<button class="backl" data-act="wopen" data-id="">&#8249; All programs</button><section class="card"><div class="ch" style="margin:0"><div style="flex:1 1 260px;min-width:0"><input class="wb-title" id="wbTitle" value="'+esc(p.name)+'" aria-label="Program name"><div class="rbar" style="margin-top:6px">'+(tpl?tchip(p.type)+'<span class="chip">Template</span>':schip(p.status))+'<span class="m">'+(p.clients&&p.clients.length?esc(p.type==="Private"?p.clients[0]:p.clients.length+" enrolled")+(p.start?" · started "+DB.CP.f.sd(p.start):""):"Not assigned yet")+" · "+M.plural(p.weeks.length,"week")+", "+M.plural(perWeek(p),"day")+' a week</span></div></div><div class="acts">'+(tpl?'<button class="btn hl" data-act="wnew" data-id="'+p.id+'">Use template</button>':(p.status!=="Archived"?'<button class="btn pri" data-act="wassign">'+esc(asgLabel(p))+'</button>':"")+(p.status==="Active"&&p.clients.length?'<button class="btn hl" data-act="wrun" data-id="">Start workout</button>':"")+(p.pid?'<button class="btn sm" data-act="clopen" data-id="'+p.pid+'">Open client</button>':"")+'<button class="btn sm" data-act="wtemplate">Save as template</button><button class="btn sm quiet" data-act="warch">'+(p.status==="Archived"?"Make it a draft again":"Archive")+'</button>')+'</div></div><div class="rbar wb-hrow">'+(tpl?"":typeCtl(p))+'<span class="sp"></span>'+layCtl(p)+'</div>'+(st.typeBlock?'<div class="warnbox wb-tblock" role="alert"><span>'+esc(st.typeBlock)+'</span><button class="btn sm" data-act="wassign">Open Assign</button></div>':"")+'</section>';
    var ws=p.start?M.addDays(p.start,7*st.week):null, dview=st.view==="day";
    h+='<div class="wb-wbar"><div class="wb-wpills" role="group" aria-label="Weeks">'+p.weeks.map(function(x,i){return '<button data-act="wweek" data-id="'+i+'" aria-pressed="'+(i===st.week)+'" aria-label="Week '+(i+1)+'">'+(i+1)+'</button>'}).join("")+'<button class="wb-wadd" data-act="waddweek">+ Week</button></div><span class="m wb-winfo">Week '+(st.week+1)+" of "+p.weeks.length+(ws?" · "+DB.CP.f.sd(ws)+" to "+DB.CP.f.sd(M.addDays(ws,6)):" · dates appear once assigned")+'</span><span class="sp"></span><div class="wb-fill pills" role="group" aria-label="View"><button data-act="wview" data-id="week" aria-pressed="'+!dview+'">Week</button><button data-act="wview" data-id="day" aria-pressed="'+dview+'">Day</button></div><button class="btn sm" data-act="wcopyweek">Copy week</button></div>';
    if(st.day!=null&&!w.days[st.day]) st.day=null;
    var rot=layout(p)==="rotation", open=st.day!=null, cols=[], widths=[];
    if(dview){var seq=(rot?order(w):[0,1,2,3,4,5,6]).filter(function(i){return w.days[i]});
      if(!seq.length){h+='<div class="wb-col wb-addcol wb-dempty"><span class="m">No workouts in week '+(st.week+1)+' yet.</span><button class="btn sm" data-act="waddrot">Add workout</button></div>'; return '<div class="wb-root">'+h+'</div>'}
      if(st.day==null||seq.indexOf(st.day)<0) st.day=seq[0];
      var k=seq.indexOf(st.day), pv=seq[k-1], nx=seq[k+1];
      h+='<div class="wb-dnav"><button class="btn sm" data-act="wday" data-id="'+(pv==null?"":pv)+'"'+(pv==null?" disabled":"")+'>&#8249; Previous</button><span class="m">Workout '+(k+1)+' of '+seq.length+'</span><button class="btn sm" data-act="wday" data-id="'+(nx==null?"":nx)+'"'+(nx==null?" disabled":"")+'>Next &#8250;</button><button class="btn sm quiet" data-act="waddrot">Add workout</button></div>'+dayView(p,w,st.day,true);
      return '<div class="wb-root">'+h+'</div>'}
    (rot?order(w):[0,1,2,3,4,5,6]).forEach(function(i){var d=w.days[i];
      if(!d){cols.push('<div class="wb-col wb-rest" data-drop="r:'+i+'"><div class="k">'+DAYS[i]+'</div><div class="m">Rest</div><button class="btn sm" data-act="waddday" data-id="'+i+'" aria-label="Add a workout on '+DAYS[i]+'">'+(open?"Add":"Add workout")+'</button></div>'); widths.push(open?"minmax(64px,.45fr)":"minmax(96px,1fr)"); return}
      if(i===st.day){cols.push(dayView(p,w,i)); widths.push("minmax(380px,3fr)")} else {cols.push(sumCol(p,w,i)); widths.push(open?"minmax(108px,.8fr)":"minmax(120px,1fr)")}
    });
    if(rot){var n=order(w).length; cols.push('<div class="wb-col wb-addcol" data-drop="n:">'+(n<7?'<button class="btn sm" data-act="waddrot">Add workout</button><span class="m">Next in the rotation: '+LET[n]+'</span>':'<span class="m">A week holds up to 7 workouts.</span>')+'</div>'); widths.push(open?"minmax(84px,.5fr)":(n?"minmax(130px,.8fr)":"minmax(220px,1fr)"))}
    h+='<div class="wb-week'+(open?" has-open":"")+'" style="--wbcols:'+widths.join(" ")+'">'+cols.join("")+'</div>';
    return '<div class="wb-root">'+h+'</div>';
  }
  /* ---------- layout, summaries, type ---------- */
  var LET="ABCDEFG", TYPES=[["Private","Private"],["Semi","Semi-private"],["Group","Group"]], TNAME={Private:"Private",Semi:"Semi-private",Group:"Group"};
  function layout(p){return p.layout||"rotation"}
  function order(w){var o=(w.rot||[]).filter(function(i,k,a){return w.days[i]&&a.indexOf(i)===k}); w.days.forEach(function(d,i){ if(d&&o.indexOf(i)<0) o.push(i)}); w.rot=o; return o}
  function colLabel(p,w,di){return layout(p)==="rotation"?"Workout "+LET[order(w).indexOf(di)]:DAYS[di]}
  function nextLetter(w){var used=w.days.filter(Boolean).map(function(d){var m=/^Workout ([A-G])\b/.exec(d.name); return m&&m[1]}), pos=LET[order(w).length]; if(pos&&used.indexOf(pos)<0) return pos; for(var i=0;i<7;i++) if(used.indexOf(LET[i])<0) return LET[i]; return ""}
  function freeDay(w){var o=order(w), last=o.length?Math.max.apply(null,o):-1, i; for(i=last+1;i<7;i++) if(!w.days[i]) return i; for(i=0;i<7;i++) if(!w.days[i]) return i; return -1}
  function newDay(w,i,items){w.days[i]={name:("Workout "+nextLetter(w)).trim(),items:items||[]}; order(w); return w.days[i]}
  function grip(ref,label){return '<span class="wb-grip" draggable="true" data-drag="'+ref+'" title="'+esc(label)+'" aria-hidden="true"></span>'}
  function sumRx(e,inG){ if(isUnset(e)) return '<span class="wb-unset">Set target</span>'; var u=e.unit==="reps"?(inG||!has(e.sets)?" reps":""):" "+e.unit; return esc((inG||!has(e.sets)?"":e.sets+" × ")+e.target+u)}
  function sumItem(it){ if(it.g) return '<span class="wb-sg"><span class="k">'+esc(it.name||it.kind)+" · "+it.rounds+(it.rounds===1?" round":" rounds")+'</span>'+it.items.map(function(x){return '<span class="wb-si"><span>'+esc(x.name)+'</span><i>'+sumRx(x,true)+'</i></span>'}).join("")+'</span>'; return '<span class="wb-si"><span>'+esc(it.name)+'</span><i>'+sumRx(it)+'</i></span>'}
  function sumCol(p,w,i){var d=w.days[i], t=totals(d), lab=colLabel(p,w,i);
    return '<div class="wb-col wb-sum" data-drop="w:'+i+'"><div class="wb-colh">'+grip("w:"+i,"Drag to move this workout")+'<span class="k">'+esc(lab)+'</span></div><button class="wb-sumb" data-act="wday" data-id="'+i+'" aria-label="Open '+esc(d.name)+' to edit"><b>'+esc(d.name)+'</b><span class="m">'+M.plural(t.n,"exercise")+" · about "+t.mins+' min</span><span class="wb-list">'+(d.items.length?d.items.map(sumItem).join(""):'<span class="m">No exercises yet</span>')+'</span></button></div>'}
  function capOf(p,t){return t==="Private"?1:(p.type===t&&p.cap?p.cap:(t==="Semi"?4:20))}
  function asgLabel(p){var n=p.clients.length; if(!n) return "Assign"; if(n===1) return "Assigned to "+p.clients[0]; return n+" of "+capOf(p,p.type)+" assigned"}
  function pills(lbl,act,opts,on){return '<div class="wb-ctl"><span class="k">'+lbl+'</span><div class="pills" role="group" aria-label="'+lbl+'">'+opts.map(function(o){return '<button data-act="'+act+'" data-id="'+o[0]+'" aria-pressed="'+(on===o[0])+'">'+o[1]+'</button>'}).join("")+'</div></div>'}
  function typeCtl(p){return pills("Type","wsettype",TYPES,p.type)}
  function layCtl(p){return pills("Layout","wlayout",[["rotation","Rotation A·B·C"],["days","Set days"]],layout(p))}
  /* ---------- typed adding, custom movements, paste ---------- */
  var ALIAS={db:"dumbbell",bb:"barbell",kb:"kettlebell",rdl:"romanian deadlift",ohp:"overhead press"};
  function splitRx(s){s=String(s||"").trim(); var m=/^(.+?)[\s,]+(\d+)\s*x\s*(\d+)\s*([a-z]*)$/i.exec(s); return m?{name:m[1].trim(),sets:+m[2],target:+m[3],u:m[4].toLowerCase()}:{name:s}}
  function unitFrom(u){return u==="s"||u==="sec"?"s":(u==="min"||u==="yd"||u==="m"||u==="cal"?u:"reps")}
  function matches(q){var t=q.toLowerCase().split(/\s+/).filter(Boolean).map(function(x){return ALIAS[x]||x}); if(!t.length) return [];
    return DB.EX.filter(function(x){var n=x.name.toLowerCase(); return x.status!=="Archived"&&t.every(function(w){return n.indexOf(w)>=0})}).sort(function(a,b){var s=t.join(" "), ia=a.name.toLowerCase().indexOf(s)===0?0:1, ib=b.name.toLowerCase().indexOf(s)===0?0:1; return ia-ib||a.name.localeCompare(b.name)}).slice(0,7)}
  function nice(s){return s===s.toLowerCase()?s.charAt(0).toUpperCase()+s.slice(1):s}
  function newMove(name){var x={id:"xc"+(++uid),name:name,move:"Custom",cat:"Other",equip:"Not set",muscles:"Not set",sets:3,target:10,unit:"reps",video:false,status:"Active",why:"",source:"Your gym",cues:"",custom:true,fresh:true,updated:TODAY}; DB.EX.push(x); return x}
  function ensureDef(nm,news){var d=exDef(nm); if(d) return d; d=newMove(nice(nm)); if(news) news.push(d.name); return d}
  function mkFrom(nm,r,news){var d=ensureDef(nm,news), e; if(r.sets){e=mkEx(d.name,r.sets,r.target,r.u?unitFrom(r.u):d.unit)} else {e=mkEx(d.name,0,0,d.unit); e.sets=""; e.target=""} e.loadKind="None"; e.load=""; e.rest=""; e.tempo=""; return e}
  function tagHTML(name){var d=exDef(name); return d&&d.custom?'<button class="wb-tag '+(d.fresh?"new":"cus")+'" data-act="wmvopen" data-id="'+d.id+'" aria-label="'+(d.fresh?"New movement. Add details for ":"Custom movement. Edit details for ")+esc(d.name)+'">'+(d.fresh?"New":"Custom")+'</button>':""}
  function addBox(where,label,ph){var id="wbadd-"+where.replace(/[^a-z0-9]/gi,"");
    return '<div class="wb-addbox"><input id="'+id+'" class="fld wb-addin" data-addin="'+where+'" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="'+id+'-l" aria-label="'+esc(label)+'" placeholder="'+esc(ph||label)+'"><div class="wb-ac" id="'+id+'-l" role="listbox" aria-label="Matching exercises" hidden></div></div>'}
  var GROUPWORD=/superset|circuit|emom|amrap|warm|cool|giant|round|rest/i;
  function parsePaste(text,news){
    var L=String(text||"").split("\n").map(function(s){return s.trim()}), out=[], g=null, child=null, i;
    var rxOnly=function(s){return /^\d+\s*x\s*\d+\s*[a-z]*$/i.test(s||"")}, hasRx=function(s){return /\d+\s*x\s*\d+|\d+\s*rounds?/i.test(s||"")};
    for(i=0;i<L.length;i++){var s=L[i];
      if(!s){g=null; continue}
      if(rxOnly(s)) continue;
      if(rxOnly(L[i+1])){var r=splitRx(s+" "+L[i+1].replace(/\s+/g,"")), e=mkFrom(r.name,r,news); if(g){e.sets=1; e.rest=0; g.items.push(e)} else out.push(e); continue}
      if(hasRx(s)){var m=/^(.*?)\s*(\d.*)$/.exec(s), head=(m?m[1]:s).replace(/[-–:·,]+$/,"").trim(), tail=m?m[2]:"", nx=L[i+1];
        if(GROUPWORD.test(s)||(nx&&!hasRx(nx)&&!rxOnly(L[i+2]))){var h=head.toLowerCase();
          var sx=/(\d+)\s*x\s*(\d+)/i.exec(tail), rd=/(\d+)\s*rounds?/i.exec(tail), rs=/(\d+)\s*s(?:ec)?\s*rest/i.exec(tail), tm=!rs&&/(\d+)\s*s(?:ec)?\b/i.exec(tail);
          var kind=/superset/.test(h)?"Superset":/emom/.test(h)?"EMOM":/warm/.test(h)?"Warm-Up":/circuit/.test(h)?"Circuit":/amrap/.test(h)?"AMRAP":/giant/.test(h)?"Giant Set":/cool/.test(h)?"Cool-Down":"Group";
          child=sx?{sets:1,target:+sx[2],u:""}:(tm?{sets:1,target:+tm[1],u:"s"}:null);
          g={uid:"g"+(++uid),g:true,kind:kind,name:head&&h!==kind.toLowerCase()?head:kind,rounds:sx?+sx[1]:(rd?+rd[1]:3),rest:rs?+rs[1]:0,hold:false,items:[]}; out.push(g); continue}
      }
      var r2=splitRx(s);
      if(g){var e2=r2.sets?mkFrom(r2.name,{sets:1,target:r2.target,u:r2.u},news):mkFrom(r2.name,child||{},news); e2.sets=1; e2.rest=0; g.items.push(e2); continue}
      out.push(mkFrom(r2.name,r2,news))}
    return out.filter(function(it){return !it.g||it.items.length})}
  /* ---------- panels: new, copy, assign ---------- */
  M.panels.wnew=function(){var n=st.neu; return '<div class="sph"><div><h3>New program</h3><div class="m">Write it first. Decide who gets it when you assign.</div></div>'+M.px+'</div><form class="spb" id="wnewForm"><div class="k">Start from</div><button type="button" class="opt" data-act="wnewfrom" data-id="" aria-pressed="'+(!n.from)+'"><b>A blank program</b><span class="m">Seven rest days, ready for your first workout.</span></button>'+TEMPLATES.map(function(t){return '<button type="button" class="opt" data-act="wnewfrom" data-id="'+t.id+'" aria-pressed="'+(n.from===t.id)+'"><b>'+esc(t.name)+'</b><span class="m">'+esc(t.goal)+'</span></button>'}).join("")+'<div class="field"><label for="wnName">Name</label><input id="wnName" value="'+esc(n.name)+'" autocomplete="off" autofocus><div class="errmsg" id="wnErr" hidden>Give the program a name.</div></div><div class="two"><div class="field"><label for="wnWeeks">Length, in weeks</label><input id="wnWeeks" type="number" min="1" max="52" value="'+n.weeks+'"></div><div class="field"><label>Type</label><div class="pills">'+["Private","Semi","Group"].map(function(t){return '<button type="button" data-act="wnewtype" data-id="'+t+'" aria-pressed="'+(n.type===t)+'">'+(t==="Semi"?"Semi-private":t)+'</button>'}).join("")+'</div></div></div></form><div class="spf"><button class="btn pri" data-act="wnewgo">Create draft</button><button class="btn" data-act="pclose">Cancel</button></div>'};
  M.panels.wsess=function(){
    var now=function(p){return p.appts.some(function(a){return a.day==="Today"})}, C=DB.CP.clients().filter(function(p){return DB.CP.progOn(DB.CP.get(p.id),TODAY)}).sort(function(a,b){return (now(b)?1:0)-(now(a)?1:0)||a.name.localeCompare(b.name)});
    st.sess=st.sess||{};
    return '<div class="sph"><div><h3>Start a session</h3><div class="m">Pick who is training. Each client opens on their own next workout.</div></div>'+M.px+'</div><div class="spb"><div class="svc" style="margin:0">'+C.map(function(p){var g=DB.CP.progOn(DB.CP.get(p.id),TODAY), a=p.appts.filter(function(x){return x.day==="Today"})[0]; return '<label class="pk"><input type="checkbox" class="pick" data-wsess="'+p.id+'"'+(st.sess[p.id]?" checked":"")+'><span><b style="font-weight:600">'+esc(p.name)+'</b><div class="m">'+esc(g.name)+(a?" · booked today at "+a.time:"")+'</div></span></label>'}).join("")+'</div><div class="m">One client opens full screen. Several open side by side, and you can send each one to a tablet at their rack.</div><div class="k" style="margin-top:6px">Or run a whole group</div>'+PROGS.filter(function(g){return g.status==="Active"&&g.type!=="Private"&&g.clients.length}).map(function(g){return '<button class="opt" data-act="wrungroup" data-id="'+g.id+'"><b>'+esc(g.name)+'</b><span class="m">'+g.clients.length+" enrolled · "+(g.type==="Semi"?"each on their own program":"everyone on the class workout")+'</span></button>'}).join("")+'</div><div class="spf"><button class="btn pri" data-act="wsessgo">Start</button><button class="btn" data-act="pclose">Cancel</button></div>';
  };
  M.panels.wcopy=function(){
    var c=st.copy, p=cur(), body;
    if(c.kind==="day"){var d=p.weeks[st.week].days[st.day]; body='<div class="m">Copy <b>'+esc(d.name)+'</b> to other days. Days that already have a workout are protected.</div>'+p.weeks.map(function(w,wi){return '<div class="k" style="margin-top:8px">Week '+(wi+1)+'</div><div class="pills">'+DAYS.map(function(dn,di){var taken=!!w.days[di], key=wi+":"+di; return '<button data-act="wcopypick" data-id="'+key+'" aria-pressed="'+!!c.to[key]+'"'+(taken?" disabled":"")+'>'+dn+'</button>'}).join("")+'</div>'}).join("")}
    else body='<div class="m">Copy week '+(st.week+1)+' to later weeks.</div><div class="pills">'+p.weeks.map(function(w,wi){return wi===st.week?"":'<button data-act="wcopypick" data-id="'+wi+'" aria-pressed="'+!!c.to[wi]+'">Week '+(wi+1)+'</button>'}).join("")+'<button data-act="wcopypick" data-id="new" aria-pressed="'+!!c.to["new"]+'">Add a new week</button></div><div class="m">A week you copy onto is replaced.</div><div class="k" style="margin-top:10px">Automatic progression</div><button class="opt" data-act="wcopyprog" data-id="none" aria-pressed="'+(c.prog==="none")+'"><b>None</b><span class="m">An exact copy.</span></button><button class="opt" data-act="wcopyprog" data-id="rep" aria-pressed="'+(c.prog==="rep")+'"><b>Add 1 rep per set each week</b><span class="m">Only for exercises measured in reps.</span></button><button class="opt" data-act="wcopyprog" data-id="lb" aria-pressed="'+(c.prog==="lb")+'"><b>Add 5 lb each week</b><span class="m">Only for exercises with a weight.</span></button><div class="m">Groups set to Hold stay unchanged.</div>';
    return '<div class="sph"><div><h3>'+(c.kind==="day"?"Copy workout":"Copy week")+'</h3><div class="m">'+esc(p.name)+'</div></div>'+M.px+'</div><div class="spb">'+body+'</div><div class="spf"><button class="btn pri" data-act="wcopygo">Copy</button><button class="btn" data-act="pclose">Cancel</button></div>';
  };
  M.panels.wasg=function(){
    var a=st.asg, p=cur(), cl=DB.CP.clients();
    if(a.step===2){var d0=a.start, wk=p.weeks[0]; return '<div class="sph"><div><h3>Review, then publish</h3><div class="m">Nothing reaches a client until you publish.</div></div>'+M.px+'</div><div class="spb"><dl class="vrows"><div><dt>Program</dt><dd>'+esc(p.name)+'</dd></div><div><dt>For</dt><dd>'+esc(a.who.join(", "))+'</dd></div><div><dt>Coach</dt><dd>'+esc(a.coach)+'</dd></div><div><dt>Starts</dt><dd>'+DB.CP.f.wd(d0)+" at "+esc(a.time)+", "+a.mins+' min</dd></div>'+(p.type!=="Private"?'<div><dt>Enrollment</dt><dd>'+a.enroll+'</dd></div>':"")+'</dl><div class="k">Week 1 on real dates</div>'+DAYS.map(function(dn,i){var d=wk.days[i], iso=M.addDays(d0,i-((DB.CP.f.dow(d0)+6)%7)); return d?'<div class="row" style="padding:8px 0"><div class="when" style="flex:0 0 110px"><b>'+DB.CP.f.wd(iso)+'</b></div><div class="what">'+esc(d.name)+'</div></div>':""}).join("")+'</div><div class="spf"><button class="btn pri" data-act="wpublish">Publish</button><button class="btn" data-act="wasgstep" data-id="1">Back</button></div>'}
    return '<div class="sph"><div><h3>Assign program</h3><div class="m">'+esc(p.name)+'</div></div>'+M.px+'</div><div class="spb"><div class="field"><label>Type</label><div class="pills">'+[["Private","Private 1:1"],["Semi","Semi-private small group"],["Group","Group open class"]].map(function(t){return '<button data-act="wasgtype" data-id="'+t[0]+'" aria-pressed="'+(p.type===t[0])+'">'+t[1]+'</button>'}).join("")+'</div></div><div class="field"><label>'+(p.type==="Private"?"Client":"Clients")+'</label><div class="svc" style="margin:0">'+cl.map(function(c){return '<label class="pk"><input type="'+(p.type==="Private"?"radio":"checkbox")+'" name="wasgwho" class="pick" data-wasg="'+esc(c.name)+'"'+(a.who.indexOf(c.name)>=0?" checked":"")+'><span>'+esc(c.name)+'</span><span class="m">'+esc(c.coach||"Needs a coach")+'</span></label>'}).join("")+'</div></div>'+(p.type!=="Private"?'<div class="field"><label>Enrollment</label><div class="pills">'+["Assigned","Self-enroll"].map(function(t){return '<button data-act="wasgenroll" data-id="'+t+'" aria-pressed="'+(a.enroll===t)+'">'+(t==="Assigned"?"Assigned by the coach":"Clients enroll themselves")+'</button>'}).join("")+'</div></div>':"")+'<div class="field"><label for="waCoach">Coach</label><select id="waCoach">'+DB.TEAM.map(function(t){return '<option'+(a.coach===t.name?" selected":"")+'>'+esc(t.name)+'</option>'}).join("")+'</select></div><div class="two"><div class="field"><label for="waStart">Week 1 starts</label><input id="waStart" type="date" value="'+a.start+'" min="'+TODAY+'"></div><div class="field"><label for="waTime">Start time</label><select id="waTime">'+["5:30 AM","6:30 AM","9:00 AM","12:00 PM","4:00 PM","5:30 PM"].map(function(t){return '<option'+(a.time===t?" selected":"")+'>'+t+'</option>'}).join("")+'</select></div></div><div class="field"><label for="waMins">Length, in minutes</label><input id="waMins" type="number" step="5" value="'+a.mins+'" style="max-width:120px"></div><div class="m">Times use your gym\'s time zone, '+DB.GYM.tz+'.</div><div class="errline" id="waErr"></div></div><div class="spf"><button class="btn pri" data-act="wasgstep" data-id="2">Review</button><button class="btn" data-act="pclose">Cancel</button></div>';
  };

  M.pages.workouts={
    title:"Workout Builder",
    tabs:function(r){ if(r.id) return null; var n=function(s){return PROGS.filter(function(p){return p.status===s}).length}; return [["active","Live",n("Active")],["drafts","Drafts",n("Draft")],["archived","Archived",n("Archived")],["templates","Templates",TEMPLATES.length]] },
    top:function(r){return r.id?null:["wnew","New program",""]},
    render:function(r){var p=r.id&&prog(r.id); if(p) return builderHTML(p); st.day=null; st.edit=null; return listHTML(r.tab||"active")},
    brief:function(r){
      var p=r.id&&prog(r.id);
      if(p){var w=p.weeks[st.week]||p.weeks[0], d=st.day!=null&&w.days[st.day]; if(d){var t=totals(d); return {hd:esc(d.name)+": "+M.plural(t.n,"exercise")+", "+t.sets+" sets, about "+t.mins+" minutes.",items:[t.mins>(p.mins||60)?"<b>Runs long.</b> It is about "+t.mins+" minutes against a "+(p.mins||60)+" minute session.":"It fits a "+(p.mins||60)+" minute session."],hint:"Ask Milton about this workout",sugg:["Make this a superset day","Add a cool-down"]}}
        return {hd:esc(p.name)+" is "+M.plural(p.weeks.length,"week")+" long, "+M.plural(perWeek(p),"day")+" a week.",items:[p.status==="Draft"?"It is a draft. Assign it, review it on real dates, then publish.":(p.status==="Active"?"It is live"+(p.clients.length?" for "+esc(p.clients.slice(0,3).join(", "))+(p.clients.length>3?" and "+(p.clients.length-3)+" more":""):"")+".":"It is archived.")],hint:"Ask Milton about this program",sugg:["Copy this week with 5 lb more","Add a deload week"]}}
      return {hd:PROGS.filter(function(x){return x.status==="Active"}).length+" live programs, "+M.plural(PROGS.filter(function(x){return x.status==="Draft"}).length,"draft")+".",items:["Tell me who it is for and what you want, and I will write the draft and open it here.","Paste a workout you already have and I will keep the order, sets and groupings."],hint:"Ask Milton to build a program",sugg:["Build a 1-week, 2-day program for Chris, full body, dumbbells only","Which clients have no program?"]};
    },
    ask:function(q){
      var p=M.route.id&&prog(M.route.id), m;
      if(!p&&(m=/build .*program for (\w+)/i.exec(q))){var who=M.people().filter(function(x){return x.first.toLowerCase()===m[1].toLowerCase()})[0], np={id:"pg"+Date.now(),name:(who?who.first+"'s ":"")+"Full Body, Dumbbells",type:"Private",clients:[],goal:"Full body, dumbbells only.",status:"Draft",coach:M.you().name,byMilton:true,weeks:[{days:[simple("Full body A",[mkEx("Goblet squat",3,10,"reps",30),mkEx("Dumbbell bench press",3,8,"reps",25),mkEx("Dumbbell row",3,10,"reps",30,{side:true}),mkEx("Farmer carry",3,40,"yd",35)]),null,null,simple("Full body B",[mkEx("Split squat",3,8,"reps",20,{side:true}),mkEx("Single-leg Romanian deadlift",3,8,"reps",25,{side:true}),mkEx("Push-up",3,10),mkEx("Dead bug",3,8,"reps",null,{side:true})]),null,null,null]}]}; PROGS.push(np); st.week=0; st.day=null; M.go({page:"workouts",id:np.id}); M.say(q,"Done. Two full body sessions with a grouped warm-up, dumbbells only. It is a draft and nobody sees it yet. Change anything, then Assign it"+(who?" to "+who.first:"")+"."); return true}
      if(!p&&/no program/i.test(q)){var none=DB.CP.clients().filter(function(c){return !DB.CP.progOn(DB.CP.get(c.id),TODAY)}); M.say(q,none.length?none.map(function(c){return c.name}).join(", ")+".":"Every client has a program."); return true}
      if(p&&/copy this week/i.test(q)){st.copy={kind:"week",to:{"new":true},prog:"lb"}; M.openPanel("wcopy"); M.say(q,"I set it up: a new week with 5 lb more on every weighted exercise. Press Copy to make it."); return true}
      if(p&&/deload/i.test(q)){var src=p.weeks[st.week], nw=JSON.parse(JSON.stringify(src)); nw.days.forEach(function(d){ if(d) flat(d).forEach(function(e){e.uid="e"+(++uid); e.sets=Math.max(1,e.sets-1); if(e.loadKind==="Weight"&&e.load!=="") e.load=Math.round(e.load*0.9/5)*5})}); p.weeks.push(nw); st.week=p.weeks.length-1; st.day=null; M.render(); M.say(q,"Added week "+p.weeks.length+" as a deload: one set fewer and about 10% lighter on every weighted exercise."); return true}
      if(p&&/cool-down/i.test(q)&&st.day!=null){p.weeks[st.week].days[st.day].items.push({uid:"g"+(++uid),g:true,kind:"Cool-Down",name:"Cool-down",rounds:1,rest:0,hold:true,items:[mkEx("90/90 breathing",1,5,"reps",null,{rest:0}),mkEx("Cat-cow",1,10,"reps",null,{rest:0})]}); M.render(); M.say(q,"Added a cool-down group at the end."); return true}
      if(p&&/superset/i.test(q)&&st.day!=null){var d=p.weeks[st.week].days[st.day], singles=d.items.filter(function(i){return !i.g}), out=d.items.filter(function(i){return i.g}), i; for(i=0;i+1<singles.length;i+=2) out.push({uid:"g"+(++uid),g:true,kind:"Superset",name:"Superset "+(i/2+1),rounds:Math.max(singles[i].sets,singles[i+1].sets),rest:90,items:[singles[i],singles[i+1]].map(function(e){e.sets=1; e.rest=0; return e})}); if(singles.length%2) out.push(singles[singles.length-1]); d.items=out; M.render(); M.say(q,"Paired the exercises into supersets, in the order you had them. Rounds match the sets, with 90 seconds between rounds."); return true}
      return false;
    }
  };
  var A=M.acts;
  function re(m){M.render(); if(m) M.toast(m)}
  function day(){var p=cur(); return p.weeks[st.week].days[st.day]}
  function find(u){var d=day(), r=null; d.items.forEach(function(it,i){ if(it.uid===u) r={list:d.items,i:i,e:it}; if(it.g) it.items.forEach(function(x,j){ if(x.uid===u) r={list:it.items,i:j,e:x,g:it} })}); return r}
  function grab(){var p=cur(); if(!p) return; var e=$("wbTitle"); if(e&&e.value.trim()) p.name=e.value.trim(); e=$("wbName"); if(e&&st.day!=null&&day()) day().name=e.value.trim()||"Workout"; if(st.edit){var f=find(st.edit); if(f){var x=f.e, n=function(id,c,min){var el=$(id); if(!el||el.disabled) return c; if(el.value.trim()==="") return ""; var v=parseFloat(el.value); return isNaN(v)||v<min?c:v}; x.sets=n("rxSets",x.sets,1); if(has(x.sets)) x.sets=Math.round(x.sets); x.target=n("rxT",x.target,1); x.rest=n("rxRest",x.rest,0); if($("rxL")&&!$("rxL").disabled) x.load=$("rxL").value===""?"":parseFloat($("rxL").value); if($("rxTempo")) x.tempo=$("rxTempo").value.trim(); if(x.perSet&&x.sets>0){while(x.perSet.length<x.sets) x.perSet.push(x.perSet[x.perSet.length-1].slice()); x.perSet.length=x.sets}}}}
  M.wbGrab=grab;
  A.wtype=function(id){st.type=id; M.render()};
  A.wopen=function(id){grab(); st.week=0; st.day=null; st.edit=null; st.sel={}; st.menu=null; st.swap=null; M.go(id?{page:"workouts",id:id}:{page:"workouts"})};
  A.wnew=function(id){var t=id&&prog(id); st.neu={from:id||"",name:t?t.name:"",weeks:t?Math.max(4,t.weeks.length):4,type:t?t.type:"Private"}; M.openPanel("wnew")};
  function ngrab(){var n=st.neu; n.name=$("wnName").value.trim(); n.weeks=Math.max(1,Math.min(52,parseInt($("wnWeeks").value,10)||4))}
  A.wnewfrom=function(id){ngrab(); var n=st.neu, t=id&&prog(id); n.from=id; if(t&&!n.name){n.name=t.name; n.type=t.type} M.renderPanel()};
  A.wnewtype=function(id){ngrab(); st.neu.type=id; M.renderPanel()};
  A.wnewgo=function(){ngrab(); var n=st.neu; if(!n.name){$("wnErr").hidden=false; return} var t=n.from&&prog(n.from), weeks=[], i; for(i=0;i<n.weeks;i++) weeks.push(t?JSON.parse(JSON.stringify(t.weeks[i%t.weeks.length])):{days:[null,null,null,null,null,null,null]}); weeks.forEach(function(w){w.days.forEach(function(d){ if(d) d.items.forEach(function(it){it.uid=(it.g?"g":"e")+(++uid); if(it.g) it.items.forEach(function(x){x.uid="e"+(++uid)})})})}); var p={id:"pg"+Date.now(),name:n.name,type:n.type,clients:[],goal:t?t.goal:"",status:"Draft",coach:M.you().name,weeks:weeks}; PROGS.push(p); M.closePanel(); st.week=0; st.day=null; M.go({page:"workouts",id:p.id}); M.toast("Draft created. Nobody sees it until you assign and publish.")};
  M.submits.wnewForm=function(){A.wnewgo()};
  A.wweek=function(id){grab(); st.week=+id; st.day=null; st.edit=null; st.sel={}; M.render()};
  A.waddweek=function(){grab(); var p=cur(); p.weeks.push({days:[null,null,null,null,null,null,null]}); st.week=p.weeks.length-1; st.day=null; re("Week "+p.weeks.length+" added.")};
  A.wday=function(id){grab(); st.day=id===""?null:+id; st.edit=null; st.sel={}; st.menu=null; st.swap=null; st.q=""; M.render(); window.scrollTo(0,0)};
  A.waddday=function(id){grab(); var p=cur(); p.weeks[st.week].days[+id]={name:"Workout",items:[]}; st.day=+id; st.edit=null; st.sel={}; M.render(); var e=$("wbName"); if(e) e.select()};
  A.wrmday=function(){var p=cur(), d=day(); M.confirm({title:"Remove "+d.name+"?",body:DAYS[st.day]+" of week "+(st.week+1)+" goes back to a rest day."+(p.status==="Active"?" The program is live, so the client stops seeing this workout.":""),no:"Keep it",yes:"Remove workout",run:function(){p.weeks[st.week].days[st.day]=null; st.day=null; re("Workout removed.")}})};
  A.wadd=function(id){grab(); var x=DB.EX.filter(function(e){return e.id===id})[0], d=day(); if(st.swap){var f=find(st.swap); if(f){f.e.name=x.name; f.e.note=""} st.swap=null; return re("Swapped to "+x.name+". Sets, reps and rest carried over.")} d.items.push(mkEx(x.name)); if(st.recent.indexOf(x.name)<0) st.recent.unshift(x.name); M.render(); var q=$("wbq"); if(q) q.focus()};
  A.wcat=function(id){st.cat=id; M.render()};
  A.wedit=function(id){grab(); st.edit=st.edit===id?null:id; st.menu=null; M.render()};
  A.wmenu=function(id){st.menu=st.menu===id?null:id; M.render()};
  A.wswap=function(id){grab(); st.swap=id||null; st.menu=null; M.render()};
  A.wdup=function(id){grab(); var f=find(id), c=JSON.parse(JSON.stringify(f.e)); c.uid="e"+(++uid); f.list.splice(f.i+1,0,c); st.menu=null; M.render()};
  A.wrm=function(id){grab(); var f=find(id), nm=f.e.name, e=f.e, list=f.list, i=f.i; list.splice(i,1); if(f.g&&!f.g.items.length){var d=day(); d.items.splice(d.items.indexOf(f.g),1)} st.menu=null; if(st.edit===id) st.edit=null; M.render(); M.toast(nm+" removed.",function(){list.splice(i,0,e); M.render()})};
  A.wmove=function(id){grab(); var a=id.split(":"), f=find(a[0]), j=f.i+(+a[1]); if(j<0||j>=f.list.length) return; f.list.splice(f.i,1); f.list.splice(j,0,f.e); M.render()};
  A.wrxm=function(id){grab(); var e=find(st.edit).e; e.measure=id; e.unit={Reps:"reps",Time:"s",Distance:"yd",Calories:"cal"}[id]; M.render()};
  A.wrxside=function(){grab(); var e=find(st.edit).e; e.side=!e.side; M.render()};
  A.wrxper=function(){grab(); var e=find(st.edit).e, i; if(e.perSet) e.perSet=null; else {e.perSet=[]; if(!has(e.sets)) e.sets=1; for(i=0;i<e.sets;i++) e.perSet.push([e.target,e.load])} M.render()};
  A.whold=function(id){grab(); var g=find(id).e; g.hold=!g.hold; M.render()};
  A.wungroup=function(id){grab(); var f=find(id), g=f.e; g.items.forEach(function(e){e.sets=Math.max(e.sets,g.rounds)}); Array.prototype.splice.apply(f.list,[f.i,1].concat(g.items)); re("Ungrouped.")};
  A.wtemplate=function(){grab(); var p=cur(), t=JSON.parse(JSON.stringify(p)); t.id="tp"+Date.now(); t.clients=[]; delete t.pid; delete t.status; TEMPLATES.push(t); re(p.name+" saved as a template.")};
  A.warch=function(){grab(); var p=cur(); if(p.status==="Archived"){p.status="Draft"; return re(p.name+" is a draft again.")} M.confirm({title:"Archive "+p.name+"?",body:p.status==="Active"?"It is live. Clients stop seeing it, and their logged results stay on their profiles.":"It moves to Archived. You can make it a draft again later.",no:"Keep it",yes:"Archive",run:function(){p.status="Archived"; re(p.name+" archived.")}})};
  function todayIdx(p){var w=p.weeks[Math.min(st.week,p.weeks.length-1)], i=(DB.CP.f.dow(TODAY)+6)%7; if(w.days[i]) return i; for(var k=0;k<7;k++) if(w.days[k]) return k; return -1}
  A.wrun=function(id){grab(); var p=cur(), w=p.weeks[Math.min(st.week,p.weeks.length-1)], di=id===""||id==null?todayIdx(p):+id, d=w.days[di]; if(!d) return M.toast("Add a workout to this week first.");
    if(p.type==="Private"&&p.pid){var m=/^Workout ([A-Z])\b/.exec(d.name); return M.live.open(p.pid,null,m?m[1]:null)}
    M.live.openGroup(p,d)};
  A.wrungroup=function(id){var p=prog(id), i=(DB.CP.f.dow(TODAY)+6)%7, d=p.weeks[0].days[i]||p.weeks[0].days.filter(Boolean)[0]; M.closePanel(); M.live.openGroup(p,d)};
  A.wsessgo=function(){var ids=Object.keys(st.sess||{}).filter(function(k){return st.sess[k]}); if(!ids.length) return M.toast("Pick at least one client."); st.sess={}; M.closePanel(); if(ids.length===1) M.live.open(ids[0]); else M.live.openMany(ids)};
  A.wcopyday=function(){grab(); st.copy={kind:"day",to:{}}; M.openPanel("wcopy")};
  A.wcopyweek=function(){grab(); st.copy={kind:"week",to:{},prog:"none"}; M.openPanel("wcopy")};
  A.wcopypick=function(id){st.copy.to[id]=!st.copy.to[id]; M.renderPanel()};
  A.wcopyprog=function(id){st.copy.prog=id; M.renderPanel()};
  function reid(d){d.items.forEach(function(it){it.uid=(it.g?"g":"e")+(++uid); if(it.g) it.items.forEach(function(x){x.uid="e"+(++uid)})}); return d}
  A.wcopygo=function(){
    var c=st.copy, p=cur(), keys=Object.keys(c.to).filter(function(k){return c.to[k]}), n=0;
    if(!keys.length) return M.toast("Pick where to copy it.");
    if(c.kind==="day"){var d=day(); keys.forEach(function(k){var a=k.split(":"); if(!p.weeks[+a[0]].days[+a[1]]){p.weeks[+a[0]].days[+a[1]]=reid(JSON.parse(JSON.stringify(d))); n++}}); M.closePanel(); return re("Copied to "+M.plural(n,"day")+".")}
    var src=p.weeks[st.week], targets=keys.filter(function(k){return k!=="new"}).map(Number); if(c.to["new"]){p.weeks.push({days:[]}); targets.push(p.weeks.length-1)}
    targets.sort(function(a,b){return a-b}).forEach(function(wi){var step=Math.max(1,wi-st.week), w=JSON.parse(JSON.stringify(src)); w.days.forEach(function(d){ if(!d) return; reid(d); d.items.forEach(function(it){var bump=function(e){ if(c.prog==="rep"&&e.measure==="Reps"){e.target+=step; if(e.perSet) e.perSet.forEach(function(s){s[0]+=step})} if(c.prog==="lb"&&e.loadKind==="Weight"&&e.load!==""){e.load=+e.load+5*step; if(e.perSet) e.perSet.forEach(function(s){ if(s[1]!=="") s[1]=+s[1]+5*step})}}; if(it.g){ if(!it.hold) it.items.forEach(bump)} else bump(it)})}); p.weeks[wi]=w; n++});
    M.closePanel(); st.week=targets[targets.length-1]; st.day=null; re("Copied to "+M.plural(n,"week")+(c.prog==="none"?".":", with "+(c.prog==="rep"?"1 more rep per set":"5 lb more")+" each week."));
  };
  A.wassign=function(){grab(); var p=cur(); st.asg={step:1,who:[],coach:p.coach||M.you().name,start:M.addDays(TODAY,3),time:"5:30 PM",mins:60,enroll:"Assigned"}; M.openPanel("wasg")};
  function agrab(){var a=st.asg; if($("waCoach")){a.coach=$("waCoach").value; a.start=$("waStart").value||a.start; a.time=$("waTime").value; a.mins=parseInt($("waMins").value,10)||60}}
  A.wasgtype=function(id){agrab(); var p=cur(); p.type=id; if(id==="Private") st.asg.who=st.asg.who.slice(0,1); M.renderPanel()};
  A.wasgenroll=function(id){agrab(); st.asg.enroll=id; M.renderPanel()};
  A.wasgstep=function(id){agrab(); var a=st.asg, p=cur(); if(+id===2){ if(!a.who.length){$("waErr").textContent="Pick "+(p.type==="Private"?"a client.":"at least two clients."); return} if(p.type!=="Private"&&a.who.length<2){$("waErr").textContent="A "+(p.type==="Semi"?"semi-private":"group")+" program needs at least two clients."; return} if(!perWeek(p)){$("waErr").textContent="Add at least one workout to week 1 first."; return}} a.step=+id; M.renderPanel()};
  A.wpublish=function(){var a=st.asg, p=cur(); p.status="Active"; p.clients=a.who.slice(); p.coach=a.coach; p.start=a.start; p.time=a.time; p.mins=a.mins; p.enroll=a.enroll; if(p.type==="Private"){var c=M.people().filter(function(x){return x.name===a.who[0]})[0]; if(c){p.pid=c.id; c.thread.push({k:"event",day:"Today",t:"just now",body:M.you().name+" published the program "+p.name+", starting "+DB.CP.f.wd(a.start)+"."})}} st.asg=null; M.closePanel(); re(p.name+" is live for "+(a.who.length===1?a.who[0]:a.who.length+" clients")+".")};

  M.changes.push(function(el){
    var d=el.dataset||{};
    if(d.wclient){st.client=el.value; return M.render()}
    if(M.route.page!=="workouts") return;
    if(d.wsess){st.sess=st.sess||{}; st.sess[d.wsess]=el.checked; return}
    if(d.wsel){grab(); st.sel[d.wsel]=el.checked; return M.render()}
    if(d.wgroup&&el.value){grab(); var dd=day(), pick=dd.items.filter(function(i){return !i.g&&st.sel[i.uid]}), at=dd.items.indexOf(pick[0]), kind=el.value, loop=/Superset|Circuit|Giant|AMRAP|EMOM/.test(kind), g={uid:"g"+(++uid),g:true,kind:kind,name:kind,rounds:loop?Math.max.apply(null,pick.map(function(e){return e.sets})):1,rest:loop?90:0,hold:/Warm|Cool/.test(kind),items:pick}; if(loop) pick.forEach(function(e){e.sets=1; e.rest=0}); dd.items=dd.items.filter(function(i){return pick.indexOf(i)<0}); dd.items.splice(at,0,g); st.sel={}; return re("Grouped as "+kind+".")}
    if(d.wrx){grab(); find(st.edit).e[d.wrx]=el.value; if(d.wrx==="loadKind"&&(el.value==="Bodyweight"||el.value==="None")) find(st.edit).e.load=""; return M.render()}
    if(d.wg){var a=d.wg.split(":"), g2=find(a[0]).e; g2[a[1]]=a[1]==="name"?el.value:Math.max(a[1]==="rounds"?1:0,parseInt(el.value,10)||0); return a[1]==="name"?null:M.render()}
    if(d.wps){var b=d.wps.split(":"), e=find(st.edit).e; e.perSet[+b[0]][+b[1]]=el.value===""?"":parseFloat(el.value); return}
    if(d.wasg){var a2=st.asg, p=cur(); if(p.type==="Private") a2.who=[d.wasg]; else {var i=a2.who.indexOf(d.wasg); if(el.checked&&i<0) a2.who.push(d.wasg); if(!el.checked&&i>=0) a2.who.splice(i,1)} $("waErr").textContent=""; return}
    if(/^rx(Sets|T|L|Rest|Tempo)$/.test(el.id)||el.id==="wbName"||el.id==="wbTitle"){grab(); if(el.id!=="wbTitle"&&el.id!=="wbName") M.render()}
  });
  M.inputs.push(function(el){ if(el.id==="wbq"&&$("wbres")){st.q=el.value; var q=st.q.toLowerCase(); $("wbres").innerHTML=resHTML(DB.EX.filter(function(x){return x.status!=="Archived"&&(!q||x.name.toLowerCase().indexOf(q)>=0)&&(st.cat==="All"||(st.cat==="Recent"?st.recent.indexOf(x.name)>=0:x.cat===st.cat))}))} });
  var ob=M.onBlank; M.onBlank=function(){ if(st.menu){st.menu=null; if(M.route.page==="workouts") M.render()} if(ob) ob() };

  /* ---------- in-place editing, layout, type ---------- */
  function inBuilder(){return M.route.page==="workouts"&&!!M.route.id&&!!cur()}
  function wk(){return cur().weeks[st.week]}
  function closeDay(){grab(); flushPending(); st.day=null; st.edit=null; st.sel={}; st.menu=null; st.swap=null; M.render()}
  function focusId(id){var n=id&&$(id); if(n) n.focus()}
  A.wopen=function(id){grab(); st.week=0; st.day=null; st.edit=null; st.sel={}; st.menu=null; st.swap=null; st.typeBlock=null; var p=id&&prog(id); if(p&&p.weeks[0]){var o=order(p.weeks[0]); if(o.length===1) st.day=o[0]} M.go(id?{page:"workouts",id:id}:{page:"workouts"})};
  A.wday=function(id){grab(); flushPending(); st.day=id===""?null:+id; st.edit=null; st.sel={}; st.menu=null; st.swap=null; M.render()};
  A.wclose=function(){closeDay()};
  A.wweek=function(id){grab(); var keep=st.day; st.week=+id; st.edit=null; st.sel={}; st.day=keep!=null&&wk().days[keep]?keep:null; M.render()};
  A.waddday=function(id){grab(); flushPending(); newDay(wk(),+id); st.day=+id; st.edit=null; st.sel={}; M.render(); var e=$("wbName"); if(e) e.select()};
  A.waddrot=function(){grab(); flushPending(); var w=wk(), i=freeDay(w); if(i<0) return M.toast("A week holds up to 7 workouts."); newDay(w,i); st.day=i; st.edit=null; st.sel={}; M.render(); var e=$("wbName"); if(e) e.select()};
  A.wlayout=function(id){grab(); var p=cur(); if(layout(p)===id) return; p.layout=id; M.render()};
  function blockMsg(p,id){var c=capOf(p,id), n=p.clients.length; return TNAME[id]+" holds "+c+" "+(c===1?"person":"people")+" and "+n+" "+(n===1?"is":"are")+" assigned. Remove "+(n-c)+" in Assign, then switch."}
  function syncAsg(){ if(M.panel&&M.panel.name==="wasg") M.renderPanel()}
  A.wsettype=function(id){grab(); var p=cur(); if(!p||p.type===id) return; if(p.clients.length>capOf(p,id)){st.typeBlock=blockMsg(p,id); return M.render()}
    var prev={type:p.type,cap:p.cap}; p.cap=capOf(p,id); p.type=id; st.typeBlock=null; M.render(); syncAsg();
    M.toast("Changed to "+TNAME[id]+". Workouts and schedules did not change.",function(){p.type=prev.type; p.cap=prev.cap; st.typeBlock=null; M.render(); syncAsg()})};
  A.wasgtype=function(id){agrab(); var p=cur(); if(p.type===id) return; if(p.clients.length>capOf(p,id)){var er=$("waErr"); if(er) er.textContent=blockMsg(p,id); return} p.cap=capOf(p,id); p.type=id; if(id==="Private") st.asg.who=st.asg.who.slice(0,1); st.typeBlock=null; M.renderPanel(); M.render()};
  A.wview=function(id){grab(); flushPending(); st.view=id==="day"?"day":"week"; st.edit=null; st.sel={}; st.menu=null; M.render()};
  A.wqg=function(k){grab(); flushPending(); var d=day(); if(!d) return; var g={uid:"g"+(++uid),g:true,kind:k,name:k,rounds:k==="Warm-Up"?1:3,rest:0,hold:false,items:[]}; d.items.push(g); st.edit=null; M.render(); focusId("wbadd-g"+g.uid)};
  A.wdupday=function(){grab(); flushPending(); st.menu=null; var w=wk(), d=day(), i=freeDay(w); if(i<0){M.render(); return M.toast("A week holds up to 7 workouts.")}
    var c=JSON.parse(JSON.stringify(d)); reid(c); c.name=d.name+" copy"; w.days[i]=c; var o=order(w), at=o.indexOf(i); if(at>=0) o.splice(at,1); o.splice(o.indexOf(st.day)+1,0,i); st.day=i; st.edit=null; st.sel={}; M.render(); M.toast("Duplicated "+d.name+".")};
  A.wallweeks=function(){grab(); flushPending(); st.menu=null; var p=cur(), d=day(), di=st.day, snap=JSON.stringify(p.weeks), n=0;
    p.weeks.forEach(function(w,wi){ if(wi===st.week) return; var c=JSON.parse(JSON.stringify(d)); reid(c); w.days[di]=c; order(w); n++});
    M.render(); if(!n) return M.toast("This program has one week. Add a week first.");
    M.toast("Copied "+d.name+" to "+M.plural(n,"other week")+".",function(){p.weeks=JSON.parse(snap); M.render()})};

  /* ---------- Assign: training days ---------- */
  function dupDay(a){for(var i=0;i<a.length;i++) if(a.indexOf(a[i])!==i) return a[i]; return null}
  function applyDays(p,days){p.weeks.forEach(function(w){var o=order(w), nd=[null,null,null,null,null,null,null], rot=[]; o.forEach(function(di,k){var t=days[k]!=null?days[k]:di; if(nd[t]) t=nd.indexOf(null); nd[t]=w.days[di]; rot.push(t)}); w.days=nd; w.rot=rot})}
  var asgPanel=M.panels.wasg; M.panels.wasg=function(){var h=asgPanel.apply(this,arguments), a=st.asg, p=cur(); if(!a||a.step===2||!p) return h;
    var w=p.weeks[0], o=order(w); if(!o.length) return h; if(!a.days||a.days.length!==o.length) a.days=o.slice(); var dd=dupDay(a.days);
    var sec='<div class="field"><span class="k">Training days</span><div class="m">The day each workout lands on, every week.</div><div class="wb-tdays">'+o.map(function(di,k){return '<div class="wb-tday"><label for="wtd'+k+'">'+esc(w.days[di].name)+'</label><select id="wtd'+k+'" data-wtd="'+k+'">'+DAYS.map(function(dn,j){return '<option value="'+j+'"'+(a.days[k]===j?" selected":"")+'>'+dn+'</option>'}).join("")+'</select></div>'}).join("")+'</div>'+(dd!=null?'<div class="errmsg" role="alert">Two workouts are on '+DAYS[dd]+'. Give each one its own day.</div>':"")+'</div>';
    return h.replace('<div class="field"><label for="waCoach">',sec+'<div class="field"><label for="waCoach">')};
  M.changes.push(function(t){ if(t.dataset&&t.dataset.wtd!=null&&st.asg){agrab(); st.asg.days[+t.dataset.wtd]=+t.value; M.renderPanel(); focusId(t.id)}});
  var asgStep=A.wasgstep; A.wasgstep=function(id){var a=st.asg;
    if(+id===2&&a&&a.days){var dd=dupDay(a.days); if(dd!=null){var er=$("waErr"); if(er) er.textContent="Two workouts are on "+DAYS[dd]+". Give each one its own day."; return} agrab(); applyDays(cur(),a.days); st.day=null; M.render()}
    return asgStep.apply(this,arguments)};

  /* ---------- typed adding ---------- */
  var ac={el:null,i:-1,list:[]};
  function addTyped(where,text,pick){var d=day(); if(!d) return null; var r=splitRx(text), nm=pick||r.name; if(!nm) return null; var f=null;
    if(where.indexOf("swap:")===0){var fs=find(where.slice(5)); if(!fs) return null; var nw=[], dd=ensureDef(pick||text.trim(),nw); fs.e.name=dd.name; return {e:fs.e,news:nw,swap:true}}
    if(where.indexOf("g:")===0){f=find(where.slice(2)); if(!f||!f.e.g) return null}
    var news=[], e=mkFrom(nm,r,news); if(f){e.sets=1; e.rest=0; f.e.items.push(e)} else d.items.push(e);
    if(st.recent.indexOf(e.name)<0) st.recent.unshift(e.name); return {e:e,news:news}}
  function newsToast(news){ if(news.length) M.toast('"'+news[0]+'" added to your library as a new movement.')}
  function flushPending(skip){var news=[], any=false; Array.prototype.forEach.call(document.querySelectorAll(".wb-addin"),function(inp){ if(!inp.value.trim()||(skip&&inp.parentNode.contains(skip))) return; var r=addTyped(inp.dataset.addin,inp.value); inp.value=""; if(r){any=true; news=news.concat(r.news)}}); if(news.length) setTimeout(function(){newsToast(news)},0); return any}
  function acClose(inp){ if(!inp) return; var b=$(inp.getAttribute("aria-controls")); if(b){b.hidden=true; b.innerHTML=""} inp.setAttribute("aria-expanded","false"); inp.removeAttribute("aria-activedescendant"); if(ac.el===inp) ac={el:null,i:-1,list:[]}}
  function acRender(inp){var q=splitRx(inp.value).name, b=$(inp.getAttribute("aria-controls")); if(!b) return;
    if(q.replace(/\s/g,"").length<2) return acClose(inp);
    var L=matches(q), exact=L.some(function(x){return x.name.toLowerCase()===q.toLowerCase()}), items=L.map(function(x){return {name:x.name,x:x}});
    if(!exact) items.push({name:nice(q),neu:true});
    if(ac.el!==inp||ac.i>=items.length) ac.i=-1; ac.el=inp; ac.list=items;
    b.innerHTML=items.map(function(it,k){return '<div role="option" id="'+b.id+'-'+k+'" class="wb-aco'+(it.neu?" neu":"")+'" data-ack="'+k+'" aria-selected="'+(k===ac.i)+'">'+(it.neu?'+ Add "'+esc(it.name)+'" as a new movement':'<b>'+esc(it.name)+'</b>'+(it.x.custom?'<span class="wb-tag cus">Custom</span>':"")+'<span class="m">'+esc(it.x.move)+'</span>')+'</div>'}).join("");
    b.hidden=false; inp.setAttribute("aria-expanded","true");
    if(ac.i>=0){inp.setAttribute("aria-activedescendant",b.id+"-"+ac.i); var o=$(b.id+"-"+ac.i); if(o&&o.scrollIntoView) o.scrollIntoView({block:"nearest"})} else inp.removeAttribute("aria-activedescendant")}
  function isAc(t){return !!(t&&t.classList&&(t.classList.contains("wb-addin")||t.classList.contains("wb-exname")))}
  function isSwap(t){return !!(t&&t.classList&&t.classList.contains("wb-exname"))}
  function swapName(t){var f=find(t.dataset.addin.slice(5)); return f?f.e.name:""}
  function doAdd(inp,pick,viaMouse){var id=inp.id, swap=isSwap(inp); if(swap&&!pick&&(!inp.value.trim()||inp.value.trim()===swapName(inp))){inp.value=swapName(inp); acClose(inp); return}
    grab(); var r=addTyped(inp.dataset.addin,inp.value,pick); if(!r) return; inp.value=""; acClose(inp);
    if(!r.swap&&viaMouse&&isUnset(r.e)){st.edit=r.e.uid; M.render(); focusId("rxT"); return newsToast(r.news)}
    M.render(); focusId(r.swap?"":id); if(r.news.length) newsToast(r.news); else if(r.swap) M.toast("Swapped to "+r.e.name+". The prescription stayed the same.")}
  document.addEventListener("input",function(e){var t=e.target; if(isAc(t)){ac.i=-1; acRender(t)}},true);
  document.addEventListener("focusout",function(e){var t=e.target; if(isAc(t)) acClose(t)},true);
  document.addEventListener("change",function(e){var t=e.target; if(isSwap(t)&&document.contains(t)) doAdd(t,null)},true);
  document.addEventListener("mousedown",function(e){var o=e.target.closest&&e.target.closest(".wb-aco"); if(!o||!ac.el) return; e.preventDefault(); var it=ac.list[+o.dataset.ack]; if(it) doAdd(ac.el,it.neu?null:it.name,true)},true);
  document.addEventListener("keydown",function(e){var t=e.target;
    if(isAc(t)){
      if(e.isComposing||e.keyCode===229) return;
      var open=ac.el===t&&ac.list.length>0;
      if(isSwap(t)&&e.key==="Escape"&&!open){e.preventDefault(); e.stopPropagation(); t.value=swapName(t); return t.blur()}
      if(isSwap(t)&&e.key==="Tab"&&!open) return;
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault(); if(!open) return acRender(t); ac.i=e.key==="ArrowDown"?Math.min(ac.i+1,ac.list.length-1):Math.max(ac.i-1,-1); return acRender(t)}
      if(e.key==="Tab"&&open&&!e.shiftKey){var it=ac.list[ac.i>=0?ac.i:0]; if(it&&!it.neu){e.preventDefault(); var r=splitRx(t.value); t.value=it.name+" "+(r.sets?r.sets+"x"+r.target+(r.u||""):""); acClose(t)} return}
      if(e.key==="Enter"){e.preventDefault(); var pk=open&&ac.i>=0?ac.list[ac.i]:null; return doAdd(t,pk&&!pk.neu?pk.name:null)}
      if(e.key==="Escape"&&open){e.preventDefault(); e.stopPropagation(); return acClose(t)}
    }
    if(e.key!=="Escape"||!inBuilder()||!$("confirm").hidden||M.panel) return;
    if(st.menu){st.menu=null; M.render(); e.stopPropagation(); return}
    if(st.edit){grab(); st.edit=null; M.render(); e.stopPropagation(); return}
    if(st.day!=null&&st.view!=="day"){closeDay(); e.stopPropagation()}
  },true);
  /* typed text is saved before any other click; empty space outside the open workout closes it */
  document.addEventListener("click",function(e){var t=e.target; if(!inBuilder()||!document.contains(t)||t.closest(".wb-ac")) return;
    var acts=!!t.closest("[data-act]")&&!t.closest("select,input,textarea,label");
    var added=flushPending(t);
    if(st.menu&&!t.closest(".pswrap")){st.menu=null; if(!acts){M.render(); return}}
    if(st.day!=null&&st.view!=="day"&&t.closest(".wb-root")&&!t.closest(".wb-open,[data-act],input,select,textarea,label,a,.wb-grip")){grab(); st.day=null; st.edit=null; st.sel={}; st.menu=null; M.render(); return}
    if(added&&!acts){var fid=t.id; grab(); M.render(); focusId(fid)}
  },true);

  function dockH(){var c=$("chat"), h=c&&getComputedStyle(c).position==="fixed"?Math.ceil(c.getBoundingClientRect().height):0; document.documentElement.style.setProperty("--dock-h",h+"px")}
  (function hookDock(){var c=$("chat"); if(!c) return setTimeout(hookDock,300); if(window.ResizeObserver) new ResizeObserver(dockH).observe(c); window.addEventListener("resize",dockH); dockH()})();

  /* ---------- custom movement details ---------- */
  var MEAS=[["reps","Reps"],["s","Time"],["yd","Distance"],["cal","Calories"]];
  function mvDef(){return DB.EX.filter(function(x){return x.id===st.mv})[0]}
  A.wmvopen=function(id){grab(); st.mv=id; M.openPanel("wmv")};
  M.panels.wmv=function(){var x=mvDef(); if(!x) return "";
    return '<div class="sph"><div><h3>'+esc(x.name)+'</h3><div class="m">'+(x.fresh?"New movement":"Custom movement")+' in your gym&apos;s library. Every coach can use it. All fields are optional.</div></div>'+M.px+'</div><div class="spb"><div class="field"><label for="wmvVid">Demo video link</label><input id="wmvVid" type="url" inputmode="url" placeholder="https://" value="'+esc(x.videoUrl||"")+'"><div class="errmsg" id="wmvErr" hidden></div></div><div class="field"><label for="wmvNotes">Coaching notes</label><textarea id="wmvNotes" rows="5" placeholder="Cues, setup, common mistakes">'+esc(x.cues||"")+'</textarea></div><div class="field"><label for="wmvMeas">Default measure</label><select id="wmvMeas">'+MEAS.map(function(m){return '<option value="'+m[0]+'"'+(x.unit===m[0]?" selected":"")+'>'+m[1]+'</option>'}).join("")+'</select></div></div><div class="spf"><button class="btn pri" data-act="wmvsave">Save</button><button class="btn" data-act="wpclose">Cancel</button></div>'};
  A.wmvsave=function(){var x=mvDef(); if(!x) return M.closePanel(); var v=$("wmvVid").value.trim(); if(v&&!/^https?:\/\/\S+$/i.test(v)){var er=$("wmvErr"); er.textContent="Use a full link that starts with https://"; er.hidden=false; return}
    x.videoUrl=v; x.video=!!v; x.cues=$("wmvNotes").value.trim(); x.unit=$("wmvMeas").value; x.fresh=false; x.updated=TODAY; M.closePanel(); M.render(); M.toast(x.name+" saved to your library.")};
  A.wpclose=function(){M.closePanel()};

  /* ---------- paste a workout ---------- */
  var PASTE_EX="Bench press\n3x10\n\nShoulder Circuit 3x12 - 45s Rest\nDumbbell shoulder press\nLateral raise\nRear delt fly\n\nPlank 3x30s";
  A.wpaste=function(){grab(); st.paste={di:st.day}; M.openPanel("wpaste")};
  M.panels.wpaste=function(){var d=st.paste&&cur()&&wk().days[st.paste.di];
    return '<div class="sph"><div><h3>Paste workout</h3><div class="m">Adds to '+esc(d?d.name:"this workout")+'.</div></div>'+M.px+'</div><div class="spb"><div class="field"><label for="wpText">Workout</label><textarea id="wpText" rows="14" placeholder="'+esc(PASTE_EX).replace(/\n/g,"&#10;")+'"></textarea><div class="errmsg" id="wpErr" hidden></div></div><div class="m wb-help"><p>One exercise per line, with sets on the same line or the next: <b>Bench press 3x10</b>. Use s, yd, m or cal for time, distance or calories.</p><p>A heading with sets or rounds starts a group, and the lines under it join it until a blank line: <b>Superset 3x15</b>, <b>Shoulder Circuit 3x12 - 45s Rest</b>, <b>EMOM 5 Rounds</b>, <b>Bike Intervals 6 Rounds - 90s</b>.</p><p>Names that are not in your library are added as custom movements.</p></div></div><div class="spf"><button class="btn pri" data-act="wpastego">Add to workout</button><button class="btn" data-act="wpclose">Cancel</button></div>'};
  A.wpastego=function(){var d=st.paste&&wk().days[st.paste.di]; if(!d) return M.closePanel(); var txt=$("wpText").value, news=[], snap=JSON.stringify(d.items), items=parsePaste(txt,news);
    if(!items.length){var er=$("wpErr"); er.textContent="Nothing to add yet. Put one exercise per line, like Bench press 3x10."; er.hidden=false; return}
    Array.prototype.push.apply(d.items,items); st.day=st.paste.di; st.paste=null; M.closePanel(); M.render();
    var n=items.reduce(function(a,it){return a+(it.g?it.items.length:1)},0);
    M.toast("Added "+M.plural(n,"exercise")+(news.length?". New in your library: "+news.join(", "):"")+".",function(){d.items=JSON.parse(snap); M.render()})};

  /* ---------- drag and drop ---------- */
  var drag=null;
  function clearOver(){Array.prototype.forEach.call(document.querySelectorAll(".wb-over"),function(n){n.classList.remove("wb-over")})}
  function dropRef(t){ if(!drag||!t||!t.closest) return null; var k=drag.charAt(0), el;
    if(k==="w"){el=t.closest(".wb-col"); return el&&el.dataset.drop&&el.dataset.drop!==drag?{el:el,ref:el.dataset.drop}:null}
    el=t.closest("[data-drop]"); if(!el) return null; var ref=el.dataset.drop;
    if(k==="g"&&ref.charAt(0)==="e"){var gg=el.closest(".wb-group"); if(gg){el=gg; ref=gg.dataset.drop}}
    if(ref===drag||(k==="g"&&el.closest('[data-drop="'+drag+'"]'))) return null; return {el:el,ref:ref}}
  function locate(w,u){var r=null; w.days.forEach(function(d,di){ if(d) d.items.forEach(function(it,i){ if(it.uid===u) r={list:d.items,i:i,e:it,di:di}; if(it.g) it.items.forEach(function(x,j){ if(x.uid===u) r={list:it.items,i:j,e:x,g:it,di:di}})})}); return r}
  function doDrop(src,ref){grab(); flushPending();
    var p=cur(), wi=st.week, w=p.weeks[wi], snap=JSON.stringify(w), rot=layout(p)==="rotation", k=src.charAt(0), sid=src.slice(2), tk=ref.charAt(0), tid=ref.slice(2), msg, o, a, b, tmp;
    if(k==="w"){a=+sid; var nm=w.days[a].name; o=order(w);
      if(tk==="r"){b=+tid; w.days[b]=w.days[a]; w.days[a]=null; w.rot=o.map(function(i){return i===a?b:i}); if(st.day===a) st.day=b; msg="Moved "+nm+" to "+DAYS[b]+"."}
      else if(tk==="w"){b=+tid;
        if(rot){o=o.filter(function(i){return i!==a}); o.splice(o.indexOf(b),0,a); w.rot=o; msg="Moved "+nm+" in the rotation."}
        else {tmp=w.days[a]; w.days[a]=w.days[b]; w.days[b]=tmp; w.rot=o.map(function(i){return i===a?b:(i===b?a:i)}); if(st.day===a) st.day=b; else if(st.day===b) st.day=a; msg="Swapped "+DAYS[a]+" and "+DAYS[b]+"."}}
      else if(tk==="n"){w.rot=o.filter(function(i){return i!==a}).concat([a]); msg="Moved "+nm+" to the end of the rotation."}
      else return;
    } else {
      var f=locate(w,sid); if(!f) return; var item=f.e, fromG=f.g, list, idx, destG=null, ddi, t;
      f.list.splice(f.i,1);
      if(tk==="e"){t=locate(w,tid); if(!t){w=JSON.parse(snap); p.weeks[wi]=w; return M.render()} ddi=t.di; if(k==="g"&&t.g){list=w.days[t.di].items; idx=list.indexOf(t.g)} else {list=t.list; idx=t.i; destG=t.g||null}}
      else if(tk==="g"){t=locate(w,tid); if(!t){w=JSON.parse(snap); p.weeks[wi]=w; return M.render()} ddi=t.di; if(k==="e"){list=t.e.items; idx=list.length; destG=t.e} else {list=t.list; idx=t.i}}
      else if(tk==="w"){ddi=+tid; list=w.days[ddi].items; idx=list.length}
      else {ddi=tk==="r"?+tid:freeDay(w); if(ddi<0){w=JSON.parse(snap); p.weeks[wi]=w; M.render(); return M.toast("A week holds up to 7 workouts.")} list=newDay(w,ddi).items; idx=0}
      if(k==="e"){ if(fromG&&!destG){item.sets=fromG.rounds} else if(!fromG&&destG){item.sets=1}}
      list.splice(idx,0,item);
      if(fromG&&!fromG.items.length){var gl=locate(w,fromG.uid); if(gl) gl.list.splice(gl.i,1)}
      var where=destG?(destG.name||destG.kind):w.days[ddi].name;
      msg="Moved "+(item.g?(item.name||item.kind):item.name)+(destG&&destG!==fromG?" into "+where:(ddi!==f.di||fromG!==destG?" to "+where:""))+".";
    }
    M.render(); M.toast(msg,function(){p.weeks[wi]=JSON.parse(snap); if(st.day!=null&&!p.weeks[st.week].days[st.day]) st.day=null; st.edit=null; M.render()})}
  document.addEventListener("dragstart",function(e){var g=e.target.closest&&e.target.closest(".wb-grip"); if(!g) return; drag=g.dataset.drag; e.dataTransfer.effectAllowed="move"; try{e.dataTransfer.setData("text/plain",drag)}catch(x){} var row=g.closest(".wb-ex,.wb-group,.wb-col"); if(row){ if(e.dataTransfer.setDragImage) e.dataTransfer.setDragImage(row,14,14); row.classList.add("wb-dragging")}});
  document.addEventListener("dragend",function(){drag=null; clearOver(); Array.prototype.forEach.call(document.querySelectorAll(".wb-dragging"),function(n){n.classList.remove("wb-dragging")})});
  document.addEventListener("dragover",function(e){ if(!drag) return; var d=dropRef(e.target); if(!d) return clearOver(); e.preventDefault(); e.dataTransfer.dropEffect="move"; if(!d.el.classList.contains("wb-over")){clearOver(); d.el.classList.add("wb-over")}});
  document.addEventListener("drop",function(e){ if(!drag) return; var d=dropRef(e.target); if(!d) return; e.preventDefault(); var s=drag; drag=null; clearOver(); doDrop(s,d.ref)});
})();
