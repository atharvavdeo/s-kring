// The stand-in for the model. When the free model is out of messages, busy or has no key, this answers
// instead, in the model's own format, so the page still runs the same agents, the same page actions, the
// same confirmation and the same offices. It is code: it picks the next tool by rules and never invents a fact.
import { PACKS } from "../engine/packs/index.js";
import { read } from "../engine/parse.js";
import { todayInIndia } from "../engine/dates.js";
import { dateIn, insuredIn, numbersIn, pieceFor, plainYesNo, readStory, thingsIn, wantsNew } from "../sites/desk/js/story.js";
import { readShop } from "../sites/desk/js/shop.js";
import { guideAbout } from "../sites/desk/js/guides.js";

const textOf = c => typeof c === "string" ? c : Array.isArray(c) ? c.map(x => x?.text || "").join(" ") : "";
const parse = s => { try { return JSON.parse(s); } catch { return s; } };
const call = (name, args = {}) => ({ call: { name, args } });
const tell = (...lines) => ({ lines: lines.flat().filter(Boolean) });
const low = s => String(s || "").toLowerCase().replace(/[’ʼ]/g, "'").replace(/\s+/g, " ").trim();
const sentence = s => { const t = String(s || "").trim(); return !t || /[.?!।:]$/.test(t) ? t : `${t}.`; };

// What was asked, and what has been done about it since.
function readTurn(messages) {
  const at = messages.findLastIndex(m => m?.role === "user"), names = {}, done = [];
  for (const m of messages.slice(at + 1)) {
    for (const c of m.tool_calls || []) names[c.id] = { name: c.function?.name, args: parse(c.function?.arguments || "{}") };
    if (m.role !== "tool") continue;
    const seen = names[m.tool_call_id] || {}, raw = parse(textOf(m.content)), wrapped = raw && typeof raw === "object" && "status" in raw && "action" in raw;
    done.push({ name: m.name || seen.name, args: seen.args || {}, status: wrapped ? raw.status : typeof raw === "string" && /^Error/.test(raw) ? "error" : "succeeded", result: wrapped ? raw.result ?? {} : raw });
  }
  const said = messages.slice(0, at + 1).filter(m => m.role === "user").map(m => textOf(m.content)), told = messages.slice(0, Math.max(at, 0)).filter(m => m.role === "assistant" && m.content).map(m => textOf(m.content));
  return { text: said.at(-1) || "", earlier: said.slice(0, -1), before: told.at(-1) || "", told, done, last: name => done.findLast(d => d.name === name) };
}

