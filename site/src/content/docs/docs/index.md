---
title: Opal docs
description: "How to integrate Opal on Solana: create a Question, read its Answer and settle your market on it."
---

Opal answers Questions on Solana. An Integrator is any program that creates Questions: usually a prediction-market venue that settles its markets on the Answers, but it can also be a DAO or an awards site. Opal holds no market funds.

A Question lists 2 to 32 Outcomes in its Specification, a JSON file on Arweave. From the Question's Ask time, Attempts run: the Panel members selected for the Question search the web, read the Specification and return each pick and its confidence in basis points. Opal applies the Question's Minimum confidence and Threshold onchain: if an Outcome reaches the Threshold, it becomes the Answer; if enough members failed that their picks could have changed the Answer, the run counts no Attempt and a new one can be requested at once; otherwise the Attempt counts with no Answer and the Question stays Pending. A run where no Arweave gateway answers also counts no Attempt, while a Specification that fails its checks or isn't served counts an Attempt without calling the Panel. A run that fails inside CRE in any other way sends no report, so a new request has to wait 60 seconds. The Answer is Void after three counted Attempts without an Answer, on the next request after its 10 Attempt requests are used up and the tenth has a report or has gone 60 seconds without one, if anyone calls `void_after_deadline` once the Deadline has passed while the Question is Pending, or if the Reviewer Vetoes it. The Integrator picks the Question's Route: on the Independent panel the Panel's Answer is final as soon as it is posted, and on the Reviewed panel a Reviewer can still Veto it, or Overrule it if the Integrator allows, during its Review window. On the Trusted attester no Panel runs: an Attester the Integrator names posts the Answer, final at once. Once the Answer is final, it never changes again. Passing the Deadline doesn't post an Answer on its own, and on the Reviewed panel a Void posted by Attempts, requests or the Deadline can still be Overruled during its Review window, though a Veto's Void is final at once, so settle on the final Answer, never on the Deadline.

Opal is live on Solana devnet, at program ID `BcyeAHKQRGdCriUcrAqT8uyZJRy9wLeA8LseBKgHu11j`. Each Route there charges a Fee in Circle's devnet USDC, mint `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`, which the payer can request from Circle's faucet at faucet.circle.com; read the amount from the Route's account, as [the Admin and the Fee](/docs/admin-and-fee/) describes. On devnet, a runner answers Attempts through Chainlink's mock forwarder, which checks no signatures, so anyone can forge a report there. Treat devnet Answers as test results, not authenticated workflow results.

## Start here

- [Create a Question](/docs/create-a-question/): pick a Route, create the Question alongside your market, and bind your market to an Outcome.
- [The Specification](/docs/specification/): the file's format, the rules it must follow and how to write it so the Panel can answer it.
- [Read a Question and settle](/docs/read-a-question/): read the Question account and know when its Answer is final.
- [The Trusted attester](/docs/trusted-attester/): name an address you trust, such as your multisig or your own program, to post the Answer itself.

## How Opal works

- [The Question lifecycle](/docs/question-lifecycle/): every instruction, state and error, from creation to the Answer.
- [The Admin and the Fee](/docs/admin-and-fee/): Opal's Config account, and each Route's account, which holds the Fee a Question on that Route pays.

Opal is open source. The program is in [`anchor/`](https://github.com/jewl-labs/opal/tree/main/anchor) on GitHub, and the words these docs use are defined in its [glossary](https://github.com/jewl-labs/opal/blob/main/GLOSSARY.md).
