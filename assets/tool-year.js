/* A year of miles: goal, miles a week by month, one-number log, milestones, calendar, print, share card. Rules of thumb are explained on the page; change both together. (builder Dec 25 2026) */
(function(){
"use strict";
var $=function(i){return document.getElementById(i)},q=new URLSearchParams(location.search),sent={};
var now=/^\d{4}-\d\d-\d\d$/.test(q.get("today")||"")?new Date(q.get("today")+"T12:00:00"):new Date();
var MON=["January","February","March","April","May","June","July","August","September","October","November","December"];
var UP=1.35; // most a week may grow from one month to the next: 35 percent a month is under 10 percent a week
var PATH="/races/1000-miles-in-a-year/",key=function(y){return"year-miles-"+y};
/* December plans the year that comes, unless this browser or the opened link holds miles of the year that ends. */
var Y=now.getFullYear(),LINK=(function(){var m=/#t=([^&]+)/.exec(location.hash);try{return m?unpack(decodeURIComponent(m[1])):null}catch(_){return null}})();
if(now.getMonth()===11){var h0=null,has=function(o){return o&&(o.y===Y||!o.y)&&Object.keys(o.h).length};try{h0=unpack(localStorage.getItem(key(Y))||"")}catch(_){}if(!has(h0)&&!has(LINK))Y++}
var N=Math.round((Date.UTC(Y+1,0,1)-Date.UTC(Y,0,1))/864e5);
var TODAY=Math.round((Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(Y,0,1))/864e5)+1; // 1..365, 0 or less before the year starts
var S={g:1000,u:"mi",b:null,f:4,a:[0,0],h:{}}; // goal, unit, normal week, runs a week, where the plan started [day,total], year total by day
function ev(n,l){try{if(window.axEv)axEv(n,l)}catch(_){}}
function once(n,l){if(!sent[n]){sent[n]=1;ev(n,l)}}
function r1(n){return Math.round(n*10)/10}
function big(n){return Math.round(n).toLocaleString("en-US")}
function fmt(n){n=r1(n);return n>=1000?n.toLocaleString("en-US"):String(n)}
function dist(n){return fmt(n)+(S.u==="km"?" km":r1(n)===1?" mile":" miles")}
function unit(){return S.u==="km"?"km":"miles"}
function date(d){return new Date(Date.UTC(Y,0,d))}
function day(d){var x=date(d);return MON[x.getUTCMonth()]+" "+x.getUTCDate()}
function mEnd(m){return Math.round((Date.UTC(Y,m+1,1)-Date.UTC(Y,0,1))/864e5)}
function mOf(d){return date(Math.min(N,Math.max(1,d))).getUTCMonth()}
function days(){return Object.keys(S.h).map(Number).sort(function(a,b){return a-b})}
function total(){var k=days();return k.length?S.h[k[k.length-1]]:0}
/* year total on a day in the past: a straight line between the numbers the runner gave */
function at(d){var p=[0,0],k=days(),i;for(i=0;i<k.length;i++){if(k[i]>=d){var a=k[i]-p[0];return a?p[1]+(S.h[k[i]]-p[1])*(d-p[0])/a:S.h[k[i]]}p=[k[i],S.h[k[i]]]}return p[1]}

/* ---- the plan: the miles left, month by month. Starts just above the normal week and grows until the year adds up ---- */
function rates(from,left,base){
  var out=[],m,s,e,tot=0,p,lo,hi,i,sum=function(x){return out.reduce(function(t,o){return t+Math.min(x,o.cap)*o.d/7},0)};
  for(m=mOf(from);m<12&&from<=N;m++){s=Math.max(from,m?mEnd(m-1)+1:1);e=mEnd(m);out.push({m:m,s:s,e:e,d:e-s+1,cap:1e9});tot+=e-s+1}
  if(!tot||left<=0)return{w:out.map(function(o){o.w=0;return o}),flat:true,avg:0,top:0,hard:false};
  var avg=left/tot*7,start=base==null?1e9:Math.max(base*1.1,S.u==="km"?8:5),flat=start>=avg,hard=false;
  if(!flat){out.forEach(function(o,k){o.cap=start*Math.pow(UP,k)});if(sum(1e9)<left){hard=true;out.forEach(function(o){o.cap=1e9})}}
  lo=0;hi=1e5;for(i=0;i<80;i++){p=(lo+hi)/2;if(sum(p)<left)lo=p;else hi=p}
  out.forEach(function(o){o.w=Math.min(p,o.cap)});return{w:out,flat:flat,avg:avg,top:p,hard:hard}}
function walk(R,t0){return function(d){var t=t0;R.w.forEach(function(o){if(d>=o.s)t+=o.w*(Math.min(d,o.e)-o.s+1)/7});return t}}
/* once three weeks are logged, the last four weeks say more than the box "normal week" */
function base(){var k=days(),l=k[k.length-1],from=Math.max(S.a[0],k[0]===l?l:0,l-28);return k.length>1&&l-from>=21?(S.h[l]-at(from))/(l-from)*7:S.b}
var P;
function plan(){var d=total(),from=Math.max(1,S.h[TODAY]!=null?TODAY+1:TODAY),R=rates(from,Math.max(0,S.g-d),base());return{R:R,from:from,left:Math.max(0,S.g-d),cum:walk(R,d),old:walk(rates(S.a[0]+1,S.g-S.a[1],S.b),S.a[1])}}
/* expected total at the end of day d: what happened, then what's planned */
function exp(d){return d<P.from?at(d):P.cum(d)}
function when(x){if(x>S.g+.01)return null;for(var d=1;d<=N;d++)if(exp(d)>=x-.02)return d;return null}

/* ---- keep it: this browser, or the link the runner sends to themselves ---- */
function pack(short){var k=days();if(short)k=k.slice(-1);return[S.g,S.u==="km"?"k":"m",S.b==null?"x":S.b,S.f,S.a[0]+"-"+S.a[1],k.map(function(d){return d+"-"+S.h[d]}).join("_"),Y].join("~")}
function unpack(t){var p=String(t).split("~"),g=+p[0],r;if(p.length<6||!(g>=50&&g<=9999))return null;
  r={g:Math.round(g),y:+p[6]||0,u:p[1]==="k"?"km":"mi",b:p[2]==="x"||!(+p[2]>=0&&+p[2]<=200)?null:+p[2],f:+p[3]>=1&&+p[3]<=7?Math.round(+p[3]):4,a:[0,0],h:{}};
  var a=p[4].split("-");if(+a[0]>=0&&+a[0]<=366&&+a[1]>=0&&+a[1]<=99999)r.a=[+a[0],+a[1]];
  p[5].split("_").forEach(function(x){var z=x.split("-"),d=+z[0],m=+z[1];if(x&&d>=1&&d<=366&&m>=0&&m<=99999)r.h[d]=m});return r}
function save(){try{localStorage.setItem(key(Y),pack())}catch(_){}}
function load(){var a=null,b=LINK;try{a=unpack(localStorage.getItem(key(Y))||"")}catch(_){}
  if(b){if(b.y&&b.y!==Y){b.h={};b.a=[0,0]}try{history.replaceState(null,"",location.pathname+location.search)}catch(_){}} // miles of another year stay there, the goal comes along
  // a phone with miles of its own keeps its plan and takes over the later total; one without takes everything from the link
  if(a&&b&&Object.keys(a.h).length){var top=0,k;for(k in a.h)top=Math.max(top,+k);for(k in b.h)if(+k>top&&a.u===b.u)a.h[k]=b.h[k];S=a}else if(a||b)S=b||a;if(b)save();return!!(a||b)}
function sync(){if(!q.get("today")&&new Date().toDateString()!==now.toDateString()){location.reload();return}var t=null;try{t=localStorage.getItem(key(Y))}catch(_){}if(!t||t===pack())return;t=unpack(t);if(t){S=t;draw()}}
function myLink(){return location.origin+PATH+"#t="+pack()}

/* ---- words ---- */
function verdict(){
  var avg=S.g/N*7,b=S.b,t=big(S.g)+" "+unit()+" in "+Y+" is "+fmt(avg)+" a week, or "+(Math.round(S.g/N*100)/100)+" a day. ",R=days().length?rates(S.a[0]+1,S.g-S.a[1],S.b):P.R,k=S.u==="km"?1.609:1;
  if(b==null)return t+"Pick your normal week above and the plan starts from there.";
  if(b>=avg*.92)return t+"You already run about that much, so this is a year of not skipping.";
  if(R.hard||R.top>45*k&&R.top>b*2)return t+"That's a very big year from "+fmt(b)+" a week"+(R.hard?"":", with "+fmt(R.top)+" a week by the end")+". A smaller number you finish beats a big one you drop in March."+(S.g>500*k?" Try "+(S.u==="km"?"1,000 km":S.g>1000?"1,000":"500")+", or walk part of it.":"");
  if(!b)return t+"If you don't run yet, walk it. You start at about "+fmt(R.w[0].w)+" a week and reach "+fmt(R.top)+". Walking counts.";
  return t+"You run "+fmt(b)+" now. So you start at about "+fmt(R.w[0].w)+" and build to "+fmt(R.top)+(R.w[0].w<avg*.8?", instead of jumping to "+fmt(avg)+" on day one.":".")}
function status(){
  var d=total(),any=days().length;
  if(d>=S.g)return["That's "+big(S.g)+". You did it.",dist(d)+" in "+Y+(TODAY<=N?", with "+(N-TODAY)+" days to spare. Want more? Pick a bigger number.":".")];
  if(TODAY>N)return[Y+" is over","You covered "+dist(d)+" of "+big(S.g)+". That still counts."];
  var w=P.R.w[0]?P.R.w[0].w:0,run=" For example "+S.f+(S.f>1?" runs":" run")+" of "+fmt(w/S.f)+".";
  if(TODAY<1)return[big(S.g)+" "+unit()+", from January 1","It starts "+(TODAY===0?"tomorrow":"in "+(1-TODAY)+" days")+". Your first weeks are about "+dist(w)+" each."+run];
  if(P.from>N)return[fmt(d)+" of "+dist(S.g),"That was the last day of the year."];
  var x=d-P.old(S.h[TODAY]!=null?TODAY:TODAY-1),tol=Math.max(2,S.g/N*2);
  return[any?fmt(d)+" of "+dist(S.g):big(S.g)+" "+unit()+", "+(N-TODAY+1)+" days left",(any?(x>=tol?"You're "+dist(x)+" ahead of the plan. ":x<=-tol?"You're "+dist(-x)+" behind the plan"+(N-P.from<6?". ":", and the weeks below already make up for it. "):"You're on plan. "):"")+(N-P.from<6?dist(P.left)+" to go in "+(N-P.from+1)+(N===P.from?" day.":" days."):(!any&&TODAY===1?"Your first":"The next")+" 7 days: about "+dist(w)+"."+run)+(any||TODAY<2?"":" Ran already this year? Set your total below.")+(P.R.hard&&any||w>(S.u==="km"?130:80)?" That's a lot. Nobody is checking if you lower the goal.":"")]}

/* ---- drawing ---- */
function seg(id,opts,get,set){var el=$(id);el.textContent="";opts.forEach(function(o){var b=document.createElement("button");b.type="button";b.textContent=o[1];b.setAttribute("aria-pressed",String(get(o[0])));b.onclick=function(){set(o[0]);once("plan_year_start",id+":"+o[1]);save();draw();var n=[].filter.call($(id).children,function(c){return c.textContent===o[1]})[0];if(n)n.focus({preventScroll:true})};el.appendChild(b)})}
function months(){var a=[],m,p=0;for(m=0;m<12;m++){var e=mEnd(m),s=m?mEnd(m-1)+1:1,c=Math.round(exp(e)),o=P.R.w.filter(function(x){return x.m===m})[0];a.push({m:m,mi:c-p,to:c,w:o?o.w:(exp(e)-exp(s-1))/(e-s+1)*7,done:Math.max(0,at(Math.min(e,P.from-1))-at(s-1)),past:e<P.from,now:TODAY>=s&&TODAY<=e});p=c}return a}
function bars(M){
  var W=Math.max(290,$("bars").clientWidth||620),H=190,g=W<480?4:9,w=(W-11*g)/12,top=Math.max.apply(null,M.map(function(x){return x.mi}))||1,s="";
  M.forEach(function(x,i){var X=i*(w+g),h=Math.max(2,x.mi/top*(H-46)),d=Math.min(h,x.done/top*(H-46));s+='<rect x="'+X.toFixed(1)+'" y="'+(H-24-h).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="4" fill="'+(x.past?"#5d6a45":"#475d18")+'"/>'+(d>.5?'<rect x="'+X.toFixed(1)+'" y="'+(H-24-d).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+d.toFixed(1)+'" rx="4" fill="#92be2b"/>':"")+'<text x="'+(X+w/2)+'" y="'+(H-30-h)+'" text-anchor="middle" font-size="'+(W<480?12:14)+'" font-weight="700" fill="#f3f6ea">'+x.mi+'</text><text x="'+(X+w/2)+'" y="'+(H-6)+'" text-anchor="middle" font-size="'+(W<480?12:14)+'" font-weight="'+(x.now?800:600)+'" fill="'+(x.now?"#fff":"#b4bda1")+'">'+MON[x.m].slice(0,W<480?1:3)+"</text>"});
  return'<svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="'+unit()+" per month: "+M.map(function(x){return MON[x.m]+" "+x.mi}).join(", ")+'">'+s+"</svg>"}
// The same total as a walk up the Pacific Crest Trail (the film of Jan 2 2027). Official 2025 mile marks, PCTA, CC BY 4.0, read Dec 26 2026
var PCT=[[180,"Mountains above Palm Springs",""],[342,"Cajon Pass",""],[705,"Kennedy Meadows",""],[780,"Forester Pass, the highest point",""],[944,"Tuolumne Meadows, Yosemite",""],[1093,"Echo Lake, near Lake Tahoe",""],[1693,"Oregon",""],[2150,"Washington",""],[2655,"Canada",""]];
var MARK=[[26.2,"The length of a marathon",""],[100.2,"Western States 100","western-states-100"],[135,"Badwater 135","badwater-135"],[241.8,"Moab 240","moab-240"],[253.5,"Cocodona 250","cocodona-250"]]; // miles from our race data, Dec 25 2026
function marks(){
  var k=S.u==="km"?1.609344:1,L=MARK.filter(function(x){return x[0]*k<S.g*.93}).map(function(x){return[x[0]*k,x[1],x[2]]});
  if(S.g/2>L.reduce(function(t,x){return Math.max(t,x[0])},0)*1.05)L.push([S.g/2,"Halfway",""]);L.push([S.g,big(S.g)+" "+unit(),""]);
  list("marks",L);var T=PCT.filter(function(x){return x[0]*k<=S.g}).map(function(x){return[x[0]*k,x[1],x[2]]});if($("pct")){$("pctbox").hidden=!T.length;list("pct",T)}}
function list(id,L){var ul=$(id);ul.textContent="";L.forEach(function(x){var d=when(x[0]),li=document.createElement("li"),n=document.createElement(x[2]?"a":"b"),s=document.createElement("span"),ok=total()>=x[0]-.05;n.textContent=x[1]+(x[1].indexOf(unit())<0?", "+dist(x[0]):"");if(x[2])n.href="/races/"+x[2]+"/";s.textContent=d?(ok?"Reached ":"")+day(d):"Not this year";if(ok)li.className="ok";li.appendChild(n);li.appendChild(s);ul.appendChild(li)})}
function draw(){
  P=plan();var st=status(),d=total(),M=months(),k=S.u==="km",G=k?[500,1000,1500,2027]:[500,1000,1500,2027];if(Y!==2027)G[3]=Y;
  seg("goal",G.map(function(v){return[v,big(v)]}),function(v){return S.g===v},function(v){S.g=v});
  seg("unit",[["mi","Miles"],["km","Kilometers"]],function(v){return S.u===v},function(v){if(S.u===v)return;var f=v==="km"?1.609344:1/1.609344;S.u=v;S.b=S.b==null?null:v==="km"?({0:0,5:8,10:16,15:24,20:32,25:40,30:48})[S.b]:({0:0,8:5,16:10,24:15,32:20,40:25,48:30})[S.b];for(var x in S.h)S.h[x]=r1(S.h[x]*f);S.a=[S.a[0],r1(S.a[1]*f)]});
  seg("wk",(k?[0,8,16,24,32,40,48]:[0,5,10,15,20,25,30]).map(function(v,i){return[v,v+(i===6?"+":"")]}),function(v){return S.b===v},function(v){S.b=v});
  seg("fr",[[2,"2"],[3,"3"],[4,"4"],[5,"5"],[6,"6"],[7,"7"]],function(v){return S.f===v},function(v){S.f=v});
  if(document.activeElement!==$("own"))$("own").value=G.indexOf(S.g)<0?S.g:"";
  $("wkl").textContent=(k?"Kilometers":"Miles")+" in a normal week now";$("verdict").textContent=verdict();$("st").textContent=st[0];$("su").textContent=st[1];$("bars").innerHTML=bars(M);
  $("bar").style.width=Math.min(100,d/S.g*100)+"%";$("barw").hidden=!d;$("mh").textContent=k?"Kilometers":"Miles";
  $("rows").innerHTML=M.map(function(x){return"<tr"+(x.now?' class="now"':"")+"><td>"+MON[x.m]+"</td><td>"+fmt(x.w)+"</td><td>"+big(x.mi)+"</td><td>"+big(x.to)+"</td></tr>"}).join("");
  top();marks();logbox();$("share").textContent=d>0?"Share my progress":"Share that I'm in";calbox();sheets();bar()}
/* the first screen follows the goal: headline, the number a week, and the ready chart (PDF files exist for the four buttons, in miles and km, 2027) */
var FIRST=null;
function top(){
  var h=$("h1y"),l=$("ldy"),k=S.u==="km",u=k?"km":"miles",w=S.g/N*7,ready=Y===2027&&[500,1000,1500,2027].indexOf(S.g)>=0,f="/races/assets/2027-"+S.g+(k?"-km":"-mile")+"-chart",i=$("pdfi"),g=big(S.g)+(k?" km":"-mile");
  if(!h||!l)return;if(!FIRST)FIRST=[$("pdf1").textContent,$("pdfs").textContent];
  h.textContent="Run "+big(S.g)+" "+u+" in "+Y;l.textContent="That's "+fmt(w)+" "+u+" a week, or "+(Math.round(S.g/N*100)/100)+" a day.";
  $("pdf1").textContent=ready?FIRST[0]:"Just a chart? Print "+big(S.g)+" "+u;$("pdf1").href=ready?f+".pdf":"#printable";
  /* Jan 1 2027: every ready goal has its own mountain trail (500, 1,000, 1,500, 2,027; miles and km); another goal keeps the boxes only */
  ["tr0","tr1","tr2","tr3","tr4"].forEach(function(x){if(!(x=$(x)))return;x.style.display=ready?x.id==="tr4"?"inline-block":"block":"none";if(x.href&&ready)x.href=f.replace("/races/assets/2027-","/img/charts/").replace("-chart","-tracker-2027-mountain-trail")+".pdf"});
  if($("tri3")&&ready){var z=f.replace("/races/assets/2027-","/img/charts/").replace("-chart","-tracker-2027-mountain-trail"),s1=S.g===500?5:S.g===1000?10:S.g===1500?15:20;if($("tri3").getAttribute("src")!==z+".webp"){$("tri3").src=z+".webp";$("tri0").src=z+"-small.webp";$("tri3").alt="Printable "+big(S.g)+" "+(k?"km":"mile")+" challenge tracker for 2027: a mountain trail with "+(S.g===2027?102:100)+" numbered stones to color in, one for every "+s1+" "+u+", the first 23 colored green"}$("tr2").querySelector("p").innerHTML="A mountain with "+(S.g===2027?102:100)+" stones on the way up, one for every <span id=\"tru\">"+s1+" "+u+"</span>"+(S.g===2027?" and the top one for the last 7":"")+". Yours prints in thin lines, so you pick the colors.";$("tr2").querySelector("h2").textContent="Printable "+big(S.g)+"-"+(k?"km":"mile")+" trail to color in"}
  ["wall1","wall2"].forEach(function(x,i){if(x=$(x))x.style.display=S.g===1000&&!k?i?"flex":"inline-block":"none"});
  $("pdft").textContent="Printable "+(ready?g:"1,000-mile")+" tracker";
  if(!ready)f="/races/assets/2027-1000-mile-chart";$("pdf2").href=$("pdf3").href=f+".pdf";
  var n=ready?S.g:1000,q=ready&&k?"km":"miles",per=n<=600?5:n<=1000?10:20,c=Math.ceil(n/per);$("pdfs").textContent=n===1000&&q==="miles"?FIRST[1]:"One page for the fridge: "+c+" boxes to color in, one for every "+per+" "+q+", and a line for each week of 2027.";
  if(i&&i.getAttribute("src")!==f+".webp"){i.src=f+".webp";i.alt="Printable "+big(n)+" "+q+" in 2027 chart: "+c+" boxes to color in, one for every "+per+" "+q+", and a line to write down each week"}}
/* Somebody who comes back, or scans the code on a printed chart, sees the total and the box to log first; the goal and the rest follow below. */
function front(){
  if(!(had||PAPER)||TODAY<1||TODAY>N)return;
  var log=$("log"),me=log&&log.closest("section"),goal=$("goal").closest("section"),hero=$("h1y")&&$("h1y").closest("section"),x;if(!me||!goal||!hero)return;
  goal.parentNode.insertBefore(me,goal);$("bars").parentNode.insertBefore(log,$("bars"));x=$("pick");if(x){$("verdict").parentNode.insertBefore(x,$("verdict"));x.style.marginTop="20px"}
  me.style.paddingTop="12px";hero.style.paddingBottom="0";x=hero.querySelector(".lead");if(x)x.style.display="none";x=$("chr");if(x)x.style.display="none";
  ev("plan_year_back",PAPER?"paper":days().length?"logged":"plan")}
var mode="add";
function logbox(){
  var can=TODAY>=1&&TODAY<=N;$("log").hidden=!can;$("nolog").hidden=TODAY>=1;$("nolog").textContent="Logging opens on January 1. Until then, put the weeks in your calendar so you find the way back.";if(!can)return;
  seg2("mode",[["add","Add a run"],["set","Set my year total"]]);$("mil").textContent=mode==="add"?(S.u==="km"?"Kilometers":"Miles")+" today, run or walked":(S.u==="km"?"Kilometers":"Miles")+" so far in "+Y;$("mih").hidden=mode==="add";
  $("undo").hidden=!days().length}
function seg2(id,o){var el=$(id);el.textContent="";o.forEach(function(x){var b=document.createElement("button");b.type="button";b.textContent=x[1];b.setAttribute("aria-pressed",String(mode===x[0]));b.onclick=function(){mode=x[0];logbox();$("mi").value="";$("mi").focus()};el.appendChild(b)})}
$("logf").onsubmit=function(e){e.preventDefault();var v=r1(parseFloat(String($("mi").value).replace(",","."))),m=$("lmsg2"),was=total(),n;
  if(!(v>=0)||mode==="add"&&(v<=0||v>250)||v>20000){say(m,mode==="add"?"Type the distance of the run, like 4.5.":"Type your total for the year, like 212.",false);$("mi").focus();return}
  n=mode==="add"?r1(was+v):v;var b4=JSON.stringify([S.a,S.h]);
  if(!days().length&&TODAY>14&&mode==="set")S.a=[TODAY,n]; // joined later in the year: the plan starts from here
  if(!days().length&&TODAY>2&&mode==="add")S.a=[TODAY-1,0]; // a first run after January 2: nobody is behind on day one
  if(mode==="set")for(var k in S.h)if(S.h[k]>n)delete S.h[k]; // a corrected, lower total
  S.h[TODAY]=n;save();undos(undos().concat([[b4,sig()]]).slice(-10));draw();ev("plan_year_log",mode);if(was<S.g&&n>=S.g)ev("plan_year_done",String(S.g));$("mi").value="";say(m,"Saved. "+dist(n)+" so far.",true);$("st").focus({preventScroll:true})};
/* What the log was before each save, so "Take back" removes one entry and not the whole day when somebody logs twice a day (Jan 1 2027). Without a matching record (another phone, another unit) the day goes, as before. */
function sig(){return S.u+JSON.stringify(S.h)}
function undos(L){try{if(L)localStorage.setItem(key(Y)+"-undo",JSON.stringify(L));else L=JSON.parse(localStorage.getItem(key(Y)+"-undo"))}catch(_){}return Array.isArray(L)?L:[]}
$("undo").onclick=function(){var k=days(),L=undos(),x=L.pop(),o=null;if(x&&x[1]===sig())try{o=JSON.parse(x[0])}catch(_){}
  if(o){S.a=o[0];S.h=o[1];undos(L)}else{delete S.h[k[k.length-1]];if(k.length===1)S.a=[0,0]}save();draw();say($("lmsg2"),"The last entry is gone."+(total()?" "+dist(total())+" so far.":""),true)};
$("own").addEventListener("input",function(){var v=Math.round(+this.value);if(v>=50&&v<=9999){S.g=v;once("plan_year_start","own");save();draw()}});
function say(el,t,ok){el.textContent=t;el.className="msg "+(ok?"ok":"err");el.hidden=false}

/* ---- the weeks in the runner's own calendar: races-cal ?route=year makes the file from the link alone ---- */
var CAL="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-cal?route=year",UA=navigator.userAgent,DROID=/Android/i.test(UA),INAPP=/Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok/i.test(UA);
function half(n){return Math.round(n*2)/2}
function weeks(){var a=[],s=P.from,e,t=0,c;if(s>N||!P.left)return a;while(s<=N){e=Math.min(N,s+(7-(date(s).getUTCDay()||7)));c=half(P.cum(e)-total());a.push([s,e,c-t]);t=c;s=e+1}return a}
function iso(d){return date(d).toISOString().slice(0,10)}
/* The file's one alarm rings at 9 AM on its first day (races-cal). After 9 today that would never ring, so the file then starts next Monday (job 1526, Dec 31 2026). */
function rungOut(w){return w[0][0]===TODAY&&(q.get("today")?now:new Date()).getHours()>=9}
function fileWeeks(w){return rungOut(w)&&w.length>1?w.slice(1):w}
function icsUrl(w){w=fileWeeks(w);return CAL+"&s="+iso(w[0][0])+"&g="+S.g+"&u="+S.u+"&w="+w.map(function(x){return x[2]}).join("_")+"&t="+pack(true)}
function gcalUrl(w){var s=(w[1]||w[0])[0],p=function(d){return iso(d).replace(/-/g,"")};return"https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent("Log my miles ("+big(S.g)+" "+unit()+" in "+Y+")")+"&dates="+p(s)+"/"+p(s+1)+"&recur="+encodeURIComponent("RRULE:FREQ=WEEKLY;UNTIL="+Y+"1231")+"&details="+encodeURIComponent("This week's "+unit()+" and your log: "+location.origin+PATH+"?utm_source=calendar&utm_medium=google&utm_campaign=year1000#t="+pack(true))}
function calbox(){
  var w=weeks(),on=w.length>0,c=$("cal2"),s=$("share"),g=$("gcal"),lead=on&&!total();c.hidden=$("calnote").hidden=!on;g.hidden=!on||INAPP&&!DROID;s.className=lead?"btn alt":"btn";c.className=lead?"btn":"btn alt";if((c.nextElementSibling===s)!==lead)s.parentNode.insertBefore(c,lead?s:null);if(!on)return;
  c.textContent=total()?"Put the weeks left in my calendar":"Put my weeks in my calendar";c.href=DROID?gcalUrl(w):icsUrl(w);c.target=DROID?"_blank":"";g.href=DROID?icsUrl(w):gcalUrl(w);g.target=DROID?"":"_blank";
  g.textContent=DROID?"Or get the calendar file, with the "+unit()+" for each week":"Use Google Calendar? Add a weekly reminder";var f=fileWeeks(w);
  $("calnote").textContent=DROID?"A repeating entry every Monday, with a link to your log. No email needed.":"One entry each Monday with that week's "+unit()+" and a link to log them."+(rungOut(f)?"":" One reminder, on "+day(f[0][0])+" at 9 AM.")+" No email needed."}
function calTap(e){calbox();if(kb)bar(); // the page may have been open since before 9
  ev("plan_ics","year:"+(this.id==="gcal"?"2nd":this.id==="kbgo"?took?"bar":"first":"main")+(DROID?":android":"")+(INAPP?":inapp":""));
  if(INAPP&&!DROID){e.preventDefault();var n=$("calnote"),t=myLink(),f=function(){window.prompt("Copy this link and open it in Safari:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){n.textContent="This app's browser often can't open a calendar file. The link to your plan is copied: paste it in Safari and tap the button there.";n.style.cssText+=";color:#a9cf4b;font-weight:600";n.scrollIntoView({block:"center",behavior:"smooth"})},f);else f()}}

/* ---- one line at the bottom of the screen after somebody opens a chart (Dec 28 2026): of the first nine visitors from Google four took the chart, and nothing asked them to come back.
   It shows when they return from the PDF, and goes away while the calendar button is on the screen, while a box is typed in, after a tap, and once miles are logged. "Show my result" (planbox.js) goes first. ---- */
/* Dec 29 2026: it now shows from the start, with the first weekend or week in it: 5 of the first 6 people from Google left without a way back. Not for somebody who comes back to log. */
var KB=key(Y)+"-bar",kb=null,took=false,seen=false,typing=false;
function mem(st,v){try{if(v)st.setItem(KB,v);else return st.getItem(KB)}catch(_){}return null}
function kbEnd(){mem(localStorage,"1");took=false;bar()}
function bar(){
  var w=weeks(),on=(took||!((had||PAPER)&&TODAY>=1)&&mem(localStorage)!=="1")&&w.length>0&&!total()&&!seen&&!typing;
  if(!kb){if(!on)return;
    var st=document.createElement("style");st.textContent="#kb{position:fixed;left:0;right:0;bottom:0;z-index:19;background:#1b2012;border-top:1px solid #475d18;padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px))}#kb[hidden]{display:none}body:has(#ansbar:not([hidden])) #kb{display:none}#kb .wrap{display:flex;align-items:center;gap:10px}#kb p{flex:1 1 auto;min-width:0;margin:0;color:#d5dcc4;font-size:14px;line-height:1.3}#kb b{display:block;color:#fff;font-size:16px}#kb .btn{flex:none;min-height:46px;padding:0 14px;margin:0;font-size:16px;display:inline-flex;align-items:center;white-space:nowrap}#kb .x{flex:none;width:44px;height:44px;margin:0 -12px 0 -6px;padding:0;border:0;background:none;color:#b4bda1;font-size:24px;line-height:1;cursor:pointer}@media(max-width:350px){#kb .wrap{gap:6px}#kb .btn{padding:0 10px;font-size:15px}#kb p{font-size:13px}#kb b{font-size:15px}}body.kbon{padding-bottom:84px}@media print{#kb{display:none!important}}";
    document.head.appendChild(st);kb=document.createElement("div");kb.id="kb";kb.className="noprint";kb.setAttribute("role","region");kb.setAttribute("aria-label","Your weeks");
    kb.innerHTML='<div class="wrap"><p><b>Got your chart?</b><span></span></p><a class="btn" id="kbgo" href="#printable">Add to calendar</a><button class="x" type="button" aria-label="Close">&times;</button></div>';document.body.appendChild(kb);
    kb.querySelector(".x").onclick=kbEnd;kb.querySelector("a").onclick=function(e){calTap.call(this,e);setTimeout(kbEnd,400)}}
  kb.hidden=!on;document.body.classList.toggle("kbon",on);if(!on)return;
  var a=kb.querySelector("a"),b=kb.querySelector("b"),u=kb.querySelector("span"),x=w[0],n=dist(x[2]);
  if(took){b.textContent="Got your chart?";u.textContent=DROID?"Get a Monday note to log your "+unit()+".":"Get the "+unit()+" for each week, too."}
  else if(DROID){b.textContent="Your weeks";u.textContent="A note every Monday"}
  else{b.textContent=(TODAY<1?"Jan 1"+(x[1]>1?" to "+x[1]:""):x[0]===x[1]?"Today":"Until Sunday")+": "+n;u.textContent=TODAY<1?"Your first "+(x[1]-x[0]>3?"week":"days"):x[0]===x[1]?"Planned":"Your next days"}
  a.textContent=took||DROID?"Add to calendar":"Remind me";
  a.href=DROID?gcalUrl(w):icsUrl(w);if(DROID)a.target="_blank"}
function chartTap(){if(mem(localStorage)==="1"||!/\.pdf$/.test(this.href))return;took=true;mem(sessionStorage,"1");setTimeout(bar,300)}
["pdf1","pdf2","pdf3","tr0","tr1","tr3","tr4"].forEach(function(i){$(i).addEventListener("click",chartTap)});
document.addEventListener("focusin",function(e){if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){typing=true;bar()}});document.addEventListener("focusout",function(){typing=false;setTimeout(bar,200)});
if(window.IntersectionObserver)new IntersectionObserver(function(x){seen=x[x.length-1].isIntersecting;bar()},{rootMargin:"0px 0px -60px 0px"}).observe($("cal2"));

/* ---- paper ---- */
function sheets(){
  var w=weeks(),t=total(),h="";$("ptitle").textContent=big(S.g)+" "+unit()+" in "+Y;w.forEach(function(x){t+=x[2];h+="<div><b>"+day(x[0]).replace(/^(\w{3})\w*/,"$1")+"</b><span>"+fmt(x[2])+"</span><span>"+fmt(t)+"</span><i></i></div>"});$("pweeks").innerHTML=h;
  var per=S.g<=250?1:S.g<=600?5:S.g<=3000?10:50,n=Math.ceil(S.g/per),b="";for(var i=1;i<=n;i++)b+="<i>"+Math.min(S.g,i*per)+"</i>";$("pboxes").innerHTML=b;$("pboxes").className="bx"+(n>120?" many":"");$("btitle").textContent="My "+big(S.g)+" "+unit();$("bhint").textContent="Color in one box for every "+(per===1?(S.u==="km"?"kilometer":"mile"):per+" "+unit())+" you run or walk."}
function pr(b){return function(){document.body.classList.toggle("pb",b);ev("plan_year_print",b?"boxes":"weeks");window.print()}}

/* ---- share card, 1080 x 1350 ---- */
function card(){
  var c=document.createElement("canvas"),W=c.width=1080,H=c.height=1350,x=c.getContext("2d"),d=total(),cond='"Barlow Condensed","Arial Narrow",sans-serif',M=months(),w;
  x.fillStyle="#12150c";x.fillRect(0,0,W,H);x.fillStyle="#fff";x.font="700 44px "+cond;x.fillText("100",80,112);w=x.measureText("100").width;x.fillStyle="#b4bda1";x.fillText(" MILE SUPPLY",80+w,112);
  x.fillStyle="#fff";x.font="700 300px "+cond;x.fillText(d>0?big(d):big(S.g),70,410);x.font="700 82px "+cond;x.fillStyle="#92be2b";x.fillText(d>0?"OF "+big(S.g)+" "+unit().toUpperCase()+" IN "+Y:unit().toUpperCase()+" IN "+Y+". I'M IN.",78,515);
  var g=14,b=(W-160-11*g)/12,top=Math.max.apply(null,M.map(function(m){return m.mi}))||1;x.textAlign="center";
  M.forEach(function(m,i){var X=80+i*(b+g),h=Math.max(4,m.mi/top*470),e=Math.min(h,m.done/top*470),r=function(y,z,f){x.fillStyle=f;x.beginPath();if(x.roundRect)x.roundRect(X,y,b,z,8);else x.rect(X,y,b,z);x.fill()};r(1130-h,h,"#3f4830");if(e>1)r(1130-e,e,"#92be2b");x.fillStyle="#f3f6ea";x.font="700 38px "+cond;x.fillText(m.mi,X+b/2,1116-h);x.fillStyle="#b4bda1";x.fillText(MON[i].slice(0,3).toUpperCase(),X+b/2,1178)});
  x.textAlign="left";x.fillStyle="#d5dcc4";x.font="700 42px "+cond;x.fillText("Free plan and tracker: 100milesupply.com/races",80,1290);return c}
function share(){
  var d=total(),url=location.origin+PATH+"?utm_source=share&utm_medium=card",t=d>=S.g?"Done: "+dist(d)+" in "+Y+".":d>0?fmt(d)+" of "+dist(S.g)+" in "+Y+" so far.":"I'm going for "+big(S.g)+" "+unit()+" in "+Y+". Who's in?";ev("plan_year_share",d>0?"progress":"in");
  (document.fonts&&document.fonts.load?document.fonts.load('700 100px "Barlow Condensed"').catch(function(){}):Promise.resolve()).then(function(){card().toBlob(function(b){var f=null;try{f=new File([b],"my-year-in-miles.png",{type:"image/png"})}catch(_){}
    if(f&&navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],text:t+" "+url}).catch(function(){});else{var i=$("pic");i.src=URL.createObjectURL(b);i.alt=t;$("picbox").hidden=false;$("pdl").href=i.src;$("picbox").scrollIntoView({behavior:"smooth",block:"nearest"})}},"image/png")})}

took=mem(sessionStorage)==="1"&&mem(localStorage)!=="1"; // came back from the PDF and the page was loaded again
var had=load(),PAPER=q.get("utm_source")==="chart"&&q.get("utm_medium")==="qr",rz;
if(PAPER&&!had){var pg=Math.round(+q.get("g"));if(pg>=50&&pg<=9999)S.g=pg;if(q.get("u")==="km")S.u="km"}
window.addEventListener("resize",function(){clearTimeout(rz);rz=setTimeout(function(){$("bars").innerHTML=bars(months())},150)});
$("share").onclick=share;$("pw").onclick=pr(false);$("pb").onclick=pr(true);$("cal2").onclick=$("gcal").onclick=calTap;
if(DROID){$("appios").hidden=true;$("appdroid").hidden=false}
$("mylink").onclick=function(){var t=myLink(),m=$("lmsg"),f=function(){window.prompt("Copy this link:",t)};if(navigator.clipboard)navigator.clipboard.writeText(t).then(function(){say(m,"Copied. Send it to yourself, and open it on any phone or computer.",true)},f);else f()};
if(PAPER&&!days().length)mode="set";draw();if(had)$("back").hidden=false;front();
document.addEventListener("visibilitychange",function(){if(!document.hidden)sync()});window.addEventListener("pageshow",function(e){if(e.persisted)sync()});window.addEventListener("storage",function(e){if(e.key===key(Y))sync()});
window.YEAR={get S(){return S},set S(v){S=v},plan:plan,rates:rates,weeks:weeks,months:months,pack:pack,unpack:unpack,draw:draw,verdict:verdict,status:status,when:when,card:card,Y:Y,N:N,TODAY:TODAY};
})();
