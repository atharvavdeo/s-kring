## It started with a bike on the wrong side of the road

I was in my car when a bike came towards me from the wrong side of the road and crashed into my side door. Then the rider drove away.

The crash was over in a moment. The claim was not.

There were three applications to fill in. They wanted my policy details, and I did not know them. So I sat down and went through hundreds of printed pages by hand, looking for what my own policy said. Then came the phone calls, to the same people, again and again.

Apps such as Acko, and others like it, did not end the chase. I was still the one following up, all the time, and I still had no guarantee that the insurance would pay.

One question stayed with me. All of this was for one car door. What happens to a family that has to do all this in the week after a death?

That question became **säkring**. The word is Swedish for a fuse, the small part that protects everything else.

## What it does

You tell säkring once what happened, in your own language. It could be a road crash, a hospital stay, a death, or money stuck with a bank. It reads the facts back to you and waits for your yes. Then it shows you:

- who may owe you money, and how strong each claim looks
- the last date for each claim, and the dates that the insurer, the hospital or the police must meet
- the papers to gather, and which claim needs each one
- letters and forms filled with what you already said, for you to check and send

When I type in a crash like mine, with an injury added, it finds a payment that is very easy to miss. In India a government scheme pays ₹50,000 for a serious injury in a hit and run, and ₹2 lakh for a death, even when nobody knows who the driver was.

## How it grew, one question at a time

**First we asked what happens, and why.** Before writing any code we drew a map of who owes whom. For every payment we asked who pays, what they need, how long they have, and what usually goes wrong. The same mistakes kept appearing: a person repairs the car before the insurer has seen it, trusts an old amount on an old web page, or misses a date that nobody mentioned.

**Then came a simple bot.** You described the accident and it answered. It was pleasant to talk to, and it could not be trusted. A language model will give you a confident date or a confident amount whether or not it has one, and in insurance a wrong date can cost you the whole claim.

**So we went looking for the truth, with a scraper.** It reads official pages and drafts rules from them. We tried it on eight countries. In France it read 295 pages and drafted 23 rules, and we approved none of them, because no person had checked them yet. The scraper turned out to be a good finder and a poor judge, and that decided the design of everything after it.

**The rules moved into code.** säkring now holds 88 rules, each tied to its official source and the date we checked it. We also wrote down 257 mistakes that people and machines make with those rules, and the engine is tested against them. The AI listens, asks and explains. It never decides who is owed what. The same facts give the same answer every time.

**Then the offices got their own agents.** Säkring Babu works for the family. Bima Didi answers for an insurer, Gaadi Bhaiya for a transport office and Khata Kaka for a bank, each on its own website. If you know the other car's number, Säkring Babu asks your permission, asks Gaadi Bhaiya who insured it that day, and brings the answer back for you to approve. Nobody has to pick up a phone. The three offices are samples with invented records, because no real insurer runs such an agent yet. We wanted to show what it feels like when one does.

## The story behind each feature

Most features began as something that went wrong, for me or for someone in a worse place.

- **I could not find my policy details.** Now you can photograph the policy, and säkring reads the number, the dates and the cover inside your browser.
- **I went through hundreds of papers.** Now each paper has a place, and each claim says which papers it needs.
- **A family may not know which policies exist.** Now a bank statement is enough to start. säkring finds old insurance payments in it, even the ₹436 a year that pays for a ₹2 lakh life cover.
- **Policies are hard to compare.** Now you can ask by budget, age and insurer across 1,107 Indian policies. We earn nothing and never say which one to buy.
- **Insurance pages and forms are hard to read.** Now a Chrome extension explains an insurer's page, points to the exact words and fills in the form. It never presses submit.
- **Many families do not read English.** Now the pages open in 11 Indian languages, and you can speak instead of typing.
- **Someone may be standing beside the road right now.** So one button shows the first steps, with the emergency number on top.

## What I learned

**About handling a policy**

- "I have car insurance" can mean two different things. A third-party policy pays for the harm you do to others and nothing for your own car. For your own door you need own damage cover.
- Tell the insurer before you repair anything. If the car is already repaired, the surveyor has nothing to inspect.
- Keep four things where your family can find them: the policy number, the kind of cover, the last day and the claims number.

**About how insurance works**

- The government sets the price of third-party cover, and it is the same at every insurer. For a 1,200 cc car it is ₹3,416 a year before tax. Only the price of covering your own car changes from company to company, and no insurer in our data publishes it.
- The insurer has deadlines too. For a car loss of ₹50,000 or more, it must appoint a surveyor within a day. The surveyor has 15 days to report, and the insurer then has 7 days to decide. Following up is much easier when you can name the date they missed.
- A health insurer must answer a cashless request within one hour. After 60 months of cover without a break, it can no longer refuse a claim for an illness you did not mention, unless it proves fraud.
- The money sits with many institutions, and each one tells you only about its own part. A family that does not know whom to ask may never ask.

**About building it**

- IndexedDB, the small database inside every browser, did more for privacy than any promise could. When you choose to keep your case, it stays there with its photos and PDFs, locked with AES-256. We have no database of people, so there is no such database to leak. It also has a cost. Clear your browser and the case is gone, so you can save or share a summary of it first.
- The hardest screen to design is the calm one. Our first version showed 1,467 words at once. The same case now shows about 120.

## The challenges we ran into

- **Bad scans.** Real papers are crooked, dark and folded. We tested with invented policies photographed badly on purpose. 181 of 186 values were read correctly, and none of the wrong ones was marked as certain.
- **A free AI that is sometimes slow.** When it takes too long, plain code writes the reply and says so. Nobody is left waiting without an answer.
- **Trust between agents.** An answer from another website is only a claim. Code reads it, the page asks you about it, and nothing changes until you say yes.
- **Data that looks complete and is not.** Two car insurers once vanished from our list because their policies had "with Add-ons" in the name. Now, when we have no policy from an insurer you name, the page tells you.

## What I am proud of

säkring runs in the browser with no account, no cost and no key. 727 tests guard its rules and its code. Mostly, I am proud that it answers in minutes what I searched hundreds of pages for.

I built it with Claude Code as my coding partner. That is part of the story as well. A bike hit my car, and with the help of AI that became something a stranger can use on a far worse day.

## What comes next

A lawyer should check the rules, since none has yet. After that I would like one real insurer to open one real agent, so that the next person whose car is hit tells the story once and then goes home.

*säkring gives general information, not legal or financial advice.*
