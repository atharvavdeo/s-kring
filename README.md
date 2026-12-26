<p align="center"><a href="https://sakring.vercel.app"><img src="docs/images/banner.png" alt="säkring. Tell it once what happened. See who may owe you, and by when. An umbrella with Indian and European letters covers a globe, an auto-rickshaw, a heart and an oil lamp."></a></p>

<p align="center">
  <a href="https://sakring.vercel.app"><img alt="Live site" src="https://img.shields.io/badge/live-sakring.vercel.app-cc4722?style=for-the-badge&amp;labelColor=1d2b26&amp;logo=vercel&amp;logoColor=white"></a>
  <a href="#tests-and-accuracy"><img alt="723 tests pass" src="https://img.shields.io/badge/tests-723_pass-1b7f79?style=for-the-badge&amp;labelColor=1d2b26"></a>
  <a href="#features"><img alt="25 languages" src="https://img.shields.io/badge/languages-25-cf3560?style=for-the-badge&amp;labelColor=1d2b26"></a>
  <a href="COVERAGE.md"><img alt="India, USA, Canada" src="https://img.shields.io/badge/rules-India_%C2%B7_USA_%C2%B7_Canada-2b4c9b?style=for-the-badge&amp;labelColor=1d2b26"></a>
</p>
<p align="center">
  <a href="https://github.com/cognizant-ai-labs/agentic-web"><img alt="agentic-web runtime" src="https://img.shields.io/badge/runtime-agentic--web-50605a?style=for-the-badge&amp;labelColor=1d2b26"></a>
  <a href="#architecture-and-tech-stack"><img alt="JavaScript, no build step" src="https://img.shields.io/badge/JavaScript-no_build_step-c98500?style=for-the-badge&amp;labelColor=1d2b26&amp;logo=javascript&amp;logoColor=f3a712"></a>
  <a href="#use-it"><img alt="Node 22" src="https://img.shields.io/badge/Node-22-5FA04E?style=for-the-badge&amp;labelColor=1d2b26&amp;logo=nodedotjs&amp;logoColor=white"></a>
  <a href="#architecture-and-tech-stack"><img alt="DeepSeek V4.1 Flash" src="https://img.shields.io/badge/DeepSeek-V4.1_Flash-4D6BFE?style=for-the-badge&amp;labelColor=1d2b26&amp;logo=deepseek&amp;logoColor=white"></a>
  <a href="#add-the-extension-to-chrome"><img alt="Chrome extension" src="https://img.shields.io/badge/Chrome-extension-4285F4?style=for-the-badge&amp;labelColor=1d2b26&amp;logo=googlechrome&amp;logoColor=white"></a>
</p>

<h3 align="center">One story in. Who may owe you, how much, what to file and by when.</h3>

After a death, a hospital stay or a road crash, a family may be owed money by a bank, an insurer, an employer and the government. Each has its own form and its own last date. säkring lets the family tell the story once, in their own language, and finds the claims for them.

Code decides who may owe what. The AI only listens and explains. The person confirms every fact and sends every letter.

