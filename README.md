# React + Vite

## CodeSaga deployment

The [web app](https://codesaga-app-1.onrender.com) uses the [Express API](https://codesaga-app-3.onrender.com/api/health) and MongoDB. For local development, set the variables documented in `.env.example` and run `npm run server` and `npm run dev` in separate terminals. Use Node.js 24 for the web build and API.

On Render, set `VITE_API_BASE_URL` on the frontend service. Set `MONGODB_URI` and `SESSION_SECRET` on the backend service.

For verification emails, configure `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID` and `EMAILJS_PUBLIC_KEY` on the backend. The server also accepts the original VITE-prefixed names for those three settings. Allow server requests in EmailJS and set `EMAILJS_PRIVATE_KEY` only on the backend if required. The template receives `email`, `to_email` and `otp`. When EmailJS settings are incomplete, the server can use `RESEND_API_KEY` and `OTP_FROM_EMAIL` with a verified Resend sender. The health endpoint reports configuration presence. Verify actual delivery with a registration or password reset request.

Run `npm run build` and `node --test tests/auth-progress.test.mjs tests/guest-preview.test.mjs` before deploying. The authentication regression runs the Express routes and frontend store against isolated test doubles for MongoDB and email.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
# Llama tutor and world practice

On first opening a world, choose Beginner, Intermediate or Advanced. The backend saves an account's exact chapter MCQs for each chosen difficulty using a unique database allocation. Use **Change difficulty** to switch anytime. Returning to an earlier difficulty loads its saved questions. The remaining hands-on tasks follow the authored curriculum.

For free-form tutoring, run Ollama on a machine that can host the model and pull `llama3.2:3b`. Set `OLLAMA_URL` and `OLLAMA_MODEL` on the CodeSaga Express backend. A local backend can reach `http://127.0.0.1:11434`. The production Render backend requires a reachable, secured inference endpoint. Use a private network or an HTTPS gateway that requires authentication. If the gateway expects a bearer token, configure `OLLAMA_API_KEY` on Render. The frontend calls CodeSaga's own authenticated tutor endpoint. Guests and learners without an available inference server can use the existing local hint classifier.
