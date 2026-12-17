# Deepa Silks CRM — Dharmapuri

Staff CRM, live TV dashboard, VM checklist and cash settlement for Deepa Silks & Readymades, Dharmapuri.

## Before going live — fill these in

All Google links have been left blank on purpose. Until you fill them in, every page shows "App not connected yet" and makes no calls.

| Where | What to paste |
|---|---|
| `site/config.js` → `CRM_API_URL` | /exec URL of the CRM Apps Script deployment |
| `site/config.js` → `VM_API_URL` | /exec URL of the VM Checklist deployment |
| `site/config.js` → `CASH_API_URL` | /exec URL of the Cash Settlement deployment |
| `site/config.js` → `DEEPA_PHOTO_FOLDER_URL` | Drive folder ID for VM photos |
| `backend/vm-checklist/Code.gs` → `folderId` | The same Drive folder ID |
| `backend/cash-settlement/Code.gs` → `SHEET_ID` | ID of the Deepa cash-settlement Google Sheet |
| `backend/crm/ArchiveOldData.gs` → `ARCHIVE_SHEET_ID` | ID of the archive sheet (if used) |

## Also check

- **Floors**: `DEEPA_FLOORS` in `site/config.js` and `FLOORS` in `backend/vm-checklist/Code.gs` must match exactly the Dharmapuri store's floors.
- **Store name in the CRM sheet**: if the sheet was copied from another store, update `company_name` in the Settings tab to "Deepa Silks" (used in DER emails and reports).
- **Report password**: `DEEPA_REPORT_PASSWORD` in `site/config.js`.
- **PINs**: TV PIN is the `tv_pin` row in the CRM sheet; cash entry PIN is cell B7 of the MASTER tab.

## Theme

Brand colours come from the logo: red `#B5122A` (deep red `#8A0D20`, tint `#FDECEE`).
Status colours keep their meaning: green = good, amber = mid / partial, crimson = problem.

Tagline "தீப வணக்கம்" (font: Noto Serif Tamil from Google Fonts) appears under the logo on the login / lock screens and the customer feedback page.
Every page ends with "Powered by" + the C&B logo (`site/cnb-logo.png`).

## Update — December 2026

### What changed
| File | Change |
|---|---|
| `app.html` | New **Action Board dashboard**: period filter (Today, Yesterday, Last 7 / 30 days, This month, Last month, Custom), section filter, action cards (overdue coming-back customers, aging 8+ days, biggest leak, uncalled negative feedback), KPIs vs previous period, section × reason chart and heat map, divert trend, call list, staff-wise feedback, divert health, Day End Report button |
| `feedback.html` | Optional **Wedding Anniversary** in Customer Details |
| `feedback-list.html` | Date range filter: Today, Yesterday, Last 7 days, Last 30 days, This month, Last month, or From/To. Shows who collected each feedback and the anniversary |
| `divert.html` | **Others** for Reason and Section (opens a text box, saved as "Others: …"). **Download** button: section-wise Excel and PDF, with section / status / date filters. The PDF prints Tamil, Hindi and English correctly |
| `mrm-report.html` | Staff-wise feedback table (page 9) |
| `backend/crm/Code.gs` | New `get_insights` action for the dashboard; saves `cust_anniversary` and `collected_by` (the staff member's **Name** from User Management) with each feedback; checks the "Others" text on diverts |
| `backend/crm/ArchiveOldData.gs` | Keeps archive headers in step when new columns are added |

### Deploy
1. Replace the site files in git (same names as before) and push.
2. Apps Script: replace `Code.gs` and `ArchiveOldData.gs` → **Deploy → New Deployment**. If the /exec URL changes, update `CRM_API_URL` in `config.js`.
3. Nothing to add in the sheet: the `feedback` tab gets two new columns, `cust_anniversary` and `collected_by`, automatically on the next save.

### Notes
- Feedback saved before this update shows as "Not recorded" in staff-wise views; QR self-fills show as "Customer (QR)".
- NPS and CSI logic is unchanged.
- PDF download opens a print page in a new tab; choose **Save as PDF** as the printer (A4 landscape).

### Fix — CSI / NPS with the Tamil feedback form (Dec 2026)
The feedback form is in Tamil and its rating questions are Q1, Q4, Q5, Q6 and Q7, so CSI, NPS,
negative-feedback flags, the call queue, DER and MRM showed blanks. `Code.gs` now reads each answer
by its position on the form and scores it by option order (best → worst). The scoring rules are
unchanged. If the form's questions are ever re-ordered, update `SCORE_QUESTIONS` at the top of the
FEEDBACK SCORING block in `Code.gs`.
Also: conversion is calculated only on days that have both footfall and bills; the divert form now
only accepts an expected return date between today and one year ahead.
- Staff-wise feedback card has its own **Dates** picker (Same as dashboard, Today … Custom range). The choice is remembered on that browser. Feedback from the QR page shows as "Customer (QR)" because that page has no staff login.
- **Language button:** only the app's own labels are translated. Data from the Google Sheet (sections, reasons, products, customer and staff names, remarks, feedback questions and answers) always shows exactly as typed in the sheet, via `escNT()` in `config.js`.
- Section names always come from the **Sections** sheet (matched by section_id), so diverts saved while the screen was translated still show the sheet name.
- Dashboard cards added: **What customers said** (best praise / main concerns from Your Voice, split by the customer's ratings), **Peak footfall hours** (average visitors per hour slot, top 3 highlighted), **Where customers come from** (place typed on the QR feedback form). Day End Report moved to the bottom.
- Time-only cells (feedback / divert "time") now show as HH:MM instead of 30/12/1899.