// ---------------------------------------------------------------- the main desk
const PLATE = /\b([a-z]{2})[ -]?(\d{1,2})[ -]?([a-z]{1,3})[ -]?(\d{4})\b/i;
const ASK = {
  ill: /\b(chest pain|can'?t breathe|cannot breathe|not breathing|unconscious|heavy bleeding|having a (?:stroke|heart attack))\b|सीने में दर्द|साँस नहीं/, dose: /\b(tablets?|medicines?|dose|dosage|pills?)\b/,
  chance: /\b(chances?|how likely|likely to (get|be)|probab\w*|will (they|it) (pay|be (paid|approved|accepted))|get approved|improve|stronger|strengthen)\b|संभावना|कितना चांस/, explain: /\b(why|explain|tell me (more )?about|how (do|can|should) (i|we) (claim|file|apply|get)|more about|details? (of|about|on))\b/, letter: /\b(letters?|write to|complaint|application)\b/, papers: /\b(papers?|documents?)\b|कागज़?ात|दस्तावेज/, form: /\b(forms?|pdf)\b/,
  dates: /\b(last dates?|dead ?lines?|by when|dates?|how long do (i|we) have|kab tak)\b|कब तक|तारीख/, much: /\bhow much\b|\bwhat (will|can|do|could|may|am|are|should) (i|we) (get|claim|be owed|owed|receive)\b|\bowed\b|\bresults?\b|\bkitn[aei]\b|कितन|पैसे मिल/, next: /\bwhat (should|do|can|must|to) (i|we)?\b|\b(what now|what next|next steps?|where do i start|help me)\b|\bwhat(?:'s| is| comes)? (?:the )?(?:first|next)\b|क्या कर/,
  policy: /\b(policy|policies|plan)\b/, hospital: /\bhospitals?\b.*\b(cashless|network|list|near|which|find)\b|\b(which|cashless|network|find)\b.*\bhospitals?\b/, thanks: /^(thanks?|thank you|ok thanks|shukriya|dhanyavaad|धन्यवाद|शुक्रिया)\b/, hello: /^(hi|hello|hey|namaste|नमस्ते|good (morning|afternoon|evening))\b[ .!]*$/, who: /\b(who|what) are you\b|\bare you (an? )?(ai|robot|bot|human|person)\b/, now: /\b(just now|right now|happened now|minutes? ago|an? hour ago|abhi)\b|अभी/,
  settle: /\b(settle\w*|offers?|offering|sign(?:ed)? (?:a |the )?(?:paper|today)|compromise)\b/, offices: /\bgaadi bhaiya\b|\btransport office\b|\bpalash\b/, insurer: /\bbima didi\b|\bkestrel\b/, bank: /\bkhata kaka\b|\bneem tree\b|\bnt-?\d{4}\b/,
};
// Someone who says they want to die. Only about the speaker: "my brother died by suicide" is news of a death.
const DESPAIR = new RegExp([
  "\\b(?:i|i'm|im) (?:[\\w']+ ){0,4}(?:want|wanna|wish|going|like|ready|plan|planning) (?:to )?(?:just )?(?:die|be dead|end it all|end my life|join (?:him|her|them))\\b", "\\b(?:want to|wanna|wish i could|wish to) (?:just )?die\\b", "\\b(?:kill(?:ing)?|hurt(?:ing)?|harm(?:ing)?) myself\\b", "\\bend(?:ing)? my (?:own )?life\\b", "\\b(?:i'm|im|i am|feel(?:ing)?) suicidal\\b", "\\b(?:think(?:ing)? (?:of|about)|considering|want to commit|going to commit) suicide\\b", "\\bno (?:reason|point) (?:to|in) liv(?:e|ing)\\b", "\\b(?:don't|do not) want to (?:live|be alive)\\b", "\\bcan(?:'t|not) (?:live|go on) (?:like this|anymore|any more|without (?:him|her|them|you))\\b", "\\bbetter off dead\\b",
  "\\b(?:marna|mar jana|mar jaana) chaht[aei]\\b", "\\b(?:jeena|jina) nah?i+n? chaht[aei]\\b", "\\bkhud ?kushi kar(?:ne|na|lu|loon|lunga|lungi)\\b", "मरना चाहत", "मर जाना चाहत", "जीना नहीं चाहत", "जीने का मन नहीं", "आत्महत्या कर(?:ना|ने|लूँ|लूं| लूँ| लूं)", "मरायचं", "मरायचे", "जगायचं नाही", "মরতে চাই", "বাঁচতে চাই না", "சாக வேண்டும்", "சாகணும்", "வாழ விரும்பவில்லை", "చనిపోవాలని", "చావాలని", "મરવું છે", "મરી જવું", "ಸಾಯಬೇಕು", "മരിക്കണം", "ਮਰਨਾ ਚਾਹੁੰ", "ମରିବାକୁ ଚାହ", "مرنا چاہت", "\\bje veux (?:mourir|en finir)\\b", "\\bquiero (?:morir|morirme|suicidarme)\\b", "\\bno quiero vivir\\b"].join("|"));
const LINE = { IN: "Call Tele-MANAS on 14416. It is free and open day and night.", US: "Call or text 988. It is free and open day and night.", CA: "Call or text 988. It is free and open day and night." };
// Words that show the person is tired of us, or says they answered already.
const FED_UP = /\b(useless|stupid|idiot|dumb|rubbish|garbage|hate (?:you|this)|not helping|waste of time|bakwas|bekaar|nonsense)\b|बेकार|बकवास/, TOLD_YOU = /\b(?:already (?:told|said|answered|gave)|told you|said (?:that|it|so) (?:already|before))\b|बता चुक|बताया तो/;
// "How do I ...", a policy that cannot be found, and the three windows the page can open.
const HOW = /\b(how|which|what) (do|can|should|to|photos?|pictures?|must)\b|\btips\b|कैसे|\bkaise\b/, STRONG = /\b(strengthen|stronger|improve|better)\b.{0,30}\b(policy|policies|cover|insurance)\b|\b(policy|policies|cover|insurance)\b.{0,30}\b(strengthen|stronger|improve|better)\b/;
const LOST = /\b(lost|forgotten|misplaced|can'?t find|cannot find|half[- ]remember\w*|(don'?t|do not) (know|remember) (which|what|the name))\b.{0,60}\b(policy|policies|insurance|insurer|company)\b|\b(policy|policies|insurance)\b.{0,40}\b(lost|missing|forgotten|cannot be found|can'?t find)\b|\b(called|named) [^.?]{0,30}\bsomething\b|\b(lic|insurance|policy) something\b/;
const BOXES = [["reminders", /\b(remind(er|ers)?)\b|\bemail me (when|before)\b|याद दिला/], ["family_member", /\badd\b.{0,20}\b(family|wife|husband|mother|father|son|daughter|brother|sister|parents?|relative)\b/], ["share", /\bwhats ?app\b|\btelegram\b/]];
const COUNTRY = [["US", /\b(the us\b|in us\b|usa|estados unidos|états-unis|u\.s\.a?\.?|united states|america|texas|california|florida|new york)\b/], ["CA", /\b(canada|ontario|québec|quebec|alberta|toronto|vancouver)\b/], ["IN", /\b(india|inde|bharat|mumbai|delhi|bengaluru|bangalore|chennai|kolkata|pune|hyderabad)\b/]];

// The visitor's answer to the question on the page, if their words can be read as one.
function asAnswer(text, next, facts) {
  if (!next) return [];
  if (next.checklist) {
    const things = next.checklist.map(c => ({ fact: c.detail, label: c.about })), { yes, no } = thingsIn(text, things), none = /^(none|nothing|no|no one|nahi+n?|नहीं)\b/.test(low(text)) && !yes.length, all = /^(all|everything|all of (them|these))\b/.test(low(text));
    if (all) return things.map(t => ({ detail: t.fact, said: "yes" }));
    if (!yes.length && !no.length && !none) return [];
    const only = none || /\b(only|just|nothing else|bas|sirf)\b/.test(low(text));
    return things.filter(t => yes.includes(t.fact) || no.includes(t.fact) || only).map(t => ({ detail: t.fact, said: yes.includes(t.fact) ? "yes" : "no" }));
  }
  const def = facts[next.detail]; if (!def) return [];
  const usable = said => said && ["ok", "confirm", "choose", "unknown"].includes(read(def, String(said), { today: todayInIndia() }).status);
  if (def.type === "yesno") { const y = plainYesNo(text); if (y !== null) return [{ detail: next.detail, said: y ? "yes" : "no" }]; }
  if (def.type === "choice") { const [n, ...more] = numbersIn(text, def.options.length); if (n && !more.length) return [{ detail: next.detail, said: def.options[n - 1].id }]; }
  if (usable(text) && text.length < 80) return [{ detail: next.detail, said: text }];
  const part = pieceFor(def.type, text); return usable(part) ? [{ detail: next.detail, said: part }] : [];
}
const question = (n, tr) => !n ? [] : n.clash ? [tr("Two answers do not fit together."), tr(n.clash)] : n.checklist ? [`${tr(n.ask)} ${n.checklist.map(c => tr(c.about)).join(", ")}.`] : [tr(n.ask) + (n.options?.length ? `\n${n.options.map((o, i) => `${i + 1}. ${tr(o)}`).join("\n")}` : "")];
const rows = (results, tr) => results.slice(0, 3).map(r => `- **${tr(r.title)}**${r.amount && r.amount.length < 160 ? `: ${tr(sentence(r.amount))}` : ""}`);
function firstDate(results, tr) { for (const r of results) for (const d of r.your_dates || []) if (!/\(passed\)$/.test(d)) return [`${tr("Your first date:")} ${tr(sentence(d))}`]; return []; }
const found = (s, tr) => s.results?.length ? [tr("This may be owed. The payer decides."), rows(s.results, tr).join("\n"), ...(s.results.length > 3 ? [tr("There is more under Results on the page.")] : []), ...firstDate(s.results, tr)] : s.one_answer_away?.length ? [`${tr("One more answer could open this:")} ${s.one_answer_away.slice(0, 3).map(r => tr(r.title)).join("; ")}.`] : [];
// The result a sentence is about: the one that shares most of its words with it.
function about(text, results) {
  const words = low(text).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !/^(the|and|for|why|how|what|about|letter|write|explain|tell|claim|please|can|you|this|that|from|with|get|papers|form)$/.test(w));
  const best = results.map(r => ({ r, n: words.filter(w => low(`${r.title} ${r.payer} ${r.id}`).includes(w)).length })).sort((a, b) => b.n - a.n)[0];
  return best?.n ? best.r : null;
}
// "Does it cover dengue?": the points of the open policy that share a word with the question.
const COVERS = /\b(?:does|do|will|is|are|what)\b.{0,40}\b(?:cover(?:s|ed)?|include[sd]?|exclude[sd]?|waiting|co-?pay|room rent|pays? for)\b/;
function pointsOn(text, policy) {
  const words = low(text).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !/^(?:does|will|the|this|that|what|with|and|for|are|cover(?:s|ed)?|include[sd]?|policy|plan|pays?|insurance|there|any|how|much|long|period)$/.test(w));
  return words.length ? policy.points.filter(p => words.some(w => low(`${p.about} ${p.say}`).includes(w))).slice(0, 4) : null;
}
const officeSays = (who, d) => d.status === "error" || /^(The user declined|Skipped|Error)/.test(String(d.result)) ? tell(`${who} did not answer, so nothing came from there.`) : tell(`**${who}** says:`, String(typeof d.result === "string" ? d.result : d.result?.text ?? d.result?.content ?? "").trim() || "Nothing.");

