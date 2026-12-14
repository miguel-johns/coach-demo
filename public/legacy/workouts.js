/* Workout Builder: a week-by-week canvas for writing programs, and the shared exercise list behind it.
   Replicates the live builder in the Rule Sheet look. The page, the button and the window all say "program". */
(function(){
  var esc=M.esc, $=M.$, TODAY=DB.TODAY, DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  /* The Milton Exercise Library (exlib.js): ids, aliases and the easier / harder / swap ladders. */
  var XL=(window.EXLIB&&window.EXLIB.ex)||[], XBY={}, XN={};
  XL.forEach(function(x){XBY[x.id]=x; XN[x.name.toLowerCase()]=x});
  XL.forEach(function(x){String(x.aliases||"").split(/[;,]/).forEach(function(a){a=a.trim().toLowerCase(); if(a&&!XN[a]) XN[a]=x})});
  var XUNIT={"Reps":"reps","Time (sec)":"s","Distance (m) or Time (sec)":"m","Calories or Time":"cal","Time (sec) or Reps":"s"};
  function xFind(q){ if(q==null||q==="") return null; return XBY[q]||XN[String(q).trim().toLowerCase()]||null }
  /* ---------- exercise library (shared with the Library page) ---------- */
  DB.EX=XL.map(function(x,i){var u=XUNIT[x.unit]||"reps"; return {id:"x"+i,xid:x.id,name:x.name,move:x.pattern||"Other",cat:x.primary||"Other",equip:x.equip||"",muscles:[x.primary,x.secondary].filter(Boolean).join(", "),sets:3,target:u==="s"?30:(u==="m"?100:10),unit:u,video:false,status:"Active",why:"",source:"Your library",cues:"",updated:TODAY}});
  function exDef(name){
    var d=DB.EX.filter(function(x){return x.name.toLowerCase()===String(name).toLowerCase()})[0]; if(d) return d;
    var x=xFind(name); if(!x) return undefined;
    d=DB.EX.filter(function(e){return e.xid===x.id||e.name.toLowerCase()===x.name.toLowerCase()})[0]; if(d) return d;
    d={id:"x"+DB.EX.length,xid:x.id,name:x.name,move:x.pattern||"Other",cat:x.primary||"Other",equip:x.equip||"",muscles:[x.primary,x.secondary].filter(Boolean).join(", "),sets:3,target:XUNIT[x.unit]==="s"?30:10,unit:XUNIT[x.unit]||"reps",video:false,status:"Active",why:"",source:"Your library",cues:"",updated:TODAY};
    DB.EX.push(d); return d;
  }
  function mkEx(name,sets,target,unit,load,opt){var d=exDef(name)||{sets:3,target:10,unit:"reps"}; var e={uid:"e"+(++uid),name:name,measure:unit==="s"||unit==="min"?"Time":(unit==="yd"||unit==="m"?"Distance":(unit==="cal"?"Calories":"Reps")),sets:sets||d.sets,target:target||d.target,unit:unit||d.unit,side:false,loadKind:load!=null?"Weight":"Bodyweight",load:load!=null?load:"",tempo:"",rest:90}; if(opt) Object.keys(opt).forEach(function(k){e[k]=opt[k]}); return e}
  var uid=0;
  function parse(e){var m=/(\d+) × (\d+)(?: (sec|yd))?( each)?/.exec(e[1])||[0,3,10], lb=/(\d+(?:\.\d+)?) lb/.exec(e[2]||""), u=m[3]==="sec"?"s":(m[3]||null); return mkEx(e[0],+m[1],+m[2],u||(exDef(e[0])||{}).unit||"reps",lb?+lb[1]:null,{side:!!m[4],note:lb?"":(e[2]||"")})}
  function warm(){return {uid:"g"+(++uid),g:true,kind:"Warm-Up",name:"Warm-up",rounds:1,rest:0,hold:true,items:[mkEx("World's Greatest Stretch",1,5,"reps",null,{side:true,rest:0}),mkEx("Cat-Cow",1,10,"reps",null,{rest:0})]}}
  function fromCP(pid,type,goal){
    var c=DB.CP.get(pid), p=M.person(pid), g=DB.CP.progOn(c,TODAY); if(!g) return null;
    var dows=c.booked.map(function(b){return (b.dow+6)%7}).concat(c.solo.map(function(d){return (d+6)%7})).sort(), weeks=[], w, i;
    for(w=0;w<4;w++){var days=[null,null,null,null,null,null,null]; dows.forEach(function(d,ix){var L=g.rot[(w*dows.length+ix)%g.rot.length], W=g.workouts[L]; days[d]={name:"Workout "+L+" · "+W.name,items:[warm()].concat(W.ex.map(parse))}}); weeks.push({days:days})}
    return {id:"pg_"+pid,name:g.name,type:type,clients:[p.name],pid:pid,goal:goal||g.focus,weeks:weeks,status:"Active",coach:p.coach,start:g.start,time:c.booked[0]?DB.CP.f.tm(c.booked[0].time):"",mins:60};
  }
  function simple(name,items){return {name:name,items:[warm()].concat(items)}}
  var PROGS=[fromCP("dana","Private"),fromCP("devon","Private"),fromCP("leah","Private"),
    {id:"pg_sgt",name:"Small Group Training",type:"Group",clients:["Leah Ortiz","Chris Whitfield","Billy Tran","Devon Marsh"],cap:7,goal:"Full body strength and conditioning, three evenings a week.",status:"Active",coach:"Tori Lane",start:"2026-11-02",time:"5:30 PM",mins:60,enroll:"Self-enroll",weeks:[0,1,2,3].map(function(w){return {days:[simple("Lower + Carry",[mkEx("Goblet Squat",3,10,"reps",35+w*5),mkEx("Kettlebell Swing",4,15,"reps",35),mkEx("Farmer's Carry",3,40,"yd",40)]),null,simple("Upper + Core",[mkEx("Push-Up",3,10),mkEx("Single-Arm Dumbbell Row",3,10,"reps",30+w*5,{side:true}),mkEx("Plank",3,45,"s")]),null,simple("Conditioning",[{uid:"g"+(++uid),g:true,kind:"Circuit",name:"Engine",rounds:4,rest:60,items:[mkEx("Assault Bike Sprint",1,15,"cal",null,{rest:0}),mkEx("Sled Push",1,20,"yd",90,{rest:0}),mkEx("Jump Rope",1,60,"s",null,{rest:0})]}]),null,null]}})},
    {id:"pg_semi",name:"Semi-Private Strength, 5:30 AM",type:"Semi",clients:["Dana Whitfield","Leah Ortiz","Billy Tran"],cap:4,goal:"Shared warm-up, individual lifts from each client's own program.",status:"Active",coach:"Tori Lane",start:"2026-11-02",time:"5:30 AM",mins:60,enroll:"Assigned",weeks:[0,1,2,3].map(function(){return {days:[simple("Shared warm-up and finisher",[mkEx("Sled Push",4,20,"yd",90)]),null,simple("Shared warm-up and finisher",[mkEx("Farmer's Carry",3,40,"yd",35)]),null,null,null,null]}})},
    {id:"pg_jan",name:"January Kickoff",type:"Group",clients:[],cap:10,goal:"A four-week start for new members.",status:"Draft",coach:"Andre Lewis",weeks:[{days:[simple("Full body A",[mkEx("Goblet Squat",3,10,"reps",25),mkEx("Push-Up",3,8),mkEx("Seated Cable Row",3,10,"reps",50)]),null,null,simple("Full body B",[mkEx("Trap Bar Deadlift",3,5,"reps",95),mkEx("Dumbbell Bench Press",3,8,"reps",20),mkEx("Dead Bug",3,8,"reps",null,{side:true})]),null,null,null]}]},
    {id:"pg_old1",name:"Knee Friendly Strength",type:"Private",clients:["Dana Whitfield"],pid:"dana",goal:"Keep training while the knee settles.",status:"Archived",coach:"Tori Lane",start:"2026-09-08",weeks:[{days:[simple("Lower + Pull",[mkEx("Box Squat",3,8,"reps",50),mkEx("Sled Push",4,20,"yd",70)]),null,simple("Upper + Core",[mkEx("Dumbbell Bench Press",4,8,"reps",27.5)]),null,null,null,null]}]},
    {id:"pg_old2",name:"Strength Block 1",type:"Private",clients:["Devon Marsh"],pid:"devon",goal:"Learn the squat, bench and deadlift.",status:"Archived",coach:"Andre Lewis",start:"2026-06-29",weeks:[{days:[null,simple("Squat + Pull",[mkEx("Back Squat",4,5,"reps",235)]),null,null,simple("Bench + Hinge",[mkEx("Barbell Bench Press",4,5,"reps",180)]),null,null]}]}
  ].filter(Boolean);
  var TEMPLATES=[{id:"tp1",name:"Beginner Full Body, 3 days",type:"Private",goal:"Three full body days for someone new to lifting.",weeks:[{days:[simple("Day 1",[mkEx("Goblet Squat",3,10,"reps",25),mkEx("Dumbbell Bench Press",3,8,"reps",20),mkEx("Seated Cable Row",3,10,"reps",50),mkEx("Plank",3,30,"s")]),null,simple("Day 2",[mkEx("Trap Bar Deadlift",3,5,"reps",95),mkEx("Push-Up",3,8),mkEx("Lat Pulldown",3,10,"reps",70),mkEx("Dead Bug",3,8,"reps",null,{side:true})]),null,simple("Day 3",[mkEx("Rear-Foot Elevated Split Squat",3,8,"reps",15,{side:true}),mkEx("Landmine Press",3,8,"reps",25,{side:true}),mkEx("Single-Arm Dumbbell Row",3,10,"reps",25,{side:true}),mkEx("Farmer's Carry",3,40,"yd",30)]),null,null]}]},
    {id:"tp2",name:"Upper and Lower, 4 days",type:"Private",goal:"Two upper and two lower days a week.",weeks:[{days:[simple("Lower 1",[mkEx("Back Squat",4,5,"reps",135),mkEx("Romanian Deadlift (RDL)",3,8,"reps",95)]),simple("Upper 1",[mkEx("Barbell Bench Press",4,5,"reps",115),mkEx("Single-Arm Dumbbell Row",3,10,"reps",40,{side:true})]),null,simple("Lower 2",[mkEx("Deadlift",3,5,"reps",155),mkEx("Rear-Foot Elevated Split Squat",3,8,"reps",25,{side:true})]),simple("Upper 2",[mkEx("Barbell Overhead Press",3,8,"reps",65),mkEx("Pull-Up",3,6)]),null,null]}]}];

  /* ================= Unified program editor =================
     One week grid per program. Individual programs are written for one person; class programs follow class rosters.
     Programs live in DB.WB.programs. DB.PROGS is rebuilt from them in the older day-slot shape for the Library
     usage counts and the live workout screen. Individual programs that go live also write the client's current
     program in DB.CP, so the Coaching card and Program history show what was built here. */
  var KIND={group:"Group",warmup:"Warm-Up",superset:"Superset",circuit:"Circuit",giant:"Giant Set",amrap:"AMRAP",emom:"EMOM",cooldown:"Cool-Down"};
  var KMAP={"Warm-Up":"warmup","Superset":"superset","Circuit":"circuit","Giant Set":"giant","AMRAP":"amrap","EMOM":"emom","Cool-Down":"cooldown"};
  var UN={reps:["reps"],time:["s","min"],distance:["m","yd"],calories:["cal"]};
  var MEAS=[["reps","Reps"],["time","Time"],["distance","Distance"],["calories","Calories"]];
  var LOAD={none:"None",weight:"Weight",percent_1rm:"% 1RM",rpe:"RPE",bodyweight:"Bodyweight"};
  var LU={weight:"lb",percent_1rm:"%",rpe:"RPE"};
  var SPREAD={1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,3,4],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]};
  var TYPE={person:"Individual","class":"Class"};
  var MONS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  var ALIAS={db:"dumbbell",bb:"barbell",kb:"kettlebell",rdl:"romanian deadlift",ohp:"overhead press",sl:"single-leg",bw:"bodyweight"};

  function clone(o){return JSON.parse(JSON.stringify(o))}
  function letter(i){return String.fromCharCode(65+i)}
  function byDay(a,b){return a.day-b.day}
  function pl(n,a,b){return n+" "+(n===1?a:(b||a+"s"))}
  function at(fn,arg){return 'data-act="wb" data-id="'+fn+':'+esc(arg==null?"":String(arg))+'"'}
  function pname(id){var p=M.person(id); return p?p.name:String(id)}
  function pidOf(n){var p=M.people().filter(function(x){return x.name===n})[0]; return p?p.id:null}
  function dObj(iso){var a=iso.split("-").map(Number); return new Date(a[0],a[1]-1,a[2])}
  function isoOf(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
  function isoAdd(iso,n){var d=dObj(iso); d.setDate(d.getDate()+n); return isoOf(d)}
  function dstr(d){return MONS[d.getMonth()]+" "+d.getDate()}
  function plus(d,n){var x=new Date(d); x.setDate(x.getDate()+n); return x}
  function nextMonday(){var k=(8-dObj(TODAY).getDay())%7||7; return isoAdd(TODAY,k)}
  function measureOf(u){return u==="s"||u==="min"?"time":(u==="yd"||u==="m"?"distance":(u==="cal"?"calories":"reps"))}

  /* ---------- prescriptions ---------- */
  function rxParse(s){
    var o={sets:3,measure:"reps",target:"",unit:"reps",side:false,load:"none",lv:"",tempo:"",rest:"",per:null,alts:[],pick:false};
    var m=String(s||"").match(/^(\d+)\s*x\s*(\d+)\s*([a-z]*)/i);
    if(m){o.sets=+m[1]; o.target=m[2]; var u=m[3].toLowerCase();
      if(u==="s"||u==="sec"){o.measure="time";o.unit="s"} else if(u==="min"){o.measure="time";o.unit="min"}
      else if(u==="m"||u==="yd"){o.measure="distance";o.unit=u} else if(u==="cal"){o.measure="calories";o.unit="cal"}}
    return o;
  }
  function ex(n,rx,extra){return Object.assign({t:"ex",n:n},rxParse(rx),extra||{})}
  function grp(k,rounds,rest,c,title){return {t:"grp",k:k,rounds:rounds||3,rest:rest||"",hold:false,c:c||[],title:title||""}}

  /* ---------- the shared exercise list (DB.EX, also shown on the Library page) ---------- */
  var WB={programs:[],templates:[],alts:{}}; DB.WB=WB;
  var lastNew=null;
  function nice(s){s=String(s).trim(); return s.charAt(0).toUpperCase()+s.slice(1)}
  function reg(e){
    if(!e.n||!String(e.n).trim()) return false;
    var d=exDef(e.n); if(d){e.n=d.name; return false}
    e.n=nice(e.n);
    DB.EX.push({id:"x"+DB.EX.length,name:e.n,move:"Other",cat:"Other",equip:"",muscles:"",sets:3,target:10,unit:"reps",video:false,status:"Needs review",why:"Added from the Workout Builder. Add a movement pattern, cues and a video.",source:"Your gym",cues:"",updated:TODAY,wbNew:true});
    lastNew=e.n; return true;
  }
  function said(){ if(lastNew){M.toast('"'+lastNew+'" added to your library as a new movement.'); lastNew=null} }
  function applyDef(e){var d=exDef(e.n); if(d&&e.target===""){e.measure=measureOf(d.unit); e.unit=d.unit; e.sets=d.sets||e.sets}}
  /* Easier and harder options come from the library's ladders, unless the gym saved its own for that movement. */
  function ladder(name){var x=xFind(name); if(!x) return [];
    var pick=function(ids,d){return (ids||[]).map(function(id){return XBY[id]}).filter(Boolean).slice(0,2).map(function(y){return {n:y.name,d:d}})};
    return pick(x.down,"easier").concat(pick(x.up,"harder"))}
  function applyAlts(e){ if(!e||!e.alts||e.alts.length) return; e.alts=WB.alts[e.n]?clone(WB.alts[e.n]):ladder(e.n) }

  /* ---------- seed: the programs and templates that were already in the app ---------- */
  function fromOldEx(e){
    var m=String(e.measure||"Reps").toLowerCase(); if(!UN[m]) m=measureOf(e.unit);
    var r={t:"ex",n:e.name,sets:e.sets||3,measure:m,target:e.target==null?"":String(e.target),unit:UN[m].indexOf(e.unit)>=0?e.unit:UN[m][0],side:!!e.side,
      load:e.loadKind==="Weight"?"weight":(e.loadKind==="Bodyweight"?"bodyweight":"none"),lv:e.load===""||e.load==null?"":String(e.load),tempo:e.tempo||"",rest:e.rest?String(e.rest):"",per:null,alts:[],pick:false};
    applyAlts(r); return r;
  }
  function fromOldItem(it){
    if(!it.g) return fromOldEx(it);
    var k=KMAP[it.kind]||"group", t=it.name&&String(it.name).toLowerCase()!==KIND[k].toLowerCase()?it.name:"";
    return {t:"grp",k:k,rounds:it.rounds||1,rest:it.rest?String(it.rest):"",hold:!!it.hold,title:t,c:it.items.map(fromOldEx)};
  }
  function fromOldWeek(w){var out=[]; w.days.forEach(function(d,i){ if(d) out.push({name:d.name,day:i,items:d.items.map(fromOldItem)}) }); return out}
  function oldDays(op){return op?op.weeks[0].days.map(function(d,i){return d?i:-1}).filter(function(i){return i>=0}):[]}
  var OLD={}; PROGS.forEach(function(p){OLD[p.id]=p});

  /* classes come from the Schedule: the Small Group Training roster and the semi-private group */
  var CLASSES=[];
  if(DB.klass) CLASSES.push({id:"sgt",name:DB.klass.title+", "+DB.klass.time,kind:"Group",days:oldDays(OLD.pg_sgt),time:DB.klass.time,roster:function(){return DB.klass.roster.map(function(r){return r[0]})}});
  if(OLD.pg_semi) CLASSES.push({id:"semi",name:OLD.pg_semi.name,kind:"Semi-private",days:oldDays(OLD.pg_semi),time:"5:30 AM",roster:function(){return OLD.pg_semi.clients.map(pidOf).filter(Boolean)}});
  function cl(id){return CLASSES.filter(function(c){return c.id===id})[0]||{id:id,name:"Removed class",kind:"",days:[],time:"",roster:function(){return []}}}

  function blankProg(o){return Object.assign({id:"pg"+Date.now().toString(36)+WB.programs.length,name:"Untitled program",type:"person",kindHint:"",layout:"rotation",status:"draft",archived:false,origin:"blank",
    assigned:[],classes:[],extra:[],who:{},coach:M.you().name,start:"",goal:"",weeks:[[]],cur:0,view:"week",dayIdx:0,fw:-1,open:null,typeMsg:null,cp:null,dirty:false},o)}
  PROGS.forEach(function(op){
    var person=op.type==="Private", cls=op.id==="pg_sgt"?["sgt"]:(op.id==="pg_semi"?["semi"]:[]), pid=op.pid||(person&&op.clients[0]?pidOf(op.clients[0]):null);
    var p=blankProg({id:op.id,name:op.name,type:person?"person":"class",kindHint:op.type,layout:"days",status:op.status==="Draft"?"draft":"live",archived:op.status==="Archived",origin:op.byMilton?"milton":"blank",
      assigned:person&&pid?[pid]:[],classes:cls,extra:!person&&!cls.length?op.clients.map(pidOf).filter(Boolean):[],coach:op.coach||"",start:op.start||"",goal:op.goal||"",weeks:op.weeks.map(fromOldWeek)});
    if(person&&pid&&op.status==="Active"&&DB.CP){var c=DB.CP.get(pid), g=c&&DB.CP.progOn(c,TODAY), i=g?c.programs.indexOf(g):-1; if(i>=0) p.cp={pid:pid,i:i}}
    WB.programs.push(p);
  });
  TEMPLATES.forEach(function(t){WB.templates.push({id:t.id,name:t.name,type:t.type==="Private"?"person":"class",layout:"days",n:t.weeks.length,goal:t.goal,origin:"standard",status:"approved",workouts:fromOldWeek(t.weeks[0])})});
  WB.note={text:"",status:"none",from:""};

  /* ---------- who a program is for ---------- */
  function roster(p){
    if(p.type==="person") return p.assigned.slice();
    var s=[]; p.classes.forEach(function(id){cl(id).roster().forEach(function(x){if(s.indexOf(x)<0) s.push(x)})});
    (p.extra||[]).forEach(function(x){if(s.indexOf(x)<0) s.push(x)}); return s;
  }
  function hasA(p){return p.type==="person"?p.assigned.length:p.classes.length+(p.extra||[]).length}
  function whoLine(p){var x=(p.extra||[]).length, c=p.classes.length;
    return (c?p.classes.map(function(id){return cl(id).name}).join(", "):"")+(x?(c?" plus ":"")+pl(x,"person","people")+" added by hand":"")}
  function clsLine(c){return c.kind+" · "+c.days.map(function(d){return DAYS[d]}).join(" ")+" "+c.time+" · "+c.roster().length+" on the roster"}
  function inCls(pid){return CLASSES.filter(function(c){return c.roster().indexOf(pid)>=0}).map(function(c){return c.name})}
  function prog(id){return WB.programs.filter(function(p){return p.id===id})[0]}

  /* ---------- the older day-slot shape, rebuilt for the Library and live workouts ---------- */
  function oldEx(e){var l=e.load, t=e.per?(e.per[0]||{}).t:e.target, lv=e.per?(e.per[0]||{}).l:e.lv;
    return {uid:"e"+(++uid),name:e.n,measure:e.measure.charAt(0).toUpperCase()+e.measure.slice(1),sets:e.per?e.per.length:e.sets,target:+t||0,unit:e.unit,side:e.side,
      loadKind:l==="weight"?"Weight":(l==="bodyweight"?"Bodyweight":"None"),load:l==="weight"&&lv!==""&&lv!=null?+lv:"",tempo:e.tempo,rest:+e.rest||0}}
  function oldItem(it){return it.t==="ex"?oldEx(it):{uid:"g"+(++uid),g:true,kind:KIND[it.k],name:it.title||KIND[it.k],rounds:it.rounds,rest:+it.rest||0,hold:it.hold,items:it.c.map(oldEx)}}
  function oldWeek(p,ws){var days=[null,null,null,null,null,null,null];
    ws.forEach(function(w,i){var d=p.layout==="rotation"?SPREAD[ws.length][i]:w.day; if(days[d]==null) days[d]={name:w.name,items:w.items.map(oldItem)}}); return {days:days}}
  DB.PROGS=[];
  function legacy(){DB.PROGS.length=0; WB.programs.forEach(function(p){ if(!p.weeks[0]) return;
    DB.PROGS.push({id:p.id,name:p.name,type:p.type==="person"?"Private":(p.kindHint==="Semi"?"Semi":"Group"),clients:roster(p).map(pname),pid:p.assigned[0]||null,goal:p.goal,
      status:p.archived?"Archived":(p.status==="live"?"Active":"Draft"),coach:p.coach,start:p.start,weeks:p.weeks.map(function(ws){return oldWeek(p,ws)})})})}

  /* ---------- the client's current program, for the Coaching card and Program history ---------- */
  function cpEx(e){var u={s:" sec",min:" min",yd:" yd",m:" m",cal:" cal"}[e.unit]||"", n=e.per?e.per.length:e.sets, t=e.per?(e.per[0]||{}).t:e.target, lv=e.per?(e.per[0]||{}).l:e.lv;
    return [e.n,n+" × "+(t||"?")+u+(e.side?" each":""),e.load==="weight"&&lv?lv+" lb":(e.load==="bodyweight"?"bodyweight":(e.load==="rpe"&&lv?"RPE "+lv:(e.load==="percent_1rm"&&lv?lv+"% 1RM":"")))]}
  function profileWorkout(w,i){var m=/^Workout ([A-G]) · (.+)$/.exec(w.name); return {slot:m?m[1]:letter(i),name:m?m[2]:w.name}}
  function profileTarget(pid,g,slot,iso){
    var c=DB.CP.get(pid), p=WB.programs.find(function(p){return !p.archived&&p.status==="live"&&p.cp&&p.cp.pid===pid&&c.programs[p.cp.i]===g});
    if(!p) return null;
    var f=DB.CP.f, start=p.start||g.start, week=Math.floor((f.diff(start,iso)+(f.dow(start)+6)%7)/7), day=(f.dow(iso)+6)%7;
    var target=null, nearest=Infinity;
    p.weeks.forEach(function(ws,wk){ws.forEach(function(w,i){
      if(profileWorkout(w,i).slot!==slot) return;
      // A rotation letter can occur more than once; prefer its scheduled week, then its weekday.
      var distance=2*Math.abs(wk-week)+(p.layout==="days"&&w.day!==day?1:0);
      if(distance<nearest){nearest=distance; target={program_id:p.id,week:wk+1,slot:letter(i)}}
    })});
    return target;
  }
  function cpWorkouts(p){var o={}, rot=[];
    p.weeks[0].forEach(function(w,i){var entry=profileWorkout(w,i), L=entry.slot; if(o[L]) return; rot.push(L); var list=[];
      w.items.forEach(function(it){ if(it.t==="ex") list.push(cpEx(it)); else if(it.k!=="warmup"&&it.k!=="cooldown") it.c.forEach(function(c){var x=cpEx(c); x[1]=it.rounds+x[1].replace(/^\d+/,""); list.push(x)}) });
      o[L]={name:entry.name,ex:list}});
    return {workouts:o,rot:rot.length?rot:["A"]}}
  function syncCP(p){
    if(!DB.CP||p.type!=="person"||!p.cp&&(!p.assigned[0]||p.status!=="live"||p.archived)) return;
    var pid=p.cp?p.cp.pid:p.assigned[0], c=DB.CP.get(pid); if(!c||!c.programs) return;
    var g=p.cp?c.programs[p.cp.i]:null;
    if(p.archived||p.assigned[0]!==pid||p.status!=="live"){
      if(g&&!g.end){
        if(g.start>=TODAY){var gi=p.cp.i; c.programs.splice(gi,1); WB.programs.forEach(function(q){ if(q.cp&&q.cp.pid===pid&&q.cp.i>gi) q.cp.i-- }); p.cp=null; return}
        g.end=isoAdd(TODAY,-1)}
      if(p.assigned[0]!==pid) p.cp=null; return }
    if(!g){var start=p.start||TODAY, endAt=start>TODAY?isoAdd(start,-1):TODAY, w=cpWorkouts(p);
      c.programs.forEach(function(x){ if(!x.end) x.end=endAt<x.start?x.start:endAt });
      c.programs.push({name:p.name,start:start,end:null,rot:w.rot,focus:p.goal||"",workouts:w.workouts,why:"",whyBy:"",whyDay:""});
      p.cp={pid:pid,i:c.programs.length-1}; return}
    g.name=p.name; if(p.dirty){var w2=cpWorkouts(p); g.rot=w2.rot; g.workouts=w2.workouts}
  }
  function syncAll(){legacy(); WB.programs.forEach(syncCP)}

  /* ---------- state ---------- */
  var S=null, L={type:"all",client:""}, N=null, P=null, MV=null, PASTE=null, done=null, prev=null, drag=null, ac={el:null,list:[],hi:-1};
  function W(){return S.weeks[S.cur]}
  function getE(path){var p=path.split("|").map(Number), it=W()[p[0]].items[p[1]]; return p.length===3?it.c[p[2]]:it}
  function resort(x){var f=x[S.fw]; x.sort(byDay); if(x===W()&&f) S.fw=x.indexOf(f)}
  function freeDay(ws){return [0,2,4,1,3,5,6].filter(function(x){return !ws.some(function(w){return w.day===x})})[0]}
  function monday(){ if(!S.start) return null; var d=dObj(S.start); d.setDate(d.getDate()-((d.getDay()+6)%7)+S.cur*7); return d }
  function re(sel){ syncAll(); M.render(); if(sel){var el=document.querySelector(sel); if(el) el.focus()} }
  function snap(){var pids=[].concat(S?S.assigned:[],P?P.assigned:[]), cp={};
    pids.forEach(function(id){var c=DB.CP&&DB.CP.get(id); if(c&&c.programs) cp[id]=c.programs.map(function(g){return {g:g,end:g.end,name:g.name,rot:g.rot,workouts:g.workouts}})});
    prev={programs:clone(WB.programs),templates:clone(WB.templates),cp:cp}}
  function undo(){ if(!prev) return; WB.programs=prev.programs; WB.templates=prev.templates;
    Object.keys(prev.cp).forEach(function(id){var c=DB.CP.get(id); c.programs.length=0; prev.cp[id].forEach(function(s){s.g.end=s.end; s.g.name=s.name; s.g.rot=s.rot; s.g.workouts=s.workouts; c.programs.push(s.g)})});
    prev=null; done=null; S=prog(M.route.id); if(M.route.id&&!S) M.go({page:"workouts"}); else re() }
  function act(fn,msg){snap(); fn(); if(S){S.open=null; S.dirty=true} re(); if(msg) M.toast(msg,undo)}

  /* ---------- parsing typed and pasted workouts ---------- */
  function parseLine(s){var m=s.trim().match(/^(.+?)[\s,]+(\d+\s*x\s*\d+\s*[a-z]*)$/i), e=m?ex(m[1].trim(),m[2].replace(/\s+/g,"")):ex(s.trim(),"");
    reg(e); if(!m) applyDef(e); applyAlts(e); return e}
  function parsePaste(text){
    var Ls=text.split("\n").map(function(s){return s.trim()}).filter(Boolean), out=[], g=null, child="", i;
    var rxOnly=function(s){return /^\d+\s*x\s*\d+\s*[a-z]*$/i.test(s)}, hasRx=function(s){return /\d+\s*x\s*\d+|\d+\s*rounds?/i.test(s)};
    for(i=0;i<Ls.length;i++){var s=Ls[i]; if(rxOnly(s)) continue;
      if(Ls[i+1]&&rxOnly(Ls[i+1])){g=null; out.push(ex(s,Ls[i+1].replace(/\s+/g,""))); continue}
      if(hasRx(s)){var m=s.match(/^(.*?)\s*(\d.*)$/), head=(m?m[1]:s).replace(/[-–·:]+$/,"").trim(), tail=m?m[2]:"", h=head.toLowerCase();
        var sx=tail.match(/(\d+)\s*x\s*(\d+)/i), rd=tail.match(/(\d+)\s*rounds?/i), rs=tail.match(/(\d+)\s*s\s*rest/i), tm=!rs&&tail.match(/(\d+)\s*s\b/i);
        var k=h.indexOf("superset")>=0?"superset":(h.indexOf("emom")>=0?"emom":(h.indexOf("warm")>=0?"warmup":(h.indexOf("circuit")>=0?"circuit":(h.indexOf("amrap")>=0?"amrap":(h.indexOf("cool")>=0?"cooldown":"group")))));
        child=sx?"1x"+sx[2]:(tm?"1x"+tm[1]+"s":"");
        g=grp(k,sx?+sx[1]:(rd?+rd[1]:3),rs?rs[1]:"",[],h===KIND[k].toLowerCase()?"":head); out.push(g); continue}
      if(g){g.c.push(ex(s,child)); continue}
      out.push(ex(s,""));
    }
    return out;
  }
  function addChild(wi,ii,name){var g=W()[wi].items[ii], last=g.c[g.c.length-1], e=ex(name,""); reg(e); applyDef(e); applyAlts(e);
    if(last){e.measure=last.measure; e.unit=last.unit; e.target=last.per?"":last.target} g.c.push(e)}
  function loadStr(e,v){return e.load==="weight"?(v?v+" lb":"weighted"):(e.load==="percent_1rm"?(v?v+"% 1RM":"% 1RM"):(e.load==="rpe"?(v?"RPE "+v:"RPE"):(e.load==="bodyweight"?"BW":"")))}
  function sum(e,inG){
    if(e.per) return (inG?"":e.per.length+" sets · ")+e.per.map(function(p){return p.t||"?"}).join("/")+" "+e.unit+(e.side?"/side":"");
    if(e.target==="") return "Set target";
    var l=loadStr(e,e.lv); return (inG?"":e.sets+" × ")+e.target+" "+e.unit+(e.side?"/side":"")+(l?" · "+l:"");
  }
  function flush(){var n=0; if(!S) return 0;
    document.querySelectorAll(".wb-shell .wb-addin").forEach(function(inp){var v=inp.value.trim(); if(!v) return;
      if(inp.dataset.add!=null) W()[+inp.dataset.add].items.push(parseLine(v)); else {var a=inp.dataset.addc.split("|").map(Number); addChild(a[0],a[1],v)}
      inp.value=""; n++; S.dirty=true}); return n}

  /* ---------- sets, reps and options editor ---------- */
  function opts(list,cur){return list.map(function(o){return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(cur)?" selected":"")+'>'+esc(o[1])+'</option>'}).join("")}
  function rxHTML(e,path,inG){
    var hasV=LU[e.load], word=inG?"round":"set", f=function(k){return 'data-wf="e:'+path+':'+k+'"'};
    var loadSel='<select class="wb-mini" '+f("load")+' aria-label="Load type">'+opts(Object.keys(LOAD).map(function(k){return [k,LOAD[k]]}),e.load)+'</select>';
    var core=e.per?"":(inG?"":'<div class="wb-rf"><span class="wb-lbl">Sets</span><div class="wb-step sm"><button '+at("rxSets",-1)+' aria-label="Fewer sets">&minus;</button><b>'+e.sets+'</b><button '+at("rxSets",1)+' aria-label="More sets">+</button></div></div>')
      +'<div class="wb-rf"><span class="wb-lbl">Target</span><div class="wb-pair"><input class="wb-mini" value="'+esc(e.target)+'" '+f("target")+' inputmode="numeric" aria-label="Target"><select class="wb-mini" '+f("unit")+' aria-label="Unit">'+opts(UN[e.measure].map(function(u){return [u,u]}),e.unit)+'</select></div></div>'
      +'<div class="wb-rf"><span class="wb-lbl">Load</span><div class="wb-pair">'+loadSel+(hasV?'<input class="wb-mini" value="'+esc(e.lv)+'" '+f("lv")+' inputmode="decimal" aria-label="Load amount"><span class="wb-u">'+hasV+'</span>':"")+'</div></div>';
    var per=e.per?'<div><div class="wb-ph"><span>'+(inG?"Round":"Set")+'</span><span>Target ('+esc(e.unit)+')</span><span>Load'+(hasV?" ("+hasV+")":"")+'</span><span></span></div>'
      +e.per.map(function(p,i){return '<div class="wb-ph"><b>'+(i+1)+'</b><input class="wb-mini" value="'+esc(p.t)+'" '+f("pt:"+i)+' inputmode="numeric" aria-label="Target for '+word+' '+(i+1)+'"><input class="wb-mini" value="'+esc(p.l)+'" '+f("pl:"+i)+(hasV?"":' disabled placeholder="none"')+' inputmode="decimal" aria-label="Load for '+word+' '+(i+1)+'">'+(inG?"<span></span>":'<button class="wb-x on" '+at("rxDelSet",i)+' aria-label="Remove set '+(i+1)+'">&times;</button>')+'</div>'}).join("")
      +'<div class="wb-pact">'+(inG?"":'<button class="link" '+at("rxAddSet","")+'>+ Add set</button>')+'<button class="link" '+at("rxSame","")+'>Same for every '+word+'</button></div></div>':"";
    return '<div class="wb-rxed"><div class="wb-rrow"><span class="wb-lbl">Measure</span><div class="wb-seg sm">'+MEAS.map(function(m){return '<button class="'+(e.measure===m[0]?"on":"")+'" '+at("rxMeasure",m[0])+' aria-pressed="'+(e.measure===m[0])+'">'+m[1]+'</button>'}).join("")+'</div>'
      +'<button class="wb-pill'+(e.side?" on":"")+'" '+at("rxSide","")+' aria-pressed="'+e.side+'">per side</button><button class="btn pri sm wb-push" '+at("rxDone","")+'>Done</button></div>'
      +'<div class="wb-rgrid">'+core+'<div class="wb-rf"><span class="wb-lbl">Tempo</span><input class="wb-mini w" value="'+esc(e.tempo)+'" placeholder="3-1-1" '+f("tempo")+' aria-label="Tempo"></div><div class="wb-rf"><span class="wb-lbl">Rest</span><div class="wb-pair"><input class="wb-mini" value="'+esc(e.rest)+'" '+f("rest")+' inputmode="numeric" aria-label="Rest in seconds"><span class="wb-u">sec</span></div></div>'+(e.per?'<div class="wb-rf"><span class="wb-lbl">Load</span><div class="wb-pair">'+loadSel+'</div></div>':"")+'</div>'
      +per+(e.per?"":'<button class="link" '+at("rxPer","")+'>+ Different reps or load per '+word+'</button>')+optsHTML(e,path)+'</div>';
  }
  function optsHTML(e,path){
    var chips=function(d){return e.alts.filter(function(a){return a.d===d}).map(function(a){return '<span class="wb-alt">'+esc(a.n)+'<button '+at("altDel",a.n)+' aria-label="Remove '+esc(a.n)+'">&times;</button></span>'}).join("")+'<input class="wb-altin" placeholder="+ Add '+d+'" data-alt="'+d+'" autocomplete="off" aria-label="Add an '+d+' option">'};
    var ppl=roster(S), w=S.who[e.n]||{}, off=ppl.filter(function(p){return w[p]}).length;
    var whoBox=!e.alts.length?"":(!ppl.length?'<div class="wb-u">Assign this program to set who is on which option.</div>'
      :'<details class="wb-who"><summary>Who is on what · '+(off?off+" of "+ppl.length+" on another option":"all "+ppl.length+" on "+esc(e.n))+'</summary>'
        +ppl.map(function(p){return '<div class="wb-land"><span>'+esc(pname(p))+'</span><select data-wf="who:'+esc(p)+'" aria-label="Option for '+esc(pname(p))+'"><option value="">'+esc(e.n)+'</option>'+e.alts.map(function(a){return '<option'+(w[p]===a.n?" selected":"")+'>'+esc(a.n)+'</option>'}).join("")+'</select></div>'}).join("")
        +'<div class="wb-u wb-mt">A choice stays with the person every week until you change it.</div></details>');
    return '<div class="wb-opts"><span class="wb-lbl">Progressions and regressions</span><div class="wb-orow"><span class="wb-od">Easier</span>'+chips("easier")+'</div><div class="wb-orow"><span class="wb-od">Harder</span>'+chips("harder")+'</div>'
      +(e.alts.length?'<div class="wb-orow"><label class="wb-u"><input type="checkbox" class="wb-ck" data-wf="e:'+path+':pick"'+(e.pick?" checked":"")+'> Client can choose in the app</label><button class="link" '+at("altDefault","")+'>Save as the default for '+esc(e.n)+'</button></div><div class="wb-u">Each option uses the same sets and reps as '+esc(e.n)+'.</div>':"")+whoBox+'</div>';
  }

  /* ---------- rows, groups and workout cards ---------- */
  function rowHTML(e,path,inG,tag){
    var open=S.open===path, p=path.split("|"), d=exDef(e.n);
    return '<div class="wb-ex"'+(inG?"":' data-drop="item|'+p[0]+'|'+p[1]+'"')+'><span class="wb-h" draggable="true" data-drag="'+path+'" title="Drag to move" aria-hidden="true">&#8942;&#8942;</span>'
      +(inG?'<span class="wb-tag">'+tag+'</span>':'<input type="checkbox" class="wb-ck" data-wf="sel:'+path+'"'+(e.sel?" checked":"")+' aria-label="Select '+esc(e.n)+' to group">')
      +'<input class="wb-n" value="'+esc(e.n)+'" data-wf="n:'+path+'" autocomplete="off" aria-label="Exercise name">'
      +(d&&d.source==="Your gym"?'<button class="wb-ntag'+(d.wbNew?" new":"")+'" '+at("moveOpen",d.name)+' title="Movement details">'+(d.wbNew?"New":"Custom")+'</button>':"")
      +(e.alts&&e.alts.length?'<button class="wb-ntag" '+at("rxOpen",path)+' title="Progressions and regressions">'+pl(e.alts.length,"option")+'</button>':"")
      +'<button class="wb-sumb'+(e.target===""&&!e.per?" need":"")+(open?" on":"")+'" '+at("rxOpen",path)+' data-sum="'+path+'" aria-expanded="'+open+'">'+esc(sum(e,inG))+'</button>'
      +'<button class="wb-x" '+at(inG?"delChild":"delItem",path)+' aria-label="Remove '+esc(e.n)+'">&times;</button></div>'+(open?rxHTML(e,path,inG):"");
  }
  function tally(w){var n=0,sets=0,warm=0; w.items.forEach(function(it){ if(it.t==="ex"){n++; sets+=it.per?it.per.length:it.sets} else if(it.k==="warmup"){warm+=it.rounds} else if(it.k!=="cooldown"){n+=it.c.length; sets+=it.rounds*it.c.length} }); return {n:n,sets:sets,warm:warm}}
  function weekSets(ws){return (ws||[]).reduce(function(s,w){return s+tally(w).sets},0)}
  function emptyWeeks(p){var n=Math.max(p.weeks.length,+p.want||0), a=[]; for(var i=0;i<n;i++) if(!(p.weeks[i]&&p.weeks[i].length)) a.push(i+1); return a}
  function weekList(a){return a.length===1?"Week "+a[0]:"Weeks "+a.slice(0,-1).join(", ")+" and "+a[a.length-1]}
  function statLine(t){return pl(t.n,"exercise")+' · '+pl(t.sets,"working set")+(t.warm?' · warm-up '+pl(t.warm,"round"):"")}
  function exSig(e){return [e.n,e.per?e.per.map(function(x){return [x.t,x.l==null?null:x.l]}):[e.sets,e.target],e.unit,e.side||false,e.load||null,e.lv==null?null:e.lv]}
  function weekSig(ws){return JSON.stringify(ws.map(function(w){return w.items.map(function(it){return it.t==="ex"?exSig(it):[it.k,it.rounds,it.c.map(exSig)]})}))}
  function identicalWeeks(p){var by={},order=[]; p.weeks.forEach(function(ws,i){ if(!ws.length) return; var s=weekSig(ws); if(!by[s]){by[s]=[];order.push(s)} by[s].push(i+1)});
    return order.map(function(s){return by[s]}).filter(function(g){return g.length>1})}
  function counts(p){return {weeks:p.weeks.length,weeks_requested:Math.max(+p.want||0,p.weeks.length),weeks_saved:p.weeks.filter(function(ws){return ws.length}).length,workouts_per_week:p.weeks.map(function(ws){return ws.length}),working_sets_per_week:p.weeks.map(weekSets),weeks_without_workouts:emptyWeeks(p),identical_weeks:identicalWeeks(p)}}
  function slotIdx(s){ if(typeof s==="number"||/^\d+$/.test(String(s).trim())) return +s-1;
    var c=String(s||"").trim().toUpperCase(); if(/^[A-G]$/.test(c)) return c.charCodeAt(0)-65;
    throw new Error('Slot "'+s+'" is not valid. Use a letter A to G or a number 1 to 7.')}
  function compactHTML(w,wi,dayLabel){
    var t=tally(w), rows=w.items.map(function(it){
      if(it.t==="ex") return '<div class="wb-cr"><span>'+esc(it.n)+'</span><i>'+esc(sum(it,false))+'</i></div>';
      return '<div class="wb-cg"><b>'+esc(it.title||KIND[it.k])+' · '+pl(it.rounds,"round")+'</b>'+it.c.map(function(c){return '<div class="wb-cr"><span>'+esc(c.n)+'</span><i>'+esc(sum(c,true))+'</i></div>'}).join("")+'</div>'}).join("");
    return '<div class="wb-col wb-cmp" data-drop="end|'+wi+'" '+at("focusW",wi)+' data-wi="'+wi+'" role="button" tabindex="0" aria-label="Edit '+esc(w.name)+'"><div class="wb-colhead"><span class="wb-h" draggable="true" data-drag="w|'+wi+'" title="Drag to move this workout" aria-hidden="true">&#8942;&#8942;</span><span class="wb-letter">'+letter(wi)+'</span><b class="wb-cn">'+esc(w.name)+'</b>'+(dayLabel?'<span class="wb-daytag">'+dayLabel+'</span>':"")+'</div>'
      +'<div class="wb-items">'+(rows||'<div class="wb-cr"><i>No exercises yet</i></div>')+'</div><div class="wb-stats">'+statLine(t)+' · <span class="wb-lk">Click to edit</span></div></div>';
  }
  function workoutHTML(w,wi,dayLabel){
    var gi=0, t=tally(w);
    var items=w.items.map(function(it,ii){
      if(it.t==="ex") return rowHTML(it,wi+"|"+ii,false);
      var G=letter(gi++), id=wi+"|"+ii;
      return '<div class="wb-grp" data-drop="grp|'+id+'"><div class="wb-ghead" data-drop="item|'+id+'"><span class="wb-h" draggable="true" data-drag="'+id+'" title="Drag to move" aria-hidden="true">&#8942;&#8942;</span><input class="wb-gname" value="'+esc(it.title)+'" placeholder="Name this group ('+G+')" data-wf="g:'+id+':title" aria-label="Group '+G+' name"><select class="wb-mini" data-wf="g:'+id+':k" aria-label="Group type">'+opts(Object.keys(KIND).map(function(k){return [k,KIND[k]]}),it.k)+'</select><button class="wb-x" '+at("delItem",id)+' aria-label="Remove group">&times;</button></div>'
        +'<div class="wb-gsub"><div class="wb-step sm"><button '+at("gRounds",id+"|-1")+' aria-label="Fewer rounds">&minus;</button><b>'+it.rounds+'</b><button '+at("gRounds",id+"|1")+' aria-label="More rounds">+</button></div><span>rounds · rest</span><input class="wb-mini" value="'+esc(it.rest)+'" placeholder="0" data-wf="g:'+id+':rest" inputmode="numeric" aria-label="Rest between rounds in seconds"><span>sec</span><label><input type="checkbox" class="wb-ck" data-wf="g:'+id+':hold"'+(it.hold?" checked":"")+'> hold</label><button class="link wb-push" '+at("ungroup",id)+'>Ungroup</button></div>'
        +it.c.map(function(c,ci){return rowHTML(c,id+"|"+ci,true,G+(ci+1))}).join("")
        +'<input class="wb-addin" placeholder="Add exercise to this group" data-addc="'+id+'" autocomplete="off" aria-label="Add exercise to this group"></div>';
    }).join("");
    var nsel=w.items.filter(function(i){return i.t==="ex"&&i.sel}).length;
    return '<div class="wb-col" data-drop="end|'+wi+'"><div class="wb-colhead"><span class="wb-h" draggable="true" data-drag="w|'+wi+'" title="Drag to move this workout" aria-hidden="true">&#8942;&#8942;</span><span class="wb-letter">'+letter(wi)+'</span><input class="wb-wname" value="'+esc(w.name)+'" data-wf="w:'+wi+'" aria-label="Workout name">'+(dayLabel?'<span class="wb-daytag">'+dayLabel+'</span>':"")
      +(S.view==="week"?'<button class="btn sm" '+at("collapseW","")+' title="Close this workout (Esc)">Close</button>':"")
      +'<details class="wb-menu"><summary class="wb-dots" aria-label="Workout options">&middot;&middot;&middot;</summary><div class="wb-pop"><button '+at("dupW",wi)+'>Duplicate workout</button><button '+at("allW",wi)+'>Copy to all weeks</button><button '+at("pasteOpen",wi)+'>Paste workout</button><button '+at("delW",wi)+'>Remove workout</button></div></details></div>'
      +'<div class="wb-items">'+items+'</div>'
      +(nsel?'<div class="wb-selbar">'+(nsel>1?'<b>'+nsel+' selected.</b> Group as '+["superset","circuit","group"].map(function(k){return '<button class="btn sm" '+at("groupSel",wi+"|"+k)+'>'+KIND[k]+'</button>'}).join(""):"Select 2 or more exercises to group them.")+'</div>':"")
      +'<div class="wb-addrow"><input class="wb-addin" placeholder="'+(w.items.length?"Add exercise":"Add the first exercise, like Bench press 3x10")+'" data-add="'+wi+'" autocomplete="off" aria-label="Add exercise"></div>'
      +'<div class="wb-quick">'+["warmup","superset","circuit","emom"].map(function(k){return '<button '+at("addG",wi+"|"+k)+'>+ '+KIND[k]+'</button>'}).join("")+'<button class="plain" '+at("pasteOpen",wi)+'>Paste workout</button></div>'
      +'<div class="wb-stats">'+statLine(t)+' · about '+Math.max(5,Math.round(t.sets*1.5/5)*5)+' min</div></div>';
  }

  /* ---------- programs list ---------- */
  function cnt(t){return t==="tpl"?WB.templates.length:WB.programs.filter(function(p){return t==="archived"?p.archived:!p.archived&&p.status===t}).length}
  function tchip(t){return '<span class="wb-chip '+(t==="class"?"wb-tchip":"wb-tfill")+'">'+TYPE[t]+'</span>'}
  function stchip(p){if(p.archived) return '<span class="wb-chip wb-arch">Archived</span>'; if(p.status!=="live"&&emptyWeeks(p).length) return '<span class="wb-chip wb-inc">Incomplete</span>'; return '<span class="wb-chip wb-'+p.status+'">'+(p.status==="live"?"Live":"Draft")+'</span>'}
  function th(c){return '<thead><tr>'+c.map(function(x){return '<th scope="col">'+x+'</th>'}).join("")+'</tr></thead>'}
  function listHTML(tab){
    if(tab==="tpl") return '<div class="wb-list"><div class="wb-twrap">'+(WB.templates.length?'<table class="wb-pt">'+th(["Template","Type","Workouts","Length","Layout",'<span class="sr-only">Actions</span>'])+'<tbody>'+WB.templates.map(function(t,i){
        return '<tr '+at("useTpl",i)+' tabindex="0"><td class="pn">'+esc(t.name)+'</td><td>'+tchip(t.type)+'</td><td>'+esc(t.workouts.map(function(w){return w.name}).join(", "))+'</td><td>'+pl(t.n||4,"week")+'</td><td>'+(t.layout==="days"?"Set days":"Rotation A·B·C")+'</td><td class="op"><span class="wb-lk">Use template</span><button class="wb-x on" '+at("delTpl",i)+' aria-label="Remove template '+esc(t.name)+'">&times;</button></td></tr>'}).join("")+'</tbody></table>'
      :'<div class="wb-empty">No templates yet. Open a program and choose Save as template.</div>')+'</div></div>';
    var people=DB.CP?DB.CP.clients():M.people();
    var bar='<div class="wb-fbar"><div class="wb-seg wb-lite" role="group" aria-label="Program type">'+[["all","All"],["person","Individual"],["class","Class"]].map(function(x){return '<button class="'+(L.type===x[0]?"on":"")+'" '+at("filter",x[0])+' aria-pressed="'+(L.type===x[0])+'">'+x[1]+'</button>'}).join("")+'</div>'
      +'<select class="wb-csel" data-wf="lclient" aria-label="Filter by client"><option value="">All clients</option>'+people.slice().sort(function(a,b){return a.name<b.name?-1:1}).map(function(p){return '<option value="'+esc(p.id)+'"'+(L.client===p.id?" selected":"")+'>'+esc(p.name)+'</option>'}).join("")+'</select></div>';
    var rows=WB.programs.filter(function(p){return (tab==="archived"?p.archived:!p.archived&&p.status===tab)&&(L.type==="all"||p.type===L.type)&&(!L.client||roster(p).indexOf(L.client)>=0)});
    var label={live:"live",draft:"draft",archived:"archived"}[tab]||"";
    return '<div class="wb-list">'+bar+'<div class="wb-twrap">'+(rows.length?'<table class="wb-pt">'+th(["Program","Type","For","Length","Days a week","Coach","Status",'<span class="sr-only">Open</span>'])+'<tbody>'+rows.map(function(p){
        var ppl=roster(p), who=p.type==="person"?(ppl.length?esc(pname(ppl[0])):"Not assigned"):(hasA(p)?pl(ppl.length,"person","people")+" · "+esc(whoLine(p)):"Not assigned");
        return '<tr '+at("open",p.id)+' tabindex="0"><td class="pn">'+esc(p.name)+'</td><td>'+tchip(p.type)+'</td><td>'+who+'</td><td>'+pl(p.weeks.length,"week")+'</td><td>'+p.weeks[0].length+'</td><td>'+esc(p.coach||"")+'</td><td>'+stchip(p)+'</td><td class="op"><span class="wb-lk">Open</span></td></tr>'}).join("")+'</tbody></table>'
      :'<div class="wb-empty">No '+label+' programs'+(L.client||L.type!=="all"?" match these filters":" here yet")+'.'+(tab!=="archived"&&!L.client&&L.type==="all"?'<div class="wb-mt"><button class="btn pri" '+at("newOpen","")+'>New program</button></div>':"")+'</div>')+'</div></div>';
  }

  /* ---------- the editor ---------- */
  function editHTML(){
    var ppl=roster(S), has=hasA(S), mo=monday(), m=S.typeMsg, ws=W(), gap=S.status!=="live"?emptyWeeks(S):[];
    var h='<div class="wb-shell"><div class="wb-ehead"><button class="link wb-back" '+at("back","")+'>&#8249; Programs</button><input class="wb-pname" value="'+esc(S.name)+'" data-wf="p:name" aria-label="Program name">'+stchip(S)+'<span class="wb-sp"></span>'
      +'<button class="btn" '+at("template","")+'>Save as template</button>'+(S.archived?'<button class="btn" '+at("restore","")+'>Restore</button>':'<button class="link" '+at("archive","")+'>Archive</button>')
      +(has?'<button class="btn" '+at("assignOpen","")+'>'+(S.type==="person"?"Assigned to "+esc(pname(S.assigned[0])):esc(S.classes.length===1&&!S.extra.length?cl(S.classes[0]).name:"Assigned")+" · "+pl(ppl.length,"person","people"))+'</button>':'<span class="wb-na">Not assigned</span>'+(gap.length?'<button class="btn pri" disabled title="Write every week before you assign this program.">Assign</button>':'<button class="btn pri" '+at("assignOpen","")+'>Assign</button>'))+'</div>';
    h+='<div class="wb-meta"><div class="wb-field"><span class="wb-lbl">For</span><div class="wb-seg" role="group" aria-label="Program for">'+Object.keys(TYPE).map(function(t){return '<button class="'+(S.type===t?"on":"")+'" '+at("type",t)+' aria-pressed="'+(S.type===t)+'">'+TYPE[t]+'</button>'}).join("")+'</div></div>'
      +'<div class="wb-field"><span class="wb-lbl">Layout</span><div class="wb-seg" role="group" aria-label="Layout"><button class="'+(S.layout==="rotation"?"on":"")+'" '+at("layout","rotation")+' aria-pressed="'+(S.layout==="rotation")+'">Rotation A·B·C</button><button class="'+(S.layout==="days"?"on":"")+'" '+at("layout","days")+' aria-pressed="'+(S.layout==="days")+'">Set days</button></div></div>'
      +(m?'<div class="wb-warn" role="alert"><span>'+esc(m)+'</span><button class="btn sm" '+at("assignOpen","")+'>Open Assign</button></div>':"")
      +(gap.length?'<div class="wb-milton"><b>Incomplete.</b> '+weekList(gap)+(gap.length===1?" has":" have")+' no workouts yet. Write '+(gap.length===1?"it":"them")+' before you assign this program.</div>'
       :S.origin==="milton"&&S.status==="draft"?'<div class="wb-milton"><b>Milton built this from your prompt.</b> Review it, edit anything by hand, then assign it. It goes live when you assign.</div>':"")
      +(S.status==="live"&&!S.archived?'<div class="wb-help wb-full">This program is live. Edits save as you make them and show up for everyone assigned.</div>':"")+'</div>';
    h+='<div class="wb-bar"><span class="wb-lbl">Week</span>'+S.weeks.map(function(_,i){return '<button class="wb-wk'+(i===S.cur?" on":"")+'" '+at("week",i)+' aria-pressed="'+(i===S.cur)+'" aria-label="Week '+(i+1)+'">'+(i+1)+'</button>'}).join("")+'<button class="btn sm" '+at("addWeek","")+'>+ Week</button>'
      +'<span class="wb-info">Week '+(S.cur+1)+' of '+S.weeks.length+' · '+pl(weekSets(ws),"working set")+(mo?" · "+dstr(mo)+" to "+dstr(plus(mo,6)):" · dates appear once assigned")+'</span>'
      +'<div class="wb-seg" role="group" aria-label="View"><button class="'+(S.view==="week"?"on":"")+'" '+at("view","week")+'>Week</button><button class="'+(S.view==="day"?"on":"")+'" '+at("view","day")+'>Day</button></div>'
      +'<details class="wb-menu"><summary class="btn sm">Copy week</summary><div class="wb-pop"><button '+at("copyNext","")+'>Copy to next week</button><button '+at("copyAll","")+'>Copy to all weeks</button></div></details></div>';
    var dl=function(w){return S.layout==="days"?(mo?DAYS[w.day]+" "+plus(mo,w.day).getDate():DAYS[w.day]):""};
    var tw=function(i){return i===S.fw?(ws.length<=1?"minmax(320px,720px)":"minmax(420px,2.6fr)"):"minmax(200px,1fr)"};
    var card=function(w,i){return i===S.fw?workoutHTML(w,i,dl(w)):compactHTML(w,i,dl(w))};
    if(S.view==="day"){
      if(S.dayIdx>=ws.length) S.dayIdx=Math.max(0,ws.length-1);
      if(ws.length) h+='<div class="wb-daynav"><button class="btn sm" '+at("dayStep",-1)+(S.dayIdx===0?" disabled":"")+'>&#8249; Previous</button>'+ws.map(function(w,i){return '<button class="wb-wk'+(i===S.dayIdx?" on":"")+'" '+at("dayPick",i)+' aria-pressed="'+(i===S.dayIdx)+'">'+letter(i)+' · '+esc(w.name)+'</button>'}).join("")+'<button class="btn sm" '+at("dayStep",1)+(S.dayIdx===ws.length-1?" disabled":"")+'>Next &#8250;</button><span class="wb-help">Rest days are skipped.</span></div>';
      h+='<div class="wb-grid one">'+(ws.length?workoutHTML(ws[S.dayIdx],S.dayIdx,dl(ws[S.dayIdx])):'<div class="wb-rest"><div><button class="btn" '+at("addW","")+'>+ Add workout</button></div></div>')+'</div>';
    } else {
      if(S.fw>=ws.length) S.fw=-1;
      if(S.layout==="rotation"){
        var cols=ws.map(function(_,i){return tw(i)}).concat(ws.length<7?["minmax(130px,.6fr)"]:[]).join(" ");
        h+='<div class="wb-grid" style="grid-template-columns:'+cols+'">'+ws.map(card).join("")+(ws.length<7?'<div class="wb-rest" data-drop="day|"><div><button class="btn sm" '+at("addW","")+'>+ Add workout</button><i>Next in the rotation: '+letter(ws.length)+'</i></div></div>':"")+'</div>';
      } else {
        var cols2=DAYS.map(function(d,di){var wi=ws.map(function(w){return w.day}).indexOf(di); return wi>=0?tw(wi):"minmax(84px,.45fr)"}).join(" ");
        h+='<div class="wb-grid" style="grid-template-columns:'+cols2+'">'+DAYS.map(function(d,di){var wi=ws.map(function(w){return w.day}).indexOf(di);
          return wi>=0?card(ws[wi],wi):'<div class="wb-rest" data-drop="day|'+di+'"><div><div class="d">'+d+(mo?" "+plus(mo,di).getDate():"")+'</div><button class="btn sm" '+at("addW",di)+' aria-label="Add workout on '+d+'">+ Add</button><i>Rest</i></div></div>'}).join("")+'</div>';
      }
    }
    h+='</div>';
    if(done) h+='<div class="wb-dscrim" '+at("doneClose","")+'></div><div class="wb-done" role="dialog" aria-modal="true" aria-labelledby="wbDoneT"><div class="wb-tick" aria-hidden="true">&#10003;</div><h2 id="wbDoneT">'+esc(done.title)+'</h2><p class="dn">'+esc(done.name)+'</p><ul>'+done.lines.map(function(l){return '<li>'+esc(l)+'</li>'}).join("")+'</ul>'
      +'<div class="wb-dact"><button class="btn pri" '+at("doneList","")+'>'+(done.kind==="tpl"?"View templates":"Back to programs")+'</button><button class="btn" '+at("doneClose","")+'>Keep editing</button>'+(done.undo?'<button class="link" '+at("doneUndo","")+'>Undo</button>':"")+'</div></div>';
    return h;
  }

  /* ---------- side panels ---------- */
  function seg(list,cur,fn){return '<div class="wb-seg">'+list.map(function(x){return '<button class="'+(cur===x[0]?"on":"")+'" '+at(fn,x[0])+' aria-pressed="'+(cur===x[0])+'">'+x[1]+'</button>'}).join("")+'</div>'}
  function foot(btn,label,dis){return '</div><div class="spf"><button class="btn pri" '+at(btn,"")+(dis?" disabled":"")+'>'+label+'</button><button class="btn" data-act="pclose">Cancel</button></div>'}
  M.panels.wbnew=function(){
    if(!N) return "";
    var h='<div class="sph"><div><h3>New program</h3><div class="m">You can change the length, who it is for and the layout any time.</div></div>'+M.px+'</div><div class="spb wb-pb">';
    h+='<div><span class="wb-lbl">Starting point</span><div class="wb-cards">'+[["blank","Start blank","Empty week grid, build by hand"],["template","From a template","Your saved programs"]].map(function(s){return '<button class="wb-card'+(N.start===s[0]?" on":"")+'" '+at("nStart",s[0])+' aria-pressed="'+(N.start===s[0])+'"><b>'+s[1]+'</b><span>'+s[2]+'</span></button>'}).join("")+'</div></div>';
    if(N.start==="template") h+=WB.templates.length?'<div><label class="wb-lbl" for="wbntpl">Template</label><select class="wb-inp" id="wbntpl">'+WB.templates.map(function(t,i){return '<option value="'+i+'"'+(N.tpl===i?" selected":"")+'>'+esc(t.name)+'</option>'}).join("")+'</select></div>':'<div class="wb-help">No templates yet. Open a program and choose Save as template.</div>';
    h+='<div><label class="wb-lbl" for="wbnname">Program name</label><input class="wb-inp" id="wbnname" placeholder="e.g. Hypertrophy block" value="'+esc(N.name)+'" autocomplete="off"></div>';
    h+='<div><span class="wb-lbl">Length</span><div class="wb-step"><button '+at("nWeeks",-1)+' aria-label="Fewer weeks">&minus;</button><b>'+pl(N.weeks,"week")+'</b><button '+at("nWeeks",1)+' aria-label="More weeks">+</button></div></div>';
    h+='<div><span class="wb-lbl">For</span>'+seg([["person","Individual"],["class","Class"]],N.type,"nType")+'<div class="wb-help">Individual is written for one person. Class is followed by everyone on a class roster from your Schedule.</div></div>';
    return h+foot("nCreate","Open editor");
  };
  M.panels.wbmove=function(){
    if(!MV) return "";
    var h='<div class="sph"><div><h3>Movement details</h3><div class="m">'+esc(MV.name)+'</div></div>'+M.px+'</div><div class="spb wb-pb">';
    h+='<div class="wb-help">Saved in your gym\'s library, so every coach can find it by name. It also shows on the Library page. Everything below is optional.</div>';
    h+='<div><label class="wb-lbl" for="wbmvid">Demo video link</label><input class="wb-inp" id="wbmvid" placeholder="https://" value="'+esc(MV.video)+'" autocomplete="off"></div>';
    h+='<div><label class="wb-lbl" for="wbmnotes">Coaching notes</label><textarea class="wb-inp short" id="wbmnotes" placeholder="Cues the client sees with this movement">'+esc(MV.notes)+'</textarea></div>';
    h+='<div><span class="wb-lbl">Default measure</span>'+seg(MEAS,MV.measure,"mMeasure")+'<div class="wb-help">Used when you add this movement without typing sets.</div></div>';
    return h+foot("moveSave","Save movement");
  };
  M.panels.wbpaste=function(){
    if(!PASTE||!S) return "";
    var w=W()[PASTE.wi]; if(!w) return "";
    var h='<div class="sph"><div><h3>Paste workout</h3><div class="m">Into '+letter(PASTE.wi)+' · '+esc(w.name)+'</div></div>'+M.px+'</div><div class="spb wb-pb">';
    h+='<div><label class="wb-lbl" for="wbpaste">Workout</label><textarea class="wb-inp mono" id="wbpaste" placeholder="Bench press&#10;3x10&#10;Incline dumbbell press&#10;3x12&#10;Superset 3x15&#10;Triceps pushdown&#10;Biceps curl&#10;Shoulder Circuit 3x12 - 45s rest&#10;Dumbbell shoulder press&#10;Lateral raise"></textarea>';
    h+='<div class="wb-help">Exercise on one line, sets and reps on the next. A group heading carries the sets for everything under it.</div></div>';
    return h+foot("pasteDo","Add to workout");
  };
  M.panels.wbassign=function(){
    if(!P||!S) return "";
    var q=(P.q||"").toLowerCase(), rot=S.layout==="rotation", dup=!rot&&P.days.some(function(d,i){return P.days.indexOf(d)!==i});
    var fromCls=[]; P.classes.forEach(function(id){cl(id).roster().forEach(function(x){if(fromCls.indexOf(x)<0) fromCls.push(x)})});
    var names=fromCls.concat(P.extra.filter(function(x){return fromCls.indexOf(x)<0})), has=S.type==="person"?P.assigned.length:P.classes.length+P.extra.length;
    var sel=S.type==="person"?P.assigned:P.extra;
    var hits=q?M.people().filter(function(p){return !p.unnamed&&p.name.toLowerCase().indexOf(q)>=0&&sel.indexOf(p.id)<0}).sort(function(a,b){return a.name.toLowerCase().indexOf(q)-b.name.toLowerCase().indexOf(q)}).slice(0,6):[];
    var plist=function(multi){
      return sel.map(function(id){return '<div class="wb-person"><span>'+esc(pname(id))+'</span><button '+at(multi?"pxDel":"pDel",id)+' aria-label="Remove '+esc(pname(id))+'">&times;</button></div>'}).join("")
        +(!multi&&sel.length?"":'<input class="wb-inp wb-mt" id="wbpq" placeholder="'+(multi&&sel.length?"Add another client":"Type a client\'s name")+'" value="'+esc(P.q||"")+'" autocomplete="off" aria-label="Find a client">')
        +(q?'<div class="wb-sugg">'+(hits.length?hits.map(function(p){var lock=multi&&fromCls.indexOf(p.id)>=0, c=inCls(p.id); return '<button '+at("ppPick",p.id)+(lock?" disabled":"")+'><b>'+esc(p.name)+'</b><small>'+(lock?"Already on the roster from a class":(c.length?esc(c.join(", ")):"Not in a class"))+'</small></button>'}).join(""):'<div class="wb-help wb-pad">No client matches that name.</div>')+'</div>':"");
    };
    var who=S.type==="person"?'<div><label class="wb-lbl" for="wbpq">Person'+(P.assigned.length?" · "+esc(pname(P.assigned[0])):"")+'</label>'+plist(false)+'<div class="wb-help">An individual program is written for one person, whether they train one on one or in a semi-private session. To reuse it for someone else, save it as a template.</div></div>'
      :'<div><span class="wb-lbl">Classes, from your Schedule</span>'+CLASSES.map(function(c){var on=P.classes.indexOf(c.id)>=0; return '<label class="wb-cls'+(on?" on":"")+'"><input type="checkbox" class="wb-ck" data-wbpcls="'+c.id+'"'+(on?" checked":"")+'><span><b>'+esc(c.name)+'</b><small>'+esc(clsLine(c))+'</small></span></label>'}).join("")
        +'<div class="wb-help">A class roster comes from Schedule. Anyone who joins or leaves gets or loses this program automatically.</div></div>'
        +'<div><label class="wb-lbl" for="wbpq">People, added by hand'+(P.extra.length?" · "+P.extra.length:"")+'</label>'+plist(true)+'<div class="wb-help">For anyone who should follow this program without being in one of those classes.</div></div>'
        +(names.length?'<div><span class="wb-lbl">Roster · '+pl(names.length,"person","people")+'</span><div class="wb-names">'+fromCls.length+' from classes, '+P.extra.filter(function(x){return fromCls.indexOf(x)<0}).length+' added by hand</div></div>':"");
    var train=rot?'<div><span class="wb-lbl">Schedule</span><div class="wb-help">Rotation A·B·C has no set days. They work through the workouts in order, whenever they train that week.</div></div>'
      :'<div><span class="wb-lbl">Training days</span>'+S.weeks[0].map(function(w,i){return '<div class="wb-land"><span>'+letter(i)+' · '+esc(w.name)+'</span><select data-wbpday="'+i+'" aria-label="Day for '+esc(w.name)+'">'+opts(DAYS.map(function(d,di){return [di,d]}),P.days[i])+'</select></div>'}).join("")
        +(dup?'<div class="wb-err" role="alert">Two workouts land on the same day. Pick a different day for one.</div>':'<div class="wb-help">Same days every week. For a class, these start from the days it meets in Schedule.</div>')+'</div>';
    var h='<div class="sph"><div><h3>Assign</h3><div class="m">'+esc(S.name)+'</div></div>'+M.px+'</div><div class="spb wb-pb">'+who
      +'<div><label class="wb-lbl" for="wbpstart">Start date</label><input class="wb-inp" type="date" id="wbpstart" value="'+esc(P.start)+'"></div>'+train;
    return h+foot("pSave",S.status==="draft"&&has?"Assign and go live":"Save",dup);
  };
  function panel(name){M.openPanel(name); setTimeout(function(){var f=document.querySelector("#wbnname,#wbpaste,#wbpq,#wbmvid"); if(f) f.focus()},0)}

  /* ---------- actions (data-act="wb" data-id="name:arg") ---------- */
  function openEditor(p,wk,index){
    p.typeMsg=null; p.open=null; done=null; p.cur=wk; p.view=index==null?"week":"day"; p.dayIdx=index==null?0:index;
    p.fw=index==null?(p.weeks[wk].length===1?0:-1):index;
    M.go({page:"workouts",id:p.id});
    if(index!=null){var nav=document.querySelector(".wb-daynav"); if(nav) nav.scrollIntoView({block:"start"})}
  }
  function openWorkout(id,week,slot){
    var p=mustProg(id), wk=Number(week)-1, index=slotIdx(slot), w=p.weeks[wk]&&p.weeks[wk][index];
    if(!w) throw new Error("That workout is not in this week of the program.");
    openEditor(p,wk,index); return {program_id:p.id,week:wk+1,slot:letter(index),workout:w.name};
  }
  var X={
    filter:function(t){L.type=t; M.render()},
    open:function(id){var p=prog(id); if(p) openEditor(p,0,null)},
    openWorkout:function(arg){var a=arg.split("|"); try{openWorkout(a[0],a[1],a[2])}catch(e){M.toast(e.message)}},
    back:function(){var t=S?(S.archived?"archived":S.status):"live"; done=null; M.closePanel(); M.go({page:"workouts",tab:t})},
    newOpen:function(){N={start:"blank",name:"",weeks:4,type:"person",tpl:0}; panel("wbnew")},
    useTpl:function(i){var t=WB.templates[+i]; if(!t) return; N={start:"template",name:"",weeks:t.n||4,type:t.type||"person",tpl:+i}; panel("wbnew")},
    nStart:function(s){N.start=s; M.renderPanel()},
    nType:function(t){N.type=t; M.renderPanel()},
    nWeeks:function(d){N.weeks=Math.min(12,Math.max(1,N.weeks+ +d)); M.renderPanel()},
    nCreate:function(){
      var t=N.start==="template"?WB.templates[N.tpl]:null, ws=t?clone(t.workouts):[{name:"Workout A",day:0,items:[]}];
      ws.forEach(function(w,i){ if(w.day==null) w.day=SPREAD[ws.length][i] });
      var p=blankProg({name:N.name.trim()||(t?t.name:"Untitled program"),type:N.type,origin:t?"template":"blank",layout:t&&t.layout?t.layout:"rotation",weeks:Array.from({length:N.weeks},function(){return clone(ws)})});
      p.fw=0; WB.programs.unshift(p); N=null; M.closePanel(); M.go({page:"workouts",id:p.id}); window.scrollTo(0,0);
      if(!p.weeks[0][0].items.length){var a=document.querySelector('[data-add="0"]'); if(a) a.focus()}
      M.toast("Draft created. Nobody sees it until you assign it.");
    },
    template:function(){
      var t={name:S.name,n:S.weeks.length,type:S.type,layout:S.layout,workouts:clone(S.weeks[0]).map(function(w){return {name:w.name,day:w.day,items:w.items}})}, i=WB.templates.map(function(x){return x.name}).indexOf(t.name), k=t.workouts.length;
      if(i>=0) WB.templates[i]=t; else WB.templates.push(t);
      done={kind:"tpl",name:S.name,title:i>=0?"Template updated.":"Saved as a template.",lines:[pl(t.n,"week")+" · "+pl(k,"workout")+" · "+(t.layout==="rotation"?"Rotation A·B·C":"Set days"),"Find it under Templates, or pick it when you start a new program.","Nobody is assigned to a template. This program stays as it is."]};
      re();
    },
    archive:function(){var t=S.status; snap(); S.archived=true; S.dirty=true; syncAll(); M.go({page:"workouts",tab:t}); M.toast("Program archived.",undo)},
    restore:function(){act(function(){S.archived=false},"Program restored.")},
    type:function(t){ if(t===S.type) return;
      if(hasA(S)){S.typeMsg=S.type==="person"?"This program is assigned to "+pname(S.assigned[0])+". Remove them in Assign, then switch to Class.":"This program is assigned to "+pl(roster(S).length,"person","people")+". Clear the classes and people in Assign, then switch to Individual."; re(); return}
      act(function(){S.type=t; S.typeMsg=null},"Changed to "+TYPE[t]+". Workouts stay the same.")},
    layout:function(l){S.open=null; S.layout=l; S.dirty=true; re()},
    week:function(i){S.open=null; S.cur=+i; re()},
    view:function(v){S.open=null; S.view=v; re()},
    dayStep:function(d){S.open=null; S.dayIdx+=+d; re()},
    dayPick:function(i){S.open=null; S.dayIdx=+i; re()},
    addWeek:function(){var n=S.weeks.length+1; act(function(){S.weeks.push([]); S.cur=S.weeks.length-1},"Week "+n+" added. Add its workouts, or use Copy week.")},
    copyNext:function(){var c=S.cur; act(function(){ if(c===S.weeks.length-1) S.weeks.push(clone(W())); else S.weeks[c+1]=clone(W()) },"Week "+(c+1)+" copied to Week "+(c+2)+".")},
    copyAll:function(){var c=S.cur; act(function(){var w=W(); S.weeks=S.weeks.map(function(){return clone(w)})},"Week "+(c+1)+" copied to all weeks.")},
    addW:function(d){var ws=W(); if(ws.length>=7) return; var w={name:"",day:0,items:[]};
      if(d!==undefined&&d!=="") w.day=+d; else if(!S.start){ws.push(w); ws.forEach(function(x,i){x.day=SPREAD[ws.length][i]})} else w.day=freeDay(ws);
      if(ws.indexOf(w)<0) ws.push(w);
      var k=0; while(ws.some(function(x){return x.name==="Workout "+letter(k)})) k++; w.name="Workout "+letter(k);
      ws.sort(byDay); S.fw=ws.indexOf(w); S.dayIdx=S.fw; S.open=null; S.dirty=true; re('[data-add="'+S.fw+'"]')},
    focusW:function(i){S.fw=+i; S.open=null; re()},
    collapseW:function(){S.fw=-1; S.open=null; re()},
    moveOpen:function(n){var d=exDef(n); if(!d) return; MV={name:d.name,video:d.videoUrl||"",notes:d.cues||"",measure:measureOf(d.unit)}; panel("wbmove")},
    mMeasure:function(m){MV.measure=m; M.renderPanel()},
    moveSave:function(){var d=exDef(MV.name); if(d){d.videoUrl=MV.video.trim(); d.video=!!d.videoUrl||d.video; d.cues=MV.notes.trim(); d.unit=UN[MV.measure][0]; d.wbNew=false; d.updated=TODAY}
      MV=null; M.closePanel(); re(); M.toast("Saved to your library.")},
    dupW:function(wi){act(function(){var ws=W(); if(ws.length>=7) return; var c=clone(ws[+wi]); c.name+=" copy"; c.day=freeDay(ws); ws.push(c); resort(ws)},"Workout duplicated.")},
    allW:function(wi){act(function(){var w=W()[+wi]; S.weeks.forEach(function(wk,i){ if(i===S.cur) return; var j=wk.map(function(x){return x.day}).indexOf(w.day); if(j>=0) wk[j]=clone(w); else {wk.push(clone(w)); wk.sort(byDay)} })},"Copied to all weeks.")},
    delW:function(wi){act(function(){W().splice(+wi,1); S.fw=-1},"Workout removed.")},
    addG:function(a){var p=a.split("|"), wi=+p[0]; W()[wi].items.push(grp(p[1],3,"",[])); S.dirty=true; re('[data-addc="'+wi+'|'+(W()[wi].items.length-1)+'"]')},
    delItem:function(a){var p=a.split("|").map(Number); act(function(){W()[p[0]].items.splice(p[1],1)},"Removed.")},
    delChild:function(a){var p=a.split("|").map(Number); act(function(){W()[p[0]].items[p[1]].c.splice(p[2],1)},"Removed.")},
    rxOpen:function(p){S.open=S.open===p?null:p; re()},
    rxDone:function(){var p=S.open; S.open=null; re(p?'[data-sum="'+p+'"]':null)},
    rxMeasure:function(m){var e=getE(S.open); e.measure=m; e.unit=UN[m][0]; S.dirty=true; re()},
    rxSide:function(){var e=getE(S.open); e.side=!e.side; S.dirty=true; re()},
    rxSets:function(d){var e=getE(S.open); e.sets=Math.max(1,e.sets+ +d); S.dirty=true; re()},
    rxPer:function(){var e=getE(S.open), p=S.open.split("|"), n=p.length===3?W()[p[0]].items[p[1]].rounds:e.sets; e.per=Array.from({length:n},function(){return {t:e.target,l:e.lv}}); S.dirty=true; re()},
    rxSame:function(){var e=getE(S.open); if(e.per[0]){e.target=e.per[0].t; e.lv=e.per[0].l} e.per=null; S.dirty=true; re()},
    rxAddSet:function(){var e=getE(S.open); e.per.push(Object.assign({},e.per[e.per.length-1]||{t:"",l:""})); e.sets=e.per.length; S.dirty=true; re()},
    rxDelSet:function(i){var e=getE(S.open); if(e.per.length>1){e.per.splice(+i,1); e.sets=e.per.length} S.dirty=true; re()},
    gRounds:function(a){var p=a.split("|").map(Number), g=W()[p[0]].items[p[1]]; g.rounds=Math.max(1,g.rounds+p[2]);
      g.c.forEach(function(c){ if(c.per){while(c.per.length<g.rounds) c.per.push(Object.assign({},c.per[c.per.length-1])); c.per.length=g.rounds} }); S.dirty=true; re()},
    ungroup:function(a){var p=a.split("|").map(Number); act(function(){var g=W()[p[0]].items[p[1]]; W()[p[0]].items.splice.apply(W()[p[0]].items,[p[1],1].concat(g.c.map(function(c){return Object.assign(c,{sets:c.per?c.per.length:g.rounds})})))},"Ungrouped.")},
    groupSel:function(a){var p=a.split("|"); act(function(){var w=W()[+p[0]], sel=w.items.filter(function(i){return i.t==="ex"&&i.sel}), i0=w.items.indexOf(sel[0]);
      sel.forEach(function(s){s.sel=false}); w.items=w.items.filter(function(i){return sel.indexOf(i)<0}); w.items.splice(i0,0,grp(p[1],sel[0].per?sel[0].per.length:sel[0].sets,"",sel))},"Grouped.")},
    pasteOpen:function(wi){PASTE={wi:+wi}; panel("wbpaste")},
    pasteDo:function(){var ta=$("wbpaste"), items=parsePaste(ta?ta.value:""), wi=PASTE.wi, nw=0;
      if(!items.length){M.toast("Nothing to add yet."); return}
      items.forEach(function(it){(it.t==="ex"?[it]:it.c).forEach(function(x){ if(reg(x)) nw++; applyAlts(x) })}); lastNew=null; PASTE=null; M.closePanel();
      act(function(){W()[wi].items=W()[wi].items.concat(items)},pl(items.length,"item")+" added."+(nw?" "+nw+" new to your library.":""))},
    assignOpen:function(){P={assigned:S.assigned.slice(),classes:S.classes.slice(),extra:(S.extra||[]).slice(),start:S.start||nextMonday(),days:S.weeks[0].map(function(w){return w.day}),q:""};
      if(S.type==="class"&&!S.classes.length&&S.layout==="days"){} panel("wbassign")},
    ppPick:function(id){ if(S.type==="person") P.assigned=[id]; else if(P.extra.indexOf(id)<0) P.extra.push(id); P.q=""; M.renderPanel(); var q=$("wbpq"); if(q) q.focus()},
    pDel:function(){P.assigned=[]; M.renderPanel(); var q=$("wbpq"); if(q) q.focus()},
    pxDel:function(id){P.extra=P.extra.filter(function(x){return x!==id}); M.renderPanel()},
    pSave:function(){
      var was=S.status, st=$("wbpstart"); if(st) P.start=st.value;
      snap(); S.assigned=P.assigned; S.classes=P.classes; S.extra=P.extra.filter(function(n){return !P.classes.some(function(id){return cl(id).roster().indexOf(n)>=0})}); S.start=P.start; S.typeMsg=null; S.dirty=true;
      if(S.layout==="days") S.weeks.forEach(function(wk){wk.forEach(function(w,i){ if(P.days[i]!==undefined) w.day=P.days[i] }); wk.sort(byDay)});
      P=null; M.closePanel();
      if(hasA(S)&&S.start){
        S.status="live"; var ppl=roster(S), k=S.weeks[0].length;
        done={kind:"assign",undo:true,name:S.name,title:was==="draft"?"Assigned. This program is live.":"Assignment updated.",lines:[
          S.type==="person"?"For "+pname(ppl[0]):"For "+whoLine(S)+" · "+pl(ppl.length,"person","people"),
          "Starts "+dstr(dObj(S.start))+" · "+pl(S.weeks.length,"week")+" · "+pl(k,"workout")+" a week",
          S.layout==="rotation"?"Rotation A·B·C: they work through the workouts in order.":"Set days: "+S.weeks[0].map(function(w){return DAYS[w.day]}).join(", ")]
            .concat(S.type==="person"?["It shows on "+M.first(pname(ppl[0]))+"'s Coaching card and Program history"+(S.start>TODAY?" from "+dstr(dObj(S.start))+".":" now.")]:[])};
        re();
      } else {
        var unlive=!hasA(S)&&S.status==="live"; if(unlive) S.status="draft";
        re(); M.toast(unlive?"Nobody is assigned, so this program is back to Draft.":"Saved.",undo)}
    },
    altDel:function(n){var e=getE(S.open); e.alts=e.alts.filter(function(a){return a.n!==n}); var w=S.who[e.n]; if(w) Object.keys(w).forEach(function(k){ if(w[k]===n) delete w[k] }); S.dirty=true; re()},
    altDefault:function(){var e=getE(S.open); WB.alts[e.n]=clone(e.alts); M.toast("Saved. "+e.n+" brings these options every time you add it.")},
    doneClose:function(){done=null; re()},
    doneUndo:function(){done=null; undo()},
    doneList:function(){var k=done.kind; done=null; M.go({page:"workouts",tab:k==="tpl"?"tpl":(S.archived?"archived":S.status)})},
    delTpl:function(i){act(function(){WB.templates.splice(+i,1)},"Template removed.")}
  };
  function addAlt(d,name){var e=getE(S.open), o={n:name}; reg(o); if(o.n.toLowerCase()!==e.n.toLowerCase()&&!e.alts.some(function(a){return a.n===o.n})) e.alts.push({n:o.n,d:d}); S.dirty=true; re('[data-alt="'+d+'"]'); said()}
  M.acts.wb=function(id,el){
    if(el&&el.disabled) return;
    S=M.route.page==="workouts"&&M.route.id?prog(M.route.id):null;
    var s=String(id), i=s.indexOf(":"), name=s.slice(0,i), fn=X[name];
    if(S&&name!=="rxOpen"&&flush()){lastNew=null}
    if(fn) fn(s.slice(i+1));
  };
  M.acts.wbnew=function(){X.newOpen()};

  /* ---------- typed fields ---------- */
  function field(f,v,commit){
    var a=f.split(":"), k=a[0], e; S.dirty=true;
    if(k==="p"){S.name=v; return}
    if(k==="w"){W()[+a[1]].name=v; return}
    if(k==="sel"){getE(a[1]).sel=v; re('[data-wf="'+f+'"]'); return}
    if(k==="who"){e=getE(S.open); var w=S.who[e.n]=S.who[e.n]||{}; if(v) w[a[1]]=v; else delete w[a[1]]; return}
    if(k==="n"){e=getE(a[1]); if(commit){ if(!String(v).trim()){re(); return} e.n=v; reg(e); e.alts=[]; applyAlts(e); re(); said()} return}
    if(k==="g"){var g=getE(a[1]); g[a[2]]=v; if(commit&&a[2]!=="title"&&a[2]!=="rest") re('[data-wf="'+f+'"]'); return}
    if(k==="e"){e=getE(a[1]); var fld=a[2];
      if(fld==="pt"||fld==="pl") e.per[+a[3]][fld==="pt"?"t":"l"]=v; else e[fld]=v;
      if(commit&&(fld==="unit"||fld==="load")){ if(fld==="load"&&!LU[v]) e.lv=""; re('[data-wf="'+f+'"]'); return }
      var sb=document.querySelector('[data-sum="'+a[1]+'"]'); if(sb){sb.textContent=sum(e,a[1].split("|").length===3); sb.classList.toggle("need",e.target===""&&!e.per)}
    }
  }
  M.inputs.push(function(t){
    if(M.route.page!=="workouts") return;
    if(t.id==="wbpq"&&P){P.q=t.value; M.renderPanel(); var q=$("wbpq"); if(q){q.focus(); q.setSelectionRange(q.value.length,q.value.length)} return}
    if(t.id==="wbnname"&&N){N.name=t.value; return}
    if(t.id==="wbmvid"&&MV){MV.video=t.value; return}
    if(t.id==="wbmnotes"&&MV){MV.notes=t.value; return}
    S=M.route.id?prog(M.route.id):null; if(!S) return;
    if(t.classList.contains("wb-addin")||t.classList.contains("wb-altin")){acUpdate(t); return}
    var f=t.dataset.wf; if(!f||t.type==="checkbox"||t.tagName==="SELECT") return;
    if(t.classList.contains("wb-n")){acUpdate(t); return}
    field(f,t.value,false);
  });
  M.changes.push(function(t){
    if(M.route.page!=="workouts") return;
    if(t.id==="wbntpl"&&N){N.tpl=+t.value; return}
    if(t.id==="wbpstart"&&P){P.start=t.value; return}
    if(t.dataset.wbpday!=null&&P){P.days[+t.dataset.wbpday]=+t.value; M.renderPanel(); return}
    if(t.dataset.wbpcls&&P){var id=t.dataset.wbpcls; P.classes=P.classes.filter(function(x){return x!==id}); if(t.checked) P.classes.push(id); M.renderPanel(); return}
    if(t.dataset.wf==="lclient"){L.client=t.value; M.render(); return}
    S=M.route.id?prog(M.route.id):null; var f=t.dataset.wf; if(!f||!S) return;
    if(t.type==="checkbox") field(f,t.checked,true);
    else if(t.tagName==="SELECT") field(f,t.value,true);
    else if(t.classList.contains("wb-n")) setTimeout(function(){ if(!ac.picking) field(f,t.value,true) },0);
    else if(f.split(":")[0]==="w"||f==="p:name") re();
  });

  /* ---------- exercise autocomplete from the shared list ---------- */
  var acBox=document.createElement("div"); acBox.className="wb-ac"; acBox.setAttribute("role","listbox"); acBox.setAttribute("aria-label","Exercises"); document.body.appendChild(acBox);
  function toks(q){return q.toLowerCase().split(/\s+/).filter(Boolean).map(function(t){return ALIAS[t]||t})}
  function acHide(){ac={el:null,list:[],hi:-1}; acBox.classList.remove("on")}
  function acDraw(){
    if(!ac.list.length||!ac.el){acBox.classList.remove("on"); return}
    var r=ac.el.getBoundingClientRect(); acBox.style.left=r.left+"px"; acBox.style.top=(r.bottom+4)+"px"; acBox.style.width=Math.max(r.width,260)+"px";
    acBox.innerHTML=ac.list.map(function(o,i){var d=!o.create&&exDef(o.n); return '<button type="button" class="'+(i===ac.hi?"hi ":"")+(o.create?"mk":"")+'" data-ac="'+i+'" role="option" aria-selected="'+(i===ac.hi)+'">'+(o.create?'+ Add "'+esc(o.n)+'" as a new movement':esc(o.n)+(d?'<span class="ctag">'+esc(d.source==="Your gym"?"Your gym":d.move)+'</span>':""))+'</button>'}).join("")+'<small>From your exercise library</small>';
    acBox.classList.add("on");
  }
  function acUpdate(inp){
    var isName=inp.classList.contains("wb-n")||inp.classList.contains("wb-altin"), m=inp.value.match(/^(.*?)(\s+\d.*)?$/), raw=(isName?inp.value:(m?m[1]:inp.value)).trim(), q=raw.toLowerCase(), tk=toks(q);
    ac.el=inp; ac.hi=-1; ac.list=[];
    if(q.length>=2&&(isName||!(m&&m[2]))){
      var names=DB.EX.map(function(x){return x.name}), exact=names.some(function(n){return n.toLowerCase()===q});
      var key=function(n){var i=n.toLowerCase().indexOf(tk[0]); return i<0?99:i};
      ac.list=names.filter(function(n){var l=n.toLowerCase(); return l!==q&&tk.every(function(t){return t.split(" ").every(function(w){return l.indexOf(w)>=0})})}).sort(function(x,y){return key(x)-key(y)}).slice(0,6).map(function(n){return {n:n}});
      if(!exact) ac.list.push({n:nice(raw),create:true});
    }
    acDraw();
  }
  function acPick(i){
    var o=ac.list[i], inp=ac.el; if(!o||!inp) return; var name=o.n;
    ac.picking=true; setTimeout(function(){ac.picking=false},300);
    if(o.create&&!exDef(name)) reg({n:name});
    acHide();
    if(inp.dataset.alt){addAlt(inp.dataset.alt,name); return}
    if(inp.dataset.addc!=null){var a=inp.dataset.addc.split("|").map(Number); inp.value=""; addChild(a[0],a[1],name); S.dirty=true; re('[data-addc="'+inp.dataset.addc+'"]'); said(); return}
    if(inp.dataset.wf){var x=getE(inp.dataset.wf.split(":")[1]); x.n=name; x.alts=[]; applyAlts(x); S.dirty=true; re('[data-wf="'+inp.dataset.wf+'"]'); said(); return}
    var wi=+inp.dataset.add, mm=inp.value.match(/\s+(\d+\s*x\s*\d+\s*[a-z]*)$/i), e=parseLine(name+(mm?" "+mm[1]:"")); inp.value="";
    W()[wi].items.push(e); S.dirty=true; S.open=e.target===""?wi+"|"+(W()[wi].items.length-1):null;
    re(S.open?'[data-wf="e:'+S.open+':target"]':'[data-add="'+wi+'"]'); said();
  }
  acBox.addEventListener("mousedown",function(e){var b=e.target.closest("[data-ac]"); if(!b) return; e.preventDefault(); S=prog(M.route.id); if(S) acPick(+b.dataset.ac)});
  window.addEventListener("scroll",function(){ if(ac.el) acHide() },true);
  document.addEventListener("focusout",function(e){var t=e.target;
    if(t===ac.el) setTimeout(function(){ if(document.activeElement!==ac.el) acHide() },120);
    if(t.classList&&t.classList.contains("wb-addin")) setTimeout(function(){ if(M.route.page!=="workouts"||ac.picking) return; S=prog(M.route.id); if(S&&t.isConnected&&document.activeElement!==t&&t.value.trim()&&flush()){re(); said()} },200);
  });

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown",function(e){
    if(M.route.page!=="workouts") return;
    var t=e.target; S=M.route.id?prog(M.route.id):null;
    if(e.key==="Escape"){ if(M.panel) return; if(done){X.doneClose(); return} if(ac.list.length){acHide(); return} if(S&&S.open){X.rxDone(); return} if(S&&S.view==="week"&&S.fw>=0) X.collapseW(); return }
    var ds=t.dataset||{}, isAdd=ds.add!=null||ds.addc!=null||ds.alt!=null, isName=t.classList&&t.classList.contains("wb-n");
    if((isAdd||isName)&&ac.el===t&&ac.list.length){
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault(); var n=ac.list.length; ac.hi=e.key==="ArrowDown"?(ac.hi+1)%n:(ac.hi<=0?n-1:ac.hi-1); acDraw(); return}
      if((isAdd&&e.key==="Tab"&&!e.shiftKey)||(e.key==="Enter"&&ac.hi>=0)){e.preventDefault(); acPick(ac.hi<0?0:ac.hi); return}
    }
    if(e.key!=="Enter"||e.isComposing||e.keyCode===229) return;
    if(t.id==="wbpq"){e.preventDefault(); var b=document.querySelector(".wb-sugg button:not([disabled])"); if(b) M.acts.wb(b.dataset.id); return}
    if(t.tagName==="TR"&&t.dataset.act==="wb"){e.preventDefault(); M.acts.wb(t.dataset.id); return}
    if(t.classList&&t.classList.contains("wb-cmp")){e.preventDefault(); M.acts.wb(t.dataset.id); return}
    if(!S) return;
    if(ds.add!=null&&t.value.trim()){e.preventDefault(); acHide(); var wi=+ds.add; W()[wi].items.push(parseLine(t.value)); t.value=""; S.dirty=true; re('[data-add="'+wi+'"]'); said(); return}
    if(ds.addc!=null&&t.value.trim()){e.preventDefault(); acHide(); var a=ds.addc.split("|").map(Number); addChild(a[0],a[1],t.value.trim()); t.value=""; S.dirty=true; re('[data-addc="'+ds.addc+'"]'); said(); return}
    if(ds.alt!=null&&t.value.trim()){e.preventDefault(); acHide(); addAlt(ds.alt,t.value.trim()); return}
    if(isName||(t.classList&&(t.classList.contains("wb-wname")||t.classList.contains("wb-pname")||t.classList.contains("wb-gname")))){e.preventDefault(); t.blur()}
  });

  /* clicking empty space in the editor closes the open workout */
  document.addEventListener("click",function(e){
    if(M.route.page!=="workouts"||!M.route.id||M.panel||done) return;
    var t=e.target; if(!t.isConnected||!t.closest(".wb-shell")) return;
    if(t.closest('.wb-col:not(.wb-cmp),[data-act],input,select,textarea,button,summary,label,.wb-pop')) return;
    S=prog(M.route.id); if(S&&S.view==="week"&&S.fw>=0){ if(flush()) said(); X.collapseW() }
  });

  /* ---------- drag and drop ---------- */
  function doDrop(tgt){
    var d=drag; drag=null; if(!d||!S) return; var ws=W(), p3=tgt.split("|"), tk=p3[0], a=p3[1], b=p3[2];
    if(d.kind==="w"){var w=ws[d.wi];
      if(tk==="day"){ if(a===""||S.layout!=="days") return; act(function(){W()[d.wi].day=+a; resort(W())},w.name+" moved to "+DAYS[+a]+".") }
      else {var twi=+a; if(twi===d.wi) return; act(function(){var x=W(), o=x[twi], me=x[d.wi];
        if(S.layout==="rotation"){x.splice(d.wi,1); x.splice(twi,0,me); x.forEach(function(y,i){y.day=SPREAD[x.length][i]})} else {var t2=o.day; o.day=me.day; me.day=t2; resort(x)}},"Workouts moved.")}
      return}
    var p=d.path;
    if(p.length===2&&(tk==="item"||tk==="grp")&&+a===p[0]&&+b===p[1]) return;
    if(tk==="day"&&ws.length>=7) return;
    act(function(){
      var x=W(), tgtW=tk==="day"?null:x[+a], tgtItem=(tk==="item"||tk==="grp")?tgtW.items[+b]:null, it;
      if(p.length===3){var g=x[p[0]].items[p[1]]; it=g.c.splice(p[2],1)[0]; it.sets=it.per?it.per.length:g.rounds} else it=x[p[0]].items.splice(p[1],1)[0];
      if(tk==="day"){x.push({name:"Workout "+letter(x.length),day:a===""?freeDay(x):+a,items:[it]}); x.sort(byDay)}
      else if(tk==="grp"&&it.t==="ex"){it.sel=false; tgtItem.c.push(it)}
      else if(tgtItem) tgtW.items.splice(tgtW.items.indexOf(tgtItem),0,it);
      else tgtW.items.push(it);
    },"Moved.");
  }
  function clearOver(){document.querySelectorAll(".wb-shell .over,.wb-shell .dragging").forEach(function(x){x.classList.remove("over","dragging")})}
  document.addEventListener("dragstart",function(e){var h=e.target.closest&&e.target.closest(".wb-shell [data-drag]"); if(!h) return; S=prog(M.route.id); var p=h.dataset.drag.split("|");
    drag=p[0]==="w"?{kind:"w",wi:+p[1]}:{kind:"i",path:p.map(Number)};
    var box=h.closest(drag.kind==="w"?".wb-col":(p.length===2&&h.parentElement.classList.contains("wb-ghead")?".wb-grp":".wb-ex"));
    try{e.dataTransfer.setData("text/plain","move"); e.dataTransfer.effectAllowed="move"; if(box) e.dataTransfer.setDragImage(box,12,12)}catch(_){}
    if(box) setTimeout(function(){box.classList.add("dragging")},0)});
  function dropTarget(e){var t=e.target.closest&&e.target.closest(".wb-shell [data-drop]"); if(t&&drag.kind==="w") t=t.closest(".wb-col,.wb-rest")||t; return t}
  document.addEventListener("dragover",function(e){ if(!drag) return; var t=dropTarget(e); if(!t) return; e.preventDefault(); if(!t.classList.contains("over")){clearOver(); t.classList.add("over")} });
  document.addEventListener("drop",function(e){ if(!drag) return; var t=dropTarget(e); if(!t) return; e.preventDefault(); clearOver(); doDrop(t.dataset.drop) });
  document.addEventListener("dragend",function(){drag=null; clearOver()});

  /* ---------- the page ---------- */
  /* ================= The editor's saves, for Milton =================
     Milton's coaching tools (src/milton/coaching.js) call these. They make the same changes the buttons above make,
     so a program Milton writes is an ordinary draft the coach can open and edit. */
  var UNITS=["reps","s","min","m","yd","cal"], LOADS=["none","weight","percent_1rm","rpe","bodyweight"];
  function apiEx(s){
    var q=s.exercise_id||s.exercise, x=xFind(q), d=x?exDef(x.name):(q?exDef(q):null);
    if(!d) throw new Error('"'+(q||"")+'" is not in the exercise library. Use exercises.search for an Exercise ID, or exercises.create to add it.');
    var u=UNITS.indexOf(s.unit)>=0?s.unit:d.unit, load=LOADS.indexOf(s.load)>=0?s.load:"none";
    var e={t:"ex",n:d.name,xid:d.xid||null,sets:Math.max(1,Math.min(12,+s.sets||d.sets||3)),measure:measureOf(u),target:s.target==null?String(d.target):String(s.target),unit:u,side:!!s.each_side,
      load:load,lv:s.load_value==null?"":String(s.load_value),tempo:s.tempo||"",rest:s.rest_sec==null?"":String(s.rest_sec),per:null,alts:[],pick:false,note:s.note||""};
    if(Array.isArray(s.options)&&s.options.length){ e.alts=[];
      s.options.forEach(function(o){var q2=o.exercise_id||o.exercise, y=xFind(q2), dd=y&&exDef(y.name);
        if(!dd) throw new Error('Option "'+(q2||"")+'" for '+d.name+' is not in the exercise library. Use exercises.search for an Exercise ID. Nothing was saved.');
        if(dd.name===d.name) throw new Error('An option for '+d.name+' cannot be '+d.name+' itself. Nothing was saved.');
        if(!e.alts.some(function(a){return a.n===dd.name})) e.alts.push({n:dd.name,d:o.kind==="harder"?"harder":"easier"})})}
    else applyAlts(e);
    return e;
  }
  function apiItem(s){ if(!s.block||s.block==="single") return apiEx(s);
    var k=KMAP[s.block]||s.block; if(!KIND[k]) throw new Error('Unknown block "'+s.block+'".');
    return grp(k,+s.rounds||3,s.rest_sec==null?"":String(s.rest_sec),(s.exercises||[]).map(apiEx),s.title||"")}
  function apiW(w,i,n){ if(!w||!Array.isArray(w.items)) throw new Error("Each workout needs a name and items.");
    var day=typeof w.day==="string"?DAYS.indexOf(w.day.slice(0,3)):w.day;
    return {name:String(w.name||("Workout "+letter(i))).trim(),day:day>=0&&day<7?day:null,items:w.items.map(apiItem)}}
  function apiWeek(list){ if(list.length>7) throw new Error("A week holds at most 7 workouts."); var ws=list.map(apiW);
    ws.forEach(function(w,i){ if(w.day==null) w.day=SPREAD[ws.length][i] }); ws.sort(byDay); return ws}
  function mustProg(id){var p=prog(id); if(!p) throw new Error('No program with id "'+id+'". Use programs.list.'); return p}
  function mustClass(id){var c=CLASSES.filter(function(x){return x.id===id})[0]; if(!c) throw new Error('No class with id "'+id+'".'); return c}
  function summary(p){return {program_id:p.id,name:p.name,type:p.type==="person"?"individual":"class",status:p.archived?"archived":p.status,by_milton:p.origin==="milton",
    client_ids:p.type==="person"?p.assigned.slice():[],intended_for:p.forPid||p.forClass||null,classes:p.classes.slice(),coach:p.coach,start:p.start||null,weeks:p.weeks.length,workouts_per_week:(p.weeks[0]||[]).length,goal:p.goal||""}}
  function exOut(e){return {exercise:e.n,exercise_id:e.xid||(exDef(e.n)||{}).xid||null,sets:e.per?e.per.length:e.sets,target:e.per?e.per.map(function(x){return x.t}):e.target,unit:e.unit,each_side:e.side,load:e.load,load_value:e.lv||null,rest_sec:e.rest||null,note:e.note||"",options:e.alts.map(function(a){return a.n+" ("+a.d+")"})}}
  function wOut(w){return {name:w.name,day:DAYS[w.day],items:w.items.map(function(it){return it.t==="ex"?exOut(it):{block:it.k,title:it.title,rounds:it.rounds,exercises:it.c.map(exOut)}})}}
  function capture(pids){var cp={};
    (pids||[]).forEach(function(id){var c=DB.CP&&DB.CP.get(id); if(c&&c.programs) cp[id]=c.programs.map(function(g){return {g:g,end:g.end,name:g.name,rot:g.rot,workouts:g.workouts}})});
    var before={programs:clone(WB.programs),templates:clone(WB.templates),note:clone(WB.note),cp:cp};
    return function(){WB.programs=before.programs; WB.templates=before.templates; WB.note=before.note;
      Object.keys(before.cp).forEach(function(id){var c=DB.CP.get(id); c.programs.length=0; before.cp[id].forEach(function(s){s.g.end=s.end; s.g.name=s.name; s.g.rot=s.rot; s.g.workouts=s.workouts; c.programs.push(s.g)})});
      S=M.route.id?prog(M.route.id):null; if(M.route.page==="workouts"&&M.route.id&&!S) M.go({page:"workouts"}); else re()}}
  function tplOut(t,i){return {template_id:t.id||("tp_"+i),name:t.name,source:t.origin==="standard"?"Milton Standard":(t.origin==="import"?"Imported":"Your gym"),status:t.status==="needs_approval"?"needs_approval":"approved",
    type:t.type==="class"?"class":"individual",weeks:t.n||4,goal:t.goal||"",workouts:t.workouts.map(wOut)}}
  function tplIdx(id){var i=WB.templates.map(function(t,j){return t.id||("tp_"+j)}).indexOf(id); if(i<0) throw new Error('No template with id "'+id+'". Use programs.list_templates.'); return i}

  /* Imported templates: plain text is read as data. Headings start templates and workouts; "3x10" lines are exercises; other lines go to the note. */
  function parseUpload(text,file){
    var lines=String(text||"").replace(/\r/g,"").split("\n"), tpls=[], t=null, w=null, note=[];
    var isTpl=function(s){return /^(#\s*)?(template|program)\s*[:\-]/i.test(s)||/^#\s+/.test(s)}, isW=function(s){return /^(##\s*)?(day|workout|session|week\s*\d+\s*day)\b/i.test(s)||(/:$/.test(s)&&s.length<60&&!/\d+\s*x\s*\d+/i.test(s))};
    var isNote=function(s){return /^(note|notes|guideline|rule)s?\s*[:\-]/i.test(s)};
    var startT=function(name){t={id:"tpi"+Date.now().toString(36)+tpls.length,name:name,type:"person",layout:"days",n:4,origin:"import",status:"needs_approval",from:file,raw:[],workouts:[]}; tpls.push(t); w=null};
    lines.forEach(function(raw){var s=raw.trim().replace(/^[-*•]\s*/,""); if(!s) return;
      if(isNote(s)){note.push(s.replace(/^[a-z]+\s*[:\-]\s*/i,"")); return}
      if(isTpl(s)){startT(s.replace(/^#+\s*/,"").replace(/^(template|program)\s*[:\-]\s*/i,"").trim()||"Imported template"); return}
      if(isW(s)){ if(!t) startT(String(file||"Imported template").replace(/\.[a-z0-9]+$/i,"")); w={name:s.replace(/^#+\s*/,"").replace(/:$/,"").trim(),lines:[]}; t.raw.push(w); return}
      if(/\d+\s*x\s*\d+|\d+\s*rounds?/i.test(s)){ if(!t) startT(String(file||"Imported template").replace(/\.[a-z0-9]+$/i,"")); if(!w){w={name:"Workout "+letter(t.raw.length),lines:[]}; t.raw.push(w)} w.lines.push(s.replace(/(\d+)\s*[x×]\s*(\d+)/i,"$1x$2")); return}
      if(/weeks?/i.test(s)&&t){var m=/(\d+)\s*weeks?/i.exec(s); if(m) t.n=Math.min(12,Math.max(1,+m[1]))}
      if(s.length>20) note.push(s)});
    tpls.forEach(function(x){x.workouts=x.raw.filter(function(r){return r.lines.length}).slice(0,7).map(function(r,i,arr){return {name:r.name,day:SPREAD[Math.min(7,arr.length)][i],items:parsePaste(r.lines.join("\n"))}}); delete x.raw});
    lastNew=null;
    return {templates:tpls.filter(function(x){return x.workouts.length}),note:note.join("\n").slice(0,2000)};
  }

  M.wbOps={
    profileTarget:profileTarget,openWorkout:openWorkout,
    capture:capture,
    find:function(q){return xFind(q)},
    ladder:function(q){var x=xFind(q); return x?{easier:(x.down||[]).map(function(id){return XBY[id]}).filter(Boolean),harder:(x.up||[]).map(function(id){return XBY[id]}).filter(Boolean),swaps:(x.subs||[]).map(function(id){return XBY[id]}).filter(Boolean)}:null},
    library:function(){return XL},
    classes:function(){return CLASSES.map(function(c){return {class_id:c.id,name:c.name,kind:c.kind,days:c.days.map(function(d){return DAYS[d]}),time:c.time,roster:c.roster()}})},
    list:function(){return WB.programs.map(summary)},
    get:function(id){var p=mustProg(id); return Object.assign(summary(p),{layout:p.layout,weeks_detail:p.weeks.map(function(ws,i){return {week:i+1,workouts:ws.map(wOut)}})})},
    raw:function(id){return mustProg(id)},
    templates:function(){return WB.templates.map(tplOut)},
    note:function(){return clone(WB.note)},
    createDraft:function(o){
      var n=Math.max(1,Math.min(12,+o.weeks||4)), ws;
      if(o.template_id){var t=WB.templates[tplIdx(o.template_id)]; if(t.status==="needs_approval") throw new Error("That template still needs the owner's approval."); ws=clone(t.workouts)}
      else ws=apiWeek(o.workouts||[]);
      var p=blankProg({name:String(o.name||"Untitled program").trim(),type:o.class_id?"class":"person",origin:"milton",layout:o.layout==="days"?"days":"rotation",goal:o.goal||"",coach:o.coach||M.you().name,
        forPid:o.client_id||null,forClass:o.class_id||null,fromTpl:o.template_id||null,want:n,weeks:Array.from({length:n},function(_,i){return i===0?ws:[]})});
      p.fw=-1; WB.programs.unshift(p); syncAll(); return p},
    counts:function(id){return counts(mustProg(id))},
    saveProgram:function(o){var p=mustProg(o.program_id), want=+o.sessions_per_week, list=o.weeks||[], nums=o.week_numbers||null;
      if(!list.length) throw new Error("Pass at least one week.");
      if(list.length>12) throw new Error("A program runs at most 12 weeks.");
      if(nums){
        if(nums.length!==list.length) throw new Error("week_numbers lists "+nums.length+" weeks but weeks has "+list.length+". Give one week number per week. Nothing was saved.");
        var seen={}; nums.forEach(function(n){
          if(!(n>=1&&n<=12&&n===Math.floor(n))) throw new Error("Week "+n+" is not valid. Weeks run 1 to 12. Nothing was saved.");
          if(seen[n]) throw new Error("Week "+n+" is listed twice. Nothing was saved."); seen[n]=1})}
      var bad=list.map(function(w,i){var n=(w.workouts||[]).length; return n===want?null:"week "+(nums?nums[i]:i+1)+" has "+n}).filter(Boolean);
      if(bad.length) throw new Error("Each week needs "+want+" workouts, one per session. "+bad.join(", ")+". Nothing was saved.");
      var weeks=list.map(function(w){return apiWeek(w.workouts)});
      if(nums) nums.forEach(function(n,i){while(p.weeks.length<n) p.weeks.push([]); p.weeks[n-1]=weeks[i]});
      else p.weeks=weeks;
      p.cur=Math.min(p.cur||0,p.weeks.length-1); p.dirty=true; syncAll(); return p},
    saveWorkout:function(o){var p=mustProg(o.program_id), wk=+o.week-1, slot=slotIdx(o.slot);
      if(!p.weeks[wk]) throw new Error("Week "+o.week+" is not in this program. It has "+p.weeks.length+".");
      var ws=p.weeks[wk]; if(!(slot>=0&&slot<ws.length)) throw new Error("Week "+(wk+1)+" has "+pl(ws.length,"workout")+(ws.length?" (A to "+letter(ws.length-1)+")":"")+", so slot "+o.slot+" does not exist. Use programs.add_workout to add a workout.");
      var w=apiW(o.workout,slot); if(w.day==null) w.day=ws[slot].day;
      ws[slot]=w; ws.sort(byDay); p.dirty=true; syncAll(); return {program:p,week:wk+1,slot:letter(ws.indexOf(w)),workout:w}},
    addWorkout:function(o){var p=mustProg(o.program_id), wk=+o.week-1;
      if(!p.weeks[wk]) throw new Error("Week "+o.week+" is not in this program. It has "+p.weeks.length+".");
      var ws=p.weeks[wk]; if(ws.length>=7) throw new Error("Week "+(wk+1)+" already has 7 workouts.");
      if(o.slot!=null&&o.slot!==""&&slotIdx(o.slot)!==ws.length) throw new Error("Week "+(wk+1)+" has "+pl(ws.length,"workout")+", so the new workout is slot "+letter(ws.length)+". To change slot "+o.slot+", use programs.save_workout.");
      var w=apiW(o.workout,ws.length); if(w.day==null) w.day=freeDay(ws);
      ws.push(w); ws.sort(byDay); p.dirty=true; syncAll(); return {program:p,week:wk+1,slot:letter(ws.indexOf(w)),workout:w}},
    copyWeek:function(o){var p=mustProg(o.program_id), f=(+o.from_week||1)-1; if(!p.weeks[f]) throw new Error("No week "+(f+1)+".");
      (o.to_weeks||[]).forEach(function(t){t=+t-1; if(t<0||t>11) throw new Error("Weeks run 1 to 12."); while(p.weeks.length<=t) p.weeks.push([]); p.weeks[t]=clone(p.weeks[f])});
      p.dirty=true; syncAll(); return p},
    setOptions:function(o){var p=mustProg(o.program_id), x=xFind(o.exercise_id||o.exercise), name=x?(exDef(x.name)||{}).name:o.exercise, n=0;
      var alts=(o.options||[]).map(function(a){var y=xFind(a.exercise_id||a.exercise), d=y&&exDef(y.name); if(!d) throw new Error('"'+(a.exercise_id||a.exercise)+'" is not in the exercise library.'); return {n:d.name,d:a.kind==="harder"?"harder":"easier"}});
      p.weeks.forEach(function(ws){ws.forEach(function(w){w.items.forEach(function(it){(it.t==="ex"?[it]:it.c).forEach(function(e){ if(e.n===name){e.alts=clone(alts); n++} })})})});
      if(!n) throw new Error(name+" is not in this program."); p.dirty=true; syncAll(); return {program:p,changed:n,exercise:name}},
    saveTemplate:function(o){var p=mustProg(o.program_id), name=String(o.name||p.name).trim();
      var t={id:"tpg"+Date.now().toString(36),name:name,n:p.weeks.length,type:p.type,layout:p.layout,goal:p.goal,origin:"gym",status:"approved",workouts:clone(p.weeks[0]).map(function(w){return {name:w.name,day:w.day,items:w.items}})};
      var i=WB.templates.map(function(x){return x.name}).indexOf(name); if(i>=0){t.id=WB.templates[i].id||t.id; WB.templates[i]=t} else WB.templates.push(t); syncAll(); return t},
    assign:function(o){var p=mustProg(o.program_id); if(p.archived) throw new Error("This program is archived. Restore it first.");
      if(!p.weeks[0]||!p.weeks[0].length) throw new Error("This program has no workouts yet.");
      var gap=emptyWeeks(p); if(gap.length) throw new Error(weekList(gap)+(gap.length===1?" has":" have")+" no workouts yet. Write every week before assigning.");
      if(o.start&&o.start<TODAY) throw new Error("The start date "+o.start+" is in the past. Pick today ("+TODAY+") or later.");
      if(p.type==="person"){ if(!o.client_id) throw new Error("An individual program needs a client_id."); if(!M.person(o.client_id)) throw new Error('No contact with id "'+o.client_id+'".'); p.assigned=[o.client_id]}
      else { if(!o.class_id) throw new Error("A class program needs a class_id."); mustClass(o.class_id); if(p.classes.indexOf(o.class_id)<0) p.classes.push(o.class_id)}
      p.start=o.start||p.start||nextMonday(); p.status="live"; p.typeMsg=null; p.dirty=true; syncAll(); return p},
    unassign:function(o){var p=mustProg(o.program_id); p.assigned=[]; p.classes=[]; p.extra=[]; p.status="draft"; p.dirty=true; syncAll(); return p},
    archive:function(o){var p=mustProg(o.program_id); p.archived=true; p.dirty=true; syncAll(); return p},
    createExercise:function(o){var name=nice(o.name); if(exDef(name)) throw new Error(name+" is already in the library. Use exercises.search.");
      var d={id:"x"+DB.EX.length,xid:"GYM"+(DB.EX.length+1),name:name,move:o.pattern||"Other",cat:o.primary||"Other",equip:o.equipment||"",muscles:o.primary||"",sets:3,target:10,unit:UNITS.indexOf(o.unit)>=0?o.unit:"reps",video:false,status:"Needs review",why:"Added by Milton. Add cues and a video.",source:"Your gym",cues:o.cues||"",updated:TODAY,wbNew:true};
      DB.EX.push(d); XL.push({id:d.xid,name:name,aliases:"",pattern:d.move,primary:d.cat,secondary:"",equip:d.equip,unit:"Reps",level:"",caution:o.caution||"",subs:[],up:[],down:[],gym:true}); XBY[d.xid]=XL[XL.length-1]; XN[name.toLowerCase()]=XL[XL.length-1]; return d},
    importUpload:function(text,file){var r=parseUpload(text,file); r.templates.forEach(function(t){WB.templates.push(t)});
      if(r.note) WB.note={text:r.note,status:"draft",from:file||"Pasted text"}; syncAll(); return r},
    approve:function(o){var out=[]; (o.template_ids||[]).forEach(function(id){var t=WB.templates[tplIdx(id)]; t.status="approved"; if(t.origin==="import") t.origin="gym"; out.push(t.name)});
      if(o.note){ if(!WB.note.text) throw new Error("There is no programming note to approve."); if(typeof o.note==="string") WB.note.text=o.note.slice(0,2000); WB.note.status="approved"}
      syncAll(); return out},
    editTemplate:function(id,patch){var t=WB.templates[tplIdx(id)]; if(patch.name) t.name=String(patch.name).trim(); if(patch.text!=null){var ws=[]; String(patch.text).split(/\n(?=\S[^\n]*:\s*$)/m).forEach(function(b){var l=b.split("\n"), h=l.shift().replace(/:\s*$/,"").trim(), it=parsePaste(l.join("\n")); if(it.length) ws.push({name:h,day:SPREAD[Math.min(7,ws.length+1)][ws.length],items:it})}); if(ws.length) {ws=ws.slice(0,7); ws.forEach(function(w,i){w.day=SPREAD[ws.length][i]}); t.workouts=ws}} lastNew=null; return t},
    tplText:function(id){var t=WB.templates[tplIdx(id)]; return t.workouts.map(function(w){return w.name+":\n"+w.items.map(function(it){var f=function(e){return e.n+" "+(e.per?e.per.length:e.sets)+"x"+(e.target||"")+(e.unit!=="reps"?e.unit:"")}; return it.t==="ex"?f(it):it.c.map(f).join("\n")}).join("\n")}).join("\n\n")},
    removeTemplate:function(id){WB.templates.splice(tplIdx(id),1); syncAll()}
  };

  M.pages.workouts={
    title:"Workout Builder",
    tabs:function(r){ if(r.id) return null; return [["live","Live",cnt("live")],["draft","Drafts",cnt("draft")],["archived","Archived",cnt("archived")],["tpl","Templates",cnt("tpl")]] },
    top:function(r){return r.id?null:["wbnew","New program",""]},
    render:function(r){ syncAll(); S=r.id?prog(r.id):null; acHide(); if(S) return editHTML(); return listHTML(r.tab||"live") },
    brief:function(r){
      var p=r.id&&prog(r.id);
      if(p){var ws=p.weeks[p.cur]||p.weeks[0], t=ws.reduce(function(s,w){var x=tally(w); return s+x.sets},0);
        return {hd:esc(p.name)+" is "+pl(p.weeks.length,"week")+" long, "+pl(ws.length,"workout")+" a week.",items:[p.archived?"It is archived.":(p.status==="draft"?"It is a draft. Nobody sees it until you assign it.":"It is live for "+esc(roster(p).map(pname).slice(0,3).join(", ")||"nobody yet")+"."),"Week "+(p.cur+1)+" has "+t+" sets in total."],hint:"Ask Milton about this program",sugg:[]}}
      return {hd:pl(cnt("live"),"live program")+", "+pl(cnt("draft"),"draft")+".",items:["Start a program with New program, or open one to edit it."],hint:"Ask Milton about your programs",sugg:[]};
    },
    ask:function(){return false}
  };
  syncAll();
})();
