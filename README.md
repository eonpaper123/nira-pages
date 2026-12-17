# Nira 活动页

[预约示例](https://nira.social/p/welcome) · [互动示例](https://nira.social/p/hello)

这个公开仓库只存放可公开的网页、素材和发布说明。每个页面使用独立目录。请勿提交名单、联系方式、凭据、私有源码、环境配置或未公开的素材。提交历史也公开。

## 发布新页面

1. 用自己的 GitHub 账号取得本仓库的写入权限。切到 `main` 并运行 `git pull --ff-only`。
2. 新建 `docs/<页面名>/index.html`，例如 `docs/meet-people/index.html`。页面名最长 64 个字符，只用小写英文字母、数字，词间可用单个短横线。先确认目录未被占用。
3. 图片、脚本和样式都放在本页目录里，用相对路径（例如 `./style.css`）。可使用浏览器动画、视频和 JavaScript。使用构建工具时只放可公开的构建产物，资源基准路径设为 `./`，单页应用使用哈希路由。
4. 在仓库根目录执行 `python3 -m http.server 8080 --bind 127.0.0.1 --directory docs`，打开 [本地页面](http://127.0.0.1:8080/meet-people/)，检查手机与电脑布局。
5. 只提交自己的目录。下面以 `meet-people` 为例。

```sh
git add -- docs/meet-people
git diff --cached --stat
git commit -m "Publish meet-people page" -- docs/meet-people
git push origin main
```

在 [Actions](https://github.com/eonpaper123/nira-pages/actions) 确认对应提交的 Pages 部署成功，然后打开 `https://nira.social/p/meet-people`，核对实际内容、图片和交互。内容可能有缓存。需要回退时，对自己的发布提交执行 `git revert <提交号>` 后推送，重新核验。不要覆盖其他页面或修改公共发布配置。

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

直接在本地或 GitHub Pages 打开示例时，按钮跳转至官网预约页。正式链接请使用 `nira.social/p/` 地址。活动页在隔离环境中运行，请勿依赖 Cookie、本地存储、直接提交表单、读取父页面或跳转顶层窗口。
