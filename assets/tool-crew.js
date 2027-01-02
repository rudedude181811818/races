/* wire() and say(): the email form, from app.js of 100mile.ai-systems.cc */
var API;
(function(){
"use strict";
var TEST=/utm_source=aimax_check|[?&]test=1/.test(location.search)||/AIMaxSiteCheck/.test(navigator.userAgent);
function utm(){var o={},q=new URLSearchParams(location.search);["utm_source","utm_medium","utm_campaign","utm_content"].forEach(function(k){if(q.get(k))o[k]=q.get(k).slice(0,80)});if(document.referrer)o.ref=document.referrer.slice(0,120);return o}
window.say=function(el,t,ok){el.textContent=t;el.className="msg "+(ok?"ok":"err");el.hidden=false};
window.wire=function(form,route,collect,done){
  form.addEventListener("submit",function(e){e.preventDefault();var b=form.querySelector("button[type=submit]"),m=form.querySelector(".msg"),t=b.textContent;b.disabled=true;b.textContent="Sending...";m.hidden=true;
    var body=collect();body.company=form.company.value;body.utm=utm();if(TEST)body.test=true;
    fetch(API+"?route="+route,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).then(function(r){return r.json().then(function(j){if(!r.ok||j.error)throw new Error(j.error||"That didn't go through. Please try again.");return j})}).then(function(j){try{if(window.axEv)axEv("signup",(TEST?"test:":"")+route)}catch(_){}done(j,form)}).catch(function(x){say(m,x.message==="Failed to fetch"?"We couldn't reach the server. Check your connection and try again.":x.message)}).finally(function(){b.disabled=false;b.textContent=t})})};
})();
// Crew sheet maker v4 (Dec 25 2026): 11 races with hand-checked crew rules, plus every race on 100milesupply.com/races with its station list. Times are race-local.
// Nothing here leaves the browser unless someone asks for the email. Undo: crew.js v3 in aimax_site_backup, host backup-crew-20261225.aimax.internal.
// Station in RACES: [name, mile, cutoff "day hh:mm" counted from race day, crew, pacer, drop bag]. 1 yes, 0 no, null = the race's page doesn't say.
var RACES={
ws:{n:"Western States 100",d:100.2,s:"2027-06-26T05:00",lim:30,src:"https://www.wser.org/aid-stations/",chk:"Crew, pacer and drop bag rules from the race's own aid station table.",note:"Pacers can join at Michigan Bluff if you leave after 8 PM, otherwise at Foresthill. Michigan Bluff, Robinson Flat and Rucky Chucky crews ride a shuttle. Duncan Canyon and Dusty Corners allow one vehicle.",a:[["Lyon Ridge",10,0,0,0,null],["Red Star Ridge",15.7,0,0,0,1],["Duncan Canyon",24,"0 12:30",1,0,null],["Robinson Flat",30,"0 14:10",1,0,1],["Miller's Defeat",35,0,0,0,null],["Dusty Corners",38.7,"0 16:05",1,0,null],["Last Chance",43.6,"0 17:25",0,0,1],["Devil's Thumb",48,"0 19:10",0,0,1],["El Dorado Creek",53.2,"0 20:40",0,0,null],["Michigan Bluff",56,"0 21:55",1,1,1],["Foresthill",62,"0 23:45",1,1,1],["Dardanelles (Cal 1)",65.6,0,0,0,null],["Peachstone (Cal 2)",70.5,"1 02:40",0,0,null],["Ford's Bar (Cal 3)",73.2,0,0,0,null],["Rucky Chucky",77.8,"1 05:00",1,1,1],["Green Gate",79.6,"1 05:50",1,1,null],["Auburn Lake Trails",84.9,"1 07:15",0,0,1],["Quarry Road",90.5,"1 08:40",0,0,null],["Pointed Rocks",94.2,"1 09:40",1,1,1],["Robie Point",98.9,0,1,1,null]]},
hr:{n:"Hardrock 100",d:102.5,s:"2027-07-09T06:00",lim:48,src:"https://hardrock100.com/hardrock-pacers.php",chk:"The 2027 chart isn't out yet. Miles and cutoffs are from the race's 2025 chart, the last year it ran counterclockwise. Crew stops are from its 2026 chart.",note:"The race says pacers are allowed from Grouse Gulch on in 2027, and only at crew stations. Check the new runner's manual when it comes out.",a:[["Cunningham",9.3,"0 10:45",1,0,1],["Maggie",15.4,0,0,0,0],["Pole Creek",20.4,0,0,0,0],["Sherman",29.8,"0 20:15",1,0,1],["Burrows",34,0,null,0,null],["Animas Forks",44.6,"1 02:30",null,null,null],["Engineer",50.6,0,0,0,0],["Ouray",58.6,"1 09:00",1,1,1],["Governor",66.2,"1 12:30",null,0,null],["Kroger's",69.8,0,null,0,null],["Telluride",74.7,"1 16:00",1,1,1],["Chapman",84.4,"1 20:45",null,1,1],["KT",91,"2 00:45",null,null,null],["Putnam",96.6,0,null,0,null]]},
bear:{n:"The Bear 100",d:100,s:"2027-09-24T06:00",lim:36,src:"https://bear100.com/crewdirections/",chk:"Crew stops from the race's crew page. Cutoffs are from a third-party copy of its aid station sheet, so check them.",note:"Right Hand Fork and Temple Fork are open only to the crews assigned to them. Tony Grove needs a separate day pass. Crewing anywhere else gets a runner disqualified.",a:[["Logan Peak",10,"0 10:00",0,0,null],["Leatham Hollow",20,"0 13:00",1,null,null],["Upper Richards Hollow",28.5,"0 16:30",0,0,null],["Right Hand Fork",37.5,"0 19:30",1,null,null],["Temple Fork",45.5,"0 22:30",1,null,null],["Tony Grove",52,"1 01:00",1,null,null],["Franklin Basin",62,"1 05:00",1,null,null],["Beaver Mountain Lodge",76.5,"1 11:00",1,null,null],["Peter Sinks",83.5,"1 13:30",0,0,null],["Burnt Fork",92,"1 16:00",1,null,null]]},
was:{n:"Wasatch Front 100",d:100,s:"2027-09-10T05:00",lim:36,src:"https://wasatch100.com/cut-off-and-drop-bag-locations-table-2025-2026/",chk:"Cutoffs and drop bags from the race's 2025-2026 table, crew stops from its FAQ.",note:"Crews can meet runners at Big Mountain, Lamb's Canyon and Brighton only. Pacers start at Big Mountain, or at the start for runners 60 and over.",a:[["Grobben's Water Station",11.5,0,0,0,null],["Bountiful B",16.6,"0 12:00",0,0,1],["Sessions Lift Off",20.9,0,0,0,null],["Big Mountain",31.9,"0 17:00",1,1,1],["Alexander",40.7,"0 20:30",0,0,0],["Lamb's Canyon",47.5,"0 23:00",1,1,1],["Elbow Fork",52.9,0,null,0,0],["Upper Big Water",56.4,"1 02:30",0,0,null],["Desolation Lake",61.3,0,0,0,null],["Scotts Peak",65.3,0,0,0,1],["Brighton",69.3,"1 07:30",1,1,1],["Ant Knolls",74.1,0,0,0,null],["Pole Line Pass",77.2,"1 10:45",0,0,1],["Rock Springs",81.2,0,0,0,null],["Little Deer Creek",88.3,"1 14:30",0,0,1],["Decker Canyon",94.8,0,0,0,null]]},
sup:{n:"Superior 100",d:101,s:"2027-09-10T08:00",lim:38,src:"https://www.superiorfalltrailrace.com/crew-pacer-family-member-spectators-information/",chk:"Crew and pacer rules from the race's crew page. It says the cutoffs can change.",note:"Crew can go to every station except Split Rock, Tettegouche and Sonju Lake Road. Pacers start at County Road 6, one at a time. Runners 65 and older can have one from the start.",a:[["Split Rock",8.5,"0 11:00",0,0,null],["Beaver Bay",18.8,"0 14:20",1,0,null],["Silver Bay",23,"0 16:00",1,0,null],["Tettegouche",32.4,"0 19:40",0,0,null],["County Road 6",41,"0 22:40",1,1,null],["Finland",49,"1 02:10",1,1,null],["Sonju Lake Road",56.7,0,0,0,null],["Crosby-Manitou",60.9,"1 09:10",1,1,null],["Sugarloaf",70.5,"1 12:10",1,1,null],["Cramer Road",76,"1 13:45",1,1,null],["Temperance",83,"1 16:00",1,1,null],["Sawbill",88.3,"1 17:40",1,1,null],["Oberg",93.9,"1 19:10",1,1,null]]},
big:{n:"Bighorn 100",d:100,s:"2027-06-18T09:00",lim:35,src:"https://bighorntrailrun.com/100-mile",chk:"Miles, cutoffs and crew rules from the race's course page.",note:"Pacers can join at Sally's Footbridge (mile 30 or 66), Jaws, or Dry Fork on the way back. After Tongue River Trailhead at mile 94.8, crew can only come in on foot or by bike.",a:[["Tongue River Trailhead",1.25,0,0,0,null],["Lower Sheep Creek",3.5,0,0,0,null],["Upper Sheep Creek",8.5,0,0,0,null],["Dry Fork Ridge",13.5,"0 15:00",1,0,1],["Kern's Cow Camp",19.5,0,0,0,null],["Bear Camp",26.5,0,0,0,null],["Sally's Footbridge",30,"0 20:30",1,1,1],["Cathedral Rock",33.5,0,0,0,null],["Spring Marsh",40,0,0,0,null],["Jaws (turnaround)",48,"1 04:00",1,1,1],["Spring Marsh",56,0,null,0,null],["Cathedral Rock",62.5,0,null,0,null],["Sally's Footbridge",66,"1 10:00",1,1,1],["Bear Camp",69.5,0,0,0,null],["Kern's Cow Camp",76.5,0,0,0,null],["Dry Fork Ridge",82.5,"1 15:00",1,1,1],["Upper Sheep Creek",87.5,"1 16:30",0,0,null],["Lower Sheep Creek",92.5,0,0,0,null],["Tongue River Trailhead",94.8,"1 18:45",1,null,null]]},
lead:{n:"Leadville 100",d:99.7,s:"2027-08-21T04:00",lim:30,src:"https://www.leadvilleraceseries.com/run/leadvilletrail100run/",chk:"Miles, cutoffs, crew spots and drop bags are from the race's 2026 page, the year the course was rerouted around a wildfire.",note:"The race hasn't said yet if 2027 uses the 2026 course or the traditional one, so check again in summer. Crew can only be at Outward Bound, Pipeline and Twin Lakes. Twin Lakes needs a wristband and the shuttle. Pacers can join from Twin Lakes on the way back, one at a time.",a:[["Carter Summit",10.6,0,0,0,0],["Turquoise Lake Dam",20.5,"0 10:15",0,0,1],["Outward Bound",26,"0 11:15",1,0,1],["Pipeline (crew spot, no aid)",29.6,0,1,0,0],["Half Pipe",31.8,"0 12:15",0,0,1],["Twin Lakes",40.3,"0 14:15",1,0,1],["Hope Pass",45.4,"0 16:45",0,0,0],["Winfield (turnaround)",52.2,"0 18:50",0,0,1],["Hope Pass (2nd)",59,0,0,0,0],["Twin Lakes (2nd)",64,"0 23:00",1,1,1],["Half Pipe (2nd)",72.6,"1 02:00",0,1,1],["Pipeline (2nd, no aid)",74.9,0,1,null,0],["Outward Bound (2nd)",78.3,"1 03:45",1,1,1],["Turquoise Lake Dam (2nd)",84.2,"1 05:30",0,1,1]]},
jav:{n:"Javelina Jundred",d:100.1,s:"2027-10-30T06:00",lim:30,src:"https://www.aravaiparunning.com/javelina/",chk:"Loop lengths, cutoffs, crew and pacer rules are from the race's own page and its 2026 runner guide.",note:"Crew can only be at Javelina Jeadquarters, at the end of each loop, and crew spaces are reserved ahead. Pacers join after loop 3 (mile 61.2), or for loop 3 if your runner leaves at 5 PM or later. These times are for the 6:00 AM wave. For the 6:30 AM wave, add 30 minutes. There is also a drop bag spot at Jackass Junction on every loop.",a:[["Jeadquarters, loop 1 done",22.3,0,1,0,1],["Jeadquarters, loop 2 done",41.75,0,1,null,1],["Jeadquarters, loop 3 done",61.2,0,1,1,1],["Jeadquarters, loop 4 done",80.65,"1 06:00",1,1,1]]},
ver:{n:"Vermont 100",d:100,s:"2027-07-17T04:00",lim:30,src:"https://vermont100.com/race-details/",chk:"Start, finish and pacer rule are from the race's 2027 page. The crew stations, miles and closing times are from its 2026 aid station list, so check them against the 2027 list when it is out.",note:"Stage Road is not a crew stop on the 2026 list. That list also has a crew stop with drop bags at Lincoln Covered Bridge, mile 38.9, closing Saturday 3:40 PM. It is not in the table here, so write it down if you plan to be there. The race has about 25 aid stations in all, and help outside the crew stops gets a runner disqualified. One crew car per runner, with a pass. Pacers join after the second time through Camp 10 Bear. Runners over 60 can have one all the way.",a:[["Pretty House",21.1,"0 10:20",1,0,1],["Stage Road",30.7,"0 13:15",0,0,0],["Camp 10 Bear",47.1,"0 18:10",1,0,1],["Margaritaville",58.3,"0 21:30",1,0,1],["Camp 10 Bear (2nd)",69.2,"1 00:45",1,1,1],["Spirit of 76",76.1,"1 02:50",1,1,1],["Bill's",88.1,"1 06:25",1,1,1],["Polly's",94.5,"1 08:25",1,1,1]]},
eas:{n:"Eastern States 100",d:103,s:"2027-08-14T05:00",lim:36,src:"https://www.easternstates100.com/crew-info",chk:"Crew, pacer and drop bag rules are from the race's current pages. Miles are from its aid station chart. Cutoffs are from the race's own UltraPacer course page (Hackett from an earlier race chart), so check them in the current runner guide.",note:"Crew can only be at Lower Pine Bottom, Hyner Run, Tomb Flats and Blackwell. Since 2026 nobody can crew or swap pacers at Barrens, so a pacer who joins at Blackwell runs to the finish. The race moved and renamed aid station 2, so its mile may be a little off.",a:[["Ramsey Road",5.8,0,0,0,0],["Bonnell Flats (was Ramsey)",11.3,0,0,0,0],["Lower Pine Bottom",17.8,"0 11:30",1,0,1],["Browns Run",25.8,0,0,0,0],["Happy Dutchman",31.6,"0 16:30",0,0,0],["Ritchie Road",38.5,0,0,0,0],["Hyner Run",43.2,"0 20:15",1,1,1],["Dry Run",51.2,0,0,0,0],["Big Trail",56.6,"1 00:45",0,0,0],["Tomb Flats",62.9,"1 03:00",1,1,1],["Cedar Run",72.7,"1 06:30",0,0,0],["Blackwell",80.5,"1 09:15",1,1,1],["Sky Top",85,0,0,0,0],["Barrens",93.1,"1 13:30",0,0,1],["Hackett",99.3,"1 15:45",0,0,0]]},
wal:{n:"Waldo 100K",d:62.5,s:"2027-08-07T04:00",lim:18,src:"https://waldo100k.org/course-aid-stations/",chk:"Everything here is from the race's own aid station table.",note:"Pacers can run from Charlton Lake to the finish. The Twins is a 1.5 mile hike in for crew. The race discourages crew at Fuji Mountain, and Maiden Peak is a 3 mile hike.",a:[["Gold Lake",7.4,0,0,0,0],["Fuji Mountain",12.4,0,null,0,1],["Fuji Mountain (2nd)",14.9,0,null,0,1],["Mt. Ray",20.5,0,1,0,1],["The Twins",27.1,0,1,0,0],["Charlton Lake",32,"0 14:00",1,1,1],["Road 4290",37.2,"0 15:15",1,null,1],["The Twins (2nd)",44.7,"0 17:30",1,null,0],["Maiden Peak",49.9,0,null,null,0],["Maiden Lake",55,0,0,null,0]]}
};
var OWN={r:"own",on:"My race",od:100,ol:"Aid 1, 10\nAid 2, 22\nAid 3, 35\nAid 4, 50\nAid 5, 63\nAid 6, 77\nAid 7, 90",os:"2027-06-05T06:00",ox:30};
var CREW_SLUG={ws:"western-states-100",hr:"hardrock-100",bear:"bear-100",was:"wasatch-100",sup:"superior-100",big:"bighorn-100",wal:"waldo-100k",lead:"leadville-100",jav:"javelina-jundred",ver:"vermont-100",eas:"eastern-states-100"};
// short names the pace calculator uses for races that are not in the table above
var CREW_CALC={ac:"angeles-crest-100-mile-endurance-run-ac100",hl:"high-lonesome-100",lh:"lean-horse-100",rr:"rocky-raccoon-100",sf:"salt-flats-100",hen:"hennepin-hundred",mmt:"massanutten-mountain-trails-100-mile-run-mmt-100",moh:"mohican-100",rdl:"rio-del-lago-100",trt:"tahoe-rim-trail-100",ums:"umstead-100",zum:"zumbro-100",scout:"scout-mountain-ultras-100-mile",gdr:"georgia-death-race"};
(function(){
"use strict";
var SITE=/(^|\.)100milesupply\.com$/.test(location.hostname)?"":"https://100milesupply.com",HERE=location.pathname.replace(/index\.html$/,"");
var FADE={e:1,l:1.08,m:1.18},W=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],st={r:"ws",g:28,f:"l",c:{},p:{},n:{},w:""},view=false,live=null,eg=false,from="",moved=false,CAT=null,hold=false,catState="load",BACK={};
Object.keys(CREW_SLUG).forEach(function(k){BACK[CREW_SLUG[k]]=k});
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var has=function(o,k){return !!o&&Object.prototype.hasOwnProperty.call(o,k)};
function enc(o){return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function dec(s){try{return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))))}catch(e){return null}}
function num(v,lo,hi,d){v=parseFloat(v);return isFinite(v)?Math.min(hi,Math.max(lo,v)):d}
function hm(t){var m=/^(\d\d):(\d\d)$/.exec(t||"");return m&&+m[1]<24&&+m[2]<60?+m[1]*60+(+m[2]):null}
function two(n){return(n<10?"0":"")+n}
function ev(e,l){try{if(window.axEv)window.axEv(e,(/utm_source=aimax_check|[?&]test=1/.test(location.search)||/AIMaxSiteCheck/.test(navigator.userAgent)?"test:":"")+l)}catch(_){}}

