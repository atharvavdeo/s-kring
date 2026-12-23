# Reference library

Collected on 23 December 2026. Local copies are in [library/papers](library/papers) and [library/rules](library/rules), citations are in [papers.bib](library/papers.bib), and file fingerprints are in [SHA256SUMS.txt](library/SHA256SUMS.txt).

**How closely each was checked:** *Figures* means we took the cited figures from the source's text. *Abstract* means we read only the abstract. *Search* means we saw only a search summary. No paper was read from start to finish.

The copies are for our own reference. Do not publish them with the project; link to the originals.

## Papers

### Finding out what went wrong

| ID | Paper | Checked | Main point |
|---|---|---|---|
| P1 | [Which Agent Causes Task Failures and When?](https://arxiv.org/abs/2505.00212) | Figures | Best results: 53.5% for the agent, 14.2% for the step |
| P2 | [From Flat Logs to Dependency Graphs (CHIEF)](https://arxiv.org/abs/2602.23701) | Abstract | Turns logs into a dependency graph and separates cause from symptom |
| P3 | [Seeing the Whole Elephant](https://arxiv.org/abs/2604.22708) | Figures | Full inputs raise accuracy to 65.9% for the agent and 30.3% for the step |
| P4 | [AgentTrace](https://arxiv.org/abs/2603.14688) | Figures | Code-only tracing: 94.9% first-guess accuracy on 550 synthetic failures |
| P5 | [Rethinking Failure Attribution (MP-Bench)](https://arxiv.org/abs/2603.25001) | Abstract | A failure can have several valid causes |
| P6 | [LLM Agents Can Easily Tamper With Their Own Traces](https://arxiv.org/abs/2609.30266) | Abstract | Logging must sit outside the agent's control |
| P7 | [NovaFabric](https://arxiv.org/abs/2609.12582) | Abstract | Replayable records that show tampering |
| – | [Who&When Pro](https://neurips.cc/virtual/2026/poster/139035) | Abstract | 12,326 failed runs with known causes |

### Reliable control

| ID | Paper | Checked | Main point |
|---|---|---|---|
| P8 | [Reason Less, Verify More](https://arxiv.org/abs/2607.07405) | Figures | Code checks raised success from 29.6% to 42.0%; one check was only 5% precise |
| P9 | [Harness Engineering](https://arxiv.org/abs/2608.26197) | Abstract | Fixed plan formats made runs repeatable on two synthetic tasks |
| P10 | [Blueprint First, Model Second](https://arxiv.org/abs/2508.02721) | Abstract | Put the procedure in code and call the model inside it |
| P11 | [LHAW](https://arxiv.org/abs/2602.10525) | Figures | Agents both over-ask and under-ask |
| – | [AbstentionBench](https://arxiv.org/abs/2506.09038) | Abstract | Bigger models are not much better at admitting they cannot answer |

### Insurance

| ID | Paper | Checked | Main point |
|---|---|---|---|
| P12 | [InsClaimBench](https://arxiv.org/abs/2610.09671) | Figures | 3,780 cases; includes DeepSeek V4.1 Flash and Qwen3.8 Flash |
| P13 | [InsLogicBench](https://aclanthology.org/2026.acl-long.1035/) | Abstract | Models struggle with exceptions and missing conditions |
| – | [Logical LLMs Show Promise](https://arxiv.org/abs/2410.09904) | Figures | GPT-4o's coded policy answered 2.4 of 9 questions on average; o1-preview's answered 7.5 |
| – | [Towards Robust Legal Reasoning](https://arxiv.org/abs/2502.17638) | Figures | Models missed the same coverage questions repeatedly |
| – | [Quebec insurance benchmark (AEPC-QA)](https://arxiv.org/abs/2603.07825) | Abstract | Document search helped some models and badly hurt others |
| – | [LegalBench](https://arxiv.org/abs/2308.11462) | Search | General legal reasoning tests |

### Multi-agent systems, testing and security

| ID | Paper | Checked | Main point |
|---|---|---|---|
| P14 | [Can CaMeLs Talk?](https://arxiv.org/abs/2610.05640) | Abstract | Protecting each agent separately does not protect the group |
| P15 | [CaMeL](https://arxiv.org/abs/2503.18813) | Abstract | Separates trusted control from untrusted data; 77% of tasks against 84% undefended |
| P16 | [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296) | Figures | When extra agents help and when they hurt |
| P17 | [Why Do Multi-Agent LLM Systems Fail? (MAST)](https://arxiv.org/abs/2503.13657) | Figures | 14 kinds of failure |
| P18 | [τ-bench](https://arxiv.org/abs/2406.12045) | Figures | Source of pass^k |
| – | [Anthropic: multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system) | Figures | About 15 times the tokens of a chat |

### Models in the browser

| Paper | Checked | Main point |
|---|---|---|
| [LlamaWeb](https://arxiv.org/abs/2605.20706) | Figures | Lower memory use; iOS Safari tabs limited to under 500 MB |
| [WebLLM](https://arxiv.org/abs/2412.15803) | Search | Up to 80% of native speed |
| [EmbeddingGemma](https://arxiv.org/abs/2509.20354) | Abstract | 300M-parameter multilingual embedding model |
| [Small agents should know what their tools do](https://arxiv.org/abs/2610.35981) | Search | Tool use in very small models |

## Tools and standards

| ID | Source | What we checked |
|---|---|---|
| T1 | [LanceDB package](https://www.npmjs.com/package/@lancedb/lancedb) | Version 0.42.1 lists macOS, Linux and Windows only |
| T2 | [idb](https://github.com/jakearchibald/idb), [MiniSearch](https://github.com/lucaong/minisearch) | ISC and MIT licences |
| T3 | [multilingual-e5-small for browsers](https://huggingface.co/Xenova/multilingual-e5-small) | Smallest file 118 MB; that page has no licence tag |
| T4 | [EmbeddingGemma for browsers](https://huggingface.co/onnx-community/embeddinggemma-300m-ONNX) | Smallest file 175 MB; Gemma licence |
| T5 | [OpenRouter: DeepSeek V4.1 Flash 1214](https://openrouter.ai/deepseek/deepseek-v4.1-flash-1214) | Lists tools and structured output; allows browser calls |
| T6 | [TokenRouter FAQ](https://www.tokenrouter.com/docs/faq/) | Says prompts are not stored |
| T7 | [Agent Audit Trail draft](https://datatracker.ietf.org/doc/html/draft-sharif-agent-audit-trail-09) | Internet-Draft for agent logs, not an approved standard |
| T8 | [OpenTelemetry agent spans](https://opentelemetry.io/docs/specs/semconv/gen-ai/gen-ai-agent-spans/) | Common names for agent steps; still in development [Search] |
| T9 | [Challenge repository](https://github.com/cognizant-ai-labs/agentic-web) | Runtime, limits, proxy rules and conformance check |

## Indian rules

| ID | Source | Checked | Covers |
|---|---|---|---|
| R1 | [RBI, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0) | Official text | Bank accounts and lockers after a death |
| R2 | IRDAI policyholder circular, 5 September 2024, ref. IRDAI/PP&GR/CIR/MISC/117/9/2024 | [Copy on a third-party site](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf) | Life, health and motor claim times |
| R3 | [IRDAI health circular, 29 May 2024](https://irdai.gov.in/documents/37343/365525/%e0%a4%b8%e0%a5%8d%e0%a4%b5%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%a5%e0%a5%8d%e0%a4%af+%e0%a4%ac%e0%a5%80%e0%a4%ae%e0%a4%be+%e0%a4%b5%e0%a5%8d%e0%a4%af%e0%a4%b5%e0%a4%b8%e0%a4%be%e0%a4%af+%e0%a4%aa%e0%a4%b0+%e0%a4%ae%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%9f%e0%a4%b0+%e0%a4%aa%e0%a4%b0%e0%a4%bf%e0%a4%aa%e0%a4%a4%e0%a5%8d%e0%a4%b0+_+Master+Circular++on+Health++Insurance+Business++29052024.pdf/5e707a91-b5de-1ec1-cf18-b66273a6839d?t=1716962621002&version=1.0) | Official PDF, saved locally | Cashless times and the 60-month rule |
| R4 | [Hit-and-run amendment, 2 March 2026](https://morth.gov.in/backend/documents/uploaded/1775644469_VjM3VV638p.pdf) | Official text | New forms and steps |
| R5 | [Hit-and-run amounts](https://www.pib.gov.in/PressReleasePage.aspx?PRID=1801656) | Official press release | ₹2 lakh and ₹50,000 |
| R6 | [PM-RAHAT](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2238637) | Official press release | Road accident treatment |
| R7 | [Insurance Ombudsman](https://www.cioins.co.in/Complaint) | Official site | ₹50 lakh cap and time limits |
| R8 | [Supreme Court office report, 19 March 2026](https://api.sci.gov.in/officereport/2025/30733/30733_2025_2026-03-19.pdf) | Official text | Motor claim time limit |
| R9 | [LIC: PMJJBY claims](https://licindia.in/documents/d/guest/6-claim-settlement-process-1) | Official text, dated 2021 | ₹2 lakh life cover procedure |
| R10 | [EPFO: EDLI](https://pmvbry.epfindia.gov.in/insurance-scheme-edli/) | Official page | Provident fund insurance |
| R11 | [EDLI Scheme 2026, G.S.R. 526(E)](https://www.sgcms.com/regulatory-updates/wp-content/uploads/2026/07/Employees-Depoist-Linked-Insurance-Scheme-2026.pdf) | Gazette text, copy on another site | Amounts and 20-day limit for deaths from 29 June 2026 |
| R12 | [PF wage limit, S.O. 5109(E), 17 September 2026](https://lexbuddy.com/admin/attachments/documents/PF_Wage_Ceiling_25000_Gazette_Notification.pdf) | Gazette text, copy on another site | ₹25,000 wage limit |
| R13 | [PMJJBY rules, 1 June 2022](https://www.jkbank.com/pdfs/fid/PMJJBY/PMJJBY%20Policy%20Details.pdf) | Scheme rules, bank copy | Age, premium and 30-day rule |
| R14 | [PMSBY rules, 1 June 2022](https://www.indusind.bank.in/content/dam/indusind-platform-images/home/pdf/final-rules-PMSBY.pdf) | Scheme rules, bank copy | Accident cover |
| R15 | [PMSBY claims, 10 June 2021](https://www.Kotak.com/content/dam/Kotak/form/Revised-claim-procedure-PMSBY.pdf) | Scheme procedure, bank copy | Papers and time limits |
| R16 | [Hit and run scheme, 2022](https://www.legitquest.com/act/compensation-to-victims-of-hit-and-run-motor-accidents-scheme-2022/FF7E) | Scheme text on a law site | Steps and forms |
| R17 | [Employees' Provident Funds Scheme, 2026, G.S.R. 525(E)](https://egazette.gov.in/WriteReadData/2026/273957.pdf) | Official text | The provident fund balance |
| R18 | [Employees' Pension Scheme, 2026, G.S.R. 527(E)](https://egazette.gov.in/WriteReadData/2026/273951.pdf) | Official text | Monthly family pension for the husband or wife; Monthly family pension for children; Monthly pension for a nominee or dependent parent |
| R19 | [Code on Social Security, 2020](https://egazette.gov.in/WriteReadData/2020/222111.pdf) | Official text | Gratuity from the employer; Employer's compensation for a death caused by work; Employer's compensation for a work injury |
| R20 | [Social Security (Central) Rules, 2026, G.S.R. 344(E)](https://egazette.gov.in/WriteReadData/2026/272366.pdf) | Official text | ESIC funeral payment of ₹20,000; ESIC monthly payment to the family after a work accident; ESIC pay while off sick; ESIC pay after a work injury |
| R21 | [PFRDA press release on leaving the NPS, 19 December 2025](https://www.gconnect.in/gc22/wp-content/uploads/2025/12/Press-Release-Key-changes-Exit-Regulations-.pdf) | Partly: see the rule | National Pension System savings |
| R22 | [Atal Pension Yojana scheme details](https://jansuraksha.gov.in/Files/APY/ENGLISH/APY.pdf) | Official text | Atal Pension Yojana for the family |
| R23 | [Government Savings Promotion rules on deaths, as amended in 2023 (SB Order 16/2023)](https://utilities.cept.gov.in/dop/pdfbind.ashx?id=8894) | Partly: see the rule | Post office, PPF and other government savings, for the nominee; Post office, PPF and other government savings, for the heirs |
| R24 | [SEBI circular on passing on shares and funds, 23 July 2026](https://www.sebi.gov.in/sebi_data/attachdocs/jul-2026/1784869499027.pdf) | Official text | Shares and mutual funds for the nominee; Shares and mutual funds for the heirs |
| R25 | [Government note on the National Social Assistance Programme, November 2025](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025117686801.pdf) | Partly: see the rule | National Family Benefit of ₹20,000; Monthly government pension for a widow |
| R26 | [PM-JAY press release, 22 December 2026](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2353019&reg=48&lang=2) | Official text | Free hospital treatment under Ayushman Bharat (PM-JAY) |

## Languages and agent directory

| Source | Used for |
|---|---|
| [Unicode CLDR](https://cldr.unicode.org/) | Month names, digits, yes/no and currency words |
| [Sarvam translation](https://docs.sarvam.ai/api-reference/text/translate-text) and [prices](https://docs.sarvam.ai/api/getting-started/pricing) | Translates some replies |
| [IN22-Conv](https://huggingface.co/datasets/ai4bharat/IN22-Conv) by AI4Bharat, CC BY 4.0, read from the [MTEB copy](https://huggingface.co/datasets/mteb/IN22-Conv) | Letter patterns for telling languages apart |
| [IN22-Gen](https://huggingface.co/datasets/ai4bharat/IN22-Gen) by AI4Bharat, CC BY 4.0, read from the [MTEB copy](https://huggingface.co/datasets/mteb/IN22-Gen) | Testing the same |
| [Google Cloud Translation languages](https://docs.cloud.google.com/translate/docs/languages) | Comparison |
| [Microsoft Translator languages](https://learn.microsoft.com/en-us/azure/ai-services/translator/language-support) | Comparison |
| [NANDA Index](https://nandaindex.org/get-involved) | See [NANDA.md](NANDA.md) |

## Indian insurers and policies

The register in `register/data/` comes from [IndiaInsurances](https://indiainsurances.com/), run by Y4W Learning Private Limited, through its [open API](https://indiainsurances.com/for-agents). Every policy we show links to its page there. Its terms ask for credit and a link, and do not allow bulk use for training AI models.

## United States

| Source | Used for |
|---|---|
| [20 CFR 404.391](https://www.law.cornell.edu/cfr/text/20/404.391) and [404.335](https://www.law.cornell.edu/cfr/text/20/404.335) | Social Security after a death |
| [VA burial allowances](https://www.va.gov/burials-memorials/veterans-burial-allowance/) and [survivor rates](https://www.va.gov/family-and-caregiver-benefits/survivor-compensation/dependency-indemnity-compensation/survivor-rates/) | Families of veterans |
| [29 U.S.C. 1165](https://www.law.cornell.edu/uscode/text/29/1165) | Keeping health cover through a job |
| [42 U.S.C. 1395dd](https://www.law.cornell.edu/uscode/text/42/1395dd) | Emergency care |
| [Internal appeals](https://www.healthcare.gov/appeal-insurance-company-decision/internal-appeals/) and [external review](https://www.healthcare.gov/appeal-insurance-company-decision/external-review/) | A refused health claim |
| [CMS: disputing a bill](https://www.cms.gov/initiatives/your-patient-rights/medical-bill-rights/get-help/dispute-bill) | Bills far above the estimate |
| [26 CFR 1.501(r)-1](https://www.law.cornell.edu/cfr/text/26/1.501(r)-1) | Financial help from nonprofit hospitals |
| [29 CFR 825.110](https://www.law.cornell.edu/cfr/text/29/825.110) | Family and medical leave |
| [New York no-fault questions](https://www.dfs.ny.gov/consumers/auto_insurance/nofault_faqs) | A crash in New York |

## Canada

| Source | Used for |
|---|---|
| [CPP death benefit](https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-death-benefit.html) and [payment amounts](https://www.canada.ca/en/services/benefits/publicpensions/cpp/payment-amounts.html) | After a death |
| [EI sickness benefits](https://www.canada.ca/en/services/benefits/ei/ei-sickness/apply.html) and [caregiving](https://www.canada.ca/en/services/benefits/ei/caregiving.html) | Time off work |
| [ICBC: a death in a crash](https://www.icbc.com/claims/injury/if-the-crash-resulted-in-a-death) | A crash in British Columbia |
| [OLHI: complaints](https://olhi-oap.ca/en/complaints/) | A refused life or health claim |

## Crawling and reading

| Tool | Used for |
|---|---|
| [Scrapy](https://github.com/scrapy/scrapy), BSD-3 | Fetching official pages |
| [Trafilatura](https://github.com/adbar/trafilatura), Apache 2.0 | Taking the text out of a page |
| SQLite FTS5 | Finding the useful passages |
