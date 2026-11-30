# 代理人介面規格

字選是沒有後端的靜態網站。給 AI 代理人或其他程式用的介面有四種，都不需要金鑰：

| 介面 | 位置 | 用途 |
| --- | --- | --- |
| `llms.txt` | <https://cpnei.github.io/font-select/llms.txt> | 給代理人的簡短入口說明 |
| 字型目錄 | <https://cpnei.github.io/font-select/catalog.json> | 全部字型的機器可讀資料 |
| 搭配分享連結 | `https://cpnei.github.io/font-select/#pairing?…` | 讓使用者在瀏覽器開啟指定的標題與內文搭配 |
| 搭配 JSON | 網站「分享搭配」面板匯出或匯入 | 一組搭配的套用規格 |

這四種都在建置時由 `src/fonts.ts` 產生，跟網頁使用同一份字型定義，所以內容會一致。首頁 `<head>` 也有 `<link rel="alternate" type="application/json">` 指向目錄。

`llms.txt` 的慣例是放在網域根目錄，但本站是 GitHub Pages 專案網站，所以只能放在 `/font-select/` 底下。

## 相容性

- 目錄與搭配 JSON 都有 `version`，搭配連結則有 `v` 參數，目前都是 `1`。
- 在同一版內只會新增欄位，不會刪除欄位或改變既有欄位的意義。讀取時請忽略不認得的欄位。
- 字型 `id` 是穩定的識別碼。字型下架時，`id` 會從目錄消失，舊連結開啟時會顯示錯誤。

## 字型目錄 `catalog.json`

