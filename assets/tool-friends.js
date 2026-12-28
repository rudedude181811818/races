/* Crews on the 100 miles in January page: 2 to 12 friends, one mile board, by link (job 1350, Dec 27 2026).
   Runs after tool-january.js and only listens to it: if this file or the server is gone, the page works as it does for one person.
   Server: edge function races-crew. A place in a crew is a key kept in this browser; the link to the crew holds the code only. */
(function(){
"use strict";
var J=window.JAN,box=document.getElementById("crew"),btn=document.getElementById("crewbtn");if(!J||!J.logs||!box||!btn||!window.fetch)return;
var API="https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/races-crew?route=",q=new URLSearchParams(location.search),PAGE="/races/100-miles-in-january/";
var TEST=/utm_source=aimax_check|[?&]test=1/.test(location.search)||/AIMaxSiteCheck/.test(navigator.userAgent);
var KEY="jan100-"+J.Y+"-crews",FROM="jan100-"+J.Y+"-from",code=(/^[A-Za-z0-9]{16}$/.exec(q.get("crew")||"")||[])[0]||(q.get("crew")?"x":""),MOST=12,CROWD=3;
var where=document.getElementById("where"),alone=where?where.textContent:"",mine=[],boards={},form=null,guest=null,note="",saw={},line={};
function get(k){try{return localStorage.getItem(k)}catch(_){return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(_){}}
function keep(){put(KEY,JSON.stringify(mine))}
function read(){var a;try{a=JSON.parse(get(KEY)||"[]")}catch(_){}return(Array.isArray(a)?a:[]).filter(function(m){return m&&/^[A-Za-z0-9]{32}$/.test(m.k)})}
function ev(n){try{if(window.axEv)axEv("plan_jancrew_"+n,(TEST?"test":""))}catch(_){}}
function ask(route,b){b.y=J.Y;if(TEST)b.test=true;var c=window.AbortController?new AbortController():null,t=c&&setTimeout(function(){c.abort()},12000);
  return fetch(API+route,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b),signal:c?c.signal:undefined}).then(function(r){return r.json().then(function(j){if(!r.ok||j.error){var e=new Error(j.error||"");e.why=j.why||"down";throw e}return j})}).catch(function(e){if(!e.why){e=new Error("We couldn't reach the crew board. Your own miles are safe on this page.");e.why="down"}throw e}).finally(function(){clearTimeout(t)})}
function el(t,txt,c){var e=document.createElement(t);if(txt!=null)e.textContent=txt;if(c)e.className=c;return e}
function button(txt,c,f){var b=el("button",txt,c);b.type="button";b.onclick=f;return b}
function sure(txt,again,f){var b=button(txt,"lk",function(){if(b.dataset.on){f(b);return}b.dataset.on=1;b.textContent=again;setTimeout(function(){if(b.isConnected){delete b.dataset.on;b.textContent=txt}},6000)});return b}
function mi(n){n=Math.round(n*10)/10;return n+(n===1?" mile":" miles")}
function link(c){return location.origin+PAGE+"?crew="+c+"&utm_source=crew"}
function by(k){return mine.filter(function(m){return m.k===k})[0]}
function same(a,b){var n;for(n=1;n<=31;n++)if((a||{})[n]!==(b||{})[n])return false;return true}

/* ---- my miles: this page is the truth, the board gets a copy. m.w = they still have to be sent (no connection the last time) ---- */
function send(m){m.w=1;keep();return line[m.k]=(line[m.k]||Promise.resolve()).then(function(){ // one after the other, so an older list never lands on top of a newer one
  var l=J.logs(),b=boards[m.k];if(!by(m.k))return;if(b&&!b.bad&&same(b.l,l)){delete m.w;keep();return}
  return ask("log",{k:m.k,l:l}).then(function(b){delete m.w;got(m,b);if(!same(l,J.logs()))m.w=1}).catch(function(e){fail(m,e)})})}
function got(m,b){boards[m.k]=b;m.c=b.code;m.n=b.name;keep();draw()}
function fail(m,e){if(e.why==="out"){mine=mine.filter(function(x){return x.k!==m.k});delete boards[m.k];keep();note="You're no longer in "+(m.n||"that crew")+". Your own miles are still on this page."}else boards[m.k]=boards[m.k]&&!boards[m.k].bad?boards[m.k]:{bad:e.message};draw()}
function load(m){return ask("mine",{k:m.k}).then(function(b){got(m,b);if(!m.w)J.add(b.l||{});if(m.w||!same(J.logs(),b.l))return send(m)}).catch(function(e){fail(m,e)})}
document.addEventListener("jan:save",function(){mine.forEach(function(m){var b=boards[m.k];if(!b||b.bad||!same(b.l,J.logs()))send(m)})});

/* ---- drawing ---- */
function bar(d,of){var o=el("div",null,"cbar"),i=el("i");i.style.width=Math.min(100,100*d/of)+"%";o.appendChild(i);o.setAttribute("aria-hidden","true");return o}
function table(b,people){var ol=el("ul",null,"cl");people.forEach(function(p){var li=el("li"),n=el("b",p.nick),s=el("span",mi(p.miles));if(p.seat===b.you)n.appendChild(el("small"," you"));if(p.captain)n.appendChild(el("small"," captain"));li.appendChild(n);li.appendChild(s);ol.appendChild(li)});return ol}
function top(b){var d=document.createDocumentFragment(),t=0,of=b.each*b.people.length;b.people.forEach(function(p){t+=p.miles});var h=el("h2",b.name);h.tabIndex=-1;d.appendChild(h);d.appendChild(el("p",Math.round(t*10)/10+" of "+of+" miles together. That's "+b.each+" for each of you.","ct"));d.appendChild(bar(t,of));d.appendChild(table(b,b.people));return d}
function msg(p,t,ok){var m=p.querySelector(".msg");if(!m){m=el("p",null,"msg");m.setAttribute("role","status");p.appendChild(m)}m.textContent=t;m.className="msg "+(ok?"ok":"err")}
function invite(card,c){ev("share");var u=link(c),t="Let's each do 100 miles in January, running or walking. Join my crew:";
  function hand(){var i=card.querySelector(".cu");i.focus();i.select();msg(card,"Copy the link above and send it to your friends.",true)}
  function copy(){if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){msg(card,"Link copied. Paste it in your group chat.",true)},hand);else hand()}
  if(navigator.share&&/Android|iPhone|iPad/i.test(navigator.userAgent))navigator.share({text:t+" "+u}).catch(function(e){if(e&&e.name!=="AbortError")copy()});else copy()}
