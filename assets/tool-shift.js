/* Running plan around shifts. Rules are explained on the page: change both together. (builder Dec 24 2026) */
(function(root){
"use strict";
var N=28,PRE={
 n3:{t:"Three 12s, nights",p:"NNNOOOO"},d3:{t:"Three 12s, days",p:"DDDOOOO"},pn:{t:"2-2-3, nights",p:"NNOONNNOONNOOO"},pd:{t:"2-2-3, days",p:"DDOODDDOODDOOO"},
 f1:{t:"24 on, 48 off",p:"FOO"},f2:{t:"48 on, 96 off",p:"FFOOOO"},tr:{t:"Truck, home weekends",p:"TTTTTOO"},t4:{t:"Four 10s",p:"DDDDOOO"},ro:{t:"Rotating: days, evenings, nights",p:"DDDDDOOEEEEEOONNNNNOO"}};
var NAME={O:"Off",D:"Day shift",E:"Evening shift",N:"Night shift",F:"24-hour shift",T:"On the road"};
function r1(x){return Math.round(x*10)/10}
function down(x){return x>=10?Math.floor(x*2+1e-6)/2:Math.floor(x*10+1e-6)/10}
function shifts(pre,over){var p=(PRE[pre]||PRE.n3).p,s=[],i;for(i=0;i<N;i++)s.push(over&&over[i]?over[i]:p[i%p.length]);return s}
/* s = 28 shift letters, week = normal miles a week, far = longest run of the last 30 days */
function plan(s,week,far){
  var out=[],i,w,mixed=s.some(function(x){return x!=="N"&&x!=="O"}),wk=[0,1,2,3];
  function post(i){return i>0&&s[i]==="O"&&(s[i-1]==="N"||s[i-1]==="F")}
  for(i=0;i<N;i++)out.push({s:s[i],post:post(i),k:post(i)?(s[i-1]==="N"?"sleep":"nap"):"rest",m:0});
  var nights=wk.map(function(w){return s.slice(w*7,w*7+7).filter(function(x){return x==="N"}).length});
  var easy=mixed?nights.map(function(n){return n>=3}):[0,0,0,0];
  if(!easy.some(Boolean)||easy.filter(Boolean).length>2)easy=[false,false,false,true];
  var top=far,last=-9,up=0,info=[],begun=false;
  for(w=0;w<4;w++){
    var a=w*7,e=a+7,ez=!!easy[w],goal=week*(ez?.67:1+.05*up),best=-1,bs=-1;
    for(i=a;i<e;i++){
      if(s[i]!=="O"||post(i)||i-last<5)continue;
      var sc=(i+1<N&&s[i+1]==="O"?2:0)+(i>0&&s[i-1]==="O"&&!post(i-1)?1:0)+(i-last>=6?.5:0);
      if(sc>bs){bs=sc;best=i}
    }
    var L=0;
    if(best>=0){
      L=ez?far*.7:(begun?top*1.1:far);
      L=down(Math.min(L,goal*.5));if(!ez)begun=true;
      out[best].k="long";out[best].m=L;last=best;if(L>top)top=L;
    }
    if(!ez)up++;
    // the medium run: the day after the long run when that is a day off, or the next best free day
    var md=-1,mm=Math.min(down(goal*.25),L?down(L*.75):down(far*.75)),c=[];
    for(i=a;i<e;i++)if(s[i]==="O"&&!post(i)&&!out[i].m&&out[i].k==="rest")c.push(i);
    if(best>=0&&c.indexOf(best+1)>=0)md=best+1;
    else c.forEach(function(i){if(md<0&&Math.abs(i-last)>1)md=i});
    if(md>=0){out[md].k="medium";out[md].m=mm}
    // easy runs fill what is left, on the days with the most room, and one day a week stays free
    var left=goal-L-(md>=0?mm:0),cap=Math.max(2,Math.min(6,goal*.22,far)),slots=[];
    for(i=a;i<e;i++){
      if(out[i].m)continue;
      var near=(i>0&&out[i-1].k==="long")||(i+1<N&&out[i+1].k==="long"),v=-1,mx=cap;
      if(s[i]==="D"||s[i]==="E")v=near?2:4;
      else if(s[i]==="T"){v=near?1:3;mx=Math.min(cap,3)}
      else if(s[i]==="N"){v=(i===0||s[i-1]!=="N")?(near?2:4):1;if(v===1)mx=Math.min(cap,2)}
      else if(s[i]==="O"&&!post(i))v=near?2:5;
      else if(s[i]==="O"&&s[i-1]==="F"){v=near?1.5:3;mx=Math.min(cap,3)}
      if(v>0)slots.push([v,i,mx]);
    }
    slots.sort(function(x,y){return y[0]-x[0]||x[1]-y[1]});
    var room=(goal<=16?3:goal<=26?4:goal<=36?5:6)-(best>=0?1:0)-(md>=0?1:0);
    // spread: skip a day that would make three days of running in a row while another is free
    var pick=[];while(slots.length&&pick.length<room&&left>=1.5){
      var j=0,q;for(q=0;q<slots.length;q++){var d=slots[q][1];if(!((d>0&&out[d-1].m)&&(d>1&&out[d-2].m))&&!((d>0&&out[d-1].m)&&(d+1<N&&out[d+1].m))){j=q;break}}
      var z=slots.splice(j,1)[0],m=down(Math.min(z[2],left));out[z[1]].k="easy";out[z[1]].m=m;left-=m;pick.push(z[1]);
    }
    info.push({easy:ez,why:ez?(mixed&&nights[w]>=3?"nights":"easy"):"",long:best>=0,goal:goal,sum:r1(out.slice(a,e).reduce(function(t,x){return t+x.m},0))});
  }
  return{days:out,weeks:info};
}
function how(d,i,all){
  var s=d.s,nx=i+1<N?all[i+1].s:"";
  if(d.k==="long")return "Long run, easy enough to talk. Do it after a full sleep. Take food and water if it's over 90 minutes."+(nx==="N"?" You're back on nights tomorrow, so finish early today and nap tomorrow afternoon.":nx==="F"?" You're on for 24 hours tomorrow, so start early and eat well after.":"");
  if(d.k==="medium")return "Easy, on legs that are a little tired. If you slept badly, cut it in half.";
  if(d.k==="sleep")return "You came off a night shift. Go to bed when you get home. A walk later in the day is plenty.";
  if(d.k==="nap")return "You came off a 24-hour shift. If calls kept you up, sleep and skip the run. No run today either way.";
  if(d.k==="easy"){
    if(s==="N")return "Run before your shift, after you've slept. Leave time to shower, eat and drive without rushing.";
    if(s==="D")return "Run after work, and keep it slow. Moving it to before work only makes sense if you still get your full sleep.";
    if(s==="E")return "Run late in the morning, after a full sleep and before work.";
    if(s==="T")return "Run or walk where you've parked for your 10 hours off, before you sleep. A lit truck stop loop is fine. Bad place to run? Skip it.";
    if(d.post)return "Only if the night was quiet and you've had a nap. If calls kept you up, sleep instead.";
    return "Easy and short. Add a few gentle hills if you feel rested.";
  }
  if(s==="F")return "No run on a 24. You need what you have for the calls.";
  if(s==="N")return "No run. Sleep as long as you can, and nap before you go in.";
  if(s==="T")return "No run. Walk 10 minutes on your 30-minute break.";
  return "Rest. That's part of the plan.";
}
var CORE={PRE:PRE,NAME:NAME,N:N,shifts:shifts,plan:plan,how:how};
if(typeof module!=="undefined"&&module.exports){module.exports=CORE;return}

/* ---- page ---- */
var $=function(i){return document.getElementById(i)},q=new URLSearchParams(location.search),KEY="shiftplan",sent={},sel=null,P;
var MIL=[[10,"10"],[15,"15"],[20,"20"],[25,"25"],[30,"30"],[40,"40"]],LON=[[3,"3"],[5,"5"],[8,"8"],[10,"10"],[13,"13"],[16,"16"],[20,"20"]],D3=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function ev(n,l){try{if(window.axEv)axEv(n,l)}catch(_){}}
function once(n,l){if(!sent[n]){sent[n]=1;ev(n,l)}}
function iso(d){return d.toISOString().slice(0,10)}
function addD(t,n){var d=new Date(t+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d}
function f(d,o){return d.toLocaleDateString("en-US",Object.assign({timeZone:"UTC"},o))}
function mi(n){return n+(n===1?" mile":" miles")}
var now=/^\d{4}-\d\d-\d\d$/.test(q.get("today")||"")?new Date(q.get("today")+"T12:00:00"):new Date(),today=iso(new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate(),12)));
var S={p:"n3",t:today,w:20,l:8,o:{}};
function pack(){var o="",k;for(k in S.o)o+=(o?"_":"")+k+S.o[k];return[S.p,S.t,S.w,S.l,o].join("~")}
function unpack(x){var p=String(x).split("~"),r={o:{}};if(p.length<4||!PRE[p[0]]||!/^20\d\d-\d\d-\d\d$/.test(p[1])||isNaN(Date.parse(p[1])))return null;r.p=p[0];r.t=p[1];r.w=MIL.some(function(m){return m[0]===+p[2]})?+p[2]:20;r.l=LON.some(function(m){return m[0]===+p[3]})?+p[3]:8;(p[4]||"").split("_").forEach(function(k){var m=/^(\d\d?)([ODENFT])$/.exec(k);if(m&&+m[1]<N)r.o[+m[1]]=m[2]});return r}
function save(){try{localStorage.setItem(KEY,pack())}catch(_){}}
function load(){var m=/#s=([^&]+)/.exec(location.hash),a=null;if(m){a=unpack(decodeURIComponent(m[1]));try{history.replaceState(null,"",location.pathname+location.search)}catch(_){}}
  if(!a)try{a=unpack(localStorage.getItem(KEY)||"")}catch(_){}if(a)S=a;if(a&&m)save()} // a plan opened from its link stays on this phone
function link(){return location.origin+"/races/shift-work-running-plan/#s="+pack()}
function seg(id,opts,get,set){var el=$(id);el.textContent="";opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o[1];b.setAttribute("aria-pressed",String(get()===o[0]));b.onclick=function(){set(o[0]);sel=null;once("plan_shift_start",id+":"+o[1]);save();draw();var x=$(id).querySelector('[aria-pressed=true]');if(x)x.focus({preventScroll:true})};el.appendChild(b)})}
var LAB={long:"Long",medium:"Medium",easy:"Easy",rest:"Rest",sleep:"Sleep",nap:"Rest"},SH={O:"Off",D:"Days",E:"Eves",N:"Nights",F:"24 hr",T:"Road"};
function draw(){
  seg("pre",Object.keys(PRE).map(function(k){return[k,PRE[k].t]}),function(){return S.p},function(v){S.p=v;S.o={}});
  seg("wk",MIL,function(){return S.w},function(v){S.w=v});seg("lg",LON,function(){return S.l},function(v){S.l=v});
  $("start").value=S.t;
  P=plan(shifts(S.p,S.o),S.w,S.l);
  var longs=P.days.map(function(d,i){return[d,i]}).filter(function(x){return x[0].k==="long"}),box=$("weeks");box.textContent="";
  var warn=$("verdict"),big=S.l>S.w*.5,miss=P.weeks.map(function(w,i){return w.long?0:i+1}).filter(Boolean);
  warn.textContent=big?"Your longest run is more than half of a normal week. The plan keeps the long run at about half your week until the other days catch up.":miss.length?"Week "+miss.join(" and ")+" has no day off that follows a real sleep, so it has no long run. That's fine. One week without a long run costs you very little.":"Every long run lands on a day off, after a full sleep.";
  $("sum").textContent=longs.length?"Your first long run is "+f(addD(S.t,longs[0][1]),{weekday:"long",month:"long",day:"numeric"})+": "+mi(longs[0][0].m)+".":"There is no day off here with a real sleep before it. Tap a day below to change your shift.";
  P.weeks.forEach(function(w,wi){
    var h=document.createElement("div");h.className="wkh";h.innerHTML="<b>Week "+(wi+1)+"</b><span>about "+mi(Math.round(w.sum))+(w.easy?(w.why==="nights"?", easier because you're on nights":", easier on purpose"):"")+"</span>";box.appendChild(h);
    var c=document.createElement("div");c.className="cal";
    for(var i=wi*7;i<wi*7+7;i++)(function(i){var d=P.days[i],dt=addD(S.t,i),b=document.createElement("button");b.type="button";b.className="d "+d.k+(sel===i?" sel":"");
      b.innerHTML="<small>"+D3[dt.getUTCDay()]+" <span>"+dt.getUTCDate()+"</span></small><i class='s"+d.s+"'>"+SH[d.s]+"</i><b>"+(d.m||LAB[d.k])+"</b>";
      b.setAttribute("aria-label",f(dt,{weekday:"long",month:"long",day:"numeric"})+". "+NAME[d.s]+". "+(d.m?LAB[d.k]+" run, "+mi(d.m):LAB[d.k])+". Open");b.setAttribute("aria-expanded",String(sel===i));b.dataset.i=i;
      b.onclick=function(){sel=sel===i?null:i;once("plan_shift_start","day");draw();var x=box.querySelector('[data-i="'+i+'"]');if(x)x.focus({preventScroll:true})};c.appendChild(b)})(i);
    box.appendChild(c);
    if(sel!==null&&Math.floor(sel/7)===wi)box.appendChild(edit(sel));
  });
  // the sheet for the fridge
  $("pcal").innerHTML=P.days.map(function(d,i){var dt=addD(S.t,i);return'<div class="pd"><small>'+f(dt,{weekday:"short",month:"short",day:"numeric"})+"</small><div>"+NAME[d.s]+"</div><b>"+(d.m?LAB[d.k]+" "+d.m:LAB[d.k])+"</b></div>"}).join("");
}
function edit(i){
  var d=P.days[i],dt=addD(S.t,i),e=document.createElement("div");e.className="ed";
  var h=document.createElement("p");h.className="eh";h.textContent=f(dt,{weekday:"long",month:"long",day:"numeric"})+": "+(d.m?LAB[d.k].toLowerCase()+" run, "+mi(d.m):d.k==="sleep"?"sleep":"rest");e.appendChild(h);
  var p=document.createElement("p");p.textContent=how(d,i,P.days);e.appendChild(p);
  var l=document.createElement("p");l.className="el";l.textContent="Swapped a shift? Change this day:";e.appendChild(l);
  var g=document.createElement("div");g.className="seg";["O","D","E","N","F","T"].forEach(function(k){var b=document.createElement("button");b.type="button";b.textContent=NAME[k];b.setAttribute("aria-pressed",String(d.s===k));b.onclick=function(){S.o[i]=k;save();ev("plan_shift_swap",k);draw();var x=$("weeks").querySelector('[data-i="'+i+'"]');if(x)x.focus({preventScroll:true})};g.appendChild(b)});e.appendChild(g);return e}
