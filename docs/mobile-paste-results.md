# Mobile paste results

Rich HTML paste into mobile email apps is unreliable, so mailsmith offers fallbacks
(Share, plain-text copy, `mailto:`). This page records what actually works, per app and platform.
Update it when you test a new app/OS version.

## How to test

1. Open mailsmith on the phone (installed PWA or browser), compose the **Weekly client report**
   with a list of 2+ items and a multi-line "Blockers" value.
2. For each method below, paste or share into a **new email** in the app, then send it to yourself
   and check how it looks on desktop too.
3. Record: ✅ works (formatting kept), ⚠️ partial (text only, layout lost, …), ❌ fails.

Methods:

- **Copy** — rich copy, then paste in the email body. On phones and tablets the email is copied
  as a selection of the rendered page (like selecting it in the browser); on desktop with
  `text/html` + `text/plain`.
- **Share** — system share sheet (plain text, subject as title), choose the email app.
- **Copy text** — plain text, then paste.
- **Email app** — `mailto:` link (plain text, subject pre-filled).

## Results

| App     | Platform / version | Browser / PWA     | Copy (rich) | Share | Copy text | Email app (`mailto:`) | Notes |
| ------- | ------------------ | ----------------- | ----------- | ----- | --------- | --------------------- | ----- |
| Gmail   | Android _x_        | Chrome _x_ (PWA)  |             |       |           |                       |       |
| Outlook | Android _x_        | Chrome _x_ (PWA)  |             |       |           |                       |       |
| Gmail   | iOS _x_            | Safari (Home Sc.) |             |       |           |                       |       |
| Outlook | iOS _x_            | Safari (Home Sc.) |             |       |           |                       |       |
| Gmail   | Desktop (web)      | Chrome / Firefox  |             | n/a   |           |                       |       |
| Outlook | Desktop / web      | Chrome / Edge     |             | n/a   |           |                       |       |

## Conclusions

_To fill once tested: which method to recommend per platform, and whether the Compose action bar
should change its primary button on mobile._
