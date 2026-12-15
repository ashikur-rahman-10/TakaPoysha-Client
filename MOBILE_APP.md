# TakaPoysha Android app

Same UI, same code. The web app is wrapped in an Android app with Capacitor, so every change you make to the website also goes to the app.

## What is already done in the code
- Capacitor config (`capacitor.config.json`, app id `com.takapoysha.app`).
- Google sign-in uses the native Google account picker inside the app (the popup does not work in an app). Email and password login works as before.
- Backup (.json) and Excel files open the Android share sheet (Save to Drive / Files, WhatsApp, e-mail), because a WebView cannot download files.
- Phone back button goes back in the app and closes it on the first screen.
- The service worker is switched off inside the app (the app already holds its own files).
- GitHub Actions workflow that builds the APK for you: `.github/workflows/android-apk.yml`.

## Step 0. Backend setting (needed, 1 minute)
Vercel -> backend project -> Settings -> Environment Variables -> `CLIENT_ORIGIN`: add `https://localhost` to the list (comma separated, keep your Firebase hosting URL), then Redeploy. The app sends this origin.

## Option A. Build the APK on GitHub (no Android Studio)
1. Push the frontend to GitHub (Private repo). Run `npm install` once first, so `package-lock.json` is updated, and commit it.
2. Repo -> Settings -> Secrets and variables -> Actions -> New repository secret. Add:
   `VITE_API_URL`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` (same values as your `.env.production`).
3. Actions tab -> "Build Android APK" -> Run workflow. After about 5-8 minutes open the run and download `takapoysha-apk`.
4. Unzip, send `app-debug.apk` to your phone and install it (allow "install unknown apps").

## Option B. Build on your computer
Needs Node 20, Java 17 and Android Studio.
```
npm install
npm run android:add      # once, creates the android folder
npm run android:sync     # every time after you change the app
npm run android:open     # opens Android Studio -> Run
```

## Google sign-in inside the app (one time)
Email login works without this. For the Google button:
1. Make a fixed signing key (once) and keep the file safe:
   ```
   keytool -genkey -v -keystore debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
   keytool -list -v -keystore debug.keystore -alias androiddebugkey -storepass android
   ```
   The second command prints the SHA-1. Copy it.
2. Firebase Console -> Project settings -> Your apps -> Add app -> Android. Package name: `com.takapoysha.app`. Paste the SHA-1. Download `google-services.json`.
3. Firebase Console -> Authentication -> Sign-in method: Google must be enabled.
4. GitHub secrets: `GOOGLE_SERVICES_JSON` = the file as base64 (`base64 -w0 google-services.json`), and `DEBUG_KEYSTORE_BASE64` = `base64 -w0 debug.keystore`. Run the workflow again.
   (On your own computer instead: put `google-services.json` in `android/app/` and use the same keystore as `~/.android/debug.keystore`.)

Never commit `google-services.json` or the keystore to a public repo.

## Not done yet / limits
- Print (the Print button) does not work in the app. Use Excel export.
- App icon and splash screen are the default. Next step: make a 1024x1024 icon and run `@capacitor/assets`.
- Data still needs internet (same as the website).
- Google Play: needs a signed release build and a Play developer account (one time 25 USD). iPhone app needs a Mac and an Apple developer account (99 USD per year).
