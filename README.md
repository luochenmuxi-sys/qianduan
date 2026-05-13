<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/39ebdc74-687d-45ea-b70e-33c3692d0049

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Local two-player battle prototype

Install dependencies:

```bash
npm install
```

Run both the Socket.IO battle server and Vite frontend:

```bash
npm run dev:battle
```

Open `http://localhost:3000` in two browser windows. In the first window, create a room. In the second window, join with the 4-character room code.
