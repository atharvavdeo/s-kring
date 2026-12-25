// Mounts the assistant inside the existing page. Load it with:
//   <script type="module" src="site.js"></script>
// The page needs the mount markup from assistant-section.html.
import { desk, guide, papers, voice } from "./js/page.js";
import { Demo, NO_KEY, viewOnly, voiceAt } from "./js/demo.js";
import { Gift } from "./js/gift.js";

/**
 * Boots the browser runtime in the page's assistant section.
 *
 * It points the runtime at this folder, so the manifest, network and actions load from
 * the same place as the page. Before each irreversible action, it shows its own
 * confirmation dialog, written for the visitor.
 */
export class AssistantMount {
  /**
   * The first chat message once the visitor has a key: what the assistant can do here.
   */
  static GREETING = "I am Säkring Babu. Tell me what happened, in any language. You check what I note down before it counts.";

  /**
   * The confirmation dialog's words for each irreversible action. Name each button after
   * what it does, so that "Cancel" never has two meanings. With no irreversible action,
   * leave this empty.
   */
  static DIALOGS = {
    "note_details": {
      title: "Did I get this right?",
      sentence: "Your results depend on these details. Say no if any of them is wrong, then tell me or fix it on the page.",
      confirm: "Yes, all correct",
      decline: "No, something is wrong",
    },
  };

  /**
   * Boot the runtime and report the result in the status line.
   *
   * :return: The runtime engine, or null when boot failed.
   */
  static async start() {
    const status = document.querySelector("#assistant-status");
    const siteBase = new URL("./", import.meta.url).href;
    try {
      // Load the runtime here, so a missing or broken runtime is reported too.
      const { boot } = await import("./runtime/index.js");
      const booted = await boot("#agent-app", {
        originUrl: siteBase,
        sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", siteBase).href,
      });
      AssistantMount.engine = booted.engine;
      // An office's answer counts as looked up, so its own dates are not called made up.
      booted.engine.trace.addEventListener("event", ({ detail: e }) => {
        if (e.kind === "agent_result" && e.origin && e.origin !== location.host) {
          desk.heard(e.text);
          if (e.network === "palash_vehicle_desk") {
            desk.officeSaid(e.text);
          }
        }
      });
      AssistantMount.defaultReview = booted.engine.onActionConfirm;
      booted.engine.onActionConfirm = AssistantMount.review;
      AssistantMount.watchReplies();
      AssistantMount.defaultConsent = booted.engine.onConsent;
      booted.engine.onConsent = AssistantMount.consent;
      AssistantMount.arrange();
      if (voice) {
        voice.host = await voiceAt(booted.engine);
      }
      if (await viewOnly(booted.engine)) {
        await AssistantMount.showExamples();
        status.textContent = NO_KEY;
        return booted.engine;
      }
      const needsKey = AssistantMount.needsKey(booted.engine);
      status.textContent = needsKey
        ? "Assistant needs your AI provider key. Add it in AI model settings."
        : "Assistant connected to this page.";
      if (!needsKey) {
        AssistantMount.greet();
        AssistantMount.gift = new Gift(booted.engine);
        AssistantMount.gift.open();
      }
      return booted.engine;
    } catch (error) {
      // The page must keep working without the assistant.
      status.textContent = "The assistant could not load. You can still use the page directly.";
      console.error("Assistant startup failed", error);
      return null;
    }
  }

  /**
   * Without a model behind it, the chat is a talk with the page's own guide, which is code.
   * It sends nothing. Recorded chats show what the assistant with a model can do.
   */
  static async showExamples() {
    const [examples, { EnterKey }] = await Promise.all([
      fetch(new URL("examples.json", import.meta.url)).then((r) => r.json()),
      import("./runtime/enter-key.js"),
    ]);
    AssistantMount.demo = new Demo({examples, guide, sends: (event) => EnterKey.sendsMessage(event)});
    AssistantMount.demo.start();
  }

  /**
   * Tell whether the chat needs the visitor's key before it can answer. This is the same
   * test as the runtime's "API key required" badge in runtime/ui.js.
   *
   * :param engine: The runtime's engine.
   * :return: True when the site uses a real model, does not pay for it, and has no key.
   */
  static needsKey(engine) {
    return !engine.mockLLM
      && !engine.publisherFundedLLM
      && (!engine.byokKey || engine.byokKey === "demo");
  }

