# KinderQuill · Imagination Station

## Run locally

Use Node 20 or later. Run `npm ci`, then `npm run dev`. For a production preview, run `npm run build` and `npm start` in sequence. Open [KinderQuill](http://localhost:3000).

Keep secrets in an ignored `.env.local` or a server secret store. Restart the application after changing settings.

## Temporary tester access

On the Railway web service, set the server variable `KQ_TEST_PASSWORD` to a unique random password of at least 12 characters. Apply the change. Leave this variable unset to disable tester access. Never use a public environment variable for the password.

Open **Parents → Testing password** and choose **Unlock**. This browser can create books and videos without consuming credits for seven days. Venice still bills the service. **Exit testing** signs out this browser. To revoke access for everyone, remove the variable or replace it with a new password and deploy the change. Already queued jobs can finish.

## Storage

- A shared deployment uses `DATABASE_URL` for PostgreSQL. Tables are created on first use.
- A single local process can use `KQ_DATA_DIR` for an embedded PGlite database. Use an absolute local folder outside the project. Do not open that folder from multiple processes. The hosted database takes precedence.
- Without either setting, free books are in memory and checkout is disabled.
- Each browser gets one free book. Its HTTP-only cookie identifies its library and credits. A new browser or cleared cookies create another identity. Keep browser data and export keepsakes before resetting the browser. For a public paid launch, add account recovery, cross-device identity and abuse limits. Older books owned by the shared local-user identity remain readable by link but need ownership migration to edit.

## Venice

Set `VENICE_API_KEY` for server-side access. Generation uses `claude-sonnet-4-6` with `gemini-3-5-flash` as the second writer. Kit uses the faster model first. The app sends up to four user-selected pictures for character descriptions, then creates a painted cast reference with [image editing](https://docs.venice.ai/api-reference/endpoint/image/edit) or [multi-edit](https://docs.venice.ai/api-reference/endpoint/image/multi-edit). New illustrations use `muse-image-2` and reference-based pages use `muse-image-2-edit`.

To use [Venice x402](https://docs.venice.ai/guides/integrations/x402-venice-api), set `VENICE_AUTH=x402` and provide a dedicated server wallet through `VENICE_WALLET_KEY`. The Venice client signs the shared inference calls, including book creation, chat and video. Fund the wallet's Venice balance separately. The app does not initiate automatic wallet top-ups. Stripe purchases give the reader a creation credit and do not transfer funds to Venice.

The [video queue](https://docs.venice.ai/api-reference/endpoint/video/queue) receives one 30-second 720p `muse-video-2-text-to-video` job. The video is interpreted from text and may differ from the drawings. The app polls [video retrieval](https://docs.venice.ai/api-reference/endpoint/video/retrieve) and offers an MP4 download. Save the file promptly. It is not archived on the app server. The original optional short page animation requires the reader's own API key.

## Stripe sandbox

| Item | One-time test price | Server setting | Stripe test price ID |
| --- | --- | --- | --- |
| Picture book | USD 2.99 | `STRIPE_BOOK_PRICE_ID` | `price_1Uo9rCP4S1q2wpX5i5qToxXG` |
| 30-second video | USD 1.99 | `STRIPE_VIDEO_PRICE_ID` | `price_1Uo9rZP4S1q2wpX54Gn68uYm` |

1. Set `NEXT_PUBLIC_APP_URL` to the exact browser origin, including the port. Use the same hostname for the entire checkout.
2. Set the two price IDs and optional display labels `STRIPE_BOOK_PRICE_LABEL` and `STRIPE_VIDEO_PRICE_LABEL` to match the table. Stripe determines what is charged.
3. Supply a sandbox `STRIPE_SECRET_KEY`. For local testing, forward events with `stripe listen --forward-to localhost:3000/api/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET` to the listener's signing secret. For a hosted test, register the HTTPS webhook endpoint instead.
4. Enable `checkout.session.completed` and `checkout.session.async_payment_succeeded`. The handler verifies signatures and retrieves the paid session, its single line item, buyer reference and product. The receipt primary key prevents a redirect and webhook from issuing duplicate credits. See [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).
5. Test a successful purchase, cancellation, reload after payment, and reuse of the same session. A successful payment returns to the draft. The parent confirms creation separately.

Keep live credentials out of this sandbox configuration. No live products are provisioned. Reconcile interrupted jobs before public launch. An abrupt process shutdown while a job is reserved can strand a credit, since painting currently runs in the app process.

## Verification

Railway builds from GitHub `main`. After a merge, check that the successful deployment's commit matches `git rev-parse origin/main`. A manual upload can be replaced by a later build from the connected branch.

Run `node scripts/test-sky.cjs https://kinderquill.up.railway.app` to check the deployed station. Set `PUPPETEER_EXECUTABLE_PATH` if Chrome is installed outside its usual Windows location. The test uses fresh browser profiles, exercises mouse, touch, keyboard and motion controls, and stops at the draft before submitting any generation requests.

`npm test` runs offline tests with generated credentials, simulated Venice responses, signed Stripe events and a temporary local PostgreSQL database. It exercises concurrent free-book claims, duplicate webhook delivery, image references, persistent books, read-only sharing, video ownership and error recovery. It does not prove a real payment or paid inference succeeded.
