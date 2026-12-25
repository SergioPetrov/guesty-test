# Repair triage for landlords

Author: Alex Birman

Live: https://guesty-test.aabirman.workers.dev

## Problem

Landlords with 1-3 apartments lose money on repairs because of:

- slow answers: the tenant brings their own pro and the landlord overpays
- 4-6 messages just to understand the problem
- paying for things that are the tenant's or the building committee's job
- repeated fixes that don't solve the cause

## What it does

Pick the issue or paste the tenant's message (Hebrew or English). You get:

1. How urgent it is, and what the tenant should do now
2. Who pays: landlord, tenant, or building committee / neighbor
3. A ready reply to the tenant in Hebrew
4. Which pro to call, what they should bring, and rated pros with phone numbers
5. A price range to check the quote
6. Root cause advice if it happened before

## How it works

- Cloudflare Worker and one static page (`public/index.html`)
- Claude returns strict JSON, and the server validates it. If that fails, you see an error, not a guess.
- Limits: 2000 characters per message, 30 requests per hour per IP
- Legal deadlines follow section 25H of the Rental and Loan Law ([2017 gazette](https://fs.knesset.gov.il/20/law/20_lsr_389390.pdf))
- Prices and pro listings come from pro.co.il

## Where it fails

- You still have to see the tenant's message
- Price ranges are rough. Appliances and air conditioning have no reference price.
- Pros are listed for 8 cities only, and we have not vetted them
- Outside working hours, no listed pro may be available
- "Who pays" assumes a standard lease. It is not legal advice.

## Left out

WhatsApp, auto-replies, accounts, history, reading your lease, booking.

## Run locally

```bash
npm install
```

```bash
npm run dev
```

Put `ANTHROPIC_API_KEY` in `.dev.vars`. For production, set it as a secret on the Worker. A push to `main` deploys.
