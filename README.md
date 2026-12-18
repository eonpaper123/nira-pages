# Nira 活动页

[预约示例](https://nira.social/p/welcome) · [互动示例](https://nira.social/p/hello)

这个公开仓库只存放可公开的网页、素材和发布说明。每个页面使用独立目录。请勿提交名单、联系方式、凭据、私有源码、环境配置或未公开的素材。提交历史也公开。

## 发布新页面

只需要这个仓库的写入权限。推送或合并到 `main` 后，GitHub Actions 自动发布 `docs/`。无需登录 Vercel、配置域名或创建新的 Pages 项目。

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

## 确认上线与补发

1. 在 [Publish Nira Pages](https://github.com/eonpaper123/nira-pages/actions/workflows/pages.yml) 查看本次推送。发布任务会检出最新的 `main`，成功时在摘要中显示线上实际版本。多人连续提交时，最新版本会包含先前合并的内容。
2. 打开 [活动页源站](https://eonpaper123.github.io/nira-pages/welcome/) 和 [官网入口](https://nira.social/p/welcome)，把链接中的 `welcome` 换成自己的页面名。核对页面标题、图片和按钮。官网外层返回 200 时，内嵌页面仍可能是 404。
3. 如果没有新任务或线上版本落后，在上面的工作流页面点击 **Run workflow**，选择 **main** 发起新任务。命令行也可运行 `gh workflow run pages.yml --ref main`。请勿重跑旧的 `pages build and deployment`。系统还会按每小时第 13 和第 43 分钟的计划检查线上版本，发现不一致时补发。定时任务可能延迟。
4. 如果线上版本已匹配但页面仍旧，检查资源地址和缓存。如果需要回退，对自己的发布提交执行 `git revert <提交号>` 并推送，重新核验。不要覆盖其他页面或修改公共发布配置。

在仓库根目录可用以下命令对照远端与线上版本。两行提交号应当相同。

```sh
git ls-remote origin refs/heads/main
curl -fsS "https://eonpaper123.github.io/nira-pages/pages-version.txt?check=$(date +%s)"
```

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
