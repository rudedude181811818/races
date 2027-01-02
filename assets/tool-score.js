/* How far could you run today? Rules are explained on the page itself; change both together. */
(function(){
"use strict";
// name, name in a sentence, miles a week, longest run, days, taper weeks, fewest weeks when not ready
var G=[["5K","a 5K",5,3,3,0,4],["10K","a 10K",10,5.5,3,1,4],["Half","a half marathon",20,10,4,1,6],["Marathon","a marathon",40,20,4,2,10],["50K","a 50K",40,22,4,2,12],["50 miles","a 50-miler",45,26,4,2,16],["100K","a 100K",48,28,5,2,18],["100 miles","a 100-miler",55,30,5,3,24]];
var LONGN=["5K","10K","Half marathon","Marathon","50K","50 miles","100K","100 miles"];
var OPT={goal:G.map(function(g,i){return[i,g[0]]}),
 wk:[[0,"0"],[5,"5"],[10,"10"],[15,"15"],[20,"20"],[25,"25"],[30,"30"],[35,"35"],[40,"40"],[50,"50"],[60,"60+"]],
 lg:[[0,"0"],[1,"1"],[3,"3"],[6,"6"],[8,"8"],[10,"10"],[13,"13"],[16,"16"],[18,"18"],[20,"20"],[23,"23"],[26,"26"],[30,"30+"]],
 dy:[[1,"1"],[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6+"]]};
var APP="https://apps.apple.com/us/app/100-mile-coach/id6773119878?pt=128939698&ct=webscore&mt=8";
var $=function(i){return document.getElementById(i)},S={},sent={},ios=/iPhone|iPod/.test(navigator.userAgent),q=new URLSearchParams(location.search);
function ev(n,l){try{if(window.axEv)axEv(n,l)}catch(_){}}
function once(n,l){if(!sent[n]){sent[n]=1;ev(n,l)}}
function ok(w,l,g){return w>=.85*g[2]&&l>=.85*g[3]}
function best(w,l){var b=-1;G.forEach(function(g,i){if(ok(w,l,g))b=i});return b}
function parts(w,l,d,g){return[Math.min(1,w/g[2]),Math.min(1,l/g[3]),Math.min(1,d/g[4])]}
function score(w,l,d,g){var p=parts(w,l,d,g);return Math.round(100*(.5*p[0]+.35*p[1]+.15*p[2]))}
// Weeks to reach the numbers: +10% a week (1 mile under 10), long run +1 mile, every 4th week easy, then the taper.
function weeks(w,l,gi){var g=G[gi],n=0,from0=w<3?4:0;if(ok(w,l,g))return g[5]+1;w=Math.max(w,3);l=Math.max(l,1);
  while((w<g[2]||l<g[3])&&n<150){n++;if(n%4===0)continue;w+=Math.max(1,w*.1);l+=1}
  return Math.max(n+g[5],g[6])+from0}
function raceWeek(n){var t=new Date(),d=new Date(t.getFullYear(),t.getMonth(),t.getDate());d.setDate(d.getDate()+((8-(d.getDay()||7))%7||7)+7*(n-1));return d.toLocaleDateString("en-US",{month:"long",day:"numeric",year:"numeric"})}
function link(cls,href,t){var a=document.createElement("a");a.className=cls;a.href=href;a.textContent=t;return a}
function step(w,l,d,g){var p=parts(w,l,d,g);
  if(p[0]>=.85&&p[1]>=.85)return "Your training already covers this one. Keep the long run, add an easy week, and practice eating on the move.";
  if(w<3)return "Start with three days a week of walk and run, 20 to 30 minutes each, slow enough to talk. Add a few minutes a week.";
  if(d<3)return "Your first fix is one more running day. Add an easy 2 or 3 miles and leave the other runs alone.";
  if(p[1]<=p[0])return "Your long run is what's holding you back. Add 1 mile to it this week, slow enough to talk, and nothing else.";
  return "Your weekly miles are what's holding you back. Add about "+Math.max(1,Math.round(w*.1))+" easy mile"+(Math.max(1,Math.round(w*.1))>1?"s":"")+" next week, spread over your normal days."}
// After the first answer the result stands below the phone screen, so a changed answer looked like a dead button. One line under the row that was pressed says the new result.
function near(k,t){var n=$("near");if(!n){n=document.createElement("button");n.type="button";n.id="near";n.style.cssText="display:block;scroll-margin:14px;width:100%;min-height:44px;margin:12px 0 0;padding:10px 14px;border:1px solid #a9cf4b;border-radius:10px;background:none;color:inherit;font:inherit;font-weight:700;text-align:left;cursor:pointer";n.onclick=function(){once("plan_score_near","open");$("out").scrollIntoView({behavior:"smooth",block:"start"})}}
  n.textContent=t+" See it \u2193";$(k).parentNode.appendChild(n);n.scrollIntoView({behavior:"smooth",block:"nearest"})}
// Who skips the first question still gets an answer: scored for the next step up from what they could likely finish now, until they pick a goal themselves.
var own=false;
function press(k,v){OPT[k].forEach(function(o,i){$(k).children[i].setAttribute("aria-pressed",String(o[0]===v))})}
function guess(){if(own||S.wk==null||S.lg==null||S.dy==null)return;S.goal=Math.min(7,best(S.wk,S.lg)+1);press("goal",S.goal)}
var ASK={goal:"what you want to finish",wk:"your miles in a normal week",lg:"your longest run",dy:"your running days"};
function draw(scroll,k){
  var open=["goal","wk","lg","dy"].filter(function(k){return S[k]==null}),need=open.length;
  $("left").textContent=need?(need===4?"":need===1?"1 more to go: "+ASK[open[0]]:need+" more to go"):"Change any answer and your score updates.";
  if(need)return;
  var w=S.wk,l=S.lg,d=S.dy,gi=S.goal,g=G[gi],b=best(w,l),sc=score(w,l,d,g),n=weeks(w,l,gi),p=parts(w,l,d,g),odd=l>0&&w>0&&l>w;
  $("out").hidden=false;
  $("ring").setAttribute("aria-label","Score "+sc+" out of 100 for "+g[1]);
  $("ring").innerHTML='<circle cx="100" cy="100" r="86" fill="none" stroke="#333a26" stroke-width="15"/><circle cx="100" cy="100" r="86" fill="none" stroke="#a9cf4b" stroke-width="15" stroke-linecap="round" stroke-dasharray="'+(5.4035*sc).toFixed(1)+' 541" transform="rotate(-90 100 100)"/><text class="num" x="100" y="112" text-anchor="middle">'+sc+'</text><text class="cap" x="100" y="140" text-anchor="middle">'+g[0]+" score</text>";
  $("head").textContent=b<0?"A 5K is your first finish line":"You could likely finish "+G[b][1]+" today";
  $("sub").textContent=(!own&&b>=gi?"That's the longest one we score. ":b>=gi?"That covers "+(b===gi?"your goal":"your goal, "+g[1]+", with room to spare")+". ":"For "+g[1]+" you score "+sc+" out of 100. ")+(odd?"Your longest run is bigger than your normal week, so this is a cautious guess. ":"")+(own?"":(b>=gi?"":"That's your next step up. ")+"Another goal? Pick it at the top.");
  $("bars").innerHTML=[["Weekly miles",w+" of "+g[2],p[0]],["Longest run",l+" of "+g[3]+" miles",p[1]],["Running days",d+" of "+g[4],p[2]]].map(function(x){return'<div class="bar"><span><em style="font-style:normal">'+x[0]+"</em><em style=\"font-style:normal\">"+x[1]+'</em></span><i><b style="width:'+Math.round(100*x[2])+'%"></b></i></div>'}).join("");
  $("step").textContent=step(w,l,d,g);
  $("when").textContent=b>=gi?"You could race it from about the week of "+raceWeek(n)+", after a short taper.":"Earliest sensible race: the week of "+raceWeek(n)+". That's "+n+" weeks of building, easy weeks and a taper.";
  var c=$("cta");c.textContent="";
  if(ios)c.appendChild(link("btn",APP,"Get a plan built from this"));
  else if(gi>=4&&(b>=gi||b>=4))c.appendChild(link("btn","/races/","Pick a race: free guides"));
  else if(gi>=3&&w>=20)c.appendChild(link("btn","/races/50k-training-plan/?base="+Math.min(35,Math.round(w/5)*5),"Get your free 12-week 50K plan"));
  else if(gi===7)c.appendChild(link("btn","/races/when-to-start-training-for-a-100-miler/","Find your 100-mile start date"));
  else if(gi<=3&&b<2)c.appendChild(link("btn","/races/couch-to-half-marathon/","Get the free plan to a first half marathon"));
  else c.appendChild(link("btn","/races/first-50k-races/",gi<3?"See first 50K races for later":"See good first 50K races"));
  var sh=document.createElement("button");sh.type="button";sh.className="btn alt";sh.textContent="Send it to a running friend";sh.onclick=function(){share(sc,gi,b)};c.appendChild(sh);
  $("fine").innerHTML=ios?"100 Mile Coach is free to start. The full plan is a paid upgrade: $49.99 a year or $9.99 a month (US price).":/Android/i.test(navigator.userAgent)?'Our app, 100 Mile Coach, is for iPhone only so far. <a href="/races/ultramarathon-training-apps/">See which training apps run on Android</a>.':'On iPhone? <a href="'+APP.replace(/&/g,"&amp;")+'">100 Mile Coach</a> builds the week-by-week plan, 5K to 100 miles. Free to start; the full plan is a paid upgrade. There is no Android app yet.';
  once("plan_score_done",G[gi][0]+" "+sc+" can:"+(b<0?"none":G[b][0])+(own?"":" goal:ours"));
  if(scroll){$("out").scrollIntoView({behavior:"smooth",block:"start"})}
  else if(k){var r=$("out").getBoundingClientRect();if(r.top>innerHeight-160||r.bottom<80)near(k,g[0]+": "+sc+" out of 100, "+(b>=gi?"you could race it from about "+raceWeek(n):"earliest race week "+raceWeek(n))+".");else if($("near"))$("near").remove()}
}
function share(sc,gi,b){
  var url=location.origin+"/races/how-far-can-i-run/?utm_source=share&f="+sc+"&g="+gi,t=(b<0?"I'm working on my first 5K.":"I could likely finish "+G[b][1]+" today.")+" My "+G[gi][0]+" score is "+sc+" out of 100. What's yours?";
  ev("plan_score_share",G[gi][0]+" "+sc);
  if(navigator.share){navigator.share({text:t,url:url}).catch(function(){})}
  else if(navigator.clipboard){navigator.clipboard.writeText(t+" "+url).then(function(){$("fine").textContent="Copied. Paste it to a friend."},function(){window.prompt("Copy this:",t+" "+url)})}
  else window.prompt("Copy this:",t+" "+url)
}
var full=false;
Object.keys(OPT).forEach(function(k){OPT[k].forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o[1];b.setAttribute("aria-pressed","false");b.onclick=function(){
  [].forEach.call($(k).children,function(x){x.setAttribute("aria-pressed",String(x===b))});S[k]=o[0];if(k==="goal")own=true;once("plan_score_start",k);guess();
  var now=Object.keys(OPT).every(function(z){return S[z]!=null});draw(now&&!full,k);if(now)full=true};$(k).appendChild(b)})});
$("tb").innerHTML=G.map(function(g,i){return"<tr><td>"+LONGN[i]+"</td><td>"+g[2]+"</td><td>"+g[3]+" miles</td></tr>"}).join("");
var f=parseInt(q.get("f"),10),fg=parseInt(q.get("g"),10);
if(f>=0&&f<=100&&G[fg]){$("friend").hidden=false;$("ftext").textContent="A friend scored "+f+" out of 100 for "+G[fg][1]+". Your turn."}
window.SCORE={best:best,score:score,weeks:weeks,G:G};
})();