### 頂層欄位

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `version` | number | 目錄格式版本，目前是 `1` |
| `name`、`url`、`description` | string | 網站名稱、正式網址（以 `/` 結尾）、說明 |
| `language` | string | `zh-Hant-TW` |
| `documentation` | string | 這份文件的網址 |
| `updatedAt` | string | 最近一批字型的加入時間，ISO 8601 |
| `categories` | string[] | 分類名稱，例如 `黑體`、`明體` |
| `pairing` | object | 搭配連結的格式，見[搭配分享連結](#搭配分享連結) |
| `fonts` | object[] | 字型清單 |

### `fonts[]`

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `id` | string | 穩定識別碼，用於搭配連結和搭配 JSON |
| `name`、`englishName` | string | 顯示名稱與英文或別名 |
| `author` | string | 作者或發行單位 |
| `category` | string | `categories` 其中之一 |
| `description` | string | 一句話的風格說明 |
| `addedAt` | string | 加入本站的時間，ISO 8601 |
| `weights` | number[] | 字型實際提供的字重，本站不合成粗體 |
| `defaultWeight` | number | 預設字重，一定在 `weights` 裡 |
| `fontFamily` | string | 作者發布的字型家族名稱，安裝桌面字型後用這個名稱指定 |
| `fontStretch` | string？ | 只有寬窄變體才有，值是 CSS `font-stretch`，例如 `condensed` |
| `sourceUrl` | string | 作者的官方來源 |
| `downloadUrl` | string | 官方下載位置 |
| `license` | string | SPDX 識別碼，目前都是 `OFL-1.1` |
| `licenseUrl` | string | 本站保存的授權全文 |
| `webFonts` | object[] | 每個字重各一筆網頁載入方式，順序跟 `weights` 相同 |

### `webFonts[]`

| 欄位 | 型別 | 說明 |
| --- | --- | --- |
| `fontWeight` | number | 這一筆對應的字重 |
| `hosting` | `"public-cdn"` 或 `"self-host"` | 載入方式，見下方說明 |
| `family` | string？ | `public-cdn` 才有。載入 CSS 後，`font-family` 要寫的名稱 |
| `stylesheetUrl` | string？ | `public-cdn` 才有。Google Fonts 或 jsDelivr 的 CSS |

### 不要直接引用本站的字型檔

`hosting` 標示其他網站要怎麼使用這個字重：

- **`public-cdn`**：Google Fonts 與 jsDelivr 是供公開引用的 CDN，可以直接用 `<link rel="stylesheet" href="…">` 載入，再把 `font-family` 設成 `family`。這些 CSS 會依 `unicode-range` 分片，瀏覽器只下載用到的字元。
- **`self-host`**：沒有可直接引用的網址。請從 `downloadUrl` 取得官方檔案，依授權轉成 WOFF2 並放在自己的網站，再宣告 `@font-face`。CJK 完整字型通常有數 MB，建議依實際用到的字元製作子集。

本站網頁自己使用的字型檔放在 GitHub Pages 上，有[容量與流量限制](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)。所以目錄、`llms.txt` 和搭配 JSON 都不列出這些檔案的網址，也請不要從頁面原始碼或網路請求找出網址，再寫進其他網站。要讓使用者看預覽，請改給[搭配分享連結](#搭配分享連結)。

`self-host` 字型自行託管後，可以這樣宣告：

```css
@font-face {
  font-family: "<fontFamily>";
  src: url("/fonts/<你的檔名>.woff2") format("woff2");
  font-weight: <webFonts[].fontWeight>;
  font-display: swap;
}
```

## 搭配分享連結

格式在 `catalog.json` 的 `pairing.urlTemplate`：

```
https://cpnei.github.io/font-select/#pairing?v=1&heading={headingFontId}&headingWeight={headingWeight}&body={bodyFontId}&bodyWeight={bodyWeight}
```

| 參數 | 必填 | 說明 |
| --- | --- | --- |
| `v` | 是 | 目前是 `1` |
| `heading`、`body` | 是 | 標題與內文的字型 `id` |
| `headingWeight`、`bodyWeight` | 是 | 該字型 `weights` 裡的字重 |
| `headingText` | 否 | 標題文案，最多 80 個 UTF-16 字元單位，不能有換行 |
| `bodyText` | 否 | 內文文案，最多 400 個 UTF-16 字元單位，可以換行 |

- 參數值要用 `encodeURIComponent` 或 `URLSearchParams` 編碼。
- 整個網址（包含 `#` 後方）不能超過 2,000 字元，文案太長時請改用搭配 JSON。
- 參數放在網址 fragment（`#` 後方），瀏覽器不會把它傳給伺服器，本站也不保存分享內容。
- 只要有任何一項無效（字型不存在、字重不支援、文案太長），網站就會顯示錯誤並維持原本的搭配。
- 已開啟的頁面修改 fragment 也會套用新的搭配。

例如：<https://cpnei.github.io/font-select/#pairing?v=1&heading=noto-serif-tc&headingWeight=700&body=noto-sans-tc&bodyWeight=400>

## 搭配 JSON 第 1 版

在網站「分享搭配」面板可以複製、下載這份 JSON，也可以匯入，檔案上限 16 KB。

```json
{
  "version": 1,
  "heading": {
    "fontId": "line-seed-tw",
    "name": "LINE Seed TW",
    "fontFamily": "LINE Seed TW_OTF",
    "fontWeight": 700,
    "sourceUrl": "https://seed.line.me/index_tw.html",
    "downloadUrl": "https://seed.line.me/src/images/fonts/LINE_Seed_TW.zip",
    "license": "OFL-1.1",
    "licenseUrl": "https://cpnei.github.io/font-select/licenses/line-seed-tw.txt",
    "webFont": { "hosting": "self-host" }
  },
  "body": { "…": "格式與 heading 相同" }
}
```

- `heading` 和 `body` 的欄位跟目錄裡對應的字型一致。差別是只有選定的字重，所以 `fontWeight` 是單一數字，`webFont` 是單一物件，格式同 `webFonts[]`，但沒有 `fontWeight`。
- 舊版網站匯出的 JSON 沒有 `hosting` 欄位，本站字型的 `webFont` 會有 `family` 與 `woff2Url`。這種檔案仍然可以匯入，但請不要使用裡面的 `woff2Url`。
- 有 `fontStretch` 的字型會一併帶上。
- 只有使用者勾選「附上我的標題與內文」時，各角色才會有 `text`。
- 匯入時只讀 `version`、`fontId`、`fontWeight` 和選填的 `text`，其餘欄位是給套用的人或程式參考。`text` 的長度與換行限制跟分享連結相同。
