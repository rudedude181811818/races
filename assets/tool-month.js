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
/* 100 miles in any 30 days (job 1424, Jan 1 2027): the small sister of tool-january.js. It starts on the day the runner picks, so it never goes out of date. */
(function(){
"use strict";
var $=function(i){return document.getElementById(i)},q=new URLSearchParams(location.search),KEY="month100",LEN=30,DAY=864e5,PATH="/races/100-miles-in-a-month/",sent={},sel=null,P;
var DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
var utc=function(iso){return Date.parse(iso+"T00:00:00Z")},iso=function(t){return new Date(t).toISOString().slice(0,10)},isDay=function(x){return/^20\d\d-\d\d-\d\d$/.test(x||"")&&!isNaN(utc(x))&&iso(utc(x))===x};
var n0=new Date(),NOW=isDay(q.get("today"))?utc(q.get("today")):Date.UTC(n0.getFullYear(),n0.getMonth(),n0.getDate());
var S={g:100,s:iso(NOW),d:[1,0,1,1,1,0,1],l:{}}; // goal, first day, running days Sun..Sat, miles logged by day 1..30
function ev(n,l){try{if(window.axEv)axEv(n,l)}catch(_){}}
function once(n,l){if(!sent[n]){sent[n]=1;ev(n,l)}}
function at(n){return new Date(utc(S.s)+(n-1)*DAY)}
function today(){return Math.round((NOW-utc(S.s))/DAY)+1}
function name(n){var d=at(n);return DOW[d.getUTCDay()]+", "+MON[d.getUTCMonth()]+" "+d.getUTCDate()}
function fmt(x){return String(Math.round(x*10)/10)}
function mi(x){return fmt(x)+(fmt(x)==="1"?" mile":" miles")}
function done(){var t=0,k;for(k in S.l)t+=S.l[k];return Math.round(t*10)/10}
function plan(){ // the miles left, even over the running days left, in half miles; the last days take the rounding
  var out={},days=[],left=Math.round((S.g-done())*10)/10,n,i,each;
  for(n=Math.max(1,today());n<=LEN;n++)if(S.l[n]==null&&(S.d[at(n).getUTCDay()]||n===1))days.push(n);
  if(left<=0||!days.length)return{m:out,left:Math.max(0,left),n:days.length};
  each=Math.max(.1,Math.floor(left/days.length*2)/2||Math.floor(left/days.length*10)/10);var rest=Math.round((left-each*days.length)*10)/10;
  days.forEach(function(d){out[d]=each});
  for(i=days.length-1;rest>0;i=i?i-1:days.length-1){var a=Math.min(.5,rest);out[days[i]]=Math.round((out[days[i]]+a)*10)/10;rest=Math.round((rest-a)*10)/10}
  return{m:out,left:left,n:days.length}}
function pack(){var l=[],k;for(k in S.l)l.push(k+"-"+S.l[k]);return[S.g,S.s,S.d.join(""),l.join("_")].join("~")}
function unpack(t){var p=String(t||"").split("~"),r={l:{}};if(p.length<4||!isDay(p[1])||!/^[01]{7}$/.test(p[2])||p[2]==="0000000")return null;
  r.g=[50,62,100].indexOf(+p[0])<0?100:+p[0];r.s=p[1];r.d=p[2].split("").map(Number);
  p[3].split("_").forEach(function(x){var a=x.split("-"),n=+a[0],m=+a[1];if(a.length===2&&n>=1&&n<=LEN&&m>=0&&m<=150)r.l[n]=m});return r}
function save(){try{localStorage.setItem(KEY,pack())}catch(_){}}
function load(){var a=null,b=null,m=/#t=([^&]+)/.exec(location.hash);try{a=unpack(localStorage.getItem(KEY))}catch(_){}
  if(m){try{b=unpack(decodeURIComponent(m[1]))}catch(_){}try{history.replaceState(null,"",location.pathname+location.search)}catch(_){}}
  if(a&&b&&a.s===b.s){for(var k in b.l)if(a.l[k]==null)a.l[k]=b.l[k]}else if(b&&!(a&&Object.keys(a.l).length))a=b; // miles already on this phone are never replaced by a link
  if(a){S=a;save()}return!!a}
function status(){var d=done(),t=today(),end=name(LEN);
  if(d>=S.g)return["That's "+S.g+". You did it.",mi(d)+" since "+name(1)+"."];
  if(t>LEN)return[fmt(d)+" of "+S.g+" miles","Your 30 days ended on "+end+". Those miles still count. Pick a new first day below to go again."];
  if(t<1)return[S.g+" miles from "+name(1),"Your first day is in "+(1-t)+(t===0?" day":" days")+", the last one is "+end+"."];
  if(!P.n)return[fmt(d)+" of "+S.g+" miles","No running days are left before "+end+"."];
  var avg=P.left/P.n;
  return[d?fmt(d)+" of "+S.g+" miles":S.g+" miles, starting "+(t===1?"today":name(1)),mi(P.left)+" to go over "+P.n+" running day"+(P.n>1?"s":"")+": about "+fmt(avg)+" each. Last day: "+end+"."+(avg>9?" That's a lot per day. Walk some of it, or lower the goal.":"")]}
function seg(id,opts,get,set){var el=$(id);el.textContent="";opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o[1];b.setAttribute("aria-pressed",String(!!get(o[0])));b.onclick=function(){set(o[0]);sel=null;once("plan_month_start",id+":"+o[1]);save();draw()};el.appendChild(b)})}
function cal(){var el=$("cal"),t=today(),n;el.textContent="";DOW.forEach(function(x){var h=document.createElement("span");h.className="h";h.textContent=x;el.appendChild(h)});
  for(n=0;n<at(1).getUTCDay();n++)el.appendChild(document.createElement("i"));
  for(n=1;n<=LEN;n++)(function(n){var b=document.createElement("button"),lg=S.l[n],pl=P.m[n],dt=at(n).getUTCDate();b.type="button";
    b.className="d"+(lg>0?" did":lg===0||!pl&&n<t?" miss":!pl?" rest":"")+(n===t?" now":"")+(n===sel?" sel":"");
    b.innerHTML="<small>"+(dt===1||n===1?MON[at(n).getUTCMonth()]+" ":"")+dt+"</small><b>"+(lg!=null?fmt(lg):pl?fmt(pl):"&ndash;")+"</b>";
    b.setAttribute("aria-label",name(n)+": "+(lg!=null?mi(lg)+" done":pl?mi(pl)+" planned":n<t?"nothing logged":"rest day"));
    b.onclick=function(){sel=sel===n?null:n;draw();if(sel)$("ed").scrollIntoView({block:"nearest",behavior:"smooth"})};el.appendChild(b)})(n)}
