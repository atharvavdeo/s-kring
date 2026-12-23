# What we cover, how it was checked, and what is missing

Checked on 23 December 2026. No lawyer has read any rule.

## Rules a person can rely on today

We read the official text for each rule by hand and saved the words it rests on. Code works out who may pay, how much and by when. The AI model only asks and explains.

| Country | Rules | Covers | Missing |
|---|---|---|---|
| India | 60 | Fixed payment without proving fault, copies of police papers, bank, locker, life cover, provident fund and its insurance, family pension, gratuity, ESIC, work accidents, NPS, Atal Pension Yojana, post office savings, shares and funds, National Family Benefit, widow's pension, PM-JAY, crash, hospital, insurer complaints, failed bank payments, bank fraud, property papers and gold after a loan, card closure, credit reports, the RBI Ombudsman | Family pension of government employees, state schemes, exact pension amounts, damage to other property in a crash |
| USA | 17 | Social Security, veterans, health cover after a job, surprise and disputed bills, appeals, charity care, family leave, crime victims, New York car cover | Car cover in the other 49 states, workers' compensation, state benefits, Social Security disability |
| Canada | 11 | CPP death, survivor, children's and disability benefits, EI sickness and caregiving, lost life policies, complaints, British Columbia crashes | Quebec, Ontario car cover, other provinces, unclaimed bank balances |

Where a rule is missing, the result says so and gives no amount or date.

Some Indian rules say "possible" on purpose. The Social Security Code changed provident fund, pension and ESIC rules in 2026, and we did not read the older schemes for earlier deaths. We could not open the pension regulator's own NPS pages, so that rule rests on a government press release. The family benefit and widow's pension depend on state lists that we cannot see.

## The site in other languages

The main site and the extension can show 11 Indian languages: Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Odia, Malayalam and Punjabi. A machine translated 1,955 lines, code checked that no number or date moved, and a second reading looked for changed meaning. Lines that failed stay in English, about 1 in 100. No native speaker has read them, and the page says so. Letters stay in English.

## The browser extension

It works on any web page in Chrome: it explains the page, answers a question about it, and fills a form with your details. We tested it in real Chrome on our own test pages, not on live insurer sites, whose forms vary. It cannot read PDF files. It is not in the Chrome Web Store.

## Indian insurers and their policies

The register holds 4,327 policies from 64 insurers: 2,724 from general insurers, 1,480 from life insurers and 123 from health insurers. We read the papers of the 2,784 personal policies in detail and took 52,620 facts from them. Group policies are only listed. The list comes from an open register, credited on the page and in the data.

### Hospitals

We link to the official hospital list of 20 of the 35 insurers that sell health cover. For the others we link to the insurer's website, and one old insurer has none. We also link to the government finders for PM-JAY and ESIC. We do not rank or recommend hospitals: no open data on quality covers them all, and a wrong hint could cost someone their health or their claim.

### Can you trust what it says?

An AI read these facts from the policy papers, mostly once. We do three things about that:

- Every fact shows the words it came from, the page, and how it was read.
- A figure that is not in the quoted words is hidden, and the quote is shown instead. That happens for about 17% of the facts.
- A last day is worked out only when the policy gives one clear limit for the whole policy. That is so for 553 of the 1,995 policies that mention a time limit for telling the insurer. Otherwise we show the words and say "tell them today".

We also took 52 facts at random from 26 insurers and looked for them in the insurers' own PDF files. The sample came from the first 1,000 policies read.

| Result | Facts |
|---|---|
| Found in the insurer's paper | 43 |
| Not found in the papers we could open | 2 |
| Paper would not open | 7 |
| Contradicted by the paper | 0 |

One of the two was a real trap: a 30-day limit that belongs to an add-on, listed as if it covered the whole policy. We now refuse to work out a date in that case, and a test holds it.

The claims record is a yearly average. It does not say how one claim will go.

## The daily update

`.github/workflows/daily.yml` runs at 02:10 India time once the project is on GitHub. It uses no key and no AI model.

1. It lists every policy on sale and records what is new, withdrawn or back.
2. It reads every new policy, and 300 older ones in turn, so each is read again about every 10 days.
3. It checks each insurer's link to its hospital list.
4. It reads the official pages behind our rules again and compares the words and figures.
5. It runs every test, then saves the new data.
6. If a rule's page changed, it opens an issue. It never changes a rule.

If fewer than 90% of policies come back, it changes nothing. Withdrawn policies are kept, because people still hold them.

Of 48 official pages, a program can read 37. The other 11 need a person: seven are on Canada.ca, which does not answer our crawler, and four are Indian papers.

## The scout, for any other country

The scout looks for official sites, reads them on this computer, and sends the model only the passages that matter. Two separate readings must agree. Everything it writes is a draft that says "possible", never "likely", until a person approves it.

| Country | Drafts | Pages read here | Characters read here | Characters sent to the model |
|---|---|---|---|---|
| France | 23 | 295 | 1.11 million | 123,546 |
| India | 19 | 288 | 3.39 million | 106,204 |
| United Kingdom | 16 | 350 | 1.42 million | 103,668 |
| USA | 16 | 290 | 0.90 million | 105,710 |
| Kenya | 15 | 294 | 1.53 million | 83,949 |
| New Zealand | 8 | 348 | 1.34 million | 96,201 |
| South Africa | 8 | 164 | 3.48 million | 119,298 |
| Canada | 0 | 55 | 0.21 million | 30,740 |

It is a good finder and a weak judge. In the USA it found the same $255 and $1,760.53 as our hand-checked rules, but missed most time limits and most rules outside veterans' benefits. In India it found pension and ESIC payments we had missed. In Canada it found nothing, because the main site does not answer it. South Africa's drafts are from an earlier run: several sites were down on the last one.

Forum questions are only listed in the scout's report. Nothing from them becomes a rule. Web search can suggest more official pages, but it is off because it needs a Tavily key.

## Sites we cannot read by program

These refuse or do not answer, and we do not work around that: ssa.gov, dol.gov, medicaid.gov, content.naic.org, irdai.gov.in, policyholder.gov.in, laws-lois.justice.gc.ca, ontario.ca, fsrao.ca and canlii.org.
