(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const config = window.LOVE_CONFIG;
  const { popHearts, animateMessage } = window.LOVE_UI;
  const photos = window.LOVE_GALLERY || [];
  const name = config.herName || "你";
  const pad = (n) => String(n).padStart(2, "0");

  // The film album rotates only while visible. Browsing manually pauses the
  // slideshow until explicitly resumed, so the visitor can linger on a photo.
  if (photos.length) {
    const gallery = $("galleryCarousel");
    const strip = $("galleryThumbnails");
    const image = $("galleryImage");
    const lightbox = $("galleryDialog");
    const playButton = $("galleryToggle");
    const heartButton = $("galleryFavorite");
    const key = "today-i-love-you:favorite-photos:v1";
    let favorites;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      favorites = new Set(Array.isArray(saved) ? saved.filter(id => photos.some(p => p.id === id)) : []);
    } catch { favorites = new Set(); }
    let index = 0;
    let playing = !reducedMotion.matches && photos.length > 1;
    let visible = false;
    let timer = null;
    let swipeUntil = 0;
    const thumbnails = [];

    function writeFavorites() {
      try { localStorage.setItem(key, JSON.stringify([...favorites])); } catch { /* In-memory fallback */ }
    }
    function status(message) { $("galleryStatus").textContent = message; }
    function caption() { return config.galleryCaptions?.[index] || "又多收藏了一点喜欢。"; }
    function updateFavorite() {
      const saved = favorites.has(photos[index].id);
      heartButton.textContent = saved ? "♥" : "♡";
      heartButton.setAttribute("aria-pressed", String(saved));
      heartButton.setAttribute("aria-label", saved ? "取消收藏当前照片" : "收藏当前照片");
      $("favoriteCount").textContent = `已收藏 ${favorites.size} 张`;
    }
    function keepThumbnailVisible() {
      const thumb = thumbnails[index];
      if (!thumb) return;
      const parent = strip.getBoundingClientRect();
      const rect = thumb.getBoundingClientRect();
      if (rect.left < parent.left || rect.right > parent.right) {
        const left = strip.scrollLeft + rect.left - parent.left - (parent.width - rect.width) / 2;
        strip.scrollTo({ left: Math.max(0, left), behavior: reducedMotion.matches ? "instant" : "smooth" });
      }
    }
    function updateLightbox() {
      $("galleryLargeImage").src = photos[index].src;
      $("galleryLargeImage").alt = `${name}的收藏照片 ${index + 1}`;
      $("largeNumber").textContent = `${pad(index + 1)} / ${pad(photos.length)}`;
      $("largeCaption").textContent = caption();
    }
    function setIndex(next, manual = false, scrollThumb = true) {
      index = (next + photos.length) % photos.length;
      const photo = photos[index];
      image.src = photo.src;
      image.alt = `${name}的收藏照片 ${index + 1}`;
      $("galleryNumber").textContent = `${pad(index + 1)} / ${pad(photos.length)}`;
      $("albumBigNumber").replaceChildren(document.createTextNode(pad(index + 1)));
      const dot = document.createElement("span");
      dot.textContent = ".";
      $("albumBigNumber").append(dot);
      $("galleryCaption").textContent = caption();
      $("albumProgress").style.width = `${(index + 1) / photos.length * 100}%`;
      thumbnails.forEach((btn, i) => {
        if (i === index) btn.setAttribute("aria-current", "true");
        else btn.removeAttribute("aria-current");
      });
      if (scrollThumb) keepThumbnailVisible();
      updateFavorite();
      if (lightbox.open) updateLightbox();
      animateMessage(image);
      animateMessage($("galleryCaption"));
      if (manual) {
        setPlaying(false, false);
        status(`正在查看第 ${index + 1} 张`);
      }
    }
    function armTimer() {
      clearTimeout(timer);
      timer = null;
      if (!playing || !visible || document.hidden || photos.length < 2) return;
      timer = setTimeout(() => {
        if (!document.querySelector("dialog[open]")) setIndex(index + 1);
        armTimer();
      }, 4500);
    }
    function setPlaying(next, announce = true) {
      playing = next && photos.length > 1;
      playButton.setAttribute("aria-pressed", String(playing));
      playButton.setAttribute("aria-label", playing ? "暂停自动轮播" : "开始自动轮播");
      $("galleryPlayIcon").textContent = playing ? "Ⅱ" : "▶";
      $("galleryPlayText").textContent = playing ? "暂停" : "播放";
      if (announce) status(playing ? "自动播放中" : "已暂停，慢慢看");
      armTimer();
    }
    photos.forEach((photo, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "film-thumb";
      button.setAttribute("aria-label", `查看第 ${i + 1} 张照片`);
      const thumb = document.createElement("img");
      thumb.src = photo.thumb;
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.decoding = "async";
      const number = document.createElement("span");
      number.textContent = pad(i + 1);
      button.append(thumb, number);
      button.addEventListener("click", () => setIndex(i, true));
      thumbnails.push(button);
      strip.append(button);
    });
    $("galleryPrev").addEventListener("click", () => setIndex(index - 1, true));
    $("galleryNext").addEventListener("click", () => setIndex(index + 1, true));
    playButton.addEventListener("click", () => setPlaying(!playing));
    heartButton.addEventListener("click", () => {
      const id = photos[index].id;
      setPlaying(false, false);
      if (favorites.has(id)) {
        favorites.delete(id);
        status("已取消收藏");
      } else {
        favorites.add(id);
        status("又收藏了一份喜欢 ♡");
        popHearts(heartButton, 14);
      }
      writeFavorites();
      updateFavorite();
    });
    $("albumPhoto").addEventListener("click", () => {
      if (Date.now() < swipeUntil) return;
      setPlaying(false);
      updateLightbox();
      lightbox.showModal();
    });
    $("closeGallery").addEventListener("click", () => lightbox.close());
    $("largePrev").addEventListener("click", () => setIndex(index - 1, true));
    $("largeNext").addEventListener("click", () => setIndex(index + 1, true));
    lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.close(); });
    lightbox.addEventListener("close", () => $("albumPhoto").focus({ preventScroll: true }));
    function keyboardBrowse(e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        setIndex(index + (e.key === "ArrowRight" ? 1 : -1), true);
      } else if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        setIndex(e.key === "Home" ? 0 : photos.length - 1, true);
      }
    }
    gallery.addEventListener("keydown", keyboardBrowse);
    lightbox.addEventListener("keydown", keyboardBrowse);
    function enableSwipe(target) {
      let start = null;
      target.addEventListener("pointerdown", e => {
        if (e.pointerType === "mouse") return;
        start = { x: e.clientX, y: e.clientY, id: e.pointerId };
      });
      target.addEventListener("pointercancel", () => { start = null; });
      target.addEventListener("pointerup", e => {
        if (!start || start.id !== e.pointerId) return;
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        start = null;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          swipeUntil = Date.now() + 400;
          setIndex(index + (dx < 0 ? 1 : -1), true);
        }
      });
    }
    enableSwipe($("albumPhoto"));
    enableSwipe($("galleryLargeImage"));
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(entries => {
        visible = entries.some(entry => entry.isIntersecting);
        armTimer();
      }, { threshold: 0.2 }).observe(gallery);
    } else {
      visible = true;
    }
    document.addEventListener("visibilitychange", armTimer);
    reducedMotion.addEventListener?.("change", e => { if (e.matches) setPlaying(false); });
    window.addEventListener("pagehide", () => clearTimeout(timer));
    window.addEventListener("pageshow", armTimer);
    setIndex(0, false, false);
    setPlaying(playing);
  }

  // A no-pressure, five-step sweetness refill.
  let sweetness = 0;
  const sweetnessMessages = [
    "不需要立刻开心，只要收下我给你的五颗糖。",
    "第一颗糖：辛苦的小苦瓜，今天已经很棒啦。",
    "第二颗糖：心情不好也没关系，我在呢。",
    "第三颗糖：好吃鬼的快乐正在悄悄补货。",
    "第四颗糖：请收下一个云朵一样软的抱抱。",
    "第五颗糖：甜度补满！但我的偏爱不会用完。"
  ];
  const sweetnessIcons = ["🥒", "🥒", "🍬", "🍓", "🧸", "💗"];
  const sweetnessButton = $("sweetnessButton");
  const hearts = [...$("sweetnessLevel").children];
  function renderSweetness() {
    $("sweetnessEmoji").textContent = sweetnessIcons[sweetness];
    $("sweetnessMessage").textContent = sweetnessMessages[sweetness];
    $("sweetnessLevel").setAttribute("aria-label", `甜度补给 ${sweetness} / 5`);
    hearts.forEach((heart, i) => {
      heart.textContent = i < sweetness ? "♥" : "♡";
      heart.classList.toggle("filled", i < sweetness);
    });
    $("sweetnessArt").classList.toggle("full", sweetness === 5);
    sweetnessButton.disabled = sweetness === 5;
    sweetnessButton.textContent = sweetness === 5 ? "今日份甜度已补满 ♡" : "♡ 加一颗糖";
    $("sweetnessReset").hidden = sweetness !== 5;
  }
  sweetnessButton.addEventListener("click", () => {
    if (sweetness >= 5) return;
    sweetness++;
    renderSweetness();
    animateMessage($("sweetnessEmoji"));
    popHearts(sweetnessButton, sweetness === 5 ? 26 : 10);
  });
  $("sweetnessReset").addEventListener("click", () => {
    sweetness = 0;
    renderSweetness();
    sweetnessButton.focus();
  });
  renderSweetness();

  // A genuine memory game. No timer pressure; mismatches flip back automatically.
  const snacks = config.snacks;
  const gameGrid = $("memoryGrid");
  let deck = [];
  let tiles = [];
  let chosen = [];
  let matched = 0;
  let tries = 0;
  let mismatchTimer = null;
  let locked = false;
  const openReward = $("openReward");
  const reward = $("rewardDialog");
  function setCardState(tile, face) {
    tile.face = face;
    tile.button.dataset.face = face;
    tile.button.setAttribute("aria-label", face === "hidden"
      ? `第 ${tile.index + 1} 张甜品卡，未翻开`
      : `第 ${tile.index + 1} 张，${snacks[tile.snack].name}${face === "matched" ? "，已配对" : ""}`);
    tile.button.setAttribute("aria-pressed", String(face !== "hidden"));
    tile.button.disabled = face === "matched";
  }
  function gameStatus(message) {
    $("matchCount").textContent = `${matched}/${snacks.length}`;
    $("gameMessage").textContent = message;
  }
  function pick(tile) {
    if (locked || tile.face !== "hidden") return;
    setCardState(tile, "shown");
    chosen.push(tile);
    if (chosen.length < 2) {
      gameStatus("找到一份甜品，看看它的朋友在哪里。");
      return;
    }
    tries++;
    const [first, second] = chosen;
    if (first.snack === second.snack) {
      setCardState(first, "matched");
      setCardState(second, "matched");
      chosen = [];
      matched++;
      popHearts(second.button, 12);
      if (matched === snacks.length) {
        gameStatus(`好吃鬼太厉害啦！用 ${tries} 次配对收集完所有甜品。`);
        openReward.hidden = false;
        openReward.focus({ preventScroll: true });
      } else {
        gameStatus(snacks[first.snack].note);
        tiles.find(t => t.face === "hidden")?.button.focus({ preventScroll: true });
      }
    } else {
      locked = true;
      gameStatus("这两份还不是一对，没关系，再试试！");
      mismatchTimer = setTimeout(() => {
        setCardState(first, "hidden");
        setCardState(second, "hidden");
        chosen = [];
        locked = false;
        mismatchTimer = null;
      }, 750);
    }
  }
  function newGame() {
    clearTimeout(mismatchTimer);
    mismatchTimer = null;
    locked = false;
    chosen = [];
    matched = 0;
    tries = 0;
    openReward.hidden = true;
    deck = snacks.flatMap((_, i) => [i, i]);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    gameGrid.replaceChildren();
    tiles = deck.map((snack, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "memory-tile";
      const wrapper = document.createElement("span");
      wrapper.className = "memory-tile-inner";
      wrapper.setAttribute("aria-hidden", "true");
      const back = document.createElement("span");
      back.className = "memory-back";
      back.textContent = "♡";
      const front = document.createElement("span");
      front.className = "memory-front";
      front.textContent = snacks[snack].icon;
      wrapper.append(back, front);
      button.append(wrapper);
      const tile = { button, snack, index, face: "hidden" };
      setCardState(tile, "hidden");
      button.addEventListener("click", () => pick(tile));
      gameGrid.append(button);
      return tile;
    });
    gameStatus("点开一张小糖纸，开始找甜品吧。");
  }
  $("restartGame").addEventListener("click", newGame);
  openReward.addEventListener("click", () => {
    if (matched !== snacks.length) return;
    reward.showModal();
  });
  $("acceptReward").addEventListener("click", () => {
    reward.close();
    gameStatus("隐藏奖励已领取：今天、明天、以后都喜欢你。");
    popHearts(openReward, 25);
  });
  $("closeReward").addEventListener("click", () => reward.close());
  reward.addEventListener("click", e => { if (e.target === reward) reward.close(); });
  reward.addEventListener("close", () => openReward.focus({ preventScroll: true }));
  newGame();
})();
