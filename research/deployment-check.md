# GitHub Pages 部署前檢查

日期：2026-11-30。結論：**靜態路徑與資料保存檢查通過，發布仍須處理下述來源權利待確認事項。** 沒有建立 Repository、上傳或遠端發布；本地子目錄模擬不等於 GitHub Pages 上線驗收。

## 技術與敏感資訊

- 根目錄 index.html、wiki.html 及閱讀室內嵌文件的連結以模擬 Pages 專案前綴 `/women-titles-wiki/` 解析，檢查沒有跳出專案、遺失檔案或錨點。閱讀室的 doc、anchor 與原始 Markdown 連結各自核對。
- 另以只接受上述前綴的本機 HTTP 服務實際開啟簡報第9頁，沿 S03 來源到閱讀室，確認 S03-P020 與原文相對路徑；再用文件選單切到字義辭典與 S05，確認 char-康、S05-T01-R066 均存在，返回簡報仍保留專案前綴。這是子目錄模擬實測，不是假稱已部署 GitHub Pages；測試後已停止服務。
- 公開 HTML 的連結未使用本機磁碟、file 協定、loopback 主機或網站根目錄絕對路徑；無外部腳本、字型、AI API、伺服器查詢或登入依賴。研究紀錄中的本機測試字樣是歷程文字，不是部署連結，予以保留。
- 對待公開文字檔做私鑰、常見 API／GitHub／AWS 權杖、明文憑證賦值、使用者家目錄及電子郵件樣式掃描；未發現具體個人本機路徑或憑證。程式中的 token 是字串替換變數，並非權杖。這是樣式掃描與人工複核，不是保證能辨識所有秘密。
- README、AGENTS、Workflow、研究紀錄、三份教學 Markdown、Wiki 索引及24知識文件、來源目錄與10份原始來源均保留。官方授權說明 PDF 是條件備查，不算新增歷史來源。
- 新增 `.nojekyll`，避免以預設 Jekyll 處理原始靜態檔。公開來源條件另存 sources/rights/；沒有重設整站授權、修改歷史知識或重新設計簡報。

實際檔案清單、相對連結檢查數、敏感樣式結果與保留雜湊見[部署稽核 JSON](deployment-audit.json)。可在根目錄執行 `node research/deployment-audit.cjs --report` 重跑只讀取檔案的靜態檢查；該指令不會建立 Repository 或上傳。

## 原始資料使用條件

### 維基文庫來源

S01–S08、S10 實際取自維基文庫；各原檔已有書目、網址、固定修訂、實際 license 連結及格式整理說明。新增來源使用說明明示維基文庫貢獻者署名、修訂連結、變更說明及 CC BY-SA 4.0 的條件。復用含現代轉錄、注釋或整理時，不能把古籍年代久遠推成全頁都沒有權利限制，也不能忽略相同方式分享。涉及改作的專案新增內容採何種相容授權，發布者仍須明確決定，不能由本次技術檢查替作者授權。

### 教育部辭典：尚待確認

本次實際讀取[教育部公眾授權頁](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/index.html)及[官方使用說明](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/reviseddict_10312.pdf)，核得 CC BY-ND 3.0 TW、指定署名、版本確認、完整保留使用說明與不得修改條目等條件。官方 PDF 已原樣保存；[來源使用說明](../sources/rights/README.md)保留機構名、各條網址及原來所見版次。

S09 是跨第四、第六版的17條有限義項摘記，並非完整授權資料包；與資料包版本編號的對應未查定。本次也沒有取得「有限節錄／重排成互動字義卡」符合禁止改作及額外說明的明確個案核准。**公開前須確認適用依據，必要時向權利人釐清，不可僅因是作業或摘錄短便標記無條件通過。** 既有短引與本專案分析保持分開，不擅刪原研究資料，也不把教育部資料改標 CC BY-SA。

這項待確認涉及 index.html、wiki.html、S09、教學文稿及相關字義文件；只排除 S09.md 不會移除所有引文。下列完整上傳清單是權利條件確認後的候選清單，並非建議在待確認事項未處理前一鍵公開全站。

## 需上傳的完整結構

應保持大小寫與相對位置；目錄不可改名或扁平化。根目錄作為 Pages 發布來源，完整候選清單如下，逐檔清單另見 JSON 的 manifest。

```text
.nojekyll
index.html
wiki.html
README.md
AGENTS.md
workflow.md
wiki/
  index.md
  concepts/       6 份
  titles/         6 份
  characters/     5 份
  people/         6 份
  comparisons/    1 份
sources/
  catalog.md
  originals/      S01.md–S10.md
  rights/
    README.md
    moe-reviseddict-usage.pdf
teaching/
  outline.md
  claim-map.md
  script.md
  build.cjs
  check.cjs
  local-check-report.json
  browser-layout-report.json
research/
  ingest-log.md
  review-log.md
  reflection.md
  deployment-check.md
  deployment-audit.cjs
  deployment-audit.json
```

build.cjs、check.cjs 與測試 JSON 不是網頁執行時依賴，但為完整保存作業流程，建議隨專案上傳；現有 README 有連向檢查報告，不宜只刪報告卻留下連結。build 後的 wiki.html 已包含閱讀快照；仍須保留原始 Markdown，供原文連結與後續維護。

## 不需上傳／不得上傳

目前工作目錄未發現實際下載暫存 HTML、cache、node_modules 或秘密設定檔；沒有可據以刪除的無關檔案。以下若日後出現，應排除，而非把測試報告一律當暫存刪除：

- `.git/`、`.codex/`、`.agents/`、IDE 工作區狀態。
- `.env`、私鑰、含密碼或權杖的設定檔。
- `node_modules/`、`.cache/`、`__pycache__/`、`playwright-report/`、`test-results/`。
- 臨時下載、伺服器日誌、`.tmp`、`.bak`、系統縮圖與 `.DS_Store`、`Thumbs.db`、`desktop.ini`。

`.nojekyll` 是必要的部署輔助檔，不能與無關隱藏檔一起省略。若日後改用 Actions 發布或只部署部分子資料夾，需重新核對產物與原文連結，不沿用本次根目錄清單的結論。

## 查核依據與仍未做的事

外部條款僅讀取官方來源：教育部公眾授權頁及使用說明、教育部第六版版權頁與昭的第四版頁面、Creative Commons 條款、[維基媒體使用條款](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use)、[GitHub Pages 說明](https://docs.github.com/en/pages/getting-started-with-github-pages/about-github-pages)。維基文庫版權資訊及維基媒體繁體使用條款網址初次無法讀取，改讀官方基金會原文條款，沒有假稱前兩頁取得成功。

沒有檢查未建立的真實 GitHub Pages 網站、Repository 權限、DNS、HTTPS 發布結果或學習成效；上述權利待確認也未被技術測試解除。原始知識、來源及文稿以執行前後雜湊比對，不作歷史內容改寫。
