# 下载页维护

静态文件位于 `site/`，不包含 APK、客户端源码或服务端密钥。APK 来自本仓库的正式 Release。

## 下载线路

与客户端 `src/update.ts`、`src-tauri/android/AppUpdater.kt` 保持一致：

| 线路 | 下载地址前缀 |
| --- | --- |
| 加速 1 | `https://gh-proxy.com/` |
| 加速 2 | `https://ghfast.top/` |
| 加速 3 | `https://ghproxy.net/` |
| GitHub 直连 | 无前缀 |

上述前缀拼接完整的 GitHub Release 附件链接。公共代理的可用性、缓存新鲜度和速度由各服务决定；页面支持手动切换线路，不能代表国内各运营商实测速率。网页展示 GitHub 提供的 SHA256，浏览器下载本身不会自动校验文件。

## 版本信息

页面先读取同站 `release.json` 以提供下载，再查询 GitHub 最新正式 Release。只接受 `zulongv/hg-app`、`v数字.数字.数字`、唯一 arm64 APK、合法大小和 GitHub SHA256。API 超时或限流时保留已获取的版本；双重故障时提供 GitHub 发布页入口。

版本号相同也会刷新附件 SHA256、大小和更新时间。页面不修改 APK，不改变客户端自身的更新检查规则。

```sh
node --test tests/*.test.mjs
node scripts/sync-release.mjs
```

同步脚本可读取环境变量 `GITHUB_TOKEN`，本地公开 API 访问无需 Token。同步校验失败会退出，不部署错误数据。

## GitHub Pages

根域名地址：https://zulongv.github.io/

根站由 `zulongv/zulongv.github.io` 仓库承载，其 Actions 每 6 小时读取本仓库 main 分支的页面代码、同步最新 Release 并发布，也可手动运行根站的 `Publish root download page` 工作流。页面只在本仓库维护，根站不复制维护第二套源码，浏览器打开时仍直接检查最新正式 Release。

原项目地址 https://zulongv.github.io/hg-app/ 继续可用。

`.github/workflows/pages.yml` 在 main 推送、正式 Release 发布/编辑、手动运行时同步版本并发布。每 6 小时再次同步，覆盖同 tag 替换附件而未产生 Release 事件的情况；GitHub 定时任务可能延迟。浏览器成功连接 API 时无需等待这个周期。

## Cloudflare Pages 副本

项目：`hgdjv`；地址：https://hgdjv.pages.dev/

原项目 `hg-app` 的 https://hg-app-uon.pages.dev/ 保留可用。

此项目使用相同的 `site/` 直接部署，页面一样会查询最新 Release；静态兜底文件随部署更新。没有把本机 Cloudflare OAuth 凭据存入仓库或 Actions。

```sh
node scripts/sync-release.mjs
wrangler pages deploy site --project-name hgdjv --branch main
```

当前 Cloudflare 是直接上传项目，未配置从 GitHub 自动部署网站代码。以后修改页面需执行上面的命令同步；若需要无人值守同步，可另行配置仅限 Pages 编辑权限的 API Token 和 GitHub Actions Secret。

站点无框架构建步骤，所有资源采用相对路径，兼容 GitHub Pages 子目录和 Cloudflare 根目录。自定义域名可在 Cloudflare 项目中绑定；不使用会员 API 域名。
