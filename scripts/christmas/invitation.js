// The invitation is public. Only an explicit action opens the owner's private receipt.
function installTreeInvitation({service, publish, openSheet, showReceipt, treeName, render}) {
  const byId = id => document.getElementById(id);
  const sheet = byId("sheet"), content = byId("shareContent");
  const poster = byId("poster"), hint = byId("posterHint"), download = byId("download");
  const loading = byId("loading"), retry = byId("retryPoster");
  const copy = byId("copy"), text = byId("copyText"), owner = byId("ownerHelp");
  let generation = 0, publishing = 0;

  function clear() {
    poster.hidden = hint.hidden = download.hidden = retry.hidden = true;
    poster.removeAttribute("src");
    download.removeAttribute("href");
    text.value = "";
    copy.hidden = text.hidden = owner.hidden = true;
    copy.textContent = "复制邀请链接";
  }

  async function invite() {
    const id = ++generation;
    const current = () => id === generation && sheet.open && !content.hidden;
    clear();
    loading.hidden = false;
    loading.textContent = "正在准备圣诞树海报…";
    openSheet("shareContent", "邀请朋友来挂礼物");
    byId("sheetTitle").focus({preventScroll:true});
    try {
      const lookup = byId("ownerHint");
      ++publishing;
      lookup.disabled = true;
      try { await publish(); }
      finally { lookup.disabled = --publishing > 0; }
      if (!current()) return;
      const url = service.invitation();
      const name = treeName();
      text.value = (name ? "「" + name + "」" : "我的圣诞树") +
        "给你留了一根树枝🎄 挂一件礼物，悄悄写封信给我吧。\n" + url;
      copy.hidden = owner.hidden = false;

      const png = await render(url);
      if (!current()) return;
      if (!png?.startsWith("data:image/png;base64,")) throw Error();
      // Keep an actual, uncovered image as the long-press target. A wrapping
      // download link or custom touch handler would take over the native menu.
      poster.src = png;
      if (poster.decode) await poster.decode();
      if (!current()) return;
      download.href = png;
      const touch = navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches;
      hint.textContent = !touch ? "右键复制图片，发给朋友" :
        /MicroMessenger/i.test(navigator.userAgent) ? "长按图片，选择「发送给朋友」" : "长按图片，分享给朋友";
      loading.hidden = true;
      download.hidden = poster.hidden = hint.hidden = false;
    } catch (error) {
      if (!current()) return;
      loading.textContent = text.value ? "海报暂时没生成，可以先复制邀请链接。" :
        (error?.message || "暂时没能生成邀请，请稍后重试。");
      retry.hidden = false;
    }
  }

  byId("viewPrivateCode").onclick = () => {
    if (service.owned) showReceipt();
  };
  retry.onclick = invite;
  installReturnInvite(poster, () => sheet.open && !content.hidden && !byId("receiptDialog").open && service.owned);
  sheet.addEventListener("close", () => {
    if (sheet.open) return;
    ++generation;
    clear();
  });
  return invite;
}

// We can observe a hold and an actual trip away from this document, not
// the recipient or whether a message was sent. Never block the native menu.
function installReturnInvite(poster, isOwnerSheet) {
  const prompt = document.getElementById("betaInvite");
  const passive = {capture:true, passive:true};
  const holdMs = 420, leaveWindow = 12000, awayWindow = 10 * 60 * 1000;
  const wechat = /MicroMessenger/i.test(navigator.userAgent) && navigator.maxTouchPoints > 0;
  let press, armedUntil = 0, leftAt = 0, blurredAt = 0, shown = false;
  const ready = () => !shown && isOwnerSheet() && !poster.hidden && poster.naturalWidth > 0;
  function reset() {
    press = null;
    armedUntil = leftAt = blurredAt = 0;
  }
  function start(event) {
    reset();
    if (event.target !== poster || !ready() || event.pointerType === "mouse") return;
    if (event.touches && event.touches.length !== 1) return;
    const point = event.touches?.[0] || event;
    press = {x:point.clientX, y:point.clientY, time:Date.now()};
  }
  function move(event) {
    if (!press) return;
    const point = event.touches?.[0] || event;
    if (Math.hypot(point.clientX - press.x, point.clientY - press.y) > 14) reset();
  }
  function finish(event) {
    // Opening a native menu can cancel the touch instead of ending it. Without
    // a contextmenu event, allow only the immediate hand-off on cancellation.
    if (press && Date.now() - press.time >= holdMs) {
      const cancelled = event?.type.endsWith("cancel");
      armedUntil = Math.max(armedUntil, Date.now() + (cancelled ? 2500 : leaveWindow));
    }
    press = null;
  }
  function leave() {
    if (leftAt || !ready()) return;
    finish();
    if (Date.now() < armedUntil || blurredAt) leftAt = Date.now();
    armedUntil = blurredAt = 0;
  }
  function resume() {
    if (document.hidden || !leftAt) return;
    const recent = Date.now() - leftAt <= awayWindow;
    reset();
    if (!recent || !ready()) return;
    prompt.showModal();
    shown = true;
  }
  for (const type of ["touchstart","pointerdown"]) document.addEventListener(type,start,passive);
  for (const type of ["touchmove","pointermove"]) poster.addEventListener(type,move,passive);
  for (const type of ["touchend","touchcancel","pointerup","pointercancel"])
    poster.addEventListener(type,finish,passive);
  poster.addEventListener("contextmenu", event => {
    if (ready() && (press || event.pointerType === "touch" || event.pointerType === "pen" ||
        (wechat && !event.pointerType)))
      armedUntil = Date.now() + leaveWindow;
  },passive);
  document.getElementById("sheet").addEventListener("close",reset);
  document.addEventListener("visibilitychange", () => document.hidden ? leave() : resume());
  window.addEventListener("pagehide",leave);
  window.addEventListener("pageshow",resume);
  // Some embedded pickers switch only the focused view. Ignore momentary
  // focus changes, and prefer visibility/page events whenever available.
  if (wechat) {
    window.addEventListener("blur", () => {
      if (leftAt || !ready()) return;
      finish();
      if (Date.now() < armedUntil) blurredAt = Date.now();
    });
    window.addEventListener("focus", () => {
      if (!blurredAt || document.hidden) return;
      if (Date.now() - blurredAt >= 1500) leftAt = blurredAt;
      armedUntil = blurredAt = 0;
      resume();
    });
  }
  document.getElementById("betaDecline").onclick = () => prompt.close();
  document.getElementById("betaBook").onclick = () => {
    prompt.close();
    if (window.parent === window) document.getElementById("openBooking").click();
    else window.parent.postMessage("nira:reserve","https://nira.social");
  };
}