function ics(){
  var L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//100 Mile Supply//Shift plan//EN","CALSCALE:GREGORIAN"],esc=function(t){return t.replace(/([,;\\])/g,"\\$1")},st=new Date().toISOString().replace(/[-:]|\.\d+/g,"");
  P.days.forEach(function(d,i){if(!d.m)return;var a=iso(addD(S.t,i)).replace(/-/g,""),b=iso(addD(S.t,i+1)).replace(/-/g,"");L.push("BEGIN:VEVENT","UID:shift-"+a+"-"+S.p+"@100milesupply.com","DTSTAMP:"+st,"DTSTART;VALUE=DATE:"+a,"DTEND;VALUE=DATE:"+b,"SUMMARY:"+esc(LAB[d.k]+" run, "+mi(d.m)),"DESCRIPTION:"+esc(how(d,i,P.days)),"TRANSP:TRANSPARENT","END:VEVENT")});
  L.push("END:VCALENDAR");
  return L.map(function(x){var o="";while(x.length>72){o+=x.slice(0,72)+"\r\n ";x=x.slice(72)}return o+x}).join("\r\n")+"\r\n"}
function note(t){var m=$("lmsg");m.textContent=t;m.className="msg ok";m.hidden=false}
load();draw();
$("start").addEventListener("change",function(){if(!this.value||isNaN(Date.parse(this.value)))return;S.t=this.value;sel=null;once("plan_shift_start","start");save();draw()});
$("cal").onclick=function(){ev("plan_shift_save","calendar");var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([ics()],{type:"text/calendar"}));a.download="shift-running-plan.ics";document.body.appendChild(a);a.click();a.remove();note("Your calendar file is downloading. Open it to add the runs. Nothing happening inside Instagram or Facebook? Copy your link and open it in your normal browser.")};
$("print").onclick=function(){ev("plan_shift_save","print");window.print()};
$("mylink").onclick=function(){ev("plan_shift_save","link");var t=link(),g=function(){window.prompt("Copy this link:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){note("Copied. The link holds your shifts and your miles.")},g);else g()};
})(typeof window!=="undefined"?window:globalThis);
