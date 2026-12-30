const assert = require("node:assert/strict");
const study = require("./reader-study.js");
const layout = require("./reader-layout.js");

const line = (text, left, top, width, height, fontFamily = "") => ({ text, left, top, width, height, fontFamily });

// 中文正文中的字间空格、英文双引号；标题不被误并入正文。
const page = study.pageBlocks([
  line("1 文献回顾与分析框架", 40, 100, 200, 10.5, "FZHTK--GBK1-0"),
  line("1.1 文献回顾", 40, 118, 120, 10.5, "FZKTK--GBK1-0"),
  line("H 社区是位于山西省太原市小店区的大型居住", 40, 140, 320, 12, "FZSSK--GBK1-0"),
  line("区，占地面积约为 0.8 km2，下辖 3 个小区，共计 5 818 户。", 40, 158, 340, 12, "FZSSK--GBK1-0"),
  line('他说"你好"和"再见"。', 40, 176, 160, 12, "FZSSK--GBK1-0"),
  line("收稿日期：2025-04-12 基金项目：某课题", 40, 740, 300, 8, "SimHei"),
  line("① 本文系基金项目成果。", 40, 760, 200, 8, "FZSSK--GBK1-0")
], 595, 842, 1, [], { bodySize: 11 });
const heading1 = page.find((block) => block.text === "1 文献回顾与分析框架");
assert.ok(heading1 && heading1.kind === "heading", "中文编号标题应识别为标题");
assert.equal(heading1.level, 2);
assert.equal(page.find((block) => block.text === "1.1 文献回顾").kind, "heading");
const body = page.find((block) => block.text.includes("H社区是位于"));
assert.ok(body && body.kind === "paragraph", "正文应独立成段");
assert.match(body.text, /^H社区是位于山西省太原市小店区的大型居住区，占地面积约为0\.8 km2，下辖3个小区，共计5818户。/, "中文与数字/英文间多余空格应压缩");
assert.ok(body.text.includes("他说“你好”和“再见”。"), "中文段落中的英文直引号应转为中文弯引号");
assert.ok(!page.some((block) => /收稿日期/.test(block.text)), "中文收稿页脚元数据不应出现在行块中");
assert.ok(!study.readingContent(page).some((block) => /收稿日期|基金项目/.test(block.text)), "中文基金/作者页脚元数据不应进入正文");
assert.ok(!study.readingContent(page).some((block) => /① 本文系/.test(block.text)), "页面底部小字脚注不应进入正文");

// 跨行中文标题（含引号内逗号）合并，后续正文单独成段；小字号参考文献页不被当作标题。
const wrapped = study.pageBlocks([
  line("3 多重报酬中的平等交换：H 社区居民的治理参与", 40, 100, 300, 10.5, "FZHTK--GBK1-0"),
  line("实践", 40, 118, 20, 10.5, "FZHTK--GBK1-0"),
  line("3.1 “拿报酬”与“给权力”：外在报酬下 H 社区居", 40, 136, 300, 11.5, "FZKTK--GBK1-0"),
  line("民的个体化参与", 40, 154, 80, 11.5, "FZKTK--GBK1-0"),
  line("4.1 在外在报酬赋予上要“多方筹措，量力而行”", 40, 172, 300, 11.5, "FZKTK--GBK1-0"),
  line("社区公共事务中资源分配的属性本身比较弱，", 60, 190, 300, 12, "FZSSK--GBK1-0")
], 595, 842, 4, [], { bodySize: 11 });
const headings = wrapped.filter((block) => block.kind === "heading").map((block) => block.text);
assert.ok(headings.includes("3 多重报酬中的平等交换：H社区居民的治理参与实践"), "跨行中文标题应合并");
assert.ok(headings.includes("3.1 “拿报酬”与“给权力”：外在报酬下H社区居民的个体化参与"), "二级标题跨行应合并");
assert.ok(headings.includes("4.1 在外在报酬赋予上要“多方筹措，量力而行”"), "引号内逗号不应阻止中文标题识别");
const wrappedBody = wrapped.find((block) => block.text.includes("社区公共事务中"));
assert.equal(wrappedBody.kind, "paragraph");
assert.ok(!wrappedBody.text.includes("4.1"), "标题后的正文不能与标题合并");

const refsPage = study.pageBlocks([
  line("Some small reference text", 40, 200, 250, 8.5, "TimesNewRoman"),
  line("Another small reference line", 40, 214, 250, 8.5, "TimesNewRoman"),
  line("正文段落应从正文大小判断是否标题。", 40, 240, 280, 10.5, "FZSSK--GBK1-0")
], 595, 842, 10, [], { bodySize: 10.5 });
assert.ok(refsPage.every((block) => block.kind !== "heading"), "整篇正文字号应防止小字号参考文献被误判为标题");

