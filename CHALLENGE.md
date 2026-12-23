# Open Agentic Web Challenge: rules and checklist

Read on 23 December 2026 from every page of [the challenge site](https://cognizant-agenticweb.devpost.com/): [rules](https://cognizant-agenticweb.devpost.com/rules), [resources](https://cognizant-agenticweb.devpost.com/resources) and [updates](https://cognizant-agenticweb.devpost.com/updates), including the FAQs of 24 November and 17 December.

**Deadline: 11 January 2027, 9:30 pm India time.** The site must stay live until at least 18 January, 5 pm Pacific. Winners are expected around 19 to 20 January.

## What we must submit

- [ ] Join the challenge on Devpost. You must be an adult in your place of residence. India is not excluded.
- [ ] A public web address that holds the agent network (`.json`), the official runtime and a page.
- [ ] A text description in English that covers all four judging points by name. A draft is in [SUBMISSION.md](SUBMISSION.md).
- [ ] A public YouTube video under two minutes. It must show the site running in a browser and **you explaining it**. The challenge home page says the video must not be AI generated, while the FAQ allows voice tools. Use your own voice to be safe.
- [ ] At least one screenshot.
- [ ] No outside logos or copyrighted music.
- [ ] A list of community tools used. This counts toward impact. The list is ready in [SUBMISSION.md](SUBMISSION.md).
- [ ] If we use Otari: the account email and one problem we met.

You may edit the entry until the deadline. Fixes to the site are allowed afterwards.

## Stage 1: pass or fail

Run this on the exact address we submit:

```bash
node conformance/check_site.mjs https://our-site/
```

All four sites pass it on this computer, with `--local-site`. Three warnings stay until the sites are hosted: no https (S2), a model address on this computer (M4), and the real model test skipped because no key was given (P1).

The most common failure is a missing `agent-manifest.json`.

## Stage 2: four equal scores

Ties are settled in this order.

| Score | What we show |
|---|---|
| Technological implementation | A rules engine with sources, a record of who did what, and tests that anyone can run |
| Design | One question at a time, one line per result, 11 Indian languages, and a browser extension that marks the words it relies on |
| Potential impact | Money that families miss after a death, a crash or a hospital stay |
| Quality of the idea | Tell it once; each institution's own agent answers for itself |

Judges read the form first, then watch the video, then open the site. Some judging may be automatic, so the form should use plain keywords.

## Rules that shape the build

| Rule | What we do |
|---|---|
| A visitor's key must never reach our server. Breaking this disqualifies us. | Our proxy refuses any request that carries a key. |
| The agent network must still run for a visitor with no key. | Our proxy pays, with limits. |
| Judges may bring keys for other providers and models. | Test one small and one large model before we submit. |
| Ask before contacting another site. | The runtime's consent card. |
| Security and resistance to injected orders matter a lot. | Private boxes the model cannot read or write, and tests with hostile text. |
| Invented data is allowed if it is labelled. | "Sample insurer" shows at the top of the page. |
| Our own partner sites are allowed. | Bank, insurer and transport office are built. Each needs its own address when hosted. |
| The work must be ours, and licences must be followed. | Keep the runtime's licence file. |
| A project that existed before the submission period needs a significant update made during it. | This project was started during the period. |
| Anything not in English needs an English translation. | The pages are in English. Add English captions if the video shows other languages. |
| Judges must be able to test for free until judging ends. | Keep the proxy funded and running until then. |
| One project can win one prize at most. | Nothing to do. |
| Winners must return their forms within 10 business days. | Watch the account email after 19 January. |

The specification has no rule about languages. We checked its repository again on 23 December 2026 and found nothing newer than commit `6d14439`.

## Suggested tools

| Tool | Needed? | Our choice |
|---|---|---|
| [agentic-web repository](https://github.com/cognizant-ai-labs/agentic-web) | Yes | Runtime copied without changes |
| Neuro SAN | No | We use its network format. We do not need its server |
| Otari | No | Offered to visitors with their own key |
| Sarvam Translate | No | Translates replies in the weaker languages. List it, and IN22, as tools we used |
| NANDA Index | No | Optional. Form text is in [NANDA.md](NANDA.md); list the site after launch |

**Prizes:** $5,000, $3,000 and $2,000, plus Otari credits and swag.

**Help:** Slack, GitHub issues and the Devpost forum. The repository also has a page where we can list our site.
