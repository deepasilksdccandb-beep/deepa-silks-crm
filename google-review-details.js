(function(){'use strict';
var ROLES=['super_admin','admin','crm_manager'],session=null,records=[],editing=null,loading=false,loaded=false,saving=false,requestId='',pendingFingerprint='',uncertainEdit=false,uncertainCreate=false;
function el(id){return document.getElementById(id);}
function getSession(){try{var t=sessionStorage.getItem('crm_token'),u=sessionStorage.getItem('crm_user');return t&&u?{token:t,user:JSON.parse(u)}:null;}catch(e){return null;}}
function show(id,msg,type){var x=el(id);x.textContent=msg||'';x.className='message'+(type?' '+type:'');}
function api(action,data){
 if(typeof CRM_API_URL!=='string'||!CRM_API_URL||(typeof deepaIsPlaceholder==='function'&&deepaIsPlaceholder(CRM_API_URL)))return Promise.resolve({ok:false,error:'App is not connected.'});
 return fetch(CRM_API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(Object.assign({},data||{},{action:action,token:session.token}))})
 .then(function(r){if(!r.ok)throw Error('Network error');return r.text();}).then(function(t){return JSON.parse(t);})
 .catch(function(){return {ok:false,uncertain:true,error:'Connection error. The save may have completed; check before adding again.'};});
}
function makeRequestId(){if(window.crypto&&window.crypto.randomUUID)return window.crypto.randomUUID();if(window.crypto&&window.crypto.getRandomValues){var a=new Uint8Array(16);window.crypto.getRandomValues(a);return Array.from(a,function(x){return x.toString(16).padStart(2,'0');}).join('');}return Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);}
function displayDate(s){return s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4);}
function reset(){editing=null;requestId='';pendingFingerprint='';uncertainEdit=false;uncertainCreate=false;el('negativeReviewForm').reset();el('negativeReviewForm').hidden=true;el('addNegativeReview').hidden=false;show('negativeReviewMessage','','');}
function setBusy(v){saving=v;el('saveNegativeReview').disabled=v;el('cancelNegativeReview').disabled=v;el('negativeReviewStars').disabled=v;el('negativeReviewComment').disabled=v;}
function startNew(){if(!loaded||loading||saving)return;reset();el('negativeReviewForm').hidden=false;el('addNegativeReview').hidden=true;el('negativeReviewDateNote').textContent='Recorded date: today (India time). / இன்றைய தேதி தானாகச் சேர்க்கப்படும்.';el('negativeReviewStars').focus();}
function edit(r){if(!loaded||loading||saving)return;reset();editing=r;el('negativeReviewStars').value=String(r.stars);el('negativeReviewComment').value=r.comment;el('negativeReviewForm').hidden=false;el('addNegativeReview').hidden=true;el('negativeReviewDateNote').textContent='Recorded date: '+displayDate(r.recorded_date)+' (unchanged on correction).';el('negativeReviewForm').scrollIntoView({behavior:'smooth',block:'start'});}
function render(){var host=el('negativeReviewList');host.replaceChildren();if(!records.length){show('negativeReviewListMessage','No negative review details recorded yet. / எதிர்மறை ரிவ்யூக்கள் இன்னும் பதிவு செய்யப்படவில்லை.','');return;}
 show('negativeReviewListMessage','','');records.forEach(function(r){var item=document.createElement('article'),meta=document.createElement('div'),date=document.createElement('span'),stars=document.createElement('span'),body=document.createElement('p'),button=document.createElement('button');
 item.className='detail-item';meta.className='detail-meta';date.textContent=displayDate(r.recorded_date);stars.className='detail-stars';stars.textContent=String(r.stars)+' / 5 ★';meta.appendChild(date);meta.appendChild(stars);item.appendChild(meta);
 body.className='detail-comment';body.textContent=r.comment.trim()?r.comment:'Comment not entered / கருத்து பதிவு செய்யப்படவில்லை';item.appendChild(body);button.type='button';button.className='edit';button.textContent='Edit / மாற்று';button.addEventListener('click',function(){edit(r);});item.appendChild(button);host.appendChild(item);});}
function load(){loading=true;loaded=false;el('addNegativeReview').disabled=true;show('negativeReviewListMessage','Loading reviews… / பதிவுகள் பெறப்படுகின்றன…','');return api('google_review_detail_list',{}).then(function(res){if(!res.ok||!Array.isArray(res.records)){show('negativeReviewListMessage',res.error||'Unable to load negative reviews. Refresh and try again.','error');return;}records=res.records;loaded=true;render();}).finally(function(){loading=false;el('addNegativeReview').disabled=!loaded;});}
function save(e){e.preventDefault();if(!loaded||saving||uncertainEdit)return;
 var raw=el('negativeReviewStars').value,stars=Number(raw),comment=el('negativeReviewComment').value;
 if(!/^[1-5]$/.test(raw)){show('negativeReviewMessage','Select the number of stars. / ஸ்டார்களைத் தேர்வு செய்யவும்.','error');return;}
 if(comment.length>5000){show('negativeReviewMessage','The comment can be up to 5,000 characters.','error');return;}
 var payload={stars:stars,comment:comment},fingerprint=JSON.stringify(payload);
 if(editing){payload.review_id=editing.review_id;payload.revision=editing.revision;}
 else {if(requestId&&pendingFingerprint&&pendingFingerprint!==fingerprint){show('negativeReviewMessage','The earlier save may have completed. Restore those details and retry, or refresh and check the list before adding a different review.','error');return;}requestId=requestId||makeRequestId();pendingFingerprint=fingerprint;payload.request_id=requestId;}
 setBusy(true);show('negativeReviewMessage','Saving… / சேமிக்கிறது…','');api('google_review_detail_save',payload).then(function(res){
  if(!res.ok){show('negativeReviewMessage',res.error||'Unable to save.','error');if(editing&&(res.uncertain||res.conflict)){uncertainEdit=true;el('saveNegativeReview').disabled=true;show('negativeReviewListMessage','Refresh the page and check this review before editing again.','error');}else if(!editing&&(res.uncertain||res.conflict)){uncertainCreate=true;}else if(!editing){requestId='';pendingFingerprint='';}return;}
  if(!res.record||!res.record.review_id||!res.record.revision){if(editing)uncertainEdit=true;else uncertainCreate=true;show('negativeReviewMessage','The save response was incomplete. Refresh and check the list before trying again.','error');return;}
  records=records.filter(function(r){return r.review_id!==res.record.review_id;});records.unshift(res.record);records.sort(function(a,b){return b.recorded_date.localeCompare(a.recorded_date);});render();reset();show('negativeReviewListMessage','Review saved. / ரிவ்யூ சேமிக்கப்பட்டது.','success');
 }).finally(function(){setBusy(false);if(uncertainEdit)el('saveNegativeReview').disabled=true;});}
function boot(){session=getSession();if(!session||!session.user||ROLES.indexOf(session.user.role)===-1)return;el('negativeReviewCard').hidden=false;el('addNegativeReview').addEventListener('click',startNew);el('cancelNegativeReview').addEventListener('click',function(){if(saving)return;if(uncertainCreate){show('negativeReviewMessage','The save may have completed. Refresh and check the list before starting another review.','error');return;}reset();});el('negativeReviewForm').addEventListener('submit',save);load();}
boot();})();