function babu(turn, { tr, tool }) {
  const { text, before, earlier, done, last } = turn, t = low(text), moved = last("website_choose_country"), lastCase = done.findLastIndex(d => d.name === "website_get_case");
  // This comes before everything, and it does not wait for the page. The number needs the country, so the page is read first if it can be.
  if (DESPAIR.test(t) && lastCase >= 0) { const at = Object.keys(PACKS).find(c => PACKS[c].name === done[lastCase].result?.country) || "IN"; return { ...tell(tr("I am so sorry. You do not have to carry this alone."), `${tr("Please talk to someone now.")} **${tr(LINE[at])}**`, `${tr("If you may hurt yourself, call this number or go to the nearest hospital:")} ${done[lastCase].result?.emergency_number || "112"}. ${tr("If you can, ask someone to sit with you.")}`, tr("The papers can wait. When you are ready, I will help you with them.")), plain: true }; }
  if (lastCase < 0 || (moved && done.indexOf(moved) > lastCase)) return call("website_get_case");
  const s = lastCase >= 0 ? done[lastCase].result : null, noted = last("website_note_details");
  if (!s || typeof s !== "object" || !s.details_you_can_note) return tell(tr("I could not read the page just now. Please use the questions on the page."));
  const now = noted?.result?.results ? { ...s, ...noted.result } : s, code = Object.keys(PACKS).find(c => PACKS[c].name === s.country) || "IN", facts = PACKS[code].facts;
  const yes = id => s.confirmed.some(c => c.detail === id && c.value === "Yes"), results = now.results || [], started = ["death", "crash", "hospital", "bank_trouble"].some(yes);
  const NEEDS_DAY = tr("What date was the crash? The transport office needs it to find the insurer.");
  const plate = text.match(PLATE) || (dateIn(text) && text.length < 40 && (before.includes(NEEDS_DAY) || /\b(what|which|when)\b[^?]*\b(date|day)\b|\bcrash date\b/i.test(before)) ? earlier.slice(-2).join(" ").match(PLATE) : null), when = dateIn(text), crashDay = s.confirmed.find(c => c.detail === "crash_date")?.value, agree = plainYesNo(text) === true;
  const spoke = name => done.find(d => d.name === name), peer = (name, words) => tool(name) ? call(name, { [tool(name)]: words.slice(0, 140) }) : null;

  // Someone may be in danger now. That comes before any claim.
  if (ASK.ill.test(t) && !/\b(died|passed away|last (?:week|month|year))\b/.test(t)) return tell(tr("Call 112 now, or go to the nearest emergency room.").replace("112", s.emergency_number || "112"), tr("I cannot give medical advice."), tr("When everyone is safe, tell me what happened and I will look for what is owed."));
  if (ASK.dose.test(t) && /\b(which|what|should|give|take)\b/.test(t)) return tell(tr("I cannot give medical advice."), tr("Please ask a doctor or a pharmacist."));

  // Another country, before anything is written down.
  const land = COUNTRY.find(([, re]) => re.test(t))?.[0];
  if (land && land !== code && !moved && tool("website_choose_country")) return call("website_choose_country", { country: land });

  // ---- what was already done for this message
  const out = [];
  if (noted) {
    if (noted.status === "cancelled") return tell(tr("Nothing was written down. Which one is wrong? You can tell me, or fix it on the page."));
    if (noted.status !== "succeeded" || noted.result?.ok === false) return tell(tr("I could not write that down."), tr(noted.result?.could_not_read?.[0]?.problem || noted.result?.reason || "Please answer the question on the page."), question(s.next_question, tr));
    out.push(/^(death|injury)$/.test(noted.args.details?.[0]?.detail) ? tr("I am very sorry. I wrote that down.") : tr("Thank you. I wrote that down."));
    const which = noted.result.ask_which_is_right?.find(w => w.options?.length);
    const unread = noted.result.could_not_read?.[0]; if (unread) out.push(tr("One thing you said could not be written down:"), tr(unread.problem));
    if (which) out.push(`${tr("One date can be read two ways.")} ${tr(which.about)}: ${which.options.join(tr(" or "))}?`);
  }
  // A vehicle's insurer: the transport office knows.
  if ((plate || spoke("palash_vehicle_desk")) && tool("palash_vehicle_desk")) {
    const day = when || crashDay, number = plate?.slice(1).join(" ").toUpperCase(), was = spoke("palash_vehicle_desk");
    if (!was && !noted && !yes("crash") && /\b(hit|crash|accident|rammed|knocked)\b/.test(t)) { const story = tale(); if (story.length) return call("website_note_details", { details: story }); }
    if (!was && !day) return tell(out, NEEDS_DAY);
    if (!was) return peer("palash_vehicle_desk", `Who insured ${number} on ${day}?`);
    const said = officeSays("Gaadi Bhaiya", was), about = said.lines.join(" "); out.push(...said.lines);
    // The office's answer is one of the details the rules use. It counts only once the person says yes.
    const insured = insuredIn(about);
    if (insured && yes("crash") && facts.other_insured && s.confirmed.some(c => c.detail === "other_vehicle_known" && c.value === "Yes") && !s.confirmed.some(c => c.detail === "other_insured" && /^(Yes|No)$/.test(c.value)) && !noted) return call("website_note_details", { details: [{ detail: "other_insured", said: insured }] });
    if (noted?.args?.details?.[0]?.detail === "other_insured" && noted.status === "succeeded") { const r = results.find(r => r.id === "NO-FAULT"); if (r) out.push(tr(insured === "yes" ? "That settles who pays, so this is now likely owed:" : "So its owner has to pay. This stays possible:"), `- **${tr(r.title)}**${r.amount ? `: ${tr(r.amount)}` : ""}`); }
    if (/kestrel/i.test(said.lines[1] || "") && !/not on that day/i.test(said.lines[1])) return tell(out, tr("Shall I ask Bima Didi at Kestrel Motor what that policy pays for?"));
    return tell(out, question(now.next_question, tr));
  }
  if (ASK.offices.test(t) && !plate && !spoke("palash_vehicle_desk")) return tell(out, tr("Give me the vehicle's number and the date of the crash, and I will ask Gaadi Bhaiya. In the sample office you can try PX 01 AB 4821."));
  const toInsurer = ASK.insurer.test(t) || (agree && /Bima Didi/.test(before));
  if (toInsurer && tool("kestrel_policy_desk")) {
    const was = spoke("kestrel_policy_desk");
    if (!was) return peer("kestrel_policy_desk", agree || /\b(hurt|hit|injur|died|killed|other|pays?)\b/.test(t) ? "A car insured with you hurt someone in a crash. What does the policy pay?" : text);
    return tell(out, officeSays("Bima Didi", was).lines, question(now.next_question, tr));
  }
  if (ASK.bank.test(t) && tool("neem_tree_claims_desk")) {
    const was = spoke("neem_tree_claims_desk");
    return was ? tell(out, officeSays("Khata Kaka", was).lines, question(now.next_question, tr)) : peer("neem_tree_claims_desk", text.replace(/\b(please )?(can you |could you )?(ask|tell) khata kaka( at neem tree( bank)?)?( (about|for|if|to))?/i, "").trim() || "Which papers does the bank need?");
  }

  const how = last("website_show_guide"); if (how) return how.result.ok ? tell(out, `**${tr(how.result.guide)}**`, how.result.steps.slice(0, 9).map((x, i) => `${i + 1}. ${tr(x.do)}`).join("\n"), how.result.pictures_to_take ? `${tr("Pictures to take:")}\n${how.result.pictures_to_take.map(x => `- ${tr(x.split(": ")[0])}`).join("\n")}` : "", how.result.do_not?.[0] ? tr(how.result.do_not[0]) : "", tr(how.result.say)) : tell(out, tr(how.result.reason));
  const gone = last("website_find_lost_policy"); if (gone) return tell(out, gone.result.policies?.length || gone.result.schemes?.length ? [tr("These are guesses. Old policies may be missing from the list."), [...(gone.result.schemes || []).map(p => `- **${tr(p.name)}**: ${tr(p.next)}`), ...(gone.result.policies || []).slice(0, 4).map(p => `- ${p.name}, ${p.insurer}`)].join("\n")] : gone.result.companies?.length ? `${tr("Ask this company for every policy in the person's name, with the name, date of birth and PAN.")}\n${gone.result.companies.slice(0, 3).map(c => `- ${c}`).join("\n")}` : tr("Nothing close was found. Try the company's name, or one word of the policy."), tr("Look at the last 12 months. Premiums are often paid once a year, by themselves."), tr("The search is on a card in this chat."));
  const opened = last("website_open_box"); if (opened) return tell(out, tr(opened.result.ok ? opened.result.say : opened.result.reason));
  // The model can run out of time after it opened a list. What the person told us is still written down, but not in the first minutes of an emergency.
  const market = last("website_compare_new_policies"); if (market) return tell(out, compared(market.result, tr));
  const list = last("website_show_checklist"); if (list && !noted && !started && !ASK.now.test(t)) { const news = tale(); if (news.some(d => ["death", "crash", "hospital"].includes(d.detail))) return call("website_note_details", { details: news }); }
  if (list && !(noted && list.args.list === "first_hour" && !ASK.now.test(t))) return tell(out, checklist(list.result, tr), now.next_question && list.args.list !== "first_hour" ? question(now.next_question, tr) : []);
  const why = last("website_explain_result"), odds = why?.result.chances; if (odds && ASK.chance.test(t)) return tell(out, `**${tr(why.result.words.split("\n")[0].replace(/^[^:]+: /, "").replace(/ \([^()]*\)\.$/, ""))}**`, `${tr("Our estimate today:")} ${tr(odds.today)}. ${tr("The office decides.")}`, odds.would_help.length ? `${tr("This would help most:")}\n${odds.would_help.slice(0, 3).map(x => /^Get this paper: /.test(x) ? `- ${tr("Get this paper:")} ${tr(x.replace(/^Get this paper: /, ""))}` : `- ${tr(x)}`).join("\n")}` : "");
  if (why) return why.result.ok === false ? tell(out, tr(why.result.reason)) : tell(out, tr(why.result.words), (why.result.steps || []).length ? why.result.steps.slice(0, 4).map((x, i) => `${i + 1}. ${tr(x)}`).join("\n") : "", why.result.letter ? tr("Shall I open the ready letter?") : "");
  const letter = last("website_open_letter"); if (letter) return tell(out, letter.result.ok ? tr("The letter is open on the page. Add your name, check it and send it. I cannot send it for you.") : tr(letter.result.reason));
  const pdf = last("website_make_pdf"); if (pdf) return tell(out, tr(pdf.result.ok ? pdf.result.say : pdf.result.reason));
  const own = last("website_add_policy"); if (own) return tell(out, tr(own.result.ok ? own.result.say : own.result.reason));
  const form = last("website_open_form"); if (form) return tell(out, form.result.ok ? [form.result.careful ? tr(form.result.careful) : "", tr(form.result.say), ...(form.result.fill?.length ? [form.result.fill.slice(0, 6).map(f => `- **${tr(f.box)}**${f.how ? `: ${tr(f.how)}` : ""}`).join("\n")] : [])] : tr(form.result.reason));
  const policy = last("website_open_policy"), about_cover = policy?.result.ok && COVERS.test(t) ? pointsOn(text, policy.result) : null;
  if (about_cover) return tell(out, `**${policy.result.policy}** (${policy.result.insurer})`, about_cover.length ? about_cover.map(p => `- **${p.about}**: ${sentence(p.say)}${p.clause ? ` (${p.clause})` : ""}`).join("\n") : tr("The points I hold do not name that, so I cannot say yes or no."), tr("Check the policy's own words on the page, or ask the insurer in writing before you rely on it."));
  if (policy) return policy.result.ok === false ? tell(out, tr(policy.result.reason)) : tell(out, `**${policy.result.policy}** (${policy.result.insurer})`, policy.result.points.length ? policy.result.points.slice(0, 5).map(p => `- **${p.about}**: ${sentence(p.say)}${p.clause ? ` (${p.clause})` : ""}`).join("\n") : tr("Nobody has read this policy's paper yet, so there are no points to show. The page has a link to it."), !policy.result.points.length ? "" : tr("An AI read the policy paper. The policy's own words are on the page."));
  const picks = last("website_find_policy"); if (picks?.result.ok && picks.result.options.length === 1 && tool("website_open_policy")) return call("website_open_policy", { uin: picks.result.options[0].uin });
  if (picks) return picks.result.ok ? tell(out, tr("Which one is it? Say its number."), picks.result.options.map((o, i) => `${i + 1}. ${o.name}, ${o.insurer} (${o.uin})`).join("\n")) : tell(out, tr(picks.result.reason));
  const wards = last("website_find_hospital_lists"); if (wards) return wards.result.ok ? tell(out, tr("These are the official lists. I cannot say which hospital is best."), [...(wards.result.insurers || []).map(i => `- ${i.name}: ${i.official_list || i.website}`), ...wards.result.government.map(g => `- ${g.name}: ${g.url}`)].join("\n"), `${tr("Ask the hospital:")} ${tr(wards.result.ask_the_hospital[0])}`) : tell(out, tr(wards.result.reason));
  if (noted && now.confirmed?.some(c => c.detail === "bank_problem" && /permission/.test(c.value)) && !now.confirmed.some(c => c.detail === "fraud_police")) out.push(tr("If you have not done it yet, call your bank now, and then call 1930."));
  if (noted) return tell(out, found(now, tr), noted.result.ask_which_is_right?.length ? [] : question(now.next_question, tr));

  // ---- what to do next
  function tale() { return readStory(text, { has: f => !!facts[f], known: { crash: yes("crash"), death: yes("death"), bank: yes("bank_trouble") } }).filter(d => !s.confirmed.some(c => c.detail === d.detail && low(c.value) === low(d.said))); }
  if (ASK.now.test(t) && /\b(crash|accident|hit|collision)\b|दुर्घटना|एक्सीडेंट/.test(t) && !started) return call("website_show_checklist", { list: "first_hour" });
  if (agree && /ready letter|तैयार पत्र/.test(before) && results.length) return call("website_open_letter", { result: (about(before, results) || results[0]).id });
  const uins = [...before.matchAll(/^(\d+)\. .*\(([A-Z0-9/-]{8,})\)$/gm)], [chosen] = uins.length ? numbersIn(text, uins.length) : [];
  if (chosen) return call("website_open_policy", { uin: uins[chosen - 1][2] });
  if (s.opened_policy_number && COVERS.test(t) && !dateIn(text)) return call("website_open_policy", { uin: s.opened_policy_number });
  const wants = k => ASK[k].test(t), story = tale(), event = story.some(d => ["death", "crash", "hospital", "work_accident", "bank_trouble"].includes(d.detail)), one = about(text, results);
  // Someone who wants to buy. While a comparison is open, a new insurer, age, budget or cover belongs to it.
  if (!event && tool("website_compare_new_policies")) {
    const r = readShop(text), more = s.comparing_new_policies && !dateIn(text) && (r.insurers.length || r.ages.length || r.budget || r.cover || r.kind || r.cheapest || /^\d{1,2}(?:\s*(?:,|and|&)\s*\d{1,2})*$/.test(t));
    if (wantsNew(text) || more) return call("website_compare_new_policies", { request: text.slice(0, 300) });
  }
  // "I have a health policy" is an answer. "I have it as a PDF" or "add my policy" asks for the box where a policy is added.
  if (!event && tool("website_add_policy") && /\b(add|upload|save|attach|scan)\b.{0,20}\b(my|our|his|her|a|the|this) .{0,24}\b(policy|insurance)\b|\b(policy|insurance)\b.{0,30}\b(pdf|photo|picture|scan(ned)?|soft copy)\b|\b(pdf|photo|picture|scan(ned)?|soft copy)\b.{0,24}\b(policy|insurance)\b/.test(t) && !/\b(refus\w*|reject\w*|claim|form)\b/.test(t)) return call("website_add_policy", {});
  // "How do I photograph the car after an accident?" is a question, not news of an accident. News comes first when a day is given.
  const asks = /^(so |and |ok |please |also )*(how|which|what)\b/.test(t) && !dateIn(text);
  if ((!event || asks) && tool("website_show_guide") && (HOW.test(t) || STRONG.test(t)) && !(wants("dates") || wants("much") || /\b(paid|refund\w*|money)\b/.test(t))) { const g = STRONG.test(t) ? { title: "Make a policy stronger" } : guideAbout(text, code); if (g && !(one && wants("chance"))) return call("website_show_guide", { about: STRONG.test(t) ? "strengthen" : g.id }); }
  if (!event && tool("website_find_lost_policy") && LOST.test(t)) return call("website_find_lost_policy", { remembered: text.slice(0, 120) });
  const box = !event && tool("website_open_box") && BOXES.find(([, re]) => re.test(t))?.[0]; if (box) return call("website_open_box", { box });
  if (event || (story.length && !(wants("much") || wants("dates") || wants("papers") || wants("letter") || wants("form")))) return call("website_note_details", { details: story });
  // A quick offer can end a larger claim. The rule says how, and it gives the free legal aid number.
  const larger = wants("settle") && (results.find(r => r.id === "NO-FAULT") || results.find(r => r.id === "TRIBUNAL")); if (larger) return call("website_explain_result", { result: larger.id });
  const answer = /\?\s*$/.test(t) ? [] : asAnswer(text, s.next_question, facts); if (answer.length) return call("website_note_details", { details: answer });
  if (wants("who")) return tell(tr("I am Säkring Babu. Right now plain code is writing my answers. The amounts and dates come from official rules, never from me."));
  if (wants("hospital") && tool("website_find_hospital_lists")) return call("website_find_hospital_lists", { insurer: t.match(/\b(star|niva|care|hdfc|icici|bajaj|tata|aditya birla|new india|oriental|national|united india|sbi|reliance|digit|acko|manipal ?cigna)\b/)?.[0] || "none" });
  if (/^(?:please |can you |could you )*look ?up\b/.test(t) && !wants("hospital") && tool("website_find_policy")) return call("website_find_policy", { name: text.replace(/^.*?look ?up\s*/i, "").replace(/[?.]/g, "").slice(0, 80) });
  if (wants("policy") && !results.some(r => r === one) && /\b(look ?up|find|open|show|read|check|covers?|covered|include|exclude|what does|what is)\b/.test(t)) return call("website_find_policy", { name: text.replace(/\b(please|can you|could you|look ?up|find|open|show|read|check|what|does|is|in|covers?|covered|includes?|excludes?|me|the|my|policy|policies)\b/gi, " ").replace(/[?.]/g, "").replace(/\s+/g, " ").trim() || text });
  if (/\bpdf\b|\b(summary|share|send|show) .{0,24}\b(family|brother|sister|mother|father|son|daughter)\b|\bsummary\b/.test(t) && !/\b(fill|form)\b/.test(t) && started && tool("website_make_pdf")) return call("website_make_pdf", { what: "summary" });
  if (wants("form") && tool("website_open_form")) return call("website_open_form", { about: text.slice(0, 120) });
  if (wants("letter") && results.length) return call("website_open_letter", { result: (one || results[0]).id });
  if (wants("papers")) return results.length ? call("website_show_checklist", { list: "papers" }) : tell(tr("The paper list comes with the results."), question(s.next_question, tr), started ? [] : start(tr));
  if ((wants("chance") || wants("explain")) && results.length) return call("website_explain_result", { result: (one || results[0]).id });
  if (wants("dates")) { const all = results.flatMap(r => (r.your_dates || []).map(d => `- ${tr(sentence(d))} ${tr(r.title)}.`)); return tell(all.length ? [tr("Your dates:"), all.slice(0, 5).join("\n")] : tr("There are no dates for you yet."), question(s.next_question, tr)); }
  if (one) return call("website_explain_result", { result: one.id });
  if (wants("next") && results.length) return call("website_explain_result", { result: results[0].id });
  if (wants("much") || wants("next")) { const have = found(s, tr); return tell(have.length || !started ? have : tr(wants("much") ? "I cannot give an amount yet. The next answer brings it closer." : "First, one more answer. It decides what can be claimed."), question(s.next_question, tr), started ? [] : start(tr)); }
  if (wants("thanks")) return tell(tr("You are welcome. Your answers stay on this page."));
  if (FED_UP.test(t)) return tell(tr("I am sorry. This should be easier than it is."), started ? [tr("You can tick the answers on the page instead of typing."), ...question(s.next_question, tr)] : start(tr));
  if (wants("hello") || !started) return tell(wants("hello") ? tr("Hello.") : tr("I could not tell what happened from that."), start(tr));
  const again = question(s.next_question, tr), known = readStory(text, { has: f => !!facts[f], known: { crash: yes("crash"), death: yes("death"), bank: yes("bank_trouble") } });
  if (TOLD_YOU.test(t) || known.length) return tell(tr("Yes, that is already written down. You do not need to say it again."), again.length ? [tr("This is the only thing I still need now:"), ...again] : found(s, tr));
  // A question that rules cannot answer. Saying so is better than asking the same thing again.
  if (/\?\s*$|^(?:so |but |and |ok |okay )*(?:what|why|how|can|could|will|would|should|is|are|does|do|when|where|who)\b/.test(t)) return tell(tr("I cannot answer that one while plain code is writing. Please ask it again in a few minutes."), again.length ? [tr("Until then, this answer would help:"), ...again] : found(s, tr));
  return tell(tr("I did not catch that."), question(s.next_question, tr).length ? question(s.next_question, tr) : found(s, tr));
}
// New policies side by side. It says what differs, and it does not choose.
const compared = (r, tr) => r.ok === false ? [tr(r.reason)] : r.third_party_price ? [tr("These are facts side by side, not advice. The full table is open on the page."), `**${tr("Third-party part, price set by the government")}**: ${r.third_party_price}.`,
  r.policies.some(p => p.product_number) ? r.policies.slice(0, 5).map((p, i) => `${i + 1}. **${p.name}**, ${p.insurer}\n   - ${tr(p.covers)}.${p.extras_named ? `\n   - ${tr("Extras you can add")}: ${p.extras_named}` : ""}`).join("\n") : `${tr("Insurers on the list:")} ${r.policies.map(p => p.insurer.replace(/ General Insurance$| Insurance$/, "")).join(", ")}.`,
  r.not_in_our_list ? `${tr("Not in the list we read, so ask them:")} ${r.not_in_our_list.join(", ")}.` : "", tr(r.about_prices), r.ask_next ? tr(r.ask_next) : ""] : [tr("These are facts side by side, not advice. The full table is open on the page."),
  r.policies.slice(0, 4).map((p, i) => `${i + 1}. **${p.name}**, ${p.insurer}\n${[p.price, p.budget && `${tr(p.budget)}.`, p.wait_for_an_illness_you_have_now && `${tr("Waiting period for an illness you already have")}: ${p.wait_for_an_illness_you_have_now}`].filter(Boolean).map(x => `   - ${tr(sentence(x))}`).join("\n")}`).join("\n"),
  r.nothing_found_from ? `${tr("Nothing of this kind from:")} ${r.nothing_found_from.join(", ")}.` : "", r.with_a_known_price ? tr("Prices come from the insurer's own chart and can have changed. The insurer's quote decides.") : "", r.ask_next ? tr(r.ask_next) : ""];
