# Opal is back

**Cover:** `images/00-cover.png` (3000×1200, 5:2)

**Title options**
1. Opal is back
2. Opal is back, and it's a different thing now
3. We started Opal over. Here's what it is now.

---

Opal went quiet for a few months. It's back now, rebuilt from scratch, and live on Solana devnet.

**TL;DR**
→ Opal started in April as an optimistic oracle for prediction markets
→ One of the services we built on, Switchboard, shut down. Around the same time I stepped away for a while
→ We started over in November. Opal is now a resolution engine: your market asks a question, and you choose who answers it
→ Three routes are live on devnet: a trusted attester, an independent LLM panel, and a panel your own reviewer can veto
→ The new site is coming, and there's a preview of it below

## Where Opal started

Opal began in April 2026 with one question: how does a prediction market settle something no price feed covers, like "Did the concert get postponed?"

Our first answer was an optimistic oracle. Someone posted a statement with a USDC bond. If nobody disputed it during a liveness window, it counted as true. A dispute sent it to an LLM round, and if someone challenged that, to a staked vote.

In a few weeks we had a working Anchor program, a web app and an LLM "council" built on Switchboard's on-demand feeds. It was a lot of progress, and we learned even more from it.

## The quiet months

In September, Switchboard shut down. It gave Solana protocols about a week to migrate, and it pointed them to Pyth and RedStone.

Around the same time, I stepped away from Opal for a couple of months. It was a pause, not a goodbye, and it gave me room to look at Opal with fresh eyes.

What I saw was this. The optimistic design made every market accept one way of deciding the truth: bonds, disputes and votes, on every question. Markets don't all want that. A new venue may just want its own multisig to decide. A bigger one wants a model to answer and a human to check it. Then the Switchboard news showed how risky it is to build on a single provider.

## The fresh start

So in November we started over. The commit was titled "docs: start over with engine architecture docs". It removed the optimistic-assertion program, the web app and the old docs, and it left one idea:

**Your market asks. Opal answers.**

Opal answers Questions on Solana. A prediction market, a DAO or an awards site creates a Question, and Opal posts its Answer onchain. The market settles its own funds from that Answer. Opal never holds them.

## How it works now

**1. Create the question with your market.**
A Question has a title, a list of 2 to 32 Outcomes, and a Specification: the written rules, stored on Arweave. Its SHA-256 hash is recorded onchain when the Question is created, so the rules can't change afterwards. Creating a Question fits within 700 bytes of a legacy transaction, so it goes in the same transaction as your market. Neither one exists without the other.

**2. Pick a Route.**
A Route is how a Question gets its Answer, and you choose one per Question:

→ **Trusted attester:** one address you name, such as a multisig or your own program, posts the Answer
→ **Independent panel:** an LLM panel answers, and its Answer is final as soon as it's posted
→ **Reviewed panel:** the panel answers, then your reviewer has a review window to veto the Answer, or overrule it if you allow that

Next up is **panel → vote**, where voters can change the panel's Answer during a window.

A venue can start with a key it trusts and move to a stronger Route on its next Question, with the same integration.

**3. The panel answers.**
When an Attempt is requested, a Chainlink CRE workflow reads the Question, fetches the Specification from Arweave and checks its hash. It then asks Parallel's Decisions API, which searches the web and picks an Outcome. The pick only counts if its confidence reaches the Question's minimum (67% by default). Otherwise the Attempt ends with no Answer. After three Attempts with no Answer, or if the deadline passes first, the Question is Void, and your market decides what Void means for its funds.

**4. Settle.**
Once the Answer is final, your market reads it and settles. Every question, answer and decision is on Solana, and the program and the workflow are open source.

A note on where things stand: Opal runs on devnet. While we wait for Chainlink's Early Access to run the workflow on a live DON, a runner answers devnet questions through CRE's simulator.

## A first look at the new site

The new opalhq.xyz is designed. Here's a preview.

[image: images/01-hero.png]
*Your market asks. Opal answers.*

[image: images/02-routes.png]
*Start with a key. Grow into what your market needs.*

[image: images/05-what-holds.png]
*What holds on every route*

[image: images/04-one-instruction.png]
*One instruction, in your market's own transaction*

[image: images/06-colors.png]
*The palette. Opal's colours, tinted down to white.*

## What's next

→ Panel → vote, the fourth Route
→ Panels with several models and a threshold, instead of a single call
→ The new site

If you run a market, a DAO or anything else that needs questions answered onchain, I'd love to talk.

Docs: opalhq.xyz/docs
Code: github.com/jewl-labs/opal

Opal is back. Ask us something.
