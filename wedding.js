(function(){
  "use strict";
  var CREATE_ROLES=["super_admin","admin","crm_manager","crm_staff"];
  var MANAGE_ROLES=["super_admin","admin","crm_manager"];
  var session=null, canManage=false, records=[], editingId=null, requestId=null, attemptedValues=null;
  function id(x){return document.getElementById(x);}
  function sessionInfo(){
    try { var token=sessionStorage.getItem("crm_token"),raw=sessionStorage.getItem("crm_user"); return token&&raw?{token:token,user:JSON.parse(raw)}:null; }
    catch(e){return null;}
  }
  function show(el,msg,cls){el.textContent=msg||"";el.className="message"+(cls?" "+cls:"");}
  function makeRequestId(){
    if(window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    if(window.crypto && window.crypto.getRandomValues){var a=new Uint8Array(16);window.crypto.getRandomValues(a);return Array.from(a,function(x){return x.toString(16).padStart(2,"0");}).join("");}
    return Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2);
  }
  function post(action,payload){
    if(typeof CRM_API_URL!=="string" || !CRM_API_URL || (typeof deepaIsPlaceholder==="function" && deepaIsPlaceholder(CRM_API_URL)))
      return Promise.resolve({ok:false,error:"App is not connected. Contact your administrator."});
    var body=Object.assign({},payload||{},{action:action,token:session?session.token:""});
    return fetch(CRM_API_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(body)})
      .then(function(r){if(!r.ok)throw new Error("Network error");return r.text();})
      .then(function(t){try{return JSON.parse(t);}catch(e){throw new Error("Invalid response");}})
      .catch(function(){return {ok:false,uncertain:true,error:"Connection error. Please try again."};});
  }
  function fieldValues(){return {
    customer_name:id("customer_name").value.trim(),mobile:id("mobile").value.trim(),wedding_date:id("wedding_date").value,
    wedding_address:id("wedding_address").value.trim(),house_address:id("house_address").value.trim(),customer_comment:id("customer_comment").value.trim()
  };}
  function validate(x){
    if(!x.customer_name)return "Enter the customer name. / வாடிக்கையாளர் பெயரை உள்ளிடவும்.";
    if(!/^[+0-9][0-9 ()-]{7,20}$/.test(x.mobile)||x.mobile.replace(/\D/g,"").length<10)return "Enter a valid mobile number. / சரியான மொபைல் எண்ணை உள்ளிடவும்.";
    if(!/^\d{4}-\d{2}-\d{2}$/.test(x.wedding_date))return "Select the wedding date. / திருமண தேதியைத் தேர்வு செய்யவும்.";
    return "";
  }
  function finishEdit(){
    editingId=null;requestId=null;attemptedValues=null;id("weddingForm").reset();id("managerFields").hidden=true;id("cancelEdit").hidden=true;
    id("formTitle").textContent="New wedding details · புதிய திருமண விவரங்கள்";id("saveButton").textContent="Save wedding details / விவரங்களைச் சேமி";
  }
  function onSave(e){
    e.preventDefault();var values=fieldValues(),err=validate(values);show(id("formMessage"),err,err?"error":"");if(err)return;
    var wasEditing=!!editingId, action;
    if(wasEditing){
      if(!canManage)return;action="wedding_update";
      Object.assign(values,{record_id:editingId,followup_status:id("followup_status").value,gift_status:id("gift_status").value,distance_status:id("distance_status").value});
    } else {
      action="wedding_create";
      var currentValues=JSON.stringify(values);
      if(requestId && attemptedValues && attemptedValues!==currentValues){
        show(id("formMessage"),"The previous save may have completed. Restore the original details and retry, or ask a manager to check before starting a new entry.","error");return;
      }
      requestId=requestId||makeRequestId();attemptedValues=currentValues;values.request_id=requestId;
    }
    var button=id("saveButton");button.disabled=true;button.textContent="Saving… / சேமிக்கிறது…";
    post(action,values).then(function(res){
      button.disabled=false;
      if(!res.ok){
        button.textContent=wasEditing?"Save changes / மாற்றங்களைச் சேமி":"Save wedding details / விவரங்களைச் சேமி";
        if(!wasEditing && !res.uncertain){requestId=null;attemptedValues=null;}
        var message=res.uncertain&&!wasEditing ? "Connection lost. The save may have completed. Retry with the same details, or ask a manager to check before entering again." : (res.error||"Could not save. Please try again.");
        show(id("formMessage"),message,"error");return;
      }
      finishEdit();show(id("formMessage"),wasEditing?"Wedding details updated. / விவரங்கள் புதுப்பிக்கப்பட்டன.":"Wedding details saved. / விவரங்கள் சேமிக்கப்பட்டன.","success");
      if(canManage) loadRecords();
    });
  }
  function textNode(tag,text,cls){var el=document.createElement(tag);if(cls)el.className=cls;el.textContent=text==null?"":String(text);return el;}
  function addField(grid,label,value,wide){var box=textNode("div","");if(wide)box.className="wide";box.appendChild(textNode("label",label));box.appendChild(textNode("p",value||"—"));grid.appendChild(box);}
  function isoDate(value){
    var s=String(value||"");if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
    var m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);return m?m[3]+"-"+m[2]+"-"+m[1]:"";
  }
  function niceDate(value){var s=isoDate(value);return s?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4):String(value||"—");}
  function todayIST(){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
  function filteredRecords(){
    var q=id("search").value.trim().toLowerCase(),filter=id("dateFilter").value,today=todayIST();
    return records.filter(function(r){
      var searchable=(String(r.customer_name||"")+" "+String(r.mobile||"")).toLowerCase();var wedding=isoDate(r.wedding_date);
      return (!q||searchable.indexOf(q)!==-1) && (filter==="all" || (wedding && (filter==="upcoming"?wedding>=today:wedding<today)));
    }).sort(function(a,b){return isoDate(a.wedding_date).localeCompare(isoDate(b.wedding_date));});
  }
  function renderRecords(){
    var host=id("records"),rows=filteredRecords();host.replaceChildren();
    if(!rows.length){host.appendChild(textNode("div","No matching wedding records. / பதிவுகள் எதுவும் இல்லை.","empty"));return;}
    rows.forEach(function(r){
      var card=textNode("article","","record"),grid=textNode("div","","record-grid");
      card.appendChild(textNode("h3",r.customer_name||"Customer"));
      addField(grid,"Mobile / மொபைல் எண்",r.mobile);addField(grid,"Wedding date / திருமண தேதி",niceDate(r.wedding_date));
      addField(grid,"Wedding address / திருமண முகவரி",r.wedding_address,true);addField(grid,"Home address / வீட்டு முகவரி",r.house_address,true);
      addField(grid,"Customer comments / கருத்து",r.customer_comment,true);addField(grid,"Follow-up / ஃபாலோ அப்",r.followup_status);
      addField(grid,"Gift / பரிசு",r.gift_status);addField(grid,"Distance check / தூரம்",r.distance_status);addField(grid,"Collected by / பதிவுசெய்தவர்",r.created_by);
      card.appendChild(grid);var button=textNode("button","Edit / மாற்று","secondary");button.type="button";button.addEventListener("click",function(){editRecord(r);});card.appendChild(button);host.appendChild(card);
    });
  }
  function loadRecords(){
    if(!canManage)return;var b=id("refreshButton");b.disabled=true;show(id("listMessage"),"Loading wedding records… / விவரங்கள் பெறப்படுகின்றன…","");
    post("wedding_list",{}).then(function(res){b.disabled=false;if(!res.ok){show(id("listMessage"),res.error||"Could not load records.","error");return;}records=Array.isArray(res.records)?res.records:[];show(id("listMessage"),"","");renderRecords();});
  }
  var excelLoad=null;
  function loadExcelLibrary(){
    if(window.XLSX)return Promise.resolve();
    if(excelLoad)return excelLoad;
    excelLoad=new Promise(function(resolve,reject){
      var script=document.createElement("script"),timer;
      function fail(){clearTimeout(timer);script.remove();excelLoad=null;reject(new Error("Could not load the Excel tool. Check your internet and try again."));}
      script.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      script.integrity="sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw";script.crossOrigin="anonymous";
      script.onload=function(){clearTimeout(timer);if(window.XLSX)resolve();else fail();};script.onerror=fail;
      timer=setTimeout(fail,20000);document.head.appendChild(script);
    });
    return excelLoad;
  }
  function excelDate(value){
    var s=isoDate(value);if(!s)return null;
    var p=s.split("-").map(Number),ms=Date.UTC(p[0],p[1]-1,p[2]),d=new Date(ms);
    if(d.getUTCFullYear()!==p[0]||d.getUTCMonth()!==p[1]-1||d.getUTCDate()!==p[2]||p[0]<1900)return null;
    return ms/86400000+25569;
  }
  function downloadExcel(){
    if(!canManage)return;
    var b=id("exportButton");b.disabled=true;show(id("listMessage"),"Preparing Excel… / எக்செல் தயாராகிறது…","");
    post("wedding_list",{}).then(function(res){
      if(!res.ok)throw new Error(res.error||"Could not load wedding records.");
      records=Array.isArray(res.records)?res.records:[];renderRecords();
      var rows=filteredRecords();if(!rows.length)throw new Error("No wedding records match the selected filters.");
      return loadExcelLibrary().then(function(){
        var headers=["Customer Name","Mobile Number","Wedding Date","Wedding Location Address","Home Address","Customer Comments","Follow-up Status","Gift Status","Distance Check","Collected By","Collected At","Updated By","Updated At"];
        var data=[headers];
        rows.forEach(function(r){var serial=excelDate(r.wedding_date);data.push([
          String(r.customer_name||""),String(r.mobile||""),serial===null?String(r.wedding_date||""):serial,
          String(r.wedding_address||""),String(r.house_address||""),String(r.customer_comment||""),
          String(r.followup_status||""),String(r.gift_status||""),String(r.distance_status||""),String(r.created_by||""),
          String(r.created_at||""),String(r.updated_by||""),String(r.updated_at||"")
        ]);});
        var ws=window.XLSX.utils.aoa_to_sheet(data);
        rows.forEach(function(r,i){if(excelDate(r.wedding_date)!==null){var ref=window.XLSX.utils.encode_cell({r:i+1,c:2});if(ws[ref])ws[ref].z="dd/mm/yyyy";}});
        ws["!cols"]=[{wch:24},{wch:18},{wch:16},{wch:38},{wch:38},{wch:38},{wch:22},{wch:18},{wch:18},{wch:24},{wch:24},{wch:24},{wch:24}];
        ws["!autofilter"]={ref:ws["!ref"]};
        var wb=window.XLSX.utils.book_new();window.XLSX.utils.book_append_sheet(wb,ws,"Wedding Details");
        window.XLSX.writeFile(wb,"Deepa_Silks_Wedding_Details_"+todayIST().replace(/[^0-9-]/g,"-")+".xlsx");
        show(id("listMessage"),"Excel downloaded — "+rows.length+" record(s).", "success");
      });
    }).catch(function(e){show(id("listMessage"),e.message||"Could not prepare Excel.","error");}).finally(function(){b.disabled=false;});
  }
  function editRecord(r){
    if(!canManage)return;editingId=String(r.record_id);requestId=null;
    ["customer_name","mobile","wedding_address","house_address","customer_comment"].forEach(function(k){id(k).value=r[k]||"";});
    id("wedding_date").value=isoDate(r.wedding_date);id("followup_status").value=r.followup_status||"Not contacted";id("gift_status").value=r.gift_status||"Not decided";id("distance_status").value=r.distance_status||"Not checked";
    id("managerFields").hidden=false;id("cancelEdit").hidden=false;id("formTitle").textContent="Update wedding details · திருமண விவரங்களை மாற்று";id("saveButton").textContent="Save changes / மாற்றங்களைச் சேமி";show(id("formMessage"),"","");
    id("formCard").scrollIntoView({behavior:"smooth",block:"start"});
  }
  function boot(){
    session=sessionInfo();
    if(!session){window.location.href="index.html";return;}
    if(!session.user||CREATE_ROLES.indexOf(session.user.role)===-1){id("accessMessage").hidden=false;show(id("accessMessage"),"You do not have access to this page. / இந்தப் பக்கத்தைப் பார்க்க அனுமதி இல்லை.","error");return;}
    canManage=MANAGE_ROLES.indexOf(session.user.role)!==-1;id("formCard").hidden=false;
    if(canManage){id("recordsCard").hidden=false;loadRecords();}
    id("weddingForm").addEventListener("submit",onSave);id("cancelEdit").addEventListener("click",function(){finishEdit();show(id("formMessage"),"","");});
    id("search").addEventListener("input",renderRecords);id("dateFilter").addEventListener("change",renderRecords);id("refreshButton").addEventListener("click",loadRecords);id("exportButton").addEventListener("click",downloadExcel);
  }
  boot();
})();