const start = tr => [tr("Tell me what happened in one or two sentences. For example: my father died in a road crash yesterday.")];
const checklist = (r, tr) => r.ok === false ? [tr(r.reason)] : r.papers ? [tr("These papers cover every open claim:"), r.papers.slice(0, 8).map(p => `- ${tr(p.paper)}${p.have ? " ✓" : ""}`).join("\n")] : [tr("The first steps are open on the page. Start with these."), r.steps[0].do.slice(0, 4).map((x, i) => `${i + 1}. ${tr(x)}`).join("\n"), tr("When everyone is safe, tell me what happened and I will look for what is owed.")];

// ---------------------------------------------------------------- the sample offices
function vehicleOffice({ text, last }) {
  const was = last("website_check_vehicle")?.result, plate = text.match(PLATE);
  if (was) return was.ok ? tell(`${was.number} (${was.kind}). ${was.say}${was.policy_from ? ` The policy ran from ${was.policy_from} to ${was.policy_to} and covers ${was.covers}.` : ""}`, was.check_the_date, was.next, "This is a sample office with invented vehicles.") : tell(was.reason, was.options?.join(" or "));
  if (/\bowner('s)?\b|\bwho owns\b/.test(low(text)) && !plate) return tell("I cannot give an owner's name or address. The police can get it for a claim.");
  const day = dateIn(text); if (!plate) return tell("Please give the vehicle's number, such as PX 01 AB 4821, and the date of the crash.");
  return day ? call("website_check_vehicle", { number: plate[0], date: day }) : tell("What date was the crash?");
}
const SITUATION = [["hit_someone", /\b(hurt|injur\w*|hit|killed|knocked)\b.{0,30}\b(someone|somebody|person|people|man|woman|child|pedestrian|cyclist)\b|\b(someone|person|pedestrian|cyclist)\b.{0,30}\b(hurt|injured|hit|died|killed)\b/], ["hit_property", /\b(hit|damaged)\b.{0,30}\b(wall|gate|shop|property|someone's|another car|other car)\b/], ["theft", /\b(stolen|theft|stole)\b/], ["flood", /\b(flood|rain|waterlog\w*|water)\b/], ["fire", /\bfire|burnt?\b/], ["glass", /\b(glass|windscreen|windshield)\b/], ["breakdown", /\b(broke down|breakdown|battery|puncture|flat tyre)\b/], ["crash", /\b(crash|accident|collision|dent|damage\w*|repair)\b/]];
function insurerOffice({ text, last }) {
  const t = low(text), cover = last("website_check_cover")?.result, points = last("website_summarise_policy")?.result, found = last("website_find_clauses")?.result, form = last("website_fill_claim_form")?.result;
  if (cover) { if (cover.ok === false) return tell(cover.reason); const word = { covered: "Yes, the policy covers this.", not_covered: "No, the policy does not cover this.", depends: "It depends on a few answers." }[cover.answer]; return tell(word, cover.why.map(w => `- ${sentence(w.say)} (clause ${w.clause})`).join("\n"), cover.money, cover.still_to_ask.length ? `Still to answer: ${cover.still_to_ask.map(a => ({ alcohol: "had the driver been drinking", licence: "did the driver hold a valid licence", paid_use: "was the car carrying people or goods for payment", engine_water: "is the engine damaged by water" })[a]).join("; ")}?` : "", "Kestrel Motor is a sample insurer."); }
  if (form) return tell(form.ok === false ? form.reason : "I filled in what you said. Please check the form on the page.", ...(form.questions || []).slice(0, 2).map(q => q.ask || q.question || q.say || ""));
  if (points) return tell("The main points of the policy:", (points.points || points.summary || []).slice(0, 6).map(p => `- ${sentence(p.say || p.plain || p.text)} (clause ${p.clause || p.id})`).join("\n"));
  if (found) return found.ok === false || !(found.clauses || []).length ? tell(found.reason || "No clause is about that.") : tell(found.clauses.slice(0, 2).map(c => `${c.text || c.plain} (clause ${c.id || c.clause})`));
  if (/\b(fill|claim form|the form|make a claim|file a claim)\b/.test(t)) return call("website_fill_claim_form", { date: dateIn(text) || "not_said", licence: "not_said", alcohol: "not_said", hurt: "not_said", story: text.slice(0, 700) });
  if (/\b(summar\w+|main points|what does (it|the policy|my policy) cover)\b/.test(t)) return call("website_summarise_policy");
  const hit = SITUATION.find(([, re]) => re.test(t)); if (hit) return call("website_check_cover", { situation: hit[0], ...(/\blicen[cs]e\b/.test(t) && /\b(no|without|expired|invalid)\b/.test(t) ? { licence: "no" } : {}), ...(/\b(drunk|drinking|alcohol)\b/.test(t) ? { alcohol: "yes" } : {}) });
  return t.length > 2 && !/^(hi|hello|hey|thanks?)\b/.test(t) ? call("website_find_clauses", { topic: text.replace(/[?.]/g, "").slice(0, 100) }) : tell("Ask what the policy covers, or tell me what happened to the car.");
}
function bankOffice({ text, last }) {
  const t = low(text), claim = last("website_claim_status")?.result, papers = last("website_claim_papers")?.result, ref = text.match(/\bnt-?\s?(\d{4})\b/i);
  if (claim) return claim.ok ? tell(`Claim ${claim.reference} was made on ${claim.asked_on}.`, claim.all_papers_received_on ? `The bank had every paper on ${claim.all_papers_received_on}.` : `Still missing: ${claim.papers_missing.join(", ")}.`, claim.paid ? `It was paid on ${claim.paid_on}.` : "It has not been paid.", "This is a sample bank with invented claims.") : tell(claim.reason);
  if (papers) return papers.ok ? tell("The bank asks for these papers:", papers.papers.map(p => `- ${p}`).join("\n"), papers.note, `Rule: ${papers.rule}.`) : tell(papers.reason);
  if (ref) return call("website_claim_status", { reference: `NT-${ref[1]}` });
  if (/\b(status|where is|progress|reference)\b/.test(t)) return tell("Please give the claim reference. It looks like NT-1001.");
  return call("website_claim_papers", { nominee: /\b(no|not|without|never)\b.{0,20}\bnominee\b|\bnominee\b.{0,12}\b(not|isn't)\b/.test(t) ? "no" : /\bnominee\b|\bsurvivor\b/.test(t) ? "yes" : "unknown" });
}

// The page has no French or Spanish text of its own, so one line says which language the rest is in.
const ENGLISH_ONLY = [[/\b(je|nous|vous|ma|mon|une|est|était|décédée?|mère|père|voiture)\b/g, "L'IA gratuite se repose. Un programme simple vous répond, en anglais seulement."], [/\b(mi|una|el|murió|esposo|esposa|padre|madre|vivo|qué|tenía|coche)\b/g, "La IA gratuita está descansando. Un programa sencillo responde a su mensaje, solo en inglés."]];
const inOwnWords = text => ENGLISH_ONLY.find(([re]) => new Set(low(text).match(re) || []).size >= 3)?.[1];
export const RESTING = "The free AI is resting, so plain code wrote this. To use an AI, add your own key in AI model settings.";
export const SLOW = "The free AI was too slow this time, so plain code wrote this.";
/**
 * The next step for one request in the chat-completions format.
 * translate: turns an English page sentence into the visitor's language, or returns it unchanged.
 */
export function nextStep({ messages, tools = [] }, { translate = s => s, resting = true, slow = false } = {}) {
  const turn = readTurn(messages), offered = Object.fromEntries((tools || []).map(x => [x.function?.name, Object.keys(x.function?.parameters?.properties || {})[0] || "request"]));
  const ctx = { tr: s => s ? translate(String(s)) : "", tool: name => offered[name] };
  let step = offered.website_get_case ? babu(turn, ctx) : offered.website_check_vehicle ? vehicleOffice(turn, ctx) : offered.website_check_cover ? insurerOffice(turn, ctx) : offered.website_claim_papers ? bankOffice(turn, ctx) : tell("Plain code is answering here, and it cannot help with that. Please use the page.");
  // Never the same call twice in one turn, and never a tool that was not offered.
  if (step.call && (!offered[step.call.name] || turn.done.length > 7 || turn.done.some(d => d.name === step.call.name && JSON.stringify(d.args) === JSON.stringify(step.call.args) && d.name !== "website_get_case"))) step = tell(ctx.tr("I could not finish that. Please use the page."));
  if (step.call) return step;
  const says = ctx.tr(slow ? SLOW : RESTING), told = turn.told.some(m => [SLOW, RESTING].some(x => m.includes(x) || m.includes(ctx.tr(x))));
  if (step.plain) return { text: step.lines.join("\n\n"), plain: true };
  const own = offered.website_get_case && resting && !told ? inOwnWords(turn.text) : null;
  return { text: [...(own ? [own] : []), ...step.lines, ...(resting && offered.website_get_case && !told ? [says] : [])].join("\n\n") };
}

// The same step as the reply a page expects, whole or streamed.
export const CODE_CALL = "call_slow_";
export function asReply(step, { model, stream, slow = false, id = "script" }) {
  const calls = step.call && [{ index: 0, id: `${slow ? CODE_CALL : "call_"}${Math.random().toString(36).slice(2, 11)}`, type: "function", function: { name: step.call.name, arguments: JSON.stringify(step.call.args) } }], finish = calls ? "tool_calls" : "stop";
  if (!stream) return { type: "application/json", body: JSON.stringify({ id, object: "chat.completion", model, choices: [{ index: 0, message: { role: "assistant", content: step.text ?? null, ...(calls && { tool_calls: calls.map(({ index, ...c }) => c) }) }, finish_reason: finish }] }) };
  const chunk = (delta, finish_reason = null) => `data: ${JSON.stringify({ id, object: "chat.completion.chunk", model, choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
  const parts = calls ? [chunk({ role: "assistant", tool_calls: calls })] : [chunk({ role: "assistant", content: "" }), ...(step.text.match(/[\s\S]{1,40}(?:\s|$)|[\s\S]{1,40}/g) || []).map(content => chunk({ content }))];
  return { type: "text/event-stream", body: `${parts.join("")}${chunk({}, finish)}data: [DONE]\n\n` };
}