// 中文矢量图：合成“图 1”题注，扩大图形边界纳入两侧标签，+ 英文字母题注并入图区；裁切框不含题注。
const figureViewport = { width: 595, height: 842, transform: [1, 0, 0, -1, 0, 842] };
const figureItems = [
  { text: "图", left: 219, top: 280, width: 8, height: 8, fontFamily: "FZHTK" },
  { text: "1", left: 228, top: 280, width: 4, height: 8, fontFamily: "TimesNewRomanPS-BoldMT" },
  { text: "城市居民参与社区体育治理的分析框架", left: 240, top: 280, width: 136, height: 8, fontFamily: "FZHTK" },
  { text: "Fig.1", left: 144, top: 292, width: 17, height: 8, fontFamily: "TimesNewRomanPSMT" },
  { text: "Analytical framework", left: 165, top: 292, width: 120, height: 8, fontFamily: "TimesNewRomanPSMT" },
  { text: "居民", left: 490, top: 165, width: 16, height: 8, fontFamily: "FZSSK" },
  { text: "正文第一段。", left: 55, top: 330, width: 200, height: 12, fontFamily: "FZSSK" }
];
const figures = layout.extract(figureItems, figureViewport, 4, {
  rules: [], images: [],
  shapes: [{ left: 77.6, top: 70.9, right: 517.9, bottom: 274.4 }, { left: 201, top: 141, right: 480, bottom: 223 }]
});
const figure = figures.blocks.find((block) => block.kind === "figure");
assert.ok(figure, "矢量中文图应被识别为 figure");
assert.ok(figure.assetLabel.includes("城市居民参与社区体育治理的分析框架"));
assert.ok(figure.assetLabel.includes("Fig.1"), "英文题注应并入图题而不是正文");
assert.ok(figure.assetBox && figure.assetBox.left * 595 < 80 && (figure.assetBox.left + figure.assetBox.width) * 595 > 510, "图形裁切框应包含两侧文字标签");
assert.ok(figure.assetBox.top + figure.assetBox.height < figure.box.top + figure.box.height, "图像裁切框不包含图题文字");
assert.deepEqual(figures.items.map((item) => item.text), ["正文第一段。"], "图内文字标签与双语题注不得漏入正文");

// 英文加粗/斜体小标题（与正文同字号）应独立识别；不与后续正文合并。
const english = study.pageBlocks([
  line("BACKGROUND AND RATIONALE", 315, 100, 140, 9, "TimesNewRomanMTStd-Bold"),
  line("Our case study took place in the mountains.", 315, 110.8, 200, 9, "TimesNewRomanMTStd"),
  line("METHODS", 315, 200, 50, 9, "TimesNewRomanMTStd-Bold"),
  line("Methodological approach", 315, 220, 120, 9, "TimesNewRomanMTStd-Bold"),
  line("Our methodological approach is grounded.", 315, 230.8, 190, 9, "TimesNewRomanMTStd"),
  line("Festival co-design", 54, 500, 80, 9, "TimesNewRomanMTStd-Italic"),
  line("The festival co-design process involved activities.", 54, 510.8, 240, 9, "TimesNewRomanMTStd")
], 612, 791, 2, [], { bodySize: 9 });
assert.deepEqual(english.filter((b) => b.kind === "heading").map((b) => b.text), [
  "BACKGROUND AND RATIONALE", "METHODS", "Methodological approach", "Festival co-design"
], "英文全大写/加粗/斜体章节标题应与正文分离");
assert.ok(english.some((b) => b.kind === "paragraph" && b.text.startsWith("Our case study took place")));
assert.ok(english.some((b) => b.kind === "paragraph" && b.text.startsWith("The festival co-design process")));

// 附录表：支持 Appendix 1 题注、双线表框合并与横线行边界，保留表头行和全部列。
const appendix = layout.extract([
  { text: "Appendix 1", left: 40, top: 50, width: 60, height: 10, fontFamily: "TimesNewRomanPS-BoldMT" },
  { text: "Stakeholders", left: 104, top: 50, width: 70, height: 10, fontFamily: "TimesNewRomanPSMT" },
  { text: "Type", left: 40, top: 72, width: 30, height: 9, fontFamily: "TimesNewRomanPS-BoldMT" },
  { text: "Name", left: 200, top: 72, width: 40, height: 9, fontFamily: "TimesNewRomanPS-BoldMT" },
  { text: "Role", left: 400, top: 72, width: 30, height: 9, fontFamily: "TimesNewRomanPS-BoldMT" },
  { text: "A", left: 40, top: 100, width: 10, height: 9, fontFamily: "TimesNewRomanPSMT" },
  { text: "Alice", left: 200, top: 100, width: 35, height: 9, fontFamily: "TimesNewRomanPSMT" },
  { text: "Lead", left: 400, top: 100, width: 30, height: 9, fontFamily: "TimesNewRomanPSMT" },
  { text: "B", left: 40, top: 140, width: 10, height: 9, fontFamily: "TimesNewRomanPSMT" },
  { text: "Bob", left: 200, top: 140, width: 30, height: 9, fontFamily: "TimesNewRomanPSMT" },
  { text: "Member", left: 400, top: 140, width: 50, height: 9, fontFamily: "TimesNewRomanPSMT" }
], { width: 600, height: 800, transform: [1, 0, 0, -1, 0, 800] }, 14, {
  rules: [
    { left: 38, right: 550, top: 64, bottom: 64.5 }, { left: 38, right: 550, top: 67, bottom: 67.5 },
    { left: 38, right: 550, top: 84, bottom: 84.5 }, { left: 38, right: 550, top: 122, bottom: 122.5 },
    { left: 38, right: 550, top: 166, bottom: 166.5 }
  ], images: [], shapes: []
});
const tableBlock = appendix.blocks.find((b) => b.kind === "table");
assert.ok(tableBlock, "Appendix 表应识别为 table");
assert.match(tableBlock.assetLabel, /^Appendix 1\s+Stakeholders/);
assert.equal(tableBlock.cells.length, 3, "表头 + 两行内容");
assert.equal(tableBlock.cells[0].length, 3, "三列表头");
assert.deepEqual(tableBlock.cells[0].map((cell) => cell.text), ["Type", "Name", "Role"]);
assert.deepEqual(tableBlock.cells[1].map((cell) => cell.text), ["A", "Alice", "Lead"]);
assert.deepEqual(tableBlock.cells[2].map((cell) => cell.text), ["B", "Bob", "Member"]);
assert.deepEqual(appendix.items, [], "表格全部文字归入单元格，不混入正文");

console.log("reader-chinese: Chinese headings, CJK spacing/quotes, metadata/footnote filtering, wrapped headings and precise vector figure bounds passed");
