# 今天不當超人｜After Work Club

台灣時間 2026 年 12 月限定的聖誕 × 跨年倒數盲盒。為社工、助人工作者和一般上班族準備的下班小驚喜，適合手機與桌面瀏覽。

## 怎麼玩

- 12 月 1 日至 31 日，台灣時間每天 00:00 解鎖一格。到期的盒子可以補開，活動結束後 31 格仍可拆封或回顧。
- 每個正式日期從對應主題抽一張卡片。結果存在目前瀏覽器的 `localStorage`，裝置或瀏覽器換了會有自己的紀錄。清除瀏覽資料會清掉紀錄。
- 試玩可隨時進入並挑選七個主題，試玩抽取不寫入正式紀錄。
- 七套主題各有三張插畫，共 21 張。插畫依卡片類型搭配，同一主題的試玩會先輪完三張才重複。正式卡重開和下載時會顯示相同的完整插畫。中文句末標點會連著前一個字換行。文字分享會依瀏覽器能力使用系統分享、複製到剪貼簿，或顯示可手動複製的文字。
- 平安夜有星光、聖誕節有雪花、跨年有煙火和通關字樣。系統若開啟「減少動態效果」，會直接顯示卡片與節日文字。

## 開發與測試

網站為純靜態 HTML、CSS 和原生 JavaScript。執行站點需要 Python 3 或任何靜態檔案伺服器。Node.js 24 和 npm 用於自動測試，第三方測試套件不會隨網站部署。

```bash
npm run dev
```

預設埠為 4173，根目錄為 `public/`。瀏覽器用裝置日期換算台灣時間。活動前可用「試玩盲盒」驗收，Playwright 測試會模擬指定日期以驗證正式日曆。

```bash
npm ci
npx playwright install chromium
npm test
```

雲端容器已有 `/usr/bin/chromium` 時可略過第二步。可用 `CHROMIUM_PATH` 指定其他 Chromium 執行檔。測試涵蓋 31 日解鎖、台灣午夜、跨頁籤存檔、試玩、補開、節日特效、匯出、分享與行動和桌面版的 axe 自動檢查。

## 內容與部署

- `public/card-content.js` 有七套主題，各有 32 張卡，合計 224 張。每行為 `標題|內文`，主題內依檔案開頭的類別順序排列。站點以主題代碼加行序識別本機存檔。更新已發布的內容時應維持既有主題代碼與卡片位置。
- `public/advent-calendar.js` 管理台灣日期、解鎖、抽卡與儲存。站點不使用後端、API、帳號或雲端資料庫。
- `public/assets/` 包含本機 WebP 節慶插畫與紙張紋理。主視覺與 `assets/card-illustrations/` 的卡面為本專案製作的生成插畫。`public/theme-art-v2.js` 管理插畫、配色和試玩抽取，`public/card-type.js` 為頁面和 PNG 處理繁體中文禁則換行。
- 已發布的 `public/assets/cards/` 仍提供與 `public/assets/card-illustrations/` 相同的主題原圖，供部署前已開啟的舊頁面使用。新增插畫放在 `public/assets/card-illustrations/`，更新七張相容原圖時同步更新兩個位置。
- **Vercel** 匯入專案並使用儲存庫內的 `vercel.json`。專案根目錄為儲存庫根目錄，無建置步驟，輸出 `public/`。連接完成後可為功能分支建立 Preview Deployment。
- **GitHub Pages** 在 GitHub 的 Settings → Pages 將來源設為 GitHub Actions。將經審閱的版本合併至 `main` 後，從 Actions 開啟 **Publish static site to GitHub Pages**，點 **Run workflow** 並選 `main`。流程先封裝 `public/`，再由獨立工作等待 60 秒後部署。成功後，以工作流程顯示的網址為準。發布時若回報找不到 `github-pages` 上傳檔，從工作流程頁開啟一筆新的 **Run workflow**，避免同一筆執行重跑全部工作時出現同名上傳檔。

## 文案語氣參考

職場幽默從日常細節和反差出發。生活提案留給使用者自己選擇。守護獸可以單純做一件可愛的事。平安夜也照顧喜歡安靜獨處的人，跨年則用帶有儀式感的語氣道別。

| 類型 | 文案範例 |
| --- | --- |
| 職場幽默 | `survival-5` 十二月限定語助詞 |
| 隱藏成就 | `office-11` 準時散會成就 |
| 下班特權券 | `milestone-16` 年度回顧免交券 |
| 快樂生活提案 | `survival-19` 重播一首老歌 |
| 可愛守護獸 | `office-22` 迴紋針章魚 |
| 下班神諭 | `finale-28` 新年第一個好運 |
| 暖心小語 | `finale-32` 今天不當超人 |

## 跨環境接續開發

- 先閱讀 [開發與交付規範](AGENTS.md)、[目前進度與交接方式](PROJECT_STATUS.md)及[變更紀錄](CHANGELOG.md)，再確認要接續的 GitHub 分支與提交。若 `main` 仍為初始版本，請從狀態文件列出的功能分支接續。
- 開發伺服器與網站本身可直接啟動。測試若需要自訂 Chromium 路徑或模擬 CI 模式，可參考 [測試環境變數範本](.env.example)。變數由執行測試的 shell 傳入。
- 每個可交付階段都應記錄驗證結果、更新交接文件、提交並核對 GitHub 遠端保存。需審閱時以 Pull Request 交付。
