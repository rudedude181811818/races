/* wire() and say(): the email form, from app.js of 100mile.ai-systems.cc */
(function(){
"use strict";
var API="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-club",TEST=/utm_source=aimax_check|[?&]test=1/.test(location.search)||/AIMaxSiteCheck/.test(navigator.userAgent);
function utm(){var o={},q=new URLSearchParams(location.search);try{o=JSON.parse(sessionStorage.getItem("ax_utm")||"null")||{}}catch(_){o={}}["utm_source","utm_medium","utm_campaign","utm_content"].forEach(function(k){if(q.get(k))o[k]=q.get(k).slice(0,80)});if(document.referrer&&!o.ref)o.ref=document.referrer.slice(0,120);return o}
window.say=function(el,t,ok){el.textContent=t;el.className="msg "+(ok?"ok":"err");el.hidden=false};
window.wire=function(form,route,collect,done){
  form.addEventListener("submit",function(e){e.preventDefault();var b=form.querySelector("button[type=submit]"),m=form.querySelector(".msg"),t=b.textContent;b.disabled=true;b.textContent="Sending...";m.hidden=true;
    var body=collect();body.company=form.company.value;body.utm=utm();if(TEST)body.test=true;
    fetch(API+"?route="+route,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){if(!r.ok||j.error)throw new Error(j.error||"That didn't go through. Please try again.");return j})}).then(function(j){try{if(window.axEv)axEv("signup",(TEST?"test:":"")+route+(form.dataset.pos?":"+form.dataset.pos:""))}catch(_){}done(j,form)}).catch(function(x){say(m,x.message==="Failed to fetch"?"We couldn't reach the server. Check your connection and try again.":x.message)}).finally(function(){b.disabled=false;b.textContent=t})})};
})();
/* 100 miles in January: plan, log and share card. Needs app.js (wire, say). Rules of thumb are explained on the page; change both together. (builder Dec 23 2026) */
(function(){
"use strict";
var $=function(i){return document.getElementById(i)},q=new URLSearchParams(location.search),sent={};
var now=/^\d{4}-\d\d-\d\d$/.test(q.get("today")||"")?new Date(q.get("today")+"T12:00:00"):new Date();
var Y=now.getMonth()<2?now.getFullYear():now.getFullYear()+1; // February still shows the January that just ended
var TODAY=Math.round((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(Y,0,1))/864e5)+1; // 1..31 in January, 0 or less before it
var DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],KEY="jan100-"+Y;
var APP="https://apps.apple.com/us/app/100-mile-coach/id6773119878?pt=128939698&ct=jan100&mt=8";
var S={g:100,b:null,d:[1,0,1,1,1,0,1],o:{},l:{},c:0,p:{}}; // p: miles set by hand for a day ahead (Dec 28 2026) | goal, normal week, running days Sun..Sat, day switched by hand, miles logged, race course to follow
function ev(n,l){try{if(window.axEv)axEv(n,l)}catch(_){}}
function once(n,l){if(!sent[n]){sent[n]=1;ev(n,l)}}
function dow(n){return new Date(Y,0,n).getDay()}
function fmt(n){return String(Math.round(n*10)/10)}
function mi(n){return fmt(n)+(Math.round(n*10)/10===1?" mile":" miles")}
function runs(n){return S.o[n]!=null?!!S.o[n]:!!S.d[dow(n)]}
function done(){var t=0;for(var k in S.l)t+=S.l[k];return Math.round(t*10)/10}
/* Starting after January 1 (Dec 27 2026): the month counts from the first logged day, or from today while nothing is logged. */
function day1(){var a=Object.keys(S.l).map(Number);return a.length?Math.min.apply(null,a):Math.min(31,Math.max(1,TODAY))}
function late(){return TODAY>1&&TODAY<=31&&!Object.keys(S.l).length}

/* ---- the plan: what's left, spread over the running days left, a little more each week, with one longer day a week ---- */
function longDow(){var c=S.d.filter(Boolean).length;if(c<3)return -1;if(S.d[6])return 6;if(S.d[0])return 0;return S.d.lastIndexOf(1)}
function plan(){
  var out={},from=Math.max(1,TODAY),left=S.g-done(),days=[],ld=longDow(),n;
  for(n=from;n<=31;n++)if(S.l[n]==null&&runs(n))days.push(n);
  if(left<=0||!days.length)return{m:out,left:Math.max(0,left),n:days.length,f:{}};
  if(left/(32-from)>(late()?6:10))return{m:out,left:left,n:days.length,much:true,f:{}};
  /* Days set by hand stay as they are and the month still adds up to the goal: every other running day keeps half a mile or more and at most 30.
     No longer possible (goal changed, more logged, days off)? Then the last ones set go back to the plan. */
  var all=days.length,left0=left,f={},hand=days.filter(function(n){return S.p[n]!=null}),sum0=function(){return hand.reduce(function(a,n){return a+S.p[n]},0)},fits=function(){var F=all-hand.length,R=left0-sum0();return F>0&&R>=F*.5-.001&&R/F<=30};
  while(hand.length&&!fits())hand.pop();
  hand.forEach(function(n){f[n]=out[n]=S.p[n]});left=Math.round((left0-sum0())*10)/10;days=days.filter(function(n){return f[n]==null});
  var off=(dow(1)+6)%7,w=days.map(function(n){return(.9+.06*Math.floor((n-1+off)/7))*(dow(n)===ld?1.6:1)}),sum=w.reduce(function(a,b){return a+b},0);
  var u=left>=days.length*.5?.5:.1,tot=0;
  days.forEach(function(n,i){out[n]=Math.max(u,Math.round(left*w[i]/sum/u)*u);tot+=out[n]});
  // rounding: hand the difference out in small steps, the later days first
  var diff=Math.round((left-tot)*10)/10,i=days.length-1,guard=0;
  while(Math.abs(diff)>=.05&&guard++<400){var step=Math.min(u,Math.abs(diff))*(diff>0?1:-1),d=days[i];if(out[d]+step>0){out[d]=Math.round((out[d]+step)*10)/10;diff=Math.round((diff-step)*10)/10}i=i?i-1:days.length-1}
  return{m:out,left:left0,n:all,f:f}
}

/* ---- keep it: this browser, or the link the runner sends to themselves (Instagram's browser forgets) ---- */
function pack(){var l=[],o=[],h=[],k;for(k in S.l)l.push(k+"-"+S.l[k]);for(k in S.o)o.push(k+"-"+(S.o[k]?1:0));for(k in S.p)if(+k>=TODAY&&S.l[k]==null)h.push(k+"-"+S.p[k]);return[S.g,S.b==null?"x":S.b,S.d.join(""),l.join("_"),o.join("_"),S.c||0].concat(h.length?[h.join("_")]:[]).join("~")}
function unpack(t){var p=String(t).split("~"),r={l:{},o:{},c:0,p:{}};if(p.length<4||!/^[01]{7}$/.test(p[2]))return null;
  r.g=[50,62,100,150].indexOf(+p[0])<0?100:+p[0];r.b=p[1]==="x"||isNaN(+p[1])?null:+p[1];r.d=p[2].split("").map(Number);
  (p[3]||"").split("_").forEach(function(x){var a=x.split("-"),n=+a[0],m=+a[1];if(n>=1&&n<=31&&m>=0&&m<=150)r.l[n]=m});
  (p[4]||"").split("_").forEach(function(x){var a=x.split("-"),n=+a[0];if(n>=1&&n<=31&&a[1])r.o[n]=+a[1]});(p[6]||"").split("_").forEach(function(x){var a=x.split("-"),n=+a[0],m=Math.round(a[1]*10)/10;if(n>=1&&n<=31&&m>=.5&&m<=50)r.p[n]=m});r.c=RACE[+p[5]]?+p[5]:0;return r}
function save(){try{localStorage.setItem(KEY,pack())}catch(_){}try{document.dispatchEvent(new CustomEvent("jan:save"))}catch(_){}} // tool-friends.js listens
function load(){var a=null,b=null,m;try{a=unpack(localStorage.getItem(KEY)||"")}catch(_){}
  m=/#t=([^&]+)/.exec(location.hash);if(m){b=unpack(decodeURIComponent(m[1]));var kk=/&k=([A-Za-z0-9.]+)/.exec(location.hash);if(kk)window.JANK=kk[1].split(".").filter(function(x){return x.length===32}).slice(0,3);try{history.replaceState(null,"",location.pathname+location.search)}catch(_){}}
  // a phone with no miles of its own takes the whole plan from the link; one that has miles keeps its plan and adds the days it lacks. Then keep it, or it is gone on the next visit.
  if(a&&b&&Object.keys(a.l).length){for(var k in b.l)if(a.l[k]==null)a.l[k]=b.l[k];S=a}else if(a||b)S=b||a;if(b)save();return!!(a||b)}
/* A phone keeps this tab open for days: on a new day start again with that day, and take over miles logged in another tab. */
function sync(){
  if(!q.get("today")&&new Date().toDateString()!==now.toDateString()){location.reload();return}
  var t=null;try{t=localStorage.getItem(KEY)}catch(_){}if(!t||t===pack())return;t=unpack(t);if(t){S=t;sel=null;draw()}}
function mySpot(){return window.JAN&&JAN.spot?JAN.spot():""} // my place in a crew (tool-friends.js)
function myLink(){return location.origin+"/races/100-miles-in-january/#t="+pack()+mySpot()}

/* ---- the same miles on a real 100-mile race course. Station miles from the races' own lists, read Dec 23 2026: re-check each December ---- */
var RACE=[
 {n:"Superior 100",u:"superior-100",w:"Minnesota, along Lake Superior",t:101,h:38,a:[[8.5,"Split Rock"],[18.8,"Beaver Bay"],[23,"Silver Bay"],[32.4,"Tettegouche"],[41,"County Road 6"],[49,"Finland"],[56.7,"Sonju Lake Road"],[60.9,"Crosby-Manitou"],[70.5,"Sugarloaf"],[76,"Cramer Road"],[83,"Temperance"],[88.3,"Sawbill"],[93.9,"Oberg"],[101,"the finish in Lutsen"]],k:[23,49,70.5,83,101]},
 {n:"Wasatch Front 100",u:"wasatch-100",w:"Utah, over the mountains east of Salt Lake City",t:100,h:36,a:[[11.5,"Grobben's"],[16.6,"Bountiful B"],[20.9,"Sessions Lift Off"],[31.9,"Big Mountain Pass"],[40.7,"Alexander"],[47.5,"Lamb's Canyon"],[56.4,"Upper Big Water"],[61.3,"Desolation Lake"],[65.3,"Scotts Peak"],[69.3,"Brighton Lodge"],[74.1,"Ant Knolls"],[77.2,"Pole Line Pass"],[81.2,"Rock Springs"],[88.3,"Little Deer Creek"],[94.8,"Decker Canyon"],[100,"the finish at Soldier Hollow"]],k:[16.6,47.5,69.3,88.3,100]},
 {n:"Vermont 100",u:"vermont-100",w:"Vermont, on dirt roads and horse trails",t:100,h:30,a:[[7.3,"Densmore Hill"],[11.8,"Dunham Hill"],[15.2,"Taftsville Bridge"],[17.2,"South Pomfret"],[21.1,"Pretty House"],[30.7,"Stage Road"],[38.9,"Lincoln Covered Bridge"],[47.1,"Camp 10 Bear"],[53.7,"Birminghams"],[58.3,"Margaritaville"],[64.5,"Brown School House"],[69.2,"Camp 10 Bear again"],[76.1,"Spirit of 76"],[83,"Cow Shed"],[88.1,"Bill's"],[94.5,"Polly's"],[100,"the finish"]],k:[21.1,47.1,69.2,88.1,100]},
 {n:"Massanutten 100",u:"massanutten-mountain-trails-100-mile-run-mmt-100",w:"Virginia, on rocky ridges",t:100.6,h:36,a:[[4.1,"Moreland Gap"],[12.1,"Edinburg Gap"],[20.3,"Woodstock Tower"],[25.8,"Powells Fort"],[33.3,"Elizabeth Furnace"],[38,"Shawl Gap"],[41.1,"Veach Gap"],[50.1,"Indian Grave"],[54,"Habron Gap"],[63.9,"Camp Roosevelt"],[69.6,"Gap Creek"],[78.1,"Visitor Center"],[81.6,"Bird Knob"],[87.9,"Picnic Area"],[96.8,"Gap Creek again"],[100.6,"the finish"]],k:[20.3,50.1,69.6,87.9,100.6]}];
function spot(m,R){var p=null,n=null;R.a.forEach(function(x){if(m>=x[0]-.049)p=x;else if(!n)n=x});return{p:p,n:n}}
function course(){
  var R=RACE[S.c]||RACE[0],d=done(),box=$("rc");if(!box)return;
  var sg=$("rcs");sg.textContent="";RACE.forEach(function(x,i){var b=document.createElement("button");b.type="button";b.textContent=x.n;b.setAttribute("aria-pressed",String(S.c===i));b.onclick=function(){S.c=i;save();course()};sg.appendChild(b)});
  // the day each station is reached: what's logged, then what's planned
  var day={},t=0,n;for(n=1;n<=31;n++){t+=S.l[n]!=null?S.l[n]:(P.m[n]||0);R.a.forEach(function(x){if(day[x[0]]==null&&t>=x[0]-.049)day[x[0]]=n})}
  t=Math.round(t*10)/10;var s=spot(d,R),h,sub;
  if(d>=R.t-.049){h="You finished the "+R.n;sub="All "+R.t+" miles of it. Runners in the race get "+R.h+" hours, and you still did every one of those miles."}
  else if(d>0){h=s.p?"You'd be past "+s.p[1]:"You're "+mi(d)+" in";sub="Mile "+fmt(d)+" of "+R.t+(s.n?". Next: "+s.n[1]+", in "+mi(s.n[0]-d)+".":".")}
  else{var e=spot(t,R);h="The "+R.n+", one day at a time";sub=R.w+". Runners get "+R.h+" hours for it. "+(t>=R.t-.049?"Your plan covers all of it.":R.t-t<=1.05?"It's "+R.t+" miles, so after your "+fmt(t)+" that leaves "+mi(R.t-t)+" to walk.":"Your plan gets you to "+(e.p?e.p[1]+", mile "+e.p[0]:"mile "+fmt(t))+".")}
  $("rch").textContent=h;$("rcp").textContent=sub;
  var W=Math.max(280,box.clientWidth||600),X=function(m){return 14+(W-28)*Math.min(1,m/R.t)};
  $("rct").innerHTML='<svg viewBox="0 0 '+W+' 44" role="img" aria-label="Mile '+fmt(d)+" of "+R.t+'"><line x1="14" x2="'+(W-14)+'" y1="22" y2="22" stroke="#4a5438" stroke-width="8" stroke-linecap="round"/>'+(d>0?'<line x1="14" x2="'+X(d)+'" y1="22" y2="22" stroke="#92be2b" stroke-width="8" stroke-linecap="round"/>':"")+R.a.map(function(x){return'<circle cx="'+X(x[0])+'" cy="22" r="'+(R.k.indexOf(x[0])>=0?7:4)+'" fill="'+(d>=x[0]-.049?"#b9dd6a":"#c9d1b6")+'"/>'}).join("")+'<circle cx="'+X(d)+'" cy="22" r="11" fill="#fff" stroke="#92be2b" stroke-width="4"/></svg>';
  var ul=$("rcl");ul.textContent="";R.k.forEach(function(k){var x=R.a.filter(function(q){return q[0]===k})[0],li=document.createElement("li"),b=document.createElement("b"),nm=x[1].charAt(0).toUpperCase()+x[1].slice(1),i=document.createElement("span");b.textContent=nm+", mile "+k;i.textContent=day[k]!=null?(d>=k-.049?"Reached ":"")+DOW[dow(day[k])]+", Jan "+day[k]:k-t<=1.05?mi(k-t)+" more":"Past this plan";li.appendChild(b);li.appendChild(i);if(d>=k-.049)li.className="ok";ul.appendChild(li)});
  var g=$("rcg");g.href="/races/"+R.u+"/";g.textContent="Read the "+R.n+" guide"
}

/* ---- drawing ---- */
var sel=null,P;
/* The week table further down: the same miles as the calendar, so the two can't disagree (job 1517, Dec 30 2026). The rows written in the page are the plan a new visitor gets before January 1: tests/browser/runnertools.test.mjs compares both. */
function weeks(){
  var b=$("weeks"),n=1,i,f,t,tr,td=function(x,h){var c=document.createElement("td");if(h)c.style.whiteSpace="nowrap";c.textContent=x;tr.appendChild(c);return c};if(!b)return;b.textContent="";
  while(n<=31){
    tr=document.createElement("tr");f=n;t=0;var e=Math.min(31,n+6-dow(n));td("Jan "+f+(e>f?" to "+e:""),1);
    for(i=0;i<7;i++){if(n>31||i<dow(f)&&n===f){td("");continue}
      var m=S.l[n]!=null?S.l[n]:P.m[n];t+=m||0;td(m!=null?fmt(m):n>=TODAY&&!runs(n)?"rest":"\u2013");n++}
    var w=document.createElement("b");w.textContent=fmt(t);td("").appendChild(w);b.appendChild(tr)}}
function cell(n){
  var b=document.createElement("button"),lg=S.l[n],pl=P.m[n],past=n<TODAY&&n>=day1(),before=n<TODAY&&!past,c="d";b.type="button";
  if(lg!=null&&lg>0)c+=" did";else if(lg===0||before||(past&&!pl))c+=" miss";else if(!pl)c+=" rest";else if(dow(n)===longDow())c+=" long";
  if(P.f[n]!=null)c+=" own";if(n===TODAY)c+=" now";if(n===sel)c+=" sel";b.className=c;
  b.innerHTML="<small>"+n+"</small><b>"+(lg!=null?(lg>0?fmt(lg):"0"):pl?fmt(pl):past&&runs(n)?"?":"&ndash;")+"</b>";
  b.setAttribute("aria-label","January "+n+", "+DOW[dow(n)]+": "+(lg!=null?mi(lg)+" done":pl?mi(pl)+(P.f[n]!=null?" set by you":" planned"):past&&runs(n)?"nothing logged":before?"before you started":"rest day"));
  b.onclick=function(){sel=sel===n?null:n;draw();if(sel)$("ed").scrollIntoView({block:"nearest",behavior:"smooth"})};return b}
function grid(el,interactive){el.textContent="";if(!interactive)DOW.forEach(function(x){var h=document.createElement("span");h.className="h";h.textContent=x;el.appendChild(h)});for(var i=0;i<dow(1);i++)el.appendChild(document.createElement("i"));for(var n=1;n<=31;n++){if(interactive)el.appendChild(cell(n));else{var s=document.createElement("div");s.className="pd";s.innerHTML="<small>"+n+"</small><em>"+(S.l[n]!=null?fmt(S.l[n])+" done":P.m[n]?fmt(P.m[n]):"rest")+"</em>";el.appendChild(s)}}}
function seg(id,opts,get,set){var el=$(id);el.textContent="";opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o[1];b.setAttribute("aria-pressed",String(get(o[0])));b.onclick=function(){set(o[0]);sel=null;once("plan_jan_start",id+":"+o[1]);save();draw()};el.appendChild(b)})}
function hill(f){ // the month as a climb: not a real course, just a line that fills up
  var W=Math.max(300,$("hill").clientWidth||640),H=120,p=[],i,x,y,top=function(t){return 96-(34*Math.sin(t*3.1)+15*Math.sin(t*9+1)+7*Math.sin(t*23)+8*t)};
  for(i=0;i<=80;i++){x=i/80*W;y=top(i/80);p.push(x.toFixed(1)+","+y.toFixed(1))}
  var X=f*W,Yy=top(f),marks=[[13.1,"13.1"],[26.2,"26.2"],[31.1,"50K"],[50,"50"],[62.1,"100K"],[100,"100"]].filter(function(m){return m[0]<S.g-4&&!((S.g>70||S.g>60&&W<500)&&m[0]===31.1)&&!(S.g>120&&W<500&&m[0]===13.1)});
  return'<svg viewBox="0 26 '+W+' '+(H-4)+'" role="img" aria-label="'+Math.round(f*100)+' percent of the way"><defs><clipPath id="cp"><rect x="0" y="-20" width="'+X+'" height="170"/></clipPath></defs><polygon points="0,'+H+" "+p.join(" ")+" "+W+","+H+'" fill="#333a26"/><polygon clip-path="url(#cp)" points="0,'+H+" "+p.join(" ")+" "+W+","+H+'" fill="#92be2b"/>'+marks.map(function(m){var x=m[0]/S.g*W;return'<line x1="'+x+'" x2="'+x+'" y1="'+top(m[0]/S.g)+'" y2="'+H+'" stroke="#12150c" stroke-width="2"/><text x="'+x+'" y="'+(H+17)+'" text-anchor="middle" font-size="14" font-weight="600" fill="#b4bda1">'+m[1]+"</text>"}).join("")+'<circle cx="'+Math.max(9,Math.min(W-9,X))+'" cy="'+Yy+'" r="9" fill="#fff"/></svg>'}
