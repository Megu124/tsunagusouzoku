// 松本恵オンラインサロン「相続発生後のリアル」 — 墨と朱デザイン
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const JSZip = require("jszip");
const fs = require("fs");
const path = require("path");
const pi = require("react-icons/pi");
const { applyTheme } = require("/mnt/skills/public/pptx/scripts/apply_theme.js");

const MEDIA = path.join(__dirname, "media");
const OUT = process.argv[2] || "deck.pptx";
const MINCHO = "Hiragino Mincho ProN";
const GOTHIC = MINCHO; // 角ゴが表示できない環境があるため、本文も明朝に統一

const THEME = {
  name: "Sumi and Shu",
  headFontFace: MINCHO,
  bodyFontFace: GOTHIC,
  colors: {
    dk1: "1C1A1A", lt1: "FFFFFF", dk2: "3A3434", lt2: "F4F0EC",
    accent1: "B8432F", accent2: "8C6E63", accent3: "D9C8BC",
    accent4: "4A5D4F", accent5: "FBEDEA", accent6: "8A8380",
    hlink: "B8432F", folHlink: "8C6E63",
  },
};
const H = THEME.colors;
const INK = H.dk1, SHU = H.accent1, PAPER = H.lt1, TINT = H.lt2, MOCHA = H.accent2,
  SAND = H.accent3, ROSE = H.accent5, GRAY = H.accent6, BODY = H.dk2,
  SOFT = "C9C2BC", RULE = "D9D2CC", ROSELINE = "EBCFC8", FOOT = "A39C98";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.title = "相続が起きたとき、本当に困ること";
pres.author = "松本恵";
pres.theme = { headFontFace: MINCHO, bodyFontFace: GOTHIC };

// ---------- helpers ----------
async function icon(name, color, px = 256) {
  const svg = RDS.renderToStaticMarkup(React.createElement(pi[name], { color: "#" + color, size: px }));
  return "image/png;base64," + (await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64");
}
async function crop(file, w, h) {
  const buf = await sharp(path.join(MEDIA, file))
    .resize(Math.round(w * 200), Math.round(h * 200), { fit: "cover", position: "centre" })
    .jpeg({ quality: 86 }).toBuffer();
  return "image/jpeg;base64," + buf.toString("base64");
}
const T = (o) => Object.assign({ isTextBox: true, lang: "ja-JP", margin: 0, fontFace: GOTHIC, color: INK, valign: "top" }, o);
const M = (o) => T(Object.assign({ fontFace: MINCHO }, o));
const rect = (s, x, y, w, h, fill, line, name) =>
  s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: line ? { color: line, width: 0.75 } : { type: "none" }, objectName: name });
const rrect = (s, x, y, w, h, fill, r = 0.1, name) =>
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: r, fill: { color: fill }, line: { type: "none" }, objectName: name });
const line = (s, x, y, w, h, color = RULE, width = 0.75, extra = {}) =>
  s.addShape(pres.shapes.LINE, { x, y, w, h, line: Object.assign({ color, width }, extra) });
function ring(s, x, y, d, color = SHU, wpt = 1.5) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { type: "none" }, line: { color, width: wpt }, objectName: "enso" });
}
async function iconCircle(s, name, x, y, d, bg, fg) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { type: "none" }, objectName: "icon-bg" });
  const p = d * 0.25;
  s.addImage({ data: await icon(name, fg), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: "" });
}
async function arrowRight(s, x, y, color = SHU, d = 0.3) {
  s.addImage({ data: await icon("PiArrowRightLight", color), x, y, w: d, h: d, altText: "" });
}
function numBadge(s, n, x, y, d = 0.36, bg = SHU, fg = PAPER) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: bg }, line: { type: "none" } });
  s.addText(String(n), T({ x, y, w: d, h: d, fontSize: 12, bold: true, color: fg, align: "center", valign: "middle" }));
}
function checkbox(s, x, y, d = 0.26, color = INK) {
  s.addShape(pres.shapes.RECTANGLE, { x, y, w: d, h: d, fill: { color: PAPER }, line: { color, width: 1 }, objectName: "checkbox" });
}
function ghostNum(s, n) {
  s.addText(n, M({ x: 9.9, y: 0.0, w: 3.0, h: 1.5, fontSize: 96, color: "EFE9E4", align: "right", objectName: "ghost-number" }));
}

// ---------- layouts ----------
const placeholders = (titleW) => [
  { placeholder: { options: { name: "kicker", type: "body", x: 0.85, y: 0.38, w: 8.0, h: 0.3, fontSize: 11, bold: true, color: SHU, fontFace: GOTHIC, charSpacing: 2, margin: 0, valign: "middle" }, text: "" } },
  { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.72, w: titleW, h: 0.8, fontSize: 30, color: INK, fontFace: MINCHO, margin: 0, valign: "middle", align: "left" }, text: "" } },
  { ellipse: { x: 0.6, y: 0.45, w: 0.16, h: 0.16, fill: { type: "none" }, line: { color: SHU, width: 1.5 } } },
];
const slideNumber = { x: 12.23, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: FOOT, fontFace: GOTHIC, align: "right", margin: 0 };
pres.defineSlideMaster({
  title: "Content", background: { color: PAPER }, slideNumber,
  objects: [...placeholders(12.1),
    { text: { text: "松本恵オンラインサロン ｜ 相続発生後のリアル", options: { x: 0.6, y: 7.0, w: 7, h: 0.3, fontSize: 10, color: FOOT, fontFace: GOTHIC, margin: 0 } } }],
});
pres.defineSlideMaster({
  title: "Worksheet", background: { color: PAPER }, slideNumber,
  objects: [...placeholders(8.4),
    { text: { text: "NAME", options: { x: 9.3, y: 1.0, w: 0.8, h: 0.4, fontSize: 10, bold: true, color: GRAY, fontFace: GOTHIC, charSpacing: 2, margin: 0, valign: "bottom" } } },
    { line: { x: 10.1, y: 1.4, w: 2.63, h: 0, line: { color: INK, width: 0.75 } } },
    { text: { text: "相続発生後の手続き ｜ 実務シート", options: { x: 0.6, y: 7.0, w: 7, h: 0.3, fontSize: 10, color: FOOT, fontFace: GOTHIC, margin: 0 } } }],
});
pres.defineSlideMaster({ title: "Dark", background: { color: INK }, objects: [] });

function content(section, kicker, title, master = "Content") {
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  return s;
}
function hanko(s, x, y) {
  rrect(s, x, y, 0.8, 0.8, SHU, 0.08, "hanko");
  s.addText("恵", M({ x, y, w: 0.8, h: 0.8, fontSize: 30, color: PAPER, align: "center", valign: "middle" }));
}

