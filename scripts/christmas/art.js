// Images arrive after the interactive markup, in the same document.
// Keep the original image when deferred animation data is unavailable.
const inlineArt = new Map();
const pendingArt = new Map();
const transparent = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
function bindArt(image, key) {
  image.dataset.art = key;
  const url = inlineArt.get(key) || transparent;
  if (image.getAttribute('src') !== url) image.src = url;
}
function waitArt(key) {
  if (inlineArt.has(key)) return Promise.resolve(inlineArt.get(key));
  if (!pendingArt.has(key)) {
    pendingArt.set(key, new Promise((resolve, reject) => {
      const ready = event => {
        if (event.detail === key) finish();
      };
      const finish = () => {
        document.removeEventListener('nira-art', ready);
        clearTimeout(timer);
        pendingArt.delete(key);
        if (inlineArt.has(key)) resolve(inlineArt.get(key));
        else reject(new Error('素材尚未加载完成，请稍后重试'));
      };
      const timer = setTimeout(finish, key.endsWith('Motion.webp') ? 90000 : 15000);
      document.addEventListener('nira-art', ready);
    }));
  }
  return pendingArt.get(key);
}
function acceptArt(script) {
  const packet = script.previousElementSibling;
  const entries = JSON.parse(packet.textContent);
  packet.remove();
  registerArt(entries);
}
function registerArt(entries) {
  for (const [key, url] of Object.entries(entries)) inlineArt.set(key, url);
  for (const image of document.querySelectorAll('img[data-art]')) {
    if (Object.prototype.hasOwnProperty.call(entries, image.dataset.art))
      bindArt(image, image.dataset.art);
  }
  for (const key of pendingArt.keys()) {
    if (inlineArt.has(key)) document.dispatchEvent(new CustomEvent('nira-art', {detail:key}));
  }
}
function animateTree(theme) {
  return waitArt(theme + '-treeMotion.webp');
}

// A connection can end after the controls appear but before the final artwork.
// Recover only inert image data. Never evaluate script from a retried response.
function watchArtwork(expected) {
  const prompt = document.createElement('button');
  prompt.className = 'retry-art';
  prompt.type = 'button';
  const show = () => {
    if (inlineArt.size >= expected) return prompt.remove();
    prompt.disabled = false;
    prompt.textContent = '部分图片未加载，点此补齐';
    document.body.append(prompt);
  };
  prompt.onclick = async () => {
    prompt.disabled = true;
    prompt.textContent = '正在补齐图片…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),45000);
    try {
      const result = await fetch(location.origin + location.pathname, {
        credentials:'omit', cache:'reload', redirect:'follow', signal:controller.signal
      });
      // A failed release read may redirect to the emergency copy on the same site.
      if (!result.ok || new URL(result.url).origin !== location.origin) throw new Error();
      const chunks = (await result.text()).split('<scr' + 'ipt type="application/json">').slice(1);
      for (const chunk of chunks) {
        const entries = JSON.parse(chunk.split('<',1)[0]);
        const missing = Object.entries(entries).filter(([key,value]) =>
          !inlineArt.has(key) && typeof value === 'string' && value.startsWith('data:image/'));
        if (missing.length) registerArt(Object.fromEntries(missing));
      }
    } catch {
      // Keep the current letter and private code in memory on a network failure.
    } finally {
      clearTimeout(timeout);
      show();
    }
  };
  document.addEventListener('DOMContentLoaded',show,{once:true});
  window.addEventListener('online',() => {
    if (prompt.isConnected && !prompt.disabled) prompt.click();
  });
}
