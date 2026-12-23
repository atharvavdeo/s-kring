# Human mistakes and what we do about them

This file is made by `npm run docs` from the rules. Each row is also a test in `tests/rules.test.mjs` or `tests/packs.test.mjs`, which types the mistake the way a person would and checks the result.

88 rules, 257 mistakes: India 60 rules, United States 17 rules, Canada 11 rules.

## Mistakes that can happen in any answer

These are handled once, for every question, and tested in `tests/reading.test.mjs`.

| What someone types | What happens |
| --- | --- |
| `05/11/2026` | Both dates are shown and the person picks one. |
| `11/13/2026` | Read as month first, then confirmed in words. |
| `31 November` or `29 Feb 2026` | Refused, with the number of days in that month. |
| `12 November` without a year | The latest past date is offered to confirm. |
| `kal`, `parso`, `3 din pehle`, `Monday` | Turned into a date and shown to confirm. |
| `last week`, `2 months ago` | Refused as too rough for a deadline. |
| A date in the future | Refused for anything that has already happened. |
| `15` for an amount | Asks whether "thousand" or "lakh" was left out. |
| `2,OO,OOO`, `22,000,00`, `about 3 lakh` | The figure is shown to confirm. |
| `10-15 lakh`, `85.000`, `-5000`, `$5000` | Refused, with the reason. |
| `3 लाख`, `dhai lakh`, `हाँ`, `nahi` | Read normally. |
| `5` for time covered | Asks whether it is months or years. |
| `yes and no` | Asked again. |
| `pata nahi`, `not sure` | Accepted. The result becomes "possible" and says where to look. |
| Two dates in the wrong order | The clash is shown, and results that use those dates wait. |
| Changing an answer after approving a paper | Every approval is cancelled and results are worked out again. |
| Clicking Send twice | Only one is sent. |

## India: after a death

### Joint account money for the surviving holder

