# 專案進度與交接

## 專案資訊

| 項目 | 現況 |
| --- | --- |
| 專案 | 今天不當超人｜After Work Club |
| 用途 | 為台灣社工、助人工作者及一般上班族提供 2026 年 12 月的節慶倒數盲盒。 |
| GitHub Repository | [milkpufftw-arch/after-work-club](https://github.com/milkpufftw-arch/after-work-club) |
| 目前版本 | MVP `1.0.0` 已發布。審訂版文案已發布。21 張插畫與舊網址相容修正位於 `feature/more-card-illustrations`，待審閱發布。 |
| 最近更新 | 2026-11-28（台灣時間） |
| MVP 基線 | [`feature/december-2026-mvp`](https://github.com/milkpufftw-arch/after-work-club/tree/feature/december-2026-mvp) 的 [`d8e0d24bb702feed664a399707278991ea126482`](https://github.com/milkpufftw-arch/after-work-club/commit/d8e0d24bb702feed664a399707278991ea126482)。 |
| 預設分支 | `main` 已包含 MVP 與專案管理文件。[合併紀錄](https://github.com/milkpufftw-arch/after-work-club/pull/2) |
| 最近重要成果 | 擴充至七個主題共 21 張完整插畫。試玩連拆先輪完同主題的三張，正式抽到的卡重開時保留固定配圖。 |
| 正式網站 | [GitHub Pages](https://milkpufftw-arch.github.io/after-work-club/) · [審訂版發布紀錄](https://github.com/milkpufftw-arch/after-work-club/actions/runs/46127078913) |

## 架構與技術

| 位置 | 用途 |
| --- | --- |
| `public/index.html`、`public/site-v2.css`、`public/site-v2.js` | 純靜態網站與互動。以 HTML、CSS 和原生 JavaScript ES modules 實作。 |
| `public/advent-calendar.js`、`public/card-content.js` | 以台灣日期判斷解鎖、抽取內容及管理卡片資料。卡片以主題代碼與序位識別，維護文案時保留既有識別。 |
| `public/theme-art-v2.js`、`public/card-type.js` | 七套開箱及 PNG 共用的卡面設定與繁體中文禁則換行。 |
| `public/card-export-v2.js`、`public/assets/` | Canvas PNG 匯出、分享文字及本機靜態素材。 |
| `tests/`、`playwright.config.js` | Node.js 單元測試、Playwright Chromium 桌面和手機尺寸測試、axe 無障礙自動檢查。 |
| `.github/workflows/`、`vercel.json` | GitHub Actions 自動測試、GitHub Pages 手動部署流程與 Vercel 靜態部署設定。 |

## 已完成功能

- 活動前倒數、台灣時區每日解鎖、活動期間正式抽取及活動後補開。
- 七個主題及 224 張繁體中文卡片。每個主題依原比例取整，職場與成就 13 張、生活特權與提案 8 張、可愛守護獸 6 張、神諭、祝福與暖心小語共 5 張。
- 季節插畫、行動與桌面版、獨立試玩、節慶開箱彩蛋、PNG 下載、原生分享介面與剪貼簿備援。
- 鍵盤焦點、對話框、減少動態效果、單元與瀏覽器測試及 GitHub Pages、Vercel 靜態部署設定。

## 進行中與待辦

- 審閱插畫擴充與舊資源網址相容修正，合併發布後用舊分頁及新分頁驗收試玩。
- 新版發布後，在 iOS 和 Android 實體裝置驗收卡面、分享視窗及 PNG 存檔。

## 已知問題及限制

- 日期依裝置時鐘換算為台灣時間。調整裝置時鐘會影響解鎖。
- 正式抽取結果存在同一裝置與瀏覽器的 `localStorage`。若瀏覽器拒絕保存，只能在目前頁面暫存。
- 自動測試以 Chromium 驗證主要行為與模擬原生分享呼叫，裝置實際顯示的系統分享視窗仍待驗收。
- 首次 GitHub Pages 發布與後續執行的摘要均有 `github-pages` 上傳檔，但部署步驟回報找不到。現象與 GitHub 官方專案記錄的上傳檔索引延遲一致。調整後的第 3 次發布已成功。[失敗紀錄](https://github.com/milkpufftw-arch/after-work-club/actions/runs/46102134311/job/140846718211) · [上游問題](https://github.com/actions/deploy-pages/issues/451)

## 外部服務與環境變數

- 網站執行時的資料留在瀏覽器，使用瀏覽器本機儲存、Canvas、Web Share 和剪貼簿等能力。不需要 API、帳號、後端、資料庫或第三方執行期服務。
- GitHub 儲存程式碼，GitHub Actions 執行自動測試。部署可使用現有的 GitHub Pages 工作流程或連接 Vercel，透過各平台授權管理，網站不讀取部署憑證。
- 站點無必要環境變數。測試可選擇以 `CHROMIUM_PATH` 指定瀏覽器執行檔，或以 `CI=1` 讓 Playwright 自行管理測試伺服器。參見 [環境變數範本](.env.example)。

## 安裝、測試與部署

在專案根目錄使用 Node.js 24、npm 與 Python 3。雲端若提供 `/usr/bin/chromium`，測試會自動使用。其他環境可執行 Playwright 瀏覽器安裝命令。

```bash
npm ci
npx playwright install chromium # 使用已安裝的 Chromium 時可略過
npm test
npm run dev
```

預設開發埠為 4173，網站根目錄為 `public/`。本階段重新執行 `npm test`，7 項單元測試及 26 項 Chromium 測試全數通過，涵蓋台灣時區、31 日解鎖、儲存、分享、PNG 下載與桌面及手機尺寸的無障礙自動檢查。本次於桌面及手機驗證試玩可載入全部 21 張插畫、正式卡重開配圖相同、PNG 與畫面一致，以及舊網址仍可載入原圖。

Vercel 以 `vercel.json` 提供 `public/` 靜態輸出。GitHub Pages 在經審閱的版本進入預設分支、並選定 GitHub Actions 為來源後，可手動執行發布流程。操作細節見 [README](README.md)。

## 從新工作環境接手

1. 從 GitHub 複製專案，核對遠端分支、最新提交及專案狀態。一般開發從 `main` 接續。若要驗證尚待合併的插畫擴充與相容性修正，請切換至 `feature/more-card-illustrations`。
2. 依上方步驟安裝及執行測試，再依 [AGENTS.md](AGENTS.md) 開新任務分支。可用 [CHANGELOG.md](CHANGELOG.md) 追蹤各階段成果。
3. 根據當次任務更新此頁，保留可驗證的遠端分支、版本與提交資訊。使用者確認的備份與復原步驟見 [AGENTS.md](AGENTS.md)。
