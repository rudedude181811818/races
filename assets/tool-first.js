/* Couch to half marathon: walk/run weeks with real dates, ticks, repeat a week, calendar, print. The week table W is also in races-cal (?route=first) and in the page's own table: change all three together. (builder Dec 25 2026) */
(function(){
"use strict";
var $=function(i){return document.getElementById(i)},q=new URLSearchParams(location.search),sent={};
var now=/^\d{4}-\d\d-\d\d$/.test(q.get("today")||"")?new Date(q.get("today")+"T12:00:00"):new Date();
var MON=["January","February","March","April","May","June","July","August","September","October","November","December"],DOW=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
var PATH="/races/couch-to-half-marathon/",KEY="first-half";
/* one row a week: run minutes, walk minutes, times on run 1, times on run 2, long day (w = minutes of walking, x = times, m = miles) */
var W=[0,[1,2,7,7,"w30"],[1,1,10,10,"w35"],[2,2,5,6,"w40"],[2,1,6,6,"w30"],[3,2,5,5,"x6"],[4,2,4,4,"x6"],[5,2,4,4,"x6"],[5,1,4,4,"x5"],[8,2,3,3,"m3"],[8,1,3,3,"m3.5"],[10,1,2,3,"m4"],[10,1,2,2,"m3"],[10,1,3,3,"m5"],[10,1,3,3,"m6"],[10,1,3,4,"m7"],[10,1,3,3,"m5"],[10,1,3,4,"m8"],[10,1,3,4,"m8"],[10,1,4,4,"m9"],[10,1,3,3,"m6"],[10,1,4,4,"m9"],[10,1,3,4,"m10"],[10,1,3,3,"m6"],[10,1,3,2,"m13.1"]];
var GOAL={5:{end:9,mi:3.1,n:"5K"},10:{end:14,mi:6.2,n:"10K"},13:{end:24,mi:13.1,n:"half marathon"}},FROM=[1,5,9],EASY={4:1,8:1,12:1,16:1,20:1,23:1};
var DAY=864e5,TODAY=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
function iso(t){return new Date(t).toISOString().slice(0,10)}
function wd(t){return new Date(t).getUTCDay()}
function monOn(t){return t+((8-(wd(t)||7))%7)*DAY} // that Monday, or the next one
function monOf(t){return t-((wd(t)||7)-1)*DAY}
function first(){var t=monOn(TODAY),y=new Date(TODAY).getUTCFullYear(),m=new Date(TODAY).getUTCMonth(),d=new Date(TODAY).getUTCDate();return m===11&&d>=20?monOn(Date.UTC(y+1,0,2)):t} // in the last days of December most people mean January
var S={v:0,g:13,d:[2,4,6],l:6,s:first(),r:0,x:[],k:{}}; // from where, goal, days (0 = Sunday), long day, first Monday, race day, repeated weeks, done "slot.session"
function ev(n,l){try{if(window.axEv)axEv(n,l)}catch(_){}}
function once(n,l){if(!sent[n]){sent[n]=1;ev(n,l)}}
function short(t){var x=new Date(t);return MON[x.getUTCMonth()].slice(0,3)+" "+x.getUTCDate()}
function full(t){return DOW[wd(t)]+", "+MON[new Date(t).getUTCMonth()]+" "+new Date(t).getUTCDate()}
function pos(d){return d||7} // Sunday is the last day of the week
function order(){return S.d.slice().sort(function(a,b){return pos(a)-pos(b)})}

/* ---- the plan ---- */
function seq(){var a=[],i;for(i=FROM[S.v];i<=GOAL[S.g].end;i++){a.push(i);for(var j=0;j<S.x.length;j++)if(S.x[j]===i)a.push(i)}return a}
function need(v,g){return GOAL[g].end-FROM[v]+1}
function start(){return S.r?monOf(S.r)-(seq().length-1)*7*DAY:S.s}
/* the first Monday a plan can still start on: this week only while its first run is not over */
var okd={};
function early(){var m=monOf(TODAY);return m+(pos(order()[0])-1)*DAY<TODAY?m+7*DAY:m}
function fits(){return!S.r||start()>=early()||S.s===start()||!!okd[start()]} // S.s keeps the start of a plan that did fit when it was made
function times(r,w,n){return n+" times: run "+r+" min, walk "+w+" min"}
function mins(r,w,n){return(r+w)*n}
function longOf(w){var x=W[w],n=+x[4].slice(1);return x[4][0]==="w"?{t:"Walk briskly for "+n+" minutes",s:n+" min walk",min:n}:x[4][0]==="x"?{t:times(x[0],x[1],n),s:mins(x[0],x[1],n)+" min",min:mins(x[0],x[1],n)}:{t:n+" miles: run "+x[0]+" min, walk "+x[1]+" min, all the way",s:n+" miles",mi:n}}
function sessions(i){ // slot i of the plan, sorted by day
  var w=seq()[i],x=W[w],mon=start()+i*7*DAY,last=i===seq().length-1,G=GOAL[S.g],o=order(),n=0,out=[],race=last?(S.r||mon+(pos(S.l)-1)*DAY):0;
  o.forEach(function(d){var t=mon+(pos(d)-1)*DAY,p;if(d===S.l)p=last?null:Object.assign({kind:"long"},longOf(w));else{n++;p=n<3?{kind:"run",t:times(x[0],x[1],x[1+n]),s:mins(x[0],x[1],x[1+n])+" min",min:mins(x[0],x[1],x[1+n])}:{kind:"walk",t:"Easy walk, 30 minutes",s:"30 min walk",min:30}}
    if(p&&!(last&&t>=race-DAY)){p.at=t;p.id=i+"."+(p.kind==="long"?3:n-1);out.push(p)}});
  if(last)out.push({kind:"race",t:(S.r?"Race day: ":"Your ")+G.n+", "+G.mi+" miles",s:G.mi+" miles",mi:G.mi,at:race,id:i+".9"});
  return out}
function slot(){return Math.floor((monOf(TODAY)-start())/7/DAY)}
function done(){var c=0;seq().forEach(function(_,i){sessions(i).forEach(function(p){if(S.k[p.id])c++})});return c}

/* ---- keep it: this browser, or the link the runner sends to themselves ---- */
function pack(bare){return[iso(S.s).replace(/-/g,""),S.v,S.g,order().join(""),S.l,S.r?iso(S.r).replace(/-/g,""):0,S.x.join("-")||0,bare?0:Object.keys(S.k).join("-")||0].join("~")}
function ymd(s){var t=/^20\d{6}$/.test(s)?Date.parse(s.replace(/(....)(..)(..)/,"$1-$2-$3")+"T00:00:00Z"):NaN;return isFinite(t)&&iso(t).replace(/-/g,"")===s?t:0}
function unpack(t){var p=String(t).split("~"),s=ymd(p[0]),d=[],r;if(p.length!==8||!s||!FROM[+p[1]]||!GOAL[+p[2]])return null;
  String(p[3]).split("").forEach(function(c){if(/[0-6]/.test(c)&&d.indexOf(+c)<0)d.push(+c)});if(d.length<3||d.length>4||d.indexOf(+p[4])<0||p[4]==="")return null;
  r={v:+p[1],g:+p[2],d:d,l:+p[4],s:monOf(s),r:ymd(p[5]),x:[],k:{}};if(r.v===2&&r.g===5)r.g=10;
  p[6].split("-").forEach(function(w){w=+w;if(w>=FROM[r.v]&&w<GOAL[r.g].end&&r.x.length<20)r.x.push(w)});if(r.r)r.x=[];
  p[7].split("-").forEach(function(z){if(/^\d{1,2}\.\d$/.test(z))r.k[z]=1});return r}
function save(){try{localStorage.setItem(KEY,pack())}catch(_){}}
function load(){var a=null,b=null,m=/#t=([^&]+)/.exec(location.hash);try{a=unpack(localStorage.getItem(KEY)||"")}catch(_){}try{if(m)b=unpack(decodeURIComponent(m[1]))}catch(_){}
  if(m)try{history.replaceState(null,"",location.pathname+location.search)}catch(_){}
  if(a&&b&&same(a,b)){for(var k in b.k)a.k[k]=1;S=a}else if(b||a)S=b||a;if(b)save();return!!(a||b)}
function same(a,b){return a.v===b.v&&a.g===b.g&&a.l===b.l&&a.d.slice().sort().join()===b.d.slice().sort().join()&&(a.r?a.r===b.r:!b.r&&a.s===b.s)&&a.x.join()===b.x.join()}
function myLink(){return location.origin+PATH+"#t="+pack()}

/* ---- words ---- */
function a(n){return n===1?"1 week":n+" weeks"}
function verdict(){
  var n=seq().length,G=GOAL[S.g],end=sessions(n-1).slice(-1)[0].at,w0=Math.round((monOf(S.r)-early())/7/DAY)+1;
  if(S.r&&S.r<TODAY&&!Object.keys(S.k).length)return"That race day is over. Pick one that is still to come.";
  if(!fits()){var wk=Math.round((S.r-TODAY)/7/DAY),o=[5,10].filter(function(g){return g<S.g&&!(S.v===2&&g===5)&&need(S.v,g)<=w0}).pop(),e=early()+(n*7-1)*DAY;
    return"From where you are, a "+G.n+" takes "+a(n)+", and your race is "+(wk>1?wk+" weeks":wk===1?"a week":"days")+" away. "+(o?"A "+GOAL[o].n+" fits: that takes "+a(need(S.v,o))+". ":"")+"For a "+G.n+", look for a race on or after "+full(e)+"."}
  if(S.r&&start()>monOf(TODAY)+7*DAY)return"Your "+a(n)+" start on "+full(start())+". Until then, "+(S.v===2?"keep running what you run now.":S.v===1?"jog and walk for 20 minutes, three times a week.":"walk 30 minutes three times a week, so week 1 feels easy.");
  return a(n)+", from "+full(start())+" to "+full(end)+(S.r?", your race day.":". That's when you cover the "+G.n+" distance.")}
/* the plan waits for a Monday, the visitor may want to go today: the first run of the week they start with (job 1283) */
var NUM={3:"three",5:"five",7:"seven"};
function today(){var x=W[FROM[S.v]],t=start();
  if(t<=TODAY||t>TODAY+14*DAY||sessions(0)[0].at<=TODAY+DAY||S.r&&t>monOf(TODAY)+7*DAY)return""; // week 1 has begun, is far away, the first run is tomorrow, or the line above already says what to do until then
  return"Do the first run now: walk 5 minutes, then run "+x[0]+(x[0]===1?" minute":" minutes")+" and walk "+x[1]+", "+NUM[x[2]]+" times, then walk 5 minutes. Rest the day after. Your plan still starts on "+full(t)+"."}
function gap(){var o=order(),i,c=0;for(i=0;i<o.length;i++)if((pos(o[(i+1)%o.length])-pos(o[i])+7)%7===1)c++;return o.length===3&&c>0}

/* ---- drawing ---- */
function seg(id,opts,get,set){var el=$(id);el.textContent="";opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o[1];if(o[2])b.setAttribute("aria-label",o[2]);b.setAttribute("aria-pressed",String(get(o[0])));b.onclick=function(){set(o[0]);once("plan_first_start",id);if(S.s)save();draw();var n=[].filter.call($(id).children,function(c){return c.textContent===o[1]&&(!o[2]||c.getAttribute("aria-label")===o[2])})[0];if(n)n.focus({preventScroll:true})};el.appendChild(b)})}
var see=null,LET=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],WEEK=[1,2,3,4,5,6,0];
function reset(){S.k={};S.x=[];see=null}
function draw(){
  seg("from",[[0,"I don't run yet"],[1,"I can jog 3 to 5 minutes"],[2,"I can run 2 miles"]],function(v){return S.v===v},function(v){if(S.v===v)return;S.v=v;if(v===2&&S.g===5)S.g=10;reset()});
  seg("goal",(S.v===2?[10,13]:[5,10,13]).map(function(g){return[g,g===13?"Half marathon":GOAL[g].n]}),function(v){return S.g===v},function(v){if(S.g===v)return;S.g=v;S.x=[];see=null});
  seg("days",WEEK.map(function(d){return[d,LET[d],DOW[d]]}),function(d){return S.d.indexOf(d)>=0},function(d){var i=S.d.indexOf(d),m=$("dmsg");m.hidden=true;
    if(i>=0){if(S.d.length===3){m.textContent="Three days is the least. Add the new day first, then take this one out.";m.hidden=false;return}S.d.splice(i,1);if(S.l===d)S.l=order().pop()}
    else{if(S.d.length===4){m.textContent="Four days is the most. Rest is when your legs get used to it.";m.hidden=false;return}S.d.push(d)}});
  seg("long",order().map(function(d){return[d,DOW[d]]}),function(d){return S.l===d},function(d){S.l=d});
  seg("mode",[[0,"Start on a day"],[1,"I have a race"]],function(v){return!!v===(S.r>0||mode)},function(v){if(v){mode=true;S.x=[]}else{mode=false;if((!S.s||S.r)&&!Object.keys(S.k).length)S.s=first();S.r=0}see=null});
  $("sd").hidden=S.r>0||mode;$("rd").hidden=!(S.r>0||mode);if(document.activeElement!==$("sdate"))$("sdate").value=S.s?iso(S.s):"";if(document.activeElement!==$("rdate"))$("rdate").value=S.r?iso(S.r):"";
  $("close").hidden=!gap();$("four").hidden=S.d.length!==4;
  var wait=mode&&!S.r,ok=fits()&&!wait&&!(S.r&&S.r<TODAY&&!Object.keys(S.k).length);$("verdict").textContent=wait?"Pick your race day and the weeks count back from it.":verdict();$("plan").hidden=$("table").hidden=!ok;var go=ok?today():"";$("gotoday").hidden=!go;$("gonow").textContent=go;
  if(ok&&S.r){okd[start()]=1;if(S.s!==start()){S.s=start();save()}}if(ok){week();rows();cal();paper()}}
