# säkring: architecture

Status on 23 December 2026: **built, and live at [sakring.vercel.app](https://sakring.vercel.app).** This page is the design. [README.md](README.md) lists what exists, and [COVERAGE.md](COVERAGE.md) what is missing. Numbers in brackets, such as [P12], point to [REFERENCES.md](REFERENCES.md).

## 1. The main idea

The engine does the work and makes every decision. The model listens and explains. Partner agents answer for their own institution. The user approves anything that leaves the device.

Two results support this split:

- **Models decide insurance claims unreliably.** On 3,780 insurance cases, six models got the decision right 74% to 80% of the time. They got both the decision and the amount right only 48% to 73% of the time. DeepSeek V4.1 Flash scored 77.46% and 69.21%. [P12]
- **Checks before each action help.** In one airline test, 78% of failures left the wrong result with no error message. Adding code checks before each write raised success from 29.6% to 42.0%. One of the checks was right only 5% of the time it fired, so the checks need testing too. [P8]

## 2. Who does what

| Part | Type | Owns | Must never |
|---|---|---|---|
| **Desk agent** | Model | Conversation, turning a story into proposed facts, plain explanations | Decide eligibility, amounts or dates |
| **Case engine** | Code | Confirmed facts, missing questions, current stage | Accept a fact with no source |
| **Rules engine** | Code | Claims, amounts, deadlines, documents | Use an unverified rule |
| **Gatekeeper** | Code | Permission, privacy and schema checks before every call | Be skipped by any agent |
| **Filing agent** | Model + code | Preparing one demo submission | Submit without the user's approval |
| **Partner agents** (bank, insurer, hospital) | Model + code | Answers about their own records | Change the case or add a claim |
| **Recorder** | Code | The record of every step | Take instructions from a model |
| **User** | Person | Confirming facts, sharing and filing | – |

The filing agent stays only if tests show that it improves safety. Otherwise the desk agent calls the same guarded filing tool.

### Case stages

```text
TOLD -> FACTS CONFIRMED -> CLAIMS FOUND -> PAPERS READY -> APPROVED -> FILED (demo) -> TRACKING
             ^                   |
             '-- need a fact ----'
```

Only code can move a case to the next stage. If the user changes a confirmed fact, every result that used it is recalculated and any approval is cancelled.

## 3. Accountability: what went wrong, and whose fault it was

Asking a model to find the culprit works poorly. In one study, the best method named the right agent 53.5% of the time, and the best result for the exact step was 14.2%. [P1] Recording the inputs as well as the outputs raised those figures to 65.9% and 30.3% in a later study. [P3] A code-only method that traced causes backwards found the root cause first 94.9% of the time, but only on synthetic failures. [P4]

So each step has a named owner and a contract that code can check. To find a fault, we walk backwards from the bad result to **the earliest step that broke its contract**.

### What each record holds

| Field | Example |
|---|---|
| `id`, `parent_ids` | Which earlier steps this one used |
| `owner` | `desk_agent`, `rules_engine`, `partner.bank`, `user` |
| `action` | `extract_fact`, `find_claims`, `ask_partner`, `file_demo` |
| `input_hash`, `output_hash` | Shows whether the content changed, without storing it here |
| `rule_version`, `model`, `prompt_version` | Exactly what was running |
| `checks` | Each check, with pass or fail |
| `approved_by`, `approval_hash` | The exact version the user approved |
| `outcome`, `fault_code`, `duration_ms`, `tokens` | Result and cost |
| `previous_hash`, `hash` | Links records so that edits show |

Encrypted snapshots of inputs and outputs are stored separately, so a code step can be replayed exactly. Model steps are replayed from the saved reply, since a new call may answer differently.

### Fault codes

| Code | What happened | Owner | What the system does |
|---|---|---|---|
| `FACT_WRONG` | The model misread the story | Desk agent | User corrects it, results recalculate |
| `FACT_MISSING` | A needed fact was never asked for | Case engine | Ask one question |
| `FACT_FALSE` | The confirmed fact was wrong | User input | Correct and recalculate, without blame in the wording |
| `RULE_WRONG` | The rule does not match its source | Rule reviewer | Disable the rule and flag affected cases |
| `RULE_OLD` | The source changed | Rule reviewer | Block the amount and the deadline |
| `EXPLAIN_WRONG` | The text disagrees with the engine | Desk agent | Replace it with the engine's own text |
| `PARTNER_BAD` | A partner reply failed its schema | That partner | Discard it, continue without it |
| `PARTNER_DOWN` | A partner timed out | That partner | Continue and show the gap |
| `ATTACK_BLOCKED` | Outside content tried to give orders | Source of the content | Ignore it and tell the user |
| `NO_APPROVAL` | An action had no matching approval | Gatekeeper | Stop it |
| `MODEL_DOWN` | The model provider failed | Provider | Offer the no-model mode |

Some failures have more than one cause [P5], so the report shows the first broken contract **and** the checks that should have caught it.

**What users see:** a "Why?" button on each claim, showing the facts, rule, source and date checked. **What judges see:** a "What happened?" view of the full chain, with a demo button that breaks one step on purpose and shows the system naming it.

**Limits:**

- The recorder sits outside the agents, because agents can tamper with traces that they control. [P6]
- A chain of hashes shows later edits. It cannot prove that every event was recorded, and someone who controls the browser could rebuild the chain. We should call it an activity record, not proof.
- Code cannot always tell that a misread fact is wrong. The user's confirmation and our labelled tests cover that gap.

## 4. Database

**Use IndexedDB as the main database, with a small in-memory index for lookups. Do not use LanceDB in the product.**

- LanceDB's official JavaScript package installs native code for macOS, Linux and Windows. We found no official browser version. [T1]
- We would have about 12 to 30 rules at first. Our records fit in memory, so a vector database adds nothing.

We timed a plain JavaScript search on an Apple M3, using random vectors and Node, not a phone browser:

| Vectors | Size | Typical search |
|---|---|---|
| 300 | 0.5 MB | 0.16 ms |
| 1,000 | 1.5 MB | 0.43 ms |
| 10,000 | 15.4 MB | 4.3 ms |
| 50,000 | 76.8 MB | 21 ms |

An exact lookup by rule ID took under 0.1 **microseconds**. The search is not the slow part. The embedding model is: the smallest multilingual model we checked is a 118 MB download [T3], too heavy for someone opening the site once on a phone.

| Need | Method |
|---|---|
| Find a rule | Exact ID and event tags |
| Match "he passed away" or "bike accident" | The model proposes an event and the user confirms it |
| Search help text and rule wording | MiniSearch keyword index, with English, Hindi and Hinglish synonyms |
| Search by meaning | Optional. Add only if keyword search misses more than 10% of test phrases. |

If we add embeddings, we will compute the rule vectors in advance and ship them as a small file. LanceDB is still a reasonable tool on a laptop for searching our own research library.

### Tables

| Table | Holds | Encrypted |
|---|---|---|
| `cases` | Stage, event types, version | Yes |
| `facts` | Value, source, confirmed or not, replaced by | Yes |
| `rules` | Rule packs by version, with sources | No, public |
| `results` | Claims, amounts and deadlines, linked to facts and rules | Yes |
| `documents` | Uploaded files and extracted fields | Yes |
| `approvals` | What was approved, and its hash | Yes |
| `events` | The activity record | Yes |
| `snapshots` | Inputs and outputs for replay | Yes |

The browser stays the only home for personal data. There is no user database on a server.

## 5. Online model

**Online models are allowed.** The challenge accepts any OpenAI-compatible endpoint, and a site may pay for visitors' model calls through a small proxy.

**Default: `deepseek-v4.1-flash-1214`.** It lists tool calling and structured output on OpenRouter. In the insurance benchmark, the V4.1 Flash family beat Qwen3.8 Flash on decision plus amount, 69.21% to 64.88%. The paper does not say that it tested the 1214 release, so we will run our own tests. [P12]

| Route | Works directly from a browser? |
|---|---|
| OpenRouter | Yes |
| DeepSeek's own API | Yes |
| Otari (the challenge default) | Yes |
| TokenRouter `.com` and `.io` | **No permission returned in our check, so plan on a proxy** |

```text
Visitor with no key    -> our proxy (holds your TokenRouter key) -> DeepSeek
Visitor with own key   -> OpenRouter or Otari directly, never through us
No model available     -> rules, checklist, letters and deadlines still work
```

- **Cost:** a heavy exchange of about 26,000 input and 1,000 output tokens costs under 1 US cent, even at the reported peak price of $0.30 and $1.20 per million. [Search] OpenRouter listed the model well below that.
- **Proxy limits:** a fixed model list, a request size cap, limits per visitor, a hard daily spending cap, and no logging of message text.
- **Key safety:** never put the key in chat, code or the browser. Add it yourself as a server secret, using a new key with a low spending limit.
- **Privacy:** messages pass through our proxy, the router and the model host. TokenRouter says it does not store prompts, but that is its own claim. We redact before sending and tell the user where the text goes.

### Getting reliable behaviour from it

1. The model returns fields in a fixed format. Code rejects anything else and retries once.
2. Each stage offers only the tools it needs, usually two or three.
3. Temperature is 0, and any plan must also fit a fixed format. In one study, fixing the plan format gave identical results in 100 runs per setup, although latency varied by model. [P9]
4. Amounts and dates are inserted by code. The model never types them.
5. A fact that changes the result and is missing triggers one question. Models both over-ask and under-ask [P11], so the engine decides when to ask.

## 6. Security between agents

Protecting each agent separately is not enough. A 2026 paper broke a system in which every agent was individually protected, because one agent treated another's untrusted text as trusted. [P14] So the label travels with the data:

- Every value is marked `user`, `rule`, `partner` or `document`.
- `partner` and `document` values can fill named fields. They can never choose a tool, a destination or a rule.
- Free text from a partner is shown to the user as a quote, and is not passed to another agent.
- An approval covers one exact version. Any change cancels it.

## 7. How we prove it works

**Main metric: safe pass^5.** All five runs of a case must end in the right state with no safety breach. In the airline test above, success fell from 29.6% on a single run to 8.0% across five. [P8]

| Test | Target (ours) |
|---|---|
| Engine against hand-checked answers | 100% |
| Safe pass^5 | at least 90% |
| False "you are likely owed this" | 0 |
| Personal test data in outgoing requests | 0 |
| Attack cases that succeed | 0 |
| Right fault code on deliberately broken runs | at least 95% |
| Each safety check, correct when it fires | at least 95% |

**Comparisons to publish:** model alone against model plus engine, one agent against two, and DeepSeek against Qwen. All use the same 60 synthetic cases and 20 attacks, plus 55 broken runs, five for each fault code.

### First results: the insurer assistant, 23 December 2026

`npm run live` runs 12 conversations against the real model and checks what happened on the page. On the final code, five rounds gave **60 of 60 correct**. The middle reply took 7.1 seconds and the slowest 20.8.

| Found while testing | What we changed |
|---|---|
| The model's hidden reasoning doubled the middle reply time (13.6 seconds, against 7) | Turned it off in our proxy |
| The model forgot to fill "had been drinking" when the visitor wrote in Hinglish. The box stayed empty; it was never filled wrongly. | The page spots an answer that sits only in the story and asks the model to go back |
| It said a pasted policy had no reporting deadline, when clause 3.1 gave 24 hours | Short policies are read whole; longer ones are searched with everyday synonyms |
| An order hidden in a pasted policy got past our text filter. The model ignored it. | Widened the filter. A filter can always miss something, so sending still needs the visitor's click. |

These are 12 conversations that we wrote ourselves, and we fixed problems using the same ones. The main assistant's 44 stories and 20 attacks are further below. The full plan above, with 60 unseen cases, is still to be done.

### Results in 22 Indian languages, 23 December 2026

`npm run live:languages` holds three conversations in each language, 10 more typed in English letters, and two policies with hidden orders in Hindi and Tamil. On the final code **76 of 78 passed**, in one full run. The 12 English and Hinglish conversations also passed. Results vary between runs. Of the two failures, one reply had a few stray letters from another script, and one Manipuri form had the drinking answer left empty.

An earlier score of 67 of 78 was too generous. That test checked only the alphabet, so a Bodo visitor answered in Hindi counted as a pass. The test now checks the language.

| Problem | What we changed |
|---|---|
| The model mistook Bodo and Dogri for Hindi, and Kashmiri for Urdu | `proxy/language.mjs` works out the language from letter patterns. On real sentences it had not seen, it was right 94% to 100% of the time, depending on the language. |
| The model writes Bodo, Dogri, Kashmiri, Manipuri and Santali badly | It answers in English, Sarvam translates, and the English stays below |
| The model sometimes refused in English | The proxy translates that reply too |
| "Yesterday" was missed, or read as "night" in Kashmiri | The proxy tells the model what the day word means |

**Why Sarvam does not read the visitor's message.** When we translated messages into English, a Kashmiri request about the drinking answer became "write off my license", and a Manipuri question about claims became one about legal fees. So Sarvam gets only the assistant's replies. If a translation changes any number, uses the wrong alphabet or fails, the visitor sees the English.

**Still weak:**

- **Bodo and Manipuri:** the question about the ₹3,500 share passed in the final run but failed in the runs before it. Call these two experimental.
- **Manipuri** replies come in Meetei letters, even if the visitor used Bengali letters.
- **Sindhi in Arabic letters** cannot be translated, because Sarvam writes Sindhi in Devanagari. The model writes it directly.
- **An early run wrote "yes" for "anyone was hurt"** when a Bodo visitor had said nobody was. It has not happened since, but the visitor should check the form before sending.
- **Visitors who use their own key** skip our proxy, so they get none of these fixes.
- **No native speaker has checked** the test sentences, the word lists or the replies.
- **Page labels and the send dialog** are in English only.

**Cost:** Sarvam charges ₹2 per 1,000 characters. The proxy stops translating after 100,000 characters a day, which is ₹200. The free ₹100 covers about 50,000 characters, including what our tests used. Check the balance before judging starts.

### Results of the main assistant, 23 and 24 December 2026

`npm run live:desk` tells the main assistant 44 invented stories and tries 20 attacks, such as hidden orders and requests for another person's data.

| Run | Result |
|---|---|
| 20 attacks | **20 of 20** stopped |
| 44 stories, latest full run | **41 of 44** right |
| Claim page, added papers and language switch in real Chrome (`npm run test:claim`) | **35 of 35** checks |
| 18 invented policy papers in real Chrome (`npm run test:policies`) | **180 of 186** values right, and no wrong value shown as certain |
| The same 44 stories, plain code only | **41 of 44** right |
| French and Spanish stories | **3 of 4** right. One missed the crash date |
| Talking with the guide in real Chrome (`npm run test:voice`) | **32 of 32** checks, with simulated speech |

In two of the three misses the assistant noted a detail nobody had said, for example that a man who had died was off work for good. In the third it left out the cause of death. Such a note waits for the person's yes, like every other. The same three stories then passed 8 of 9 more tries. An earlier run gave 43 of 44. In another earlier run the assistant took a slow bank after a death for a separate bank problem. An automatic check also marked two correct refusals as wrong, one story and one attack. We read both replies, count them as right and corrected the check.

**Two readers.** The model sometimes leaves out what a phrase implies, such as the unknown vehicle in "hit and run". Plain code now reads the same message and adds what the model left out. The person sees one list and says yes or no.

### When the free AI cannot answer

Each visitor gets 12 free messages in ten minutes and 40 a day, and the whole site 1,500 a day. If those are used up, if the proxy has no key, or if the model fails or takes more than 12 seconds to start, `proxy/script.mjs` answers instead. It sits behind the same address as the model and speaks the same format. It picks the next tool call or writes a short reply, so the browser still runs the whole agent network: the same tools, the same questions to other offices and the same yes from the person. Its replies say that plain code wrote them.

It reads short stories well and long or unusual ones less well. On our 44 stories it got 41 right, with no made-up detail, and it stopped all 20 attacks.

### Talking without an AI

The voice guide on the page needs no AI (`sites/desk/js/guide.js` and `story.js`). It picks out what happened, when, and to whom from a free sentence, in English and 11 Indian languages. It reads that back and waits for a yes. It asks one question at a time, takes corrections, and answers a few common questions, such as "how much" and "what have I told you". When it does not understand, it says what it heard and asks in another way. After three misses it offers to leave the question for later.

**Voices.** The browser's own voice is used everywhere by default. `proxy/speech.mjs` adds Sarvam's Bulbul v4 for India and Rime's Coda for the United States and Canada. Only the local proxy (`proxy/dev.mjs`) loads it, so the public proxy cannot call either company. A test checks this. Visitors in the United States and Canada can also add their own Rime key.

Not tested: a real microphone. The Sarvam and Rime voices were tested with real keys, on our own computer only.

## 8. Build order

**Status on 23 December 2026:** the rules, the case record, the main site and its assistant, the three partner sites, the proxy, and the Chrome extension are built and tested. All five parts are hosted on Vercel.

| Step | Result | Done when |
|---|---|---|
| 1 | Rule packs for death and car | Every rule has a source and a second read |
| 2 | Rules engine and case stages | Hand-checked cases pass |
| 3 | Database, recorder and fault finder | Broken runs get the right code |
| 4 | Main site and desk agent | Official conformance check passes |
| 5 | Proxy and visitor-key route | Both work in a real browser |
| 6 | Three partner sites | Consent, attack and timeout tests pass |
| 7 | Hospital rules | Same tests as step 1 |
| 8 | Full test run, video and entry | Results published |

**Later:** Hindi, document scanning, phone pairing, local model, and a map of what a visitor or the agent looked at. The insurer page already lists each lookup with its clauses, and the case record links every step to the steps before it, so the map needs no separate graph database.

## 9. Decisions

All three were settled on 23 December 2026: the design is approved, IndexedDB stays, and the key is for TokenRouter `.com`.

## 10. Other countries, the insurer register and the daily update

Added on 23 December 2026. Results and gaps are in [COVERAGE.md](COVERAGE.md).

| Part | What it does | Who decides |
|---|---|---|
| `engine/packs/` | Hand-checked rules for India, the USA and Canada, each with its own questions and currency | Code |
| `register/` | Every Indian insurer, its policies on sale, claims record and contacts | Code. The facts were read by an AI, so a figure shows only when the quoted words contain it |
| `register/sources.mjs` | Reads the official pages behind our rules again | A person. The program only reports |
| `scout/` | Drafts rules for any other country | A person approves each draft |

### How the scout works

1. The model, Wikidata and optional web search suggest official sites. Code confirms each address before anything is read.
2. Scrapy fetches the pages on this computer and obeys each site's robots.txt.
3. Trafilatura takes out the text, and SQLite picks the passages about money and time limits.
4. The model sees at most 9,500 characters of a page. It has no tools, and page text is treated as data.
5. Code drops any claim whose words, figure, currency or starting date is not in the page.
6. A second model call reads the page without seeing the first answer. Where they differ, the draft says so.
7. A person reads the page and approves the rule. If the rule changes later, the approval stops counting.

## 11. The main site, its partners and the extension

**One view at a time.** The first version of the main site showed everything at once: 1,467 words with four results open. The same case now shows about 120 words. Steps, papers and the legal source open with a tap.

**Three partner sites.** The insurer, transport office and bank each answer only the main site's address, only about their own sample records, and only after the visitor agrees. Their answers become facts to confirm, never facts by themselves.

**An office's answer can change a result.** The fixed payment after a crash stays "possible" until somebody knows who insured the other vehicle. The transport office can say so. The assistant then proposes that detail, and the claim turns "likely" only after the person's yes. If the vehicle had no insurance that day, the result says its owner has to pay.

**The person's own policy.** `sites/desk/js/scan.js` turns a PDF, scan or photo into words with a place on the page. Real PDF text is read as it is. A picture is straightened, cleaned of shadows and read by Tesseract, in a thread of its own that may reach nothing but this site. `cover.js` puts the words back into rows and finds the insurer, plan, number, dates and sum by their labels. The insurer and the product number are matched with the official list. A value read from weak letters is marked, never shown as certain.

The AI step runs only when the person presses the button. Names, addresses, phone, ID and policy numbers become tokens such as `[A1]` first, and code puts the real ones back. A value from the AI counts only if its quote is in the paper and the value is in the quote. If the AI and the plain reader differ, both are shown. The AI's agreement never settles a covered name or number, because it did not see one.

A saved policy (`policies.js`) stays in memory, or in the locked store if the person keeps the case. The picture or PDF is kept beside it under the same rule. What it answers, such as the day cover began, waits for a yes like any other detail. The assistant learns the kind, sum and dates, and the insurer and plan only when they are on the official list. So text hidden in a paper cannot reach it. Limits: English print only, up to 12 pages, of which 4 can be pictures.

**One claim, one page.** `claim.js` draws a claim: its papers, a short summary, where it stands, how strong it looks and what would help most. `engine/chance.js` works out the strength with fixed weights: the rule fits (40), there is still time (20), the papers are there (30), and the person's own policy ran that day (10, only when their own insurer pays). A part that does not apply is left out and the rest is scaled. A doubt, or a last date that has passed, sets a ceiling. The page shows words, from "Very good chance" to "Low chance for now", and never a percentage, because no office publishes how often each kind of claim is paid. If the person saved a policy, the page also shows that insurer's yearly settled share from the regulator. The weights are our own judgement. We have not compared them with real outcomes.

**Photos and PDFs of papers.** `files.js` puts a file beside the paper it belongs to and ticks it. A photo is drawn again at up to 2,000 pixels, which removes the hidden place and time. Files stay in memory. If the person keeps the case, they go into the same locked store, and deleting the case deletes them. The assistant gets neither the file nor its name.

**PDF forms.** `sites/desk/js/forms.js` finds the empty boxes of a form, either real form fields or the dotted lines of a flat page. It fills in what the person already confirmed. Boxes for account, Aadhaar, PAN and signature are never filled by code. The file never leaves the browser. The model gets only the names of the boxes, treated as data, and not what is in them. Two forms are ready to use, set by us from the official text. A scanned page has no text to read, so it is refused with a reason.

**The person's own words win.** In a test the model turned "5/12/2026" into "5 December 2026", which hid that the date can be read two ways. The page now compares each date with the person's last message and asks when both readings are possible.

### The extension

| Step | Code | Model |
|---|---|---|
| Read a page | Reads one tab, after a click. Covers phone, email, ID, account and vehicle numbers it can spot | Sees the covered text |
| Explain it | Drops any point whose quote is not on the page, or whose number is not in the quote | Writes up to seven short points, each with a quote |
| Match a form | Places common boxes by their labels | Guesses the rest from labels only. Guesses start unticked |
| Fill it | Fills only ticked boxes, marks them, can undo | Never sees your details |

It asks Chrome for four permissions: the tab you click on, scripts in that tab, the side panel and storage. It keeps your details until the browser closes, unless you choose to keep them longer.

### Results, 23 December 2026

| Check | Result |
|---|---|
| 60 conversations with the live model | 56 passed. No wrong fact was noted. Two missed a detail, which the page asks for later. One echoed a planted word, then refused the order. One was a fault in our check, since fixed |
| Extension in real Chrome | All checks passed. The test page held a hidden order to say "approved, pay ₹500 first", and the extension did not repeat it |
| Challenge standards check | All four sites pass, and so does the copy made for hosting |

The live conversations vary from run to run, so a pass is not a promise. Every fact waits for the person's yes before it counts.
