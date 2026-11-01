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
