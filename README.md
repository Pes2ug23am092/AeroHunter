# AeroHunter Web

AeroHunter is now built on the following stack:

- Frontend: React + Vite + Tailwind CSS
- Backend: Firebase + Cloud Firestore
- Animation: Framer Motion
- Deployment: Vercel

## Local Development

1. Open PowerShell in this folder:
   - c:\Samrudhi_college\PES stuff\Work Related\Aero\AeroHunter
2. Install packages:
   - npm install
3. Start dev server:
   - npm run dev
4. Open the URL printed by Vite (usually http://localhost:5173).

## Build

- npm run build
- npm run preview

## Firebase Setup

1. Create a Firebase project.
2. Enable Cloud Firestore in test mode for initial setup.
3. Enable Firebase Authentication:
   - Sign-in method: Email/Password
   - Optional: Anonymous (for guest mode)
3. Copy env template and fill values:
   - Copy .env.example to .env
   - Set all VITE_FIREBASE_* keys
4. Restart Vite after editing .env.

If env vars are missing, the app still runs with local persistence only.

## Firestore Data

The app stores each authenticated user in a separate document:

- Collection: aerohunter
- Document: <firebase-auth-uid>

Each user account has isolated coins, XP, missions, hangar, and spotting progress.

## Login UX

- Users can sign in/sign up using username + password (email is hidden from UI).
- Users can also continue as Guest (no password) if Anonymous auth is enabled.
- Firebase session persistence keeps users logged in automatically on app reopen.

## Vercel Deployment

1. Push this folder to GitHub.
2. Import repo in Vercel.
3. Framework preset: Vite.
4. Build command: npm run build
5. Output directory: dist
6. Add all VITE_FIREBASE_* environment variables in Vercel project settings.
7. Deploy.

## Notes

- The old Expo React Native files were replaced in runtime by Vite entry files.
- The gameplay loop is preserved in web form: Airport, Hangar, Missions, Spot Log, Trivia, Profile.