// ---- one shape for every race: {n, d miles, day "yyyy-mm-dd", b start in minutes, lim hours, a:[{n, m, at cutoff in minutes after 0:00 of race day, crew, pacer, drop}]}
function curated(k){
  var R=RACES[k],b=hm(R.s.slice(11));
  return{n:R.n,d:R.d,day:R.s.slice(0,10),b:b,lim:R.lim,src:R.src,chk:R.chk,note:R.note,slug:CREW_SLUG[k],kind:"checked",
    a:R.a.map(function(x){var p=x[2]?x[2].split(" "):null;return{n:x[0],m:x[1],at:p?+p[0]*1440+hm(p[1]):null,crew:x[3],pacer:x[4],drop:x[5]}})};
}
// "Tunnel Hill (crew, drop bag)": the words in brackets say who can be there
function station(name){
  var o={n:name,crew:null,pacer:null,drop:null};
  o.n=name.replace(/\s*\(([^)]*)\)/g,function(_,t){
    var keep=t.split(/\s*[,;]\s*/).filter(function(w){
      if(/\bno crew\b/i.test(w)){o.crew=0;return false}
      if(/\bno pacers?\b/i.test(w)){o.pacer=0;return false}
      if(/\b(drop bags?|bag drop)\b/i.test(w)){o.drop=1;return !/^(drop bags?|bag drop)$/i.test(w)}
      if(/\bcrew\b/i.test(w)){o.crew=1;return !/^crew$/i.test(w)}
      if(/\bpacers?\b/i.test(w)){o.pacer=1;return false}
      return w!==""});
    return keep.length?" ("+keep.join(", ")+")":""}).trim();
  return o;
}
// waves without one clear start: take the first clock time in the race's own text, the page says so and the runner can change it
function guess(t){var m=/(\d{1,2}):(\d\d)\s*([ap])\.?m/i.exec(t||"");return m?(+m[1]%12+(/p/i.test(m[3])?12:0))*60+(+m[2]):360}
function listed(slug){
  var D=CAT[slug],P=window.RacePace,s=P.start(D),b=s.at!=null?s.at:guess(D.start),cuts=P.cutoffs(D,b),len=D.distance,lim=D.limit||0,fin=null,a=[];
  D.aids.forEach(function(x,i){
    if(!(x.mile>0))return;
    if(i===D.aids.length-1&&(/\bfinish\b/i.test(x.name)||P.atLine(x,D.distance))){len=x.mile;if(cuts[i]&&cuts[i].at!=null)fin=cuts[i].at;else if(cuts[i]&&cuts[i].after!=null)lim=cuts[i].after/60;return}
    var o=station(x.name);o.m=x.mile;o.at=cuts[i]&&cuts[i].at!=null?cuts[i].at:null;o.aft=cuts[i]&&cuts[i].after!=null?cuts[i].after/60:null;a.push(o)});
  var R={n:D.name,d:len,day:D.date,b:b,nostart:s.at==null,lim:lim,fin:fin,a:a,slug:slug,kind:"listed",shift:D.shift||null,D:D};
  if(!a.length){R.marks=1;R.a=marks(len)}
  return R;
}
function marks(d){var o=[],s=d>32?10:5;for(var m=s;m<d-s*.25;m+=s)o.push({n:"Mile "+m,m:m,at:null,crew:null,pacer:null,drop:null});return o}
function own(){
  var d=num(st.od,5,350,100),a=String(st.ol||"").split("\n").slice(0,45).map(function(l){var m=l.match(/^(.*?)[,\t ]+([\d.]+)\s*(?:mi(?:les?)?)?\s*$/);if(!m||!m[1].trim())return null;var o=station(m[1].trim().slice(0,60));o.n=o.n.slice(0,44);o.m=parseFloat(m[2]);o.at=null;return o}).filter(function(x){return x&&x.m>0&&x.m<d}).sort(function(x,y){return x.m-y.m});
  var s=/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(st.os)?st.os.slice(0,16):OWN.os;
  return{n:(st.on||"My race").slice(0,50),d:d,day:s.slice(0,10),b:hm(s.slice(11)),lim:num(st.ox,0,120,0),a:a,own:1,kind:"own"};
}
function known(r){return has(RACES,r)||r==="own"||(CAT&&has(CAT,r))}
function race(){
  var R=st.r==="own"?own():has(RACES,st.r)?curated(st.r):listed(st.r);
  var t=R.own?null:hm(st.t);R.pub=R.b;if(t!=null){R=Object.assign({},R,{pub:R.b,b:t})}
  return R;
}
function firstGoal(R){var l=R.fin!=null?Math.min(R.lim||999,room(R,R.fin)):R.lim;return l?(l>=14?Math.floor(l*2)/2-2:Math.round(l*1.8)/2):Math.round(R.d*.28*2)/2}
// a list that changed after the sheet was made would put notes at the wrong stop
function print(R){return R.a.length+"."+Math.round(R.a.reduce(function(t,x){return t+x.m*10},0))}

