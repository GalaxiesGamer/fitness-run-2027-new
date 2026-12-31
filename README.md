# RUN INTO 2027 - Fitness Run website

A static site (HTML, CSS, JavaScript) that works on GitHub Pages or Vercel. No build step.

## 1. Add your images

Replace the placeholders in `images/`, keeping the **exact same file name** (lowercase).

| File | Where it shows | Suggested size |
|---|---|---|
| `organizer.jpg` | Organizer card (round crop) | 600 x 600 |
| `partner-logo.png` | In Association With | 600 x 400 |
| `tshirt.png` | T-shirt card | 800 x 800 |
| `certificate.png` | Certificate card | 1200 x 850 |
| `medal.png` | Medal card | 800 x 800 |
| `payment-qr.png` | Payment step. **Add your real QR before publishing** | 600 x 600 |
| `hero.jpg` | Top banner (already your photo) | 1344 x 756 |
| `about.jpg` | About section (already your photo) | 1344 x 756 |
| `favicon.svg` | Browser tab icon | - |

No `logo.png` is needed: the logo is drawn with text and CSS.
Save each image in the format its name says, and keep files small (under 300 KB).
The partner's name is in `index.html` (search `partnerName`).

## 2. Create the Google Sheet and script

1. Go to https://sheets.google.com and create a blank sheet, e.g. "Fitness Run 2027".
2. In that sheet: **Extensions > Apps Script**. This links the script to the sheet.
3. Delete everything in `Code.gs`, paste all of `google-apps-script/Code.gs`, and **Save**.
4. Choose `setup` in the function menu and click **Run**. Allow the permissions.
   (If Google says the app is unverified: **Advanced > Go to project**. It is your own script.)
   A `Registrations` tab appears in the sheet. Do not run `doPost` by hand.
5. **Deploy > New deployment > gear icon > Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** (not "Anyone with Google account")
6. **Deploy** and copy the **Web app URL** (ends in `/exec`).
7. Open that URL in a browser. You should see `fitness-run ready`.

After any later change to the script: **Deploy > Manage deployments > Edit > Version: New version > Deploy**.

## 3. Connect the website

Open `js/config.js` and paste the URL here:

    const APPS_SCRIPT_URL = "https://script.google.com/macros/s/.../exec";

Fee, UPI ID and contact numbers are in the same file. (The default text "₹500" also appears in
`index.html` until the page loads.)

About CORS: the form sends a plain form-encoded POST, which needs no extra CORS settings.
A CORS error in the browser console almost always means the script failed or was not
deployed with access "Anyone".

## 4. Publish on GitHub Pages

1. Upload the **contents** of this folder to the repository root (`index.html` must be at the top).
   Drag the files and folders into **Add file > Upload files**.
2. **Settings > Pages > Source: Deploy from a branch > main > / (root) > Save**.
3. Wait a few minutes, then open the link shown there.

For Vercel, upload to the connected repository; it redeploys by itself.
Do not put private keys or passwords in this repository. The `/exec` URL is public by design.

## Payment screenshot upload

The payment step uploads a JPG/PNG (up to 5 MB) through the same script. It is saved to the private Drive
folder **RUN INTO 2027 - Payment Screenshots**, the link goes in the **Payment Screenshot URL** column of
that person's row, and **Payment Status** becomes `Pending Verification`.

To update an existing deployment: paste the new `Code.gs`, run `setup` once (approve the Drive permission),
then **Deploy > Manage deployments > Edit > Version: New version > Deploy**. The `/exec` URL stays the same.
Update the script **before** publishing the website files.

To verify a payment, check the money arrived in your UPI app, then change Payment Status by hand
(e.g. `Verified`). Set `Rejected` to allow a new upload.

## 5. Test before going live

- [ ] Open the `/exec` URL: shows `fitness-run ready`.
- [ ] Submit the empty form: errors appear under the fields.
- [ ] Choose Female (2 KM only), Male (5 or 10 KM), Other (asks to contact the team).
- [ ] Submit a test entry: payment step appears **and** a row appears in the sheet as `Pending`.
- [ ] Press **Edit Details**, change the size, submit: the same row updates.
- [ ] Press **Register Another Person**, enter the same name and mobile: no second row.
- [ ] Turn off internet and submit a new person: an error appears, no payment step.
- [ ] Scan the QR and check the receiver's name.
- [ ] Check the page on a phone.
- [ ] Delete the test rows.

After checking each payment, change its **Payment Status** in the sheet by hand
(the UPI payment is not verified automatically).