(async () => {
  let s;
  // ===== 1. Title =====
  pres.addSection({ title: "オープニング" });
  s = pres.addSlide({ masterName: "Dark", sectionTitle: "オープニング" });
  s.addImage({ data: await crop("image-4-1.jpeg", 5.0, 7.5), x: 8.333, y: 0, w: 5.0, h: 7.5, altText: "灯るキャンドル" });
  ring(s, 6.6, 4.3, 3.0, SHU, 2);
  s.addText("ONLINE SALON ｜ 相続発生後", T({ x: 0.8, y: 1.5, w: 6, h: 0.35, fontSize: 12, bold: true, color: SHU, charSpacing: 4 }));
  s.addText("相続が起きたとき、\n本当に困ること", M({ x: 0.8, y: 2.1, w: 7.2, h: 2.0, fontSize: 46, color: PAPER, lineSpacingMultiple: 1.15 }));
  s.addText("― 松本が現場で見てきた「相続発生後」のリアル ―", T({ x: 0.8, y: 4.35, w: 7.0, h: 0.4, fontSize: 16, color: SOFT }));
  hanko(s, 0.8, 5.75);
  s.addText("松本恵 オンラインサロン", T({ x: 1.8, y: 5.75, w: 4, h: 0.8, fontSize: 14, color: PAPER, valign: "middle" }));
  s.addNotes("今回のテーマは【相続発生後】。必要な手続きは調べれば一般的な情報が出てきますが、今日は松本が実際に行ってきた現場の実情をもとにシェアします。");

  // ===== 2. Today =====
  s = content("オープニング", "TODAY", "手続きの「一覧」ではなく、現場の「実情」を");
  s.addText("相続発生後に必要な手続きは、調べれば一般的な情報が出てきます。今日は、松本が実際に手続きをしてきた中で「やってみて初めてわかったこと」をシェアします。",
    T({ x: 0.6, y: 1.62, w: 12.1, h: 0.65, fontSize: 14, color: BODY }));
  const toc = [
    "死後事務委任と遺言執行の違い", "公正証書遺言と自筆証書遺言 ― 手続きの現場で", "法定相続情報一覧図は「最初の一手」",
    "金融機関の手続き ― 松本流の進め方", "生命保険金で苦戦した話", "死後事務の実際 ― 電話解約で難航した話", "手続きをする人のための「整え」",
  ];
  toc.forEach((t, i) => {
    const col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4;
    const x = 0.6 + col * 6.25, y = 2.65 + row * 1.0;
    line(s, x, y, 5.85, 0);
    s.addText(`0${i + 1}`, M({ x, y: y + 0.18, w: 0.9, h: 0.6, fontSize: 26, color: i === 6 ? SHU : MOCHA, valign: "middle" }));
    s.addText(t, T({ x: x + 0.95, y: y + 0.18, w: 4.9, h: 0.6, fontSize: 16, bold: true, valign: "middle", color: i === 6 ? SHU : INK }));
  });
  line(s, 0.6, 6.65, 5.85, 0);
  // 右下に実務シートの案内
  rect(s, 6.85, 5.75, 5.85, 0.9, TINT, null, "sheet-note");
  await iconCircle(s, "PiPenNibLight", 7.05, 5.9, 0.6, INK, PAPER);
  s.addText([{ text: "おまけ：実務シート2枚", options: { bold: true, breakLine: true } }, { text: "金融機関の手続き管理表／契約名義チェック表", options: { fontSize: 12, color: BODY } }],
    T({ x: 7.85, y: 5.85, w: 4.7, h: 0.7, fontSize: 14, valign: "middle" }));
  s.addNotes("本日の流れ。7つのテーマに沿って、実際のケースを交えながらお話しします。最後に、すぐ使える実務シートを2枚お渡しします。");

  // ===== 3. CH01 違い =====
  pres.addSection({ title: "01 死後事務委任と遺言執行" });
  s = content("01 死後事務委任と遺言執行", "CHAPTER 01", "死後事務委任と遺言執行は、何が違う？");
  ghostNum(s, "01");
  const roles = [
    { ic: "PiScrollLight", sub: "財産を、遺言どおりに", name: "遺言執行", fill: INK, fg: PAPER, sub2: SOFT, accent: SHU,
      rows: [["対象", "遺言に書かれた財産"], ["根拠", "遺言書（遺言での指定、または家庭裁判所の選任）"], ["主な仕事", "預貯金の解約・名義変更、不動産の相続登記の手配、遺贈の実行"], ["肩書き", "遺言執行者"]] },
    { ic: "PiFilesLight", sub: "財産を、相続人の依頼で", name: "相続手続代行", fill: TINT, fg: INK, sub2: GRAY, accent: SHU,
      rows: [["対象", "相続財産"], ["根拠", "相続人からの委任（遺産分割の内容に沿って）"], ["主な仕事", "遺言がない場合などに、預貯金の解約や名義変更を代行"], ["肩書き", "遺産整理受託者"]] },
    { ic: "PiHandHeartLight", sub: "暮らしの後始末を", name: "死後事務委任", fill: ROSE, fg: INK, sub2: GRAY, accent: SHU,
      rows: [["対象", "財産以外の、身の回りのこと"], ["根拠", "生前に本人と結ぶ委任契約"], ["主な仕事", "葬儀・納骨、役所の届出、病院・施設の精算、各種解約、遺品整理"], ["肩書き", "死後事務受任者"]] },
  ];
  const rowH = [0.45, 0.75, 1.0, 0.4];
  for (let i = 0; i < 3; i++) {
    const r = roles[i], x = 0.6 + i * 4.115, y = 1.75;
    rect(s, x, y, 3.9, 4.4, r.fill, null, "role-card");
    await iconCircle(s, r.ic, x + 0.3, y + 0.3, 0.7, i === 0 ? SHU : INK, PAPER);
    s.addText(r.sub, T({ x: x + 1.15, y: y + 0.3, w: 2.6, h: 0.28, fontSize: 11, color: r.sub2 }));
    s.addText(r.name, M({ x: x + 1.15, y: y + 0.55, w: 2.6, h: 0.5, fontSize: 22, color: r.fg }));
    let ry = y + 1.4;
    r.rows.forEach(([k, v], j) => {
      line(s, x + 0.3, ry - 0.08, 3.3, 0, i === 0 ? "4A4444" : RULE);
      s.addText(k, T({ x: x + 0.3, y: ry, w: 0.85, h: 0.3, fontSize: 10.5, bold: true, color: r.accent }));
      s.addText(v, T({ x: x + 1.15, y: ry, w: 2.5, h: rowH[j], fontSize: 13, color: r.fg, bold: j === 3 }));
      ry += rowH[j] + 0.12;
    });
  }
  s.addText("財産は「執行」、暮らしの後始末は「死後事務」。両方がそろって、はじめて隙間がなくなる。", M({ x: 0.6, y: 6.32, w: 12.1, h: 0.45, fontSize: 17, color: SHU }));
  s.addNotes("遺言執行者は、遺言の内容を実現するために財産の手続きを行う立場。遺言がない場合などは、相続人から依頼を受けて遺産整理（相続手続代行）として動く。\n一方、死後事務委任は、葬儀や役所の届出、解約、遺品整理など「財産以外」の事務を、生前の契約で託しておくもの。\n遺言執行者だからといって、死後事務まで当然にできるわけではない。だからこそ両方をセットで準備しておくことが大切。");

  // ===== 4. CH02 公正証書 vs 自筆 =====
  pres.addSection({ title: "02 公正証書遺言と自筆証書遺言" });
  s = content("02 公正証書遺言と自筆証書遺言", "CHAPTER 02", "公正証書遺言と自筆証書遺言 ― 手続きの現場で");
  const cx1 = 2.75, cw1 = 4.85, cx2 = 7.8, cw2 = 4.93;
  rect(s, cx1, 1.75, cw1, 0.55, INK, null, "th");
  rect(s, cx2, 1.75, cw2, 0.55, MOCHA, null, "th");
  s.addText("公正証書遺言", M({ x: cx1 + 0.25, y: 1.75, w: cw1 - 0.5, h: 0.55, fontSize: 18, color: PAPER, valign: "middle" }));
  s.addText("自筆証書遺言（自宅保管）", M({ x: cx2 + 0.25, y: 1.75, w: cw2 - 0.5, h: 0.55, fontSize: 18, color: PAPER, valign: "middle" }));
  const cmp = [
    ["作成", "公証役場で公証人が作成（証人2名が立会い）", "本人が全文を手書き（財産目録はパソコン作成も可）"],
    ["原本の保管", "公証役場で保管", "本人・家族が保管（紛失・改ざんのおそれ）"],
    ["手続きに使えるもの", "正本・謄本（再発行も可能）→ 複数の手続きを同時に進められる", "原本1通のみ → 1件ずつ回すしかない"],
    ["家庭裁判所の検認", "不要", "必要（法務局の保管制度を使えば不要）"],
    ["費用・手間", "公証人手数料と事前の打合せが必要", "費用はほぼかからず、思い立ったら書ける"],
  ];
  cmp.forEach(([k, a, b], i) => {
    const y = 2.38 + i * 0.68, hi = i === 2;
    if (hi) rect(s, 0.6, y, 12.13, 0.66, ROSE, null, "highlight-row");
    s.addText(k, T({ x: 0.75, y, w: 1.95, h: 0.66, fontSize: 13, bold: true, color: hi ? SHU : GRAY, valign: "middle" }));
    s.addText(a, T({ x: cx1 + 0.25, y, w: cw1 - 0.4, h: 0.66, fontSize: 13.5, valign: "middle" }));
    s.addText(b, T({ x: cx2 + 0.25, y, w: cw2 - 0.4, h: 0.66, fontSize: 13.5, valign: "middle", bold: hi, color: hi ? SHU : INK }));
    line(s, 0.6, y + 0.67, 12.13, 0);
  });
  rect(s, 0.6, 5.95, 12.13, 0.8, TINT, null, "viewpoint");
  await iconCircle(s, "PiChatCircleDotsLight", 0.8, 6.05, 0.6, INK, PAPER);
  s.addText([{ text: "松本の視点　", options: { bold: true, color: SHU } },
    { text: "依頼者の要望・属性・家族の調和を考えて、自筆を選ぶこともある。ただし「手続きのとき」の大変さまで知ったうえで選ぶ。" }],
    T({ x: 1.6, y: 5.95, w: 10.95, h: 0.8, fontSize: 14, valign: "middle" }));
  s.addNotes("遺言作成時には、クライアントの要望や属性、家族の調和を考慮して、自筆証書遺言でもいい場面では、その選択もありです。\nただ、実際に手続きをする段階になると困ることがある。それが次のスライドの「1通しかない」問題です。");

  // ===== 5. CH02 1通を回す =====
  s = content("02 公正証書遺言と自筆証書遺言", "CHAPTER 02", "自筆証書遺言は、1通を「回しながら」手続きする");
  s.addText("手続きのたびに原本の確認が必要。提出し、確認され、返ってくるのを待って、次の金融機関へ。この手間に、作成のときには気づいていないことが多い。",
    T({ x: 0.6, y: 1.62, w: 12.1, h: 0.6, fontSize: 14, color: BODY }));
  const dests = ["銀行A", "銀行B", "証券会社", "法務局（相続登記）"];
  const ys = [2.9, 3.6, 4.3, 5.0];
  // 左：公正証書
  rect(s, 0.6, 2.35, 5.9, 3.45, TINT, null, "panel");
  s.addText([{ text: "公正証書遺言", options: { bold: true } }, { text: "　正本・謄本で、同時に進められる", options: { fontSize: 12, color: GRAY } }], T({ x: 0.85, y: 2.45, w: 5.5, h: 0.35, fontSize: 15 }));
  await iconCircle(s, "PiFilesLight", 0.95, 3.6, 0.95, INK, PAPER);
  s.addText("正本・謄本", T({ x: 0.7, y: 4.62, w: 1.45, h: 0.3, fontSize: 11, color: GRAY, align: "center" }));
  line(s, 1.9, 4.07, 0.75, 0, INK, 1);
  line(s, 2.65, ys[0] + 0.22, 0, ys[3] - ys[0], INK, 1);
  for (let i = 0; i < 4; i++) {
    line(s, 2.65, ys[i] + 0.22, 0.3, 0, INK, 1);
    rrect(s, 2.95, ys[i], 3.3, 0.45, PAPER, 0.08, "chip");
    s.addText(dests[i], T({ x: 2.95, y: ys[i], w: 3.3, h: 0.45, fontSize: 14, align: "center", valign: "middle" }));
  }
  // 右：自筆
  rect(s, 6.83, 2.35, 5.9, 3.45, ROSE, null, "panel");
  s.addText([{ text: "自筆証書遺言", options: { bold: true, color: SHU } }, { text: "　原本1通を、1件ずつ順番に", options: { fontSize: 12, color: GRAY } }], T({ x: 7.08, y: 2.45, w: 5.5, h: 0.35, fontSize: 15 }));
  await iconCircle(s, "PiFileTextLight", 7.15, 3.6, 0.95, SHU, PAPER);
  s.addText("原本 1通", T({ x: 6.9, y: 4.62, w: 1.45, h: 0.3, fontSize: 11, color: SHU, align: "center", bold: true }));
  line(s, 8.1, 4.07, 0.3, 0, SHU, 1);
  line(s, 8.4, ys[0] + 0.22, 0, 4.07 - ys[0] - 0.22, SHU, 1);
  line(s, 8.4, ys[0] + 0.22, 0.25, 0, SHU, 1);
  for (let i = 0; i < 4; i++) {
    rrect(s, 8.65, ys[i], 2.3, 0.45, PAPER, 0.08, "chip");
    s.addText(dests[i], T({ x: 8.65, y: ys[i], w: 2.3, h: 0.45, fontSize: 14, align: "center", valign: "middle" }));
    if (i < 3) {
      line(s, 9.8, ys[i] + 0.47, 0, 0.21, SHU, 1.25, { endArrowType: "triangle" });
      s.addText("返却を待って次へ", T({ x: 11.05, y: ys[i] + 0.4, w: 1.6, h: 0.3, fontSize: 10.5, color: SHU }));
    }
  }
  rect(s, 0.6, 5.98, 12.13, 0.8, INK, null, "remedy");
  await iconCircle(s, "PiLightbulbLight", 0.8, 6.08, 0.6, SHU, PAPER);
  s.addText([{ text: "対策　", options: { bold: true, color: SHU } },
    { text: "法務局の「自筆証書遺言書保管制度」なら検認は不要。手続きには「遺言書情報証明書」を必要な通数そろえられる。" }],
    T({ x: 1.6, y: 5.98, w: 10.95, h: 0.8, fontSize: 14, color: PAPER, valign: "middle" }));
  s.addNotes("公正証書遺言は、正本・謄本など、複数の手続きに使えるものがある。一方、自筆の場合はそもそも1通しか作成されない（当たり前ですが）。すべての手続きで原本確認が必要なため、1件1件、その1通の自筆遺言を回しながら手続きすることになる。\nこのことに気づいていないことが多い。自筆を選ぶなら、法務局の保管制度の利用もあわせて検討を。");

  // ===== 6. CH03 一覧図 =====
  pres.addSection({ title: "03 法定相続情報一覧図" });
  s = content("03 法定相続情報一覧図", "CHAPTER 03", "まず、法定相続情報一覧図をつくる");
  ghostNum(s, "03");
  rect(s, 0.6, 1.8, 5.3, 2.75, PAPER, RULE, "tree-card");
  s.addText("法定相続情報一覧図（イメージ）", T({ x: 0.8, y: 1.92, w: 4.8, h: 0.3, fontSize: 11, color: GRAY }));
  rect(s, 0.95, 2.4, 1.9, 0.6, INK, null, "tree");
  s.addText("被相続人", T({ x: 0.95, y: 2.4, w: 1.9, h: 0.6, fontSize: 14, color: PAPER, align: "center", valign: "middle", bold: true }));
  rect(s, 3.65, 2.4, 1.9, 0.6, PAPER, INK, "tree");
  s.addText("配偶者", T({ x: 3.65, y: 2.4, w: 1.9, h: 0.6, fontSize: 14, align: "center", valign: "middle" }));
  line(s, 2.85, 2.67, 0.8, 0, INK, 1); line(s, 2.85, 2.73, 0.8, 0, INK, 1);
  line(s, 3.25, 2.73, 0, 0.55, INK, 1);
  line(s, 1.9, 3.28, 2.7, 0, INK, 1);
  line(s, 1.9, 3.28, 0, 0.32, INK, 1); line(s, 4.6, 3.28, 0, 0.32, INK, 1);
  [["長男", 0.95], ["長女", 3.65]].forEach(([t, x]) => {
    rect(s, x, 3.6, 1.9, 0.6, PAPER, INK, "tree");
    s.addText(t, T({ x, y: 3.6, w: 1.9, h: 0.6, fontSize: 14, align: "center", valign: "middle" }));
  });
  s.addText("ここがうれしい", T({ x: 6.35, y: 1.85, w: 4, h: 0.35, fontSize: 15, bold: true, color: SHU }));
  const merits = [["PiFileTextLight", "戸籍の束の代わりに、1枚で相続関係を証明できる"], ["PiCurrencyJpyLight", "写しは無料。必要な通数を交付してもらえる"], ["PiBankLight", "複数の金融機関の手続きを、同時に進めやすい"]];
  for (let i = 0; i < 3; i++) {
    const y = 2.35 + i * 0.72;
    await iconCircle(s, merits[i][0], 6.35, y, 0.55, TINT, INK);
    s.addText(merits[i][1], T({ x: 7.1, y, w: 5.6, h: 0.55, fontSize: 15, valign: "middle" }));
  }
  const flow = [
    ["亡くなった方の、出生から死亡までの戸籍をすべて集める", true],
    ["相続人の戸籍、亡くなった方の住民票の除票などをそろえる", false],
    ["相続関係の一覧図をつくる", false],
    ["法務局へ申し出て、認証された写しを受け取る", false],
  ];
  for (let i = 0; i < 4; i++) {
    const x = 0.6 + i * 3.1, y = 4.85, w = 2.8;
    rect(s, x, y, w, 1.85, flow[i][1] ? ROSE : TINT, null, "step");
    numBadge(s, i + 1, x + 0.2, y + 0.2, 0.38, flow[i][1] ? SHU : INK);
    if (flow[i][1]) s.addText("いちばん時間がかかる", T({ x: x + 0.7, y: y + 0.22, w: 2.0, h: 0.34, fontSize: 10.5, bold: true, color: SHU, valign: "middle" }));
    s.addText(flow[i][0], T({ x: x + 0.2, y: y + 0.75, w: w - 0.4, h: 1.0, fontSize: 13.5, lineSpacingMultiple: 1.1 }));
    if (i < 3) await arrowRight(s, x + w + 0.02, y + 0.78, SHU, 0.26);
  }
  s.addNotes("相続が発生したら、まず相続関係を明らかにする「法定相続情報一覧図」を作成する。\nこの作成には、亡くなった方のすべての戸籍（出生から死亡まで）を収集してから、法務局で申し出る必要がある。戸籍集めが一番時間のかかるところ。");

  // ===== 7. CH03 松本流：戸籍を先に =====
  s = content("03 法定相続情報一覧図", "CHAPTER 03 ｜ 松本流", "遺言を書くときに、戸籍も集めておく");
  const mk = 6.0;
  line(s, mk, 2.2, 0, 3.1, SHU, 1.25, { dashType: "dash" });
  s.addText("相続発生", T({ x: mk - 1, y: 1.8, w: 2, h: 0.35, fontSize: 13, bold: true, color: SHU, align: "center", valign: "middle" }));
  // row 1
  s.addText("一般的な流れ", T({ x: 0.6, y: 2.6, w: 2.3, h: 0.7, fontSize: 15, bold: true, color: GRAY, valign: "middle" }));
  line(s, 0.6, 3.5, 12.13, 0);
  rect(s, mk, 2.6, 4.2, 0.7, SAND, null, "bar");
  s.addText("戸籍をゼロから収集（数週間〜数か月かかることも）", T({ x: mk + 0.15, y: 2.6, w: 4.0, h: 0.7, fontSize: 12, valign: "middle" }));
  rect(s, mk + 4.2, 2.6, 1.0, 0.7, TINT, null, "bar");
  s.addText("一覧図", T({ x: mk + 4.2, y: 2.6, w: 1.0, h: 0.7, fontSize: 12, align: "center", valign: "middle" }));
  rrect(s, 11.35, 2.65, 1.38, 0.6, INK, 0.3, "go");
  s.addText("手続きへ", T({ x: 11.35, y: 2.65, w: 1.38, h: 0.6, fontSize: 13, color: PAPER, align: "center", valign: "middle", bold: true }));
  // row 2
  s.addText("松本流", T({ x: 0.6, y: 3.9, w: 2.3, h: 0.7, fontSize: 15, bold: true, color: SHU, valign: "middle" }));
  rect(s, 3.0, 3.9, 2.9, 0.7, TINT, null, "bar");
  s.addText("遺言作成時に戸籍を収集", T({ x: 3.1, y: 3.9, w: 2.7, h: 0.7, fontSize: 12, align: "center", valign: "middle" }));
  rect(s, mk, 3.9, 1.3, 0.7, SAND, null, "bar");
  s.addText("不足分だけ取得", T({ x: mk, y: 3.9, w: 1.3, h: 0.7, fontSize: 11, align: "center", valign: "middle" }));
  rect(s, mk + 1.3, 3.9, 0.9, 0.7, TINT, null, "bar");
  s.addText("一覧図", T({ x: mk + 1.3, y: 3.9, w: 0.9, h: 0.7, fontSize: 12, align: "center", valign: "middle" }));
  rrect(s, 8.3, 3.95, 1.38, 0.6, SHU, 0.3, "go");
  s.addText("手続きへ", T({ x: 8.3, y: 3.95, w: 1.38, h: 0.6, fontSize: 13, color: PAPER, align: "center", valign: "middle", bold: true }));
  line(s, 9.85, 4.25, 1.4, 0, SHU, 1.25, { dashType: "dash", beginArrowType: "triangle", endArrowType: "triangle" });
  s.addText("この差が、迅速さ", M({ x: 9.6, y: 4.35, w: 2.0, h: 0.4, fontSize: 14, color: SHU, align: "center" }));
  s.addText("不足分＝死亡の記載がある戸籍、住民票の除票など", T({ x: mk, y: 4.8, w: 6, h: 0.3, fontSize: 11, color: GRAY }));
  s.addText("遺言書は、書いて終わりではない。\n発生後の手続きまで見据えて、準備する。", M({ x: 0.6, y: 5.65, w: 12.1, h: 1.0, fontSize: 21, color: INK, lineSpacingMultiple: 1.2 }));
  s.addNotes("遺言書を単に書くだけでなく、作成時に戸籍を集めておけば、相続発生後、迅速に法定相続情報一覧図の依頼を行うことができる。\n発生後は、死亡の記載のある戸籍や除票など、不足分だけを取り寄せればよい。");

  // ===== 8. CH04 金融機関 =====
  pres.addSection({ title: "04 金融機関の手続き" });
  s = content("04 金融機関の手続き", "CHAPTER 04", "金融機関の手続き ― 松本流の進め方");
  ghostNum(s, "04");
  const bsteps = [
    ["相続センターの電話番号一覧をつくる", "取引のあるすべての金融機関の、相続専用窓口を調べて一覧に"],
    ["順番に、相続があったことを連絡", "連絡した時点で口座は凍結。引落し口座は要注意"],
    ["電話で、いろいろ聞かれる", "右の項目を手元にそろえてから電話する"],
    ["手続き書類の送付を依頼する", "相続人代表、または執行者・受託者として依頼"],
    ["届いた書類の指示に従って手続き", "書類も必要書類も、金融機関ごとに違う"],
  ];
  bsteps.forEach(([h, d], i) => {
    const y = 1.8 + i * 0.97;
    if (i < 4) line(s, 0.88, y + 0.56, 0, 0.41, SAND, 1.25);
    ring(s, 0.6, y, 0.56, i === 0 ? SHU : INK, 1.25);
    s.addText(String(i + 1), M({ x: 0.6, y, w: 0.56, h: 0.56, fontSize: 18, align: "center", valign: "middle", color: i === 0 ? SHU : INK }));
    s.addText(h, T({ x: 1.4, y: y + 0.02, w: 6.4, h: 0.36, fontSize: 16, bold: true }));
    s.addText(d, T({ x: 1.4, y: y + 0.42, w: 6.4, h: 0.32, fontSize: 12.5, color: BODY }));
  });
  rect(s, 8.3, 1.8, 4.43, 4.9, INK, null, "call-card");
  await iconCircle(s, "PiPhoneCallLight", 8.6, 2.08, 0.62, SHU, PAPER);
  s.addText("電話で聞かれること", M({ x: 9.4, y: 2.08, w: 3.2, h: 0.62, fontSize: 19, color: PAPER, valign: "middle" }));
  ["亡くなった方の氏名・生年月日", "亡くなった方のご住所", "亡くなった日", "遺言があるか、ないか", "連絡者の立場（相続人・執行者など）", "取引のある支店・口座（わかる範囲で）"].forEach((t, i) => {
    const y = 3.0 + i * 0.55;
    s.addShape(pres.shapes.RECTANGLE, { x: 8.6, y: y + 0.06, w: 0.24, h: 0.24, fill: { type: "none" }, line: { color: SOFT, width: 1 } });
    s.addText(t, T({ x: 9.0, y, w: 3.55, h: 0.4, fontSize: 13, color: PAPER, valign: "middle" }));
  });
  s.addText("※ 聞かれる内容は金融機関によって異なります", T({ x: 8.6, y: 6.32, w: 4.0, h: 0.28, fontSize: 10, color: SOFT }));
  s.addNotes("松本流は、まず取引先の金融機関すべての相続センターの電話番号一覧を作成し、順次、相続があった旨を連絡する。\nその電話で、亡くなった方の生年月日、ご住所、亡くなった日、遺言があったか否か等、色々聞かれる。そこで手続き書類の送付を依頼する。\n送られてきた書類は金融機関ごとに違うため、その内容に従って手続きをする。\n※ 一覧表は最後の実務シートを使ってください。");

  // ===== 9. CH04 記入例 =====
  s = content("04 金融機関の手続き", "CHAPTER 04 ｜ 記入例", "肩書きは、立場によって書き方が変わる");
  const forms = [
    ["遺言執行者の場合", INK, ["故 ●●●● 遺言執行者", "株式会社繋ぐコンサルタントオフィス", "代表取締役　松本 恵"]],
    ["相続手続代行の場合", MOCHA, ["故 ●●●● 遺産整理受託者", "株式会社繋ぐコンサルタントオフィス", "代表　松本 恵"]],
  ];
  for (let i = 0; i < 2; i++) {
    const [tag, col, lines] = forms[i], x = 0.6 + i * 6.23, y = 1.85;
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: 5.9, h: 3.55, fill: { color: PAPER }, line: { color: RULE, width: 0.75 }, objectName: "form",
      shadow: { type: "outer", color: "000000", opacity: 0.12, blur: 8, offset: 3, angle: 90 } });
    rrect(s, x + 0.3, y + 0.3, 2.3, 0.4, col, 0.2, "tag");
    s.addText(tag, T({ x: x + 0.3, y: y + 0.3, w: 2.3, h: 0.4, fontSize: 12, bold: true, color: PAPER, align: "center", valign: "middle" }));
    s.addText("請求者（届出人）欄", T({ x: x + 3.0, y: y + 0.3, w: 2.6, h: 0.4, fontSize: 10.5, color: GRAY, align: "right", valign: "middle" }));
    lines.forEach((t, j) => {
      const ly = y + 1.0 + j * 0.78;
      s.addText(t, M({ x: x + 0.35, y: ly, w: 5.3, h: 0.55, fontSize: 19, valign: "bottom" }));
      line(s, x + 0.35, ly + 0.62, 5.2, 0, SOFT, 0.75);
    });
  }
  const tips = [["PiUsersLight", "立場が違えば、肩書きも違う。「執行者」か「受託者」かを確認して書く。"], ["PiWarningCircleLight", "記入欄・添付書類は金融機関ごとに異なる。必ず各社の案内に従う。"]];
  for (let i = 0; i < 2; i++) {
    const x = 0.6 + i * 6.23;
    await iconCircle(s, tips[i][0], x, 5.75, 0.6, TINT, INK);
    s.addText(tips[i][1], T({ x: x + 0.8, y: 5.7, w: 5.1, h: 0.75, fontSize: 13.5, valign: "middle" }));
  }
  s.addNotes("執行者の場合は「故●●●●の遺言執行者・株式会社繋ぐコンサルタントオフィス 代表取締役 松本恵」のような書き方で記入する。\n相続手続きの代行の場合は「故●●●● 遺産整理受託者 株式会社繋ぐコンサルタントオフィス 代表 松本恵」（記入例）。");

  // ===== 10. CH05 生命保険 =====
  pres.addSection({ title: "05 生命保険金" });
  s = content("05 生命保険金", "CHAPTER 05 ｜ ケース", "生命保険金の受け取りで、苦戦した話");
  ghostNum(s, "05");
  rect(s, 0.6, 1.75, 12.13, 1.05, INK, null, "fact");
  await iconCircle(s, "PiUmbrellaLight", 0.85, 1.92, 0.7, SHU, PAPER);
  s.addText("死亡保険金は「受取人固有の財産」", M({ x: 1.8, y: 1.82, w: 10.7, h: 0.45, fontSize: 19, color: PAPER }));
  s.addText("相続財産ではないため、遺言執行の対象外。請求は原則、受取人ご本人から。", T({ x: 1.8, y: 2.3, w: 10.7, h: 0.35, fontSize: 13, color: SOFT }));
  const story = [
    ["01", "状況", "PiUserLight", TINT, "受取人は障害のある方。ご本人による手続きが難しいからこそ、執行を松本に委ねていただいていたケース。"],
    ["02", "起きたこと", "PiWarningCircleLight", TINT, "手続きの用紙は取り寄せられた。けれど保険会社からは「請求は受取人ご本人から」。何度もやり取りが続き、すったもんだに。"],
  ];
  for (let i = 0; i < 2; i++) {
    const [n, h, ic, bg, txt] = story[i], x = 0.6 + i * 4.115, y = 3.05;
    rect(s, x, y, 3.9, 3.65, bg, null, "story");
    s.addText(n, M({ x: x + 0.3, y: y + 0.25, w: 0.8, h: 0.5, fontSize: 24, color: MOCHA }));
    s.addText(h, T({ x: x + 1.0, y: y + 0.3, w: 2.0, h: 0.4, fontSize: 16, bold: true, valign: "middle" }));
    await iconCircle(s, ic, x + 3.0, y + 0.25, 0.6, PAPER, INK);
    s.addText(txt, T({ x: x + 0.3, y: y + 1.05, w: 3.3, h: 2.4, fontSize: 14, lineSpacingMultiple: 1.25 }));
  }
  {
    const x = 0.6 + 2 * 4.115, y = 3.05;
    rect(s, x, y, 3.9, 3.65, ROSE, null, "story");
    s.addText("03", M({ x: x + 0.3, y: y + 0.25, w: 0.8, h: 0.5, fontSize: 24, color: SHU }));
    s.addText("学び", T({ x: x + 1.0, y: y + 0.3, w: 2.0, h: 0.4, fontSize: 16, bold: true, valign: "middle", color: SHU }));
    await iconCircle(s, "PiLightbulbLight", x + 3.0, y + 0.25, 0.6, SHU, PAPER);
    s.addText([
      { text: "受取人が自分で手続きできるか、生前に確かめる", options: { bullet: true, breakLine: true } },
      { text: "いざという時の請求方法を、保険会社に確認しておく", options: { bullet: true, breakLine: true } },
      { text: "判断能力に不安があれば、成年後見なども視野に", options: { bullet: true } },
    ], T({ x: x + 0.3, y: y + 1.05, w: 3.35, h: 2.4, fontSize: 13.5, paraSpaceAfter: 8, lineSpacingMultiple: 1.1 }));
  }
  s.addNotes("そもそも死亡保険金は受取人固有の財産になるため、受取人からの請求が必要とされてしまった。\n手続きの用紙は取得できたものの、手続き自体を受取人に要請されてしまった。受取人が障害者だから執行を委ねられていたケースだったのに、その手続きにすったもんだした例。");

  // ===== 11. CH06 死後事務の項目 =====
  pres.addSection({ title: "06 死後事務の実際" });
  s = content("06 死後事務の実際", "CHAPTER 06", "死後事務委任で託せること（参考）");
  s.addText("財産以外の「暮らしの後始末」を、生前に結ぶ契約で託しておく。身寄りのない方、家族に負担をかけたくない方に。※ 託す範囲は、ご本人と相談して決めます。",
    T({ x: 0.6, y: 1.62, w: 12.1, h: 0.65, fontSize: 14, color: BODY }));
  const jobs = [
    ["PiFlowerLotusLight", "葬儀・火葬・納骨", "希望に沿った見送りの手配"],
    ["PiBuildingsLight", "役所への届出", "年金・健康保険などの手続き"],
    ["PiFirstAidKitLight", "病院・施設の精算", "入院費・利用料の支払い"],
    ["PiPhoneLight", "電話・公共料金の解約", "携帯・電気・ガス・水道など"],
    ["PiHouseLight", "住まいの明渡し", "賃貸の解約・遺品整理"],
    ["PiAddressBookLight", "関係者への連絡", "親族・友人・知人へのお知らせ"],
    ["PiDevicesLight", "デジタル遺品", "SNS・サブスク・メールの整理"],
    ["PiPawPrintLight", "ペットの引継ぎ", "新しい飼い主へのバトン"],
  ];
  for (let i = 0; i < 8; i++) {
    const x = 0.6 + (i % 4) * 3.077, y = 2.5 + Math.floor(i / 4) * 2.12, hi = i === 3;
    rect(s, x, y, 2.9, 1.95, hi ? ROSE : TINT, null, "job");
    await iconCircle(s, jobs[i][0], x + 0.25, y + 0.25, 0.65, hi ? SHU : INK, PAPER);
    if (hi) s.addText("次のケース", T({ x: x + 1.05, y: y + 0.38, w: 1.7, h: 0.35, fontSize: 10.5, bold: true, color: SHU, valign: "middle" }));
    s.addText(jobs[i][1], T({ x: x + 0.25, y: y + 1.05, w: 2.5, h: 0.38, fontSize: 15, bold: true, color: hi ? SHU : INK }));
    s.addText(jobs[i][2], T({ x: x + 0.25, y: y + 1.45, w: 2.55, h: 0.35, fontSize: 12, color: BODY }));
  }
  s.addNotes("死後事務委任の項目の参考です。実際の契約では、ご本人の状況と希望に合わせて範囲を決めます。\n参考エピソード：メルマガ2026年6月「死亡確認の9時55分から始まる、死後事務委任という仕事」");

  // ===== 12. CH06 電話解約ケース =====
  s = content("06 死後事務の実際", "CHAPTER 06 ｜ ケース", "電話の解約が進まなかった ― 名義が本人ではなかった");
  rect(s, 0.6, 1.8, 5.6, 4.9, TINT, null, "diagram");
  await iconCircle(s, "PiPhoneLight", 2.8, 2.2, 1.2, INK, PAPER);
  s.addText("電話の契約", T({ x: 2.3, y: 3.5, w: 2.2, h: 0.3, fontSize: 12, color: GRAY, align: "center" }));
  await iconCircle(s, "PiUserLight", 1.15, 4.15, 1.0, PAPER, INK);
  await iconCircle(s, "PiUserLight", 4.25, 4.15, 1.0, SHU, PAPER);
  s.addText("≠", M({ x: 2.55, y: 4.15, w: 1.5, h: 1.0, fontSize: 44, color: SHU, align: "center", valign: "middle" }));
  s.addText([{ text: "使っていた人", options: { bold: true, breakLine: true } }, { text: "亡くなった方", options: { fontSize: 12, color: GRAY } }],
    T({ x: 0.75, y: 5.3, w: 1.8, h: 0.7, fontSize: 14, align: "center" }));
  s.addText([{ text: "契約している人", options: { bold: true, color: SHU, breakLine: true } }, { text: "別の家族など", options: { fontSize: 12, color: GRAY } }],
    T({ x: 3.85, y: 5.3, w: 1.8, h: 0.7, fontSize: 14, align: "center" }));
  s.addText("起きたこと", T({ x: 6.6, y: 1.85, w: 4, h: 0.35, fontSize: 15, bold: true, color: SHU }));
  s.addText("死後事務として電話を解約しようとしたところ、契約者が亡くなった方ではなかった。受任者として解約を進められず、契約者ご本人の手続きが必要に。思った以上に難航した。",
    T({ x: 6.6, y: 2.3, w: 6.1, h: 1.6, fontSize: 15, lineSpacingMultiple: 1.3 }));
  rect(s, 6.6, 4.1, 6.13, 2.6, ROSE, null, "lesson");
  await iconCircle(s, "PiLightbulbLight", 6.85, 4.3, 0.55, SHU, PAPER);
  s.addText("学び", T({ x: 7.55, y: 4.3, w: 3, h: 0.55, fontSize: 16, bold: true, color: SHU, valign: "middle" }));
  s.addText([
    { text: "「使っている人」と「契約している人」は、同じとは限らない", options: { bullet: true, breakLine: true } },
    { text: "携帯・固定電話・ネット・公共料金の名義を、生前に確認", options: { bullet: true, breakLine: true } },
    { text: "一覧にしておけば、発生後に迷わない（実務シートあり）", options: { bullet: true } },
  ], T({ x: 6.85, y: 5.0, w: 5.7, h: 1.6, fontSize: 13.5, paraSpaceAfter: 6 }));
  s.addNotes("死後事務の中で、電話の解約にあたり、亡くなった方の名義ではなかったケースで難航した。\n生前のうちに、契約名義を確認しておくことの大切さ。最後の「契約名義チェック表」を活用してください。");

  // ===== 13. CH07 整え =====
  pres.addSection({ title: "07 手続きをする人のための整え" });
  s = content("07 手続きをする人のための整え", "CHAPTER 07", "手続きをする人の立場で、整えておくこと");
  const cols = [
    ["準備の段階で", INK, ["遺言の形式は「手続きのしやすさ」も考えて選ぶ（自筆なら保管制度も）", "戸籍を集めておく", "取引のある金融機関・証券会社を一覧にする", "生命保険の受取人と、その人が手続きできるかを確認", "電話・公共料金・サブスクの契約名義を確認", "財産は遺言執行、暮らしは死後事務委任で、隙間なく"]],
    ["相続が発生したら", SHU, ["まず、法定相続情報一覧図をつくる", "相続センターの電話一覧をつくり、順番に連絡", "聞かれることを手元にそろえて電話する", "書類は金融機関ごとの指示に従う", "肩書きの書き方をそろえる", "進み具合を一覧表で管理する（実務シート）"]],
  ];
  cols.forEach(([h, col, items], c) => {
    const x = 0.6 + c * 6.23;
    rrect(s, x, 1.75, 2.6, 0.45, col, 0.22, "pill");
    s.addText(h, T({ x, y: 1.75, w: 2.6, h: 0.45, fontSize: 14, bold: true, color: PAPER, align: "center", valign: "middle" }));
    items.forEach((t, i) => {
      const y = 2.4 + i * 0.7;
      line(s, x, y + 0.66, 5.9, 0);
      checkbox(s, x + 0.05, y + 0.18, 0.26, col);
      s.addText(t, T({ x: x + 0.5, y, w: 5.4, h: 0.66, fontSize: 14, valign: "middle" }));
    });
  });
  s.addNotes("最後に、手続きをする方の立場で、整えが必要な点をまとめます。準備の段階でできること、発生後に順番にやること。");

  // ===== 14. Worksheet 金融機関 =====
  pres.addSection({ title: "実務シート" });
  s = content("実務シート", "SHEET 01 ｜ 金融機関", "金融機関の手続き管理表", "Worksheet");
  s.addText([
    { text: "亡くなった方　", options: { bold: true } }, { text: "　　　　　　　　　　", options: { underline: { style: "sng", color: INK } } },
    { text: "　　亡くなった日　", options: { bold: true } }, { text: "　　　年　　月　　日", options: { underline: { style: "sng", color: INK } } },
    { text: "　　遺言　", options: { bold: true } }, { text: "有（公正証書・自筆）・無" },
  ], T({ x: 0.6, y: 1.72, w: 12.1, h: 0.4, fontSize: 13, valign: "middle" }));
  const hdr = (t) => ({ text: t, options: { bold: true, color: PAPER, fill: { color: INK }, fontSize: 11, align: "center" } });
  const bankRows = [["金融機関名", "相続センター電話番号", "連絡日", "書類到着日", "提出日", "完了日", "メモ"].map(hdr)];
  bankRows.push(["例）〇〇銀行", "0120-◯◯◯-◯◯◯", "1/10", "1/17", "1/20", "2/5", "残高証明も依頼"].map((t) => ({ text: t, options: { color: GRAY, fontSize: 11 } })));
  for (let i = 0; i < 7; i++) bankRows.push(Array(7).fill({ text: "" }));
  s.addTable(bankRows, { x: 0.6, y: 2.3, w: 12.13, colW: [2.4, 2.3, 1.15, 1.15, 1.15, 1.15, 2.83], rowH: 0.47,
    fontFace: GOTHIC, fontSize: 11, color: INK, border: { type: "solid", color: RULE, pt: 0.75 }, valign: "middle", margin: 0.06 });
  s.addNotes("取引のあるすべての金融機関を書き出し、相続センターの電話番号を調べて記入。連絡日・書類到着日・提出日・完了日を記録して、進み具合を一覧で管理します。");

  // ===== 15. Worksheet 契約名義 =====
  s = content("実務シート", "SHEET 02 ｜ 契約名義", "契約名義チェック表", "Worksheet");
  s.addText("「使っている人」と「契約している人」は同じ？　生前のうちに確認しておくと、死後事務がスムーズに。",
    T({ x: 0.6, y: 1.72, w: 8.6, h: 0.4, fontSize: 13, color: BODY, valign: "middle" }));
  const kRows = [["契約の種類", "会社名", "契約者の名義", "本人名義？", "引落し口座", "メモ"].map(hdr)];
  ["携帯電話", "固定電話", "インターネット", "電気", "ガス", "水道", "NHK", "サブスク・会員サービス"].forEach((t) =>
    kRows.push([{ text: t, options: { bold: true } }, { text: "" }, { text: "" }, { text: "はい・いいえ", options: { color: GRAY, align: "center" } }, { text: "" }, { text: "" }]));
  s.addTable(kRows, { x: 0.6, y: 2.3, w: 12.13, colW: [2.3, 2.2, 2.2, 1.4, 2.2, 1.83], rowH: 0.47,
    fontFace: GOTHIC, fontSize: 11, color: INK, border: { type: "solid", color: RULE, pt: 0.75 }, valign: "middle", margin: 0.06 });
  s.addNotes("口座が凍結されると引落しが止まるため、引落し口座もあわせて確認しておくと安心です。");

  // ===== 16. Closing =====
  pres.addSection({ title: "クロージング" });
  s = pres.addSlide({ masterName: "Dark", sectionTitle: "クロージング" });
  s.addImage({ data: await crop("image-1-1.jpeg", 4.6, 7.5), x: 0, y: 0, w: 4.6, h: 7.5, altText: "窓辺の机に置かれたノート" });
  ring(s, 5.75, 1.15, 5.2, SHU, 2.5);
  s.addText("手続きをする人の目線で、\n今から、整えておく。", M({ x: 7.25, y: 1.55, w: 2.2, h: 4.4, fontSize: 26, color: PAPER, vert: "eaVert", lineSpacingMultiple: 1.3 }));
  s.addText("ありがとうございました", M({ x: 11.85, y: 1.15, w: 0.7, h: 4.6, fontSize: 20, color: PAPER, vert: "eaVert" }));
  hanko(s, 11.8, 5.95);
  s.addText("松本恵オンラインサロン ｜ 相続発生後のリアル", T({ x: 5.2, y: 6.75, w: 6, h: 0.3, fontSize: 11, color: GRAY, charSpacing: 1 }));
  s.addNotes("遺言書や契約は、書いて終わりではありません。実際に手続きをする人の目線で、今から整えておくこと。本日はありがとうございました。");

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  const zip = await JSZip.loadAsync(fs.readFileSync(OUT));
  for (const f of Object.keys(zip.files).filter((n) => /ppt\/theme\/theme\d+\.xml$/.test(n))) {
    let x = await zip.file(f).async("string");
    x = x.replace(/(<a:majorFont>[\s\S]*?)<a:ea typeface="[^"]*"\s*\/>/, `$1<a:ea typeface="${MINCHO}"/>`)
         .replace(/(<a:minorFont>[\s\S]*?)<a:ea typeface="[^"]*"\s*\/>/, `$1<a:ea typeface="${GOTHIC}"/>`);
    zip.file(f, x);
  }
  for (const f of Object.keys(zip.files).filter((n) => /ppt\/(slides|slideLayouts|slideMasters)\/[^/]+\.xml$/.test(n))) {
    const x = await zip.file(f).async("string");
    zip.file(f, x.replace(/(<a:ea typeface="Hiragino[^"]*" pitchFamily="\d+") charset="-122"/g, '$1 charset="-128"'));
  }
  fs.writeFileSync(OUT, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", OUT);
})();