function wall(R,h){var t=R.b+Math.round(h*60),c=R.shift;return c&&R.b<c.at&&t>=c.at?t+c.by:t}
function show(R,min){var t=new Date(Date.parse(R.day+"T00:00:00Z")+min*6e4),H=t.getUTCHours(),M=t.getUTCMinutes();return W[t.getUTCDay()]+" "+(H%12||12)+":"+two(M)+(H<12?" AM":" PM")}
function at(R,h){return show(R,wall(R,h))}
function dur(h){var m=Math.round(Math.abs(h)*60);return m<60?m+" min":Math.floor(m/60)+"h"+(m%60?" "+(m%60)+"m":"")}
function room(R,t){var c=R.shift;return(t-R.b-(c&&c.by>0&&R.b<c.at&&t>=c.at?c.by:0))/60}
function rows(){
  var R=race(),c=R.shift,out=R.a.map(function(x,i){return{i:i,n:x.n,m:x.m,h:st.g*Math.pow(x.m/R.d,FADE[st.f]||1.08),cutAt:x.at,cut:x.at==null?(x.aft==null?null:x.aft):room(R,x.at),crew:x.crew,pacer:x.pacer,drop:x.drop}});
  // a finish limit counts from the published start: someone who starts in a later wave does not get more time than the race gives
  out.push({i:"f",n:"Finish",m:R.d,h:+st.g,cut:R.fin!=null?room(R,R.fin):R.lim||null,cutAt:R.fin!=null?R.fin:null,crew:1,pacer:0,drop:null,fin:1});
  return out;
}
function plan(){var l=live,r;live=null;r=rows();live=l;if(l&&r[l.k]){var base=r[l.k].h,k=l.h/base;r.forEach(function(x,i){if(i<l.k)x.past=1;if(i===l.k){x.h=l.h;x.seen=1}if(i>l.k)x.h=l.h+(x.h-base)*k})}return r}
function on(x){return st.c[x.i]!=null?!!st.c[x.i]:x.crew===1}

