# LostLink — Campus Lost & Found AI Recovery

LostLink helps students and campus staff recover lost items through a single focused, privacy-first workflow:

`Photo Upload → AI Match Suggestions → Ownership Verification → Admin Approval → Notifications → Single-Use QR Handover`

It runs **100% offline/keyless in Demo Mode** using precomputed vision attributes, deterministic weighted matching, blind ownership verification, rule-based fraud checks, and Web Crypto HMAC-SHA256 QR tokens persisted to `localStorage`.

- **Live Demo (Vercel)**: https://lostlinks-faxd.vercel.app/
- **GitHub Repository**: https://github.com/dhdhsyshhd/lostlinks

---

## Website Overview

### Tech Stack
- **Frontend**: Vite + React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons + `qrcode`
- **Persistence**: Client-side `localStorage` store (`src/lib/store.tsx`) so state and uploaded photos survive refreshes
- **Security & Privacy**: Canvas-based EXIF/GPS stripping (`src/lib/exif.ts`) + Web Crypto HMAC-SHA256 QR token signing (`src/lib/crypto.ts`)
- **Hosting**: Vercel (`vercel.json`) with optional serverless Gemini Vision (`api/analyze-image.ts`)

### Roles (Top Role Switcher, No Login Required)
- **Student** (*Maya Patel*): Reports lost items, views matches, answers ownership questions, and views approved handover QR passes.
- **Staff** (*Marcus Chen*): Logs found items with 2–3 hidden verification clues and completes desk handovers via QR token verification.
- **Admin** (*Dr. Elena Vance*): Reviews verification counts, fraud flags, private cross-check marks, storage locations, audit logs, and approves or rejects claims.

### Screens
1. **Home** (`HomePage.tsx`): **I Lost Something**, **I Found Something**, **Run Demo**, live dashboard stats, **Recently Reported Lost Items** feed (with uploaded photos and **View Details** modal), **60-Second End-to-End Flow**, and **Found Inventory (Campus Zones)** (12 seeded campus items).
2. **Report Lost Item** (`ReportLostPage.tsx`): Photo upload (mobile camera capture + EXIF/GPS strip), item name, category (including `Other`), description, campus zone, date lost, and optional private unique mark.
3. **Report Found Item** (`ReportFoundPage.tsx`): Staff intake with desk (`Security Desk`, `Library Desk`, `Cafeteria Desk`), storage spot, and 2–3 hidden verification clues.
4. **Matches** (`MatchesPage.tsx`): Side-by-side photos, top 3 candidates scoring >40% labeled *Match strength (AI estimate)*, explainable reasons, and **AI Agent Pipeline Trace**.
5. **Verification** (`VerificationPage.tsx`): 2–3 non-hinting ownership questions; answers are scored privately and the student sees only *"Submitted for review."*
6. **Admin Dashboard** (`AdminDashboardPage.tsx`): `Pending Review`, `Approved`, `Returned`, and `Archived` tabs; Approve/Reject/Request More Info actions; editable storage location; **Run expiry check** (>7d reminders, >30d archive); and audit logs.
7. **Handover** (`HandoverPage.tsx`): Student QR code with 15-minute countdown + copyable HMAC-SHA256 token; Staff **Scan or paste code** validator that marks cases `Returned` and rejects token reuse.
8. **Inbox** (`NotificationsPage.tsx`): Role-specific simulated Email & SMS notifications.

---

## Quick Setup

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

To run the automated agent & crypto test suite:

```bash
npm test
```

### Optional Server-Side Gemini Vision
Demo mode requires **no API keys**. If you deploy with a serverless runtime (such as Vercel Functions) and want real photo attribute extraction via `api/analyze-image.ts`:

1. Copy `.env.example` to `.env.local` (server-side only; never commit real keys).
2. Set `GEMINI_API_KEY` (and `LOSTLINK_QR_SECRET` for production signing).
3. Client code calls `/api/analyze-image` and falls back cleanly to local demo extraction whenever no server key is configured.

---

## 60-Second Hackathon Demo Script

1. **Seed & Prepare**: On **Home**, click **Run Demo**. This seeds 12 campus found items and pre-fills the prepared lost report (*Black leather wallet with red sticker*, lost at the **Library**).
2. **Report Lost**: Review the prepared details (including the private unique mark *"Embossed initials M.P."*) and click **Submit & Find Matches** (or **Submit** to view the card immediately under **Recently Reported Lost Items** on **Home**).
3. **Matches & Agent Trace**: Inspect the **92% Match strength (AI estimate)** candidate, its explainable reasons (*Same color: black, red*, *Matching brand: Fossil*, *Same zone: Library*, *Found 3 hours after loss*), and the **AI Agent Pipeline Trace** panel.
4. **Claim & Blind Verification**: Click **Claim this item**, answer the 3 non-hinting ownership questions (e.g., `M.P.`, `green transit card and coffee punch card`, `twenty dollar bill`), and submit. The student sees only **"Submitted for review."**
5. **Admin Review**: Switch role to **Admin** at the top and open **Admin**. Inspect both photos, match reasons, verification counts, private cross-check marks, and **Fraud check: No flags**. Click **Approve Handover**.
6. **Notifications**: Check **Inbox** across roles to see simulated Email/SMS messages for match found, claim submitted, and QR ready.
7. **Student QR Pass**: Switch role to **Student** and open **Handover**. View the generated QR code, 15-minute expiry countdown, and copy the `LL1...` signed token.
8. **Staff Handover & Reuse Prevention**: Switch role to **Staff** on **Handover**, paste the token into **Scan or paste code**, and click **Verify & Complete Handover**. Status moves to **Returned**. Paste the exact same token a second time to verify it is rejected as **already used**.

