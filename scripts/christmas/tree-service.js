window.TreeService = (() => {
  "use strict";
  const home = "https://nira.social/christmas-2027";
  const api = "https://nira.social/api/christmas/";
  const params = new URLSearchParams(location.search);
  const visiting = params.has("tree");
  const friend = params.get("tree");
  const publicId = id => /^[A-Za-z0-9_-]{16}$/.test(id || "");
  const shortCode = /^(?=.*[2-9])(?=.*[A-Z])[2-9A-HJ-NP-Z]{6}$/;
  const legacyCode = /^[2-9A-HJ-NP-Z]{20}$/;
  const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2,"0")).join("");
  const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
  let credential = token();
  let privateCode = "", mine = null, choosingOwner = false;
  const connectionError = "暂时连不上圣诞邮局，请稍后重试。";

  async function request(path, method, body, bearer) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), method === "GET" ? 16000 : 20000);
    try {
      const response = await fetch(api + path, {
        method, credentials:"omit", cache:"no-store", referrerPolicy:"no-referrer",
        signal:controller.signal,
        headers:{
          ...(bearer ? {Authorization:"Bearer " + bearer} : {}),
          ...(body ? {"Content-Type":"application/json"} : {})
        },
        ...(body ? {body:JSON.stringify(body)} : {})
      });
      const result = await response.json();
      if (!response.ok || result.error)
        throw Object.assign(new Error(result.error || connectionError),{status:response.status});
      return result;
    } catch (error) {
      if (error.status) throw error;
      throw new Error(connectionError);
    } finally {
      clearTimeout(timeout);
    }
  }

  let refreshing;
  async function post(path, method="GET", data, auth=credential) {
    try {
      return await request("post/"+path,method,data,auth);
    } catch (error) {
      if (method === "GET" && (!error.status || error.status >= 500)) {
        return request("post/"+path,method,data,auth);
      }
      if (error.status !== 401 || !shortCode.test(privateCode) || !auth.startsWith("m1.")) throw error;
      if (auth === credential) {
        if (!refreshing) refreshing = mailbox("restore",privateCode)
          .then(result => {credential = result.token})
          .finally(() => {refreshing = undefined});
        await refreshing;
      }
      return request("post/"+path,method,data,credential);
    }
  }
  async function mailbox(action, code) {
    const result = await request("mailbox","POST",action === "create" ? {action} : {action,code});
    if (!/^m1\.[a-zA-Z0-9_-]{91}$/.test(result.token) || (action === "create" && !shortCode.test(result.code)))
      throw new Error(connectionError);
    return result;
  }
  function remember(tree) {
    if (!tree?.owner || !publicId(tree.id) || (mine && mine.id !== tree.id))
      throw new Error("未能确认树主身份，请重试。");
    mine = {id:tree.id,theme:tree.theme,name:tree.treeName ?? ""};
    return tree;
  }
  // A dismissed poster may still be creating its tree. Never allow a second
  // identity to replace the one that is being issued or restored.
  async function chooseOwner(operation) {
    if (choosingOwner) throw new Error("正在确认树主身份，请稍后再试。");
    choosingOwner = true;
    try { return await operation(); }
    finally { choosingOwner = false; }
  }
  async function restore(input) {
    if (visiting || mine) throw new Error("请从活动首页输入收信码。");
    return chooseOwner(() => restoreOwner(input));
  }
  async function restoreOwner(input) {
    const code = input.toUpperCase().replace(/[\s-]/g,"");
    let auth;
    if (shortCode.test(code)) {
      auth = (await mailbox("restore",code)).token;
    } else if (legacyCode.test(code)) {
      const data = new TextEncoder().encode("nira-christmas-2026/" + code);
      auth = hex(new Uint8Array(await crypto.subtle.digest("SHA-256",data)));
    } else {
      throw new Error("请输入 6 位字母和数字组合，或原来的 20 位收信码。");
    }
    const tree = await post("trees","GET",undefined,auth);
    if (tree.empty) throw new Error("没找到这棵树，请核对收信码。");
    remember(tree);
    privateCode = code;
    credential = auth;
    return tree;
  }
  async function read() {
    if (visiting) {
      if (!publicId(friend)) throw Object.assign(new Error("邀请链接不完整，请朋友重新分享。"),{status:404});
      return post("trees/"+friend);
    }
    return mine ? remember(await post("trees")) : null;
  }
  async function publish(theme,treeName) {
    if (visiting) throw new Error("请先回到自己的树。");
    if (!mine) return chooseOwner(() => publishOwner(theme,treeName));
    return publishOwner(theme,treeName);
  }
  async function publishOwner(theme,treeName) {
    // Retain the same credential across retries, including a lost create response.
    if (!privateCode) {
      const issued = await mailbox("create");
      privateCode = issued.code;
      credential = issued.token;
    }
    let created;
    if (!mine) created = remember(await post("trees","POST",{theme,treeName}));
    if (mine.theme !== theme || (treeName !== undefined && mine.name !== treeName))
      return remember(await post("trees/"+mine.id,"PATCH",{theme,treeName}));
    return created || await read();
  }
  function invitation() {
    if (!mine || visiting) throw new Error("请先生成自己的树。");
    return home+"?tree="+mine.id;
  }
  async function send(gift) {
    if (!visiting || !publicId(friend)) throw new Error("请从朋友的邀请中打开。");
    return post("trees/"+friend+"/gifts","POST",gift);
  }
  return Object.freeze({
    read, publish, invitation, token, send, visiting, home, restore,
    get owned() {return Boolean(mine) && !visiting},
    get checked() {return true},
    code() {
      if (visiting || !mine) return "";
      return legacyCode.test(privateCode) ? privateCode.match(/.{4}/g).join("-") : privateCode;
    },
    leaderboard:() => post("leaderboard")
  });
})();
