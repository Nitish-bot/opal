---
title: Introducing Opal
description: A placeholder introduction to Opal, the programmable resolution engine for markets on Solana.
date: 2026-12-14
---

Every prediction market has to answer its questions. Who won the election, did the price close above the line, did the launch happen on time. Most venues build that resolution themselves, from scratch, and rebuild it once their first setup stops fitting the markets they want to list.

Opal is a programmable resolution engine for markets on Solana. You create a question in the same transaction as your market, choose how it gets answered, and settle your market once its answer is final.

## What you write

A question starts from a specification: a title, the outcomes a market can settle on, and the rules that decide between them. The question records the specification's hash when it is created, so its rules can't change afterwards.

## Who answers

You choose a route when you create each question:

- **Independent panel.** The panel searches the web, reads the specification and picks an outcome.
- **Reviewed panel.** The panel answers, and a reviewer you name can still veto the question or overrule its answer during a review window.
- **Trusted attester.** An address you trust, such as your multisig, posts the answer itself.

The next question can take a different route through the same integration.

## Try it on devnet

Opal is live on Solana devnet. The [docs](/docs/create-a-question/) show how to create a question with `create_question` and read its answer when you settle.

> This post is a placeholder, so we can see the blog end to end. We'll rewrite it before launch.

What would your market need to settle? [Tell us](/contact).
