# Text for the entry form

Draft for you to check and paste. Replace the addresses in capitals. The checklist is in [CHALLENGE.md](CHALLENGE.md).

**Name:** säkring

**Tagline:** Tell it once what happened. See who may owe you, what to file and by when.

## Description

After a death, a hospital stay or a road crash, families miss money because it sits with many institutions, each with its own form and last date. säkring lets you tell the story once, in your own language. It shows what you may be owed, the dates, the papers to gather, and letters ready to send. It covers India in depth, and parts of the USA and Canada.

### Technological implementation

- An agent network runs in the visitor's browser on the unmodified agentic-web runtime.
- Code, not the model, decides what may be owed. It holds 78 rules, each with its official source and the date we checked it. The same facts always give the same answer.
- The model proposes facts. The person confirms them. A date that can be read two ways is always asked about.
- Säkring Babu, the main agent, works for the family. Bima Didi (insurer), Gaadi Bhaiya (transport office) and Khata Kaka (bank) run on their own sites. He asks them only after the visitor agrees.
- A visitor's own key never reaches our server. The live site holds no AI key. Without one, Säkring Babu runs on plain code.
- A record shows who did what, and can trace a wrong answer to its cause.
- Sentry reports errors, slow pages and simple counts. A filter removes anything the person said, and visitors can switch it off.

### Design

- A landing page drawn entirely in code: an umbrella, an auto rickshaw, a peacock with a language on each feather, and bells that ring.
- One question at a time and one line per result. Everything else opens with a tap.
- "Crash just happened?" gives first steps and an emergency call button.
- The pages can be read in 11 Indian languages, with English one tap away.
- A Chrome extension explains any insurer, bank or hospital page, marks the exact words it relies on, and fills the form after you check it. It never submits.

### Potential impact

- India's rules include payments many families do not know about, such as ₹2 lakh covers taken by bank debit and treatment of up to ₹1.5 lakh after a crash.
- You can search 4,327 Indian policies from 64 insurers, with the policy's own words and the last day to tell the insurer.
- A scout drafts rules for other countries from official sites. A person must approve each one.

### Quality of the idea

Each institution's agent answers for itself, and one agent works for the family. That is what an open agentic web is for: the family no longer has to know whom to ask.

**Limits:** general information, not legal advice. No lawyer has checked the rules. The insurer, bank and transport office are samples with invented records. Translations are by machine.

## Community tools used

- [agentic-web runtime](https://github.com/cognizant-ai-labs/agentic-web), with its network builder and standards check
- Neuro SAN network format (HOCON)
- Sarvam Translate, for replies in the languages the model writes less well
- Sarvam Bulbul (India) and Rime Coda (United States, Canada), as natural voices when run locally
- IN22, for testing Indian languages
- Otari, as a choice for visitors who bring their own key
- DeepSeek V4.1 Flash through TokenRouter
- Scrapy and Trafilatura, for the scout
- Sentry, for error reports

## Video: under two minutes, in your own voice

| Time | Show | Say, in your own words |
|---|---|---|
| 0:00 | The home page | Why you built it. Families miss money on their worst day. |
| 0:15 | Tell Säkring Babu: "I was a passenger in a taxi that crashed on 14 December 2026. I broke my wrist. The other car was PX 01 AB 4821. I told the police." | You tell it once, and you confirm each fact. |
| 0:40 | Results, then one opened | Code decides, not the AI. Every line shows its source and date. |
| 1:00 | Say "Ask Gaadi Bhaiya who insures the other car", then press Allow | Each institution's agent answers for itself. |
| 1:20 | The extension on the sample insurer's claim page: explain, then fill | It works on pages that have no agent. It never presses submit. |
| 1:40 | Switch the page to Hindi | The people who need this most may not read English. |

Do not show other companies' logos or play music you do not own. Add English captions for any other language.

## Links

- Site to judge (the app, where the assistant is): https://sakring.vercel.app/app
- Landing page: https://sakring.vercel.app
- Video: YOUTUBE
- Screenshot: take one of the results page
