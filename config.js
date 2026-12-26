/* ============================================================
   Deepa Silks, Dharmapuri — shared site configuration
   Loaded by every page (root pages: "config.js", subfolders: "../config.js")
   ============================================================ */

// ── Store floors (exact names, in order) ─────────────────────
// Used by the VM Checklist pages. Keep in sync with the FLOORS
// constant at the top of backend\vm-checklist\Code.gs.
var DEEPA_FLOORS = [
  "Basement",
  "Ground Floor",
  "1st Floor",
  "Second Floor"
];

// ── API web-app URLs ─────────────────────────────────────────
// PASTE the deployed Apps Script /exec URLs here (Google setup step).
// While a value still starts with "PASTE_", pages show
// "App not connected yet" and make NO network calls.
// (Left blank on purpose — paste the NEW Deepa Silks deployment URLs here.)
var CRM_API_URL  = "https://script.google.com/macros/s/AKfycbxQYOxbZbde3labiBAZseN2AmdOOZQO_clagKPfDHgR7TD8SgwzPAs2XX4nNTv19fNp4g/exec";
var VM_API_URL   = "PASTE_DEEPA_VM_API_URL_HERE";
var CASH_API_URL = "PASTE_DEEPA_CASH_API_URL_HERE";

// Google Drive folder where VM photos are uploaded (must match the
// folderId in backend\vm-checklist\Code.gs handlePhotoCore).
// Used by vm-mrm-report.html ("Open Drive" button — hidden while placeholder).
var DEEPA_PHOTO_FOLDER_URL = "PASTE_DEEPA_PHOTO_FOLDER_ID_HERE";

// ── PINs and passwords ───────────────────────────────────────
// Replace each value with your own. While a value still starts
// with "SET_NEW_", the matching page stays LOCKED.
// (The TV PIN is NOT stored in config.js — dashboard.html and
// tv.html send it to the server, which checks it against the
// tv_pin row in the CRM sheet.)
// (The cash-settlement entry PIN is NOT stored in config.js —
// cash-settlement\index.html and form.html send it to the
// server, which checks it against cell B7 of the MASTER tab.)
// MRM report access is checked by the CRM backend using the signed-in role.

// ── Helpers ──────────────────────────────────────────────────
// True while a value is still one of the placeholders above.
function deepaIsPlaceholder(v){
  return typeof v !== "string" || v === "" ||
         v.indexOf("PASTE_") === 0 || v.indexOf("SET_NEW_") === 0;
}

// Show the fixed "App not connected yet" banner (only once).
function deepaNotConnected(){
  try{
    if(!document.body){
      // Called from a <head> script — wait for the body to exist.
      document.addEventListener("DOMContentLoaded", deepaNotConnected);
      return;
    }
    if(document.getElementById("deepaNotConn")) return;
    var d = document.createElement("div");
    d.id = "deepaNotConn";
    d.style.cssText = "position:fixed;bottom:0;left:0;right:0;" +
      "background:#8A0D20;color:#FFD6D9;border-top:2px solid #7D0B1D;" +
      "padding:12px 16px;font-family:'DM Sans',system-ui,sans-serif;" +
      "font-size:14px;font-weight:600;text-align:center;" +
      "z-index:99999;box-shadow:0 -2px 10px rgba(0,0,0,.35)";
    d.textContent = "App not connected yet";
    document.body.appendChild(d);
  }catch(e){}
}

// ── Sheet data is shown exactly as typed ─────────────────────
// The language button (Google Translate) must only translate the
// app's own labels. Anything that comes from the Google Sheet
// (sections, reasons, products, names, remarks, questions, answers)
// is wrapped with escNT(), which marks it "do not translate".
function escNT(s){
  var t = (typeof esc === "function") ? esc(s)
        : String(s === null || s === undefined ? "" : s)
            .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  return '<span class="notranslate" translate="no">' + t + '</span>';
}
