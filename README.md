# säkring

Tell it once what happened. It finds who may owe you, what to file and by when.

Code decides who may owe you, how much and by when. The AI model listens and explains. You confirm every fact, and nothing is sent until you approve it.

## What is here

| Folder or file | What it holds |
|---|---|
| `engine/` | Rules for a death, a crash and a hospital stay in India, the USA and Canada, and the case record |
| `register/` | Indian insurers and their policies, updated daily |
| `scout/` | Reads official sites in any country and drafts rules for a person to approve |
| [COVERAGE.md](COVERAGE.md) | What we cover, how it was checked, and what is missing |
| `sites/desk/` | The main site: questions, results, last dates, letters, policy and hospital lookup, and the assistant |
| `extension/` | A Chrome extension: explains any insurance, bank or hospital page and fills its form, after you check |
| `sites/insurer/` | A sample car insurer whose assistant explains the policy and fills in the claim form |
| `sites/transport/`, `sites/bank/` | A sample transport office and bank. Their assistants answer the main site, after you agree |
| `proxy/` | Lets visitors without an AI key use the assistant |
| [MISTAKES.md](MISTAKES.md) | Every human mistake we planned for, and what stops it |
| [CHALLENGE.md](CHALLENGE.md), [SUBMISSION.md](SUBMISSION.md) | The challenge rules, our checklist, and the text for the entry form |
| [ARCHITECTURE.md](ARCHITECTURE.md), [RESEARCH.md](RESEARCH.md), [REFERENCES.md](REFERENCES.md) | The design, the research and its sources |
| `library/` | Saved papers and official rules |

## Run it

You need Node 22. Copy `.env.example` to `.env` and add a TokenRouter key.

Run every test:

```bash
npm test
```

Start the model proxy, and leave it running:

```bash
npm run proxy
```

In a second terminal, start the main site, then open <http://localhost:8081>:

```bash
npm run desk
```

In a third terminal, start the sample insurer at <http://localhost:8080>. The main site's assistant can ask it questions, after you agree:

```bash
npm run insurer
```

The sample transport office and bank start the same way, with `npm run transport` and `npm run bank`.

### Add the extension to Chrome

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Press **Load unpacked** and choose the `extension` folder.
3. Open any insurance, bank or hospital page and click the säkring icon.

It reads a page only after you click. It never fills passwords, codes, card, bank account or government ID numbers, never ticks a consent box, and never sends a form. On this computer it needs `npm run proxy`.

Test it in a hidden Chrome with an empty profile, while the proxy and the main site run:

```bash
npm run test:extension
```

Run real conversations against the live model:

```bash
npm run live
```

`npm run live:desk` has 60 more for the main site: 40 stories and 20 attacks. `npm run live:languages` does the same in 22 Indian languages. Put a Sarvam key in `.env` as `SARVAM_API_KEY` to translate replies in the weaker ones; this uses paid credit. The results and weak spots are in [ARCHITECTURE.md](ARCHITECTURE.md). `npm run words` rebuilds the lists of month, day, number and yes/no words.

Look up an Indian policy. Add the date of the death or event to get the last day to tell the insurer:

```bash
npm run policy -- "acko life saral jeevan bima" --death 2026-10-01
```

`npm run register` updates the insurers and policies, and `npm run hospitals` the links to their hospital lists. `npm run sources` reads the pages behind our rules again and lists any that changed. `.github/workflows/daily.yml` does all three every day once the project is on GitHub.

The scout needs `npm run scout:install` once. Then `npm run scout -- KE` drafts rules for Kenya. Drafts never count until someone approves them.

After changing any text, `npm run translate` translates the new lines. After changing a rule, rebuild MISTAKES.md with `npm run docs`. After changing anything in `engine/` or `register/`, run `npm run sync`: each site keeps its own copy, so that it works when hosted. `npm test` does this first.

After changing a `.hocon` file or a manifest, rebuild that site's network with the challenge's `build_network.mjs`. The command is at the top of each `.hocon` file.

## Host it

The site is live at <https://sakring.vercel.app>. It runs as five Vercel projects that all read this repository. Each has its own root folder: `sites/desk`, `sites/insurer`, `sites/transport`, `sites/bank` and `proxy`. A push to `main` rebuilds them.

The addresses are in [tools/addresses.json](tools/addresses.json). After changing one, run `npm run sync` and push.

Put `TOKENROUTER_API_KEY` in the proxy project's settings on Vercel, and `SARVAM_API_KEY` if you want translated replies. Never put them in a file. Until the first is there, the questions, results, dates and letters still work, and the assistant asks visitors for their own key. Set a spending limit at TokenRouter too: the proxy counts visits in memory, and a host may run several copies of it.

For any other host, this makes a folder for each part in `release/`. It uploads nothing, and stops if a key or a local address is left:

```bash
npm run release
```

## Look and motion

The background is one small shader in `sites/desk/js/glass.js`. It never repeats, fades out behind text, rests in a hidden tab, and stops on slow devices. Visitors can switch it off, and it holds still for people who ask their device for less motion. Light and dark follow the device until the visitor chooses. Licences of the parts we use are in [NOTICES.md](NOTICES.md).

This is not legal or financial advice. Rules carry the date they were checked.