function editor(){var e=$("ed"),n=sel;e.hidden=n==null;if(n==null)return;e.textContent="";
  var h=document.createElement("p");h.className="eh";h.textContent=name(n);e.appendChild(h);
  if(n>today()){var p=document.createElement("p");p.style.margin="0";p.textContent=P.m[n]?mi(P.m[n])+" planned. Log it on the day.":"Rest day.";e.appendChild(p);return}
  var f=document.createElement("form");f.innerHTML='<label for="mi">Miles, run or walked</label><div class="qrow"><input id="mi" name="miles" type="number" inputmode="decimal" min="0" max="150" step="0.1"><button class="btn" type="submit">Save</button></div>';e.appendChild(f);
  var i=f.querySelector("input");i.value=S.l[n]!=null?S.l[n]:P.m[n]||"";
  f.onsubmit=function(x){x.preventDefault();var v=Math.round(parseFloat(i.value)*10)/10,was=done();if(!(v>=0&&v<=150)){i.focus();return}S.l[n]=v;sel=null;save();draw();ev("plan_month_log",n+":"+v);if(was<S.g&&done()>=S.g)ev("plan_month_done",String(S.g));$("st").focus({preventScroll:true})};
  if(S.l[n]!=null){var c=document.createElement("button");c.type="button";c.className="lk";c.textContent="Clear this day";c.onclick=function(){delete S.l[n];sel=null;save();draw()};e.appendChild(c)}}
