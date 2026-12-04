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

| App     | Platform / version | Browser / PWA     | Copy (rich)    | Share | Copy text | Email app (`mailto:`) | Notes                                           |
| ------- | ------------------ | ----------------- | -------------- | ----- | --------- | --------------------- | ----------------------------------------------- |
| Gmail   | Android _x_        | Browser _x_       | ✅ (since #17) |       |           | ⚠️ text only          | Before #17 (`clipboard.write`): text only       |
| Outlook | Android _x_        | Browser _x_       | ✅ (since #17) |       |           | ⚠️ text only          | Before #17: text only                           |
| Zimbra  | Android _x_        | Browser _x_ (web) | ✅ (since #17) | n/a   |           | ⚠️ text only          | Before #17: text only. HTML compose mode needed |
| Gmail   | iOS _x_            | Safari (Home Sc.) |                |       |           |                       |                                                 |
| Outlook | iOS _x_            | Safari (Home Sc.) |                |       |           |                       |                                                 |
| Gmail   | Desktop (web)      | Chrome / Firefox  |                | n/a   |           |                       |                                                 |
| Outlook | Desktop / web      | Chrome / Edge     |                | n/a   |           |                       |                                                 |

## Conclusions

- **Android (2026-12):** Copy keeps the formatting in the Gmail and Outlook apps and in Zimbra
  in the browser, since Copy uses a selection copy on touch devices (#17). With
  `clipboard.write` (`text/html` + `text/plain`) alone, all three pasted plain text only. Copy
  stays the primary button on mobile.
- **Email app (`mailto:`)** is always plain text: a link cannot carry formatting.
- Still to test: iOS, Share and Copy text.