function verdict(){
  var D=late()?32-TODAY:31,need=S.g*7/D,b=S.b;if(D<8)return S.g+" miles in "+D+(D>1?" days":" day")+" is a lot for almost anyone. Better: 31 days of your own, starting today.";if(b==null)return S.g+" miles in "+D+" days is about "+Math.round(need)+" miles a week. Pick your normal week above to see if that's a small step or a big jump.";
  var t=S.g+(D<31?" miles by January 31":" miles in January")+" is about "+Math.round(need)+" a week. ",safe=b*1.2*D/7,walk=Math.ceil((S.g-safe)/5)*5;
  if(b>=need*.92)return t+"You already run about that much, so this is a month of not skipping. Keep most of it slow enough to talk.";
  if(walk<=0||need/b<=1.2)return t+"That's a small step up from your "+b+". Keep most of it slow enough to talk.";
  if(b===0)return t+"If you don't run yet, walk it. All "+S.g+" miles count, and at 18 minutes a mile that's about "+Math.round(S.g*18/D/5)*5+" minutes a day."+(S.g>50?" Or start with 50.":"");
  return t+"That's a big jump from "+b+" a week. Run about "+Math.max(5,S.g-walk)+" of the miles and walk the other "+Math.min(S.g-5,walk)+(S.g>50?", or go for 50 this time.":".")}
