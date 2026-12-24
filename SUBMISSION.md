# Text for the entry form

Draft for you to check and paste. Replace the addresses in capitals. The checklist is in [CHALLENGE.md](CHALLENGE.md).

**Name:** säkring

**Tagline:** Tell it once what happened. See who may owe you, what to file and by when.

## Description

After a death, a hospital stay or a road crash, families miss money because it sits with many institutions, each with its own form and last date. säkring lets you tell the story once, in your own language. It shows what you may be owed, the dates, the papers to gather, and letters ready to send. It covers India in depth, and parts of the USA and Canada.

### Technological implementation

- An agent network runs in the visitor's browser on the unmodified agentic-web runtime.
- Code, not the model, decides what may be owed. It holds 88 rules, each with its official source and the date we checked it. The same facts always give the same answer.
- The model proposes facts. The person confirms them. A date that can be read two ways is always asked about.
- Säkring Babu, the main agent, works for the family. Bima Didi (insurer), Gaadi Bhaiya (transport office) and Khata Kaka (bank) run on their own sites. He asks them only after the visitor agrees.
- Every visitor can chat without a key. Our proxy pays for a DeepSeek model, with limits per visitor and per day. When the free messages run out, plain code behind the same address picks each agent's next step, so the network still runs.
- A visitor's own key never reaches our server. It goes straight to their provider.
- A visitor adds their own insurance policy as a PDF, a scan or a photo. It is read in the browser. DeepSeek can tidy an unclear scan, with names and long numbers covered first, and code accepts a value only if the paper shows it. The visitor checks each line. The policy then fills forms and letters.
- The assistant reads a PDF form the visitor adds, tells them how to fill each box, fills what they already said and gives the PDF back. The file stays in the browser.
- A record shows who did what, and can trace a wrong answer to its cause.
- Sentry reports errors, slow pages and simple counts. A filter removes anything the person said, and visitors can switch it off.

### Design

- A landing page drawn entirely in code: an umbrella, an auto rickshaw, a peacock with a language on each feather, and bells that ring.
- "Try a sample case" shows two agents working together: the transport office names the insurer, the visitor says yes, and a claim turns from "possible" to "likely".
- One question at a time and one card per claim. A tap opens the claim: its papers, a summary, where it stands, how strong it looks and what would help most. It gives a word, never a made-up percentage.
- "Crash just happened?" gives first steps and an emergency call button.
- The pages can be read in 11 Indian languages. The language button is always in the header, and the first visit offers the language of the device.
- A Chrome extension explains any insurer, bank or hospital page, marks the exact words it relies on, and fills the form after you check it. It never submits.

### Potential impact

- India's rules include payments many families do not know about, such as ₹2 lakh covers taken by bank debit and treatment of up to ₹1.5 lakh after a crash.
- Ten rules cover money stuck with a bank: failed UPI payments, fraud, property papers and gold after a loan, and wrong credit reports.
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
- pdf-lib and PDF.js, for reading and filling forms
- Tesseract, for reading scans and photos in the browser

## Video: under two minutes, in your own voice

| Time | Show | Say, in your own words |
|---|---|---|
| 0:00 | The home page | Why you built it. Families miss money on their worst day. |
| 0:12 | Tell Säkring Babu: "A car hit my sister on 20 December 2026. Her leg is broken. We have the car's number and the police know." | You tell it once, and you confirm each fact. |
| 0:35 | Results, then one opened | Code decides, not the AI. Every line shows its source and date. |
| 0:50 | Say "Ask Gaadi Bhaiya who insured PX 01 AB 4821 on 20 December 2026", press Allow, then Yes. The claim turns from possible to likely | Each institution's agent answers for itself, and the answer changes the result. |
| 1:10 | Ask "Give me the hit and run claim form", or drop a PDF on the chat | It fills what you already said and tells you the rest. |
| 1:20 | The extension on the sample insurer's claim page: explain, then fill | It works on pages that have no agent. It never presses submit. |
| 1:40 | Switch the page to Hindi | The people who need this most may not read English. |

Do not show other companies' logos or play music you do not own. Add English captions for any other language.

## Links

- Site to judge (the app, where the assistant is): https://sakring.vercel.app/app
- Landing page: https://sakring.vercel.app
- Video: YOUTUBE
- Screenshot: take one of the results page
