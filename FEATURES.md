# säkring: every feature, and where it lives

Each entry says what the feature does, how it works, why we built it that way, and which code holds it. A test ([`tests/features-doc.test.mjs`](tests/features-doc.test.mjs)) checks that every file named here exists and still contains the functions listed beside it.

Try it at [sakring.vercel.app/app](https://sakring.vercel.app/app). For the design as a whole, read [ARCHITECTURE.md](ARCHITECTURE.md). For what is missing, read [COVERAGE.md](COVERAGE.md).

**Contents**

1. [Three rules behind everything](#1-three-rules-behind-everything)
2. [Finding what you may be owed](#2-finding-what-you-may-be-owed)
3. [Working on a claim](#3-working-on-a-claim)
4. [How-to guides](#4-how-to-guides)
5. [Your policies](#5-your-policies)
6. [Finding lost policies](#6-finding-lost-policies)
7. [Family](#7-family)
8. [Sharing](#8-sharing)
9. [Reminders](#9-reminders)
10. [The assistant](#10-the-assistant)
11. [Voice and languages](#11-voice-and-languages)
12. [Looking things up](#12-looking-things-up)
13. [The Chrome extension](#13-the-chrome-extension)
14. [Privacy and safety](#14-privacy-and-safety)
15. [Look and feel](#15-look-and-feel)
16. [Behind the scenes](#16-behind-the-scenes)
17. [What needs a setting or is still open](#17-what-needs-a-setting-or-is-still-open)

## 1. Three rules behind everything

1. **Code decides.** Who may owe you, how much and by when comes from written rules with an official source. The AI reads and explains.
2. **You confirm.** What the AI or a paper suggests waits for your yes. Nothing is ever sent for you, except a reminder email that you asked for.
3. **Your things stay with you.** Papers, photos and names stay in your browser. The assistant never sees them.

The page and the assistant call the same functions in [`desk.js`](sites/desk/js/desk.js), so they can never disagree about your case.

## 2. Finding what you may be owed

### Tell what happened

- **What:** Pick a crash, a hospital stay, a death or a bank problem, or tell the story in your own words.
- **How:** Code reads dates, sums and yes or no in 25 languages. It asks one question at a time, the most useful first. "I don't know" is a real answer and is never treated as no.
- **Why:** People in trouble cannot fill in a long form. One question at a time also shows why each one matters.
- **Where:** [`story.js`](sites/desk/js/story.js) (`readStory`, `dateIn`), [`parse.js`](engine/parse.js) (`read`), [`engine.js`](engine/engine.js) (`nextQuestion`)

### Results, amounts and dates

- **What:** Each claim is "likely owed", "possible" or ruled out, with who pays, how much and the last date.
- **How:** 88 rules run over your confirmed facts. The same facts always give the same result. If two facts clash, the page asks which one is right.
- **Why:** In a published test, AI models got both the decision and the sum right only 48% to 73% of the time. A missed date can end a claim.
- **Where:** [`engine.js`](engine/engine.js) (`runRules`), [`amounts.js`](engine/amounts.js), [`dates.js`](engine/dates.js), [`checks.js`](engine/checks.js), rules in [`engine/packs`](engine/packs)

### "Why?" and the record

- **What:** Every result shows the facts, the rule, the source and the day we checked it. A record lists who did what.
- **How:** Each step is saved with a fingerprint of the step before it, so a later change shows.
- **Why:** You can show the source to a clerk who says no.
- **Where:** [`desk.js`](sites/desk/js/desk.js) (`why`), [`recorder.js`](engine/recorder.js), [`faults.js`](engine/faults.js) (`findFault`)

### First steps after a crash

- **What:** What to do right now, a call button for 112, and a private note of what happened. Works without the internet once the page has loaded before.
- **Why:** In the first hour, safety comes before money.
- **Where:** [`now.js`](sites/desk/js/now.js), [`sw.js`](sites/desk/sw.js)

### Sample case

- **What:** One press fills in an invented case, so you can see how an office's answer turns "possible" into "likely".
- **Where:** [`tools/sample-case.mjs`](tools/sample-case.mjs) draws its papers, [`page.js`](sites/desk/js/page.js) runs it

## 3. Working on a claim

### One page per claim

- **What:** The papers as pictures, a short summary, where the claim stands and what would help most.
- **How:** You mark it as sent, paid or refused, and the advice changes. If an office is late or refuses, the page says who to write to next.
- **Why:** This is what a person wants to know when they open a case: what do I have, where does it stand, what do I do next.
- **Where:** [`claim.js`](sites/desk/js/claim.js) (class `Claim`), [`desk.js`](sites/desk/js/desk.js) (`status`, `escalate`)

### How strong it looks

- **What:** A dial with a word, such as "Good chance", and the two or three things that would raise it.
- **How:** Fixed arithmetic over the rule, the dates, the papers you have and your policy.
- **Why:** It is our own estimate and we have not compared it with real outcomes. So the app gives a word and never a percentage.
- **Where:** [`chance.js`](engine/chance.js) (`chance`)

### Papers as photos

- **What:** Add a photo or PDF beside each paper you need.
- **How:** Pictures are redrawn, which removes the hidden place and time. If one looks dark or blurred, the page tells you at once.
- **Why:** An office cannot use a paper it cannot read, and it does not need to know where you took the photo.
- **Where:** [`files.js`](sites/desk/js/files.js) (class `Files`, `looksOf`)

### Letters

- **What:** A ready letter for each claim, filled from your facts. Print it, save it as a PDF or email it yourself.
- **How:** You approve the exact words. If a fact changes later, the approval is cancelled.
- **Where:** [`desk.js`](sites/desk/js/desk.js) (`letter`, `approved`)

### PDF forms

- **What:** Add an office's form. The page fills what you already said, tells you what goes in the other boxes, and gives the PDF back. The hit and run claim and the small fraud payment are ready to use.
- **How:** It reads real form boxes, and also finds dotted lines on forms that have none.
- **Why:** The form is often the hardest part. It stays in your browser, and the assistant hears only the names of the boxes.
- **Where:** [`forms.js`](sites/desk/js/forms.js) (`readForm`, `fillForm`), [`papers.js`](sites/desk/js/papers.js) (class `Papers`)

### Dates and the checklist

- **What:** All dates in order, and one list of papers for all your claims.
- **Why:** Many offices ask for the same paper, so you can see once how many copies to get.
- **Where:** [`desk.js`](sites/desk/js/desk.js) (`dates`, `papers`)

## 4. How-to guides

- **What:** Thirteen short guides:

  | Guide | Answers |
  |---|---|
  | Photos after a crash | Which eight pictures to take, with a place to add each one |
  | How to photograph a paper | Light, corners, both sides |
  | Death certificate | How many copies, how to share it safely, what to write on each copy |
  | Post-mortem and police papers | Who gives them, and what to do when they are late |
  | Police report | What to ask for and what to check |
  | Hospital papers and bills | What to collect before you leave |
  | Identity papers | Which copy to give, and hiding Aadhaar digits |
  | Bank details | Passbook page or cancelled cheque |
  | Proof of relationship | Which papers show both names |
  | Legal heir papers | When you may not need one |
  | Garage estimate | What to do before repairs start |
  | Make a policy stronger | What to do before anything happens |
  | Before you send a claim | The last check |

- **Where you find them:** "How?" beside each paper on a claim, "Which photos to take" on the crash page, "How to" under Look up, or just ask Säkring Babu.
- **How:** The words are fixed and translated. A step marked "Official" links to its source, such as the insurance regulator's site for policyholders. Every other step is marked as practical advice.
- **Why:** A valid claim can fail on a bad photo or a missing stamp. We keep advice apart from rules, so nobody takes a tip for the law. The regulator's motor page, for example, does not mention photos, so our photo steps are marked as advice.
- **Where:** [`guides.js`](sites/desk/js/guides.js) (`GUIDES`, `SHOTS`, `guideAbout`), [`help.js`](sites/desk/js/help.js) (class `Help`)

## 5. Your policies

### Add your own policy

- **What:** Add a PDF, a scan or a photo, or type it in. The number, dates, sum and nominee then go into forms and letters.
- **How:** It is read on your device. You check every line, and unclear ones come first, beside the paper's own words. DeepSeek can tidy a poor scan if you ask. Names and long numbers are covered before anything is sent.
- **Why:** A wrong digit in a policy number stops a claim. In our tests, 180 of 186 values were read right, and none of the 6 misses was shown as certain.
- **Where:** [`scan.js`](sites/desk/js/scan.js) (`readFile`), [`cover.js`](sites/desk/js/cover.js) (`readPolicy`, `hide`, `checkPolicy`), [`policies.js`](sites/desk/js/policies.js) (class `Policies`)

### Make it stronger

- **What:** Each saved policy has a dial and a short list. For example: no nominee saved, ends soon, covers other people but not your own car, nobody in the family knows about it.
- **How:** Code looks at what you saved. It never guesses what the paper says.
- **Why:** The best time to fix a policy is before you need it.
- **Where:** [`guides.js`](sites/desk/js/guides.js) (`checkup`), [`policies.js`](sites/desk/js/policies.js) (`ready`)

## 6. Finding lost policies

Open **Find lost policies** on the front page, or **Look up**, then **Lost policies and money**. India only.

### Search a bank statement

- **What:** Add a statement as a PDF or photo. The page lists signs of insurance, pension and loan payments, with the line it found.
- **How:** Plain code looks for a dated line with a sum and a known name. ₹436 points to the PMJJBY life cover and ₹20 with its name to the PMSBY accident cover. It also knows LIC and the other insurers in our register, NPS, provident fund, post office savings and lockers. For the two government covers it checks if the payment was for the year that matters. Locked PDFs ask for their password.
- **Why:** Families often do not know that a policy exists, but the bank account does. A statement is very private, so it is read on the device, not kept, and never shown to the assistant.
- **Limits:** It says "not certain" when only the sum fits. Our tests use invented statements. Real ones differ from bank to bank.
- **Where:** [`lost.js`](sites/desk/js/lost.js) (`readStatement`, `inYear`), [`find.js`](sites/desk/js/find.js) (`statement`)

### Half a name is enough

- **What:** Type what you remember, such as "LIC something Anand", in English or an Indian script. Or add a photo of an old receipt.
- **How:** It compares sounds as well as spelling, in 64 insurers and 4,327 policies.
- **Why:** The register needs a name, and people remember a piece of one. Results are shown as guesses, and you pick.
- **Where:** [`lost.js`](sites/desk/js/lost.js) (`guess`, `signsIn`), [`find.js`](sites/desk/js/find.js) (`remember`, `receipt`)

### Where else to look

- **What:** Ten places to tick off: the employer, loan papers, tax papers, cards, the post office, the phone, the cupboard and official searches for unclaimed money.
- **Where:** [`guides.js`](sites/desk/js/guides.js) (`LOOK`)

## 7. Family

- **What:** Add up to 12 people under **My case**. Each has their own policies and papers. You can say that a case is about one of them.
- **How:** Pick a person and the page shows only their things. When a case is about someone, their life and accident policies count for it and other people's do not. Removing a person removes their policies and papers.
- **Why:** One person in a family usually does all the paperwork. Keeping policies apart stops a claim on the wrong one.
- **Privacy:** The assistant hears "mother", never her name. The page reminds you to ask the person first.
- **Where:** [`family.js`](sites/desk/js/family.js) (class `Family`), [`desk.js`](sites/desk/js/desk.js) (`savePerson`, `dropPerson`, `setAbout`)

## 8. Sharing

- **What:** Share the whole case, one claim, a policy, a paper or a guide. WhatsApp has its own button. **Other apps** opens the phone's or computer's own share sheet, with every app you have. There are also Email, Copy and Save the file.
- **How:** You see the words first and can change them. The page opens the app, and you press send there.
- **Why:** Families decide things in a WhatsApp group. We use the device's own sheet, so we need no access to your contacts or apps.
- **Limits:** A web page can give WhatsApp only words. To send a file, use Other apps, or save it and attach it. Some computers have no share sheet, and there we show Telegram instead.
- **Where:** [`share.js`](sites/desk/js/share.js) (class `Share`), [`desk.js`](sites/desk/js/desk.js) (`shareText`)

## 9. Reminders

### In your calendar

- **What:** One file with all your dates and the day each policy ends. Each has an alarm three days before.
- **Why:** It needs no account, no address and no server.
- **Where:** [`desk.js`](sites/desk/js/desk.js) (`calendar`, `renewals`)

### By email

- **What:** Emails about four things:

  | When | What the email says |
  |---|---|
  | 7 days before, 1 day before and on the day | A last date is coming up, or a policy ends |
  | On the day | An office should have answered by now |
  | Once a week, four times at most | How many papers are still missing |
  | When our register shows a change | The insurer's public paper for your policy has changed, so compare it with your own |

- **How:**
  1. You give an address and switch on the permission.
  2. You get one email with a link. Nothing is stored before you press it.
  3. Once a day our server sends what is due through [Resend](https://resend.com).
  4. After the last reminder, your address is deleted. Every reminder except the last also has a link that deletes everything at once.
- **What leaves your device:** the address, the days, the kind of each reminder, public product numbers, how many papers are missing, and the language. Never a name, an office, an amount or what happened. The emails say this too: "The app does not know your case."
- **Why no database:** The plan is encrypted and kept as a note on the Resend contact. Only our server can read it. One service holds the address, and there is nothing else to leak.
- **Against abuse:** two confirmation emails a day for one address, five for one visitor, 50 in all. The daily run needs a secret word.
- **Status:** Built, and tested against a stand-in and Resend's own test address. It is off until the settings in [part 17](#17-what-needs-a-setting-or-is-still-open) are there. Until then the page offers the calendar.
- **Where:** in the page [`remind.js`](sites/desk/js/remind.js) (class `Reminder`), [`reminders.html`](sites/desk/reminders.html) and [`reminders.js`](sites/desk/js/reminders.js). On the server [`remind.mjs`](proxy/remind.mjs) (`createReminders`, `readPlan`, `due`, `sealer`), [`mail-words.mjs`](proxy/mail-words.mjs) and [`mail-stub.mjs`](proxy/mail-stub.mjs). The daily clock is set in [`make-hosting.mjs`](tools/make-hosting.mjs)

## 10. The assistant

### Säkring Babu

- **What:** Tell him a long story at once, ask what a result means, or ask him to open something.
- **How:** He acts only through sixteen page tools. Each one is code that checks its input:

  | He can | Tool |
  |---|---|
  | Read the case, note details, change country | `get_case`, `note_details`, `choose_country` |
  | Explain a result, show a checklist | `explain_result`, `show_checklist` |
  | Look up a policy or hospital list | `find_policy`, `open_policy`, `find_hospital_lists` |
  | Compare new policies | `compare_new_policies` |
  | Open a form, a letter or a PDF | `open_form`, `open_letter`, `make_pdf` |
  | Open the box for your own policy | `add_policy` |
  | Show a how-to guide | `show_guide` |
  | Search for a lost policy | `find_lost_policy` |
  | Open the family, sharing or reminder window | `open_box` |

- **Why:** An AI that can only propose cannot do much harm. Hidden orders in a web page or an office's answer still need your yes.
- **Where:** [`site-actions.js`](sites/desk/site-actions.js), [`hands.js`](sites/desk/js/hands.js) (`hands`), [`sakring.hocon`](sites/desk/sakring.hocon)

### Free for every visitor, and it never goes silent

- **What:** The AI is free, within limits: 12 messages in 10 minutes, 40 a day for each visitor, 1,500 a day in all. A small note shows what is left. You can use your own key, which goes straight to your provider.
- **How:** Our proxy holds the key. If the limit is reached or the model is slow, plain code picks the next step in the same format. The same tools, checks and offices keep working.
- **Why:** Someone in trouble should not meet an error message. The limits protect the key.
- **Where:** [`handler.mjs`](proxy/handler.mjs) (`createHandler`), [`script.mjs`](proxy/script.mjs) (`nextStep`), [`gift.js`](sites/desk/js/gift.js)

### Talk with no network

- **What:** The chat also works with no server at all, as a guided talk.
- **Where:** [`guide.js`](sites/desk/js/guide.js) (class `Guide`), [`demo.js`](sites/desk/js/demo.js)

### Other offices

- **What:** With your permission, Babu asks Bima Didi (an insurer), Gaadi Bhaiya (a transport office) or Khata Kaka (a bank). All three are samples with invented records.
- **How:** Each has its own site and its own agent, as the challenge's standard describes. One short question goes out. The answer cannot change your case until you say yes.
- **Where:** [`sites/insurer`](sites/insurer), [`sites/transport`](sites/transport), [`sites/bank`](sites/bank)

## 11. Voice and languages

### Speak and listen

- **What:** Speak to the assistant and hear it answer.
- **How:** The live site uses the browser's own voice. On our own computer, Sarvam can speak for India and Rime for the United States and Canada.
- **Why:** The browser's voice needs no key and costs nothing.
- **Where:** [`voice.js`](sites/desk/js/voice.js) (class `Voice`), [`speech.mjs`](proxy/speech.mjs)

### Twelve page languages

- **What:** English and 11 Indian languages. The button in the header shows the current one.
- **How:** Every sentence is translated ahead of time and saved. Numbers and dates are put back by code, so a translation cannot change a sum.
- **Limits:** Translated by machine and marked so. No native speaker has checked them.
- **Where:** [`languages.js`](sites/desk/js/languages.js) (class `PageLanguage`), [`translate-page.mjs`](tools/translate-page.mjs), [`page-strings.mjs`](tools/page-strings.mjs)

### Chat in more languages

- **What:** 22 Indian languages, English, French and Spanish.
- **Where:** [`language.mjs`](proxy/language.mjs), [`translate.mjs`](proxy/translate.mjs)

## 12. Looking things up

### Policies

- **What:** 4,327 Indian policies from 64 insurers, with waiting periods, limits and the last day to tell the insurer, in the policy's own words.
- **How:** The facts were read from policy papers by an AI at the source, IndiaInsurances. A fact without support in the text is marked or hidden. A daily job looks for changes.
- **Where:** [`lookup.mjs`](register/lookup.mjs), [`trust.mjs`](register/trust.mjs), [`update.mjs`](register/update.mjs)

### Compare new policies

- **What:** Say what you want in one line, such as "my budget is 12k, I am 34, only Tata AIG and Acko". You get the policies that fit, with waiting periods, your share of a bill and the price if the insurer publishes one. India only.
- **How:** Plain code reads the ages, budget, cover and insurers from your words. Prices are read from the premium charts in insurers' own papers, and each links to its page. A chart that is damaged, or that is for a family, a top-up or two years, is left out. A daily job reads the charts again, a part at a time.
- **Why:** Lists that rank policies are often paid for. This one shows its order and never says which to buy.
- **Cars and two-wheelers:** One line for each insurer, 23 for cars and 22 for two-wheelers, with its extras, cashless repair, what you pay first and when it pays. Say the engine size to see the third-party price, which the government sets and which is the same everywhere. Say an extra, such as zero depreciation, and insurers whose papers name it come first.
- **Other kinds:** Term life, accident, critical illness, travel, home, top-up and daily hospital cash. Seven accident and hospital cash policies publish a price table that we link to and do not read, because each has its own shape.
- **Limits:** No insurer in our source publishes a price for damage to your own car: it depends on the model, age and city. Shriram and Kshema have no private car policy in that source, so the page says to ask them. For health, few insurers publish a chart, so most policies say "Price not published". Acko publishes none that we found. Prices are before discounts and extras, and the insurer's quote decides.
- **Where:** [`shop.js`](sites/desk/js/shop.js) (`readShop`, `priceFor`, `setPrice`, `shop`), [`register/shop.mjs`](register/shop.mjs)

### Hospitals

- **What:** Links to each insurer's own hospital list and to government finders, and what to ask the hospital.
- **Why:** Insurers change these lists, so we link to theirs and never copy them. We never rank hospitals.
- **Where:** [`hospitals.mjs`](register/hospitals.mjs)

## 13. The Chrome extension

- **What:** Explains any insurance, bank or hospital page and fills its form.
- **How:** It reads one tab, only after you click. Private numbers are covered first. A point whose quote is not on the page is dropped. You tick what to fill, and it never submits.
- **Why:** People meet these forms on other sites, not on ours.
- **Where:** [`panel.js`](extension/panel.js), [`read.js`](extension/lib/read.js), [`in-page.js`](extension/lib/in-page.js)

## 14. Privacy and safety

| What | How | Where |
|---|---|---|
| Nothing is kept unless you ask | The case lives in memory. If you switch on keeping, it is locked with AES-256 in your browser | [`store.js`](sites/desk/js/store.js) |
| The assistant never sees names or files | It gets a short state with no names, policy numbers or file contents | [`desk.js`](sites/desk/js/desk.js) (`state`, `coverBrief`) |
| Keys stay on the server | They are never in a page, and the release tool stops if it finds one | [`handler.mjs`](proxy/handler.mjs), [`release.mjs`](tools/release.mjs) |
| Strict page headers | Only our own scripts run | [`headers.mjs`](tools/headers.mjs) |
| Monitoring without content | Sentry gets errors, speed and counts, never what you wrote or are owed. You can switch it off | [`watch.js`](sites/desk/js/watch.js) |
| Links in emails | The pass is after the `#`, which browsers do not send to a server, and it leaves the address bar at once | [`reminders.js`](sites/desk/js/reminders.js) |

## 15. Look and feel

- **What:** Two looks, a bright umbrella and dark or light glass. Drawn helpers, an auto-rickshaw, a temple in Varanasi, a hospital bill in a red envelope. Everything moves less if your device asks for less motion.
- **How:** Drawings are code. The glass look is one small WebGL shader.
- **Where:** [`umbrella.js`](sites/desk/js/umbrella.js), [`glass.js`](sites/desk/js/glass.js), [`look.js`](sites/desk/js/look.js), [`feel.js`](sites/desk/js/feel.js)

## 16. Behind the scenes

| What | Why | Where |
|---|---|---|
| Daily job | Updates the register, re-reads the pages behind the rules, runs the tests. It never changes a rule | [`daily.yml`](.github/workflows/daily.yml), [`sources.mjs`](register/sources.mjs) |
| Scout | Reads official sites of a new country and drafts rules. A person must approve them | [`scout`](scout) |
| Mistakes we planned for | 257 human mistakes, each with what stops it and a test | [MISTAKES.md](MISTAKES.md) |
| Tests | Code tests, real Chrome, and real chats including attacks | [`tests`](tests), [`live-desk.mjs`](tools/live-desk.mjs), [`test-family.mjs`](tools/test-family.mjs) |

## 17. What needs a setting or is still open

**To switch on reminder emails**, the owner of the site needs:

1. A domain of their own, added and verified in Resend. An address at `vercel.app` cannot be used.
2. Four settings on the `sakring-proxy` project at Vercel, then a new deployment:

   | Name | What it is |
   |---|---|
   | `RESEND_API_KEY` | A Resend key with full access, because the service also stores and deletes contacts |
   | `REMIND_FROM` | The sender, such as `säkring <reminders@your-domain>` |
   | `REMIND_SECRET` | At least 32 random characters. Changing it later makes old links and plans unreadable |
   | `CRON_SECRET` | At least 16 random characters. Vercel sends it with the daily run |

To try the emails on your own computer without sending any, run `npm run proxy:mail` and open <http://localhost:8790/mail-stub>.

**Not proven yet:**

- Reminder emails to a real inbox, and the daily run on Vercel. Storing, listing, deleting and sending were tried on the real Resend on 25 December 2026, with its test address
- Real bank statements and real policy papers. Ours are invented
- Handwriting, and papers in Indian scripts
- A real microphone
- The rules, checked by a lawyer, and the translations, checked by native speakers