function status(){
  var d=done(),any=Object.keys(S.l).length;
  if(d>=S.g){var day=0,sum=0;while(day<31&&Math.round(sum*10)/10<S.g)sum+=S.l[++day]||0;return["That's "+S.g+". You did it.",mi(d)+" in January. You got to "+S.g+" on "+DOW[dow(day)]+", January "+day+"."]}
  if(TODAY>31)return["January is over",any?"You covered "+mi(d)+" of "+S.g+". That still counts.":"You can still do 100 miles in the next 31 days. Print the 100 boxes further down and start today."];
  if(TODAY<1)return[S.g+" miles, "+P.n+" running days",(TODAY===0?"Starts tomorrow. ":"Starts in "+(1-TODAY)+" days. ")+"First: "+first()+"."];
  if(!P.n)return[fmt(d)+" of "+S.g+" miles","No running days are left. Tap a rest day below to turn it into a running day."];
  if(P.much)return[any?fmt(d)+" of "+S.g+" miles":"January ends in "+(32-TODAY)+(TODAY<31?" days":" day"),(any?mi(P.left)+" by January 31 is too much. "+(S.g>50?"Lower the goal below, or":"You can"):S.g>50&&TODAY<24?"That's too short for "+S.g+". Pick 50 below, or":"That's too short. Better:")+" print the 100 boxes further down and make the next 31 days yours."];
  var avg=P.left/P.n,f1=day1(),due=S.g*(TODAY-f1+(S.l[TODAY]==null?0:1))/(32-f1),x=d-due;
  if(late())return[S.g+" miles, starting today","About "+fmt(avg)+" on each of your "+P.n+" running days. Tap today to log it. Ran earlier this month? Tap those days too."+(avg>9&&(S.b||0)<30?" That's a lot per day: walk some of it.":"")];
  return[fmt(d)+" of "+S.g+" miles",mi(P.left)+" to go over "+P.n+" running day"+(P.n>1?"s":"")+": about "+fmt(avg)+" each. "+(!any?"Tap a day to log it.":x>=2?"You're "+mi(x)+" ahead of an even pace.":x<=-2?"You're "+mi(-x)+" behind an even pace.":"You're right on pace.")+(avg>9&&(S.b||0)<30?" That's a lot per day. Walk some of it, or lower the goal. Nobody is checking.":"")]}
