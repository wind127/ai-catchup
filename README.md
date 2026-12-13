# AI CatchUp · 我错过了什么？

**三个月没刷 AI 新闻，今天花十分钟，哪一件事最值得补？**

[打开网页版](https://wind127.github.io/ai-catchup/) · [下载离线单文件](https://github.com/wind127/ai-catchup/releases/latest/download/AI-CatchUp.html) · [查看评测和未命中案例](docs/EVALUATION.md)

选职业、选离开多久，先读最多三件与你有关的变化。每件都带有官方原文、账号门槛、工作前后的区别和一份可以直接拿来试的模拟材料。

[![AI CatchUp 首页，选择职业和离开时长](docs/home.png)](https://wind127.github.io/ai-catchup/)

## 用自己的场景试一次

- [行政办公，离开三个月](https://wind127.github.io/ai-catchup/#brief?role=office&months=3) · 一串邮件里交稿日期改了两次，让助手提取最终待办，你负责核对最后一次改动。
- [学生，近半年，只看有免费入口的学习工具](https://wind127.github.io/ai-catchup/#brief?role=student&months=6&task=research&free=1) · 用讲义做一轮记忆卡，检查自己有没有学会。
- [内容创作，近半年，先看国内工具](https://wind127.github.io/ai-catchup/#brief?role=creator&months=6&tool=domestic) · 看看能不能根据画面给静音视频补音效。

还可选教师、运营、设计、开发和日常生活。支持指定起始日、按任务或工具缩小范围、查看可跳过的变化、收藏、记录练习进度、保存 3:4 图片和导出带来源的 Markdown。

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

网页无需注册、API Key 或后端，不调用模型。所有筛选在浏览器内完成，无统计脚本。收藏和练习进度只存在本机当前浏览器。网址井号后含筛选条件，分享前可以检查。外部原文和第三方工具需要联网，访问时遵循相应网站的政策。

直接打开下载的 HTML 即可离线生成简报。浏览器限制本地存储或剪贴板时，当次仍可阅读、暂存和手动复制。离线文件保留下载时的版本。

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
