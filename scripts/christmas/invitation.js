// The invitation is public. Only an explicit action opens the owner's private receipt.
function installTreeInvitation({service, publish, openSheet, showReceipt, treeName, render}) {
  const byId = id => document.getElementById(id);
  const sheet = byId("sheet"), content = byId("shareContent");
  const poster = byId("poster"), hint = byId("posterHint"), download = byId("download");
  const share = byId("shareImage");
  const loading = byId("loading"), retry = byId("retryPoster");
  const copy = byId("copy"), text = byId("copyText"), owner = byId("ownerHelp");
  const handlePress = installReturnInvite(poster, () =>
    sheet.open && !content.hidden && !byId("receiptDialog").open && service.owned);
  let detachPoster;
  let generation = 0, publishing = 0;

  function clear() {
    detachPoster?.();
    detachPoster = null;
    poster.hidden = hint.hidden = retry.hidden = true;
    if (share) { share.hidden = true; share.onclick = null; }
    poster.removeAttribute("src");
    if (download) { download.hidden = true; download.removeAttribute("href"); }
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
      if (poster.decode && !poster.naturalWidth) await poster.decode();
      if (!current()) return;
      if (download) { download.href = png; download.hidden = false; }
      const touch = navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches;
      hint.textContent = !touch ? "右键复制图片，发给朋友" :
        /MicroMessenger/i.test(navigator.userAgent) ? "长按海报，选择「发送给朋友」" : "长按图片，分享给朋友";
      loading.hidden = true;
      if (share && !service.preview && navigator.share && navigator.canShare &&
          document.featurePolicy?.allowsFeature?.("web-share") !== false) {
        try {
          const raw = atob(png.slice(22)), data = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
          const files = [new File([data],"圣诞树邀请.png",{type:"image/png"})];
          if (navigator.canShare({files})) {
            share.hidden = false;
            share.onclick = async () => {
              if (!current() || byId("receiptDialog").open) return;
              try { await navigator.share({files}); }
              catch (e) {
                if (current() && e.name !== "AbortError") {
                  share.hidden = true;
                  hint.textContent = touch ? "请长按海报发送给朋友" : "请右键复制海报";
                }
              }
            };
          }
        } catch { /* The native image menu remains available. */ }
      }
      poster.hidden = hint.hidden = false;
      if (/MicroMessenger/i.test(navigator.userAgent) && window !== window.parent) {
        detachPoster = presentWechatPoster(poster, sheet, handlePress);
      }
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
  sheet.addEventListener("close", () => {
    if (sheet.open) return;
    ++generation;
    clear();
  });
  return invite;
}

// In iOS WeChat a long press inside an iframe can open the iOS image menu.
// Present exactly the same public image on the host page, aligned with the
// original. The fallback in this frame stays usable on older hosts.
function presentWechatPoster(poster, sheet, handlePress) {
  if (typeof MessageChannel !== "function") return;
  const {port1,port2} = new MessageChannel();
  const dialogs = Array.from(document.querySelectorAll("dialog"));
  function rect() {
    if (poster.hidden || !sheet.open || dialogs.some(d=>d !== sheet && d.open)) return null;
    const {left,top,width,height} = poster.getBoundingClientRect();
    if (!width || !height) return null;
    return [left,top,width,height];
  }
  function align() {
    port1.postMessage(rect());
  }
  port1.onmessage = ({data}) => {
    if (data === "layout") align();
    else handlePress(data);
  };
  try {
    window.parent.postMessage({kind:"nira:tree-png",png:poster.src,rect:rect()},
      "https://nira.social",[port2]);
  } catch {
    port1.close();
    return;
  }
  const view = new MutationObserver(align);
  for (const dialog of dialogs) view.observe(dialog,{attributes:true,attributeFilter:["open"]});
  view.observe(poster,{attributes:true,attributeFilter:["hidden"]});
  const size = typeof ResizeObserver === "function" ? new ResizeObserver(align) : null;
  size?.observe(sheet);
  size?.observe(poster);
  sheet.addEventListener("animationend",align);
  sheet.addEventListener("scroll",align,{passive:true});
  window.addEventListener("resize",align);
  window.visualViewport?.addEventListener("resize",align);
  return () => {
    view.disconnect();
    size?.disconnect();
    sheet.removeEventListener("animationend",align);
    sheet.removeEventListener("scroll",align);
    window.removeEventListener("resize",align);
    window.visualViewport?.removeEventListener("resize",align);
    port1.postMessage("close");
    port1.close();
  };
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
  function blur() {
    if (leftAt || !ready()) return;
    finish();
    if (Date.now() < armedUntil) blurredAt = Date.now();
  }
  function focus() {
    if (!blurredAt || document.hidden) return;
    if (Date.now() - blurredAt >= 1500) leftAt = blurredAt;
    armedUntil = blurredAt = 0;
    resume();
  }
  if (wechat) {
    window.addEventListener("blur",blur);
    window.addEventListener("focus",focus);
  }
  document.getElementById("betaDecline").onclick = () => prompt.close();
  document.getElementById("betaBook").onclick = () => {
    prompt.close();
    if (window.parent === window) document.getElementById("openBooking").click();
    else window.parent.postMessage("nira:reserve","https://nira.social");
  };
  return signal => {
    if (!ready()) return;
    switch (signal) {
      case "down": reset(); press = {time:Date.now()}; break;
      case "up": finish(); break;
      case "cancel": finish({type:"pointercancel"}); break;
      case "reset": reset(); break;
      case "menu": armedUntil = Date.now() + leaveWindow; break;
      case "away": case "pagehide": leave(); break;
      case "back": case "pageshow": resume(); break;
      case "blur": blur(); break;
      case "focus": focus(); break;
    }
  };
}
