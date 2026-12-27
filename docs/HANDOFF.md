# pl-ikze-ike 接手紀錄

## 當前發布狀態（2026-12-28）

- **產品定位**：**(A) 類硬法規地區限定 App**（`data-region="PL"`，Poland）— 波蘭私人退休帳戶 IKE vs IKZE 稅務與淨資產比較試算器。
- **目前版本**：`v001 · Beta`（預覽／本機提交版號 `v001`）
- **Git / GH 狀態**：已完成乾淨本機 `git commit`（`main` 分支，無遠端），**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（遵守 `R162` + `R181`，不個別執行 `gh repo create`）。

## 硬防線與評審團 2.1 驗收紀錄

- **評審團 2.1 最終分數**：**93 / 100（零 P0／零 P1）**
  - 第 1 輪（84 分）：檢出手機動作列文字重疊（P1）、手機分頁 2 淨資產矩陣第 4 欄裁切（P1）、溢額口徑與 `beforeprint` 展開細節（P2）→ 已全面修繕。
  - 第 2 輪（93 分）：雙端實機截圖與原始碼覆驗通過，零 P0/P1；並順手修畢唯一可選 P2（移除 `#printBtn` 預開 `<details>` 改統一交由 `beforeprint`/`afterprint` 還原狀態）。
- **自動化防線**：
  - `node --test tools/verify.mjs`：20 / 20 全數通過（含 `LAW_META`、`Date.UTC()` `reviewDue` 邊界、2025/2026 限額、12%/19%/32% PIT、溢額分配、提前解約 Zwrot、整數 grosze 守恆、18 語 `directory-names.json`、離線白名單與 SW 一致性）
  - `node ../webapp-kit/tools/stability-lint.mjs . --strict`：PASS（0 error, 0 warn）
  - `node ../webapp-kit/tools/stability-smoke.mjs pl-ikze-ike`：PASS（8/8 關全綠）
  - 無頭實機尺寸量測：桌機 `1280×800` `shRatio = 1`（`headerH = 44px`）；手機 `390×844` 分頁 1 `shRatio = 1.49`（`headerH = 44px`）、分頁 2 `shRatio = 1`、無水平溢位。

## 公開清單 18 語系一句話自然簡介草稿（`R040`）

- `en`：Compare Poland 2025–2026 IKE (0% Belka) and IKZE (12%/19%/32% PIT deduction, 10% exit tax) limits and net wealth offline.
- `zh-TW`：離線比較波蘭 2025–2026 年 IKE（免 19% 資本稅）與 IKZE（12%/19%/32% 抵稅、10% 提領稅）上限與稅後淨值。
- `zh-CN`：离线比较波兰 2025–2026 年 IKE（免 19% 资本税）与 IKZE（12%/19%/32% 抵税、10% 提领税）上限与税后净值。
- `ja`：ポーランドの 2025〜2026 年 IKE（Belka 税 0%）と IKZE（PIT 控除・10% 課税）の上限と税引後資産をオフラインで比較。
- `ko`：폴란드 2025~2026년 IKE(비과세)와 IKZE(소득세 공제·10% 분리과세) 한도 및 세후 자산을 오프라인으로 비교합니다.
- `es`：Compara sin conexión los límites y el patrimonio neto de IKE (0% Belka) e IKZE (deducción IRPF y 10% al retirar) en Polonia 2025–2026.
- `pt`：Compare offline os limites e o patrimônio líquido de IKE (0% Belka) e IKZE (dedução PIT e 10% na saída) na Polônia 2025–2026.
- `fr`：Comparez hors ligne les plafonds et la valeur nette IKE (0 % Belka) et IKZE (déduction PIT et 10 % à la sortie) en Pologne 2025–2026.
- `de`：Vergleichen Sie offline Polens IKE- (0 % Belka) und IKZE-Limits (12–32 % PIT-Abzug, 10 % Auszahlungssteuer) für 2025–2026.
- `it`：Confronta offline limiti e rendimento netto di IKE (0% Belka) e IKZE (deduzione PIT e tassa 10%) in Polonia 2025–2026.
- `ru`：Офлайн-сравнение лимитов и чистого дохода польских счетов IKE (0% Belka) и IKZE (вычет PIT и 10% при выводе) за 2025–2026 гг.
- `tr`：Polonya 2025–2026 IKE (%0 Belka) ve IKZE (PIT indirimi, %10 çıkış vergisi) limitlerini ve net getiriyi çevrimdışı karşılaştırın.
- `ar`：قارن دون اتصال حدود وصافي ثروة حسابي التقاعد البولنديين IKE وIKZE لعامي 2025–2026 مع خصم PIT وضريبة 10%.
- `hi`：पोलैंड के 2025–2026 IKE (0% बेलका) और IKZE (PIT कटौती, 10% निकासी कर) सीमाओं और शुद्ध लाभ की ऑफ़लाइन तुलना करें।
- `bn`：পোল্যান্ডের ২০২৫–২০২৬ IKE (০% বেলকা) এবং IKZE (PIT ছাড় ও ১০% কর) সীমা ও নিট রিটার্ন অফলাইনে তুলনা করুন।
- `id`：Bandingkan batas dan hasil bersih IKE (0% Belka) vs IKZE (potongan PIT, pajak keluar 10%) Polandia 2025–2026 secara luring.
- `vi`：So sánh ngoại tuyến hạn mức và giá trị ròng IKE (0% Belka) với IKZE (khấu trừ PIT, thuế rút 10%) tại Ba Lan 2025–2026.
- `th`：เปรียบเทียบวงเงินและผลตอบแทนสุทธิ IKE (ปลอดภาษี Belka) กับ IKZE (ลดหย่อน PIT และภาษีถอน 10%) ของโปแลนด์ปี 2025–2026 แบบออฟไลน์

## 跨年度維護與轉正待辦

- 每年底依波蘭家庭、勞動與社會政策部（MRPiPS）新年度公告更新 `calc.js` 內 `LIMITS_GROSZE` 與 `LAW_META.taxYear` / `reviewDue`。
- 若從 `Beta` 轉正式版，須依 `languages.md` 補齊全 18 語系 UI（目前依 `(A)` 類 Beta 期豁免提供 `pl` / `en`）並通過 `PERSONA-QA.md`。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T16:50:13.874Z
- **GitHub 儲存庫**：https://github.com/peterkuo/pl-ikze-ike（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/pl-ikze-ike/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs pl-ikze-ike --sync --queue` 投遞至 `webApps` 待合批收錄。