---

## AI Pipeline & Agent Architecture (`/src/agents`)

Each agent is a pure, stateless TypeScript module with typed inputs and outputs:

- **`MatchAgent`** (`src/agents/MatchAgent.ts`):
  - **Hard filters**: exact category match, found time ≥ lost time (with 15m tolerance), and within 7 days.
  - **Weighted score (0–100)** labeled *Match strength (AI estimate)*:
    - Visual similarity (35%): color overlap, brand match, visible marks from vision JSON
    - Text similarity (25%): normalized token overlap with synonym map (`tear/rip/torn`, `purse/wallet`, `flask/bottle`, `sticker/label/decal`)
    - Zone proximity (20%): same zone = 100, adjacent zone = 60, distant = 20
    - Time closeness (10%): closer time difference scores higher
    - Distinctive marks (10%): overlap between public description and found visible features
  - Returns top 3 candidates scoring above 40% with human-readable reasons and trace metrics.
- **`VerificationAgent`** (`src/agents/VerificationAgent.ts`):
  - Generates 2–3 non-hinting questions from hidden staff details without exposing expected answers or facts to the student UI.
  - Blocks sensitive prompts (ID/card numbers, passwords, government IDs; only serial last-4 allowed).
  - Scores responses (`correct`, `partial`, `wrong`) after normalizing case, whitespace, punctuation, number words (`twenty` → `20`), and synonyms.
- **`FraudAgent`** (`src/agents/FraudAgent.ts`):
  - Deterministic rules only (no ML); never auto-rejects—advisory flags go to Admin:
    1. User files ≥ 3 claims within 24 hours
    2. One found item claimed by ≥ 2 different users
    3. Verification has ≥ 2 wrong answers
    4. Claim filed within 5 minutes of the lost report
    5. Lost report has ≥ 3 rejected claims
- **`NotificationAgent`** (`src/agents/NotificationAgent.ts`):
  - Generates simulated in-app Email & SMS messages for match found, claim submitted, approved (QR ready), rejected, info requested, item returned, and 7+ day unclaimed reminders.
- **`HandoverAgent`** (`src/agents/HandoverAgent.ts`):
  - Creates `{ itemId, claimId, issuedAt, expiresAt, nonce }` tokens signed via Web Crypto **HMAC-SHA256** (`src/lib/crypto.ts`, with a clearly marked demo secret constant that must move server-side in production).
  - Enforces 15-minute expiry and single-use nonces.

---

## Privacy & Security Choices

- **EXIF & GPS Stripping**: `stripExifAndPrepareImage` (`src/lib/exif.ts`) re-encodes every uploaded photo through an HTML `<canvas>`, stripping camera EXIF, timestamps, and GPS coordinates before storage.
- **ID Card Protection**: ID card items are handled category-only (`privacyRedacted: true`) with sensitive regions blurred on upload and redacted placeholders in seed data.
- **Least-Privilege Views**: Public and Matches views show campus zones only—never exact storage spots, staff hidden clues, student private unique marks, or contact info.
- **Blind Verification**: Expected answers are withheld from student verification screens and scoring outputs; students see only *"Submitted for review."*
- **Audit Logging**: Every claim records who viewed or acted on the case (`Case Viewed`, `Claim Submitted`, `Approved Handover`, `Rejected Claim`, `QR Handover Completed`, `Updated Storage Location`).

---

## Folder Structure

- `src/agents/` — `MatchAgent`, `VerificationAgent`, `FraudAgent`, `NotificationAgent`, `HandoverAgent`
- `src/components/` — `Navbar`, `PhotoUploadField`, `QrCodeDisplay`, `StatusTimeline`, `AgentTracePanel`
- `src/pages/` — `HomePage`, `ReportLostPage`, `ReportFoundPage`, `MatchesPage`, `VerificationPage`, `AdminDashboardPage`, `HandoverPage`, `NotificationsPage`
- `src/data/` — `seedData.ts` (12 campus items + prepared Black Wallet demo case)
- `src/lib/` — `store.tsx`, `types.ts`, `zones.ts`, `crypto.ts`, `exif.ts`, `vision.ts`
- `api/` — `analyze-image.ts` (optional serverless Gemini Vision endpoint)
- `tests/` — `run-tests.ts` (automated end-to-end & unit assertions)

---

## Future Work (Out of Scope for v1)

The following capabilities were intentionally excluded from v1 to keep the hackathon demo focused and reliable:

- Voice reporting
- Rewards or points system
- Digital certificates
- Interactive campus map
- Real SMS or email delivery (Twilio / SendGrid)
- Real university SSO / authentication
- Multilingual UI
- ML-based fraud detection
- Background scheduled cron jobs (expiry checks are simulated via the Admin button only)