Rule `BANK-SURVIVOR`. Source: [RBI directions on deceased customers' accounts, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0), 7(a), 8, 9, 31. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Said the account is not joint because they only ever saw one name on the card | A debit card shows one name even for a joint account. | The survivor would be sent through the harder heir route. | It clashes with 'another holder is alive', so the case stops and asks. The question tells them to check the passbook. | Stops and asks (clash shown) |
| Does not know if there is an 'either or survivor' clause | Few people read the account opening form. | A guess could promise money to the wrong person. | Shown as possible, with where to look. | Possible, not promised |
| Forgot to mention a court order from a family case | It feels like a separate matter. | The bank would refuse at the counter. | Always asked before a result can be 'likely'. | Stops and asks |

### Bank money for the nominee

Rule `BANK-NOMINEE`. Source: [RBI directions on deceased customers' accounts, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0), 8, 9, 31. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Typed 05/11/2026 for the date of death | It is 5 November in India and 11 May in the US style some phones use. | Every deadline would be wrong by six months. | Both readings are shown and the person picks one. Nothing runs until they do. | Still likely (picks a reading) |
| Treated the nominee as the owner of the money | Banks and films both suggest it. | Other heirs lose their share, or sue. | The amount text always says the nominee holds it for the heirs. | Still likely |
| Claimed as nominee while the other joint holder is alive | The nominee's name is printed on the passbook. | The bank refuses, and time is lost. | Ruled out, with the reason. | Ruled out, with the reason |
| Named a nominee who died before the account holder | Nominations are rarely updated. | The nominee route is not available. | Always asks whether the nominee is alive. | Ruled out, with the reason |
| Answered 'haan' or 'जी' instead of yes | People answer in the language they think in. | A form that only takes English would block them. | Hindi and Hinglish answers are read. | Still likely |
| The nominee is a child | Parents often name a child. | The child cannot sign the claim. | Drops to possible and says a guardian must act. | Possible, not promised |
| Meant PPF when they said bank account | PPF sits in the same passbook folder and the same app. | Different forms apply. | Asks this before any bank result. | Ruled out, with the reason |

### Bank money for the heirs, simple route

Rule `BANK-SIMPLE`. Source: [RBI directions on deceased customers' accounts, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0), 10(a), 31. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Typed 3 for three lakh | In conversation 'three' is enough. | ₹3 would pass as a small claim. | Asks whether 'thousand' or 'lakh' was left out. | Stops and asks (picks a reading) |
| Typed exactly 15,00,000 | People round to the limit they have heard. | The rule says 'less than' the limit, so the simple route is not certain. | Exactly at the limit is not given the simple route. | Ruled out, with the reason |
| Entered only the savings balance and left out fixed deposits | The app shows them on different screens. | The total crosses the limit at the counter. | The question says to add every deposit and the interest. | Ruled out, with the reason |
| Used the ₹15 lakh limit for a co-operative bank | Most news stories quote one limit. | The co-operative limit is ₹5 lakh. | The kind of bank is asked and changes the limit. | Ruled out, with the reason |
| Said there is no dispute while a sibling has not agreed | People hope it will settle. | The bank stops when a no-objection is missing. | The papers list asks for a signed no-objection from each other heir. | Ruled out, with the reason |
| Typed 2,OO,OOO with the letter O | Scanned statements and small keyboards mix them up. | The amount would be unreadable or wrong. | Reads it as zeros, then asks to confirm. | Still likely (asks to confirm) |
| Wrote 'around 3 lakh' | They have not seen a statement. | A guess can sit on the wrong side of a limit. | Asks to confirm the figure before using it. | Still likely (asks to confirm) |

### Bank money for the heirs, larger amounts

Rule `BANK-ABOVE`. Source: [RBI directions on deceased customers' accounts, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0), 10(b), 31. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Paid a lawyer for a succession certificate straight away | The branch often names only that document. | Months of delay and fees. | The steps say to ask which of the three documents the bank accepts first. | Still likely |
| Typed 22,000,00 | Mixing Indian and Western commas. | It could be read as 22 thousand. | Notices the commas and asks to confirm ₹22,00,000. | Still likely (asks to confirm) |
| Added up balances from different banks | They think of it as one sum of money. | The limit applies at each bank, so the harder route may be chosen for nothing. | The question says 'at this bank', and each bank is a separate claim. | Ruled out, with the reason |

### Extra interest because the bank was late

Rule `BANK-LATE`. Source: [RBI directions on deceased customers' accounts, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0), 31, 33. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted the 15 days from the death | That is the date in their mind. | They would accuse the bank too early. | Counts only from the day the bank had every paper. | Ruled out, with the reason |
| Entered the first visit to the bank, though a paper was still missing | The first visit feels like the start. | The delay would be overstated. | The question says 'every paper', and asks whose fault the delay was. | Ruled out, with the reason |
| Entered a papers date before the death | Wrong month picked in a hurry. | The delay would be wrong by weeks. | The clash is shown and the result waits. | Stops and asks (clash shown) |
| Claimed late on day 15 | Counting the first day. | A false complaint. | Late starts the day after the last allowed day. | Ruled out, with the reason |

### Access to the bank locker

Rule `LOCKER-ACCESS`. Source: [RBI directions on deceased customers' accounts, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0), 16 to 19, 32. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Assumed the account nominee is also the locker nominee | It is the same bank and the same family. | The wrong person turns up. | The locker's nominee is a separate question. | Ruled out, with the reason |
| Opened the locker with the spare key before telling the bank | Papers are needed urgently. | Heirs may accuse them of taking something. | The first step warns against it. | Still likely |
| Did not know there was a locker | Nobody mentioned it. | Things stay locked away and rent builds up. | Says how to look: a key, or yearly rent in the statement. | Possible, not promised |

### ₹5,000 a day because the locker claim was late

Rule `LOCKER-LATE`. Source: [RBI directions on deceased customers' accounts, 26 September 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12901&Mode=0), 32, 34. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted ₹5,000 for every day since the death | It feels like one long delay. | The demand would be far too high. | Counts only the days after the bank's 15 days end. | Still likely |
| Left out that the bank has already fixed a date | They are still upset about the wait. | The amount would keep growing. | Counting stops on the date the bank acted. | Ruled out, with the reason |

### Life insurance claim

Rule `LIFE-CLAIM`. Source: [IRDAI policyholder circular, 5 September 2024](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf), Claim settlement times, items 1 and 2. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Phoned the agent and thought the claim was filed | The agent sold the policy, so the agent feels like the insurer. | The insurer's clock never starts. | The first step says to tell the insurer in writing and keep the claim number. | Still likely |
| Hid that premiums had stopped | Embarrassment, or they did not know. | False hope. | Asks about the last premium receipt. | Ruled out, with the reason |
| Entered a date of telling the insurer before the death | They mixed up an earlier hospital claim. | The insurer would look late when it is not. | The clash is shown and the result waits. | Still likely (clash shown) |
| Did not want to say it was suicide | Stigma and fear of refusal. | A later refusal comes as a shock. | Asked without judgement, and shown as possible, not ruled out. | Possible, not promised |

### Extra interest because the life insurer was late

Rule `LIFE-LATE`. Source: [IRDAI policyholder circular, 5 September 2024](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf), Claim settlement times, item 2. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Ignored a letter saying the claim is under investigation | The letter is vague. | The limit is 45 days in that case, not 15. | Asks about an investigation and changes the limit. | Ruled out, with the reason |
| Cannot remember when they told the insurer | Those days are a blur. | Interest runs from that date. | Shown as possible, with where to find the date. | Possible, not promised |

### PMJJBY life cover of ₹2 lakh

Rule `PMJJBY`. Source: [PMJJBY rules, from 1 June 2022](https://www.jkbank.com/pdfs/fid/PMJJBY/PMJJBY%20Policy%20Details.pdf), 2, 4, 5, 9. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Never knew the cover existed | The bank enrolled them and ₹436 leaves quietly each year. | ₹2 lakh is never claimed. | 'Don't know' stays possible and says exactly what to search for in the statement. | Possible, not promised |
| Claimed twice because two banks cut premiums | Two debits look like two policies. | Only ₹2 lakh is payable in total. | The amount is fixed at ₹2 lakh however many debits there were. | Still likely |
| Joined PMJJBY after the illness began, then died within 30 days | Joining is easy and nobody mentions the wait. | The claim is refused. | The 30-day rule is checked against the cause of death. | Ruled out, with the reason |
| Was told 'too new' though the death was an accident | Staff remember the 30 days but not the exception. | A valid claim is dropped. | Accidents skip the 30-day rule. | Still likely |
| Entered the claimant's age, not the dead person's | Every other form asks for your own age. | The cover check uses the wrong person. | The question says 'they', and an age outside the cover gives a reason that exposes the slip. | Ruled out, with the reason |
| Gave up because 30 days had passed | It reads like a deadline. | A valid claim is never made. | Shown as 'best to', and the tip says to file anyway. | Still likely |

### PMSBY accident cover of ₹2 lakh

Rule `PMSBY-DEATH`. Source: [PMSBY rules, from 1 June 2022](https://www.indusind.bank.in/content/dam/indusind-platform-images/home/pdf/final-rules-PMSBY.pdf), Benefits; Termination of cover. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Mixed up PMJJBY and PMSBY | The names and debits look alike. | They claim one and miss the other. | Each has its own question with its own premium, and both can apply. | Still likely |
| Wrote 'heart attack while driving' as an accident | It happened on the road. | The insurer treats it as illness. | Two causes match, so the person must pick one. | Stops and asks (picks a reading) |
| Did not get a police report because the fall was at home | Police reports seem to be for road crashes. | The claim needs proof of an accident. | Police report and post-mortem are in the papers list. | Still likely |

### Provident fund insurance (EDLI)

Rule `EDLI-2026`. Source: [Employees' Deposit-Linked Insurance Scheme, 2026, G.S.R. 526(E)](https://www.sgcms.com/regulatory-updates/wp-content/uploads/2026/07/Employees-Depoist-Linked-Insurance-Scheme-2026.pdf), 1(2), 21, 22, 23; wage ceiling S.O. 5109(E). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Entered take-home pay as the PF wage | Take-home is the number people know. | The amount would be wrong. | The question names basic pay and DA, and says not take-home. | Still likely |
| Left out a job change four months before the death | PF moved over, so it feels like one job. | Gaps over 60 days break the 12 months, and the amount drops a lot. | Asks about gaps over 60 days. | Still likely |
| Assumed it applies after retirement | The PF account is still open. | The claim is refused. | Asks whether they were still employed. | Ruled out, with the reason |
| Claimed only the PF balance | Nobody mentions the insurance. | ₹2.5 lakh or more is missed. | It shows as its own result, and the steps say the three are separate. | Still likely |
| Entered the yearly salary as monthly | Offer letters state yearly pay. | The amount jumps to the maximum. | Wages are capped by law, so the result can never pass ₹7 lakh. | Still likely |
| Used the old scheme's date | Most web pages still describe 1976. | The wrong scheme is applied. | The scheme is chosen by the date of death. | Ruled out, with the reason |

### Provident fund insurance, older scheme

Rule `EDLI-1976`. Source: [EPFO page on the 1976 insurance scheme](https://pmvbry.epfindia.gov.in/insurance-scheme-edli/), 2026 scheme, 26. Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Thought the claim died with the old scheme | The new scheme replaced it. | A valid claim is dropped. | Says the old benefit is still payable. | Possible, not promised |
| Typed the year as 2025 out of habit | Common early in a year. | The wrong scheme is chosen. | The full date is shown back in words for the person to confirm. | Possible, not promised |

### The provident fund balance

Rule `PF-BALANCE`. Source: [Employees' Provident Funds Scheme, 2026, G.S.R. 525(E)](https://egazette.gov.in/WriteReadData/2026/273957.pdf), 50, 52, 54. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Waited for the employer to send the money | The PF was cut from salary, so it feels like the employer holds it. | Months pass and no claim is made. | Names EPFO as the payer and says the employer only forwards the claim. | Still likely |
| Dropped it because the death was under the old scheme | News said the 1952 scheme had ended. | The whole balance is left behind. | Kept as possible, and says it can still be claimed. | Possible, not promised |
| Did not know there was a PF account | Many people never mention it at home. | The balance, the insurance and the pension are all missed. | Says to look for a UAN on a salary slip or messages from EPFO. | Possible, not promised |

### Monthly family pension for the husband or wife

Rule `PENSION-SPOUSE`. Source: [Employees' Pension Scheme, 2026, G.S.R. 527(E)](https://egazette.gov.in/WriteReadData/2026/273951.pdf), 12(12), 15(1), 15(2), 17, 35. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Believed 10 years of work are needed | That is the rule for the worker's own pension. | A pension for life is never claimed. | For a death in the job, one month of contributions is enough, so years of service are not asked. | Still likely |
| Withdrew the PF balance and thought that was everything | The office handed over one form. | The monthly pension is missed for life. | It is its own result, and the steps say there are three payments. | Still likely |
| Assumed it does not apply because the member had left the job | Other PF benefits do need a current job. | A pension is lost when service was long enough. | Ten years of service, or a pension already running, is enough. | Still likely |
| Left with under 10 years and gave up | The office says there is no pension. | A smaller pension or a one-time payment is missed. | Shown as possible, with the 36-month test. | Possible, not promised |
| Assumed every PF member has the pension | PF and pension are spoken of as one. | False hope. | Asks for the pension column in the passbook first. | Ruled out, with the reason |

### Monthly family pension for children

Rule `PENSION-CHILD`. Source: [Employees' Pension Scheme, 2026, G.S.R. 527(E)](https://egazette.gov.in/WriteReadData/2026/273951.pdf), 2(1)(e), 15(3), 15(4). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Listed only the eldest child | One form, one child. | The second child's pension is lost. | The steps say to list every child, and the amount says two at a time. | Still likely |
| Thought it stops at 18 | Most benefits for children do. | Up to seven years of pension are missed. | The question says under 25. | Still likely |
| Used the lower rate for children with no living parent | The lower rate is the one people quote. | Orphans get a third of what is due. | The rate turns on whether a husband or wife is alive. | Still likely |

### Monthly pension for a nominee or dependent parent

Rule `PENSION-PARENT`. Source: [Employees' Pension Scheme, 2026, G.S.R. 527(E)](https://egazette.gov.in/WriteReadData/2026/273951.pdf), 15(5). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Assumed parents of an unmarried worker get nothing | It is called a widow pension. | Elderly parents lose a pension for life. | Has its own result for a nominee or a dependent parent. | Still likely |
| Claimed as the nominee from before the marriage | The old nomination still shows on the site. | The claim is refused, after a family quarrel. | Ruled out while a husband or wife is alive. | Ruled out, with the reason |

### Gratuity from the employer

Rule `GRATUITY`. Source: [Code on Social Security, 2020](https://egazette.gov.in/WriteReadData/2020/222111.pdf), 53, 56 and the First Schedule; time limits from rule 33 of the 2026 Rules. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Believed five years of work are needed | That is the rule for someone who resigns. | The family of a newer worker claims nothing. | The five years do not apply to a death, so a shorter time still gives an amount. | Still likely |
| Used take-home pay | It is the number people know. | The amount is wrong. | The question asks for basic pay plus dearness allowance. | Still likely |
| Gave up after 30 days | The form says 30 days. | A valid claim is never made. | Shown as 'best to', and the tip says a late application is not invalid. | Still likely |
| Applied for a government employee | Every worker seems to be covered. | The wrong office gets the form. | Ruled out, and points to the department's pay office. | Ruled out, with the reason |
| Typed 4 for the time in the job | Years feel obvious. | 4 months and 4 years differ twelve times. | Asks which unit it is. | Still likely (picks a reading) |

### ESIC funeral payment of ₹20,000

Rule `ESIC-FUNERAL`. Source: [Social Security (Central) Rules, 2026, G.S.R. 344(E)](https://egazette.gov.in/WriteReadData/2026/272366.pdf), 21; and section 32(1)(f) of the Code. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Thought ESI is only for treatment | The card is only used at the clinic. | ₹20,000 is missed when cash is short. | Shown for every worker who had ESI cut from pay. | Still likely |
| Thought it is only for accidents at work | Other ESIC payments are. | Families after an illness do not ask. | The tip says the cause of death does not matter. | Still likely |
| Asked for ₹15,000 | Most pages still show the old figure. | The family asks for less than is due. | Uses the rule in force from 8 May 2026, and marks older deaths as unsure. | Possible, not promised |

### ESIC monthly payment to the family after a work accident

Rule `ESIC-DEPENDANTS`. Source: [Social Security (Central) Rules, 2026, G.S.R. 344(E)](https://egazette.gov.in/WriteReadData/2026/272366.pdf), 22(6), 22(7); and section 32(1)(d) of the Code. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Accepted a cash settlement from the employer instead | The employer offers it quickly. | A monthly payment, for life to a widow, may be given up. | Shown as ESIC's duty, with the shares spelled out. | Still likely |
| Reported a death at home from illness as a work death | Long hours feel like the cause. | The claim fails. | Asks whether work caused it, and rules it out if not. | Ruled out, with the reason |

### Employer's compensation for a death caused by work

Rule `WORK-DEATH`. Source: [Code on Social Security, 2020](https://egazette.gov.in/WriteReadData/2020/222111.pdf), 74, 76, 77, 82 and the Sixth Schedule. Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Signed a private settlement | The employer wants it closed. | The sum is often far below the formula. | Shows the formula's range and says the money goes through the labour authority. | Possible, not promised |
| Waited years for the police case to end | It feels like one matter. | The two-year limit passes. | Shows the last date, counted from the death. | Possible, not promised |
| Thought contract and daily workers are not covered | They have no appointment letter. | The poorest families do not claim. | Never asks for permanent staff status. It asks for proof of wages. | Possible, not promised |

### National Pension System savings

Rule `NPS-DEATH`. Source: [PFRDA press release on leaving the NPS, 19 December 2025](https://www.gconnect.in/gc22/wp-content/uploads/2025/12/Press-Release-Key-changes-Exit-Regulations-.pdf), Items 8, 13, 18 and 19. Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Bought a pension because an agent said it was required | It is required when the member retires. | Money needed now is locked away. | Says a nominee of a private account can take all of it. | Possible, not promised |
| Used the private rule for a government account | Both are called NPS. | The family plans around cash it will not get. | Asks which kind it is. | Possible, not promised |

### Atal Pension Yojana for the family

Rule `APY-FAMILY`. Source: [Atal Pension Yojana scheme details](https://jansuraksha.gov.in/Files/APY/ENGLISH/APY.pdf), 2.1, 2.2 and the exit rules. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Closed the account at once | The bank offered the savings and nothing else. | A guaranteed pension for life is given up. | Shows both choices, and says to ask for both figures. | Still likely |
| Did not notice the small debit | It can be under ₹100 a month. | Nobody claims it. | 'Don't know' stays possible and says what to look for. | Possible, not promised |

### Post office, PPF and other government savings, for the nominee

Rule `SAVINGS-NOMINEE`. Source: [Government Savings Promotion rules on deaths, as amended in 2023 (SB Order 16/2023)](https://utilities.cept.gov.in/dop/pdfbind.ashx?id=8894), Rule 15(7). Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Asked the bank for its own claim form for PPF | The PPF is at the same branch. | The wrong form is rejected. | This has its own result, apart from bank deposits. | Possible, not promised |
| Kept paying into the PPF account after the death | They want the account to continue. | An account cannot go on in a dead person's name. | The result is a claim for the balance, not a transfer of the account. | Possible, not promised |

### Post office, PPF and other government savings, for the heirs

Rule `SAVINGS-HEIR`. Source: [Government Savings Promotion rules on deaths, as amended in 2023 (SB Order 16/2023)](https://utilities.cept.gov.in/dop/pdfbind.ashx?id=8894), Rule 15(6). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Paid a lawyer for a succession certificate at once | The counter clerk said a court paper is needed. | Months and fees are wasted. | Says a tehsildar's certificate is accepted, or none at all up to ₹5 lakh after six months. | Still likely |
| Used the simple route for ₹8 lakh | A friend did it for a smaller account. | The claim comes back after weeks. | The text changes above ₹5 lakh. | Still likely |
| Hid a dispute between brothers | They felt ashamed to say it. | Payment stops half way. | Drops to possible and names the court paper that will be needed. | Possible, not promised |

### Shares and mutual funds for the nominee

Rule `SHARES-NOMINEE`. Source: [SEBI circular on passing on shares and funds, 23 July 2026](https://www.sebi.gov.in/sebi_data/attachdocs/jul-2026/1784869499027.pdf), 4.1 and 6.1.11. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Logged in as the dead person and sold the shares | The password is saved on the phone. | It can be treated as fraud. | The result is a transfer request in the nominee's own name. | Still likely |
| Treated the nominee as the owner | The shares sit in the nominee's account. | Other heirs lose their share, or sue. | The amount text says the nominee is a trustee. | Still likely |

### Shares and mutual funds for the heirs

Rule `SHARES-HEIR`. Source: [SEBI circular on passing on shares and funds, 23 July 2026](https://www.sebi.gov.in/sebi_data/attachdocs/jul-2026/1784869499027.pdf), 3.1, 4.2 and 6.1.11. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Paid for a succession certificate for ₹4 lakh of demat shares | Older advice asks for one. | Fees and months are wasted. | Says no court paper is needed up to the limit. | Still likely |
| Used the demat limit for paper certificates | One circular covers both. | The claim comes back. | The limit depends on how the shares are held. | Still likely |
| Bought a bond for a tiny holding | The long form is what comes up first. | The bond costs more than the shares. | Small amounts need a plain-paper form only. | Still likely |

### National Family Benefit of ₹20,000

Rule `FAMILY-BENEFIT`. Source: [Government note on the National Social Assistance Programme, November 2025](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025117686801.pdf), National Family Benefit Scheme. Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Thought it is only for accidents | Most ₹2 lakh covers are. | Families after an illness do not apply. | The tip says any cause of death counts. | Possible, not promised |
| Applied for a grandparent of 72 | Someone in the village got it. | A wasted trip and a refusal. | Checks the age of the person who died. | Ruled out, with the reason |

### Monthly government pension for a widow

Rule `WIDOW-PENSION`. Source: [Government note on the National Social Assistance Programme, November 2025](https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc2025117686801.pdf), Indira Gandhi National Widow Pension Scheme. Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Saw ₹300 and did not bother | It looks too small for the trip. | The state's larger share is missed too. | Shows what states add on top. | Possible, not promised |
| A widow of 32 stopped at the central rule | The page says 40. | Many state schemes start younger. | The reason says to ask the state. | Ruled out, with the reason |

## India: after a road crash

### Road accident treatment of up to ₹1.5 lakh

Rule `RAHAT`. Source: [PM-RAHAT press release](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2238637), (i), (ii). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Paid cash because they had no insurance papers with them | Hospitals ask for papers first. | They pay for what the scheme covers. | Says no insurance is needed. | Still likely |
| Thought it only covers highways | Older schemes did. | City victims do not ask. | Says any road. | Still likely |
| Did not tell the police because it seemed minor | Fear of police hassle. | The cover stops. | Drops to possible and says to dial 112 now. | Possible, not promised |
| Asked two weeks later | Nobody told them. | Cover is limited to 7 days from the crash. | Ruled out by date, unless treatment began in time. | Ruled out, with the reason |
| Typed 'kal' for the date | It is how people speak. | 'Kal' also means tomorrow. | Reads it as yesterday for past events, and shows the date to confirm. | Still likely (asks to confirm) |

### Hit and run: ₹2 lakh for a death

Rule `HITRUN-DEATH`. Source: [Hit and run compensation scheme, 2022, as amended 2 March 2026](https://morth.gov.in/backend/documents/uploaded/1775644469_VjM3VV638p.pdf), 20 to 23. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Filed near home | It is the office they know. | The form is sent back. | The first step says where the crash happened. | Still likely |
| Noted half the number plate and called the vehicle unknown | It feels useless. | A known vehicle allows a much larger tribunal claim. | The question mentions CCTV and witnesses, and a known vehicle moves to the tribunal. | Ruled out, with the reason |
| Entered a death date before the crash | Dates blur together. | The claim looks false. | The clash is shown and the result waits. | Stops and asks (clash shown) |
| Used the old ₹25,000 figure | Old web pages still show it. | They do not bother to claim. | The amount is chosen by the crash date. | Still likely |

### Hit and run: ₹50,000 for a serious injury

Rule `HITRUN-HURT`. Source: [Hit and run compensation scheme, 2022, as amended 2 March 2026](https://morth.gov.in/backend/documents/uploaded/1775644469_VjM3VV638p.pdf), 20 to 23. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Called a broken bone 'minor' | People play down pain. | A fracture usually counts as serious. | The choice gives a broken bone as the example. | Still likely (asks to confirm) |
| Skidded alone and called it hit and run | Nobody was there to help. | The claim is refused. | Asks whether another vehicle caused it. | Ruled out, with the reason |
| The injured person later died | The case was opened earlier. | The amount changes from ₹50,000 to ₹2 lakh. | Changing the injury recalculates every result. | Ruled out, with the reason |

### Claim before the motor accident tribunal

Rule `TRIBUNAL`. Source: [Supreme Court office report, 19 March 2026](https://api.sci.gov.in/officereport/2025/30733/30733_2025_2026-03-19.pdf), Order of 4 November 2025. Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Read that the six-month limit is gone and waited | Headlines dropped the word 'interim'. | The limit could come back. | Shown as disputed, and says to treat it as real. | Possible, not promised |
| Accepted cash at the roadside and signed a paper | It felt quick and kind. | It may weaken a later claim. | The first step is advice from a lawyer or legal aid. | Possible, not promised |

### Fixed payment, whoever was at fault

Rule `NO-FAULT`. Source: [Motor Vehicles (Amendment) Act, 2019](https://egazette.gov.in/WriteReadData/2019/210413.pdf), sections 164 and 166. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Claimed without knowing who insured the vehicle | The number plate looked like enough. | The claim goes to the wrong office, or to nobody. | It stays 'possible' until the insurer is known. The transport office can look it up. | Possible, not promised |
| Gave up because the vehicle had no insurance | No insurer seems to mean no money. | The owner has to pay, and is never asked. | The claim stays open and names the owner. | Possible, not promised |
| Took the fixed sum in the first week | The bills were due and the offer was quick. | The larger tribunal claim ends. | The first step says so, before anything else. | Still likely |
| Did not claim because it was partly their own fault | They thought fault decides everything. | They lose ₹2.5 lakh. | Says fault does not have to be shown. | Still likely |
| Claimed it for bruises | They were hurt, after all. | The law pays only for a death or a serious injury. | A minor injury is ruled out here, and the tribunal claim still shows. | Ruled out, with the reason |
| Claimed it when the other vehicle had fled | Another vehicle did cause it. | There is nobody to pay. | Sends them to the hit and run payment. | Ruled out, with the reason |
| Expected the ₹5 lakh as well after an accident death | Both amounts are in the same section. | They plan for the wrong sum. | The amount follows the injury answer. | Still likely |

### Copies of your accident papers

Rule `CRASH-PAPERS`. Source: [Central Motor Vehicles (Fifth Amendment) Rules, 2022](https://taxguru.in/?p=808189), Annexure XIII, paras 2, 3 and 8; Form II. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Waited for the police to call | They thought the papers come by themselves. | Claims stall for want of a report. | Shows the dates the police must meet, and a letter to ask. | Still likely |
| Never reported the crash | Everyone wanted to go home. | There is no report to copy. | Says to tell the police first. | Ruled out, with the reason |

### Repair cost from your own car policy

Rule `OWN-DAMAGE`. Source: [IRDAI policyholder circular, 5 September 2024](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf), Retail general insurance, 4(1) to 4(5). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Thought any car insurance pays for their own car | It is all called car insurance. | A third-party policy pays nothing for it. | Asks about 'own damage' and where to see it on the policy. | Ruled out, with the reason |
| The policy expired last week | The reminder went to an old number. | There is no cover on that date. | The crash date is checked against both policy dates. | Ruled out, with the reason |
| Entered the new policy's dates after renewing | The new policy is the one on the phone. | The wrong policy is checked. | A crash before the start date is ruled out with that reason. | Ruled out, with the reason |
| Swapped the start and end dates | Two date boxes side by side. | A valid claim looks invalid. | Dates that run backwards are shown as a clash. | Stops and asks (clash shown) |
| Repaired the car first, then told the insurer | They needed the car for work. | The surveyor has nothing to inspect. | The first step says to tell the insurer before any repair. | Still likely |
| Said a friend was not driving | Fear of losing the claim. | A false statement can cost the whole claim. | The licence question is about whoever drove, and a problem shows as possible, not refused. | Possible, not promised |
| Typed the estimate as 85.000 | Some garages and keyboards use a dot. | It would be read as ₹85. | Refuses the dot and asks again. | Stops and asks (asks again) |

### ₹500 a day because the survey report was late

Rule `SURVEY-LATE`. Source: [IRDAI policyholder circular, 5 September 2024](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf), Retail general insurance, 4(4) onwards. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted from the crash, not from when the surveyor was appointed | The crash is the date they remember. | The amount is too high. | Counts only from the surveyor's date. | Ruled out, with the reason |
| Entered the survey date before the crash | They picked the wrong row in the app. | Nonsense result. | The clash is shown when the insurer's dates are known. | Stops and asks (clash shown) |

### Personal accident cover for the owner-driver

Rule `OWNER-COVER`. Source: No official source found yet. Status: unverified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Claimed it for a friend who was driving | The premium was paid, so it feels like the car is covered. | The claim is refused. | Asks who was driving. | Ruled out, with the reason |
| Quoted ₹15 lakh from a website | Many insurer pages give that figure. | We have not read an official text for it. | The amount is withheld until an official source is read. The policy shows the real figure. | Possible, not promised |

### PMSBY cover for a lasting disability

Rule `PMSBY-HURT`. Source: [PMSBY claims procedure, 10 June 2021](https://www.Kotak.com/content/dam/Kotak/form/Revised-claim-procedure-PMSBY.pdf), 1, 3, notes 4 and 5. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Claimed for a broken leg that will heal | It is an accident cover. | Only permanent loss is paid. | Asks about permanent loss, in those words. | Ruled out, with the reason |
| Used a private hospital's certificate | That is where they were treated. | The form is sent back. | The steps name the civil surgeon. | Still likely |
| Answered 'both' meaning both injured but one recovered | The question came early in recovery. | The amount doubles wrongly. | Asks to confirm the reading, and the certificate decides. | Still likely (asks to confirm) |

## India: in hospital

### ESIC pay while off sick

Rule `ESIC-SICK`. Source: [Social Security (Central) Rules, 2026, G.S.R. 344(E)](https://egazette.gov.in/WriteReadData/2026/272366.pdf), 22(1), 22(2). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Went to a private hospital and got no ESI certificate | It was closer. | Without the certificate no day is paid. | The first paper and the first step are the certificate. | Still likely |
| Claimed this for an accident at work | Both are called ESIC leave. | 70% is paid instead of 90%. | Ruled out here, and points to the higher rate. | Ruled out, with the reason |
| Joined recently and assumed there is no cover | 78 days sounds final. | A valid claim is dropped. | The reason says newer workers need only half the days. | Ruled out, with the reason |

### ESIC pay after a work injury

Rule `ESIC-INJURY`. Source: [Social Security (Central) Rules, 2026, G.S.R. 344(E)](https://egazette.gov.in/WriteReadData/2026/272366.pdf), 22(5), 23. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Agreed not to report the accident | The employer promised to pay the bills. | There is no proof when the injury turns out to be lasting. | The first step is to get the accident recorded. | Still likely |
| Did not claim because they had just joined | Other ESIC payments need 78 days. | A valid claim is dropped. | The days are not asked, and the tip says there is no minimum. | Still likely |
| Accepted the board's percentage without question | It looks final. | The payment is too low for life. | Says an appeal is possible within 90 days. | Still likely |

### Employer's compensation for a work injury

Rule `WORK-INJURY`. Source: [Code on Social Security, 2020](https://egazette.gov.in/WriteReadData/2020/222111.pdf), 74, 76, 82. Status: partly.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Paid the hospital bill and never asked for it back | They think only wages are covered. | The largest cost is lost. | The amount names the cost of treatment, and a step says to keep the bills. | Possible, not promised |
| Told the supervisor but wrote nothing down | Everyone at work saw it. | Notice is disputed later. | The first step is written notice with a copy kept. | Possible, not promised |
| Claimed for a one-day bruise | It did happen at work. | The claim is refused. | Asks how long they were off work. | Ruled out, with the reason |

### Free hospital treatment under Ayushman Bharat (PM-JAY)

Rule `PMJAY`. Source: [PM-JAY press release, 22 December 2026](https://www.pib.gov.in/PressReleseDetailm.aspx?PRID=2353019&reg=48&lang=2), First paragraph. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Went to a hospital outside the scheme | It was the best-known one. | The whole bill is yours. | A step says to check the hospital in the official finder. | Still likely |
| Thought a pensioner aged 74 earns too much | It is known as a scheme for the poor. | ₹5 lakh of cover goes unused. | The question mentions 70 or older, and the tip says income does not matter. | Still likely |
| Showed the card after paying the bill | Nobody mentioned it at admission. | Money already paid is hard to get back. | Marked urgent, and the first step is the Ayushman desk. | Still likely |

### Cashless answer is late

Rule `CASHLESS-WAIT`. Source: [IRDAI health insurance circular, 29 May 2024](https://irdai.gov.in/documents/37343/365525/%e0%a4%b8%e0%a5%8d%e0%a4%b5%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%a5%e0%a5%8d%e0%a4%af+%e0%a4%ac%e0%a5%80%e0%a4%ae%e0%a4%be+%e0%a4%b5%e0%a5%8d%e0%a4%af%e0%a4%b5%e0%a4%b8%e0%a4%be%e0%a4%af+%e0%a4%aa%e0%a4%b0+%e0%a4%ae%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%9f%e0%a4%b0+%e0%a4%aa%e0%a4%b0%e0%a4%bf%e0%a4%aa%e0%a4%a4%e0%a5%8d%e0%a4%b0+_+Master+Circular++on+Health++Insurance+Business++29052024.pdf/5e707a91-b5de-1ec1-cf18-b66273a6839d?t=1716962621002&version=1.0), 15(b). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Typed 90 without a unit | They were counting minutes. | 90 hours or 90 minutes changes everything. | Asks which unit it is. | Stops and asks (picks a reading) |
| Counted from admission | That is when the wait began for them. | The insurer may have been asked much later. | The question is about when the insurer got the request. | Ruled out, with the reason |

### Extra hospital charge caused by a late discharge approval

Rule `DISCHARGE-COST`. Source: [IRDAI health insurance circular, 29 May 2024](https://irdai.gov.in/documents/37343/365525/%e0%a4%b8%e0%a5%8d%e0%a4%b5%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%a5%e0%a5%8d%e0%a4%af+%e0%a4%ac%e0%a5%80%e0%a4%ae%e0%a4%be+%e0%a4%b5%e0%a5%8d%e0%a4%af%e0%a4%b5%e0%a4%b8%e0%a4%be%e0%a4%af+%e0%a4%aa%e0%a4%b0+%e0%a4%ae%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%9f%e0%a4%b0+%e0%a4%aa%e0%a4%b0%e0%a4%bf%e0%a4%aa%e0%a4%a4%e0%a5%8d%e0%a4%b0+_+Master+Circular++on+Health++Insurance+Business++29052024.pdf/5e707a91-b5de-1ec1-cf18-b66273a6839d?t=1716962621002&version=1.0), 16(a), 16(b). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Entered the whole hospital bill | It is the only number on the page. | The demand would be wildly high. | The question asks only for the extra charge, on its own line. | Ruled out, with the reason |
| Blamed the insurer when the hospital sent the bill late | From the bed it is one long wait. | The insurer rightly refuses. | Time counts from when the hospital sent the final bill. | Ruled out, with the reason |

### Release of the body without delay

Rule `BODY-RELEASE`. Source: [IRDAI health insurance circular, 29 May 2024](https://irdai.gov.in/documents/37343/365525/%e0%a4%b8%e0%a5%8d%e0%a4%b5%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%a5%e0%a5%8d%e0%a4%af+%e0%a4%ac%e0%a5%80%e0%a4%ae%e0%a4%be+%e0%a4%b5%e0%a5%8d%e0%a4%af%e0%a4%b5%e0%a4%b8%e0%a4%be%e0%a4%af+%e0%a4%aa%e0%a4%b0+%e0%a4%ae%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%9f%e0%a4%b0+%e0%a4%aa%e0%a4%b0%e0%a4%bf%e0%a4%aa%e0%a4%a4%e0%a5%8d%e0%a4%b0+_+Master+Circular++on+Health++Insurance+Business++29052024.pdf/5e707a91-b5de-1ec1-cf18-b66273a6839d?t=1716962621002&version=1.0), 16(c). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Borrowed money to clear the bill first | They were told it is the only way. | Debt taken on in shock. | Marked urgent, and the first step is one phone call. | Still likely |
| Forgot to say the person was insured | The card belonged to the patient. | The insurer is never called. | Asks, and says where to look for a policy. | Possible, not promised |

### Claim refused for being late or for missing papers

Rule `WRONG-REFUSAL`. Source: [IRDAI policyholder circular, 5 September 2024](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf), Health claims. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Accepted a refusal given over the phone | It sounded final. | Nothing to appeal against. | Asks for the written reason, and says the insurer must give one. | Possible, not promised |
| Called a not-covered refusal 'missing papers' | The letter mentions both. | The wrong argument is made. | Two reasons match, so the person must pick one. | Stops and asks (picks a reading) |

### Refused for an undisclosed illness after five years of cover

Rule `FIVE-YEARS`. Source: [IRDAI health insurance circular, 29 May 2024](https://irdai.gov.in/documents/37343/365525/%e0%a4%b8%e0%a5%8d%e0%a4%b5%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%a5%e0%a5%8d%e0%a4%af+%e0%a4%ac%e0%a5%80%e0%a4%ae%e0%a4%be+%e0%a4%b5%e0%a5%8d%e0%a4%af%e0%a4%b5%e0%a4%b8%e0%a4%be%e0%a4%af+%e0%a4%aa%e0%a4%b0+%e0%a4%ae%e0%a4%be%e0%a4%b8%e0%a5%8d%e0%a4%9f%e0%a4%b0+%e0%a4%aa%e0%a4%b0%e0%a4%bf%e0%a4%aa%e0%a4%a4%e0%a5%8d%e0%a4%b0+_+Master+Circular++on+Health++Insurance+Business++29052024.pdf/5e707a91-b5de-1ec1-cf18-b66273a6839d?t=1716962621002&version=1.0), Moratorium. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Typed 5 for the time covered | They meant years. | Five months fails the test. | Asks whether it is months or years. | Stops and asks (picks a reading) |
| Counted only years with the current insurer | The policy number changed. | They seem short of five years. | The help text says to add cover moved from another insurer. | Ruled out, with the reason |
| Forgot a year when they did not renew | It was long ago. | A break can restart the count. | The question says 'without a break'. | Ruled out, with the reason |
| The insurer used the word fraud | Letters use strong words. | This protection does not cover fraud. | Fraud is a separate reason and is ruled out here. | Ruled out, with the reason |

## India: when an insurer refuses

### Free complaint to the Insurance Ombudsman

Rule `OMBUDSMAN`. Source: [Insurance Ombudsman](https://www.cioins.co.in/Complaint), Complaint conditions. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Went to the ombudsman before complaining to the insurer | They no longer trust the insurer. | The complaint is sent back. | Needs the date of the written complaint first. | Stops and asks |
| Counted a phone call as a complaint | They spent an hour on it. | There is no proof of the date. | The question says 'in writing'. | Ruled out, with the reason |
| Waited over a year after the insurer's answer | Grief, illness, or hope. | The one-year limit has passed. | The last day is worked out and shown early. | Ruled out, with the reason |
| Paid an agent a share to 'get the claim' | It looks complicated. | They lose part of the money for a free service. | Says filing is free and needs no agent. | Still likely |
| Entered a complaint date before the refusal | They complained about the delay earlier. | The time limits come out wrong. | The clash is shown and the result waits. | Stops and asks (clash shown) |

### ₹5,000 a day because an ombudsman award was not paid

Rule `AWARD-LATE`. Source: [IRDAI policyholder circular, 5 September 2024](https://www.caalley.com/irdai_mc/MC_Protection_of_Policyholders_interests_2024.pdf), Ombudsman awards, (i) to (iv). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted from the date printed on the award | It is the only date they have. | The 30 days run from when the insurer received it. | The question asks for the date the insurer got it. | Ruled out, with the reason |
| Did not know the insurer had appealed | Nobody told them. | The penalty may not apply. | Shown as possible until they find out. | Possible, not promised |

## India: money stuck with a bank

### ₹100 a day for a failed payment

Rule `PAY-FAILED`. Source: [RBI circular on failed transactions, 20 September 2019](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11693&Mode=0), Annex, items 1 to 8. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted ₹100 from the day of the payment | That is the day the money left. | The claim is too high and the bank turns it down. | Counts only from the day after the bank's time ended. | Still likely |
| Claimed while the bank still had time | The money is needed today. | The complaint is closed as too early. | The bank's last day is worked out for each kind of payment. | Ruled out, with the reason |
| Sent money to a wrong number and called it a failed payment | The money is gone either way. | Weeks lost on a claim that cannot work. | Asks whether it went to a wrong person. | Ruled out, with the reason |
| Forgot that the bank had paid part of it | The credit is small and has an odd name. | The same days are claimed twice. | What was already paid is taken off. | Still likely |
| Used the five-day limit for a transfer to a friend | Five days is the one most people have heard of. | Four days of money are missed. | A transfer to a person has one day. | Still likely |
| Kept counting after the refund | Nobody looked at the statement. | The amount is wrong. | The count stops on the day the money came back. | Still likely |
| Entered a refund date before the payment | Two entries were mixed up. | The delay would be nonsense. | The clash is shown and the result waits. | Stops and asks (clash shown) |

### ₹5,000 a day for late property papers

Rule `LOAN-PAPERS`. Source: [RBI Responsible Business Conduct Directions for commercial banks, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13140&Mode=0), 354 to 360. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted from the last instalment, though a small charge was still open | The big payment felt like the end. | The bank shows that the loan was not closed. | Asks for the day the loan was fully repaid. | Ruled out, with the reason |
| Asked for the money though the bank was waiting for a signature | The letter from the bank was not opened. | The claim fails. | Asks whose delay it was. | Ruled out, with the reason |
| Used 30 days for papers the bank had lost | Only the first line of the rule was read. | The amount is too high by ₹1.5 lakh. | Lost papers get 60 days. | Ruled out, with the reason |
| Took the papers and dropped the claim | It felt finished. | Money that was due is lost. | Late days still count after the papers are back. | Still likely |

### ₹5,000 a day for late gold or silver

Rule `LOAN-GOLD`. Source: [RBI Responsible Business Conduct Directions for commercial banks, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13140&Mode=0), 377, 378, 388. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted seven days on the calendar | Seven days sounds like a week. | The claim starts too early. | Sundays, the second and fourth Saturday and national holidays are left out. | Ruled out, with the reason |
| Never went to collect it | Work was busy. | The delay is not the bank's, so nothing is due. | Asks whose delay it was. | Ruled out, with the reason |

### ₹500 a day for a card that was not closed

Rule `CARD-CLOSE`. Source: [RBI Credit Card and Debit Card Directions, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13155&Mode=0), 19. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Asked to close it with ₹40 still due | The last bill was not checked. | The time never starts. | Asks whether all dues were paid. | Ruled out, with the reason |
| Stopped using the card and thought that closed it | Nobody charges a card that is not used. | Yearly fees keep coming. | Counts from the day you asked, so there must be a request. | Possible, not promised |
| Counted weekends in the seven days | The word 'working' was missed. | The claim is too early. | Only working days count. | Ruled out, with the reason |

### ₹100 a day for a slow credit report fix

Rule `CREDIT-REPORT`. Source: [RBI Credit Information Reporting Directions, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13154&Mode=0), 35. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counted from the day the mistake was seen | That is the day it began to hurt. | The claim is too early. | Counts from the first complaint. | Ruled out, with the reason |
| Complained that the score is too low | The score is the number people see. | This rule leaves that out, so the claim fails. | Asks whether it is only about the score. | Ruled out, with the reason |

### All the money back after a fraud

Rule `FRAUD-FULL`. Source: [RBI Responsible Business Conduct Directions for commercial banks, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13140&Mode=0), 67 to 75. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Waited for the branch to open on Monday | Banks feel like places, not phone numbers. | The three working days can run out. | The first step is a call today. | Ruled out, with the reason |
| Did not say that an OTP was shared | It feels like admitting a fault. | The bank finds it in its records and refuses everything. | Asks plainly, and shows what still applies. | Ruled out, with the reason |
| Entered the day they noticed as the day it happened | They saw it days later. | The dates do not match the statement. | The day of the payment and the day of the message are two questions. | Stops and asks (clash shown) |

### Most of the money back after a fraud

Rule `FRAUD-PART`. Source: [RBI Responsible Business Conduct Directions for commercial banks, 2025](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13140&Mode=0), 68 to 75. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Thought that one late day loses everything | The advice online says three days. | Nobody claims the rest. | Shows what is still due up to seven working days. | Still likely |
| Told the bank weeks later | The statement was never opened. | The bank's own policy decides. | Says so, and what to ask for. | Ruled out, with the reason |

### All the money back after a fraud, new rules

Rule `FRAUD-2027`. Source: [RBI directions on fraudulent electronic transactions, 24 June 2026](https://www.rbi.org.in/scripts/notificationuser.aspx?Id=13543), 76K to 76R. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Used the new rule for money taken in 2026 | The news is about the new rule. | The bank answers under the old one. | The date of the payment picks the rule. | Ruled out, with the reason |
| Shared an OTP and asked for all of it | The caller sounded like the bank. | The claim is refused. | Points to the small fraud payment instead. | Ruled out, with the reason |

### Up to ₹25,000 back, even if you were tricked

Rule `FRAUD-SMALL`. Source: [RBI directions on fraudulent electronic transactions, 24 June 2026](https://www.rbi.org.in/scripts/notificationuser.aspx?Id=13543), 76T, 76U, Annex II(1). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Told the bank and forgot 1930 | One call feels like enough. | The payment is refused. | Asks about both, with their dates. | Ruled out, with the reason |
| Asked for it after a loss of ₹60,000 | They hoped for a part. | The scheme leaves out larger losses. | The limit is checked first. | Ruled out, with the reason |
| Used it for a loss in 2026 | The scheme was already in the news. | It is refused. | The date of the payment is checked. | Ruled out, with the reason |

### A free complaint to the RBI Ombudsman

Rule `RBI-OMBUDSMAN`. Source: [RBI questions and answers on the Ombudsman Scheme, 2026](https://rbi.org.in/Scripts/FAQView.aspx?Id=153), questions on when and how to complain. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Went to the Ombudsman first | The bank never listens. | The complaint is closed without a look. | Asks for the date of the complaint to the bank. | Ruled out, with the reason |
| Waited out the 30 days after the bank had said no | Thirty days is the known rule. | Weeks are lost. | A bad answer opens the way at once. | Still likely |
| Complained only on the phone | The call centre said it was noted. | There is no date to show. | Asks for the date of the written complaint and says where to find it. | Possible, not promised |

## United States: after a death

### One-time $255 death payment

Rule `US-SSA-LUMP`. Source: [Social Security rules, 20 CFR 404.390 to 404.392](https://www.law.cornell.edu/cfr/text/20/404.391), 404.391(b). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| A brother paid for the funeral and expects the $255 | People call it a funeral payment. | They would apply and be refused. | Ruled out, with the reason. | Ruled out, with the reason |
| Lived apart but answers 'wife' | The words feel the same. | The payment may depend on a second test. | The choices ask about living together, and living apart is shown as possible. | Possible, not promised |
| Gives up because two years have passed | The limit sounds final. | A late claim with a good reason would be lost. | Shown as possible, with the exception. | Possible, not promised |

### Monthly survivor benefits for a husband, wife or ex

Rule `US-SSA-SPOUSE`. Source: [Social Security rules, 20 CFR 404.335, 404.336, 404.339 and 404.621](https://www.law.cornell.edu/cfr/text/20/404.335), 404.335(a), (c), (e). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| A 45-year-old parent of a small child assumes they are too young | Most people only hear about age 60. | Years of monthly payments would be missed. | Asks about a child in their care before ruling it out. | Still likely |
| A 45-year-old with no child in care expects it now | It is called a widow's benefit. | A wasted application. | Ruled out, and told when to come back. | Ruled out, with the reason |
| Married only 5 months and gives up | The 9-month rule sounds fixed. | An accidental death can still qualify. | Shown as possible, with the exceptions. | Possible, not promised |

### Monthly survivor benefits for a child

Rule `US-SSA-CHILD`. Source: [Social Security rules, 20 CFR 404.350, 404.367 and 404.621](https://www.law.cornell.edu/cfr/text/20/404.350), 404.350(a). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Waits a year to apply for the child | Grief, and nobody mentions back pay limits. | Months of payments are lost. | A date shows when months start being lost. | Still likely |
| Counts a 20-year-old college student | The rule says student. | The claim would be refused. | The question says high school. | Ruled out, with the reason |

### Burial allowance for a veteran

Rule `US-VA-BURIAL`. Source: [VA page on burial allowances](https://www.va.gov/burials-memorials/veterans-burial-allowance/), Time limit; allowance amounts. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Uses last year's rate | Old amounts stay on many websites. | The family expects the wrong sum. | The amount follows the date of death. | Still likely |
| Thinks every veteran's family gets it | Service alone feels like enough. | False hope. | Ruled out unless there is a service link or VA pay, claim or care. | Ruled out, with the reason |
| Does not know if service caused the death | The certificate rarely says so. | Up to $2,000 could be missed. | No amount is guessed. It says what to check. | Still likely |

### Monthly compensation for a veteran's husband or wife

Rule `US-VA-DIC`. Source: [VA page on survivor compensation rates, from 1 December 2026](https://www.va.gov/family-and-caregiver-benefits/survivor-compensation/dependency-indemnity-compensation/survivor-rates/), Surviving spouse rates. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Files 14 months after the death | Nobody mentions the one-year point. | A year of back pay is lost. | The date is shown as passed, and the claim stays open. | Still likely |
| Assumes any veteran's widow gets it | It is confused with the VA pension. | A long claim that fails. | Ruled out without a service link or total disability. | Ruled out, with the reason |

### Keep the family's health cover for up to 36 months

Rule `US-COBRA`. Source: [Federal law, 29 U.S.C. 1162 and 1165](https://www.law.cornell.edu/uscode/text/29/1165), 1165(a)(1). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Lets the notice sit unopened | The post piles up after a death. | The family loses its cover. | The last day is worked out from the notice. | Possible, not promised |
| Expects a small shop's plan to follow this rule | All job plans look alike. | They would argue the wrong law. | Ruled out, and pointed to the state rule. | Ruled out, with the reason |

### Free search for lost accounts and policies

Rule `US-UNCLAIMED`. Source: [USA.gov page on unclaimed money](https://www.usa.gov/unclaimed-money), Search by state. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Searches only the last state they lived in | That is where the papers are. | An old account elsewhere stays lost. | The step says every state. | Possible, not promised |
| Expects money for certain | Adverts promise it. | Disappointment, or a paid scam. | Never shown as likely. | Possible, not promised |

## United States: after a road crash

### New York no-fault cover for medical bills and lost pay

Rule `US-NY-NOFAULT`. Source: [New York Department of Financial Services, no-fault questions](https://www.dfs.ny.gov/consumers/auto_insurance/nofault_faqs), When and where should I file. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Waits to see who was at fault | That is how other claims work. | The 30 days run out. | No question about fault, and the last day is shown. | Still likely |
| A hit-and-run victim gives up | There is no car to claim from. | Medical bills go unpaid. | The steps name the household policy and MVAIC. | Still likely |
| Notices the limit six weeks later | They were in hospital. | They drop a claim that may still count. | Shown as possible, with the late reason rule. | Possible, not promised |

### Your own policy's injury cover

Rule `US-STATE-CAR`. Source: none yet, so no amount or date is shown. Status: unverified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Uses New York's 30 days in another state | The first search result says 30 days. | A shorter limit is missed. | No date is shown for a state we have not checked. | Possible, not promised |
| Does not know the state yet | The call came from a relative. | The wrong rule would be used. | Asks for the state first. | Stops and asks |

## United States: in hospital

### Emergency check and care before any talk of money

Rule `US-ER`. Source: [Federal law, 42 U.S.C. 1395dd](https://www.law.cornell.edu/uscode/text/42/1395dd), (a), (b), (h). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Stays home because they have no insurance | Fear of the bill. | A life could be lost. | Shown first, and it never asks about insurance. | Still likely |
| Reads this as free care | The rule talks about payment. | A shock when the bill comes. | The result says a bill can still come. | Still likely |

### No extra charge for out-of-network emergency care

Rule `US-SURPRISE`. Source: [CMS page on medical bill rights, and 45 CFR 149.410](https://www.cms.gov/initiatives/your-patient-rights/medical-bill-rights/know-your-rights/insurance), Emergency room care. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Pays the whole bill to avoid trouble | It looks official. | Money that was never owed. | Shown as likely, with 'do not pay the extra part yet'. | Still likely |
| Forgets they signed a form in the ER | People sign many papers. | Part of the protection may be gone. | Asked before the result can be likely. | Possible, not promised |

### Appeal a refused health claim

Rule `US-APPEAL`. Source: [HealthCare.gov page on internal appeals](https://www.healthcare.gov/appeal-insurance-company-decision/internal-appeals/), Internal appeals. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Counts from the hospital visit | It is the date they remember. | They think they are late, or miss the day. | Asks for the day the refusal arrived. | Stops and asks |
| Uses this for Medicare | All denials look alike. | A shorter limit is missed. | Ruled out, with a warning about shorter limits. | Ruled out, with the reason |

### Outside review of a refused health claim

Rule `US-REVIEW`. Source: [HealthCare.gov page on external review](https://www.healthcare.gov/appeal-insurance-company-decision/external-review/), External review. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Stops after the first appeal fails | It feels final. | The binding outside decision is never asked for. | Shown as the next step, with its last day. | Still likely |
| Skips the plan's own appeal | They do not trust the plan. | The review is sent back. | Ruled out until the plan has answered. | Ruled out, with the reason |

### Dispute a bill far above its estimate

Rule `US-ESTIMATE`. Source: [CMS page on disputing a bill, and 45 CFR 149.620](https://www.cms.gov/initiatives/your-patient-rights/medical-bill-rights/get-help/dispute-bill), How you qualify. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Adds up several providers to reach $400 | The total is what hurts. | The dispute is thrown out. | The question asks about one provider. | Ruled out, with the reason |
| Waits for the second reminder | The first bill felt like a mistake. | The 120 days run out. | Counts from the first bill. | Ruled out, with the reason |

### Free or cheaper care under the hospital's own policy

Rule `US-CHARITY`. Source: [IRS rules for nonprofit hospitals, 26 CFR 1.501(r)-1, -4 and -6](https://www.law.cornell.edu/cfr/text/26/1.501(r)-1), 1.501(r)-1(b)(3). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Thinks insured people cannot apply | Charity sounds like it is for the uninsured. | A large deductible goes unhelped. | The rule never asks about insurance. | Possible, not promised |
| Puts it on a credit card first | They want the calls to stop. | Paid debt is harder to undo. | The step says to ask for the form first. | Possible, not promised |

### Up to 12 weeks off work with your job kept

Rule `US-FMLA`. Source: [Labor Department rules, 29 CFR 825.110 and 825.302](https://www.law.cornell.edu/cfr/text/29/825.110), 825.110(a). Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Expects the leave to be paid | It is called a benefit. | Rent is due with no pay. | The result says it is unpaid. | Still likely |
| Takes leave for a sister | She is close family. | Absence without protection. | Ruled out, with a pointer to state rules. | Ruled out, with the reason |

## United States: after any of these

### Help with costs after a crime

Rule `US-CRIME`. Source: [Office for Victims of Crime](https://ovc.ojp.gov/topics/victim-compensation), Crime victim compensation. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Does not think of a drunk driver as a crime | It is filed as a crash. | The program is never asked. | The question names drunk driving and hit and run. | Possible, not promised |
| Applies in their home state | That is where they live. | The claim goes to the wrong office. | The step names the state where it happened. | Possible, not promised |

## Canada: after a death

### One-time death benefit

Rule `CA-CPP-DEATH`. Source: [Canada.ca page on the CPP death benefit](https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-death-benefit.html), Steps 1 to 5. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Expects CA$5,000 although a widow survives | News stories said it doubled. | The family budgets for money that will not come. | The top-up needs both conditions. | Still likely |
| Expects the top-up for a death in 2024 | The change is widely shared without its date. | A wrong sum. | The amount follows the date of death. | Still likely |
| Applies to CPP for someone who worked in Quebec | The plans look the same. | Weeks are lost. | Stopped, and sent to Retraite Québec. | Ruled out, with the reason |

### Monthly survivor's pension

Rule `CA-CPP-SURVIVOR`. Source: [Canada.ca page on the survivor's pension](https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-survivor-pension.html), Eligibility; back payments. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Does not apply because they plan to remarry | Older rules ended it. | A pension for life is lost. | The steps say remarriage does not end it. | Still likely |
| Separated for years and assumes nothing is due | It feels over. | A pension is missed. | Shown as possible when there was no other partner. | Possible, not promised |
| Reads the top amount as their amount | Websites show only the maximum. | The payment is a shock. | Always shown as 'up to'. | Still likely |

### Monthly children's benefit

Rule `CA-CPP-CHILD`. Source: [Canada.ca page on the children's benefit](https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-childrens-benefit.html), Eligibility; amounts. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Stops at 18 | Most child benefits do. | Up to seven years of payments are missed. | The question names students up to 25. | Still likely |
| Waits 14 months | Nobody mentioned back pay limits. | Months are lost. | The date is shown as passed, and the claim stays open. | Still likely |

### Search for a lost life insurance policy

Rule `CA-LIFE-SEARCH`. Source: [OmbudService for Life and Health Insurance](https://olhi-oap.ca/en/search-for-a-policy/search-for-a-policy-of-a-deceased-person/), Conditions. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Asks in the first month | They want to be quick. | The request is sent back. | Says when the search opens. | Ruled out, with the reason |
| Takes silence as an answer in progress | Most offices reply. | They wait for a letter that never comes. | Says you hear back only if something is found. | Possible, not promised |

## Canada: after a road crash

### British Columbia crash death benefits

Rule `CA-BC-DEATH`. Source: [ICBC page on a death in a crash](https://www.icbc.com/claims/injury/if-the-crash-resulted-in-a-death), Funeral; counselling. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Waits to find out who was at fault | That is how courts work. | The family pays the funeral alone. | No question about fault. | Possible, not promised |
| Throws away funeral receipts | The insurer will know the cost. | Costs cannot be repaid. | The step says keep every receipt. | Possible, not promised |

### Accident benefits from the car insurer

Rule `CA-CAR-OTHER`. Source: none yet, so no amount or date is shown. Status: unverified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Relies on Ontario amounts from before July 2026 | Old pages rank first. | Benefits they no longer have. | No amount is shown, and the change is named. | Possible, not promised |
| Does not say which province | It seems obvious to them. | The wrong rule would be used. | Asks first. | Stops and asks |

## Canada: in hospital

### Sickness benefits for up to 26 weeks

Rule `CA-EI-SICK`. Source: [Canada.ca pages on EI sickness benefits](https://www.canada.ca/en/services/benefits/ei/ei-sickness/apply.html), Apply; qualify; how much. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Waits for the employer's paper before applying | The form asks for it. | Benefits are lost after four weeks. | The step says apply without it. | Still likely |
| Applies six weeks late and gives up | The page says you may lose benefits. | Money that could still be paid is lost. | Shown as possible, not ruled out. | Possible, not promised |

### Benefits while you care for someone

Rule `CA-EI-CARE`. Source: [Canada.ca pages on EI caregiving benefits](https://www.canada.ca/en/services/benefits/ei/caregiving.html), Maximum weeks payable. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Two parents think only one can claim | The form has one name. | Weeks are left unused. | The step says the weeks can be shared. | Still likely |
| Expects 35 weeks for a parent | The longest number is the one people remember. | Unpaid leave they did not plan for. | The weeks follow who needs the care. | Still likely |

### Monthly disability benefit

Rule `CA-CPP-DISABILITY`. Source: [Canada.ca pages on CPP disability](https://www.canada.ca/en/services/benefits/publicpensions/cpp-disability-benefit/eligibility.html), Eligibility; amounts. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Applies because they cannot do their own job | Private insurance uses that test. | A long wait, then a refusal. | The question says any job. | Ruled out, with the reason |
| Is 66 and applies | The illness is real. | A wasted application. | Ruled out by age. | Ruled out, with the reason |

## Canada: after any of these

### Ask for a refused benefit to be looked at again

Rule `CA-REFUSED`. Source: [Canada.ca page on what happens after you apply for EI](https://www.canada.ca/en/services/benefits/ei/ei-sickness/after-applying.html), Reconsideration; for CPP disability see its own page. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Uses the 90 days of CPP for an EI refusal | Both letters come from Service Canada. | The EI limit of 30 days is missed. | Each kind has its own last day. | Still likely |
| Thinks a CPP refusal must be answered in 30 days and gives up | They read the EI page. | A right is lost. | Shows 90 days for CPP disability. | Still likely |

### Free outside look at an insurer's refusal

Rule `CA-OLHI`. Source: [OmbudService for Life and Health Insurance](https://olhi-oap.ca/en/complaints/), Complaints. Status: verified.

| What they did | Why | What it could cost | What stops it | Result |
| --- | --- | --- | --- | --- |
| Goes to OLHI straight after the first refusal | They have had enough of the insurer. | OLHI sends them back. | Ruled out until the final letter or 90 days. | Ruled out, with the reason |
| Pays a firm to write the complaint | It looks legal. | Money spent for a free service. | The result says there is no fee. | Still likely |