/* Right under the goal buttons (Jan 1 2027): on a phone the answer to a tapped goal stood off the screen, and a runner went back and forth between 50, 100K and 100 eight times. */
function goalLine(){var b=$("gl"),D=32-Math.max(1,TODAY);if(!b)return;b.hidden=TODAY>31||!P.n||P.left<=0||!!P.much;if(b.hidden)return;
  $("glt").textContent=(done()>0?"The "+mi(P.left)+" left: ":S.g+" miles: ")+"about "+fmt(P.left/P.n)+" on a running day"+(D>=8?", "+Math.round(P.left*7/D)+" a week":"")+"."}
function first(){for(var n=1;n<=31;n++)if(P.m[n])return DOW[dow(n)]+", Jan "+n+" ("+fmt(P.m[n])+" mi)";return"up to you"}
/* The First 100 Tee: a line below the log; once 100 miles are logged it moves right under "You did it". A goal under 100 miles hides it. */
function prize(d){var b=$("prize"),yes=d>=100;if(!b)return;b.style.display=yes||S.g>=100?"flex":"none";
  $("prh").textContent=yes?"100 miles. Now you can wear them.":"At 100 miles there's a shirt";
  $("prp").textContent=yes?"The First 100 Tee is open to you now. One mark on the back for every mile you just did, from $42.":"The First 100 Tee is only for runners with 100 miles behind them. One mark on the back for every mile, from $42.";
  if(yes&&b.parentNode===$("prizew")){$("su").insertAdjacentElement("afterend",b);b.style.margin="14px 0"}
  if(!yes&&b.parentNode!==$("prizew")){$("prizew").appendChild(b);b.style.margin="0"}}