var mode=false;
function week(){
  var q0=seq(),n=q0.length,cur=slot(),i=see==null?Math.min(n-1,Math.max(0,cur)):Math.min(n-1,Math.max(0,see)),w=q0[i],ss=sessions(i),mon=start()+i*7*DAY,ul=$("wk"),c=done(),all=0;see=i;q0.forEach(function(_,j){all+=sessions(j).length});
  $("wt").textContent="Week "+(i+1)+" of "+n;$("ws").textContent=short(mon)+" to "+short(mon+6*DAY)+(i===cur?", this week":"")+". "+(i===n-1?"The last one. Short runs, then the day you trained for.":EASY[w]?"An easier week on purpose. Your legs catch up now.":w<5?"Go slower than you think. You should be able to talk.":w===9?"From here the long day counts miles. Slow is right.":"Slow enough to talk, on every run.");
  ul.textContent="";ss.forEach(function(p){var li=document.createElement("li"),b=document.createElement("button"),t=document.createElement("div"),h=document.createElement("b"),s=document.createElement("span");b.type="button";b.className="tk";b.setAttribute("aria-pressed",String(!!S.k[p.id]));b.setAttribute("aria-label",(S.k[p.id]?"Done: ":"Mark as done: ")+DOW[wd(p.at)]);b.textContent=S.k[p.id]?"\u2713":"";
    b.onclick=function(){if(S.k[p.id])delete S.k[p.id];else{S.k[p.id]=1;ev("plan_first_log",p.kind);if(p.kind==="race")ev("plan_first_done",String(S.g))}save();draw();var x=$("wk").querySelectorAll(".tk")[ss.indexOf(p)];if(x)x.focus({preventScroll:true})};
    h.textContent=p.t;s.textContent=DOW[wd(p.at)]+", "+short(p.at)+(p.min?". About "+(p.kind==="walk"||w<5&&p.kind==="long"?p.min:p.min+10)+" minutes"+(p.kind==="run"||p.kind==="long"&&w>4?" with a 5-minute walk before and after":""):"")+(p.kind==="long"&&n-1!==i?". Your long day":"")+".";t.appendChild(h);t.appendChild(s);li.className=S.k[p.id]?"ok":"";li.appendChild(b);li.appendChild(t);ul.appendChild(li)});
  $("barw").hidden=!c;$("bar").style.width=c/all*100+"%";$("cnt").textContent=c?c+" of "+all+" done.":"";$("prev").disabled=i===0;$("next").disabled=i===n-1;
  $("rep").hidden=S.r>0||i===n-1||S.x.length>19;$("rep").textContent="Too hard? Do week "+(i+1)+" again"}