  /**
   * Check each finished reply against the results. An amount or date that is not in the
   * case, in something the assistant looked up, or in the visitor's own words gets a
   * plain warning under the reply. The check is code, not another model.
   */
  static watchReplies() {
    const box = document.querySelector("#agent-app");
    const done = new WeakMap();
    let timer = 0;
    desk.lastWords = () => [...box.querySelectorAll(".ns-msg.user:not(.example)")].at(-1)?.textContent || "";
    const check = async () => {
      const said = [...box.querySelectorAll(".ns-msg.user:not(.example)")].map((m) => m.textContent).join("\n");
      for (const reply of [...box.querySelectorAll(".ns-msg.bot:not(.example)")].slice(1)) {
        const text = reply.textContent;
        if (!text.trim() || done.get(reply) === text) {
          continue;
        }
        done.set(reply, text);
        reply.nextElementSibling?.classList.contains("reply-check") && reply.nextElementSibling.remove();
        desk.heard(said);
        const problems = await desk.checkReply(text);
        if (problems.length) {
          const note = document.createElement("p");
          note.className = "reply-check";
          const words = [...new Set(problems.filter((p) => p.kind !== "promise").map((p) => p.text))];
          note.textContent = words.length
            ? `Not found in your results: ${words.join(", ")}. Go by the results on the page.`
            : "This reply sounds more certain than your results. Go by the results on the page.";
          reply.after(note);
        }
        AssistantMount.gift?.refresh();
      }
    };
    if (voice) {
      // A spoken reply includes the same warning a reader would see.
      voice.check = check;
    }
    new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(check, 1500);
    }).observe(box, {childList: true, subtree: true, characterData: true});
  }

  /**
   * Ways to start, shown until the visitor has said something. Each one fills the chat
   * box, so the visitor can add to it before sending.
   */
  static STARTERS = [
    "My father died in a road crash",
    "The insurer refused my hospital claim",
    "Someone hit my car and drove away",
  ];

  /**
   * Keep the chat to words only: the list of actions moves to the settings, and the
   * starters stand above the box.
   */
  static arrange() {
    const status = document.querySelector("#agent-app .ns-action-status");
    status && document.querySelector(".assistant-set")?.append(status);
    const starters = document.createElement("div");
    starters.className = "starters";
    starters.dataset.ours = "";
    for (const words of AssistantMount.STARTERS) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = words;
      button.addEventListener("click", () => {
        const input = document.querySelector("#ns-input");
        input.value = `${button.textContent}. `;
        input.focus();
      });
      starters.append(button);
    }
    document.querySelector("#agent-app .ns-inputbar")?.before(starters);
    document.querySelector("#ns-input")?.setAttribute("placeholder", "Say what happened");
    document.querySelector("#ns-input")?.setAttribute("data-ours", "");
    const clip = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    clip.setAttribute("viewBox", "0 0 24 24");
    clip.setAttribute("aria-hidden", "true");
    const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    line.setAttribute("d", "m20 11.500-8.300 8.300a5.300 5.300 0 0 1-7.500-7.500l8.600-8.600a3.500 3.500 0 0 1 5 5l-8.500 8.500a1.800 1.800 0 0 1-2.500-2.500l7.700-7.700");
    clip.append(line);
    document.querySelector("#ns-input")?.before(...papers.clip(clip));
    if (voice) {
      const mic = document.createElement("button");
      mic.type = "button";
      mic.className = "ns-mic";
      mic.dataset.mic = "";
      mic.setAttribute("aria-label", "Speak");
      mic.setAttribute("aria-pressed", "false");
      mic.append(document.querySelector("#start .by-voice svg").cloneNode(true));
      mic.addEventListener("click", () => voice.dictate());
      document.querySelector("#ns-send")?.before(mic);
    }
  }

  /**
   * Replace the runtime's general first chat message with GREETING. "New chat" keeps the
   * first message, so the greeting stays for the whole visit.
   */
  static greet() {
    const first = document.querySelector("#ns-msgs .ns-msg.bot");
    if (first) {
      first.textContent = AssistantMount.GREETING;
      first.dataset.ours = "";
    }
  }

  /**
   * Ask the visitor to confirm actions before they run. One of this page's actions listed
   * in DIALOGS gets this page's dialog. Anything else, such as a partner site's action,
   * gets the runtime's own dialog.
   *
   * :param items: The actions waiting for confirmation, each with action, origin, effect
   *   and arguments.
   * :return: True when the visitor confirms.
   * :raises Error: The site's reason, when its own check refuses the action, or when a
   *   chat form bundles one of this page's DIALOGS actions with other actions.
   */
  static async review(items) {
    let confirmed = false;
    const pageOrigin = new URL(document.URL).origin;
    // This page's dialog shows one action with its details and runs the site's own check.
    // A chat form that bundles such an action with others would skip both, so nothing
    // runs.
    if (items.length > 1) {
      for (const item of items) {
        if (item.origin === pageOrigin && Object.hasOwn(AssistantMount.DIALOGS, item.action)) {
          throw new Error(`Nothing ran. "${AssistantMount.DIALOGS[item.action].confirm}" needs its own confirmation, so ask the assistant to do that on its own.`);
        }
      }
    }
    // A partner's action can have the same name as one of this page's. It gets the
    // runtime's dialog, which names the partner's origin, and this page's check never runs.
    const own = items.length === 1 && items[0].origin === pageOrigin;
    if (own && Object.hasOwn(AssistantMount.DIALOGS, items[0].action)) {
      if (items[0].action === "note_details") {
        // Read the details first, so the dialog and the page show how each one was understood.
        await desk.noteTold(items[0].arguments?.details);
      }
      const content = AssistantMount.dialogContent(items[0]);
      if (content.refusal) {
        // A dialog would offer a button that cannot work. The runtime runs nothing
        // and gives the agent this reason as an "Error from tool" message.
        throw new Error(content.refusal);
      }
      confirmed = await new Promise(AssistantMount.openDialog.bind(null, content));
    } else {
      confirmed = await AssistantMount.defaultReview(items);
    }
    AssistantMount.keepFocusInChat();
    return confirmed;
  }

  /**
   * Ask the visitor, with the runtime's consent card, whether to contact a partner site.
   * Focus the card while it waits, then put focus back in the chat.
   *
   * :param info: What the card shows, such as the partner's label and host and the request.
   * :return: The card's answer, unchanged: "allow", "always" or "decline". The runtime
   *   declines the call when this returns anything else.
   */
  static async consent(info) {
    // defaultConsent() adds the card at once. The card has no role, and the stylesheet
    // hides the status line while it waits, so name the card and focus its title.
    const answer = AssistantMount.defaultConsent(info);
    AssistantMount.focusConsentCard();
    const decision = await answer;
    // Answering the card removes its buttons, so focus may fall to the page body.
    AssistantMount.keepFocusInChat();
    return decision;
  }

  /**
   * Name the newest consent card after its title, for screen readers. Move focus to that
   * title when focus is in the chat or on the page body, not from the page's own form.
   */
  static focusConsentCard() {
    const cards = document.querySelectorAll("#ns-msgs .ns-consent");
    const card = cards[cards.length - 1];
    const title = card ? card.querySelector(".ns-consent-title") : null;
    if (!title) {
      return;
    }
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", title.textContent);
    // A visitor typing in the page's own form keeps focus, and their keystrokes.
    const active = document.activeElement;
    if (active && active !== document.body && !active.closest("#agent-app")) {
      return;
    }
    // tabIndex -1 lets the title take focus. Enter cannot activate a title, so a stray
    // Enter answers nothing.
    title.tabIndex = -1;
    title.focus();
  }

  /**
   * Work out what the dialog says for one action: its words from DIALOGS, the readable
   * details and the exact call. This is plain data, so tests can check it.
   *
   * :param item: An action waiting for confirmation, with action, origin, effect and
   *   arguments.
   * :return: The title, sentence, button labels, details, exact call text and the
   *   site's refusal, if any.
   */
  static dialogContent(item) {
    let details = {};
    try {
      details = AssistantMount.reviewDetails(item.action, item.arguments) || {};
    } catch (error) {
      // The dialog then opens the exact call, and the visitor decides.
      console.error("Could not add details to the confirmation dialog", error);
    }
    return {
      ...AssistantMount.DIALOGS[item.action],
      details: details,
      refusal: details.refusal,
      exact: `${item.action} on ${item.origin} (${item.effect})\n${JSON.stringify(item.arguments, null, 2)}`,
    };
  }

  /**
   * Give the readable details of one irreversible action, such as items, total, name,
   * email and what undoing it would cost, from the page's own read-only operations, so
   * no rule is copied here. When the operation's own check refuses the call, return
   * {refusal: reason}, and review() opens no dialog.
   *
   * :param action: The action name.
   * :param args: The action's arguments.
   * :return: Details by label, {refusal: reason}, or {} when the action has none.
   */
  static reviewDetails(action, args) {
    if (action === "note_details") {
      const check = desk.checkConfirm();
      return check.ok ? check.details : {refusal: check.reason};
    }
    return {};
  }

  /**
   * Open the confirmation dialog: a question, a plain sentence, the readable details,
   * the exact call under "Technical details", and two buttons.
   *
   * :param content: What the dialog says, from dialogContent().
   * :param resolve: Receives true when the visitor confirms, and false otherwise.
   */
  static openDialog(content, resolve) {
    const dialog = document.createElement("dialog");
    dialog.className = "assistant-review";
    dialog.setAttribute("aria-labelledby", "assistant-review-title");
    const heading = document.createElement("h2");
    heading.id = "assistant-review-title";
    heading.textContent = content.title;
    // Start on the heading, which Enter cannot activate, so a stray Enter confirms nothing.
    heading.tabIndex = -1;
    heading.autofocus = true;
    const sentence = document.createElement("p");
    sentence.textContent = content.sentence;
    dialog.append(heading, sentence);
    const exact = document.createElement("details");
    const exactLabel = document.createElement("summary");
    exactLabel.textContent = "Technical details";
    const exactText = document.createElement("pre");
    exactText.textContent = content.exact;
    exact.append(exactLabel, exactText);
    const entries = Object.entries(content.details);
    if (entries.length) {
      const list = document.createElement("dl");
      for (const [label, value] of entries) {
        const term = document.createElement("dt");
        term.textContent = label;
        const description = document.createElement("dd");
        description.textContent = String(value);
        list.append(term, description);
      }
      dialog.append(list);
    } else {
      // Without readable details, open the exact call, so the visitor still sees it.
      exact.open = true;
    }
    const confirmButton = document.createElement("button");
    confirmButton.textContent = content.confirm;
    confirmButton.addEventListener("click", dialog.close.bind(dialog, "confirm"));
    const declineButton = document.createElement("button");
    declineButton.className = "assistant-decline";
    declineButton.textContent = content.decline;
    declineButton.addEventListener("click", dialog.close.bind(dialog, "decline"));
    // Escape also closes the dialog, without "confirm".
    dialog.addEventListener("close", AssistantMount.finishDialog.bind(null, dialog, resolve));
    dialog.append(exact, confirmButton, declineButton);
    document.body.append(dialog);
    dialog.showModal();
  }

  /**
   * Remove the closed dialog and report the visitor's choice.
   *
   * :param dialog: The dialog that just closed.
   * :param resolve: Receives true when the visitor pressed the confirm button.
   */
  static finishDialog(dialog, resolve) {
    dialog.remove();
    resolve(dialog.returnValue === "confirm");
  }

  /**
   * Put focus back in the chat input when a dialog or the consent card left it on the
   * page body. A chat form disables its controls when it is sent, so focus can fall to
   * the body, and the next Tab would start at the top of the page.
   */
  static keepFocusInChat() {
    if (document.activeElement === document.body || document.activeElement === null) {
      document.querySelector("#ns-input")?.focus();
    }
  }
}

// Boot only in a browser. Node tests import this file to check the dialog's words.
if (typeof window !== "undefined") {
  // The page itself comes first. The assistant is large, so it loads once the page is still.
  await new Promise((ready) => (window.requestIdleCallback ?? setTimeout)(ready, {timeout: 1500}));
  await AssistantMount.start();
}
