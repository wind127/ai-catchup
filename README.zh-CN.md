# AI CatchUp · 我错过了什么？

**三个月没追 AI，明天上班，哪件事值得换个做法？**

[English](README.md) · **简体中文** · **[生成我的简报](https://wind127.github.io/ai-catchup/)** · [下载离线版 HTML](https://github.com/wind127/ai-catchup/releases/latest/download/AI-CatchUp.html) · [一键部署](#一键部署) · [查看首页](docs/home.png)

![mode](https://img.shields.io/badge/mode-offline--first-007f72?style=flat-square) [![live](https://img.shields.io/badge/live-GitHub%20Pages-2b7a4b?style=flat-square)](https://wind127.github.io/ai-catchup/) [![release](https://img.shields.io/badge/release-v1.0.0-3265bc?style=flat-square)](https://github.com/wind127/ai-catchup/releases/tag/v1.0.0) [![license](https://img.shields.io/badge/license-MIT-536579?style=flat-square)](LICENSE) [![CI](https://github.com/wind127/ai-catchup/actions/workflows/ci.yml/badge.svg)](https://github.com/wind127/ai-catchup/actions/workflows/ci.yml)

上班族想从反复改期的邮件里理出最终待办，学生要把讲义做成自测卡，创作者想给无声视频配音。三个人，三份简报。

选职业和离开时长，AI CatchUp 就会生成一份中文简报，**最多推荐三项变化**。每项都写清能省哪一步、什么账号能用，附官方原文和十分钟练习。内容截至 2026 年 12 月 13 日。

## 点一张简报，跟着做一次

<p align="center">
  <a href="https://wind127.github.io/ai-catchup/#brief?role=office&amp;months=3"><img width="32%" alt="行政办公简报，三个月内的邮件、会议和试算工具" src="docs/brief-office.png"></a>
  <a href="https://wind127.github.io/ai-catchup/#brief?role=student&amp;months=6&amp;task=research&amp;free=1"><img width="32%" alt="学生简报，半年内有免费入口的记忆卡和小测" src="docs/brief-student.png"></a>
  <a href="https://wind127.github.io/ai-catchup/#brief?role=creator&amp;months=6&amp;tool=domestic"><img width="32%" alt="内容创作简报，半年内的国内视频、绘图与口播工具" src="docs/brief-creator.png"></a>
</p>

- [行政办公 · 近三个月](https://wind127.github.io/ai-catchup/#brief?role=office&months=3)　交稿从周三改到周五，发布日还没定。点「十分钟试一试」，把模拟邮件交给助手，看它会不会把旧日期也列成待办。
- [学生 · 只看有免费入口的学习工具](https://wind127.github.io/ai-catchup/#brief?role=student&months=6&task=research&free=1)　用六张记忆卡分辨比喻、拟人和排比。答错的题打乱再练。
- [内容创作 · 先看国内工具](https://wind127.github.io/ai-catchup/#brief?role=creator&months=6&tool=domestic)　拍六秒开盒视频，关掉原声。让工具补上纸板的摩擦声，听听合盖那一下对不对得上。

上图由网页版直接导出。还可以选教师、运营、设计、开发和日常生活，指定起始日，按任务或工具筛选。暂时用不到的更新可以跳过，想留到周末的可以收藏。练完能记进度，也能导出带来源的 Markdown。

## 一键部署

**一键部署 Prompt** · 复制给本机 AI 助手

```text
按 https://github.com/wind127/ai-catchup 的 README.zh-CN.md「一键部署」安装离线版，保留已有收藏，给我固定入口和更新方法。
```

1. [下载 AI-CatchUp.html](https://github.com/wind127/ai-catchup/releases/latest/download/AI-CatchUp.html)，存放在个人主目录的 `Apps/ai-catchup/` 下。单个文件已含界面与数据，无需账号、API Key 或服务器。已有源码也可复制 `docs/index.html` 并改为上述文件名。
2. 双击打开，选你自己的职业和时段，点「生成我的简报」。以后用同一个浏览器的普通窗口打开同一文件。收藏与练习进度保存在浏览器，重要简报可导出 Markdown。
3. **更新与交付**　离线内容不会自动刷新。已有安装沿用原路径，更新前备份旧版，再用新版替换原文件。用独立浏览器配置验证收藏重开后仍在、简报能导出，再给出可直接打开的文件路径。浏览器限制存储时，请在关闭前导出简报。

## 能信到什么程度？

首版收录 **2026 年 1 月 1 日至 12 月 13 日** 期间的 50 项变化，涉及 34 款工具。近一个月等时段按标注的编辑截止日向前计算，含首尾，超出收录范围会提醒。更新档案可直接查阅完整清单。

| 标记 | 首版数量 | 如何解读 |
| --- | ---: | --- |
| 从付费到免费 | 3 | 同时附历史付费依据和新增免费入口的公告，可能限时或限地区 |
| 含免费入口 | 15 | 公告提及免费层，可能有额度 |
| 需要付费 | 7 | 明确依赖付费套餐 |
| 有使用条件 | 25 | 预览、组织权限或免费范围未确认，免费筛选会排除 |

这是有截止日期的中文精选库。未逐一登录所有第三方账号实操，十分钟是建议练习时长，开通、排队和生成耗时另计。练习请用示例材料。实际功能、地区及价格以服务方为准。

## 隐私与离线

网页不调用模型。所有筛选在浏览器内完成，无统计脚本。收藏和练习进度只存在本机当前浏览器。网址井号后含筛选条件，分享前可以检查。外部原文和第三方工具需要联网，访问时遵循相应网站的政策。

离线文件保留下载时的版本。浏览器限制本地存储或剪贴板时，当次仍可阅读、暂存和手动复制。

## 本地开发

使用 Node.js 22.14+ 和 npm。更新候选与完整测试还需要 Python 3.11+。Windows PowerShell 如果拦截 npm.ps1，可用 npm.cmd。

```sh
git clone https://github.com/wind127/ai-catchup.git
cd ai-catchup
npm ci
npm start
```

访问 [本地预览](http://127.0.0.1:4173/)。`npm run build` 生成独立的 `dist/index.html`。修改源码后需要重新构建。部署到自己的站点时，记得调整源码中的仓库链接和分享图片上的站点地址。

## 如何判断推荐好不好？

[查看推荐评测与漏选案例](docs/EVALUATION.md)

两位 AI 评审先后标注 24 条开发用例和 16 条留出用例，覆盖 8 个角色、27 种不同输入。首项命中率从按日期排序的 70% 提升到 92.5%，前三至少一项命中率从 92.5% 提升到 97.5%。单看留出集，分别命中 13/16 和 15/16。这个小样本衡量与预设需求的吻合度，无法推断用户满意度、传播或复访。

```sh
npx playwright install chromium
npm run check
```

Windows 有系统 Edge 时默认使用它。Linux 新环境可先运行 `npx playwright install --with-deps chromium`。整套检查包括数据与日历边界测试、订阅解析、推荐评测、桌面和移动视口交互、离线、剪贴板、图片与文字导出、键盘及 axe 严重和关键问题扫描。只跑推荐评测用 `npm run eval`。

## 参与更新

[编辑与来源指南](docs/SOURCES.md) · [推荐规则](src/engine.js) · [项目计划](docs/PLAN.md)

每天从 5 个官方订阅源收集待核候选。候选不会自动进入公开简报。欢迎提交带有官方公告、发布日、开放条件和可验证练习的新条目，也欢迎给出具体未命中案例。不要提交真实的工作邮件、会议记录或个人资料。

发布前运行 `npm run eval -- --write` 和 `npm run build:page`。本项目从 main 分支的 docs 目录提供 GitHub Pages，`docs/index.html` 为生成文件，请修改 src 或 data 后重建。

## 许可

[MIT](LICENSE)。外部公告与各产品商标归各自权利人所有。
