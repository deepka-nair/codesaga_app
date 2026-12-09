# React + Vite

## CodeSaga deployment

The [web app](https://codesaga-app-1.onrender.com) uses the [Express API](https://codesaga-app-3.onrender.com/api/health) and MongoDB. For local development, set the variables documented in `.env.example` and run `npm run server` and `npm run dev` in separate terminals. Use Node.js 24 for the web build and API.

On Render, set `VITE_API_BASE_URL` on the frontend service. Set `MONGODB_URI`, `SESSION_SECRET`, `RESEND_API_KEY`, and `OTP_FROM_EMAIL` on the backend service. Use a sender on a Resend-verified domain. Existing password sign-in works independently of email configuration. Account creation and password reset require working email delivery. The backend health endpoint reports the running commit, database connection, and whether email verification settings are present.

Run `npm run build` and `node --test tests/auth-progress.test.mjs tests/guest-preview.test.mjs` before deploying. The authentication regression runs the Express routes and frontend store against isolated test doubles for MongoDB and email.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
