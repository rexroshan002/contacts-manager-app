# Contacts Manager

A zero-subscription public `@username` contact directory, scannable QR code generator, emergency/public telephone directory, and private cloud-synced contacts vault powered by **React, Vite, TypeScript, Tailwind CSS, and Firebase (Firestore + Google Auth)**.

## Features

- **Permanent `@username` Profiles:** Claim a unique handle once, share a permanent `/?u=username` link, and update your contact details anytime.
- **Scannable QR Codes:** Generate and download PNG QR codes for `@username` links, vCard contact files, direct phone dialers, and saved vault contacts.
- **Default Public Directories:** Browse curated Emergency Numbers, Public Numbers & Citizen Helplines, and Telephone Directories by region with click-to-dial, QR sharing, and one-click saving.
- **Private Contacts Vault:** Keep personal contacts locally or sync them privately across devices with Google Sign-In on the Firebase free tier.

## Local Development

```bash
npm install
npm run dev
```

Build and verify locally:

```bash
npm run lint
npm run build
npm start
```

## Deploying to GitHub Pages

1. Push your code to GitHub (`main` or `master` branch).
2. In your GitHub repository, go to **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy-pages.yml`) automatically builds `dist/` and publishes your site.
4. In **Firebase Console → Authentication → Settings → Authorized domains**, add `<your-github-username>.github.io` so Google Sign-In works on your live GitHub Pages URL.

## Deploying to Firebase Hosting

1. Install the Firebase CLI if needed: `npm install -g firebase-tools`
2. Sign in: `firebase login`
3. Build and deploy:

```bash
npm run build
firebase deploy --only hosting
```

*(If you edit `firestore.rules` later, deploy them with `firebase deploy --only firestore:rules`.)*
