import { categories, fonts } from './fonts.ts';
import { fontStretch, licenseUrl, publishedFamily, webFontSpec } from './font-spec.ts';
import { maxShareUrlLength, pairingFragment, pairingSpecVersion, pairingTextLimits } from './pairing-share.ts';

export const catalogVersion = 1;
export const catalogPath = 'catalog.json';
export const llmsPath = 'llms.txt';
export const agentDocsUrl = 'https://github.com/cpnei/font-select/blob/main/docs/agent-interface.md';

interface Site { url: string; name: string; description: string }

export const pairingUrlTemplate = (siteUrl: string) => siteUrl + pairingFragment
  + `v=${pairingSpecVersion}&heading={headingFontId}&headingWeight={headingWeight}&body={bodyFontId}&bodyWeight={bodyWeight}`;

/** The machine-readable catalog published at `catalog.json`. Built from the same definitions as the page. */
export function buildCatalog(site: Site) {
  return {
    version: catalogVersion,
    name: site.name,
    url: site.url,
    description: site.description,
    language: 'zh-Hant-TW',
    documentation: agentDocsUrl,
    updatedAt: fonts.reduce((latest, font) => font.addedAt > latest ? font.addedAt : latest, ''),
    categories: categories.filter(category => category !== '全部字型'),
    pairing: {
      specVersion: pairingSpecVersion,
      urlTemplate: pairingUrlTemplate(site.url),
      optionalParams: {
        headingText: { maxLength: pairingTextLimits.heading, singleLine: true },
        bodyText: { maxLength: pairingTextLimits.body, singleLine: false },
      },
      maxUrlLength: maxShareUrlLength,
    },
    fonts: fonts.map(font => {
      const stretch = fontStretch(font);
      return {
        id: font.id,
        name: font.name,
        englishName: font.englishName,
        author: font.author,
        category: font.category,
        description: font.description,
        addedAt: font.addedAt,
        weights: font.weights,
        defaultWeight: font.defaultWeight,
        fontFamily: publishedFamily(font),
        ...(stretch ? { fontStretch: stretch } : {}),
        sourceUrl: font.sourceUrl,
        downloadUrl: font.downloadUrl,
        license: font.license,
        licenseUrl: licenseUrl(font, site.url),
        webFonts: font.weights.map(weight => ({ fontWeight: weight, ...webFontSpec(font, weight) })),
      };
    }),
  };
}

/** A short guide at `llms.txt` (https://llmstxt.org) that points agents at the catalog and share formats. */
export function renderLlmsTxt(site: Site) {
  const catalog = buildCatalog(site);
  const example = catalog.pairing.urlTemplate
    .replace('{headingFontId}', 'noto-serif-tc').replace('{headingWeight}', '700')
    .replace('{bodyFontId}', 'noto-sans-tc').replace('{bodyWeight}', '400');
  return `# ${site.name}

> ${site.description}

這是沒有後端的靜態網站，沒有需要金鑰的 API。代理人可以讀取下列靜態檔案，或組出分享連結讓使用者在瀏覽器預覽。所有字型都以 SIL Open Font License 1.1 授權，少數另附上游的補充條款；免費商用仍有條件，再散布與修改須依 \`licenseUrl\` 的全文辦理。

## 資料

- [字型目錄 JSON](${site.url}${catalogPath}): 全部 ${catalog.fonts.length} 款字型的 ID、名稱、分類、作者、字重、官方下載、授權全文網址，以及每個字重的網頁載入方式（\`webFonts[]\`）。
- [代理人介面規格](${agentDocsUrl}): 目錄欄位、分享連結參數與搭配 JSON 第 ${pairingSpecVersion} 版的完整說明。

## 預覽標題與內文搭配

用目錄的 \`id\` 和該字型 \`weights\` 裡的字重填入：

\`${catalog.pairing.urlTemplate}\`

例如 ${example}

可另加 \`headingText\`（最多 ${pairingTextLimits.heading} 個 UTF-16 字元單位、單行）與 \`bodyText\`（最多 ${pairingTextLimits.body} 個）帶入文案，參數須經 URL 編碼，整個網址不超過 ${maxShareUrlLength} 字元。參數放在 \`#\` 後方，不會傳到伺服器。

## 在網頁使用字型

讀取目錄裡的字型，選定字重後，先看 \`webFonts[].hosting\`：

- \`public-cdn\`：\`stylesheetUrl\` 來自 Google Fonts 或 jsDelivr，可直接以 \`<link rel="stylesheet">\` 用在正式網站。把 \`font-family\` 設成該項的 \`family\`，並套用 \`fontWeight\` 與適用時的 \`fontStretch\`。
- \`self-host\`：沒有可直接引用的網址。請從 \`downloadUrl\` 取得官方字型，依授權轉成 WOFF2 並放在自己的網站，再以 \`fontFamily\` 宣告 \`@font-face\`。CJK 完整字型通常有數 MB，建議依實際用到的字元製作子集。

本站網頁自己載入的字型檔放在 GitHub Pages 上，有流量限制，**請不要從其他網站直接引用本站的字型檔網址。** 要讓使用者看預覽，請改給上面的搭配連結。

桌面排版一律從 \`downloadUrl\` 取得官方字型，並以 \`fontFamily\` 指定。

## 選用

- [首頁](${site.url}): 互動預覽、比較與搭配工具。
- [原始碼](https://github.com/cpnei/font-select): 字型定義在 \`src/fonts.ts\`。
`;
}