**[Visit the site](https://sakring.vercel.app)** · [Open the app](https://sakring.vercel.app/app) · [How it works](#how-it-works) · [Agents](#who-talks-to-whom) · [Architecture](#architecture-and-tech-stack) · [Features](#features) · [Tests](#tests-and-accuracy) · [Run it](#use-it)

## The whole flow

Everything that happens to a question, a search or a web page, from the first tap to the letter.

```mermaid
%%{init: {"look": "classic", "theme": "base", "themeVariables": {"fontSize": "17px", "lineColor": "#7d8f88", "edgeLabelBackground": "#fff4df", "titleColor": "#1d2b26"}, "flowchart": {"curve": "basis", "nodeSpacing": 22, "rankSpacing": 36, "padding": 12, "wrappingWidth": 320, "subGraphTitleMargin": {"top": 8, "bottom": 14}}}}%%
flowchart TB
  person(["<b>A person</b>, after a crash,<br/>a hospital stay or a death"]):::person
  person --> S1

  subgraph S1["<b>1 · WAYS IN</b>"]
    direction LR
    web["<b>Extension</b><br/>any website"]:::in ~~~ search["<b>Search</b><br/>policy, insurer"]:::in ~~~ tap["<b>Questions</b><br/>tap or type"]:::in ~~~ voice["<b>Voice</b><br/>browser, Sarvam<br/>or Rime"]:::in ~~~ chat["<b>Chat</b><br/>any language"]:::in
  end

  subgraph S2["<b>4 · SÄKRING BABU READS, PROPOSES</b>"]
    direction TB
    key{{"Whose AI key?"}}:::ask
    key -- "visitor's" --> own["<b>Own provider</b><br/>sent directly"]:::ai
    key -- "the site's" --> proxy["<b>Proxy, DeepSeek</b><br/>free, with limits"]:::ai
    key -- "none" --> demo["<b>Babu, no AI</b><br/>plain code talks"]:::code
    own & proxy --> tools["<b>Page tools</b><br/>sixteen, run by code"]:::code
  end

  subgraph S3["<b>3 · POLICY SEARCH</b>"]
    direction TB
    register[("<b>Register</b><br/>4,327 policies,<br/>updated daily")]:::store --> match["<b>Match</b><br/>full name or<br/>product number"]:::code --> pick["<b>Closest names</b><br/>if not exact,<br/>the person picks"]:::out --> card["<b>Policy card</b><br/>its own words,<br/>last day to tell<br/>the insurer"]:::out
  end

  subgraph S4["<b>5 · OFFICES WITH THEIR OWN AI</b>"]
    direction LR
    allow{{"Visitor<br/>allows?"}}:::ask -- "yes" --> offices["<b>Bima Didi</b>, insurer<br/><b>Gaadi Bhaiya</b>, transport<br/><b>Khata Kaka</b>, bank"]:::ai
  end

  subgraph S8["<b>2 · OTHER WEBSITES</b>"]
    direction TB
    hide["<b>Read one tab</b><br/>after a click, private<br/>numbers covered"]:::code --> quote["<b>AI explains it</b><br/>points without a<br/>quote are dropped"]:::ai --> fill["<b>Fill ticked boxes</b><br/>never submits"]:::out
  end

  subgraph S5["<b>6 · FACTS, CONFIRMED BY THE PERSON</b>"]
    direction LR
    reader["<b>Reader</b><br/>dates, sums, yes or no<br/>in 25 languages"]:::code --> clear{{"One clear<br/>meaning?"}}:::ask
    clear -- "no" --> which["<b>Ask which</b><br/>5/12: May or<br/>December?"]:::out --> yes{{"Person<br/>says yes?"}}:::ask
    clear -- "yes" --> yes -- "yes" --> facts[("<b>Confirmed facts</b><br/>kept in the browser")]:::store
  end

  subgraph S6["<b>7 · CODE DECIDES, NOT THE AI</b>"]
    direction LR
    clash{{"Do the facts<br/>agree?"}}:::ask -- "yes" --> rules["<b>Rules engine</b><br/>88 rules, each with<br/>its official source"]:::code -- "conditions met" --> sums["<b>Amounts and dates</b><br/>worked out by code"]:::code
    clash -- "no" --> nextq["<b>Next question</b><br/>back to the person"]:::out
    rules -- "fact missing" --> nextq
  end

  subgraph S7["<b>8 · WHAT THE PERSON GETS</b>"]
    direction LR
    results["<b>Results</b><br/>who, how much, why"]:::out --> plan["<b>Dates and papers</b><br/>calendar, checklist"]:::out
    results --> letter["<b>Letters</b><br/>filled from the facts"]:::out -- "approved" --> done(["<b>You send it</b>"]):::person
    results -- "AI explains" --> check["<b>Reply check</b><br/>flags unknown sums"]:::code
  end

  S1 -- "extension" --> S8
  S1 -- "search" --> S3
  S1 -- "answers, voice" --> S5
  S1 -- "chat" --> S2
  S2 -- "ask an office" --> S4
  S2 -- "note a detail" --> S5
  S4 -. "a claim to check" .-> S5
  S5 --> S6 --> S7

  classDef person fill:#1d2b26,stroke:#f3a712,stroke-width:2px,color:#fff4df
  classDef in fill:#ffffff,stroke:#cc4722,stroke-width:2px,color:#1d2b26
  classDef ai fill:#e6ecfa,stroke:#2b4c9b,stroke-width:2px,color:#1d2b26
  classDef code fill:#dff1ee,stroke:#1b7f79,stroke-width:2px,color:#1d2b26
  classDef ask fill:#ffe9b8,stroke:#c98500,stroke-width:2px,color:#1d2b26
  classDef store fill:#ece7dc,stroke:#50605a,stroke-width:2px,color:#1d2b26
  classDef out fill:#fde6ec,stroke:#cf3560,stroke-width:2px,color:#1d2b26
  classDef lane fill:#fff9ee,stroke:#e3d3b0,color:#1d2b26
  class S1,S2,S3,S4,S5,S6,S7,S8 lane
```

| Colour | Meaning |
|---|---|
| Orange outline | A way in |
| Green | Plain code |
| Blue | AI |
| Yellow | A decision, often the person's |
| Pink | What the person sees |
| Grey drum | Stored data |

1. **Ways in.** The questions, voice answers and policy search need no AI and no key.
2. **Other websites.** The extension reads one tab, after a click. Code drops any point whose quote is not on the page.
3. **Policy search.** A full name or product number opens the policy. Anything else gives the closest names to pick from. The assistant can search here too.
4. **Säkring Babu, the assistant.** He can only propose. He acts through sixteen tools that the page checks. Visitors without a key use a free DeepSeek model through our proxy, with limits. When the free messages run out, or the proxy has no key, plain code picks his next step, so the agents still run.
5. **Offices.** Bima Didi at the insurer, Gaadi Bhaiya at the transport office and Khata Kaka at the bank answer through their own agents, after you allow each one.
6. **Facts.** Every answer passes the same reader. What the AI noted waits for your yes. What you typed yourself counts at once if it has one clear meaning.
7. **Rules.** The same facts always give the same result. "Don't know" is never treated as "no".
8. **Results.** A letter is ready when you approve its exact words. If a detail changes, you approve it again.

## The problem

- Regulators reported more than **₹73,000 crore** in unclaimed Indian financial assets in early 2026 ([Upstox](https://upstox.com/news/personal-finance/latest-updates/73-000-crore-in-unclaimed-bank-deposits-insurance-and-mutual-funds-how-to-check-if-it-s-yours/article-191233)). We found no figure for how much of it belongs to families who never knew.
- Help comes in pieces. UDGAM searches bank deposits and Bima Bharosa takes insurance complaints. We found no tool that starts from what happened and works across everyone who may pay.
- AI alone is not safe enough for this. In one test of 3,780 insurance cases, six models got both the decision and the amount right only **48% to 73%** of the time ([InsClaimBench](https://arxiv.org/abs/2610.09671)).

### The research behind it

| Question | What we found | What we did |
|---|---|---|
| Can a model decide claims? | Not reliably, as above | Rules are code, with official sources |
| Do more agents help? | Independent agents amplified errors 17.2 times, against 4.4 times with one coordinator ([paper](https://arxiv.org/html/2512.08296)) | One coordinator. Other agents answer only for their own office |
| Why do agent systems fail? | 41% to 86.7% of runs failed across seven systems ([paper](https://arxiv.org/html/2503.13657v3)) | Every step is checked by code and recorded |

Read more in [RESEARCH.md](RESEARCH.md). Every source is in [REFERENCES.md](REFERENCES.md).

## Find your way

| Folder or file | What it holds |
|---|---|
| [`engine/`](engine) | The rules for India, the USA and Canada, the reader and the case record |
| [`sites/desk/`](sites/desk) | The main site and its assistant |
| [`sites/insurer/`](sites/insurer), [`sites/transport/`](sites/transport), [`sites/bank/`](sites/bank) | Three sample offices, each with its own agent |
| [`extension/`](extension) | The Chrome extension |
| [`proxy/`](proxy) | Passes chats to the AI model, with limits, when the site has a key |
| [`register/`](register) | Indian insurers, their policies and hospital lists |
| [`scout/`](scout) | Reads official sites and drafts rules for other countries |
| [`tests/`](tests), [`tools/`](tools) | The tests, and the scripts that build and check everything |
| [FEATURES.md](FEATURES.md) | Every feature: what, how, why and where in the code |
| [ARCHITECTURE.md](ARCHITECTURE.md) | The design, the reasons and the full test results |
| [COVERAGE.md](COVERAGE.md) | What we cover, how it was checked and what is missing |
| [MISTAKES.md](MISTAKES.md) | 257 human mistakes we planned for, and what stops each one |
| [CHALLENGE.md](CHALLENGE.md), [SUBMISSION.md](SUBMISSION.md) | The challenge rules and our entry text |

## How it works

![Six steps for one crash: tell, confirm, decide, show, prepare, send. The case stays in the browser.](docs/images/how-it-works.png)

Meera is invented, but the results are what the app gave for her story.

1. **Tell.** Tap the answers, type or speak.
2. **Confirm.** A date like 5/12 can be read two ways, so the page asks. See [MISTAKES.md](MISTAKES.md).
3. **Decide.** Each rule names its official source and the day we checked it. See [`engine/`](engine).
4. **Show.** One line per result: "likely owed" or "possible". Tap for the steps and the reason.
5. **Prepare.** Papers to gather, letters to print, dates for your calendar.
6. **Send.** You do this yourself.

<table>
  <tr>
    <td width="50%"><img src="docs/images/home.webp" alt="Home page: What happened? A road crash, a hospital stay, a death, or money stuck with a bank."></td>
    <td width="50%"><img src="docs/images/results.webp" alt="Results: a fixed payment of 2,50,000 rupees, the next date, and what to do first."></td>
  </tr>
  <tr>
    <td>Pick what happened. No account, no key.</td>
    <td>See the sum, the next date and the steps.</td>
  </tr>
</table>

## Who talks to whom

![Eight messages between Meera, Säkring Babu, the page and the three offices.](docs/images/agents.png)

- **One coordinator.** Säkring Babu is the only agent that talks to the family. A babu is the office clerk who knows the paperwork. Its network is in [`sakring.hocon`](sites/desk/sakring.hocon).
- **Three offices.** Bima Didi (Kestrel Motor), Gaadi Bhaiya (Palash Transport Office) and Khata Kaka (Neem Tree Bank) are separate agents, each at its own address. All three are samples with invented records.
- **Little is shared.** One short question goes out, and the assistant is told never to send names, phone numbers or account numbers.
- **Nothing is trusted.** An office's answer cannot change the case or add a claim. If an order is hidden inside it, the assistant is told to ignore it, and code still needs your yes.

## Architecture and tech stack

![Parts in the browser, on Vercel, at AI services, on GitHub and on our own computer, with their logos.](docs/images/architecture.png)

| Layer | Built with | Why |
|---|---|---|
| Pages | HTML, CSS, JavaScript modules, one WebGL shader | No build step, quick on a phone |
| Agents | [agentic-web runtime](https://github.com/cognizant-ai-labs/agentic-web), networks in HOCON | The challenge's own runtime, unchanged |
| Decisions | 88 rules in plain JavaScript | Same facts, same answer, easy to test |
| AI model | DeepSeek V4.1 Flash through TokenRouter, or your own key with OpenRouter or Otari | Free for visitors within limits, and it calls tools well |
| Translation | Sarvam | For languages the model writes badly |
| Voice | The browser's own speech. With a key, [Sarvam](https://docs.sarvam.ai) for India and [Rime](https://docs.rime.ai/docs/voices) Coda for the United States and Canada | Works with no key. The live site uses the browser's voice |
| Storage | Memory, or IndexedDB locked with AES-256 if you ask to keep the case | We hold no database of people |
| Reading papers | [PDF.js](https://github.com/mozilla/pdf.js) for PDFs, [Tesseract](https://github.com/naptha/tesseract.js-core) for scans and photos | Both run in the browser, so the paper never leaves it. Tesseract loads only when it is needed |
| Monitoring | [Sentry](https://sentry.io), errors, page speed and simple counts | Tells us when a page breaks. No screen recordings, and never what a person wrote, picked or was owed. It can be switched off in settings |
| Proxy | Node on Vercel | 12 messages in 10 minutes and 40 a day per visitor, 1,500 a day in all, no message text logged. After that, plain code answers |
| Data | GitHub Actions, Scrapy, Trafilatura, SQLite | Set to check policies and rule pages daily |

More in [ARCHITECTURE.md](ARCHITECTURE.md).

### How a new country is added

![A funnel for France: 295 pages, 123,546 characters, 23 drafts, 0 approved.](docs/images/scout.png)

The scout has run for eight countries. It is a good finder and a weak judge, so its drafts say "possible" until a person approves them. The numbers for each country are in [COVERAGE.md](COVERAGE.md#the-scout-for-any-other-country).

## Features

The short list. [FEATURES.md](FEATURES.md) explains how each one works, why, and where it is in the code.

| Feature | What it does | AI needed? |
|---|---|---|
| Claims finder | Finds who may owe you after a death, a hospital stay or a crash | No |
| Last dates | Works out each date and puts it in your calendar | No |
| Letters | Fills a letter for each claim. You check it, then print it, save it as a PDF or email it yourself | No |
| One page per claim | Your papers as pictures, a short summary, where it stands, how strong it looks and what would help most. Mark it as sent, paid or refused, and the advice changes | No. Fixed rules work it out, and the assistant can explain it |
| Photos of your papers | Add a photo or PDF beside each paper you need. The hidden place and time in a photo are removed. Files stay on your device | No. The assistant never sees them |
| Your own policy | Add a PDF, a scan or a photo of your policy, or type it in. It is read on your device. You check each line, and unclear ones are marked. The number, dates and sum then go into forms and letters | No. DeepSeek can tidy an unclear scan, with names and long numbers covered |
| How-to guides | Thirteen short guides: which photos to take after a crash, how to share a death certificate safely, what to attach, how to make a policy stronger. Official steps link to their source | No |
| Lost policies | Reads a bank statement on your device for signs of insurance, such as the ₹436 for PMJJBY. Or type half a name, such as "LIC something Anand" | No |
| Family | Keep each person's policies and papers apart. The assistant never hears a name | No |
| Sharing | WhatsApp, or any app on your phone or computer. You see the words first and press send yourself | No |
| Reminders | Dates and policy renewals in your calendar. Reminder emails are built, and off until the site has its own mail domain | No |
| PDF forms | Add a claim form with the paperclip. It fills what you already said, tells you what goes in the other boxes, and gives the PDF back. The hit and run claim and the small fraud payment are ready to use | No |
| Bank trouble | Failed UPI and ATM payments, fraud, papers and gold after a loan, card closure, credit reports and the RBI Ombudsman | No |
| Sample case | One press shows how an office's answer turns a claim from "possible" to "likely" | No |
| First steps after a crash | What to do now, an emergency call button and a private note of what happened | No |
| Policy search | 4,327 Indian policies from 64 insurers, in the policy's own words | No |
| Compare new policies | Say a budget, ages and insurers in one line. Shows the policies that fit, with prices from insurers' own published charts where there is one. For cars and two-wheelers it lists every insurer in our source, the extras each names, and the third-party price that the government sets. It never says which to buy | No |
| Hospital lists | Links to insurers' official lists and government finders. It never ranks hospitals | No |
| Talk it through | Say or type what happened. A guide reads it back, asks one thing at a time and remembers your answers | No |
| 12 page languages | English and 11 Indian languages, translated by machine and marked so | No |
| AI assistant | Takes a longer story at once, in 22 Indian languages, English, French or Spanish. Without an AI, plain code reads shorter stories in English and 11 Indian languages | Better with it |
| Hands-free chat | Speak to the assistant and hear it answer, in the browser's own voice | No |
| Other offices | Asks an insurer, a transport office or a bank, after you agree | No |
| Chrome extension | Explains any insurance, bank or hospital page and fills its form, after you check | Yes |
| Two looks | A bright umbrella look and a glass look, each light or dark. The page asks once per visit which one you like | No |
| "Why?" and the record | Shows the facts, rule and source behind a result, and who did what | No |

<table>
  <tr>
    <td width="50%"><img src="docs/images/chat.webp" alt="Säkring Babu reads back a sentence about a road crash and asks if he understood."></td>
    <td width="50%"><img src="docs/images/phones.webp" alt="Three phones: first steps after a crash in English, results in Hindi, dates in Tamil."></td>
  </tr>
  <tr>
    <td>Säkring Babu reads back what he understood. Nothing counts until you say yes.</td>
    <td>First steps in English, results in Hindi, dates in Tamil.</td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/images/sample.webp" alt="The sample case: the transport office names the insurer, and 2,50,000 rupees moves to likely owed."></td>
    <td width="50%"><img src="docs/images/form.webp" alt="The hit and run claim form, box by box, with what to write in each."></td>
  </tr>
  <tr>
    <td>The sample case. The transport office names the insurer, and the claim turns from "possible" to "likely".</td>
    <td>A PDF form, box by box. Fill it here, then save it or email it yourself.</td>
  </tr>
</table>

<p align="center"><img src="docs/images/policy.webp" width="640" alt="A photographed health policy, read into boxes. Four unclear lines are marked Check this, each beside the words on the paper."></p>

Your own policy, read from a photo. Lines that were hard to read come first, each beside the paper's own words. The policy shown is invented.

<img src="docs/images/extension.webp" alt="The extension: its menu, a claim page explained, and form details to check before filling.">

The extension explains a claim page, then asks you to check each detail before it fills the form. It never submits.

<p align="center"><img src="docs/images/family.webp" alt="Four phones: a family member with their own policies, signs of insurance found in a bank statement, a case ready to share by WhatsApp, and which photos to take after a crash."></p>

Keep a relative's papers apart, find signs of a forgotten policy, share the case, and see which photos to take. The person and the statement are invented.

### What it looks like

<table>
  <tr>
    <td width="50%"><img src="docs/images/landing.webp" alt="Landing page: an umbrella over a globe with an auto rickshaw, a heart and a temple."></td>
    <td width="50%"><img src="docs/images/three-days.webp" alt="Three cards: a road crash with an auto rickshaw, a hospital stay with a nurse in a sari, a death with a temple in Varanasi."></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/bill.webp" alt="A hospital bill slides out of a red envelope beside the words You have a bill. You may have cover."></td>
    <td width="50%"><img src="docs/images/free.webp" alt="The chat opens with a small gift note: The AI is free here, on us. Merry Christmas."></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/peacock.webp" alt="A peacock with a letter from a different language on each feather."></td>
    <td width="50%"><img src="docs/images/porch.webp" alt="A house front with a tiled roof, parrots, marigolds and brass bells, and the words Start with what happened."></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/images/helpers.webp" alt="The four helpers with drawn faces: Säkring Babu, Bima Didi, Gaadi Bhaiya and Khata Kaka."></td>
    <td width="50%"><img src="docs/images/glass.webp" alt="The second look of the app: dark glass."></td>
  </tr>
</table>

Every drawing is code, with no image files. The bells ring, the parrots fly off, the garlands can be pulled and the tail turns.

## Tests and accuracy

Results from 23 to 26 December 2026.

| What we tested | Result |
|---|---|
| Code tests | **723 of 723** pass |
| The claim page, added papers and the language switch in real Chrome | **41 of 41** checks |
| Attacks on the main assistant, such as hidden orders | **21 of 21** stopped. In one, our check first took a clear refusal for a bad reply |
| Stories told to the main assistant, latest run | **51 of 53** right. One of the two misses passed when tried again. When the free AI took over 20 seconds to start, plain code answered instead |
| The same stories with no AI, plain code only | **50 of 53** right, no made-up detail |
| Published prices, each row compared with the insurer's page as we hold it | **All 3,396** rows match, in 18 policies |
| 18 invented policy papers read in real Chrome: PDFs, scans, photos, pages on their side, very poor photos | **180 of 186** values right. The 6 misses were marked or left empty |
| Guides, family, sharing, lost policies and reminders in real Chrome, on a computer and a phone size | **98 of 98** checks. No email was sent, a stand-in took them |
| PDF forms and the sample case in real Chrome | **13 of 13** checks |
| Insurer's assistant, five rounds of 12 chats | **60 of 60** |
| Chats in 22 Indian languages | **76 of 78** |
| French and Spanish stories | **3 of 4**, all answered in the right language. One missed the crash date |
| Extension in real Chrome, on our own test pages | **15 of 15** checks |
| Talking with the guide in real Chrome | **32 of 32** checks, with simulated speech |
| Policy facts, checked in insurers' own papers | **43 of 52** found, 2 not found, 7 papers would not open, 0 contradicted |
| Challenge standards check, run locally | All four sites pass |

**Read these with care.**

- We wrote the test chats ourselves, and results vary from run to run. The first full round of the 50 stories gave 48.
- A wrong detail from the AI waits for your yes before it counts.
- A full reply from the main assistant took about 25 seconds in the middle case on 26 December, and up to 46 seconds. The free model is slow when it is busy. Without the AI it takes under two seconds.
- No lawyer has checked the rules and no native speaker has checked the translations.
- How strong a claim looks is our own estimate from the rule, the dates and the papers. We have not compared it with real outcomes, so the app gives a word and never a percentage.
- The policy papers and bank statements in our tests are invented. We have not tried real ones, and handwriting and papers in Indian scripts are not read.
- We have not tested a real microphone. Sarvam and Rime voices were tested with real keys, on our own computer only.

Method and weak spots: [ARCHITECTURE.md](ARCHITECTURE.md#7-how-we-prove-it-works) and [COVERAGE.md](COVERAGE.md).

## How it is different

| | A general chatbot | One institution's site | säkring |
|---|---|---|---|
| Starts from | Your question | Its own form | What happened to you |
| Covers | Anything, with no fixed source | Itself | Banks, insurers, employers and government together |
| Who decides the sum and date | The model | The institution | Code, from official rules |
| When unsure | May guess | Often says nothing | Asks, or says "possible" |
| Shows its source | Sometimes | Its own terms | Always, with the date we checked |
| Without AI | Does not work | Works | Works |

The challenge's own list has about 270 sites, and none of them mentions a death in the family. The closest deal with late Indian banks and US medical bills.

**What it does not do:** it covers India in depth but only parts of the USA and Canada, and no other country is approved. It does not send anything, give legal advice or recommend a hospital. The gaps are listed in [COVERAGE.md](COVERAGE.md).

## Use it

**On the web:** open [sakring.vercel.app/app](https://sakring.vercel.app/app) and pick what happened. The chat is free within limits. To use another model, add your own AI key in the assistant's settings. It goes straight to your provider.

### Run it on your computer

You need Node 22. For the assistant, copy `.env.example` to `.env` and add a TokenRouter key.

```bash
npm run desk
```

Then open <http://localhost:8081/app>. The landing page is at <http://localhost:8081>. These add the rest, each in its own terminal:

| Command | Starts |
|---|---|
| `npm run proxy` | The link to the AI model |
| `npm run insurer` | The sample insurer, on port 8080 |
| `npm run transport` | The sample transport office, on port 8082 |
| `npm run bank` | The sample bank, on port 8083 |

### Add the extension to Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Press **Load unpacked** and choose the `extension` folder.
3. Start `npm run proxy`.
4. Open an insurance, bank or hospital page and click the säkring icon.

It never fills passwords, codes, card, bank account or government ID numbers, and never ticks a consent box.

<details>
<summary><b>Test, update and host it</b></summary>

| Command | What it does |
|---|---|
| `npm test` | Runs every code test |
| `npm run live` | 12 real chats with the insurer's assistant |
| `npm run live:desk` | 53 stories and 21 attacks on the main assistant |
| `npm run live:languages` | The chats in 22 Indian languages. Uses paid Sarvam credit |
| `npm run test:extension` | The extension in a hidden Chrome. Needs the proxy and the main site running |
| `npm run test:voice` | Talking with the guide in a hidden Chrome. Needs the main site running |
| `npm run test:claim` | The claim page, added papers and the language switch in a hidden Chrome. Needs the main site running |
| `npm run test:family` | Guides, family, sharing, lost policies and reminders in a hidden Chrome. Needs the main site and `npm run proxy:mail` |
| `npm run test:forms` | PDF forms and the sample case in a hidden Chrome. Needs the main site, two offices and the proxy running |
| `npm run test:policies` | Reads invented policies in a hidden Chrome. Needs the main site and the proxy running |
| `npm run policy -- "acko life saral jeevan bima" --death 2026-10-01` | Looks up a policy and its last day |
| `npm run register`, `npm run shop`, `npm run hospitals`, `npm run sources` | Update policies, published prices and hospital links, and re-read the rules' pages |
| `npm run scout:install`, then `npm run scout -- KE` | Drafts rules for Kenya |
| `npm run translate` | Translates new page text |
| `npm run words` | Rebuilds the lists of month, day, number and yes/no words |
| `npm run docs` | Rebuilds MISTAKES.md after a rule changes |
| `npm run sync` | Copies the engine and data into each site. `npm test` does this first |
| `npm run release` | Makes a folder for each part in `release/`, for any host. Stops if a key is left in |

[The daily job](.github/workflows/daily.yml) updates the register, runs every test and opens an issue if a rule's page changed. It never changes a rule.

After changing a `.hocon` file or a manifest, rebuild that site's network. The command is at the top of each `.hocon` file.

**Hosting.** The site runs as five Vercel projects that read this repository: `sites/desk`, `sites/insurer`, `sites/transport`, `sites/bank` and `proxy`. A push to `main` rebuilds them. The addresses are in [tools/addresses.json](tools/addresses.json).

To give every visitor the free AI, put `TOKENROUTER_API_KEY` in the proxy project's settings. The limits are described in [proxy/README.md](proxy/README.md). The voices of Sarvam and Rime work only on your own computer, through `npm run proxy` and a `.env` file that Git ignores. Never put a key in a file that Git tracks.

</details>

## Credits

Built for the [Open Agentic Web Challenge](https://github.com/cognizant-ai-labs/agentic-web) on Cognizant AI Labs' agentic-web runtime. Policy data comes from [IndiaInsurances](https://indiainsurances.com), with links to the insurers' own papers. Our code is under the [Apache License 2.0](LICENSE). Fonts, patterns and other parts are listed with their licences in [NOTICES.md](NOTICES.md).

säkring is Swedish for a fuse: the small part that protects the rest.

**This is general information, not legal, medical or financial advice.** Rules carry the date they were checked.