function draw(){
  P=plan();var st=status(),d=done();
  seg("goal",[[50,"50 mi"],[62,"100K"],[100,"100 mi"],[150,"150 mi"]],function(v){return S.g===v},function(v){S.g=v});
  seg("wk",[[0,"0"],[5,"5"],[10,"10"],[15,"15"],[20,"20"],[25,"25"],[30,"30+"]],function(v){return S.b===v},function(v){S.b=v});
  seg("dy",[[0,"Sun"],[1,"Mon"],[2,"Tue"],[3,"Wed"],[4,"Thu"],[5,"Fri"],[6,"Sat"]],function(v){return!!S.d[v]},function(v){var c=S.d.filter(Boolean).length;if(S.d[v]&&c===1)return;S.d[v]=S.d[v]?0:1;for(var n in S.o)if(dow(+n)===v)delete S.o[n];for(n in S.p)if(dow(+n)===v)delete S.p[n]});
  $("verdict").textContent=verdict();goalLine();$("st").textContent=st[0];$("su").textContent=st[1];$("hill").innerHTML=hill(Math.min(1,d/S.g));prize(d);
  grid($("cal"),true);editor();grid($("pcal"),false);course();weeks();$("ptitle").textContent=S.g+" miles in January "+Y;
  $("share").textContent=d>0?"Share my progress":"Share that I'm in";calbox();bar();
}
/* Set the miles of a day ahead (Dec 28 2026): the first runner who spent minutes on this page tapped the 5.5 on January 2 five times, and all it said was "you can log it on the day". */
function own(n,v){
  v=Math.round(v*10)/10;var old={},k,q;for(k in S.p)old[k]=S.p[k];for(k in S.p)if(P.f[k]==null)delete S.p[k];
  if(!(v>=.5&&v<=50)){S.p=old;return v<.5?"Half a mile is the least. For a day off, tap the line below.":"50 miles is the most for one day."}
  S.p[n]=v;q=plan();for(k in S.p)if(q.f[k]==null){S.p=old;return v>(P.m[n]||0)?"The other days can't give up any more miles. Raise your goal, or lower a day you set.":"The other days can't take those miles. Put a day you set back to the plan first."}
  save();once("plan_jan_start","own");return""}
function setter(e,n,pl){
  var d=document.createElement("div"),i=document.createElement("input"),m=document.createElement("p"),b=function(t,l,s){var x=document.createElement("button");x.type="button";x.className="btn alt";x.textContent=t;x.setAttribute("aria-label",l);x.onclick=function(){go(Math.round((P.m[n]+s)*2)/2,s>0?1:0)};return x};
  function go(v,at){var r=own(n,v);if(r){m.textContent=r;m.hidden=false;i.value=fmt(P.m[n]);return}draw();var y=$("ed").querySelectorAll(".setmi button,.setmi input");if(at!=null&&y.length)y[at?2:0].focus({preventScroll:true})}
  d.className="setmi";i.type="number";i.inputMode="decimal";i.min=".5";i.max="50";i.step=".1";i.value=fmt(pl);i.setAttribute("aria-label","Miles on "+DOW[dow(n)]+", January "+n);i.onchange=function(){var v=parseFloat(i.value);if(isNaN(v)){i.value=fmt(P.m[n]);return}go(v)};
  d.appendChild(b("\u2212 \u00bd","Half a mile less",-.5));d.appendChild(i);d.appendChild(b("+ \u00bd","Half a mile more",.5));e.appendChild(d);
  m.setAttribute("role","status");m.hidden=true;m.style.cssText="margin:0 0 6px;color:#ffc9a8;font-size:15px;line-height:1.4";e.appendChild(m)}
