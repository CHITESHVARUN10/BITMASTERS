# BitMasters

An interactive studio website, private founder workspace and client portal. Next.js serves the React interface and Node.js API routes. MongoDB stores the shared data, Passport.js handles sign-in and Three.js renders the assembly.

## Run your own copy

Use Node.js 22.19 or newer and npm. The first start needs internet access for the MongoDB binary.

```sh
git clone --branch master https://github.com/CHITESHVARUN10/BITMASTERS.git
cd BITMASTERS
npm ci
npm run dev
```

Open [the website](http://localhost:3000). No hosting account or environment file is needed for the local demo. Each clone has its own database. Development starts MongoDB on loopback port 27187 with persistent storage in `.local/mongo`. Stop development with Ctrl+C before restarting. Keep the database and all invitation files private.

While the server is running, use a second terminal in the project folder.

```sh
npm run accounts
```

This creates three equal founder accounts. Open the URL in your own setup file on the machine running the server. Choose a password of at least 12 characters. Links expire after 24 hours and work once. You can sign in again at [Founder studio](http://localhost:3000/studio).

| Founder | Login | Local setup file |
| --- | --- | --- |
| Pranav Sawant | pranav | `.local/pranav.txt` |
| Chitesh Varun | chitesh | `.local/chitesh.txt` |
| Mohammad Ali Sayyed | mohammad | `.local/mohammad.txt` |

To replace an expired link or reset a password, run `npm run accounts -- chitesh` with the intended login. Claiming the replacement invalidates that founder’s previous sessions. Never commit setup files or share links in public issues. Local links only work against the corresponding local database.

## Local client demo

After `npm run build`, run `npm run demo:portal`. Open [the local demo](http://localhost:3186/portal) with `client@example.test` and `petal-house-demo`. This command seeds a separate temporary MongoDB instance with a sample storefront, updates, a screenshot for approval and an invoice. It ignores the configured database and disables outgoing mail. Stop with Ctrl+C to discard the sample data.

## Try the workflow

1. Submit a project inquiry on the homepage. Choose a day and a two-hour window in IST. This records a preference without booking a meeting. In Studio, open Inquiries and use the Assigned to and Stage menus directly on a record. Changes save immediately. Filter by New, Unassigned or Mine, or search for the BM reference from the confirmation screen. You can also add a prospect, write review findings and create a seven-day, revocable presentation. The review link is private to anyone who holds it. Use Print to save a PDF.
2. Create a project with a test email. Double-check the address. Portal access is linked to that email across projects. Create a client invitation and open it in a separate browser profile so the client session stays separate. Repeat visits use [Client portal](http://localhost:3000/portal).
3. Use **Assign responsibility** to list who owns each part of the build. Open **Log an entry** to add a private note, task, dated meeting record or change log. Share a milestone, progress screenshot, handover or approval request. Only shared items appear in the client workspace. Uploaded files are limited to 4 MB each.
4. Create a quotation, invoice or receipt from the project. Preview the downloaded PDF before sharing. The studio records manual payments and TDS amounts in INR. New payments update the portal balance and preserve the original PDF. Confirm billing details before real use.
5. Publish work, partners or testimonials from Portfolio. Each project accepts a cover and five more images. Choose BitMasters, Team project, Personal project or Independent client work. Creator and contributor fields stay private. Link a record from Projects or choose **Add to portfolio** inside the project. Review the suggested title, supply the public description and opt in to using a live URL. Upload approved screenshots separately. Private project files stay private. The portfolio entry remains a draft until published. Until you publish a project, every edition features illustrated examples of our client portal, founder studio and website reviews. Use Appearance for themes, accent, motion, availability, service descriptions, founder photos and portfolio URLs. Restore default accent resets the selected theme’s colour in the draft. Publish settings applies it. The sun or moon button changes the studio appearance on this browser only. Open public pages check for published settings on focus and every 30 seconds while visible, pausing during inquiries. Reload for new portfolio entries. Load a previous settings version and publish it to restore it.

Studio refreshes when you return to the tab after ten seconds away from the last update. Refresh also works on demand. An untouched Appearance editor follows the published settings. If another founder publishes while you have a draft, review the conflict before choosing Discard draft or Keep my draft. Keeping your draft and publishing replaces the entire live configuration.

Overview includes founder-only shortcuts to Cloudflare, Vercel and MongoDB Atlas. Set `STUDIO_CLOUDFLARE_URL`, `STUDIO_VERCEL_URL` and `STUDIO_MONGODB_URL` in the server environment for project-specific dashboards. Use HTTPS dashboard links without tokens or database credentials. Each shortcut falls back to its provider’s dashboard.

## Configuration

Copy `.env.example` to `.env.local` only if you need overrides. Restart the server after configuration changes.

- **Shared database** — Set MONGODB_URI to a MongoDB connection string including a database name. This skips the bundled development database. Run account provisioning against the intended database once.
- **Site origin** — SITE_URL is the exact public origin with protocol and no trailing slash. Use HTTPS for deployment. Local development defaults to http://localhost:3000.
- **Email** — Set MAIL_USER, MAIL_PASSWORD and the SMTP or IMAP hosts for a dedicated shared mailbox. Use credentials supported by that provider. Outgoing mail uses the company identity and records the signed-in founder. Sync imports the latest 50 messages per configured folder, skipping messages larger than 1 MB. It stores plain text and message identifiers. Optional SENT_FOLDER must match the server’s folder name. Sync is manual. There is no tracking pixel. Real delivery and synchronization require live credentials.
- **Storage** — Images and documents are stored in MongoDB. Plan quotas, upload retention and backups before using real client data.

## Verify

```sh
npm run build
npm test
```

Tests launch the built server with an isolated temporary MongoDB instance and no mail credentials. They exercise account activation, login, inquiries, design publishing, review revocation, client isolation, protected files, approvals, billing and PDFs.

## Deployment checklist

### Cloudflare Workers

Deploy the website, studio, portal and API together as the `bitmasters` Worker. Keep the database on MongoDB Atlas or another persistent MongoDB host reachable by your Worker. Create a database user with `readWrite` access to `bitmasters`. Use the Atlas Drivers connection string with `/bitmasters` before its query parameters. Configure Atlas network access for your Worker and the machine that will provision founder accounts.

- **First deploy** — Register your `workers.dev` subdomain under Cloudflare Workers & Pages. Run `npm ci`, `npx wrangler login`, then `npm run cf:build`. Create a private environment file with `MONGODB_URI` and `SITE_URL=https://bitmasters.<your-subdomain>.workers.dev` and deploy with `npm run cf:deploy -- --secrets-file /path/to/private/runtime.env`.
- **GitHub deploys** — After the first deploy, open the `bitmasters` Worker’s Settings → Builds and connect `CHITESHVARUN10/BITMASTERS`. Select `master` and leave the root directory at the repository root. Use `npm run cf:build` as the build command and `npm run cf:deploy` as the deploy command. Subsequent deploys preserve existing runtime secrets.
- **Custom domain** — Add it under Settings → Domains & Routes. Update `SITE_URL` under Settings → Variables and Secrets to its exact HTTPS origin, without a trailing slash. Forms use this origin to validate requests.
- **Founders and clients** — Run `BITMASTERS_INVITE_DIR=.local/production npm run accounts` locally with the production `MONGODB_URI` and public `SITE_URL` set in the environment. Open the private one-time setup links to create founder passwords. Founders can then generate client portal invitations from their projects. The production database starts empty unless you import existing data.
- **Mailbox** — Add the optional mailbox variables and store `MAIL_PASSWORD` as a runtime secret. Verify SMTP and IMAP with the intended mailbox provider.

Run `npm run cf:build` and `npm run test:cf` to exercise the app in the local Workers runtime with an isolated database. Verify sign-in and PDFs on the deployed Worker as well. Their CPU usage can exceed the Workers Free request limit.

### Node.js hosting

Use a Node-capable host and persistent MongoDB. Run `npm run build` and `npm start` with the production environment. Configure the real origin, HTTPS, request limits and a trusted proxy that sets the client IP header. Keep secrets server-side. Test backups, recovery, email and access boundaries before onboarding clients. Localhost links and files do not deploy with Git. The application has no payment processor or revenue split.

## Compare the themes

With the local server running, choose [Assembly](http://localhost:3000/?theme=Assembly), [Nocturne](http://localhost:3000/?theme=Nocturne), [Glacier](http://localhost:3000/?theme=Glacier), [Halo](http://localhost:3000/?theme=Halo), [Switch](http://localhost:3000/?theme=Switch), [Odyssey](http://localhost:3000/?theme=Odyssey), [Contour](http://localhost:3000/?theme=Contour), [Grove](http://localhost:3000/?theme=Grove), [Relay](http://localhost:3000/?theme=Relay), [Flux](http://localhost:3000/?theme=Flux) or [Monsoon](http://localhost:3000/?theme=Monsoon). These URLs preview the preset on published content. They do not change the database. Remove the query string to return to the live selection. In the founder studio, Appearance lets you preview the theme and accent in a separate tab. Use Publish settings to apply the selected design to the public site.

- Assembly and its two colour variants support dragging, arrow keys, Home to reset, and an exploded view.
- Halo has a rotating glass trefoil. Try the Iris, Silver and Ember finishes, pause the motion, or drag the sculpture. With the sculpture focused, use the arrow keys to turn it and Home to reset the viewing angle.
- Switch has six shortcuts. Click a 3D key, tap a numbered button, or press 1–6 while the keypad is in view. Follow the resulting link to read about the service or open the inquiry form with that service selected.
- Odyssey is a 54-second tour. Play or scroll through the six services, the founders and contact options. The Luna travel concept illustrates each service. Use Chapters to jump to a scene or Projects to skip the film. Scrolling past the final frame opens the portfolio. Reduced motion keeps the scenes still and hides playback controls.
- Contour is a print folio. Redraw the cover to change the ink, then scroll through six 3D ink illustrations. Each service opens a matching project brief. Published projects appear before the founders’ signatures.
- Grove is a pixel landscape. Toggle day or night, then scroll downstream or use the illustrated shortcuts to visit the workshop, archive, tea house and post office.
- Relay takes apart a music player as you scroll. Each service brings a different 3D object into focus.
- Flux turns a cloud of points into six illustrations. Move the pointer to look around each shape.
- Monsoon follows a ferry across Mumbai harbour as the sky darkens and the waterfront lights come on.
- Published project screenshots open in a full-screen viewer. Swipe or use the arrow keys to change the image. Escape closes it.

## Signed quotations, invoices and receipts

Run `npm run signing:key` once on a trusted machine. It writes an owner-only, ignored `.local/signing.env` file and refuses to overwrite it. Back it up in your secret manager. Set its `PDF_SIGNING_IDENTITY` value as a server secret on every production instance before issuing documents. For Cloudflare, use the Worker's encrypted secrets. Keep this value out of build logs, source control and public variables. Development and the portal demo have a separate local identity. Tests use a disposable identity.

The value pairs a base64 DER PKCS#8 RSA private key with a base64 DER X.509 certificate, separated by a dot. The generated 3072-bit certificate is self-signed for three years. Rotate before expiry. PDF viewers may show unknown signer until the recipient [independently confirms the certificate fingerprint](https://helpx.adobe.com/acrobat/desktop/protect-documents/encrypt-with-certificates/import-via-digital-sign.html). The signing time uses the server clock. There is no external timestamp or independent identity validation.

Each issuance embeds a detached [CMS signature](https://www.rfc-editor.org/info/rfc5652/) with SHA-256 and archives the exact PDF with its digest and certificate fingerprint. Studio, portal and email use the same bytes. Protect and back up these records alongside the rest of MongoDB. Signing fails closed when the identity is missing or invalid. Archived files remain available after rotation. An older record gets its first signed version on the next download or attachment. Previously distributed unsigned copies cannot be authenticated retroactively. Browser printouts and files uploaded to a project are outside this workflow.

Use **Documents → Verify a PDF** on the relevant record. The browser sends only a hash of the chosen file. The server requires an exact match and validates the signature against the certificate fingerprint recorded at issuance. This checks the issued version. Delivery to a particular mailbox is a separate question.
