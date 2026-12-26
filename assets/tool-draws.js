/* Lottery results days: ticks, countdown, calendar, what next. The same dates stand in the page's text; change both together. The names in the calendar file live in races-cal ?route=draws. (builder Dec 25 2026) */
(function(){
"use strict";
var R=[{"s":"crazy-mountain-100","n":"Crazy Mountain 100","d":"2026-12-31","z":"","race":"2027-07-30","w1":"2027-02-08","w":24,"g":"/races/crazy-mountain-100/"},
{"s":"kettle-moraine-100","n":"Kettle Moraine 100","d":"2027-01-01","z":"2027-01-01T17:00Z","race":"2027-06-12","w1":"2026-12-21","w":24,"g":"/races/kettle-moraine-100/"},
{"s":"leadville-100","n":"Leadville 100","d":"2027-01-06","z":"","race":"2027-08-21","w1":"2027-03-01","w":24,"g":"/races/leadville-100/"},
{"s":"vermont-100","n":"Vermont 100","d":"2027-01-10","z":"","race":"2027-07-17","w1":"2027-01-25","w":24,"g":"/races/vermont-100/"},
{"s":"moab-240","n":"Moab 240","d":"2027-01-12","z":"2027-01-12T17:00Z","race":"2027-10-08","w1":"2027-04-19","w":24,"g":"/races/moab-240/"},
{"s":"cascade-crest-100","n":"Cascade Crest 100","d":"2027-01-15","z":"","race":"2027-07-16","w1":"2027-01-25","w":24,"g":"/races/cascade-crest-100/"},
{"s":"waldo-100k","n":"Waldo 100K","d":"2027-01-22","z":"","race":"2027-08-07","w1":"2027-03-15","w":20,"g":"/races/waldo-100k/"},
{"s":"superior-100","n":"Superior 100","d":"2027-01-25","z":"","race":"2027-09-10","w1":"2027-03-22","w":24,"g":"/races/superior-100/","by":1},
{"s":"wasatch-100","n":"Wasatch Front 100","d":"2027-01-30","z":"","race":"2027-09-10","w1":"2027-03-22","w":24,"g":"/races/wasatch-100/"},
{"s":"utmb","n":"UTMB","d":"2027-02-02","z":"2027-02-02T10:00Z","race":"2027-08-25","w1":"2027-03-08","w":24,"g":"/races/missed-utmb-lottery-2027/"},
{"s":"badwater-135","n":"Badwater 135","d":"2027-02-07","z":"2027-02-07T16:00Z","race":"2027-07-19","w1":"2027-02-01","w":24,"g":"/races/badwater-135/"}];
var $=function(i){return document.getElementById(i)},DAY=864e5,q=new URLSearchParams(location.search),KEY="ms-draws-2027",UA=navigator.userAgent,DROID=/Android/i.test(UA),INAPP=/Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok/i.test(UA);
var S={on:[],res:{}};try{var o=JSON.parse(localStorage.getItem(KEY)||"{}");if(Array.isArray(o.on))S.on=o.on.filter(function(s){return by(s)});if(o.res&&typeof o.res==="object")Object.keys(o.res).forEach(function(s){if(by(s)&&/^(in|out)$/.test(o.res[s]))S.res[s]=o.res[s]})}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function by(s){for(var i=0;i<R.length;i++)if(R[i].s===s)return R[i]}
function ev(e,l){try{if(window.axEv)axEv(e,l)}catch(x){}}
function today(){var t=q.get("today");if(/^\d{4}-\d\d-\d\d$/.test(t||""))return t;var d=new Date();return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function ms(s){return Date.parse(s+"T00:00:00Z")}
function gap(a,b){return Math.round((ms(b)-ms(a))/DAY)}
function long(s,y){return new Date(ms(s)).toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:y?"numeric":undefined,timeZone:"UTC"})}
function el(t,h){var e=document.createElement(t);e.innerHTML=h;return e}
function left(r){var n=gap(today(),r.d);return n>1?"in "+n+" days":n===1?"tomorrow":n===0?(r.by?"last day":"today"):"look now"}
/* the hour of the draw in the runner's own zone, only if it reads differently from the page */
function local(r){if(!r.z)return"";try{var d=new Date(r.z),t=d.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}),day=d.toLocaleDateString("en-US",{month:"short",day:"numeric"}),own=new Date(ms(r.d)).toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone:"UTC"});return t+(day===own?"":" on "+day)+" your time"}catch(e){return""}}
function next(){var t=today(),mine=R.filter(function(r){return S.on.indexOf(r.s)>-1&&r.d>=t&&!S.res[r.s]}),a=mine.length?mine:R.filter(function(r){return r.d>=t}),n=$("next");
  if(!a.length){n.innerHTML="All eleven are out. Look for yours below, then see <a href=\"/races/100-mile-races-still-open-2027/\">which races still take runners</a>.";return}
  var r=a[0],d=gap(t,r.d);n.innerHTML=(mine.length?"Your next one: ":"Next up: ")+"<b>"+r.n+"</b> "+(d===0?(r.by?"by the end of today":"today"):d===1?(r.by?"by tomorrow":"tomorrow"):(r.by?"by ":"on ")+long(r.d)+", in "+d+" days")+"."}
