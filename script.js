(() => {
  "use strict";
  const config = window.LOVE_CONFIG;
  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const herName = String(config.herName || "").trim();
  const yourName = String(config.yourName || "").trim();

  // Only render configuration values as text, never as untrusted HTML.
  $("heroGreeting").textContent = herName || "亲爱的你";
  $("footerName").textContent = herName || "YOU";
  $("letterTo").textContent = herName ? `亲爱的${herName}：` : "亲爱的你：";
  $("letterSignature").textContent = yourName ? `永远偏爱你的${yourName} ♡` : "你的专属投喂员 ♡";
  if (herName) document.title = `今天也喜欢你 · 给${herName}的偏爱`;
  for (const line of config.letter) {
    const p = document.createElement("p");
    p.textContent = line;
    $("letterBody").appendChild(p);
  }

  // A small, bounded burst, with no motion when reduced-motion is selected.
  const confettiColors = ["#b7505c", "#df9294", "#ca9761", "#a879ad", "#ce7f86"];
  function popHearts(anchor, amount = 18) {
    if (reducedMotion.matches) return;
    const container = $("heartConfetti");
    const rect = anchor.getBoundingClientRect();
    container.replaceChildren();
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < amount; i++) {
      const particle = document.createElement("span");
      particle.className = "heart-particle";
      particle.textContent = i % 4 === 0 ? "✦" : i % 3 === 0 ? "♡" : "♥";
      const angle = Math.random() * Math.PI * 2;
      const distance = 65 + Math.random() * 150;
      particle.style.left = `${rect.left + rect.width / 2}px`;
      particle.style.top = `${rect.top + rect.height / 2}px`;
      particle.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      particle.style.setProperty("--dy", `${Math.sin(angle) * distance - 45}px`);
      particle.style.setProperty("--rotation", `${Math.random() * 160 - 80}deg`);
      particle.style.setProperty("--delay", `${Math.random() * .12}s`);
      particle.style.setProperty("--particle-color", confettiColors[i % confettiColors.length]);
      particle.style.setProperty("--particle-size", `${13 + Math.random() * 16}px`);
      fragment.appendChild(particle);
      particle.addEventListener("animationend", () => particle.remove(), { once: true });
    }
    container.appendChild(fragment);
  }
  function animateMessage(element) {
    element.classList.remove("message-animate");
    // Restart an optional, short animation without rebuilding the content.
    void element.offsetWidth;
    element.classList.add("message-animate");
  }
  window.LOVE_UI = { popHearts, animateMessage };

  // Native dialogs support keyboard focus trapping and Escape dismissal.
  const letterDialog = $("letterDialog");
  const couponDialog = $("couponDialog");
  const dialogTriggers = new WeakMap();
  function openDialog(dialog, trigger) {
    dialogTriggers.set(dialog, trigger);
    if (!dialog.open) dialog.showModal();
  }
  for (const dialog of [letterDialog, couponDialog]) {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) {
        const { left, right, top, bottom } = dialog.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
      }
    });
    dialog.addEventListener("close", () => {
      const trigger = dialogTriggers.get(dialog);
      if (trigger && trigger.isConnected && !trigger.disabled) trigger.focus({ preventScroll: true });
    });
  }
  $("openLetter").addEventListener("click", (event) => openDialog(letterDialog, event.currentTarget));
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => $(button.dataset.close).close());
  });

  // Choose a mood and receive an affectionate note.
  const moodButtons = [...document.querySelectorAll("[data-mood]")];
  for (const button of moodButtons) {
    button.addEventListener("click", () => {
      const mood = config.moods[button.dataset.mood];
      if (!mood) return;
      moodButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
      $("moodIcon").textContent = mood.icon;
      $("moodHeadline").textContent = mood.title;
      $("moodMessage").textContent = mood.message;
      animateMessage($("moodResponse"));
      if (button.dataset.mood === "happy") popHearts(button, 12);
    });
  }

  // Shuffle through the full collection before repeating any message.
  const surprises = config.surprises.length ? config.surprises : ["今天也要好好爱自己。"];
  let lastQuote = 0;
  let drawCount = 1;
  let queue = [];
  $("surpriseQuote").textContent = surprises[0];
  function refillQueue() {
    queue = surprises.map((_, i) => i);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    if (queue.length > 1 && queue[0] === lastQuote) {
      [queue[0], queue[1]] = [queue[1], queue[0]];
    }
  }
  refillQueue();
  if (surprises.length > 1) queue = queue.filter((index) => index !== lastQuote);
  $("drawSurprise").addEventListener("click", (event) => {
    if (!queue.length) refillQueue();
    lastQuote = queue.shift();
    $("surpriseQuote").textContent = surprises[lastQuote];
    $("drawCount").textContent = `已经收到 ${++drawCount} 颗糖`;
    animateMessage($("surpriseQuote"));
    popHearts(event.currentTarget, 12);
  });

  // Coupon redemption is deliberately local. No data is sent to a server.
  const STORAGE_KEY = "today-i-love-you:redeemed:v1";
  function loadRedeemed() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return new Set(Array.isArray(raw) ? raw.filter((id) => typeof id === "string") : []);
    } catch {
      return new Set();
    }
  }
  let redeemed = loadRedeemed();
  const coupons = config.coupons;
  let pendingCoupon = null;
  function saveRedeemed() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...redeemed])); }
    catch { /* Private browsing or file URLs may disable storage. The page still works. */ }
  }
  function make(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (value !== undefined) element.textContent = value;
    return element;
  }
  function renderCoupons() {
    const fragment = document.createDocumentFragment();
    for (const coupon of coupons) {
      const used = redeemed.has(coupon.id);
      const color = ["rose", "peach", "lilac"].includes(coupon.color) ? coupon.color : "rose";
      const card = make("article", `coupon ${color}${used ? " redeemed" : ""}`);
      const main = make("div", "coupon-main");
      const top = make("div", "coupon-top");
      const icon = make("span", "coupon-icon", coupon.icon);
      icon.setAttribute("aria-hidden", "true");
      top.append(icon, make("span", "coupon-en", coupon.english));
      main.append(top, make("h3", "", coupon.title), make("p", "coupon-description", coupon.description));
      const stub = make("div", "coupon-stub");
      const action = make("button", "coupon-button", used ? "已兑换 ♡" : "使用这张券");
      action.type = "button";
      action.disabled = used;
      action.setAttribute("aria-label", `${used ? "已兑换" : "兑换"}${coupon.title}`);
      action.addEventListener("click", () => {
        pendingCoupon = coupon;
        $("couponDialogIcon").textContent = coupon.icon;
        $("couponDialogTitle").textContent = coupon.title;
        $("couponDialogBody").textContent = coupon.description;
        openDialog(couponDialog, action);
      });
      stub.append(make("span", "", used ? "已收藏心动" : "无有效期 · FOR YOU"), action);
      card.append(main, stub);
      fragment.append(card);
    }
    $("couponGrid").replaceChildren(fragment);
    $("resetCoupons").hidden = !coupons.some((coupon) => redeemed.has(coupon.id));
  }
  couponDialog.addEventListener("close", () => { pendingCoupon = null; });
  $("confirmCoupon").addEventListener("click", () => {
    if (!pendingCoupon) return;
    redeemed.add(pendingCoupon.id);
    saveRedeemed();
    couponDialog.close();
    renderCoupons();
    $("resetCoupons").focus({ preventScroll: true });
    popHearts($("resetCoupons"), 20);
  });
  $("resetCoupons").addEventListener("click", () => {
    redeemed = new Set();
    saveRedeemed();
    renderCoupons();
    $("couponGrid").querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
  });
  renderCoupons();

  let heartsReceived = 0;
  const heartReplies = ["收到啦！把最温柔的抱抱送给你。", "再多一颗心，今天也好喜欢你。", "快乐不限量，喜欢也不限量。", "你已经被满满的偏爱包围啦！"];
  $("sendHeart").addEventListener("click", (event) => {
    $("heartFeedback").textContent = heartReplies[heartsReceived % heartReplies.length];
    heartsReceived++;
    popHearts(event.currentTarget, 28);
  });
})();