$("prev").onclick=function(){see--;week()};$("next").onclick=function(){see++;week()};
$("rep").onclick=function(){var i=see,w=seq()[i],k={},z;for(z in S.k){var p=z.split(".");k[(+p[0]>i?+p[0]+1:+p[0])+"."+p[1]]=1}S.k=k;S.x.push(w);S.x.sort(function(a,b){return a-b});see=i+1;save();ev("plan_first_log","again");draw();$("wt").focus({preventScroll:true})};
function rows(){var q0=seq();$("rows").innerHTML=q0.map(function(w,i){var x=W[w],last=i===q0.length-1,L=last?{s:(S.g===13?"race":GOAL[S.g].n)+", "+GOAL[S.g].mi+" mi"}:longOf(w);return"<tr"+(i===slot()?' class="now"':"")+"><td>"+(i+1)+"</td><td class=num>"+short(start()+i*7*DAY)+"</td><td>"+x[0]+" / "+x[1]+"</td><td class=num>"+x[2]+"x, "+x[3]+"x</td><td>"+(last?"<b>"+L.s+"</b>":L.s)+(EASY[w]&&!last?" <small>easy</small>":"")+"</td></tr>"}).join("")}

/* ---- calendar: races-cal ?route=first writes the file from the link alone ---- */
var CAL="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-cal?route=first",UA=navigator.userAgent,DROID=/Android/i.test(UA),INAPP=/Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok/i.test(UA);
function icsUrl(){var i=Math.max(0,slot()),q0=seq();return CAL+"&s="+iso(start())+"&w="+q0.join("_")+"&g="+S.g+"&d="+order().join("")+"&l="+S.l+(S.r?"&r="+iso(S.r):"")+(i?"&i="+i:"")+"&t="+pack()}
function gcalUrl(){var i=Math.max(0,slot()),n=seq().length,mon=start()+i*7*DAY,o=order(),s=mon+(pos(o[0])-1)*DAY,c=function(t){return iso(t).replace(/-/g,"")},end=start()+(n*7-1)*DAY;return"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Run day: "+GOAL[S.g].n+" plan")+"&dates="+c(s)+"/"+c(s+DAY)+"&recur="+encodeURIComponent("RRULE:FREQ=WEEKLY;BYDAY="+o.map(function(d){return["SU","MO","TU","WE","TH","FR","SA"][d]}).join(",")+";UNTIL="+c(end))+"&details="+encodeURIComponent("Today's run and your ticks: "+location.origin+PATH+"?utm_source=calendar&utm_medium=google&utm_campaign=first13#t="+pack())}
function cal(){var on=slot()<seq().length,c=$("cal2"),g=$("gcal");c.hidden=$("calnote").hidden=!on;g.hidden=!on||INAPP&&!DROID;if(!on)return;c.href=DROID?gcalUrl():icsUrl();c.target=DROID?"_blank":"";g.href=DROID?icsUrl():gcalUrl();g.target=DROID?"":"_blank";g.textContent=DROID?"Or get the calendar file, with each run written out":"Use Google Calendar? Add your run days";
  $("calnote").style.color="";$("calnote").textContent=DROID?"A repeating entry on your run days, with a link to that day's run. No email needed.":"One entry for each run, with what to do that day. No email needed."}
