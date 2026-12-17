# Nutrition Workflow

A React + Vite client and NestJS API for estimating meals from text or a photo. One Gemini call estimates the ingredients, portions, and nutrition per 100 g. The app validates the response, scales the estimates to each portion, and can save reviewed meals to a private Supabase diary. The interface is in English and meal descriptions can be in English, Hebrew, or both.

## Run on Windows

Use Node.js 22.13+ and npm. Run `npm.cmd ci` at the repository root to install Zod and the lint tools. Run `npm.cmd run lint` from the root to check the client, server, shared code and tests. Then open two PowerShell terminals at the repository root.

For live estimates, create `server/.env` from [the example](server/.env.example) if needed. Set `GEMINI_API_KEY` to a [Google AI Studio key](https://aistudio.google.com/apikey) for a free-tier project with billing disabled. Restart the API after editing the file. The health check and offline tests work without a key.

Nest reads `GEMINI_MODEL` (default `gemini-3.1-flash-lite`) and `GEMINI_TIMEOUT_MS` (default `30000`) from the same file.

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

Open http://localhost:5173 and sign in. Enter `150 g cooked rice, שתי ביצים, סלט` and choose **Analyze meal**. Check that the rice retains its stated weight, the eggs have an estimated portion, and the app asks how many grams of salad you had. To test a meal image, start with an empty description and choose **Add photo**. Each initial submission sends the selected input to Gemini once. **Save meal** writes the reviewed meal to the diary. Photos stay out of the diary.

The Vite development proxy forwards /api to http://127.0.0.1:3000. Test the API directly with `Invoke-RestMethod http://127.0.0.1:3000/api/health`. Expect status `ok`. Run `npm.cmd run build` inside each directory to check types and compile.

## Ingredient extraction

`POST /api/meals/extract` accepts a JSON or multipart `text` field (1–2,000 characters) or a multipart `photo` file (JPEG, PNG, WebP, HEIC or HEIF up to 8 MiB). The response contains `items` with English names, original text for typed entries, grams, amount source, confidence and a clarification flag. Each item includes its AI-estimated `nutritionPer100g` and scaled `nutrition`. An unknown weight or unavailable nutrition estimate is null. Meal `totals` are null until every item has both inputs. A quota error returns HTTP 429.

The API sets `needsClarification` and generates an English `clarificationQuestion` from the validated ingredient. Missing weights prompt for grams. Low-confidence items with a weight prompt for confirmation. Other items have a null question. This keeps the wording consistent across text and photos and uses no extra Gemini calls.

Edit [the Zod schema](shared/meal/meal.schema.ts) to change ingredient fields. Both Gemini's JSON schema and the client's ingredient type derive from it. Keep [the prompt](server/src/extraction/gemini.consts.ts) and [cross-field checks](server/src/extraction/parse-meal.utils.ts) aligned when changing what a field means.

The [photo policy](shared/photo/photo.consts.ts) lists accepted extensions and MIME types. The API also inspects the file signature. JPEG uploads require a `.jpg` or `.jpeg` filename, including JPEGs with a JFIF header.

Run `npm.cmd test` in `server` to exercise the endpoint and SDK against a local Gemini stand-in. The tests cover input validation, sample outputs and error handling. Check recognition quality separately with live examples.

## Enable the private diary

1. In a Supabase Free project, run [the diary migration](server/supabase/001_meal_diary.sql) once in the SQL editor.
2. Set `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (the server-only `sb_secret_` key), `MEAL_OWNER` and `MEAL_PASSWORD` in the server environment. Restart the API and enter the owner and password on the **Sign in** screen.
3. Analyze a meal, then edit food names and grams in the review. Gram changes immediately update totals using the current estimates per 100 g. **Save meal** stores the reviewed names and grams with the displayed nutrition and opens **Today**. A renamed food keeps its previous estimate until you re-analyze it. Fill in missing grams and clarify foods with unavailable nutrition before saving. Use **Back to meal** to leave the review and **Resume meal** to return. **Discard meal** clears the draft.
4. **Re-analyze** becomes available when a food name differs from its last successful analysis. One request updates all changed names together, costs one analysis, and keeps your entered grams and the other foods. If a batch fails, the draft and previous estimates stay available and you can retry. Sign in to see the remaining daily analyses. The counter refreshes after each analysis attempt. You can still edit portions and save a complete meal after the daily quota is used.

The diary refreshes at local midnight and checks the date when the page becomes visible. A disabled diary returns HTTP 404 with code `DIARY_DISABLED`. Temporary failures offer a retry. If a save times out, use **Retry save** on the same page. Saves are scoped to the configured owner and a retry reuses the original save ID and body. Reloading loses the in-memory save ID.

Run `npm.cmd test --prefix client` at the repository root for offline React tests covering review edits, batched re-analysis, the daily counter, save retries, sign-in recovery, and day changes. The server tests exercise batch validation, quota reservations, and owner-scoped saves with local stand-ins.

The browser uses the device’s local day. Credentials stay in memory, so sign in again after reloading. The configured API allows 12 authenticated meal requests per minute and defaults to 20 analyses per UTC day. Set `MEAL_DAILY_LIMIT` to fit the free quotas for the account.

## HTTPS preview on iPhone

One [Render Free web service](https://render.com/docs/free) can serve the client and API together. From the repository root, use `npm ci && npm ci --prefix client && npm ci --prefix server && npm run build --prefix client && npm run build --prefix server` to build and `npm start --prefix server` to start. Set `PUBLIC_DEPLOYMENT=true` and the server environment above. Render provides the HTTPS endpoint and `PORT`. Confirm the Render and Supabase plans, disabled Gemini billing, and provider limits before putting the service online. Install the app only if desired. The MVP runs directly in Safari.

## Manual deployment to Render

1. In the [Render dashboard](https://dashboard.render.com/), open the existing `nutrition-workflow` service. In **Settings**, confirm the branch is `main` and set the [health check path](https://render.com/docs/health-checks) to `/api/health`.
2. Set [Auto-Deploy](https://render.com/docs/deploys#configuring-auto-deploys) to **Off**. Copy the service's [deploy hook](https://render.com/docs/deploy-hooks) into a GitHub Actions repository secret named `RENDER_DEPLOY_HOOK_URL`. Keep the URL private and leave application secrets in Render.
3. Pull requests to `main` and pushes to `main` run Lint, Build and Test in parallel. To release, open **GitHub → Actions → Deploy to Render → Run workflow**, select `main` and click **Run workflow**. Other branches skip deployment. The workflow reruns all three checks and requests deployment of that exact commit only if they pass.
4. A successful request means Render accepted the commit. In Render, check **Deploys** for that commit to go live. Verify [the app](https://nutrition-workflow.onrender.com/) loads and [the API](https://nutrition-workflow.onrender.com/api/health) returns `{"status":"ok"}`.

To [roll back](https://render.com/docs/rollbacks), open **Deploys**, select **Rollback** on a known good deploy and confirm **Rollback to this deploy**. Keep Auto-Deploy off.
