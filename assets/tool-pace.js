// Pace and cutoff calculator. Shared by the embeddable widget (/embed/pace/) and its setup page (/for-race-directors/).
var PACE=(function(){
"use strict";
var F={e:1,l:1.08,m:1.18},W=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function enc(o){return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function dec(s){try{return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))))}catch(e){return null}}
function clean(r){
  if(!r||typeof r!=="object")return null;
  var d=parseFloat(r.d),l=parseFloat(r.l)||0;
  if(!(d>=3&&d<=350)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(r.s||""))return null;
  var a=(Array.isArray(r.a)?r.a:[]).slice(0,45).map(function(x){return[String(x[0]||"").slice(0,40),parseFloat(x[1]),/^\d \d\d:\d\d$/.test(x[2])?x[2]:0]}).filter(function(x){return x[0]&&x[1]>0&&x[1]<d}).sort(function(x,y){return x[1]-y[1]});
  return{n:String(r.n||"Race").slice(0,60),d:d,s:r.s,l:Math.min(150,Math.max(0,l)),a:a};
}
function at(s,h){var t=new Date(Date.parse(s+":00Z")+Math.round(h*60)*6e4),H=t.getUTCHours(),M=t.getUTCMinutes();return W[t.getUTCDay()]+" "+(H%12||12)+":"+(M<10?"0":"")+M+(H<12?" AM":" PM")}
function cut(s,c){if(!c)return null;var p=c.split(" "),q=p[1].split(":"),b=s.slice(11).split(":");return +p[0]*24+(+q[0])+q[1]/60-(+b[0])-b[1]/60}
function dur(h){var m=Math.round(Math.abs(h)*60);return m<60?m+" min":Math.floor(m/60)+"h"+(m%60?" "+(m%60)+"m":"")}
function hm(h){var m=Math.round(h*60);return Math.floor(m/60)+":"+(m%60<10?"0":"")+m%60}
function per(h,d){var s=Math.round(h*3600/d);return Math.floor(s/60)+":"+(s%60<10?"0":"")+s%60}
function rows(R,g,f){var o=R.a.map(function(a){return{n:a[0],m:a[1],h:g*Math.pow(a[1]/R.d,F[f]||1.08),c:cut(R.s,a[2])}});o.push({n:"Finish",m:R.d,h:g,c:R.l||null,fin:1});return o}
function goals(R){var hi=R.l||Math.ceil(R.d*.4),lo=Math.max(.5,Math.floor(R.d*.12)),st=hi>14?.5:.25,o=[];for(var h=lo;h<=hi+1e-6;h+=st)o.push(Math.round(h*100)/100);if(o[o.length-1]<hi)o.push(hi);return o}
return{enc:enc,dec:dec,clean:clean,at:at,cut:cut,dur:dur,hm:hm,per:per,rows:rows,goals:goals};
})();
