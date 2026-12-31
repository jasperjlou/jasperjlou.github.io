# TinaCMS 博客可视化编辑指南

中英文首页各有一份内容。英文首页支持点选预览里的文字，中文首页使用表单编辑。文章和项目按同名文件配对。

## 打开编辑器

### macOS

在仓库目录使用 Node.js 24 或更高版本。首次使用或依赖更新后运行 `npm ci`，日常编辑运行 `npm run dev`。等首页加载完成，打开 [本地编辑器](http://localhost:4321/admin/index.html#/~/) 并选择 **Enter Edit Mode**。编辑期间保留终端窗口，结束时按 Ctrl+C。

### Windows 和 WSL

双击 `A:\my-tech-blog\START_BLOG_EDITOR.cmd`。首次使用可以在 PowerShell 里运行下面的命令安装依赖。

```powershell
wsl bash -lc "source /home/lrjerry/.nvm/nvm.sh && cd /mnt/a/my-tech-blog && npm ci"
```

编辑期间保留 TinaCMS server 窗口。不要同时运行第二份本地编辑器。

## 在界面里改什么

### 首页

“首页”里有英文 `home.json` 和中文 `zh.json`。默认打开英文页。编辑中文时，在集合里选择标题以“娄家瑞”开头的记录，也可以打开[本地中文首页表单](http://localhost:4321/admin/index.html#/collections/edit/home/~/zh)。保存后打开本地的 `/zh/` 核对。

- “首页开场”放中英文姓名、研究领域、两段简介和各个研究方向。每个方向可以关联到研究页的一个小节。
- “近况与项目链接”介绍自己最近在做什么。下面的链接从项目记录读取名称和网址。
- “最近文章”自动显示最近两篇已发布的文章。
- “首页区块”支持拖动排序。保留一个“首页开场”，作为网页的主标题。

首页文件在 `src/content/home/`。联系方式和导航在 `src/data/site.ts`。研究和个人经历的英文页面在 `src/pages/research/` 与 `src/pages/about/`，中文页面在 `src/pages/zh/` 里对应的目录。两种语言共用研究小节的 ID。

### 项目

打开 **Projects** 编辑 `src/content/projects/` 中的英文项目，中文写在 `src/content/projects-zh/` 的同名 Markdown 文件里。两份文件共用英文记录中的项目链接、图片、指标值和核对日期。翻译图注、指标和参考资料名称时保持顺序一致。

- Category 决定项目列表的分组，Project order 决定组内顺序。首页精选使用 `src/components/tina/HomeBody.astro` 中的项目标识。
- Project-list summary 是列表摘要，Short description 用于网页元数据。Implementation heading 留空时使用默认标题。
- 博客仓库本身公开。私有项目选择 private，留空 Public GitHub URL。将来公开仓库时再填链接并改成 public。没有公开演示时留空 Live URL。
- 《港中深校园纪事》在 Simulation and games 分组，编辑 `shutterbound.md`。Screenshots 中只放已获准公开的实机图，依次填写图片、替代文字和图注。前两张跟在正文后面，首图兼作分享图。配图项目会将 Features 各项排成独立小节，最后显示 Status detail 和其余图片。段落之间空一行即可。
- Technical pipeline 显示在可展开的 How it works 中，Engineering notes 记录技术选择。只有访客能访问的链接才放入参考资料。
- 更新项目数字时写明核验日期和统计口径，保留历史测试的时间与版本。未核实的数据可以留空。

### 文章

进入“文章”可以新建或修改 `source/_posts/` 里的中文原文。在 `source/_posts-en/` 新建同名 Markdown，写上 `title`、`description` 和可选的 `stage`，再写英文正文。两种语言的各级标题按顺序对应，切换时才能定位到同一节。日期、网址、分类和项目关联沿用中文原文。

中文原文保留原来的日期网址，英文版在日期前加 `/en`。其他页面默认英文，中文在网址前加 `/zh`。两个订阅地址分别是 `/rss.xml` 和 `/en/rss.xml`。

全人助手文章通过以下字段关联到开发记录。

- `所属项目`：`holistic-assistant`
- `项目阶段`：例如 `05 · 阶段名称`
- `项目内顺序`：例如 `5`

文章内的二级标题达到三个时自动生成目录。项目内顺序决定上一篇和下一篇。发布日期和网址名称共同决定文章网址。文章发布后尽量不要再改这两项，否则旧链接会失效。

## 保存、预览和撤销

在本地编辑器里点“保存”，TinaCMS 会直接改仓库里的 Markdown 或 JSON 文件，但不会自动提交到 GitHub。网页预览会即时更新。

如果改错了但还没有提交，可以关掉编辑器后在项目目录查看变更：

```powershell
cd A:\my-tech-blog
git diff
```

不要手改 `dist/`、`.astro/`、`node_modules/` 或 `tina/__generated__/`。这些都是自动生成内容。`static/CNAME` 保存博客域名，也不要删除。

## 发布你改好的版本

编辑完成后先检查：

```powershell
wsl bash -lc "source /home/lrjerry/.nvm/nvm.sh && cd /mnt/a/my-tech-blog && npm run validate"
```

再提交和推送：

```powershell
cd A:\my-tech-blog
git status
git add src/content source/_posts source/_posts-en static
git commit -m "Update blog content"
git push origin source
```

如果还改了 Tina 配置、样式或页面代码，把对应文件也加入 `git add`。推送到 `source` 后，GitHub Actions 会自动构建并发布博客；可以在仓库的 Actions 页面查看进度。

## 线上编辑

[线上编辑器](https://jasperjlou.me/admin/) 通过 Tina Cloud 连接 `source` 分支。线上保存可能直接触发发布，试写和批量改动优先使用本地副本。

英文首页的实时预览由 Cloudflare Worker 读取 Pages 构建的 `/tina-preview/home.json`。普通首页文字、布局和顺序变更随网站一起发布。排查预览时先区分本地编辑器、线上登录和预览接口，部署说明见 README。

不要把令牌写入 Markdown、聊天记录或 Git。样式、字体和断点在 `src/styles/global.css`。