function stamp(r){return r.d.replace(/-/g,"")+(r.z?"T"+r.z.slice(11,16).replace(":",""):"")+"_"+r.s}
function picked(){var t=today(),a=R.filter(function(r){return r.d>=t}),m=a.filter(function(r){return S.on.indexOf(r.s)>-1});return m.length?m:a}
var CAL="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-cal?route=draws&d=";
function gcal(r){var p=r.d.replace(/-/g,""),e=new Date(ms(r.d)+DAY).toISOString().slice(0,10).replace(/-/g,""),z=r.z?r.z.slice(0,16).replace(/[-:]/g,"")+"00Z":"",z2=r.z?new Date(Date.parse(r.z)+36e5).toISOString().slice(0,19).replace(/[-:]/g,"")+"Z":"";
  return"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(r.n+(r.s==="badwater-135"?": field announced":": lottery results"))+"&dates="+(z?z+"/"+z2:p+"/"+e)+"&details="+encodeURIComponent("Where to look and what to do next: https://100milesupply.com/races/ultra-lottery-results-2027/?utm_source=calendar&utm_medium=google&utm_campaign=draws2027#"+r.s)}
function cal(){var a=picked(),c=$("cal"),o=$("other");if(!a.length){c.hidden=o.hidden=true;return}c.hidden=false;
  c.href=CAL+a.map(stamp).join("~");c.textContent=a.length===1?"Put this day in my calendar":S.on.indexOf(a[0].s)>-1?"Put my "+a.length+" days in my calendar":a.length===R.length?"Put all "+a.length+" days in my calendar":"Put the "+a.length+" days left in my calendar";
  o.hidden=false;o.target="_blank";o.href=gcal(a[0]);o.textContent="Use Google Calendar? Add "+a[0].n}
function list(){var t=today();[].forEach.call(document.querySelectorAll("#list li"),function(li){var r=by(li.dataset.s),on=S.on.indexOf(r.s)>-1;li.className=(on?"on":"")+(r.d<t?" past":"");li.querySelector("input").checked=on;li.querySelector(".lf").textContent=S.res[r.s]==="in"?"you're in":S.res[r.s]==="out"?"not this time":left(r);
  var tm=li.querySelector(".tm");if(!tm.dataset.t)tm.dataset.t=tm.textContent;var l=local(r);tm.textContent=l?tm.dataset.t+(tm.dataset.t.indexOf(l.replace(" your time",""))>-1?"":", "+l):tm.dataset.t})}
function plan(r){var t=today(),w=gap(t,r.w1),days=gap(t,r.race),wk=Math.floor(days/7),h;
  h="<p><b>Race day is "+(wk>1?wk+" weeks":days+" days")+" away.</b> "+(w>0?"A "+r.w+"-week plan starts "+long(r.w1)+".":"A "+r.w+"-week plan would have started "+long(r.w1)+", so start this week from what you run now.")+"</p>";
  h+="<p>"+(r.s==="utmb"?"":"<a href=\"/races/finish-time-calculator/?race="+r.s+"\">Work out your finish time for "+r.n+"</a><br><a href=\""+r.g+"#cutoffs\">See the cutoffs</a><br>")+(DROID?"<a href=\"/races/when-to-start-training-for-a-100-miler/\">See every date of the plan</a>":"<a href=\"https://apps.apple.com/us/app/100-mile-coach/id6773119878?pt=128939698&ct=draws2027&mt=8\">Build the weeks in 100 Mile Coach, our iPhone app</a>")+"</p>";return h}
function no(r){return"<p><b>There are other start lines.</b> <a href=\"/races/100-mile-races-still-open-2027/\">See the 100-mile races that still take runners</a>"+(document.body&&r.s!=="utmb"&&r.s!=="moab-240"&&r.s!=="badwater-135"?", or <a href=\""+r.g+"#plan-b\">races like "+r.n+"</a>":"")+".</p>"}
function cards(){R.forEach(function(r){var c=$(r.s);if(!c)return;var b=c.querySelector(".btnrow"),x=c.querySelector(".nx"),v=S.res[r.s];b.hidden=!v&&gap(today(),r.d)>(r.by?10:0);
  [].forEach.call(b.querySelectorAll("button"),function(k){k.setAttribute("aria-pressed",String(v===k.dataset.r))});x.hidden=!v;x.innerHTML=v==="in"?plan(r):v==="out"?no(r):""})}
function mine(){var m=$("mine"),a=R.filter(function(r){return S.on.indexOf(r.s)>-1});m.hidden=!a.length;m.innerHTML=a.length?"What happens after the draw:<br>"+a.map(function(r){return"<a href=\"#"+r.s+"\">"+r.n+"</a>"}).join(" "):""}
function all(){next();list();cal();mine();cards()}
$("list").addEventListener("change",function(e){var s=e.target.value;if(!by(s))return;var i=S.on.indexOf(s);if(e.target.checked){if(i<0)S.on.push(s);ev("plan_draw_start",s)}else if(i>-1)S.on.splice(i,1);save();all()});
$("details").addEventListener("click",function(e){var b=e.target.closest("button[data-r]");if(!b)return;var s=b.closest(".dr").id,v=b.dataset.r;if(S.res[s]===v)delete S.res[s];else{S.res[s]=v;ev("plan_draw_"+v,s)}save();all()});
function copy(t,ok){var n=$("calnote"),say=function(m){n.hidden=false;n.textContent=m;n.style.color="#a9cf4b";n.scrollIntoView({block:"nearest",behavior:"smooth"})},f=function(){window.prompt("Copy this link:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){say(ok)},f);else f()}
var PAGE="https://100milesupply.com/races/ultra-lottery-results-2027/";
$("cal").addEventListener("click",function(e){ev("plan_ics","draws:"+picked().length+(DROID?":android":"")+(INAPP?":inapp":""));if(INAPP&&!DROID){e.preventDefault();copy(PAGE+"#list","This app's browser often can't open a calendar file. The link is copied: paste it in Safari, tick your races and tap the button there.")}});
$("other").addEventListener("click",function(){ev("plan_ics","draws:google"+(DROID?":android":""))});
$("share").addEventListener("click",function(){var u=PAGE+"?utm_source=share";if(navigator.share)navigator.share({title:"Ultra lottery results 2027",text:"When each ultra lottery tells you, and what to do next",url:u}).catch(function(){});else copy(u,"Link copied.")});
if(DROID){$("appios").hidden=true;$("appdroid").hidden=false}
document.addEventListener("visibilitychange",function(){if(!document.hidden)all()});window.addEventListener("pageshow",function(e){if(e.persisted)all()});
all();
})();
