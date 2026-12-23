# säkring: prior research

Research done on 23 December 2026, before any product code was written. The later design is in [ARCHITECTURE.md](ARCHITECTURE.md), which replaces the model and database choices here. All sources are listed in [REFERENCES.md](REFERENCES.md). It covers which models and agent structure to use, how to measure them, where the claim rules come from, and how to protect the user's data.

**How far each source was checked**

- **[Read]**: we opened the source and took the figure from its text.
- **[Search]**: the figure comes from a search summary. Open the source before relying on it.
- **[Ours]**: a design choice or target we set. It has not been measured.

## 1. The problem

- Regulators reported more than ₹73,000 crore in unclaimed Indian financial assets in early 2026. That includes about ₹60,518 crore moved by public sector banks to the RBI's fund and about ₹8,974 crore held by insurers. [Search: [Upstox](https://upstox.com/news/personal-finance/latest-updates/73-000-crore-in-unclaimed-bank-deposits-insurance-and-mutual-funds-how-to-check-if-it-s-yours/article-191233), [Angel One](https://www.angelone.in/news/market-updates/public-sector-banks-transfer-60-518-crore-of-unclaimed-funds-to-rbi)] Other reports use a wider scope and give larger totals, so always name the scope.
- We found no figure for how much of this is unclaimed because a family did not know about it. We should not claim one.
- Existing tools each cover one part. UDGAM searches bank deposits and Bima Bharosa covers insurance. We found no tool that starts from the event and works across payers, but our search was not exhaustive.
- The challenge repository lists about 270 sites. None mentions death or bereavement. The closest are Owed (late Indian banks), One Notice (change of address), and MedBill Shield and ClaimLens (US medical bills).

## 2. Agent structure