function draw(){
  if(hold||!known(st.r)){waiting();return}
  $("#sheetbox").hidden=false;$("#wait").hidden=true;
  var R=race(),P=plan(),prev=0,over=0,stops=P.filter(function(x){return x.crew!==0&&on(x)&&!x.fin}),only=$("#only").checked&&stops.length>0;
  $("#onlyl").hidden=!stops.length;
  $("#who").textContent=eg?"Example: "+R.n:(st.w?st.w+"'s crew sheet: ":"Crew sheet: ")+R.n;
  $("#sub").textContent=(eg?"Pick your race above and this turns into your own sheet. ":"")+"Starts "+show(R,R.b)+", "+new Date(R.day+"T00:00:00Z").toLocaleDateString("en-US",{timeZone:"UTC",month:"long",day:"numeric",year:"numeric"})+". Goal: "+dur(+st.g)+", finishing "+at(R,+st.g)+".";
  about(R);
  var unk=!R.own&&R.kind==="listed"&&!R.a.some(function(x){return x.crew!=null}),hint=$("#hint"),chk=function(v){return v==null&&!unk&&!R.own?" <small>(check the rules)</small>":""};
  hint.hidden=view||eg;hint.textContent=(unk?"Our list doesn't say which stops allow crew, so look that up in the runner guide. ":"")+"Tick the stops where your crew will be, add what to hand over, then send them the link.";
  $("#top").hidden=view||eg;
  $("#rowsb").innerHTML=P.map(function(x){
    var b=x.cut==null?null:x.cut-x.h,leg=x.m-prev,k=x.i,c1=on(x),skip=only&&!x.fin&&!(x.crew!==0&&c1)&&!st.p[k];prev=x.m;if(b!=null&&b<0)over++;
    if(skip)return"";
    var pacOn=!!st.p[k],note=st.n[k]||"";
    var c=x.crew===0?'<span class="no">No crew</span>':view?(c1?'<span class="y">Crew here</span>':'<span class="no">Not stopping</span>'):'<label class="tick"><input type="checkbox" data-c="'+k+'"'+(c1?" checked":"")+"> Crew"+chk(x.crew)+"</label>";
    var p=x.fin?"":x.pacer===0?'<span class="no">No pacer</span>':view?(pacOn?'<span class="y">Pacer joins</span>':""):'<label class="tick"><input type="checkbox" data-p="'+k+'"'+(pacOn?" checked":"")+"> Pacer joins"+chk(x.pacer)+"</label>";
    var d=x.fin?"":x.drop===1?'<span class="y">Drop bag</span>':x.drop===0?'<span class="no">No drop bag</span>':"";
    return '<tr class="'+(x.crew!==0&&c1?"on ":"")+(x.past?"past ":"")+(x.fin?"fin":"")+'"><th scope="row">'+esc(x.n)+(/^Mile \d+$/.test(x.n)?"":"<small>Mile "+x.m+(leg>0&&x.i&&!only?'<span class="lg">, '+(Math.round(leg*10)/10)+" from the last one</span>":"")+"</small>")+'</th><td class="t"><b>'+at(R,x.h)+"</b><small>"+(x.seen?"Seen here":dur(x.h)+" in")+'</small></td><td class="cu">'+(x.cut==null?"<small>No cutoff listed</small>":"Cutoff "+(x.cutAt!=null?show(R,x.cutAt):at(R,x.cut))+"<small"+(b<0?' class="bad"':"")+">"+(b<0?dur(b)+" too late":dur(b)+" to spare")+"</small>")+'</td><td class="who">'+c+p+d+'</td><td class="nt">'+(view?esc(note):x.fin||!((x.crew!==0&&c1)||x.drop===1||note)?"":'<input type="text" maxlength="120" data-n="'+k+'" value="'+esc(note)+'" aria-label="What to hand over at '+esc(x.n)+'" placeholder="'+(x.crew===0||!c1?"What's in the drop bag":"What to hand over")+'">')+"</td></tr>"}).join("");
  var w=$("#warn"),first=P.filter(function(x){return x.cut!=null&&x.cut<x.h&&!x.past})[0];w.textContent=!over||!first?"":live?"At this pace your runner misses the cutoff at "+first.n+".":"This plan misses "+over+(over===1?" cutoff":" cutoffs")+", starting at "+first.n+". Try a faster goal time, or slow down less late in the race.";
  if(moved)w.textContent="The race's station list changed after this sheet was made. Check that the crew stops and notes still sit at the right station."+(w.textContent?" "+w.textContent:"");
  w.hidden=!w.textContent;
  var S=$("#lk"),o=S.value;S.innerHTML='<option value="">Pick a station</option>'+P.filter(function(x){return!x.fin}).map(function(x){return '<option value="'+x.i+'">'+esc(x.n)+(/^Mile \d+$/.test(x.n)?"":", mile "+x.m)+"</option>"}).join("");S.value=o;
  next(R,P,stops);
  if(!view&&!eg)save();
}
function save(){try{history.replaceState(null,"",HERE+location.search+"#"+enc(pack()))}catch(e){}}
// what the crew needs first: where to be next, and by when
function next(R,P,stops){
  var box=$("#next");if(!view){box.hidden=true;return}
  var s0=new Date(+R.day.slice(0,4),+R.day.slice(5,7)-1,+R.day.slice(8,10)),now=(Date.now()-s0.getTime())/6e4,run=now>=R.b-720&&now<=R.b+(+st.g+8)*60;
  var list=stops.concat(P.filter(function(x){return x.fin})),x=list.filter(function(x){return !x.past&&!(x.seen)&&(!run||wall(R,x.h)>now-30)})[0]||list[list.length-1];
  if(run&&!next.opened){next.opened=1;$("#livebox").open=true}
  box.hidden=false;var early=x.fin?30:60;
  box.innerHTML="<b>"+(run||live?"Next stop: ":"Your first stop: ")+esc(x.n)+"</b><span>Your runner should come in around "+at(R,x.h)+". Be parked and ready by "+show(R,wall(R,x.h)-early)+"."+(st.n[x.i]?" Bring: "+esc(st.n[x.i]):"")+"</span>";
}
function about(R){
  var src=$("#src"),kit=$("#kit"),rules=$("#rules"),chk=$("#chkd"),g=SITE+"/races/"+R.slug+"/";
  $("#type").hidden=!(R.marks&&!view);
  if(R.own){src.textContent="";kit.hidden=true;rules.hidden=true;chk.hidden=true;return}
  kit.hidden=view;kit.innerHTML='Course, climbs, weather and what trips people up: read our <a href="'+g+'">free '+esc(R.n)+" guide</a>.";
  if(R.kind==="checked"){src.innerHTML=esc(R.chk)+' <a href="'+R.src+'" rel="nofollow">Race page</a>';rules.textContent=R.note;rules.hidden=!R.note;chk.hidden=false;chk.textContent="We checked these on December 15, 2026. Races change stations, cutoffs and crew rules, so go by the runner's manual when it comes out.";return}
  var D=R.D,P=window.RacePace,out=[];
  try{out=P.notes(D,P.plan(D,{goal:st.g*60,fade:20,start:hm(st.t)}),true).filter(function(t){return !/^A dash means/.test(t)&&!/^We do not have a start time/.test(t)&&!/^No station list/.test(t)})}catch(e){}
  if(R.marks)out.unshift("We don't have this race's aid stations yet, so you see plain mile marks. Add the real stations from the runner guide.");
  if(R.nostart&&!hm(st.t))out.push((R.D.start?"The race gives its start like this: "+R.D.start+". ":"We don't have a start time for this race. ")+"The times below assume "+show(R,R.b).slice(4)+" until you set yours at the top.");
  rules.hidden=!out.length;rules.innerHTML=out.map(esc).join("<br>");src.textContent="";chk.hidden=false;chk.textContent="Stations come from our race guide. Races change stations, cutoffs and crew rules, so go by the race's own runner guide when it comes out.";
}
function waiting(){
  $("#sheetbox").hidden=true;$("#next").hidden=true;var m=$("#wait");m.hidden=false;
  m.textContent=catState==="fail"?"We couldn't load the station list for this race. Check your signal and reload the page.":catState==="ok"?"We can't find the race on this sheet any more. Pick it again above, or write to support@100milesupply.com.":"Loading the station list...";
}
function pack(){var o={r:st.r,g:+st.g,f:st.f};if(st.w)o.w=st.w;if(st.t&&st.r!=="own")o.t=st.t;["c","p","n"].forEach(function(k){if(Object.keys(st[k]).length)o[k]=st[k]});if(st.r==="own")["on","od","ol","os","ox"].forEach(function(k){o[k]=st[k]});else if(o.c||o.p||o.n)o.k=print(race());return o}
function link(){return location.origin+HERE+"?v=crew#"+enc(pack())}
function sync(){
  $("#race").value=eg?"":st.r;$("#goal").value=st.g;$("#fade").value=st.f;$("#name_").value=st.w||"";$("#own").hidden=st.r!=="own"||eg;$("#stl").hidden=st.r==="own";
  if(known(st.r)&&st.r!=="own"){var b=race().b;$("#stt").value=two(Math.floor(b/60))+":"+two(b%60)}
  ["on","od","ol","os","ox"].forEach(function(k){if(st[k]!=null)$("#"+k).value=st[k]});
  var f=$("#from");f.hidden=!from;f.textContent=from;
}
function mode(){document.body.classList.toggle("crewview",view);$("#form").hidden=view;$("#viewbar").hidden=!view;$("#hero").hidden=view;$("#only").checked=view}
function options(){
  var o='<option value="">Choose your race</option><optgroup label="Crew rules checked by us">'+Object.keys(RACES).map(function(k){return '<option value="'+k+'">'+esc(RACES[k].n)+"</option>"}).join("")+"</optgroup>";
  if(CAT){var G=[["200 miles and up",150,1e9],["100 miles",80,150],["100K",55,80],["50 miles and 50K",30,55]];G.forEach(function(g){
    var L=Object.keys(CAT).filter(function(k){return !BACK[k]&&CAT[k].distance>=g[1]&&CAT[k].distance<g[2]}).sort(function(a,b){return CAT[a].name<CAT[b].name?-1:1});
    if(L.length)o+='<optgroup label="'+g[0]+'">'+L.map(function(k){return '<option value="'+k+'">'+esc(CAT[k].name)+"</option>"}).join("")+"</optgroup>"})}
  $("#race").innerHTML=o+'<option value="own">Another race (type in the stations)</option>';$("#race").value=eg?"":st.r;
}
function toOwn(n,d,day,b,lim,list){st.r="own";st.on=n;st.od=d;st.os=day+"T"+two(Math.floor(b/60))+":"+two(b%60);st.ox=lim;st.ol=list.map(function(x){return x.n+", "+x.m}).join("\n");st.c={};st.p={};st.n={};delete st.t}
function quiet(){["#smsg","#tmsg","#lmsg"].forEach(function(x){$(x).hidden=true})}
function pick(k){st.r=k;st.c={};st.p={};st.n={};delete st.t;delete st.k;moved=false;live=null;from="";st.g=firstGoal(race())}
// links without a sheet in them: the pace calculator (?race=rr&g=27&f=l), a race page (?race=umstead-100), or just the page
function fromQuery(){
  var q=new URLSearchParams(location.search),k=q.get("race")||"",g=parseFloat(q.get("g")),f=q.get("f");
  k=has(CREW_CALC,k)?CREW_CALC[k]:has(BACK,k)?BACK[k]:k;
  if(k==="any"){var d=num(q.get("d"),5,350,100),b=hm(q.get("s"));toOwn("My race",d,OWN.os.slice(0,10),b==null?360:b,0,marks(d));st.g=28}
  else if(k==="own"){Object.keys(OWN).forEach(function(x){st[x]=OWN[x]});st.g=28}
  else if(has(RACES,k)||/^[a-z0-9-]{4,80}$/.test(k)){st.r=k;st.g=null}
  else{eg=true;st.r="ws";st.g=28;return}
  if(FADE[f])st.f=f;
  if(isFinite(g)&&g>=3&&g<=120){st.g=g;from=k==="any"?"Your "+dur(g)+" plan came along from the pace calculator. Now put in your race's name, date and aid stations.":"Your "+dur(g)+" plan came along from the pace calculator."}
}
function ready(){ // the race is known now: fill what depends on it
  if(!known(st.r))return;
  if(st.g==null)st.g=firstGoal(race());
  if(st.k&&st.k!==print(race()))moved=true;
}
// Race guides used to hand over a typed copy of the stations, without cutoffs or crew stops. Same race, untouched: use the real list.
function bare(){return st.r==="own"&&!eg&&!st.w&&/utm_medium=race_guide/.test(location.search)&&!["c","p","n"].some(function(k){return Object.keys(st[k]).length})}
function upgrade(){
  if(!CAT||!bare())return;
  var s=Object.keys(CAT).filter(function(k){return CAT[k].name===st.on})[0];if(!s||(!CAT[s].aids.length&&!BACK[s]))return;
  st.r=BACK[s]||s;var R=race();if(!(st.g>=3))st.g=firstGoal(R);if(R.lim&&st.g>R.lim)st.g=firstGoal(R);
}
function catalogue(){
  var t=setTimeout(function(){done(null)},15000),over=false;
  function done(c){if(over)return;over=true;hold=false;clearTimeout(t);CAT=c;catState=c?"ok":"fail";if(c)upgrade();options();ready();sync();draw()}
  Promise.all([fetch(SITE+"/races/planner/").then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(h){var a=h.indexOf('id="pl-data"');if(a<0)throw 0;a=h.indexOf(">",a)+1;return JSON.parse(h.slice(a,h.indexOf("<\/script>",a)))}),
    window.RacePace?1:new Promise(function(ok,no){var s=document.createElement("script");s.src=SITE+"/races/assets/pace.js";s.onload=ok;s.onerror=no;document.head.appendChild(s)})])
  .then(function(x){var c={};Object.keys(x[0]).forEach(function(k){var D=x[0][k];if(D&&D.name&&D.distance>=30&&/^\d{4}-\d\d-\d\d$/.test(D.date||"")&&Array.isArray(D.aids))c[k]=D});if(!Object.keys(c).length||!window.RacePace)throw 0;done(c)}).catch(function(){done(null)});
}
document.addEventListener("DOMContentLoaded",function(){
  var h=location.hash.length>4&&dec(location.hash.slice(1)),ok=h&&typeof h==="object"&&typeof h.r==="string"&&/^[a-z0-9-]{2,80}$/.test(h.r);
  if(ok){["c","p","n"].forEach(function(k){var v=h[k];st[k]=v&&typeof v==="object"&&!Array.isArray(v)?v:{}});st.r=h.r;st.g=num(h.g,3,120,28);st.f=FADE[h.f]?h.f:"l";st.w=typeof h.w==="string"?h.w.slice(0,30):"";if(hm(h.t)!=null)st.t=h.t;if(typeof h.k==="string")st.k=h.k;if(h.r==="own")["on","od","ol","os","ox"].forEach(function(k){st[k]=typeof h[k]==="string"?h[k].slice(0,3000):h[k]});view=/[?&]v=crew/.test(location.search)}
  else fromQuery();
  hold=bare();options();mode();ready();sync();draw();catalogue();
  if(view)setTimeout(function(){ev("plan_crew_open",st.r)},1500);
  function touched(){if(!touched.x){touched.x=1;ev("plan_crew_start",st.r)}}
  $("#race").addEventListener("change",function(){if(!this.value)return;eg=false;quiet();if(this.value==="own"){var g=st.g;if(!st.ol||st.r!=="own"){if(st.ol&&st.on){st.r="own"}else Object.keys(OWN).forEach(function(k){st[k]=OWN[k]})}st.c={};st.p={};st.n={};moved=false;live=null;from="";st.g=g||28}else pick(this.value);sync();draw();touched()});
  $("#goal").addEventListener("change",function(){st.g=num(this.value,3,120,28);this.value=st.g;draw();touched()});
  $("#fade").addEventListener("change",function(){st.f=this.value;draw();touched()});
  $("#stt").addEventListener("change",function(){var b=hm(this.value);if(b==null)return;st.t=this.value;if(known(st.r)&&race().pub===b)delete st.t;draw();touched()});
  $("#name_").addEventListener("input",function(){st.w=this.value.trim().slice(0,30);draw()});
  $("#only").addEventListener("change",draw);
  $("#typeb").addEventListener("click",function(){var R=race();toOwn(R.n,R.d,R.day,R.b,R.lim,R.a);sync();draw();$("#own").scrollIntoView({block:"start"});$("#ol").focus({preventScroll:true})});
  ["on","od","ol","os","ox"].forEach(function(k){$("#"+k).addEventListener("change",function(){st[k]=this.value;draw();touched()})});
  $("#rowsb").addEventListener("change",function(e){var d=e.target.dataset,s=null;if(d.c!=null){st.c[d.c]=e.target.checked?1:0;s='[data-c="'+d.c+'"]'}else if(d.p!=null){if(e.target.checked)st.p[d.p]=1;else delete st.p[d.p];s='[data-p="'+d.p+'"]'}else if(d.n!=null){if(e.target.value.trim())st.n[d.n]=e.target.value.trim();else delete st.n[d.n];if(!eg)save()}
    if(s){draw();var x=$("#rowsb "+s);if(x)x.focus({preventScroll:true})}touched()});
  function chosen(m){if(!eg)return true;say(m,"This is the example sheet. Pick your race first, at the top.");$("#race").focus();return false}
  $("#print").addEventListener("click",function(){ev("plan_crew_print",st.r);window.print()});
  ["share","share2"].forEach(function(id){$("#"+id).addEventListener("click",function(){var m=$(id==="share"?"#smsg":"#tmsg");if(!chosen(m))return;var u=link(),good=function(){say(m,"Link copied. Text it to your crew.",true)};ev("plan_crew_share",st.r);
    if(navigator.share&&/Mobi|Android/i.test(navigator.userAgent)){navigator.share({title:$("#who").textContent,url:u}).catch(function(){});return}
    (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(good).catch(function(){say(m,"Copy this link: "+u,true)})})});
  $("#mine").addEventListener("click",function(){view=false;live=null;from="";st.c={};st.p={};st.n={};st.w="";moved=false;mode();sync();draw();window.scrollTo(0,0)});
  $("#lgo").addEventListener("click",function(){var i=$("#lk").value,t=$("#lt").value,m=$("#lmsg");if(i===""||!t){say(m,"Pick the station and the time you saw your runner.");return}
    var R=race(),h=(hm(t)-R.b)/60,p;live=null;p=plan();var k=p.findIndex(function(x){return String(x.i)===i}),want=p[k].h;if(R.shift&&wall(R,want)>=R.shift.at)h-=R.shift.by/60;while(h<want-12)h+=24;if(h<=0)h+=24;
    live={k:k,h:h};draw();var d=h-want;say(m,Math.abs(d)<1/60?"Right on plan. The times below stay the same.":dur(d)+(d>0?" behind":" ahead of")+" the plan. The times after "+p[k].n+" are updated.",true)});
  $("#lclr").addEventListener("click",function(){live=null;$("#lmsg").hidden=true;$("#lt").value="";draw()});
  API="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-crew";
  var f=$("#mail");f.addEventListener("submit",function(e){if(!chosen(f.querySelector(".msg")))e.stopImmediatePropagation(),e.preventDefault()});
  wire(f,"sheet",function(){return{email:$("#cemail").value,sheet:enc(pack()),race:race().n}},function(j,f){say(f.querySelector(".msg"),j.delayed?"The email didn't go out just now. Use the copy button above to keep your link.":"Sent. Check your inbox (and spam) for your sheet's link.",true)});
});
})();
