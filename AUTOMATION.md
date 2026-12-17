# Isola di Carta · 学习追踪与 ≥ 80% 课程自动更新流水线说明

## 1. 为什么旧的 Apps Script 脚本无法自动出新关卡？

Google Apps Script（`google-apps-script/Code.template.gs`）只运行在 Google 云端表格环境里，它的职责是：
1. 接收网页端上传的做题遥测数据并写入 `Yumo_Learning_Analytics`（`Attempts`、`Sessions`、`Domain_Summary` 等工作表）。
2. 在每周定时触发或达到特定题数里程碑时，生成中文家长分析报告（HTML 邮件 / Google Doc 报告）。

它**无法访问 GitHub 仓库**，也不能编写包含图片场景、交互式导图和 Vite 静态打包的 TypeScript/JSON 关卡并部署到 GitHub Pages，因此以前每次完成整季 60 关后才会看到“全通关但没有下一季”。

---

## 2. 新的自动化闭环架构（每日 21:30 罗马时间）

通过定时自动化任务（`Europe/Rome` 每晚 **21:30**）打通 **Drive 学情导出 → 本地分析脚本 → 智能生成 Season N+1 → 严格校验 → 线上构建部署 → 无头浏览器真机复核**：

1. **拉取最新学习数据**：
   ```bash
   mkdir -p /tmp/yumo
   gdrive readonly export 1exvwpOyQ0fm2AlIiUnbv9mfFCjkgPTqXVMI_-vFdius /tmp/yumo/analytics.xlsx --format xlsx
   ```

2. **运行进度阈值与短板计算**：
   ```bash
   python3 scripts/check_progress.py /tmp/yumo/analytics.xlsx
   ```
   脚本会自动汇总：
   - 每个赛季的完成度（如 `season_1: 60/60`, `season_2: 60/60`, `season_3: 0/60`）
   - 当前活跃赛季（`activeSeason`）与是否已达 **≥ 80%（`needsNewSeason: true`，即 60 关中完成 ≥ 48 关）**
   - 薄弱题型（`weakSubSkills`：首次答对率最低的认知维度，如精读、比喻、名词命名、审题）
   - 意大利初一四科表现（`schoolSubjectStats`: `antologia` / `epica` / `storia` / `scienze`）

3. **判断是否生成下一季（Season N+1）**：
   - 若 `needsNewSeason == false`（当前活跃季低于 80%）：仅汇报最新学习数据摘要与最薄弱 1–2 个能力项，不做无意义发版。
   - 若 `needsNewSeason == true` 且 `src/data/generatedSeasons/season_<nextSeasonNumber>.json` 尚未存在：
     - 结合当前薄弱 `subSkill` 与下一阶段初一课程主线，生成完整 60 关 JSON 赛季包（6 个主题世界 × 10 关，每 10 关设一关无评分压力的 `Prova Orale Serena` 口试关，学术关配备 `mappaLampo` 闪电导图、`termGlossary` 行内释义、均衡的 `a/b/c` 答案分布与触控 `concept_match` 配对实践）。
     - 通过 Vite 的 `import.meta.glob('./season_*.json', { eager: true })`（`src/data/generatedSeasons/index.ts`），新赛季无需修改任何主逻辑代码即可自动进入大地图与进度面板。

4. **自动校验、打包、部署与真机视觉验收**：
   ```bash
   node scripts/season-tools.mjs merge src/data/generatedSeasons/season_<N>.json ...
   node scripts/season-tools.mjs validate src/data/generatedSeasons/season_<N>.json
   ```
   - 确保 `errors: 0, warnings: 0`。
   - 递增 `public/sw.js` 的 `CACHE_NAME` 版本号，运行 `npm run lint` 与 `npm run build`。
   - 推送 `main`，并将 `dist/` + `.nojekyll` 发布到 `gh-pages`，等待 GitHub Pages 构建状态变为 `built`。
   - 使用 Playwright 无头 Chromium（`1024×768` iPad 视口）访问线上地址截图核查，**务必拦截 `**/script.google.com/**`**，绝不向真实学情表格写入任何测试遥测记录。

---

## 3. Google Apps Script 模板同步提示

每当游戏端新增题型或学科维度时，`google-apps-script/Code.template.gs` 也会同步更新（如 v11.0 已加入 `concept_match` 与四科复习统计表）。如需让**云端自动邮件报告**也包含新指标，只需将最新的 `google-apps-script/Code.template.gs` 覆盖粘贴到您的 Google Apps Script 项目并重新点击 **部署 → 管理部署 → 新建版本**。
