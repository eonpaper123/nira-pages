# Nira 活动页

[圣诞树](https://nira.social/christmas-2027) · [圣诞预约页](https://nira.social/p/christmas-reserve) · [预约示例](https://nira.social/p/welcome) · [互动示例](https://nira.social/p/hello)

这个仓库和提交历史都是公开的。只提交可公开的网页、素材和构建脚本。不要提交用户名单、手机号、收信码、环境变量、令牌或其他私有资料。

## 发布自己的网页

1. 取得这个仓库的写入权限，切到 `main` 后运行 `git pull --ff-only`。无需登录 Vercel，也不需要主站代码或数据库权限。
2. 在 `docs/<页面名>/index.html` 制作页面，例如 `docs/meet-people/index.html`。目录名最多 64 个字符，用小写英文字母和数字，词间可以加一个短横线。先确认目录未被占用。
3. 将脚本、字体、样式、图片、音视频都打入网页或者放在本页目录中，用 `./` 相对路径引用。支持 JavaScript、动画、音视频和单页应用。单页应用使用哈希路由。页面在官网隔离环境中运行，不能依赖外部 CDN、浏览器本地存储、主站 Cookie、任意第三方接口或直接提交表单。
4. 在仓库根目录使用 Node.js 22 或更新版本执行下列命令，在手机和桌面尺寸下检查 [本地预览](http://127.0.0.1:8080/meet-people/)。

```sh
node scripts/build-pages.mjs
node scripts/deploy-pages.mjs --check
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist/site
```

5. 只提交自己的页面。普通推送到 `main` 或合并到 `main` 后会自动发布到 [nira.social/p/meet-people](https://nira.social/p/meet-people)。把示例名称换成你的页面名。

```sh
git add -- docs/meet-people
git diff --cached --stat
git commit -m "Publish meet-people page" -- docs/meet-people
git push origin main
```

如果同时装有 GitHub CLI 并已登录，可以用 `node scripts/publish.mjs` 代替最后的推送命令。它会推送、核对官网版本，必要时补发。已经推送过的同事可运行 `node scripts/publish.mjs --verify` 核对和补发。补发需要本仓库的 Actions 写入权限。

## 确认上线

[发布任务](https://github.com/eonpaper123/nira-pages/actions/workflows/pages.yml) 会打包网站、上传文件，在整份发布清单就绪后切换版本。打开官网实际操作页面，检查按钮、图片和手机布局。下面两行分别显示远端主分支与官网生效的提交号，发布完成后应一致。

```sh
git ls-remote origin refs/heads/main
curl -fsS https://nira.social/published/version.txt
```

如果推送后没有新任务，在发布任务中选择 **Run workflow**，选择 **main**。旧任务只对应旧提交。需要回退时，用 `git revert <自己的提交号>` 生成回退提交，再推送并核验。不要覆盖同事的其他页面。

## 在当前活动页内预约 Nira

参考 [welcome 示例](docs/welcome/index.html)。为按钮加上下面的点击处理代码，样式可以自定义。仅在用户点击时请求打开 Nira 官方表单。不要自行收集、传递、存储或记录访客信息。

```html
<a href="https://nira.social/shenzhen-colorrun#reserve" rel="noreferrer" data-nira-reserve>立即预约</a>
<script>
  document.querySelector("[data-nira-reserve]").addEventListener("click", event => {
    if (window.parent === window) return;
    event.preventDefault();
    window.parent.postMessage("nira:reserve", "https://nira.social");
  });
</script>
```

在 `https://nira.social/p/<页面名>` 中点击后，官方表单覆盖在当前活动页上。预约归入同一份 Nira 名单，手机号去重。分享链接可以带 `?invite_code=有效邀请码`，由官网表单处理。活动页不会收到手机号、微信号或预约结果。测试时打开表单确认可用即可，请勿提交虚构数据。

本地预览中的预约链接会直接打开官网。线上请使用 `nira.social/p/<页面名>` 入口。

## 圣诞活动

- [圣诞树首页](https://nira.social/christmas-2027) 的新版源码在 [scripts/snow/](scripts/snow/)，由 `scripts/build-snow.mjs` 构建到 `dist/site/christmas-2026/index.html`（执行下方完整构建）。原 `docs/christmas-2026/winter.js` 继续提供挂件编号和二维码编码器，保留其许可。树主身份和微信海报复用 `scripts/christmas/`。
- 角色使用 Nira Fusion 20261218 的四瓣动作层（含原许可），在 Studio 的落地之后接管。按住角色拖动可以改变形状，松手回弹。点按轮换十种动作，拖树探头，点星星眨眼，成功送信转一圈。系统开启减弱动态效果时显示静态构图。
- [预约入口](https://nira.social/p/christmas-reserve) 继续使用原版 `docs/christmas-reserve/` 和 `winter.css`、`winter.js`、原有美术资源。
- 执行完整构建、检查，再生成独立预览。直接打开 `dist/christmas/preview.html` 可在树主、访客两种视角间切换。预览使用示例数据，不联网。正式页面会访问真实服务，不要用真实邀请测试送信。

```sh
node scripts/build-pages.mjs
node scripts/deploy-pages.mjs --check
node --test scripts/christmas/tree-service.test.mjs scripts/snow/build.test.mjs
node scripts/build-snow.mjs --preview
```

- 首次邀请先确认私密树主卡，再显示公开海报。树主卡相当于收信码，不能发给朋友。原图可在首页本机识别，确认找回时仅将身份验证所需数据交给原接口。演示卡和正式卡分开。预览仅接受演示码 `DEMO26`。
- 在允许 IndexedDB 和 Web Crypto 的 HTTPS 页面中，默认在本机记住树名和颜色。创建或找回成功后，用不可导出的 AES-GCM 密钥加密收信码，下次打开首页时通过已有接口恢复身份，读取服务器上的树。访客链接不读取树主记录，未发送的草稿按邀请分别加密，发送成功后删除。不会持久化会话令牌或收到的信件。临时断网时可以重试，避免创建第二棵树。
- 树主卡内的「清除并关闭」会移除本机密钥、树码、设计和草稿，保留线上树。使用共用设备时请关闭记忆。同一浏览器内能运行本站代码的人仍可能读取树，清理网站数据或更换设备后需用私密树主卡找回。
- 正式入口目前使用不提供同源存储的沙箱，自动恢复需要宿主提供独立、稳定的 HTTPS 页面或受控的存储能力。存储不可用时仍可手动找回，不写入明文。独立预览与正式站点的本机记录不互通。
- 新邀请海报和链接只带公开树编号。朋友打开就可选择挂件和写信。6 位字母数字收信码只给树主本人，原 20 位码继续有效。验收时不要向用户发送测试信件，不要把收信码写入链接、二维码、日志或截图。
- GitHub Pages 仅保留已发出的旧地址跳转。所有新邀请和宣传物料都使用官网地址。
