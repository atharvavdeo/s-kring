# Text for the entry form

Ready to paste, once you have checked it. Only `YOUTUBE` is still to fill in. The checklist is in [CHALLENGE.md](CHALLENGE.md).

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
- When another office answers, code reads the answer and puts it on the page as a question. It changes the result only after the person says yes.
- A record shows who did what, and can trace a wrong answer to its cause.
- Sentry reports errors, slow pages and simple counts. A filter removes anything the person said, and visitors can switch it off.

### Design

- A landing page drawn entirely in code: an umbrella, an auto rickshaw, a peacock with a language on each feather, and bells that ring.
- "Try a sample case" shows two agents working together: the transport office names the insurer, the visitor says yes, and a claim turns from "possible" to "likely".
- One question at a time and one card per claim. A tap opens the claim: its papers, a summary, where it stands, how strong it looks and what would help most. It gives a word, never a made-up percentage.
- Thirteen short guides, such as which eight photos to take after a crash. Advice is kept apart from rules.
- Add family members, so that each person's policies and papers stay apart. Share a claim, a guide or the whole case by WhatsApp or any other app on the device.
- All dates go into the phone's calendar with one press, without an account.
- "Crash just happened?" gives first steps and an emergency call button.
- The pages can be read in 11 Indian languages. The language button is always in the header, and the first visit offers the language of the device.
- A Chrome extension explains any insurer, bank or hospital page, marks the exact words it relies on, and fills the form after you check it. It never submits.

### Potential impact

- India's rules include payments many families do not know about, such as ₹2 lakh covers taken by bank debit and treatment of up to ₹1.5 lakh after a crash.
- Ten rules cover money stuck with a bank: failed UPI payments, fraud, property papers and gold after a loan, and wrong credit reports.
- A finder for lost policies looks for insurance payments in a bank statement, on the device, and shows the free official searches.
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

**Before you record**

1. In Chrome, open `chrome://extensions`, switch on Developer mode, press **Load unpacked** and choose the folder `release/extension`. It works with the live site. The `extension` folder needs a local server.
2. In the extension, press **My details** and add: a name, a phone number, an email, the date 20 December 2026, a place and one line about what happened. Invent all of them.
3. Open the app in a new window at 100% zoom. Close other tabs, and hide bookmarks and other companies' logos.
4. The free AI takes 10 to 35 seconds for a reply, and one visitor gets 12 messages in 10 minutes and 40 a day. Record everything, then cut the waits. Practise with **Try a sample case**, not with the chat.

| Time | Show | Say, in your own words |
|---|---|---|
| 0:00 | The home page | Why you built it. Families miss money on their worst day. |
| 0:12 | Open the app, press **Ask**, and type: "A car hit my sister on 20 December 2026. Her leg is broken. We have the car's number and the police know." Press **Yes, all correct** | You tell it once, and you confirm each fact. |
| 0:32 | **Results**. Point at the next date and at "Fixed payment, whoever was at fault", which says "Some chance" | Code decides, not the AI. |
| 0:42 | Type "Ask Gaadi Bhaiya who insured PX 01 AB 4821 on 20 December 2026" and press **Allow**. When "Are these right?" appears on the page, press **Yes, all right**. The top now shows ₹2,50,000, and the claim says "Good chance" | Each office's agent answers for itself, on its own site. The answer changes the result only when you say yes. |
| 1:05 | Open "Fixed payment, whoever was at fault": the papers, and what would improve the chances. Go back, open "Copies of your accident papers" and press **Write the letter** | It tells you what to gather, and writes the letter. You send it. |
| 1:22 | https://sakring-insurer.vercel.app with the extension: **Explain this page**, then fill the claim form | It works on pages that have no agent of their own. It never presses submit. |
| 1:42 | Back in the app, switch the language to Hindi | The people who need this most may not read English. |
| 1:52 | The home page again, with the address | One line to close. Stop before 2:00. |

If a reply says "The free AI was too slow this time, so plain code wrote this", that is the backup working. Keep it, or ask again.

Do not play music you do not own. Add English captions for any other language.

## Pictures to upload, in this order

All are 2880 × 1920 or 3000 × 2000, taken from the live site. The people, cars and offices in them are invented.

| File | Caption |
|---|---|
| [1-home.png](docs/images/entry/1-home.png) | Tell it once what happened. See who may owe you. |
| [4-results.png](docs/images/entry/4-results.png) | What may be owed, the next date and how strong each claim looks |
| [2-you-confirm.png](docs/images/entry/2-you-confirm.png) | The AI proposes facts. The person confirms them. |
| [3-office-answers.png](docs/images/entry/3-office-answers.png) | The transport office's agent answers, and the page asks before it counts |
| [5-one-claim.png](docs/images/entry/5-one-claim.png) | One claim: estimate, status, papers and what would help |
| [6-letter.png](docs/images/entry/6-letter.png) | A letter ready to check and send |
| [7-extension.png](docs/images/entry/7-extension.png) | The extension explains an insurer's page and fills its form. It never submits. The page and the panel are two captures placed side by side. |
| [8-hindi.png](docs/images/entry/8-hindi.png) | The same case in Hindi, one of 11 Indian languages |

## Links

- Site to judge (the app, where the assistant is): https://sakring.vercel.app/app
- Landing page: https://sakring.vercel.app
- Video: YOUTUBE
- Code: https://github.com/atharvavdeo/s-kring
- Cover picture: [devpost-thumbnail.png](docs/images/devpost-thumbnail.png)
