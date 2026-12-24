# What changed

- **Size:** `index.html` went from about 8.5 MB to about 22 KB. The cause was photos embedded as text (one of them twice). They are now JPG files in `images/`. The whole project is under 1 MB.
- **Structure:** CSS in `css/`, JavaScript in `js/`, settings in `js/config.js`. Unused CSS rules removed. Code left unminified so it stays easy to edit.
- **Certificate:** new card beside the T-shirt card; Medal moved to third. The FAQ now mentions the certificate.
- **Images:** every image has a fixed file name and a placeholder.
- **Form:** new standalone `Code.gs` with server-side validation, duplicate protection and a lock. The page shows payment only after the script confirms the save.
- **Hero video:** off by default (set it in `js/config.js`).

## Tested
In a local browser, with `Code.gs` running against a simulated sheet: validation, save, edit, duplicate, script error, network failure, empty URL, in-page links, and widths 360 to 1280 px.

## Not tested
A real Google deployment, real UPI payment, and GitHub Pages hosting itself. Follow section 5 of README.md.