(function(){var s=document.createElement("style");s.textContent=".tool .d.own{position:relative}.tool .d.own:after{content:'';position:absolute;top:5px;right:5px;width:7px;height:7px;border-radius:50%;background:#b9dd6a}.setmi{display:flex;gap:10px;align-items:stretch;margin:2px 0 10px;max-width:340px}.setmi input{flex:1 1 0;min-width:0;margin:0;text-align:center;font-size:22px;font-weight:700}.setmi .btn{flex:1 1 0;min-width:0;min-height:50px;margin:0;padding:0;font-size:19px}";document.head.appendChild(s)})();
function editor(){
  var e=$("ed");e.hidden=sel==null;if(sel==null)return;var n=sel,pl=P.m[n],can=n<=TODAY;e.textContent="";
  var h=document.createElement("p");h.className="eh";h.textContent=DOW[dow(n)]+", January "+n;e.appendChild(h);
  if(can){
    var f=document.createElement("form");f.innerHTML='<label for="mi">Miles, run or walked</label><div class="qrow"><input id="mi" name="miles" type="number" inputmode="decimal" min="0" max="150" step="0.1"><button class="btn" type="submit">Save</button></div>';
    e.appendChild(f);var inp=f.querySelector("input");inp.value=S.l[n]!=null?S.l[n]:pl||"";
    f.onsubmit=function(x){x.preventDefault();var v=Math.round(parseFloat(inp.value)*10)/10;if(!(v>=0&&v<=150)){inp.focus();return}var was=done();S.l[n]=v;sel=null;save();draw();ev("plan_jan_log",n+":"+v);if(was<S.g&&done()>=S.g)ev("plan_jan_done",String(S.g));$("st").focus({preventScroll:true})};
    if(S.l[n]!=null){var c=document.createElement("button");c.type="button";c.className="lk";c.textContent="Clear this day";c.onclick=function(){delete S.l[n];sel=null;save();draw()};e.appendChild(c)}
  }else{
    var p=document.createElement("p");p.style.margin="0 0 6px";p.textContent=pl?"Change the miles and the other days adjust, so it still adds up to "+S.g+". Log it on the day.":"Rest day.";
    if(pl)setter(e,n,pl);e.appendChild(p);
    if(pl&&P.f[n]!=null){var u=document.createElement("button");u.type="button";u.className="lk";u.style.marginRight="22px";u.textContent="Back to the plan";u.onclick=function(){delete S.p[n];save();draw()};e.appendChild(u)}
    var t=document.createElement("button");t.type="button";t.className="lk";t.textContent=pl?"Make it a rest day":"Make it a running day";t.onclick=function(){S.o[n]=pl?0:1;delete S.p[n];sel=null;save();draw();once("plan_jan_start","day")};e.appendChild(t)
  }}

/* ---- the runs in the runner's own calendar: the page is closed again in a minute, January is a week or a month long (Dec 25 2026).
   Until the first miles are logged this is the main button, afterwards sharing is. The file is made by races-cal ?route=jan from the link alone. ---- */
var CAL="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-cal?route=jan",UA=navigator.userAgent,DROID=/Android/i.test(UA),INAPP=/Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok/i.test(UA);
function runDays(){var a=[],n;for(n=1;n<=31;n++)if(P.m[n])a.push(n);return a}
/* The file's one alarm rings at 9 AM on its first day (races-cal). After 9 today that would never ring, so the file then starts with the next run (job 1526, Dec 31 2026). */
function rungOut(n){return n===TODAY&&(q.get("today")?now:new Date()).getHours()>=9}
function fileDays(){var a=runDays();return rungOut(a[0])&&a.length>1?a.slice(1):a}
function icsUrl(){return CAL+"&y="+Y+"&g="+S.g+"&d="+fileDays().map(function(n){return n+"-"+Math.round(P.m[n]*10)/10}).join("_")+"&t="+pack()}
function gcalUrl(){var f=runDays().filter(function(n){return S.d[dow(n)]})[0]||runDays()[0],p=function(n){return Y+"01"+(n<10?"0":"")+n},end=f===31?Y+"0201":p(f+1),by=["SU","MO","TU","WE","TH","FR","SA"].filter(function(_,i){return S.d[i]||i===dow(f)}).join(",");
  return"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Run or walk ("+S.g+" miles in January)")+"&dates="+p(f)+"/"+end+"&recur="+encodeURIComponent("RRULE:FREQ=WEEKLY;BYDAY="+by+";UNTIL="+Y+"0131")+"&details="+encodeURIComponent("Today's miles and your log: "+location.origin+"/races/100-miles-in-january/?utm_source=calendar&utm_medium=google&utm_campaign=jan100#t="+pack())}
function calbox(){
  var a=runDays(),f=fileDays(),on=a.length>0,c=$("cal2"),s=$("share"),lead=on&&!done(),g=$("gcal");c.hidden=$("calnote").hidden=!on;g.hidden=!on||INAPP&&!DROID;s.className=lead?"btn alt":"btn";c.className=lead?"btn":"btn alt";if((c.nextElementSibling===s)!==lead)s.parentNode.insertBefore(c,lead?s:null);if(!on)return;
  c.textContent=TODAY<1||!done()?"Put my runs in my calendar":"Put the days left in my calendar";
  c.href=DROID?gcalUrl():icsUrl();c.target=DROID?"_blank":"";g.href=DROID?icsUrl():gcalUrl();g.target=DROID?"":"_blank";
  g.textContent=DROID?"Or get the calendar file, with the miles for each day":"Use Google Calendar? Add a weekly reminder";
  $("calnote").textContent=DROID?"A repeating entry on your running days, with a link to that day's miles. No email needed.":"Each run on its day, with its miles and a link to log it."+(rungOut(f[0])?"":" One reminder, on January "+f[0]+" at 9 AM.")+" No email needed."}