function act(card,m,route,x,done){card.querySelectorAll("button").forEach(function(b){b.disabled=true});x.k=m.k;ask(route,x).then(done).catch(function(e){card.querySelectorAll("button").forEach(function(b){b.disabled=false});if(e.why==="out")fail(m,e);else msg(card,e.message)})}
function board(m){
  var c=el("div",null,"month cc"),b=boards[m.k];
  if(!b||b.bad){c.appendChild(el("h2",m.n||"Your crew"));c.appendChild(el("p",b?b.bad:"Loading the board..."));if(b)c.appendChild(button("Try again","btn alt",function(){delete boards[m.k];draw();load(m)}));return c}
  c.appendChild(top(b));c.appendChild(el("p","Log your miles in the calendar as always. They show up here by themselves.","tip"));
  if(b.people.length<b.most){var r=el("div",null,"btnrow");r.appendChild(button(b.people.length<2?"Invite your friends":"Invite another friend","btn",function(){invite(c,b.code)}));c.appendChild(r);
    var i=el("input",null,"cu");i.readOnly=true;i.value=link(b.code);i.setAttribute("aria-label","Link to your crew");i.name="crewlink";i.onclick=function(){i.select()};c.appendChild(i)}
  else c.appendChild(el("p","Your crew is full: "+b.most+" people.","tip"));
  if(b.captain){var d=el("details"),caps=b.people.filter(function(p){return p.captain}).length;d.appendChild(el("summary","You're a captain: remove someone, or change the link"));
    b.people.forEach(function(p){if(p.captain)return;var w=el("div",null,"cm");w.appendChild(el("b",p.nick));
      if(caps<2)w.appendChild(sure("Make captain","Tap again to confirm",function(){act(c,m,"captain",{seat:p.seat,nick:p.nick},function(x){got(m,x)})}));
      w.appendChild(sure("Remove","Tap again to remove",function(){act(c,m,"remove",{seat:p.seat,nick:p.nick},function(x){got(m,x)})}));d.appendChild(w)});
    d.appendChild(sure("Make a new link","Tap again: the old link stops working",function(){act(c,m,"newlink",{},function(x){got(m,x)})}));
    d.appendChild(el("p","A new link keeps out someone you removed. Everybody in the crew stays in it.","fine"));c.appendChild(d)}
  var e=el("div",null,"cend");if(mine.length<CROWD&&J.open())e.appendChild(button("Start a crew of your own","lk",function(){show("start")}));
  e.appendChild(sure("Leave this crew","Tap again: your name and miles leave the board",function(){act(c,m,"leave",{},function(){mine=mine.filter(function(x){return x.k!==m.k});delete boards[m.k];keep();note="You left "+b.name+". Your own miles are still on this page.";draw()})}));c.appendChild(e);return c}
