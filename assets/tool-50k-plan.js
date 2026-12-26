/* Free 12-week 50K plan: plan.js, app.js, newyear.js and calendar.js of 100mile.ai-systems.cc in one file */
/* Shared plan maths. The edge function ms-club holds the same block, so the page, the email and the calendar always match. */
var MULT=[1,1.08,1.17,.9,1.25,1.36,1.48,1.1,1.52,1.64,1.15],LONG=[.38,.42,.43,.38,.45,.47,.48,.42,.5,.5,.4],EASY={3:1,7:1,10:1};
var NOTE=["Run everything slow enough to talk in full sentences. If you can't, walk until you can.","Put Wednesday on hills. Walk the steep ones on purpose; you will on race day too.","Eat on the long run: start in the first hour, then something small every 30 minutes.","Easy week. Less running is the workout. Sleep more and let your legs catch up.","Long run on trail if you can get there. Go by time and effort, and ignore pace.","Wear your race shoes, socks and pack for the long run. Fix anything that rubs.","Practice leaving a stop in under 3 minutes: fill, grab food, go.","Easy week. If something has been sore for more than a few days, rest it now.","Long run on terrain like your race. Sunday is slow on tired legs, and that's the point.","Your biggest week. Do the long run as a rehearsal: same breakfast, same food, same gear.","Taper starts. You will feel restless. Don't add miles.","Race week. Nothing new. Start slower than feels right and walk the first climb."];
function addDays(d,n){var x=new Date(d.getTime());x.setUTCDate(x.getUTCDate()+n);return x}
function parseDay(s){var p=String(s).split("-");return new Date(Date.UTC(+p[0],+p[1]-1,+p[2]))}
function iso(d){return d.toISOString().slice(0,10)}
function buildPlan(base,raceIso){
  var race=parseDay(raceIso),mon=addDays(race,-((race.getUTCDay()+6)%7)),start=addDays(mon,-77),hard=0,out=[];
  for(var i=0;i<11;i++){
    var m=Math.round(base*MULT[i]);if(i)m=Math.min(m,Math.floor(hard*1.1));if(!EASY[i])hard=Math.max(hard,m);
    var l=Math.min(22,Math.round(m*LONG[i])),r=m-l,su=Math.round(r*.28),tu=Math.round(r*.27),we=Math.round(r*.25);
    out.push({n:i+1,start:addDays(start,i*7),miles:m,easy:!!EASY[i],note:NOTE[i],days:[0,tu,we,r-su-tu-we,0,l,su]});
  }
  var k=(race.getUTCDay()+6)%7,d=[0,0,0,0,0,0,0];if(k>2)d[1]=4;if(k>3)d[2]=3;if(k>0)d[k-1]=2;d[k]=31;
  out.push({n:12,start:mon,miles:d.reduce(function(a,b){return a+b},0),race:true,raceDay:k,note:NOTE[11],days:d});
  return out;
}
var API="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-club",TEST=/utm_source=aimax_check|[?&]test=1/.test(location.search)||/AIMaxSiteCheck/.test(navigator.userAgent);
function $(s){return document.querySelector(s)}
function say(el,t,ok){el.textContent=t;el.className="msg "+(ok?"ok":"err");el.hidden=false}
function utm(){var q=new URLSearchParams(location.search),o={};["utm_source","utm_medium","utm_campaign","utm_content"].forEach(function(k){if(q.get(k))o[k]=q.get(k).slice(0,80)});if(document.referrer)o.ref=document.referrer.slice(0,120);return o}
function wire(form,route,collect,done){
  form.addEventListener("submit",function(e){e.preventDefault();var b=form.querySelector("button[type=submit]"),m=form.querySelector(".msg"),t=b.textContent;b.disabled=true;b.textContent="Sending...";m.hidden=true;
    var body=collect();body.company=form.company.value;body.utm=utm();if(TEST)body.test=true;
    fetch(API+"?route="+route,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){if(!r.ok||j.error)throw new Error(j.error||"That didn't go through. Please try again.");return j})}).then(function(j){try{if(window.axEv)axEv("signup",(TEST?"test:":"")+route+(form.dataset.pos?":"+form.dataset.pos:""))}catch(_){}done(j,form)}).catch(function(x){say(m,x.message==="Failed to fetch"?"We couldn't reach the server. Check your connection and try again.":x.message)}).finally(function(){b.disabled=false;b.textContent=t});
  });
}
(function(){
  var base=$("#base");if(!base)return;
  var race=$("#race"),D=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],f=function(d,o){return d.toLocaleDateString("en-US",Object.assign({timeZone:"UTC"},o||{month:"short",day:"numeric"}))};
  var now=new Date(),t=new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())),nextMon=addDays(t,(8-(t.getUTCDay()||7))%7||0),first=addDays(nextMon,82);
  race.min=iso(first);
  var def=parseDay("2027-03-27");race.value=iso(def>=first?def:first);
  function draw(){
    var w=$("#planwarn");
    if(!race.value||race.value<race.min){w.hidden=false;w.textContent="This plan needs a full 12 weeks. Pick a race on or after "+f(first,{month:"long",day:"numeric",year:"numeric"})+".";return}
    w.hidden=true;
    var p=buildPlan(+base.value,race.value),peak=Math.max.apply(null,p.map(function(x){return x.miles}));
    $("#weeks").innerHTML=p.map(function(x){return '<article class="wk'+(x.easy?" easy":"")+(x.race?" race":"")+'"><header><span class="num">Week '+x.n+'</span><span><span class="mi">'+(x.race?"Race week":x.miles+" miles")+'</span> &middot; starts '+f(x.start)+'</span></header><div class="days">'+x.days.map(function(m,i){var r=x.race&&i===x.raceDay;return '<div class="day'+(r?" racec":m&&i===5&&!x.race?" long":!m?" off":"")+'">'+D[i]+"<b>"+(r?"50K":m||"rest")+"</b></div>"}).join("")+"</div><p>"+x.note+"</p></article>"}).join("");
    var W=Math.max(320,$("#profile").clientWidth||900),H=W<600?170:200,fs=W<600?13:17,b=H-26,X=function(i){return 14+i*(W-28)/11},Y=function(m){return b-(m/peak)*(b-34)},pts=p.map(function(x,i){return X(i)+","+Y(x.miles)});
    $("#profile").innerHTML='<svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="Weekly miles: '+p.map(function(x){return x.miles}).join(", ")+'"><polygon points="'+X(0)+","+b+" "+pts.join(" ")+" "+X(11)+","+b+'" fill="#92be2b" opacity=".22"/><polyline points="'+pts.join(" ")+'" fill="none" stroke="#92be2b" stroke-width="3"/>'+p.map(function(x,i){return '<circle cx="'+X(i)+'" cy="'+Y(x.miles)+'" r="'+(x.race?8:5)+'" fill="'+(x.race?"#92be2b":"#d4d4d4")+'"/><text x="'+X(i)+'" y="'+(Y(x.miles)-11)+'" text-anchor="middle" font-size="'+fs+'" font-weight="700" fill="#f5f5f5">'+x.miles+"</text>"+'<text x="'+X(i)+'" y="'+(H-4)+'" text-anchor="middle" font-size="'+fs+'" fill="#a3a3a3">'+x.n+"</text>"}).join("")+"</svg>";
    $("#sum").textContent="Starts Monday, "+f(p[0].start,{month:"long",day:"numeric"})+". Peaks at "+p[9].miles+" miles with a "+p[9].days[5]+"-mile long run. Race day is "+f(parseDay(race.value),{weekday:"long",month:"long",day:"numeric",year:"numeric"})+".";
  }
  base.addEventListener("change",draw);race.addEventListener("change",draw);draw();
  $("#print").addEventListener("click",function(){window.print()});
  wire($("#signup"),"plan",function(){return{email:$("#email").value,base:+base.value,race:race.value}},function(j,fm){say(fm.querySelector(".msg"),j.already?"We sent a fresh copy with these dates. Check your inbox.":"On its way. Check your inbox (and spam) for your plan and calendar file.",true)});
  var q=$("#signup2");if(q)wire(q,"plan",function(){return{email:q.email.value,base:+base.value,race:race.value}},function(j,fm){say(fm.querySelector(".msg"),j.already?"We sent a fresh copy with these dates. Check your inbox.":"On its way. Check your inbox (and spam) for your plan and calendar file.",true)});
})();
/* New Year start (Jan 4, 2027) and ?race=YYYY-MM-DD links from the race guides. Runs after app.js has set race.min and drawn the plan. */
(function(){
  var race=document.getElementById("race");if(!race)return;
  var NY="2027-03-27",box=document.getElementById("ny"),btn=document.getElementById("nybtn"),q=new URLSearchParams(location.search);
  function set(v){if(!/^\d{4}-\d{2}-\d{2}$/.test(v||"")||v<race.min)return false;race.value=v;race.dispatchEvent(new Event("change"));return true}
  var r=q.get("start")==="jan4"?NY:q.get("race");
  if(r&&set(r)&&q.get("for")){var fr=document.getElementById("forrace");if(fr){fr.textContent="Dates set for "+q.get("for").slice(0,60)+". Change the race day below if yours is different.";fr.hidden=false}}
  // A Jan 4 start only works while a Mar 27 race is still 12 full weeks away.
  if(box&&race.min<=NY){box.hidden=false;if(btn)btn.addEventListener("click",function(){if(set(NY)){var s=document.getElementById("sum");if(s)s.scrollIntoView({behavior:"smooth",block:"start"})}})}
})();
/* Test 426 (Dec 23 2026): "Add all 12 weeks to my calendar". Runs after app.js and newyear.js. The file comes from ms-club, so it opens inside phone apps too. */
(function(){
  var a=document.getElementById("calbtn"),base=document.getElementById("base"),race=document.getElementById("race"),m=document.getElementById("calmsg");if(!a||!base||!race)return;
  var q=new URLSearchParams(location.search),test=/utm_source=aimax_check|[?&]test=1/.test(location.search)||/AIMaxSiteCheck/.test(navigator.userAgent);
  // links inside the calendar carry the weekly miles too, so the page shows the same plan
  if(/^(20|25|30|35)$/.test(q.get("base")||"")&&base.value!==q.get("base")){base.value=q.get("base");base.dispatchEvent(new Event("change"))}
  // A link from inside the calendar comes back during the 12 weeks, when that race day is too close for a new plan. Show the runner's own plan anyway.
  var r=q.get("race")||"",now=new Date(),today=iso(new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())));
  if(q.get("utm_source")==="calendar"&&/^\d{4}-\d{2}-\d{2}$/.test(r)&&r>=today&&r<race.min){
    race.min=r;race.value=r;race.dispatchEvent(new Event("change"));
    var s=buildPlan(+base.value,r)[0].start,wk=Math.floor((parseDay(today)-s)/6048e5)+1,fr=document.getElementById("forrace");
    if(fr){fr.textContent="This is your plan. You're in week "+Math.max(1,Math.min(12,wk))+" of 12.";fr.hidden=false}
    a.parentNode.hidden=true;var n=document.getElementById("calnote");if(n)n.hidden=true;return;
  }
  function ok(){return race.value&&race.value>=race.min}
  function set(){a.href="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-club?route=ics&base="+base.value+"&race="+race.value;if(!m.hidden)m.hidden=true}
  base.addEventListener("change",set);race.addEventListener("change",set);set();
  a.addEventListener("click",function(e){
    if(!ok()){e.preventDefault();m.className="msg err";m.textContent="Pick a later race day first. The plan needs a full 12 weeks.";m.hidden=false;return}
    try{if(window.axEv)axEv("plan_ics",(test?"test:":"")+base.value+":"+race.value)}catch(_){}
    m.className="msg ok";m.textContent=/iPhone|iPad/.test(navigator.userAgent)?"Your calendar opens next. Tap Add All.":"If a file downloads, open it and choose your calendar.";m.hidden=false;
  });
})();
