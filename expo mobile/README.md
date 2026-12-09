# CodeSaga in Expo Go

The Expo app opens the live CodeSaga website inside a mobile WebView. It uses the website's screens, responsive layout, and MongoDB-backed account. Sign in on each device with the same CodeSaga account.

## Open on iPhone

From this folder, install dependencies with `npm ci` and start the QR server with `npm run tunnel`. Sign in to Expo CLI and Expo Go with the same Expo account. Scan the terminal QR with the iPhone camera and keep the Expo server running. If both devices are on the same Wi-Fi, `npm start` also offers a local QR.

To verify progress, complete a mission on the phone, then open the world dashboard on the website with the same CodeSaga account. XP and the saved mission position should match. Mobile and desktop each keep their own sign-in session.
