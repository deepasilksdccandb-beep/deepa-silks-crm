(function(){'use strict';
var ROLES=['super_admin','admin','crm_manager'],session=null,records=[],busy=false,loaded=false;
function el(x){return document.getElementById(x);}
function today(){var p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()),x={};p.forEach(function(a){x[a.type]=a.value;});return x.year+'-'+x.month+'-'+x.day;}
function getSession(){try{var t=sessionStorage.getItem('crm_token'),u=sessionStorage.getItem('crm_user');return t&&u?{token:t,user:JSON.parse(u)}:null;}catch(e){return null;}}
function show(target,msg,type){target.textContent=msg||'';target.className='message'+(type?' '+type:'');}
function api(action,data){
 if(typeof CRM_API_URL!=='string'||!CRM_API_URL||(typeof deepaIsPlaceholder==='function'&&deepaIsPlaceholder(CRM_API_URL)))return Promise.resolve({ok:false,error:'App is not connected.'});
 return fetch(CRM_API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({},data||{},{action:action,token:session.token}))})
 .then(function(r){if(!r.ok)throw Error('Network error');return r.text();}).then(function(t){return JSON.parse(t);})
 .catch(function(){return {ok:false,uncertain:true,error:'Connection error. Refresh and check the saved entry before trying again.'};});
}
function selected(){var d=el('reviewDate').value;return records.filter(function(r){return r.date===d;})[0]||null;}
function displayDate(s){return s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4);}
function chooseDate(){var r=selected();el('totalReviews').value=r?String(r.total_reviews):'';el('negativeReviews').value=r?String(r.negative_reviews):'';el('dateState').textContent=r?'Existing entry — changes will update this date. / இந்தத் தேதியின் பதிவை மாற்றலாம்.':'No entry saved for this date. / இந்தத் தேதியில் பதிவு இல்லை.';show(el('formMessage'),'','');}
function history(){
 var host=el('historyRows');host.replaceChildren();
 if(!records.length){show(el('historyMessage'),'No entries recorded yet. / இதுவரை பதிவு இல்லை.','');return;}
 show(el('historyMessage'),'','');records.slice(0,30).forEach(function(r){
   var tr=document.createElement('tr');[displayDate(r.date),r.total_reviews,r.negative_reviews].forEach(function(v){var td=document.createElement('td');td.textContent=String(v);tr.appendChild(td);});
   var td=document.createElement('td'),b=document.createElement('button');b.type='button';b.className='edit';b.textContent='Edit / மாற்று';b.addEventListener('click',function(){el('reviewDate').value=r.date;chooseDate();el('entryCard').scrollIntoView({behavior:'smooth'});});td.appendChild(b);tr.appendChild(td);host.appendChild(tr);
 });
}
function setBusy(value){busy=value;el('saveButton').disabled=value||!loaded;el('reviewDate').disabled=value;el('totalReviews').disabled=value;el('negativeReviews').disabled=value;}
function load(){loaded=false;setBusy(true);show(el('historyMessage'),'Loading entries… / பதிவுகள் பெறப்படுகின்றன…','');return api('google_review_list',{}).then(function(res){if(!res.ok){show(el('historyMessage'),res.error||'Unable to load entries.','error');return;}records=Array.isArray(res.records)?res.records:[];loaded=true;history();chooseDate();}).finally(function(){setBusy(false);});}
function save(e){e.preventDefault();if(busy||!loaded)return;
 var date=el('reviewDate').value,ts=el('totalReviews').value.trim(),ns=el('negativeReviews').value.trim();
 if(!date||date>today()){show(el('formMessage'),'Select today or an earlier date. / இன்று அல்லது முந்தைய தேதியைத் தேர்வு செய்யவும்.','error');return;}
 if(!/^\d+$/.test(ts)||!/^\d+$/.test(ns)||!Number.isSafeInteger(Number(ts))||!Number.isSafeInteger(Number(ns))||Number(ts)>1000000000||Number(ns)>1000000000){show(el('formMessage'),'Enter whole numbers of zero or more in both fields. / இரண்டு எண்ணிக்கைகளையும் சரியாக உள்ளிடவும்.','error');return;}
 if(Number(ns)>Number(ts)){show(el('formMessage'),'Negative reviews cannot exceed total reviews. / எதிர்மறை ரிவ்யூ மொத்தத்தை விட அதிகமாக இருக்க முடியாது.','error');return;}
 var old=selected();setBusy(true);show(el('formMessage'),'Saving… / சேமிக்கிறது…','');
 api('google_review_save',{date:date,total_reviews:Number(ts),negative_reviews:Number(ns),revision:old?old.revision:''}).then(function(res){
  if(!res.ok){show(el('formMessage'),res.error||'Unable to save.','error');if(res.conflict||res.uncertain){loaded=false;el('historyMessage').textContent='Refresh this page to check the current entry. / தற்போதைய பதிவைப் பார்க்க பக்கத்தைப் புதுப்பிக்கவும்.';}return;}
  records=records.filter(function(r){return r.date!==date;});records.push(res.record);records.sort(function(a,b){return b.date.localeCompare(a.date);});history();chooseDate();show(el('formMessage'),'Saved successfully. / வெற்றிகரமாகச் சேமிக்கப்பட்டது.','success');
 }).finally(function(){setBusy(false);});
}
function boot(){session=getSession();if(!session){window.location.href='index.html';return;}if(!session.user||ROLES.indexOf(session.user.role)===-1){el('accessMessage').hidden=false;show(el('accessMessage'),'This page is available to CRM Manager, Admin and Super Admin.','error');return;}
 el('entryCard').hidden=false;el('historyCard').hidden=false;el('reviewDate').max=today();el('reviewDate').value=today();el('reviewDate').addEventListener('change',chooseDate);el('reviewForm').addEventListener('submit',save);load();}
boot();})();
