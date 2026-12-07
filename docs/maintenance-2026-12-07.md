# 2026-12-07 生产维护记录

## 域名与证书

故障由 Cloudflare 返回 526。直接对 GitHub Pages 源站发送 jasperjlou.me 的 TLS SNI 时返回了 github.io 通配证书。现有 Pages 发布仍能提供静态内容。由域名管理员临时将根域四条 A 记录及 www CNAME 切为仅 DNS，在 GitHub 检查资格并重新触发证书签发。签发后先检查根域与 www 证书和强制 HTTPS，再恢复代理并复查。站点的 GitHub Pages 发布路径仍为 source 分支的 Deploy Astro to GitHub Pages。

## CMS 和依赖

保留 braces 与 sprintf-js 本地修补及其独立校验。Tina CLI/editor 升级后依赖树仍包含 Zod 3 专用的函数和报错接口。兼容脚本以散列限定到当前已审阅的 Tina 发布包，并迁移这些调用至已审计的 Zod 4 API。Tina 后续原生支持 Zod 4 后可移除兼容脚本。升级后继续运行完整 npm 审计、vendor 校验、类型检查、Tina 本地编辑器回归及 Cloud 构建门禁。

## 恢复和巡检

Production Pages checks 每天检查公开页面、原始域名和 www 跳转、RSS、Sitemap、Tina Cloud bundle，以及 GitHub 源站与边缘证书到期。旧版回滚演练采用部署工作流里的 restore_snapshot，候选分支只生成并核对制品。旧恢复快照只适用于明确的灾难恢复场景，不能用作最新 CMS 的等价副本。

正常发布会先核对当前成功的 Pages 发布和制品，保留最近发布制品 90 天。发布后校验完整源提交标识与站点内容。如果域名仍可连接但业务校验连续失败，流水线使用准备好的上一制品回滚并复验。DNS/TLS 故障留在基础设施路径处理。制品过期时使用既有受控恢复入口。rehearse_previous 在候选分支验证并重打包当前上一版本制品。
