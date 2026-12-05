### Questions and roles

**Question**:
A Yes/No ask with a **Title** and a **Specification**. An **Integrator**'s markets and bets bind to a Question and read its **Answer**.
_Avoid_: Market, assertion, condition, outcome

**Group**:
Questions answered together in one **Panel** run, at most one of which can be Yes, such as one Question per candidate in an election. Its Questions are fixed when it's created. The **Reviewer**, **Threshold**, timing and **Fee** are set on the Group and cover all its Questions.
_Avoid_: Event, multi-outcome question, leg

**Integrator**:
The venue whose program binds its markets or bets to **Questions** and acts on their **Answers**. It decides what **Void** means for its own funds.
_Avoid_: Operator, customer

**Admin**:
Opal's own key. It sets the **Fee** and which CRE workflow Opal trusts, and can't change any **Question**.
_Avoid_: Owner, authority, operator

**Panel**:
The LLMs, one or more, that answer a **Question**.
_Avoid_: Engine, model, oracle

**Threshold**:
How many **Panel** members must give the same **Answer** for it to be posted. The **Integrator** sets it per **Question**.
_Avoid_: Quorum, consensus

**Answer**:
A **Question**'s result: Yes, No or **Void**. The **Panel** posts it, the **Reviewer** can replace it, and it never changes once the Question is **Resolved**. In a **Group**, the Panel answers every Question at once and at most one is Yes.
_Avoid_: Proposal, resolution, outcome

**Void**:
The **Answer** for a **Question** that ends as neither Yes nor No: after a **Veto**, when the last **Attempt** fails, or when the **Deadline** passes.
_Avoid_: Unresolved, invalid, cancelled

**Reviewer**:
An optional key, named by the **Integrator** for a **Question**, that can **Veto** it and, if the Integrator allows, **Overrule** it, at any time before it's **Resolved**.
_Avoid_: Veto key, override key, operator, admin

**Veto**:
The **Reviewer** setting a **Question**'s **Answer** to **Void**; in a **Group**, every Question's. It is final at once.
_Avoid_: Override, cancel

**Overrule**:
The **Reviewer** replacing the **Panel**'s **Answer** with a different one; in a **Group**, picking a different Question as Yes, or none. It is final at once, and the Question records that the Reviewer decided it.
_Avoid_: Override, flip

**Review window**:
How long an **Answer** waits in **Answered** before the **Question** is **Resolved**, so the **Reviewer** can act. The **Integrator** sets it per Question. Without a Reviewer there is no window.
_Avoid_: Veto window, liveness, challenge period, timelock

**Fee**:
What the **Integrator** pays Opal, in USDT, when it creates a **Question**. It pays for getting an **Answer**, however many **Attempts** that takes, and isn't refunded when the Answer is **Void**.
_Avoid_: Bond, reward

### Asking

**Title**:
A **Question**'s short text, stored on-chain.
_Avoid_: Name, label

**Specification**:
A **Question**'s full text: what counts as Yes, which sources to trust and how to handle edge cases. It's stored on Arweave, and the Question records its address and SHA-256 hash, so it can't change after creation.
_Avoid_: Rules, description, metadata

**Ask time**:
When the first **Attempt** may run. The **Integrator** sets it, usually to when its market closes.
_Avoid_: End time, expiry

**Attempt**:
One run of the **Panel** on a **Question**. Anyone can request one after the **Ask time**, spaced by an interval the **Integrator** sets (12 hours by default). A Question gets at most three; one that ends without an **Answer** leaves it **Pending**, and if the third fails, the Answer is **Void**.
_Avoid_: Retry, request, round

**Deadline**:
The time after which anyone can give a **Pending** **Question** a **Void** **Answer**, in case Opal stops answering. The **Integrator** may set it; by default it's 7 days after the **Ask time**.
_Avoid_: Expiry, timeout

### States

**Pending**:
The state of a **Question** that has no **Answer** yet.
_Avoid_: Open, unresolved, failed

**Answered**:
The state of a **Question** whose **Answer** is posted and waiting out its **Review window**. Only Questions with a **Reviewer** pass through it.
_Avoid_: Proposed

**Resolved**:
The final state of a **Question**: its **Answer** (Yes, No or **Void**) never changes again. The state says the Question is finished; the Answer is recorded alongside it, never in the state's name.
_Avoid_: Resolved_Yes, settled, final
