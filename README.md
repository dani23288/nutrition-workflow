# Nutrition Workflow

A React + Vite client and NestJS API for identifying foods and estimating portions from text or a photo. Gemini extracts ingredients, then Zod checks the response before the API returns it.

## Run on Windows

Use Node.js 22.12+ and npm. Open two PowerShell terminals at the repository root.

For live estimates, create `server/.env` from [the example](server/.env.example) if needed. Set `GEMINI_API_KEY` to a [Google AI Studio key](https://aistudio.google.com/apikey) for a free-tier project with billing disabled. Restart the API after editing the file. The health check and offline tests work without a key.

Nest's `ConfigService` reads `GEMINI_MODEL` (default `gemini-3.1-flash-lite`) and `GEMINI_TIMEOUT_MS` (default `30000`) from the same file. The browser waits 35 seconds for the API response.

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

Open http://localhost:5173. Try **Analyze meal** with `150 g cooked rice, שתי ביצים, סלט`. Check that the rice retains its stated weight, the eggs have an estimated portion, and the app asks how many grams of salad you had. Choose **Photo** to test a meal image. Each submission sends the selected input to Gemini once. The app keeps the result in the page and stores no meal or photo.

The Vite development proxy forwards /api to http://127.0.0.1:3000. Test the API directly with `Invoke-RestMethod http://127.0.0.1:3000/api/health`. Expect status `ok`. Run `npm.cmd run build` inside each directory to check types and compile.

## Ingredient extraction

`POST /api/meals/extract` accepts a JSON or multipart `text` field (1–2,000 characters) or a multipart `photo` file (JPEG, PNG, WebP, HEIC or HEIF up to 8 MiB). The response contains `items` with English names, original text for typed entries, grams, amount source, confidence and a clarification flag. Unknown weights are null. A quota error returns HTTP 429.

The API sets `needsClarification` and generates an English `clarificationQuestion` from the validated ingredient. Missing weights prompt for grams. Low-confidence items with a weight prompt for confirmation. Other items have a null question. This keeps the wording consistent across text and photos and uses no extra Gemini calls.

Edit [the Zod schema](server/src/meal.schema.ts) to change ingredient fields. Both Gemini's JSON schema and the client's ingredient type derive from it. Keep [the prompt](server/src/gemini.prompt.ts) and [cross-field checks](server/src/parse-meal.ts) aligned when changing what a field means.

The [photo policy](server/src/photo-policy.ts) lists accepted extensions and MIME types. The API also inspects the file signature. JPEG uploads require a `.jpg` or `.jpeg` filename, including JPEGs with a JFIF header.

Run `npm.cmd test` in `server` to exercise the endpoint and SDK against a local Gemini stand-in. The tests cover input validation, sample outputs and error handling. Check recognition quality separately with live examples.

## MVP roadmap

1. NW-19 — Estimate ingredients from text or a photo with Gemini and Zod. Use USDA data and TypeScript for nutrition calculations.
2. NW-20 — Correct, confirm and save meals to Supabase PostgreSQL.
3. NW-21 — Show daily totals on iPhone Safari.

Keep secrets on the server. Add authentication and request rate limits before public deployment.