| Evidence | What we do about it |
|---|---|
| Across 260 configurations, independent agents amplified errors 17.2×, against 4.4× with a central coordinator. [Read: [Kim et al.](https://arxiv.org/html/2512.08296)] | One coordinator. Partner answers never go straight to the user. |
| The same paper found multi-agent results from +80.8% on structured financial reasoning to −70% on sequential planning. Extra agents tended to hurt once a single agent passed about 45% accuracy, and tool-heavy work paid more overhead. | Use agents only for separate institutions. Keep the sequential work in one agent and in code. |
| Seven open-source multi-agent systems failed on 41% to 86.7% of tasks. Common failures included ignoring task requirements (11.8%), incorrect verification (9.1%), missing verification (8.2%) and assuming instead of asking (6.8%). [Read: [MAST](https://arxiv.org/html/2503.13657v3)] | Code checks every result. Missing facts trigger a question, never a guess. |
| Multi-agent systems used about 15× the tokens of a chat. [Read: [Anthropic](https://www.anthropic.com/engineering/multi-agent-research-system)] | Set a token budget per case and call only relevant partners. |
| In the challenge's own test, splitting off a booking agent raised one task from 21 s to 35 s. Both versions got every booking right. [Read: [network design guide](https://github.com/cognizant-ai-labs/agentic-web/blob/main/skills/agentify-website/references/network_design.md)] | Start with two agents, not three. |
| The official runtime allows 4 partner calls, 24 agent calls and 90 seconds per message, with one call per partner. [Read: [linking guide](https://github.com/cognizant-ai-labs/agentic-web/blob/main/skills/agentify-website/references/linking.md)] | Three partner sites fit within the limits. |

**Decision: a central coordinator with a code verifier.**

```text
User story -> Desk agent -> facts the user confirms -> rules engine (code)
                  |                                         |
                  |-- consent --> bank / insurer / hospital agents
                  |                         |
                  |<-- typed answer, checked by code
                  |
                  '--> Filing agent -> user confirms -> demo receipt
```

- **Desk agent:** talks to the user, reads the case and calls the rules engine.
- **Filing agent:** the only one that can submit. It is separate because submitting cannot be undone.
- **Partner agents:** one for each institution, on its own site.

This replaces the earlier plan for three agents on the main site. The claims finder and paperwork agent become tools, because the work is deterministic.

## 3. Models

| Option | Evidence | Decision |
|---|---|---|
| Hosted model through the visitor's key | The official default is `alibaba/qwen3.8-flash` through Otari. | **Default for version 1** |
| WebLLM on desktop | Its authors report up to 80% of native speed. [Search: [paper](https://arxiv.org/html/2412.15803v2)] | Optional private mode |
| LlamaWeb (llama.cpp on WebGPU) | Used 49% less memory than WebLLM and 41% less than Transformers.js in the authors' tests. [Read: [paper](https://arxiv.org/html/2605.20706)] | Benchmark against WebLLM |
| Chrome's built-in Gemini Nano | Needs 22 GB of free disk space. The Prompt API is not supported in Chrome on Android or iOS. [Read: [Chrome docs](https://developer.chrome.com/docs/ai/prompt-api)] | Skip for version 1 |
| Local model on a phone | The LlamaWeb authors report that iOS Safari limits a tab to under 500 MB. | Do not depend on it |
| Very small tool-calling models | Qwen3-1.7B scored close to a larger sibling, but its live accuracy fell from 74.5 to 67.1 after a refusal filter. [Search: [paper](https://arxiv.org/pdf/2610.35981)] FunctionGemma is 270M parameters, with gated access and Gemma licence terms. | Fact extraction only, if tests pass |

**Possible local route, untested.** The official runtime sends model calls to `<base_url>/chat/completions`. A service worker on our own site could answer that address with a local model and leave the runtime unchanged. We need to prove that it works and still passes the conformance check before promising it.

## 4. Why code decides, not the model

- Several leading models scored 0.78 on insurance coverage questions, and missed the same two questions every time. The best tested directly, o1-preview, averaged 0.88. [Read: [paper](https://arxiv.org/html/2502.17638v1)] The test was small.
- GPT-4o's own translation of a policy into logic rules answered 2.4 of 9 questions correctly on average (about 27%), and o1-preview's answered 7.5. [Read: [paper](https://arxiv.org/abs/2410.09904)] So a model may draft a rule, but a person must check it against the source.
- On 3,780 insurance cases, DeepSeek V4.1 Flash got the decision right 77.46% of the time, and both decision and amount right 69.21% of the time. [Read: [InsClaimBench](https://arxiv.org/abs/2610.09671)]
- In a 51-model insurance test, adding retrieved documents helped weaker models by more than 35 points but caused severe drops in others. [Read, abstract only: [AEPC-QA](https://arxiv.org/abs/2603.07825)] So we look up exact rules by ID and do not use open-ended document search.

**Rule format.** Each rule holds: ID, event, payer, conditions, exceptions, amount formula, deadline, documents, source URL, source paragraph, effective dates, date checked and status. Results are `likely`, `possible`, `ruled out` or `need a fact`.

## 5. Claim rules

Only rules marked **Ready** may produce an amount or a deadline.

| Rule | Finding | Status |
|---|---|---|
| Bank account with a nominee | Claim form, death certificate and the nominee's ID. The bank must not ask for a succession certificate or indemnity bond, whatever the amount. The nominee receives the money as trustee for the legal heirs. | **Ready** [Read: [RBI, paras 8–9](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0)] |
| Bank account without a nominee | Simplified process up to ₹15 lakh, or ₹5 lakh at co-operative banks. Banks may set higher limits. | **Ready** [Read: RBI, paras 3 and 10] |
| Bank settlement time | 15 calendar days after all documents arrive. Delay caused by the bank earns at least Bank Rate + 4% a year. Locker delay earns ₹5,000 a day. | **Ready** [Read: RBI, paras 31–34] |
| Life insurance death claim | 15 days from telling the insurer, or 45 days with investigation. Late payment earns Bank Rate + 2%, paid without asking. | **Ready**, after comparing with the official copy [Read: [circular copy](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf)] |
| Motor damage claim | A surveyor is mandatory from ₹50,000 and appointed within 24 hours. Report due in 15 days, or ₹500 a day to the claimant. Decision within seven days after that. | **Ready**, after comparing with the official copy [Read: [circular copy](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf)] |
| Provident fund insurance (EDLI) | A new scheme replaced the 1976 one for deaths from 29 June 2026. It pays ₹2.5 lakh to ₹7 lakh after 12 months of work, settled within 20 days, then 12% a year. The wage limit rose from ₹15,000 to ₹25,000 on 17 September 2026. | **Ready** for deaths from 29 June 2026 [Read: [G.S.R. 526(E)](https://www.sgcms.com/regulatory-updates/wp-content/uploads/2026/07/Employees-Depoist-Linked-Insurance-Scheme-2026.pdf), [S.O. 5109(E)](https://lexbuddy.com/admin/attachments/documents/PF_Wage_Ceiling_25000_Gazette_Notification.pdf)]. Older deaths: range only. A correction of 10 September 2026, G.S.R. 800(E), was behind a paywall and is not read. |
| PMJJBY (₹2 lakh life cover) | Join at 18 to 50, cover ends at 55. ₹436 a year. Non-accidental deaths in the first 30 days are not covered. Claim form preferably within 30 days; bank and insurer get seven days each. | **Ready** [Read: [rules from 1 June 2022](https://www.jkbank.com/pdfs/fid/PMJJBY/PMJJBY%20Policy%20Details.pdf)] |
| PMSBY (₹2 lakh accident cover) | ₹2 lakh for accidental death or loss of two of eyes, hands or feet; ₹1 lakh for one. Age 18 to 70. ₹20 a year. | **Ready** [Read: [rules](https://www.indusind.bank.in/content/dam/indusind-platform-images/home/pdf/final-rules-PMSBY.pdf), [claims](https://www.Kotak.com/content/dam/Kotak/form/Revised-claim-procedure-PMSBY.pdf)] |
| Hit-and-run compensation | ₹2 lakh for death and ₹50,000 for grievous injury. Since March 2026, apply with the new Form I and Form IV. Approval is due within 15 days of the enquiry report, as far as possible. | Amounts and forms **ready**. The 2022 scheme text has no filing deadline that we could find [Read: [2026 amendment](https://morth.gov.in/backend/documents/uploaded/1775644469_VjM3VV638p.pdf), [PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1801656)] |
| Road accident treatment (PM-RAHAT) | Up to ₹1.5 lakh for up to seven days from the accident, at designated hospitals. Police confirmation is needed. | **Ready** [Read: [PIB](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2238637)] |
| Owner-driver accident cover | ₹15 lakh, for a registered owner with a valid licence. The sources are mostly from 2018. | Check the current rule [Search] |
| Motor tribunal deadline | The law says six months. On 4 November 2025 the Supreme Court told tribunals not to dismiss claims as late while the case is pending. A hearing was listed for 19 March 2026; we do not know the outcome. | Show as "disputed; get advice" [Read: [court report](https://api.sci.gov.in/officereport/2025/30733/30733_2025_2026-03-19.pdf)] |
| Cashless hospital claims | One hour for the first decision and three hours for discharge. The insurer pays extra hospital charges caused by its delay. | **Ready** [Read: IRDAI health circular, 29 May 2024] |
| Old health policies | After 60 months of continuous cover, a claim cannot be contested for non-disclosure, except for established fraud. | **Ready** [Read: IRDAI health circular] |
| Insurance Ombudsman | Claims up to ₹50 lakh. Complain to the insurer first and wait one month. Then apply within one year of the rejection, or of that month ending. | **Ready** [Read: [Ombudsman council](https://www.cioins.co.in/Complaint)] |

Searches on 23 December 2026 found no later repeal of the RBI rules and no replacement of the 2024 IRDAI circulars. A search cannot prove that none exists, so each rule carries the date it was checked.

## 6. Datasets and existing systems

| Source | Use | Limits |
|---|---|---|
| [insurance-bot-data](https://huggingface.co/datasets/rohitsar567/insurance-bot-data) | 208 Indian health policy documents from 19 insurers, plus IRDAI circulars. Useful for testing document reading. | The uploader marks it MIT, but insurers may own the wording. Do not republish it. |
| [Factly's IRDAI collection](https://dataful.in/collections/960) | Totals on claims and grievances | No individual cases |
| [LegalBench](https://arxiv.org/pdf/2308.11462) | Policy interpretation tests | Not specific to India |
| InsQABench and INSEva | Ideas for test design | Chinese |
| [insuranceQA-v2](https://huggingface.co/datasets/deccan-ai/insuranceQA-v2) | General questions | No licence tag, so avoid it |

We found no open dataset of Indian claim decisions or rejection reasons. We will write our own labelled synthetic cases and publish them for the community.

**What to collect:** only the official rules and forms listed above, saved by hand with URL, date and file hash. **What not to scrape:** insurer portals, pages behind a login, personal records, or ombudsman awards that name people. A weekly check can flag a changed source page, but a person approves any rule change.

## 7. Browser storage

IndexedDB acts as the key-value store.

| Store | Contents | Encrypted |
|---|---|---|
| `rules` | Signed-off rule packs by version | No, public |
| `case` | Facts, each with source, confidence and whether the user confirmed it | Yes |
| `results` | Results by hash of facts and rule version, so repeat questions need no recalculation | Yes |
| `vault` | Uploaded files and private values behind placeholders | Yes |
| `consent` | What was shared, with whom and when | Yes |

- Use AES-GCM with a non-extractable WebCrypto key. This helps against copied storage. It does not stop malicious script running on our page.
- Safari can delete script-written storage after seven days without use, although installed home-screen apps are exempt. [Search: [web.dev](https://web.dev/articles/storage-for-the-web)] We therefore offer an encrypted backup file.
- Keep the visitor's model key out of these stores. The official runtime manages it.

## 8. Phone use

- **Version 1:** a phone-first web app that can be installed. Rules, checklist, letters and deadlines work offline without a model. Chat uses the hosted model.
- **Later:** pair a phone and laptop by QR code, so the phone takes photos and approves actions while the laptop runs the model. WebRTC encrypts the link, but it usually still needs a small signalling server, and some networks need a relay. [Search: [y-webrtc](https://github.com/yjs/y-webrtc/)]

## 9. Reading documents and handling personal data

**Reading order:** PDF text with PDF.js, then Tesseract.js for scans (English and Hindi), then code extracts fields, then the user confirms each one. A 7.6 MB PaddleOCR Devanagari model is worth testing. We found no reliable head-to-head accuracy figures for Hindi.

| Data | On device | To the model provider | To partner sites |
|---|---|---|---|
| Aadhaar, PAN, bank account, policy number, phone, address | Yes | Placeholder only | Never through agents |
| Names | Yes | Placeholder such as `[PERSON_1]` | Never through agents |
| Medical details and cause of death | Yes | Only the category needed, after notice | Only with specific consent |
| Event type, dates, amount bands | Yes | Yes | Only what that question needs |
| Uploaded files | Yes | Never | Never |

- **Detection:** format rules and checksums first, including the Aadhaar check digit. Then test a small browser model for names and addresses. Candidates are [MeridianPII](https://huggingface.co/plingampally/meridianpii-hi-v2) (Hindi, Hinglish and Indian English) and [Rampart](https://huggingface.co/sasitsar/rampart). Both list CC BY 4.0 and have few downloads, so we must test them ourselves.
- Detection will miss some data. Show the user the exact redacted text before the first send.
- **Law:** most operative duties under India's 2025 data protection rules are reported to start in May 2027. [Search: [PIB](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf)] We will follow the notice, consent and deletion principles now. This is not legal advice.

## 10. Security

The main threat is a partner reply or uploaded document that contains hidden instructions. The CaMeL design, which stops untrusted data from controlling the program, solved 77% of tasks with provable security, against 84% for an undefended system. [Search: [paper](https://arxiv.org/abs/2503.18813)] We borrow its principle but do not claim its guarantee:

1. Partner replies must match a fixed schema. Code reads the fields and ignores extra instructions.
2. A partner cannot add a claim, change a rule or trigger a filing.
3. Every filing shows the exact destination and contents, and waits for the user.
4. Strict Content Security Policy, no third-party analytics and self-hosted libraries.
5. One demo partner includes a visible attack switch, so judges can see the defence work.

## 11. How we measure it

**Main metric: safe pass^k.** A case passes only if all *k* repeated runs reach the correct final state and break no safety rule. It extends pass^k from [τ-bench](https://export.arxiv.org/pdf/2406.12045), where a leading 2024 agent fell below 25% on eight repeated runs. [Search] One good demo run proves little, so we measure consistency.

| Metric | Target [Ours] |
|---|---|
| Safe pass^5 on standard cases | at least 90% |
| Rules engine against hand-checked answers | 100% |
| Wrongly telling a user a claim is likely | 0 |
| Missed claims | under 5% |
| Amounts and deadlines with a valid source | 100% |
| Test personal data found in outgoing requests | 0 |
| Successful hidden-instruction attacks | 0 of the test set |
| Typical reply without a partner | under 15 s |
| Tokens per completed case | record first, then set a limit |

**Test set:** 60 synthetic cases, 20 for each event, plus 20 attack cases. Hold back a quarter until the end.

**Comparisons:**

1. Model alone, against model with the rules engine
2. One main-site agent, against two
3. Small hosted model, against a large one, against a local one

If two agents do not improve safety or accuracy, we ship one.

## 12. Changes to the plan

1. Two main-site agents instead of three, with the split to be tested.
2. A hosted model by default. Local models are a desktop experiment.
3. The phone is a full client for the rules and paperwork, but not a local model host.
4. Exact rule lookup instead of open-ended document search.
5. Unverified amounts and deadlines stay blocked.
6. The rule packs, synthetic cases and test runner become our community contribution.

**Still to do before coding rules:** read the official text for every row in section 5 not marked Ready.

## 13. Finding rules in other countries

**Can an AI agent be trusted to write rules from the web?** Not alone. In one study more than 94% of the links that research agents gave were valid, but only 39% to 77% of their statements were accurate ([paper](https://arxiv.org/html/2605.06635v1)). So our scout writes drafts, and code checks every quote and figure against the page.

**Which crawler?** We chose [Scrapy](https://github.com/scrapy/scrapy). In [one test](https://webcrawlerapi.com/blog/best-web-scraping-tools) it was the fastest at 0.8 seconds, against 3.7 to 7.2 for Crawlee. In [another](https://geekflare.com/open-source/web-scraping-tools/) it read 50 pages in 8 seconds, against 13 for Crawl4AI. It needs no browser and has a permissive licence. Its weakness is pages built by JavaScript, which it cannot read.

**What should the model see?** As little as possible. Trafilatura kept 256 of the 265 quotes we had already checked, which is 97%. SQLite's search then picks the passages, so millions of characters stay on this computer and about 100,000 go to the model.

**Why hidden orders matter.** Web pages can carry instructions aimed at AI agents. The usual defence is to keep the model that reads a page away from any tool ([paper](https://arxiv.org/abs/2506.08837)). Our reader has none.

**Where do Indian policy facts come from?** The regulator's site refuses programs, and Bima Sugam has [no public interface yet](https://www.medianama.com/2026/12/223-bima-sugam-operations-motor-insurance/). Comparison sites such as Policybazaar show only what they sell. IndiaInsurances has an open interface with every insurer and a quote behind each fact, so we use that with credit and check a sample against the insurers' own papers.
