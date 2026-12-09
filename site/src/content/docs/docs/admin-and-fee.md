---
title: The Admin and the Fee
description: Opal's Config account, which the Admin controls, and the Fee an Integrator pays in USDC for each Question.
---

## The Config

The Config account lives at the PDA with seed `config`. Its `params` field holds these values in a `ConfigParams` structure.

- the Admin's address;
- one Fee mint shared by every Route;
- `independent_panel_fee`, `reviewed_panel_fee` and `trusted_attester_fee`, in the Fee token's minor units;
- the treasury, the token account of the Fee mint that receives Fees;
- the Chainlink forwarder program and forwarder state that Opal accepts reports from;
- the CRE workflow owner and workflow name that Opal accepts reports from.

The program's upgrade authority creates the Config with `initialize_config`, naming the Admin and setting every Route's Fee. Any other signer fails with `NotUpgradeAuthority`. After that, only the Admin can change the Config with `update_config`, which takes every Fee amount. Any other signer fails with `NotAdmin`. Both instructions refuse a treasury that isn't a token account of the Fee mint, with Anchor's own token-mint constraint error.

Because the Admin sets which workflow Opal accepts reports from, the Admin decides who can post Answers.

## The Fee

The Admin sets a separate USDC Fee for each Route. When the Integrator creates a Question, Opal moves that Route's Fee from the payer's token account to the shared treasury. Creation fails if the payer holds less than the Fee. On a Route with the Panel, the Fee covers however many Attempts the Question takes. Opal keeps the Fee if the Answer is Void.

When the Route's Fee is zero, the payer can create a Question with an empty token account of the Fee mint.
