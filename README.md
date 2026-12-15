# Nutrition Workflow

A React + Vite client and a NestJS API, both in TypeScript. This starter checks the connection between the two apps. No API keys or database are needed yet.

## Run on Windows

Use Node.js 22.12+ and npm. Open two PowerShell terminals at the repository root.

**Terminal 1 — API**

```powershell
cd server
npm.cmd install
npm.cmd run dev
```

**Terminal 2 — client**

```powershell
cd client
npm.cmd install
npm.cmd run dev
```

Open http://localhost:5173. You should see “API connected”. Stop the API and click **Check again** to test the offline message. Restart the API and retry.

The Vite development proxy forwards /api to http://127.0.0.1:3000. Test the API directly with `Invoke-RestMethod http://127.0.0.1:3000/api/health`. Expect status `ok`. Run `npm.cmd run build` inside each directory to check types and compile.

## MVP roadmap

1. NW-19 — Estimate ingredients from text or a photo with Gemini and Zod. Use USDA data and TypeScript for nutrition calculations.
2. NW-20 — Correct, confirm and save meals to Supabase PostgreSQL.
3. NW-21 — Show daily totals on iPhone Safari.

Keep secrets on the server. Add authentication, upload limits and free-tier quota controls before public deployment.