function entry(){ // the form: start a crew, or join the one from the link
  var join=form==="join",c=el("div",null,"month cc"),f=el("form"),any=Object.keys(J.logs()).length;
  if(join){c.appendChild(top(guest));if(guest.people.length>=guest.most){c.appendChild(el("p","This crew is full: "+guest.most+" people."));if(J.open())c.appendChild(button("Start a crew of your own","btn",function(){show("start")}));return c}
    c.appendChild(el("p","A friend sent you this link. Join, and your miles count here too."))}
  else{var h=el("h2","Do it with friends");h.tabIndex=-1;c.appendChild(h);c.appendChild(el("p","Start a crew, send the link to your friends, and see everybody's miles on one board. 2 to "+MOST+" people, each doing 100 miles."))}
  f.innerHTML='<label for="nick">Your nickname<small>Up to 20 characters. Don\'t use your full name: everyone with the link can see it.</small></label><div class="qrow"><input id="nick" name="nick" maxlength="20" autocomplete="off" autocapitalize="words" required><button class="btn" type="submit"></button></div>';
  f.querySelector("button").textContent=join?"Join":"Start";c.appendChild(f);
  c.appendChild(el("p",(any?"The miles you already logged here come along. ":"")+"No email, no account. We keep your nickname and your miles for each day, and delete them 90 days after the crew's last logged miles.","fine"));
  f.onsubmit=function(x){x.preventDefault();var b=f.querySelector("button"),n=f.nick.value.trim();if(!n)return;b.disabled=true;var o={nick:n,l:J.logs()};if(join)o.code=code;else if(get(FROM))o.from=get(FROM);
    ask(join?"join":"start",o).then(function(r){var m={k:r.k,c:r.code,n:r.name};mine.unshift(m);boards[m.k]=r;keep();ev(join?"join":"start");form=null;guest=null;note="";draw();if(!same(r.l,J.logs()))send(m);var h=box.querySelector("h2");if(h){h.tabIndex=-1;h.focus({preventScroll:true});box.scrollIntoView({block:"start",behavior:"smooth"})}})
    .catch(function(e){b.disabled=false;msg(c,e.message);if(e.why==="full"&&join)look()})};
  return c}
function show(f){form=f;draw();var i=box.querySelector("#nick");if(i){i.focus({preventScroll:true});i.scrollIntoView({block:"center",behavior:"smooth"})}}
function draw(){
  var typed=box.querySelector("#nick"),had=typed&&typed.value,on=typed&&document.activeElement===typed,open=box.querySelector("details[open]");
  box.textContent="";if(note){var p=el("p",note,"month cn");p.setAttribute("role","status");box.appendChild(p)}
  if(form)box.appendChild(entry());mine.forEach(function(m){box.appendChild(board(m))});
  box.hidden=!box.firstChild;if(where)where.textContent=mine.length?"Your plan is saved in this browser, and your miles are on your crew's board too.":alone;btn.hidden=!!form||mine.length>0||!J.open();
  typed=box.querySelector("#nick");if(typed&&had)typed.value=had;if(typed&&on)typed.focus({preventScroll:true});if(open){var d=box.querySelector("details");if(d)d.open=true}}
function look(){ // somebody came with a link
  return ask("see",{code:code}).then(function(b){guest=b;if(!saw[code]){saw[code]=1;ev("open")}if(!get(FROM))put(FROM,code);form="join";draw()}).catch(function(e){form=null;note=e.message;draw();if(e.why!=="gone"){box.firstChild.appendChild(document.createElement("br"));box.firstChild.appendChild(button("Try again","lk",function(){note="";look()}))}})}

/* ---- start ---- */
mine=read();
(window.JANK||[]).forEach(function(k){if(!by(k))mine.push({k:k})});if(window.JANK)keep(); // my own link brought my place along
J.spot=function(){return mine.length?"&k="+mine.map(function(m){return m.k}).join("."):""};
if(code){var r=document.createElement("meta");r.name="robots";r.content="noindex";document.head.appendChild(r);
  var first=document.getElementById("cal").closest("section");first.parentNode.insertBefore(box.closest("section"),first)} // a friend's link: the crew comes first
btn.onclick=function(){show("start")};
draw();
Promise.all(mine.map(load)).then(function(){if(!code||mine.some(function(m){return m.c===code}))return;return look()});
window.addEventListener("storage",function(e){if(e.key!==KEY)return;var old=mine;mine=read();mine.forEach(function(m){if(!boards[m.k])load(m)});if(old.length!==mine.length)draw()});
})();
