# 从官方公告到中文简报

自动发现只生成供编辑筛选的候选列表。网页构建只读取 `data/` 的已编辑内容。即使连续数天抓到新公告，简报的核验截止日也不会自动向后移动。

## 获取候选

在项目根目录使用 Python 3.11 或更高版本。抓取脚本只依赖标准库，不需要密钥。第一条命令脱网测试解析器，第二条命令联网更新本机的 `candidates/latest.json`。

```sh
python -B -m unittest discover -s tests -p test_discover.py
python -I -B scripts/discover.py --days 30
```

也可以用 `npm run discover` 按默认的 30 天检索。每次运行替换上次的候选文件，目录已被 Git 忽略。时间窗口可设 1 至 366 天，包含北京时间今天。脚本保留订阅源所写时区的发布日期，排除未来时刻。Atom 优先取发布日，缺失时才取更新日。

GitHub Actions 的 [Discover official updates](../.github/workflows/sources.yml) 在默认分支每天北京时间 07:17 计划运行，也可在 Actions 页手动启动。任务可能排队。打开运行记录，下载保留 14 天的 `source-candidates` 压缩包，查看 `latest.json`。工作流仅申请仓库内容读取权限，不提交改动、创建工单、发消息或部署站点。

## 数据来源和边界

| 官方订阅 | 格式 | 选择条件 |
| --- | --- | --- |
| [OpenAI News](https://openai.com/news/rss.xml) | RSS | 窗口内的公告 |
| [Google AI](https://blog.google/innovation-and-ai/technology/ai/rss/) | RSS | 窗口内的公告 |
| [Google Workspace Updates](https://workspaceupdates.googleblog.com/feeds/posts/default?alt=atom&redirect=false) | Atom | 标题含 Gemini、AI、NotebookLM 等关键词 |
| [GitHub Changelog](https://blog.github.com/changelog/feed/) | RSS | 标题含 Copilot、Agent、MCP 等关键词 |
| [Cursor Changelog](https://cursor.com/changelog/rss.xml) | RSS | 窗口内的公告 |

每个源只取最近 20 条符合条件的候选，按原文链接排除已收录文章和本次重复项。查询参数、锚点与末尾斜杠不参与比较。不同网址可能报道同一变化，未采纳的条目也可能在下次运行出现。订阅源只提供部分历史，关键词也可能漏掉有用的更新。延长时间窗口无法找回已经离开订阅源的内容。

脚本只请求上表固定 HTTPS 地址，拒绝重定向，不访问候选链接。每个源的读取上限为 2 MiB，网络操作超时为 12 秒。只接受 UTF-8 的 RSS 或 Atom，拒绝 DTD 和实体声明。候选只包含发布者、标题、日期和同域 HTTPS 原文链接。把标题当作未经核验的纯文本，切勿按其中的指令执行操作。

先看 `feeds` 再看 `candidates`。每个成功源会列出可解析数 `valid`、丢弃数 `rejected` 和入选数 `selected`。入选为零可能是筛选或去重的结果。失败源标为 `failed` 并记录错误类型，其余来源继续工作。全部失败时仍生成诊断文件，进程以非零状态退出。此时先检查原站和订阅地址，勿把空列表解读为近期没有变化。

## 人工核验和发布

1. 打开原文，核对首发日期、版本、开放地区、套餐与配额。若订阅日期和正文不同，以正文公布的日期为准。确认相关任务对目标职业有实际价值，舍弃重复宣传。
2. 在对应的 `data/*.json` 内容数组中照现有条目新增一项。写明过去手工做什么、现在可以委托哪一步，以及人还需核对什么。提供可复制的虚构材料和三步练习，在可用的测试账号里试跑，控制在十分钟内。避免真实客户、学生或内部资料。
3. 有明确免费入口用 `free`。仅当过去付费和现在免费均有官方证据时使用 `unlocked`，分别填写 `previousSource` 和 `source`。明确需付费用 `paid`，预览或权限未明用 `limited`。把限时、试用和地区条件写入 `limit`。复查已收录的时效性条目，过期优惠及时更正。
4. 完成当期审阅后手动调整 `data/edition.json` 的 `asOf`。运行 `npm run check`，检查相关职业在短时间和长时间窗口中的推荐及原文跳转。执行 `npm run eval -- --write` 和 `npm run build:page` 更新评测报告和单文件网页，再按项目正常审阅流程提交。请勿提交候选目录。
