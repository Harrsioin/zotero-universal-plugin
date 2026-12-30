const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

const source = fs.readFileSync("./bootstrap.js", "utf8");

// ---- 结构断言：入口、接线、平台命令 ----
assert.match(source, /const OPEN_EXTERNAL_TOOLBAR_ICON = "open-external\.svg"/);
assert.match(source, /const OPEN_EXTERNAL_MENU_ID = "universal-plugin-open-pdf-external"/);
assert.match(source, /function buildOpenAsCommand/);
assert.match(source, /function buildCustomReaderCommand/, "须支持设置页指定的阅读器");
assert.match(source, /const PDF_READER_COMMAND_PREF = "remarks-column\.pdfReader\.command"/);
assert.match(source, /const PDF_READER_ARGS_PREF = "remarks-column\.pdfReader\.args"/);
assert.match(source, /const PDF_READERS_PREF = "remarks-column\.pdfReader\.readers"/);
assert.match(source, /PDF_READER_SLOT_COUNT = 3/);
assert.match(source, /function normalizePdfReaders/);
assert.match(source, /function getPdfReaders/);
assert.match(source, /function savePdfReaders/);
assert.match(source, /function getPdfReaderIconURI/);
assert.match(source, /function launchPdfWithReader/);
assert.match(source, /function openSelectedPdfWithSystemApp/);
assert.match(source, /PDF_READER_BUTTON_IDS/, "须有三个阅读器工具栏按钮 ID");
assert.match(source, /\.\.\.PDF_READER_BUTTON_IDS/, "三个阅读器按钮须加入工具栏固定排序");
assert.match(source, /getPdfReaderIconURI\(reader\) \|\|/, "阅读器图标须优先使用软件自身图标并允许回退");
assert.match(source, /readers\.filter\(\(reader\) => reader\.command\)\.length < PDF_READER_SLOT_COUNT/, "未配置满三个时保留通用入口");
assert.match(source, /shell32\.dll,OpenAs_RunDLL/, "Windows 必须走系统「打开方式」对话框");
assert.match(source, /Components\.interfaces\.nsIProcess/);
assert.match(source, /FileUtils\.sys\.mjs/, "Zotero 7 须用 FileUtils.File 创建本地文件（内部 exec 同款）");
assert.match(source, /new FileUtils\.File\(/, "须用 FileUtils.File 构造可执行文件");
assert.doesNotMatch(source, /createInstance\(Components\.interfaces\.nsILocalFile\)/, "nsILocalFile 在 Zotero 7 已废弃，会抛参数转换错误");
assert.match(source, /@mozilla\.org\/file\/local;1/, "本地文件须通过有效契约构造");
assert.match(source, /createInstance\(Components\.interfaces\.nsIFile\)/, "nsIFile 须显式查询接口以暴露文件方法");
assert.match(source, /process\.run\(false, args, args\.length\)/, "进程须异步启动，避免阻塞 Zotero");
assert.doesNotMatch(source, /自定义阅读器启动失败，继续回退系统方式/, "自定义阅读器失败不应静默回退");
assert.match(source, /function openSelectedPdfWithOtherApp/);
assert.match(source, /findPdfAttachment\(items\[0\]\)/, "须复用现有 PDF 附件查找逻辑");
assert.match(source, /file\.launch\(\)/, "非 Windows 回退系统默认程序");
assert.match(source, /function addOpenExternalToolbarButton/);
assert.match(source, /function addOpenExternalMenuHook/);
assert.match(source, /function removeOpenExternalToolbarButton/);
assert.match(source, /function removeOpenExternalMenuHook/);
assert.match(source, /addOpenExternalToolbarButton\(win\);/, "applyFeaturesToWindow 应接入工具栏按钮");
assert.match(source, /addOpenExternalMenuHook\(win\);/, "applyFeaturesToWindow 应接入右键菜单");
assert.match(source, /removeOpenExternalToolbarButton\(win\);/);
assert.match(source, /removeOpenExternalMenuHook\(win\);/);
assert.match(source, /"universal-plugin-open-external-button"/, "按钮须加入固定排序列表");
assert.match(source, /buildOpenAsCommand,/, "须导出纯函数供测试");
assert.match(source, /buildCustomReaderCommand,/, "须导出自定义阅读器构建函数");
assert.match(source, /isAsciiPath,/, "须导出 ASCII 路径检测");
assert.match(source, /ensureExternalOpenPath,/, "须导出外部打开路径准备函数");
assert.match(source, /function isAsciiPath/);
assert.match(source, /function ensureExternalOpenPath/, "含中文文件名的路径须经 ASCII 副本打开");
assert.match(source, /const openTarget = ensureExternalOpenPath\(file, attachment\);/, "打开前须把路径转为外部安全路径");
assert.match(source, /launchOpenAsDialog\(openTarget\.path\)/, "传给阅读器的须是处理后的路径");
assert.match(source, /EXTERNAL_OPEN_TEMP_DIRNAME = "universal-plugin-pdf-open"/);
assert.match(source, /const PLUGIN_VERSION = "1\.0\.1"/);
// 复制 PDF 必须独立于归档开关，始终注册
assert.match(source, /复制 PDF 是基础功能，独立于归档开关，始终可用/);
assert.match(source, /if \(config\.archive\) addArchiveToolbarButton\(win\);\s*\n\s*else removeArchiveToolbarButton\(win\);\s*\n\s*\/\/ 复制 PDF 是基础功能[\s\S]*?addCopyPdfToolbarButton\(win\);/,
  "复制 PDF 按钮不得放在 archive 分支内");

// 设置页接线
const prefsXhtml = fs.readFileSync("./preferences.xhtml", "utf8");
const prefsJs = fs.readFileSync("./preferences.js", "utf8");
assert.match(prefsXhtml, /universal-pdf-reader-1-command/, "设置页须有阅读器 1 路径输入框");
assert.match(prefsXhtml, /universal-pdf-reader-2-command/, "设置页须有阅读器 2 路径输入框");
assert.match(prefsXhtml, /universal-pdf-reader-3-command/, "设置页须有阅读器 3 路径输入框");
assert.match(prefsXhtml, /universal-pdf-reader-1-args/, "设置页须有启动参数输入框");
assert.match(prefsXhtml, /universal-pdf-reader-1-browse/, "设置页须有浏览按钮");
assert.match(prefsXhtml, /外部 PDF 阅读器/);
assert.match(prefsJs, /pdfReaders: "remarks-column\.pdfReader\.readers"/);
assert.match(prefsJs, /bindPdfReader\(doc\)/, "偏好页须绑定阅读器设置");
assert.match(prefsJs, /chrome:\/\/zotero\/content\/modules\/filePicker\.mjs/, "须用 Zotero 官方 FilePicker 模块（内部处理 browsingContext）");
assert.match(prefsJs, /browsingContext/, "Firefox 115+ 的 init 首参须为 browsingContext，不能只传 window");
assert.match(prefsJs, /fp\.init\(parent, title, fp\.modeOpen\)/, "FilePicker 须正确 init");
assert.match(prefsJs, /await fp\.show\(\)/, "FilePicker.show() 返回 Promise，须 await");
assert.match(prefsJs, /nsIFilePicker/, "保留原生选择器兜底");
assert.match(prefsJs, /picker\.init\(ctx, title/, "兜底分支须显式传 browsingContext");
assert.match(prefsJs, /getMostRecentWindow/, "文件选择器须有可靠的 parent window fallback");
assert.match(prefsJs, /doc\.defaultView/, "文件选择器最终须回退到偏好页 window");
assert.doesNotMatch(prefsJs, /picker\.init\(candidate/, "不得再传 window 对象给 init（Firefox 115+ 会抛异常）");

// 图标与打包文件
assert.ok(fs.existsSync("./open-external.svg"), "图标文件须存在");

// ---- 行为测试：buildOpenAsCommand 纯函数 ----
const exportsAt = source.lastIndexOf('if (typeof module !== "undefined" && module.exports)');
const context = { Zotero: {}, Services: { appinfo: { OS: "WINNT" } } };
vm.runInNewContext(
  `${source.slice(0, exportsAt)}globalThis.__test = { buildOpenAsCommand, buildCustomReaderCommand, normalizePdfReaders, getPdfReaderDisplayName };`,
  context
);
const { buildOpenAsCommand, buildCustomReaderCommand, normalizePdfReaders, getPdfReaderDisplayName } = context.__test;

assert.deepStrictEqual(
  JSON.parse(JSON.stringify(buildOpenAsCommand("WINNT", "C:\\docs\\paper.pdf"))),
  { dllEntry: "shell32.dll,OpenAs_RunDLL", filePath: "C:\\docs\\paper.pdf" }
);
assert.strictEqual(buildOpenAsCommand("Darwin", "/tmp/paper.pdf"), null, "macOS 回退默认程序");
assert.strictEqual(buildOpenAsCommand("Linux", "/tmp/paper.pdf"), null, "Linux 回退默认程序");
assert.strictEqual(buildOpenAsCommand("WINNT", ""), null, "空路径不构造命令");
assert.strictEqual(buildOpenAsCommand("WINNT", null), null, "空路径不构造命令");
const numericPath = buildOpenAsCommand("WINNT", 123);
assert.strictEqual(numericPath.filePath, "123", "路径统一转字符串");

// ---- buildCustomReaderCommand：@pdf 占位符替换 ----
assert.deepStrictEqual(
  JSON.parse(JSON.stringify(buildCustomReaderCommand("C:\\Reader\\ pdf.exe", "@pdf", "D:\\paper.pdf"))),
  { exePath: "C:\\Reader\\ pdf.exe", args: ["D:\\paper.pdf"] },
  "默认参数 @pdf 应替换为路径（含空格路径整体作为一个参数）"
);
assert.deepStrictEqual(
  JSON.parse(JSON.stringify(buildCustomReaderCommand("C:\\Reader\\SumatraPDF.exe", "--new-window @pdf -favorite", "/tmp/a b.pdf"))),
  { exePath: "C:\\Reader\\SumatraPDF.exe", args: ["--new-window", "/tmp/a b.pdf", "-favorite"] },
  "多参数中 @pdf 应被替换"
);
assert.deepStrictEqual(
  JSON.parse(JSON.stringify(buildCustomReaderCommand('"C:\\Program Files\\Foxit.exe" --new-window', "@pdf", "D:\\x.pdf"))),
  { exePath: "C:\\Program Files\\Foxit.exe", args: ["--new-window", "D:\\x.pdf"] },
  "引号包裹的 exe 后跟参数应正确拆分"
);
assert.strictEqual(buildCustomReaderCommand("", "@pdf", "D:\\x.pdf"), null, "无命令返回 null");
assert.strictEqual(buildCustomReaderCommand("C:\\R.exe", "@pdf", ""), null, "无文件路径返回 null");

// ---- 三个阅读器槽位：规范化、旧配置迁移、显示名称 ----
const normalizedReaders = normalizePdfReaders([
  { name: " Sumatra ", command: " C:\\SumatraPDF.exe ", args: "" },
  null,
  { command: "F:\\NeoRead\\NeoRead.exe", args: "--new-window @pdf" }
]);
assert.strictEqual(normalizedReaders.length, 3);
assert.deepStrictEqual(JSON.parse(JSON.stringify(normalizedReaders[0])), {
  name: "Sumatra", command: "C:\\SumatraPDF.exe", args: "@pdf"
});
assert.deepStrictEqual(JSON.parse(JSON.stringify(normalizedReaders[1])), {
  name: "", command: "", args: "@pdf"
});
assert.strictEqual(getPdfReaderDisplayName(normalizedReaders[2], 2), "NeoRead");
assert.strictEqual(getPdfReaderDisplayName({ name: "Foxit", command: "" }, 1), "Foxit");
assert.strictEqual(getPdfReaderDisplayName({ command: "" }, 0), "阅读器 1");
assert.strictEqual(normalizePdfReaders(null, { command: "C:\\Old.exe", args: "@pdf" })[0].command, "C:\\Old.exe");
assert.strictEqual(normalizePdfReaders("not-json").length, 3);

// ---- isAsciiPath / ensureExternalOpenPath：中文文件名经命令行传参会被阅读器损坏 ----
// 必须用全新 context：重复在同一 context 执行源码前缀会重复声明顶层常量
const asciiContext = {
  Zotero: {},
  Services: { appinfo: { OS: "WINNT" } },
  Components: { interfaces: { nsIFile: {} } }
};
vm.runInNewContext(
  `${source.slice(0, exportsAt)}globalThis.__test2 = { isAsciiPath, ensureExternalOpenPath };`,
  asciiContext
);
const { isAsciiPath, ensureExternalOpenPath } = asciiContext.__test2;

assert.strictEqual(isAsciiPath("C:\\docs\\paper.pdf"), true);
assert.strictEqual(isAsciiPath("E:\\storage\\HQRVTYW5\\Shi 等 - 2026.pdf"), false, "含中文的路径须判定为非 ASCII");
assert.strictEqual(isAsciiPath(""), true);

function makeTempDirMock(existing = []) {
  const removed = [];
  const children = existing.slice();
  const dir = {
    exists: () => true,
    create() {},
    clone() {
      const d2 = { _name: "" };
      d2.append = (name) => { d2._name = name; };
      d2.exists = () => children.includes(d2._name);
      d2.remove = () => {};
      Object.defineProperty(d2, "path", { get: () => `E:\\tmp\\${d2._name}` });
      return d2;
    },
    directoryEntries: {
      hasMoreElements: () => children.length > 0,
      getNext: () => {
        const name = children.shift();
        return { QueryInterface: () => ({ remove: () => removed.push(name) }) };
      }
    }
  };
  return { dir, removed };
}

// ASCII 路径原样返回，不复制
const asciiResult = ensureExternalOpenPath({ path: "C:\\docs\\paper.pdf" }, { key: "ABC123" });
assert.deepStrictEqual(JSON.parse(JSON.stringify(asciiResult)), { path: "C:\\docs\\paper.pdf", copied: false });

// 中文路径 → 复制为 <key>.pdf 副本，返回副本路径；且复制前清理旧副本
const mock = makeTempDirMock(["stale.pdf"]);
const fileMock = { path: "E:\\storage\\HQRVTYW5\\Shi 等 - 2026.pdf", copiedName: null, copyTo(d, name) { this.copiedName = name; } };
const cnResult = ensureExternalOpenPath(fileMock, { key: "HQRVTYW5" }, mock.dir);
assert.strictEqual(cnResult.copied, true, "非 ASCII 路径须走副本");
assert.strictEqual(cnResult.path, "E:\\tmp\\HQRVTYW5.pdf", "副本文件名须为附件 key（纯 ASCII）");
assert.strictEqual(fileMock.copiedName, "HQRVTYW5.pdf");
assert.deepStrictEqual(mock.removed, ["stale.pdf"], "复制前须清理遗留副本");
assert.strictEqual(ensureExternalOpenPath(null, { key: "X" }), null, "无文件返回 null");

// 版本断言
const manifest = JSON.parse(fs.readFileSync("./manifest.json", "utf8"));
assert.strictEqual(manifest.version, "1.0.1");

console.log("open-external tests passed");