function calTap(e){ev("plan_ics","first:"+(this.id==="gcal"?"2nd":"main")+(DROID?":android":"")+(INAPP?":inapp":""));
  if(INAPP&&!DROID){e.preventDefault();var n=$("calnote"),t=myLink(),f=function(){window.prompt("Copy this link and open it in Safari:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){n.textContent="This app's browser often can't open a calendar file. The link to your plan is copied: paste it in Safari and tap the button there.";n.style.color="#a9cf4b";n.scrollIntoView({block:"center",behavior:"smooth"})},f);else f()}}

/* ---- paper ---- */
function paper(){var q0=seq();$("ptitle").textContent=(S.g===13?"Half marathon":GOAL[S.g].n)+" in "+a(q0.length);$("pweeks").innerHTML="<tr><th>Week</th>"+sessions(0).map(function(p){return"<th>"+(p.kind==="long"?"Long day":p.kind==="walk"?"Walk":"Run")+"</th>"}).join("")+"</tr>"+q0.map(function(_,i){return"<tr><td><b>"+(i+1)+"</b> "+short(start()+i*7*DAY)+"</td>"+sessions(i).map(function(p){return"<td><i></i>"+DOW[wd(p.at)].slice(0,3)+": "+(p.kind==="run"?p.t.replace(" times: run ","x ").replace(" min, walk "," / ").replace(/ min$/,""):p.kind==="long"?p.s+(W[q0[i]][4][0]==="x"?" ("+W[q0[i]][0]+" / "+W[q0[i]][1]+")":""):p.kind==="race"?"<b>"+p.s+"</b>":p.s)+"</td>"}).join("")+"</tr>"}).join("")}

$("sdate").onchange=function(){var t=Date.parse(this.value+"T00:00:00Z");if(!isFinite(t))return;if(t<TODAY-366*DAY||t>TODAY+730*DAY)return;S.s=monOn(t);see=null;once("plan_first_start","date");save();draw();this.value=iso(S.s)};
$("rdate").onchange=function(){var t=Date.parse(this.value+"T00:00:00Z");if(!isFinite(t)||t>TODAY+1100*DAY)return;S.r=t;S.x=[];S.k={};S.s=0;see=null;once("plan_first_start","race");draw()};
$("pr").onclick=function(){ev("plan_first_print","weeks");window.print()};$("cal2").onclick=$("gcal").onclick=calTap;
if(DROID){$("appios").hidden=true;$("appdroid").hidden=false}
$("mylink").onclick=function(){var t=myLink(),m=$("lmsg"),f=function(){window.prompt("Copy this link:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){m.textContent="Copied. Send it to yourself, and open it on any phone or computer.";m.hidden=false},f);else f()};
var had=load();draw();if(had)$("back").hidden=false;front();
/* Somebody who comes back while the plan runs (or starts within 3 days) sees this week and its ticks first; the questions follow below. */
function front(){
  var me=$("plan"),set=$("from").closest("section"),h=document.querySelector(".tool .hero"),x;if(!had||!me||!set||me.hidden||start()>TODAY+3*DAY)return;
  set.parentNode.insertBefore(me,set);me.style.paddingTop="12px";x=me.querySelector(".wnav");if(x){$("rep").parentNode.insertBefore(x,$("rep"));x.style.marginTop="14px"}if(h){h.style.paddingBottom="0";x=h.querySelector(".lead");if(x)x.style.display="none";x=h.querySelector("h1");if(x)x.textContent="Couch to half marathon"}
  ev("plan_first_back",Object.keys(S.k).length?"ticks":"plan")}
document.addEventListener("visibilitychange",function(){if(!document.hidden&&!q.get("today")&&new Date().toDateString()!==now.toDateString())location.reload()});
window.FIRST={get S(){return S},set S(v){S=v},W:W,seq:seq,sessions:sessions,start:start,fits:fits,need:need,pack:pack,unpack:unpack,draw:draw,verdict:verdict,icsUrl:icsUrl,iso:iso,longOf:longOf};
})();