function calTap(e){calbox();if(kb)bar(); // the page may have been open since before 9
  ev("plan_ics","jan:"+(this.id==="gcal"?"2nd":this.id==="kbgo"?"bar":"main")+(DROID?":android":"")+(INAPP?":inapp":""));
  if(INAPP&&!DROID){e.preventDefault();var n=$("calnote"),t=myLink(),f=function(){window.prompt("Copy this link and open it in Safari:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){n.textContent="This app's browser often can't open a calendar file. The link to your plan is copied: paste it in Safari and tap the button there.";n.style.cssText+=";color:#a9cf4b;font-weight:600";n.scrollIntoView({block:"center",behavior:"smooth"})},f);else f()}}

/* ---- one line at the bottom of the screen (Dec 28 2026): the button that brings people back sat two phone screens down, and the first three who set a plan left without it.
   It goes away while the real button is on the screen, while a day is open or a box is typed in, after a tap, and once miles are logged. ---- */
var KB=KEY+"-bar",kb=null,seen=false,typing=false;
function kbGone(){try{return localStorage.getItem(KB)==="1"}catch(_){return false}}
function kbEnd(){try{localStorage.setItem(KB,"1")}catch(_){}kb.off=1;bar()}
function bar(){
  var a=runDays(),today=had&&TODAY>=1&&S.l[TODAY]==null&&runs(TODAY),on=a.length>0&&TODAY<=31&&!done()&&!Object.keys(S.l).length&&sel==null&&!seen&&!typing&&!P.much;
  if(!kb){if(!on||kbGone())return;
    var st=document.createElement("style");st.textContent="#kb{position:fixed;left:0;right:0;bottom:0;z-index:40;background:#1b2012;border-top:1px solid #475d18;padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px))}#kb[hidden]{display:none}#kb .wrap{display:flex;align-items:center;gap:10px}#kb p{flex:1 1 auto;min-width:0;margin:0;color:#d5dcc4;font-size:14px;line-height:1.3}#kb b{display:block;color:#fff;font-size:16px}#kb .btn{flex:none;min-height:46px;padding:0 16px;margin:0;font-size:16px;display:inline-flex;align-items:center;white-space:nowrap}#kb .x{flex:none;width:44px;height:44px;margin:0 -12px 0 -6px;padding:0;border:0;background:none;color:#b4bda1;font-size:24px;line-height:1;cursor:pointer}@media(max-width:350px){#kb .wrap{gap:6px}#kb .btn{padding:0 10px;font-size:15px}#kb p{font-size:13px}#kb b{font-size:15px}}body.kbon{padding-bottom:74px}@media print{#kb{display:none!important}}";
    document.head.appendChild(st);kb=document.createElement("div");kb.id="kb";kb.className="noprint";kb.setAttribute("role","region");kb.setAttribute("aria-label","Your January plan");
    kb.innerHTML='<div class="wrap"><p><b></b><span></span></p><a class="btn" id="kbgo" href="#cal"></a><button class="x" type="button" aria-label="Close">&times;</button></div>';document.body.appendChild(kb);
    kb.querySelector(".x").onclick=kbEnd;$("kbgo").onclick=function(e){if(this.getAttribute("href")==="#cal"){e.preventDefault();sel=TODAY;draw();$("ed").scrollIntoView({block:"center",behavior:"smooth"});return}calTap.call(this,e);setTimeout(kbEnd,400)}}
  on=on&&!kb.off;kb.hidden=!on;document.body.classList.toggle("kbon",on);if(!on)return;
  var n=a[0],go=$("kbgo"),t=kb.querySelector("b"),u=kb.querySelector("span");
  if(today){t.textContent="Ran today?";u.textContent=mi(P.m[TODAY]||0)+" planned";go.textContent="Log my miles";go.href="#cal";go.removeAttribute("target")}
  else{t.textContent=(n===TODAY?"Today":DOW[dow(n)]+", Jan "+n)+": "+fmt(P.m[n])+" mi";u.textContent=n===TODAY?a.length+" running days to go":TODAY<1?"Your first run":"Your next run";if(DROID){t.textContent="Your runs";u.textContent="Repeats weekly"}go.textContent=DROID||n===TODAY?"Add to calendar":"Remind me";go.href=DROID?gcalUrl():icsUrl();if(DROID)go.target="_blank";else go.removeAttribute("target")}}
document.addEventListener("focusin",function(e){if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){typing=true;bar()}});document.addEventListener("focusout",function(){typing=false;setTimeout(bar,200)});
if(window.IntersectionObserver)new IntersectionObserver(function(x){seen=x[x.length-1].isIntersecting;bar()},{rootMargin:"0px 0px -60px 0px"}).observe($("cal2"));

/* ---- share card, 1080 x 1350 ---- */
function card(){
  var c=document.createElement("canvas"),W=c.width=1080,H=c.height=1350,x=c.getContext("2d"),d=done(),cond='"Barlow Condensed","Arial Narrow",sans-serif';
  x.fillStyle="#12150c";x.fillRect(0,0,W,H);x.fillStyle="#fff";x.font="700 44px "+cond;x.fillText("100",80,112);var w=x.measureText("100").width;x.fillStyle="#b4bda1";x.fillText(" MILE SUPPLY",80+w,112);
  x.fillStyle="#fff";x.font="700 250px "+cond;var big=d>0?fmt(d):String(S.g);x.fillText(big,72,370);w=x.measureText(big).width;
  x.font="700 76px "+cond;x.fillStyle="#92be2b";if(d>0){x.fillText("OF "+S.g+" MILES",92+w,292);x.fillText("IN JANUARY",92+w,370)}else{x.fillText("MILES IN",92+w,292);x.fillText("JANUARY. I'M IN.",92+w,370)}
  var g=14,s=(W-160-6*g)/7,i,n;x.textAlign="center";
  for(n=1;n<=31;n++){i=n-1+dow(1);var cx=80+(i%7)*(s+g),cy=470+Math.floor(i/7)*(s*.86+g),h=s*.86,lg=S.l[n];
    x.fillStyle=lg>0?"#92be2b":P.m[n]&&!(n<TODAY)?"#3f4830":"#22281a";x.beginPath();if(x.roundRect)x.roundRect(cx,cy,s,h,14);else x.rect(cx,cy,s,h);x.fill();
    x.fillStyle=lg>0?"#0a0a0a":"#c3cbb0";x.font="700 46px "+cond;var v=lg>0?fmt(lg):P.m[n]&&n>=TODAY?fmt(P.m[n]):"";if(v)x.fillText(v,cx+s/2,cy+h/2+17)}
  x.textAlign="left";var R=RACE[S.c]||RACE[0],sp=spot(d,R);if(d>0){x.fillStyle="#b9dd6a";x.font="700 42px "+cond;x.fillText(d>=R.t-.049?"That's the whole "+R.n+" course.":"That's mile "+fmt(d)+" on the "+R.n+" course"+(sp.p?", past "+sp.p[1]:"")+".",80,1232)}x.fillStyle="#d5dcc4";x.font="700 42px "+cond;x.fillText("Free plan and tracker: 100milesupply.com/races/jan",80,1290);return c}
function share(){
  var d=done(),url=location.origin+"/races/100-miles-in-january/?utm_source=share&utm_medium=card",t=d>=S.g?"Done: "+fmt(d)+" miles in January.":d>0?fmt(d)+" of "+S.g+" miles in January so far.":"I'm doing "+S.g+" miles in January. Who's in?";
  ev("plan_jan_share",S.g+":"+fmt(d));
  (document.fonts&&document.fonts.load?Promise.all([document.fonts.load('700 100px "Barlow Condensed"')]).catch(function(){}):Promise.resolve()).then(function(){
    card().toBlob(function(b){
      var f=null;try{f=new File([b],"100-miles-in-january.png",{type:"image/png"})}catch(_){}
      if(f&&navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],text:t+" "+url}).catch(function(){});
      else{var i=$("pic");i.src=URL.createObjectURL(b);i.alt=t;$("picbox").hidden=false;$("pdl").href=i.src;$("picbox").scrollIntoView({behavior:"smooth",block:"nearest"})}
    },"image/png")})}
function copy(t,okmsg){var m=$("lmsg"),f=function(){window.prompt("Copy this link:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){say(m,okmsg,true)},f);else f()}

/* ---- after January: the free 12-week plan starts on the first Monday that is still ahead ---- */
function nextPlan(){var s=new Date(Date.UTC(Y,1,1)),t=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));if(t>s)s=t;s.setUTCDate(s.getUTCDate()+(8-(s.getUTCDay()||7))%7);var r=new Date(s.getTime()+82*864e5);return{s:s,r:r,iso:r.toISOString().slice(0,10)}}
var rz;window.addEventListener("resize",function(){clearTimeout(rz);rz=setTimeout(function(){$("hill").innerHTML=hill(Math.min(1,done()/S.g));course()},150)});
var had=load();
if(!had&&TODAY>13&&TODAY<=31)S.g=50; // 100 miles in under 18 days is 5.6 or more a day
if(late()){var LD=document.querySelector(".tool .hero .lead"),D0=32-TODAY;if(LD)LD.textContent=TODAY>23?"100 miles in 31 days is 3.2 a day. Any 31 days will do, and walking counts.":"Starting January "+TODAY+"? "+S.g+" miles by January 31 is "+fmt(S.g/D0)+" a day"+(S.g===50?" (100 would be "+fmt(100/D0)+")":"")+". Walking counts."}
if(!had){var F=Math.max(1,TODAY);if(F<=31&&!runs(F))S.o[F]=1} // a fresh visitor starts today, or on January 1: never open on a rest day
var N=nextPlan(),L=function(d){return d.toLocaleDateString("en-US",{timeZone:"UTC",weekday:"long",month:"long",day:"numeric"})};
$("p2a").textContent=L(N.s);$("p2b").textContent=L(N.r);$("p2l").href="/races/50k-training-plan/?race="+N.iso+"&base=20";
$("share").onclick=share;function pr(b,l){return function(){document.body.classList.toggle("pb",b);ev("plan_jan_print",l||String(S.g));window.print()}}
$("print").onclick=pr(false);$("pcalb").onclick=pr(false);$("pblank").onclick=pr(true,"blank");
$("cal2").onclick=$("gcal").onclick=calTap;if(DROID){$("applink").hidden=true;$("appios").hidden=true;$("appdroid").hidden=false}
$("mylink").onclick=function(){copy(myLink(),"Copied. Send it to yourself, and open it on any phone or computer."+(mySpot()?" Don't send it to anyone else: it also opens your place in the crew.":""))};
$("applink").href=APP;
draw();if(had)$("back").hidden=false;
document.addEventListener("visibilitychange",function(){if(!document.hidden)sync()});window.addEventListener("pageshow",function(e){if(e.persisted)sync()});window.addEventListener("storage",function(e){if(e.key===KEY)sync()});
if(window.wire)wire($("signup"),"plan",function(){return{email:$("email").value.trim(),base:20,race:N.iso}},function(j,f){f.reset();say(f.querySelector(".msg"),j.queued?"You're on the list. The plan arrives soon.":"Sent. Check your inbox, and the spam folder if you don't see it.",true)});
window.JAN={S:S,course:course,spot:spot,RACE:RACE,plan:plan,pack:pack,unpack:unpack,card:card,verdict:verdict,draw:draw,
  Y:Y,open:function(){return TODAY<=24},logs:function(){var o={};for(var k in S.l)o[k]=S.l[k];return o},
  add:function(l){var n=0;for(var k in l)if(S.l[k]==null&&+k>=1&&+k<=31&&l[k]>=0&&l[k]<=150){S.l[k]=l[k];n++}if(n){save();draw()}}};
})();
