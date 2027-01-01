# AI CatchUp · What did I miss?

**English** · [简体中文](README.zh-CN.md) · **[Build my briefing](https://wind127.github.io/ai-catchup/)** · [Download offline HTML](https://github.com/wind127/ai-catchup/releases/latest/download/AI-CatchUp.html) · [Quick start](#quick-start) · [Preview](docs/home.png)

**Three months behind on AI news? Pick one task to try tomorrow.** Office workers, students and creators each get a Chinese briefing with up to three relevant updates, official sources, access requirements and ten-minute exercises. The collection covers January 1 through December 13, 2026.

<p align="center">
  <a href="https://wind127.github.io/ai-catchup/#brief?role=office&amp;months=3"><img width="32%" alt="Office briefing with email, meeting and calculation tools from the last three months" src="docs/brief-office.png"></a>
  <a href="https://wind127.github.io/ai-catchup/#brief?role=student&amp;months=6&amp;task=research&amp;free=1"><img width="32%" alt="Student briefing with free options for flashcards and quizzes from the last six months" src="docs/brief-student.png"></a>
  <a href="https://wind127.github.io/ai-catchup/#brief?role=creator&amp;months=6&amp;tool=domestic"><img width="32%" alt="Creator briefing with Chinese video, illustration and narration tools from the last six months" src="docs/brief-creator.png"></a>
</p>

## Quick start

**First download.** Give this prompt to a local AI assistant.

```text
Save the offline HTML from https://github.com/wind127/ai-catchup in a new folder without replacing existing files, open it in a separate browser profile, verify the three-month office briefing has a 十分钟试一试 exercise and return the HTML path.
```

Click any card above to open that briefing, or [choose a role and time window](https://wind127.github.io/ai-catchup/) and select **生成我的简报** (Build my briefing). Look for **十分钟试一试** on a recommendation. No account, API key or server needed.

**Offline** · [Save AI-CatchUp.html](https://github.com/wind127/ai-catchup/releases/latest/download/AI-CatchUp.html) in a new folder and double-click it. With a source checkout, open `docs/index.html`. Select **行政办公** (Office) and **3 个月** (3 months), then **生成我的简报**. Check the three recommendations for **十分钟试一试**. The data stays at the downloaded edition.

**Updating an existing copy?** Bookmarks and practice progress depend on browser storage, the profile and the HTML path. Before replacing anything, reopen the original file in your usual profile, check **我的收藏** (My bookmarks) and keep a private list of the titles. Back up the HTML and use **导出简报** to save important briefings as Markdown. Neither file restores bookmarks automatically.

The current page reads earlier bookmark and practice lists and stores changes separately for each item. Earlier HTML copies cannot display these new changes. If both formats contain an entry, the current page uses the individual record.

```text
Update my offline copy from https://github.com/wind127/ai-catchup only after confirming the original HTML path, browser profile and backups of the file and bookmark list, then reopen it at the same path in that profile, compare 我的收藏 with the list and report any differences.
```

## Pick a briefing and try one task

- [Office work · Last three months](https://wind127.github.io/ai-catchup/#brief?role=office&months=3) — The deadline moved from Wednesday to Friday. Publication is still undecided. Select **十分钟试一试** (Try it in ten minutes), give the sample emails to an assistant and see whether it keeps the old date on your to-do list.
- [Study · Tools with a free option](https://wind127.github.io/ai-catchup/#brief?role=student&months=6&task=research&free=1) — Use six flashcards to tell figurative comparison, personification and parallelism apart. Shuffle the ones you missed and try again.
- [Creative work · Chinese tools first](https://wind127.github.io/ai-catchup/#brief?role=creator&months=6&tool=domestic) — Film a six-second unboxing and mute it. Have the tool add the sound of cardboard rubbing together. Listen for the moment the lid closes.

The web app exported the images above. You can also choose teaching, operations, design, development or everyday tasks. Set a start date, filter by task or tool, skip updates you don't need and bookmark others for the weekend. Track your practice or export the briefing with its sources as Markdown.

## What's covered?

The first edition covers 50 updates to 34 tools from **January 1 through December 13, 2026**. Time windows such as “last month” count back from the stated editorial cutoff and include both endpoints. The app flags requests outside this range. The archive lists every update.

| Label | First edition | Meaning |
| --- | ---: | --- |
| Previously paid, now free | 3 | Includes evidence of the old paid requirement and the new free offer. Time or region limits may apply. |
| Free option | 15 | The announcement mentions a free tier. Quotas may apply. |
| Paid | 7 | Requires a paid plan. |
| Conditional access | 25 | Preview access, organization permissions or unclear free availability. Excluded by the free filter. |

This is a curated Chinese collection with a cutoff date. We haven't signed in to every third-party service to test the features. The suggested ten minutes exclude account setup, queues and generation time. Practice with sample material. Check each provider for current features, availability and pricing.

## Privacy and offline use

The page filters data in your browser without calling a model or running analytics. Bookmarks and progress stay in the current browser on this device. Review the filters after the `#` in a URL before sharing it. External sources and third-party tools need a connection and follow their own policies.

The offline file keeps the version you downloaded. If the browser restricts storage or clipboard access, you can still read, keep items for the session and copy text manually.

## Develop locally

Use Node.js 22.14+ and npm. Gathering candidate updates and running the full suite also require Python 3.11+. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

```sh
git clone https://github.com/wind127/ai-catchup.git
cd ai-catchup
npm ci
npm start
```

Open the [local preview](http://127.0.0.1:4173/). Run `npm run build` to generate a standalone `dist/index.html`. Rebuild after source changes. When hosting your own copy, update the repository links in the source and the site address on the sharing image.

## How well do recommendations match?

[Evaluation and missed recommendations](docs/EVALUATION.md)

One AI reviewer labeled 24 development cases. A second labeled 16 held-out cases. Together the cases cover 8 roles and 27 distinct inputs. Compared with sorting by date, the first-result hit rate rose from 70% to 92.5%. The share with at least one match in the top three rose from 92.5% to 97.5%. On held-out cases alone, the new method scored 13/16 and 15/16 respectively. This small sample measures agreement with predefined needs. It tells us little about satisfaction, sharing or return visits.

```sh
npx playwright install chromium
npm run check
```

On Windows, tests use the system Edge browser when available. On a fresh Linux system, run `npx playwright install --with-deps chromium` first. The suite covers data and calendar boundaries, feed parsing, ranking, desktop and mobile interactions, offline use, clipboard behavior, image and text exports, keyboard access and serious or critical axe findings. Use `npm run eval` for the recommendation evaluation alone.

## Contribute updates

[Editorial and sourcing guide](docs/SOURCES.md) · [Ranking rules](src/engine.js) · [Project plan](docs/PLAN.md)

Five official feeds supply candidates daily. Each needs review before it enters a public briefing. Contributions should include an official announcement, publication date, access conditions and an exercise others can verify. Specific missed recommendations are welcome. Keep real work emails, meeting records and personal information out of submissions.

Before publishing, run `npm run eval -- --write` and `npm run build:page`. GitHub Pages serves this project from `docs` on `main`. To update the generated `docs/index.html`, edit `src` or `data` and rebuild.

## License

[MIT](LICENSE). External announcements and product trademarks belong to their respective owners.
