// "Share your race" page (/races/share-your-race/): runners send a short race report for a spotlight (AI Max job 191, Dec 17 2026).
// Faceless brand: the page speaks as the 100 Mile Supply team / Coach Miles, never as a person.
// Posts to the ms-club edge function, route=spotlight with form:"share" (ms-club v4), which stores a 'pending' row in ms_spotlights
// (honeypot, 4 per IP a day, nothing goes public until it's reviewed). Email is optional; with it the runner gets one confirmation
// and, if they tick the box, a link to the free first 50K plan.
const API = "https://qgwbrwqyeyvrilwemtvy.supabase.co/functions/v1/ms-club";

export function sharePage(races, h) {
  const { BASE, esc, shortName, page } = h;
  const names = [...new Set(races.map((r) => shortName(r)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const slugToName = Object.fromEntries(races.map((r) => [r.slug, shortName(r)]));
  const path = `${BASE}/share-your-race/`;
  const title = "Share Your Race: Ultra Race Reports From Everyday Runners | 100 Mile Supply";
  const description = "Ran a 50K, 50 miler, 100K or 100 miler? Tell other runners the hardest moment, one tip and what you ate. Finishes and DNFs both count.";
  const css = `<style>
.share{max-width:680px}.share form{display:grid;gap:16px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:20px}
.share label{display:grid;gap:6px;font-weight:700;font-size:15px}.share label small{font-weight:400;color:var(--muted);font-size:13px}
.share input[type=text],.share input[type=email],.share input[type=url],.share select,.share textarea{width:100%;box-sizing:border-box;font-size:16px;background:#0f0f0f;border:1px solid var(--line);color:var(--text);border-radius:10px;padding:11px 12px;font-family:inherit}
.share textarea{min-height:92px;resize:vertical}.share .two{display:grid;grid-template-columns:1fr 1fr;gap:16px}
.share fieldset{border:0;padding:0;margin:0;display:grid;gap:8px}.share legend{font-weight:700;font-size:15px;margin-bottom:6px}
.share .radios{display:flex;gap:10px;flex-wrap:wrap}.share .radios label{display:flex;align-items:center;gap:8px;font-weight:600;background:#0f0f0f;border:1px solid var(--line);border-radius:10px;padding:10px 14px;cursor:pointer}
.share .check{display:flex;gap:10px;align-items:flex-start;font-weight:400;font-size:14px;line-height:1.45}.share .check input{margin-top:3px;width:18px;height:18px;flex:none}
.share .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}.share .msg{margin:0;font-size:15px}.share .msg.err{color:#ef5350}
.share .done{background:var(--panel);border:1px solid var(--accent);border-radius:14px;padding:20px}
.share ol{padding-left:20px;color:#d4d4d4;line-height:1.6}
@media (max-width:560px){.share .two{grid-template-columns:1fr}.share form{padding:16px}.share .btn{width:100%}}
</style>`;
  const body = `<section class="hero share"><p class="kicker">Race reports</p>
<h1>Share your race</h1>
<p class="sub">Finished it, or stopped at mile 62? Both count. Tell the next runner what it was really like: the hardest moment, one tip, and what you ate. It takes about three minutes.</p></section>
<section class="share">
<form id="share" novalidate>
<div class="hp" aria-hidden="true"><label>Company<input type="text" name="company" tabindex="-1" autocomplete="off"></label></div>
<div class="two">
<label>First name or nickname<small>Shown with your report. No last names needed.</small><input type="text" name="name_" required maxlength="60" autocomplete="nickname"></label>
<label>Race<small>Name and year</small><input type="text" name="race" required maxlength="120" list="race-names" placeholder="Mohican 100, 2026"></label>
</div>
<datalist id="race-names">${names.map((n) => `<option value="${esc(n)}">`).join("")}</datalist>
<div class="two">
<label>Distance<select name="distance" required><option value="">Pick one</option><option>50K</option><option>50 miles</option><option>100K</option><option>100 miles</option><option>200+ miles</option><option>Other</option></select></label>
<label>Finish time or where you stopped<small>Optional</small><input type="text" name="finish" maxlength="60" placeholder="27:41, or mile 62"></label>
</div>
<fieldset><legend>How did it end?</legend><div class="radios">
<label><input type="radio" name="result" value="finish" required> Finished</label>
<label><input type="radio" name="result" value="dnf"> Stopped early (DNF)</label></div></fieldset>
<label>What was the hardest moment?<small>Where on the course, and what got you through it (or didn't).</small><textarea name="hardest" maxlength="1200"></textarea></label>
<label>One tip for someone running it for the first time<textarea name="tip" maxlength="1200"></textarea></label>
<label>What did you eat and drink?<small>What worked, and what your stomach said no to.</small><textarea name="food" maxlength="1200"></textarea></label>
<label>Email<small>Optional. Only used to tell you if we feature your report. Never shown.</small><input type="email" name="email" maxlength="200" autocomplete="email" placeholder="you@email.com"></label>
<label class="check"><input type="checkbox" name="wants_plan"><span>Also send me the free 12-week first 50K plan (needs an email above).</span></label>
<label class="check"><input type="checkbox" name="permission" required><span>I'm 18 or older, this is my own race, and 100 Mile Supply may feature it, edited for length, on its website, emails and social channels with the name above. I can ask to have it taken down at any time.</span></label>
<div><button class="btn" type="submit">Send my race report</button></div>
<p class="msg" role="status" hidden></p>
</form>
</section>
<section class="share"><h2>What happens next</h2>
<ol><li>We read every report. Nothing goes on the site until we've checked it.</li>
<li>Featured reports go on the race's guide page so the next runner can learn from you. If you left an email, you get the link the day it goes up.</li>
<li>Want it changed or taken down? Email <a href="mailto:support@100milesupply.com">support@100milesupply.com</a> and we do it.</li></ol>
<p>Looking for your next one? <a href="${BASE}/">Browse every race guide</a>, or check the <a href="${BASE}/registration-2027/">2027 lottery and registration dates</a>.</p></section>
<script>
(function(){
var f=document.getElementById("share"),m=f.querySelector(".msg"),API=${JSON.stringify(API)},S=${JSON.stringify(slugToName).replace(/</g, "\\u003c")};
var q=new URLSearchParams(location.search),TEST=/utm_source=aimax_check|[?&]test=1/.test(location.search);
var pre=q.get("race");if(pre&&S[pre])f.race.value=S[pre];
function say(t,ok){m.textContent=t;m.className="msg"+(ok?"":" err");m.hidden=false}
f.addEventListener("submit",function(e){e.preventDefault();
  var r=f.querySelector("input[name=result]:checked"),em=f.email.value.trim(),ans=(f.hardest.value+f.tip.value+f.food.value).trim();
  if(!f.name_.value.trim())return say("Please add a first name or nickname.");
  if(!f.race.value.trim())return say("Which race was it?");
  if(!f.distance.value)return say("Pick the distance you ran.");
  if(!r)return say("Did you finish, or stop early? Either one counts.");
  if(ans.length<40)return say("Tell us a little more. A sentence or two on any of the three questions is enough.");
  if(em&&!/^[^@\\s]+@[^@\\s]+\\.[a-z]{2,}$/i.test(em))return say("Please check the email address, or leave it blank.");
  if(f.wants_plan.checked&&!em)return say("Add your email so we can send the free plan, or untick that box.");
  if(!f.permission.checked)return say("Please tick the permission box so we're allowed to share your report.");
  var b=f.querySelector("button"),t=b.textContent;b.disabled=true;b.textContent="Sending...";m.hidden=true;
  var u={};["utm_source","utm_medium","utm_campaign","utm_content"].forEach(function(k){if(q.get(k))u[k]=q.get(k).slice(0,80)});if(!u.utm_source)u.utm_source=pre?"guide":"races";if(document.referrer)u.ref=document.referrer.slice(0,120);
  var body={form:"share",name:f.name_.value,race:f.race.value,distance:f.distance.value,finish:f.finish.value,result:r.value,hardest:f.hardest.value,tip:f.tip.value,food:f.food.value,email:em,wants_plan:f.wants_plan.checked,permission:true,company:f.company.value,page:location.pathname+(pre?"?race="+pre:""),utm:u};if(TEST)body.test=true;
  fetch(API+"?route=spotlight",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}).then(function(x){return x.json().then(function(j){if(!x.ok||j.error)throw new Error(j.error||"That didn't go through. Please try again.");return j})})
  .then(function(){try{if(window.axEv)axEv("signup",(TEST?"test:":"")+"share-race"+(em?"":"-noemail"))}catch(_){}
    var d=document.createElement("div");d.className="done";d.innerHTML="<h2>Got it. Thank you.</h2><p>We read every report. "+(em?"If we feature yours, we email you the link the day it goes up."+(f.wants_plan.checked?" Your free 50K plan link is in the same email.":""):"If we feature yours, it goes on the race's guide page.")+"</p><p class=\\"taps\\"><a href=\\""+${JSON.stringify(BASE)}+"/\\">Back to the race guides</a></p>";f.replaceWith(d);d.scrollIntoView({block:"start"})})
  .catch(function(x){say(x.message==="Failed to fetch"?"We couldn't reach the server. Check your connection and try again.":x.message)})
  .finally(function(){b.disabled=false;b.textContent=t});
});
})();
</script>`;
  return page({ title, description, path, body, extraHead: css, jsonld: [{ "@context": "https://schema.org", "@type": "WebPage", name: "Share your race", url: `https://100milesupply.com${path}`, description }] });
}