/* the free 12-week plan starts on the first Monday after the 30 days that is still ahead */
function next(){var t=Math.max(utc(S.s)+LEN*DAY,NOW+DAY);while(new Date(t).getUTCDay()!==1)t+=DAY;return{s:t,r:t+82*DAY}}
function long(t){return new Date(t).toLocaleDateString("en-US",{timeZone:"UTC",weekday:"long",month:"long",day:"numeric"})}
function draw(){P=plan();var s=status();$("st").textContent=s[0];$("su").textContent=s[1];$("fill").style.width=Math.min(100,done()/S.g*100)+"%";$("start").value=S.s;
  seg("goal",[[50,"50 mi"],[62,"100K"],[100,"100 mi"]],function(v){return S.g===v},function(v){S.g=v});
  seg("dy",DOW.map(function(x,i){return[i,x]}),function(v){return S.d[v]},function(v){if(S.d[v]&&S.d.filter(Boolean).length===1)return;S.d[v]=S.d[v]?0:1});
  var g=$("gl"),D=LEN+1-Math.max(1,today());g.hidden=D<1||!P.n||P.left<=0; // the answer to a tapped goal, next to the buttons: the status line is off the screen of a phone by then
  if(!g.hidden)g.textContent=(done()>0?"The "+mi(P.left)+" left: ":S.g+" miles: ")+"about "+fmt(P.left/P.n)+" on a running day"+(D>=8?", "+Math.round(P.left*7/D)+" a week":"")+".";
  cal();editor();var p=next();$("p2a").textContent=long(p.s);$("p2b").textContent=long(p.r)}
function copy(t,ok){var f=function(){window.prompt("Copy this link:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){say($("lmsg"),ok,true)},f);else f()}
$("start").onchange=function(){var v=this.value,dl=isDay(v)?Math.abs(utc(v)-NOW)/DAY:999;
  if(dl>366||Object.keys(S.l).length&&!window.confirm("Start again on a new day? This clears the miles you logged.")){this.value=S.s;return}
  S.s=v;S.l={};sel=null;once("plan_month_start","start");save();draw()};
$("share").onclick=function(){var d=done(),u=location.origin+PATH+"?utm_source=share&utm_medium=friend",t=d>=S.g?"I did "+fmt(d)+" miles in 30 days. Your turn?":"I'm doing "+S.g+" miles in 30 days. Want to do it with me?";ev("plan_month_share",S.g+":"+fmt(d));
  if(navigator.share)navigator.share({text:t,url:u}).catch(function(){});else copy(t+" "+u,"Copied. Paste it in a message to a friend.")};
$("mylink").onclick=function(){save();copy(location.origin+PATH+"#t="+pack(),"Copied. Open it on any phone or computer to go on there.")};
if(/Android/i.test(navigator.userAgent)){$("appios").hidden=true;$("appdroid").hidden=false}
if(load())$("back").hidden=false;draw();
document.addEventListener("visibilitychange",function(){if(!document.hidden&&!q.get("today")){var d=new Date();if(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())!==NOW)location.reload()}});
window.addEventListener("storage",function(e){var t=e.key===KEY&&unpack(e.newValue);if(t&&sel==null){S=t;draw()}}); // another tab logged miles
wire($("signup"),"plan",function(){return{email:$("email").value.trim(),base:20,race:iso(next().r)}},function(j,f){f.reset();say(f.querySelector(".msg"),j.queued?"You're on the list. The plan arrives soon.":"Sent. Check your inbox, and the spam folder if you don't see it.",true)});
window.MONTH={plan:plan,pack:pack,unpack:unpack,next:next};
})();
