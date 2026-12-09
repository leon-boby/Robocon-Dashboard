# Connecting the dashboard to the live data

The sheet is **not** published to the web. A small Google Apps Script attached to the sheet sends
only what the dashboard shows (tasks, member names, teams and roles, phases and epics).
Phone numbers and any other columns are never sent.

Someone with **edit access** to the sheet has to do steps 1–3.

## 1. Add the script to the sheet
1. Open the sheet in Google Sheets.
2. Go to **Extensions → Apps Script**.
3. Delete the sample code in the editor, then paste everything from `scripts/Code.gs`.
4. Click the **Save** icon (or press Ctrl+S).

## 2. Deploy it as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to "Select type" and choose **Web app**.
3. Set:
   - **Description:** Robocon Dashboard API
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Click **Deploy**. Google will ask you to authorize access to the sheet. Click **Authorize access**,
   choose your account, then **Advanced → Go to (project name)** and **Allow**.
5. Copy the **Web app URL**. It ends in `/exec`.

## 3. Check it works
Open the `/exec` URL in a browser. You should see text starting with `{"success":true,`.
If you see `"success":false`, the message after `"error"` says what is wrong
(usually a tab was renamed — the tabs must be called `Timeline`, `TeamStructure`
and `Phase & Epic descriptions`).

## 4. Connect the dashboard
Open `js/data.js` and paste the URL exactly as Google gives it. With a college account it looks like
`https://script.google.com/a/macros/iitgn.ac.in/s/…/exec` — keep the `/a/macros/iitgn.ac.in` part.

```js
var API_URL = "https://script.google.com/a/macros/iitgn.ac.in/s/..../exec";
```

Edit `js/data.js` in VS Code, not Notepad (Notepad can turn the quotes into curly quotes, which breaks the page).

Commit the change to GitHub. From then on, every edit in the sheet shows on the dashboard
the next time a page is opened or refreshed.

## Changing the script later
Use **Deploy → Manage deployments → ✏️ (edit) → Version: New version → Deploy**.
This keeps the same URL, so `js/data.js` does not need to change.

## Good to know
- **Who has access: Anyone** means anyone who has the `/exec` link can read the same data the
  dashboard shows. The sheet itself stays private.
- "Anyone within IIT Gandhinagar" would stop the dashboard on GitHub Pages from loading
  the data, because the browser would have to sign in first.
- If the link ever fails, the dashboard keeps working with its built-in copy of the data.
