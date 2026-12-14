---
title: Introducing Opal
description: Opal is a programmable resolution engine for markets on Solana. Create a question with your market, choose who answers it, and settle on the answer.
date: 2026-12-14
---

Every prediction market has to answer its questions. Who won the election, did the price close above the line, did the launch happen on time. Most venues build that resolution themselves, from scratch, and rebuild it once their first setup stops fitting the markets they want to list.

Opal is a programmable resolution engine for markets on Solana. You create a question in the same transaction as your market, choose how it gets answered, and settle your market once its answer is final.

## What you write

A question starts from a specification: a title, the outcomes a market can settle on, and the rules that decide between them. The question records the specification's hash when it is created, so its rules can't change afterwards.

## Who answers

You choose a route when you create each question:

- **Independent panel.** The panel searches the web, reads the specification and picks an outcome.
- **Reviewed panel.** The panel answers, and a reviewer you name can veto the question before its answer is final. If you allow it, the reviewer can also overrule the answer during a review window.
- **Trusted attester.** An address you trust, such as your multisig, posts the answer itself.

The next question can take a different route through the same integration.

## Try it on devnet

Opal is live on Solana devnet. The docs show how to [create a question](/docs/create-a-question/) with `create_question` and [read its answer](/docs/read-a-question/) when you settle.

What would your market need to settle? [Tell us](/contact).
