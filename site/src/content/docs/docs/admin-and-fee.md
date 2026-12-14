---
title: The Admin and the Fee
description: Opal's Config account and each Route's account, which the Admin controls, and the Fee an Integrator pays in USDC for each Question.
---

## The Config

The Config account lives at the PDA with seed `config`. Its `params` field holds these values in a `ConfigParams` structure.

- the Admin's address;
- one Fee mint shared by every Route, which must be a mint of the Classic Token Program;
- the treasury, the token account of the Fee mint that receives Fees;
- the Chainlink forwarder program and forwarder state that Opal accepts reports from;
- the CRE workflow owner and workflow name that Opal accepts reports from.

The program's upgrade authority creates the Config with `initialize_config`, naming the Admin. Any other signer fails with `NotUpgradeAuthority`. After that, only the Admin can change the Config with `update_config`. Any other signer fails with `NotAdmin`. Both instructions refuse a treasury that isn't a token account of the Fee mint, with Anchor's own token-mint constraint error. They also refuse a treasury that belongs to the Token Extensions Program, with Anchor's `AccountOwnedByWrongProgram`, so the Fee mint can't be a Token Extensions mint either: a Classic token account holds only a Classic mint.

Because the Admin sets which workflow Opal accepts reports from, the Admin decides who can post Answers.

## Panel members

The Config account also stores up to 32 Panel member slots (`panel_members`, each with a 32-byte zero-padded lowercase slug `name` and an `open` flag) and `default_panel_members`, a 32-bit bitmask of the slots used when a Question omits `PanelConfig`. Three Admin instructions manage them, each requiring `admin` to sign and failing with `NotAdmin` otherwise:

- `add_panel_member(name)` adds an open member at the lowest unused slot, refusing invalid slugs (`InvalidPanelMemberName`), duplicate names (`DuplicatePanelMemberName`), or a full table (`PanelMemberSlotsFull`).
- `set_panel_member_open(slot, open)` opens or closes a used slot (`UnusedPanelMemberSlot` if unused), refusing to close a slot that is currently in `default_panel_members` (`PanelMemberInDefaults`). Closing a member stops new Questions from selecting it without affecting existing Pending Questions.
- `set_default_panel_members(default_panel_members)` updates the default bitmask, requiring 1 to 5 used and open slots (`InvalidPanelMembers`).

## Route accounts

Each Route has its own account, a `RouteSettings` at the PDA with seeds `route` and the Route's byte: 0 for the Independent panel, 1 for the Reviewed panel and 2 for the Trusted attester. It records its Route and holds, in a `RouteParams` structure, the settings that apply to every Question on that Route. For now that is the Route's Fee, `fee`, in the Fee token's minor units.

The Admin creates a Route's account with `initialize_route_settings`, which takes the Route and its `RouteParams`, and changes it with `update_route_settings`, which takes new `RouteParams` and leaves the Config and the other Routes as they are. Any other signer fails with `NotAdmin`. A Route is offered only once its account exists: until then, creation on it fails with Anchor's `AccountNotInitialized`.

## The Fee

The Admin sets a separate USDC Fee for each Route, in that Route's account. When the Integrator creates a Question, Opal moves the Fee in that Route's account from the payer's token account to the shared treasury. Creation fails if the payer holds less than the Fee. On a Route with the Panel, the Fee covers however many Attempts the Question takes. Opal keeps the Fee if the Answer is Void.

When the Route's Fee is zero, the payer can create a Question with an empty token account of the Fee mint.
