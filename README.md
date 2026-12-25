# Repair triage for landlords

Author: Alex Birman

Live: https://guesty-test.aabirman.workers.dev

## Problem

Landlords with 1-3 apartments lose money on repairs because of slow answers (tenant brings his own pro and the landlord overpays), 4-6 messages to understand the problem, paying for things that are the tenant's or building committee's job, and repeat fixes without the right part or root cause.

## What I built and why

A triage page: the landlord pastes the tenant's message and gets urgency with safety steps, who pays, a ready Hebrew reply to the tenant asking only for the missing info, which pro to call and what to bring, a fair price range, and nearby pros. I built it first because the biggest losses in the log came at the moment the message arrives.

## What I skipped

Vetted contractor network, tenant-side intake link, lease upload, repair history per apartment.

## Where it still fails

Prices are estimates, responsibility assumes a standard lease, the pro list is not vetted, and it can't reach a landlord who is asleep or abroad.

## Next 3 steps

1. Tenant link with emergency escalation
2. Repair history per apartment to catch repeat issues
3. Vetted pros with agreed prices

Started from my empty template (deploy wiring only, no product code).
