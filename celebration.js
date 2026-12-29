(function(){
  "use strict";
  var ALLOWED=["super_admin","admin","crm_manager"];
  var LEAP_POLICY="FEB28"; // Match CE_LEAP_POLICY in Apps Script.
  var session=null,items=[],wishes=[],reviews=[];
  function el(id){return document.getElementById(id);}
  function sessionInfo(){try{var t=sessionStorage.getItem("crm_token"),u=sessionStorage.getItem("crm_user");return t&&u?{token:t,user:JSON.parse(u)}:null;}catch(e){return null;}}
  function api(action,payload){
    if(typeof CRM_API_URL!=="string"||!CRM_API_URL||(typeof deepaIsPlaceholder==="function"&&deepaIsPlaceholder(CRM_API_URL)))return Promise.resolve({ok:false,error:"App is not connected."});
    return fetch(CRM_API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(Object.assign({},payload||{},{action:action,token:session?session.token:""}))})
      .then(function(r){if(!r.ok)throw Error("Network error");return r.text();}).then(function(t){try{return JSON.parse(t);}catch(e){throw Error("Invalid response");}})
      .catch(function(){return {ok:false,error:"Connection error. Please try again."};});
  }
  function message(text,error){var m=el("message");m.textContent=text||"";m.className="message"+(error?" error":"");}
  function isoParts(d){return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0");}
  function dateFrom(s){var p=String(s||"").split("-").map(Number);return new Date(Date.UTC(p[0],p[1]-1,p[2]));}
  function today(){var parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()),d={};parts.forEach(function(p){d[p.type]=p.value;});return d.year+"-"+d.month+"-"+d.day;}
  function addDays(s,n){var d=dateFrom(s);d.setUTCDate(d.getUTCDate()+n);return isoParts(d);}
  function range(){
    var t=today(),p=el("period").value,d=dateFrom(t),from=t,to=t;
    if(p==="week"){var day=d.getUTCDay(),days=(7-day)%7;to=addDays(t,days);}
    if(p==="month")to=isoParts(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)));
    if(p==="nextmonth"){from=isoParts(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)));to=isoParts(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+2,0)));}
    if(p==="custom"){from=el("fromDate").value;to=el("toDate").value;if(!from||!to)return {error:"Choose both dates. / இரண்டு தேதிகளையும் தேர்வு செய்யவும்."};if(from<t)from=t;if(to<from)return {error:"Choose an end date on or after the start date and today."};if(dateFrom(to).getUTCFullYear()-dateFrom(from).getUTCFullYear()>50)return {error:"Choose a period of no more than 50 years."};}
    return {from:from,to:to};
  }
  function occurrence(event,year){
    var s=String(event.event_date||"");if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return "";
    if(event.event_type==="wedding")return s;
    var m=s.slice(5,7),d=s.slice(8,10),leap=(year%4===0&&(year%100!==0||year%400===0));
    if(m==="02"&&d==="29"&&!leap){if(LEAP_POLICY==="ONLY")return "";if(LEAP_POLICY==="MAR01"){m="03";d="01";}else if(LEAP_POLICY==="FEB28"){m="02";d="28";}else return "";}
    var candidate=year+"-"+m+"-"+d;return candidate>=s?candidate:"";
  }
  function expand(from,to){
    var out=[],fy=Number(from.slice(0,4)),ty=Number(to.slice(0,4));
    items.forEach(function(x){
      if(x.event_type==="wedding"){var d=occurrence(x,fy);if(d&&d>=from&&d<=to)out.push({event:x,date:d});return;}
      for(var y=fy;y<=ty;y++){var d=occurrence(x,y);if(d&&d>=from&&d<=to)out.push({event:x,date:d});}
    });
    return out.sort(function(a,b){return a.date.localeCompare(b.date)||String(a.event.customer_name||"").localeCompare(String(b.event.customer_name||""));});
  }
  function wished(eventId,date){for(var i=0;i<wishes.length;i++)if(String(wishes[i].event_id)===String(eventId)&&wishes[i].occurrence_date===date)return wishes[i].status;return "Not Yet Wished";}
  function node(tag,text,cls){var x=document.createElement(tag);x.textContent=text==null?"":String(text);if(cls)x.className=cls;return x;}
  function formatted(s){var p=s.split("-");return p[2]+"/"+p[1]+"/"+p[0];}
  function draw(){
    var r=range(),host=el("events");host.replaceChildren();if(r.error){message(r.error,true);return;}message("",false);
    var selected=expand(r.from,r.to),todayEvents=expand(today(),today());
    el("countToday").textContent=String(todayEvents.length);
    el("countWeddingCollected").textContent=String(items.filter(function(e){return e.event_type==="wedding";}).length);
    ["wedding","birthday","anniversary"].forEach(function(t){el("count"+t.charAt(0).toUpperCase()+t.slice(1)).textContent=String(selected.filter(function(x){return x.event.event_type===t;}).length);});
    var q=el("search").value.trim().toLowerCase(),type=el("eventType").value,filter=el("wishFilter").value;
    var visible=selected.filter(function(x){var e=x.event,match=(String(e.customer_name||"")+" "+String(e.mobile||"")).toLowerCase();return (type==="all"||e.event_type===type)&&(filter==="all"||wished(e.event_id,x.date)===filter)&&(!q||match.indexOf(q)!==-1);});
    if(!visible.length){host.appendChild(node("div","No matching celebrations in this period. / இந்தக் காலத்தில் கொண்டாட்டங்கள் இல்லை.","empty"));return;}
    visible.forEach(function(x){
      var e=x.event,card=node("article","","celebration-item"),date=node("div",formatted(x.date),"event-date"),main=node("div","","event-main"),status=node("div","","event-status");
      date.appendChild(node("small",x.date===today()?"Today / இன்று":"Upcoming / வரவிருக்கும்"));card.appendChild(date);
      main.appendChild(node("div",({wedding:"Wedding / திருமணம்",birthday:"Birthday / பிறந்தநாள்",anniversary:"Anniversary / திருமண நாள்"})[e.event_type]||"Celebration","event-type"));
      main.appendChild(node("h3",e.customer_name||"Name not recorded"));
      var mobile=node("p","");if(e.mobile){var link=node("a",e.mobile);link.href="tel:"+String(e.mobile).replace(/[^+0-9]/g,"");mobile.appendChild(link);}else mobile.textContent="Mobile not recorded";main.appendChild(mobile);
      if(e.needs_review)main.appendChild(node("p","Incomplete details — review needed.","hint"));card.appendChild(main);
      var current=wished(e.event_id,x.date),label=node("div",current),button=node("button",current==="Wished"?"Mark Not Yet Wished":"Mark Wished","secondary");button.type="button";
      button.addEventListener("click",function(){
        var target=current==="Wished"?"Not Yet Wished":"Wished";button.disabled=true;
        api("celebration_set_wish",{event_id:e.event_id,occurrence_date:x.date,status:target}).then(function(res){button.disabled=false;if(!res.ok){message(res.error||"Could not update wish status.",true);return;}var old=wishes.filter(function(w){return !(String(w.event_id)===String(e.event_id)&&w.occurrence_date===x.date);});old.push({event_id:e.event_id,occurrence_date:x.date,status:target});wishes=old;draw();});
      });status.appendChild(label);status.appendChild(button);card.appendChild(status);host.appendChild(card);
    });
  }
  function renderReviews(){
    var panel=el("reviewPanel"),host=el("reviewRecords");host.replaceChildren();panel.hidden=!reviews.length;
    if(!reviews.length)return;el("reviewSummary").textContent=reviews.length+" date record(s) need review — view details";
    reviews.forEach(function(r){
      var item=node("div","","record");
      item.appendChild(node("h3",(r.event_type||"Event")+" · "+(r.customer_name||"Name not recorded")));
      item.appendChild(node("p","Mobile: "+(r.mobile||"Not recorded")+" · Entered date: "+(r.date_raw||"Not recorded")));
      var refs=(r.sources||[]).map(function(x){return (x.kind||"source")+": "+(x.source_id||"not recorded");}).join(", ");
      item.appendChild(node("p","Source record: "+(refs||"Not available")+". Ask the CRM sheet administrator to review the source details.","hint"));host.appendChild(item);
    });
  }
  function load(){
    el("refresh").disabled=true;message("Loading celebrations… / விவரங்கள் பெறப்படுகின்றன…",false);
    api("celebration_list",{}).then(function(r){el("refresh").disabled=false;if(!r.ok){message(r.error||"Unable to load celebrations.",true);return;}items=Array.isArray(r.events)?r.events:[];wishes=Array.isArray(r.wishes)?r.wishes:[];reviews=Array.isArray(r.review_records)?r.review_records:[];draw();renderReviews();});
  }
  function boot(){
    session=sessionInfo();if(!session){window.location.href="index.html";return;}
    if(!session.user||ALLOWED.indexOf(session.user.role)===-1){el("accessMessage").hidden=false;el("accessMessage").textContent="This dashboard is available to CRM Manager, Admin and Super Admin.";return;}
    el("dashboard").hidden=false;el("fromDate").min=today();el("toDate").min=today();el("fromDate").value=today();el("toDate").value=today();
    el("period").addEventListener("change",function(){el("customDates").hidden=this.value!=="custom";draw();});["eventType","wishFilter","fromDate","toDate","search"].forEach(function(k){el(k).addEventListener(k==="search"?"input":"change",draw);});el("refresh").addEventListener("click",load);load();
  }
  boot();
})();
