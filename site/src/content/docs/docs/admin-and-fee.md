---
title: The Admin and the Fee
description: Opal's Config account, which the Admin controls, and the Fee an Integrator pays in USDC for each Question.
---

## The Config

The Config account lives at the PDA with seed `config`. Its `params` field holds these values in a `ConfigParams` structure.

- the Admin, Opal's own key;
- the Fee mint and the Fee amount;
- the treasury, the token account of the Fee mint that receives Fees;
- the Chainlink forwarder program and forwarder state that Opal accepts reports from;
- the CRE workflow owner and workflow name that Opal accepts reports from.

The program's upgrade authority creates the Config with `initialize_config`, naming the Admin; any other signer fails with `NotUpgradeAuthority`. After that, only the Admin can change it, with `update_config`; any other signer fails with `NotAdmin`. Both refuse a treasury that isn't a token account of the Fee mint, with Anchor's own token-mint constraint error.

Because the Admin sets which workflow Opal accepts reports from, the Admin decides who can post Answers.

## The Fee

When fees apply, the Integrator pays one USDC Fee per Question, at creation, the same on every Route. Creation moves the Config's Fee amount from the payer's token account to the treasury, so creation fails if the payer holds less than the Fee. The Fee covers getting an Answer however many Attempts that takes, and is kept if the Answer is Void.

With a Fee of zero, creation makes no transfer, but the payer still passes a token account of the Fee mint.
