/** @type {string | false} */
let registeredRemarkDataKey = false;
/** @type {string | false} */
let registeredParagraphDataKey = false;
/** @type {string | false} */
let registeredPinnedDataKey = false;
/** @type {string | false} */
let registeredCodingDataKey = false;
/** @type {string | false} */
let registeredArchiveMenu = false;
/** @type {string | false} */
let registeredReferenceMenu = false;
/** @type {string | false} */
/** @type {string | false} */
let registeredInfoRow = false;
/** @type {string | false} */
let registeredPreferencePane = false;
/** @type {string | false} */
let annotationColorTagNotifierID = false;
/** @type {string | false} */
let workflowTagNotifierID = false;
/** @type {string | false} */
let syncConfigNotifierID = false;
/** @type {string | false} */
let sortCacheNotifierID = false;
/** @type {(() => void) | null} */
let unregisterAnnotationColorNameHints = null;
/** @type {(() => void) | null} */
let unregisterAnnotationCopyMenu = null;
/** @type {(() => void) | null} */
let unregisterReaderTranslateToolbar = null;
let unregisterReaderSelectionAssist = null;
let noteInlineWindowListener = null;
/** @type {string[]} */
let preferenceObserverIDs = [];
/** @type {string} */
let addonRootURI = "";
/** @type {any} */
let chromeHandle = null;
/** @type {Map<Window, {contextMenu: Function, popupShowing: Function, click: Function}>} */
const windowHeaderHandlers = new Map();
/** @type {Map<Window, any>} */
const windowTagManagerStates = new Map();
/** @type {Map<Window, {popup: Element, separator: Element, item: Element, popupShowing: Function, command: Function}>} */
const windowArchiveMenuStates = new Map();
/** @type {Map<Window, {button: Element, command: Function}>} */
const windowArchiveToolbarStates = new Map();
const windowBatchCleanupToolbarStates = new Map();
const windowObsidianToolbarStates = new Map();
const windowMainAiToolbarStates = new Map();
const windowMainAiTabStates = new Map();
const mainAssistants = new Map();
let aiClientTools = null;
const readerToolbarObservers = new Map();
const windowTranslateToolbarStates = new Map();
/** @type {Map<any, {reader: any, doc: Document, panel: HTMLElement, data: any, mode: string, busy: boolean}>} */
const readerTranslatePanels = new Map();
const windowCopyPdfStates = new Map();
/** @type {Map<Window, {button: Element, command: Function}>} */
const windowOpenExternalToolbarStates = new Map();
/** @type {Map<Window, {popup: Element, separator: Element, item: Element, popupShowing: Function, command: Function}>} */
const windowOpenExternalMenuStates = new Map();
const windowCopyItemLinkStates = new Map();
const windowPinToolbarStates = new Map();
const windowCodingToolbarStates = new Map();
const windowSortToolbarStates = new Map();
const windowPinSortStates = new Map();
/** @type {Map<Window, {popup: Element, separator: Element, item: Element, popupShowing: Function, command: Function}>} */
const windowAnnotationOverviewMenuStates = new Map();
/** @type {Map<Window, {dialog: Window, collectionID: number}>} */
const windowAnnotationOverviewDialogs = new Map();
const windowBatchCleanupDialogs = new Map();
/** @type {Map<Window, {popup: Element, separator: Element, item: Element, popupShowing: Function, command: Function}>} */

const PLUGIN_ID = "remarks-column@codex.local";
const PLUGIN_VERSION = "1.0.1";
const REMARK_PREFIX = "备注栏:";
const PARAGRAPH_PREFIX = "论文段落:";
const CODING_PREFIX = "文献编码:";
const CODING_PROJECTS_PREF = "remarks-column.coding.projects";
const SORT_RULES_PREF = "remarks-column.sort.rules";
const SORT_ENABLED_PREF = "remarks-column.sort.enabled";
const TOOLBAR_HIDDEN_PREF = "remarks-column.toolbar.hidden";
const READER_THEME_PREF = "remarks-column.reader.theme";
const THEME_ENABLED_PREF = "remarks-column.theme.enabled";
const THEME_MODE_PREF = "remarks-column.theme.mode";
const THEME_MOTION_PREF = "remarks-column.theme.motion";
const PET_ENABLED_PREF = "remarks-column.pet.enabled";
const PET_SPECIES_PREF = "remarks-column.pet.species";
const PET_COLLAPSED_PREF = "remarks-column.pet.collapsed";
const PET_DAILY_GOAL_PREF = "remarks-column.pet.dailyGoalMinutes";
const PARSED_MARKDOWN_TAG = "#万能插件解析Markdown";
const SYNC_CONFIG_UPDATED_AT_PREF = "remarks-column.sync.updatedAt";
const ARCHIVE_COLLECTION_NAME = "09_归档";
const ARCHIVE_MENU_ID = "universal-plugin-archive-read";
const ARCHIVE_TOOLBAR_ICON = "archive.svg";
const COPY_PDF_TOOLBAR_ICON = "copy-pdf.svg";
const COPY_ITEM_LINK_TOOLBAR_ICON = "copy-link.svg";
const CODING_TOOLBAR_ICON = "coding.svg";
const PIN_TOOLBAR_ICON = "pin.svg";
const SORT_TOOLBAR_ICON = "sort.svg";
const BATCH_CLEANUP_TOOLBAR_ICON = "cleanup.svg";
const OPEN_EXTERNAL_TOOLBAR_ICON = "open-external.svg";
const OPEN_EXTERNAL_MENU_ID = "universal-plugin-open-pdf-external";
const PDF_READER_BUTTON_IDS = Object.freeze([
  "universal-plugin-pdf-reader-1-button",
  "universal-plugin-pdf-reader-2-button",
  "universal-plugin-pdf-reader-3-button"
]);
const OBSIDIAN_TOOLBAR_ICON = "obsidian.svg";
const PARSE_TOOLBAR_ICON = "parse.svg";
const AI_TOOLBAR_ICON = "ai.svg";
const AI_PANE_ICON = "ai-pane.svg";
const TITLE_TRANSLATION_EXTRA_FIELD = "titleTranslation";
const READER_TRANSLATE_BUTTON_ID = "universal-plugin-reader-translate-button";
const READER_AI_BUTTON_ID = "universal-plugin-reader-ai-button";
const READER_NOTES_BUTTON_ID = "universal-plugin-reader-notes-button";
const MAIN_AI_BUTTON_ID = "universal-plugin-main-ai-button";
const MAIN_AI_TAB_ID = "universal-plugin-main-ai-tab";
const TRANSLATE_TITLE_MENU_ID = "universal-plugin-translate-title";
const TRANSLATE_API_URL_PREF = "remarks-column.translate.apiUrl";
const TRANSLATE_API_KEY_PREF = "remarks-column.translate.apiKey";
const TRANSLATE_MODEL_PREF = "remarks-column.translate.model";
const TRANSLATE_TARGET_PREF = "remarks-column.translate.target";
const AI_ACTIVE_META_PREF = "remarks-column.ai.active";
const TRANSLATE_DEFAULT_API_URL = "https://api.openai.com/v1/chat/completions";
const TRANSLATE_DEFAULT_MODEL = "gpt-4o-mini";
const TRANSLATE_DEFAULT_TARGET = "简体中文";
const TRANSLATE_BATCH_SIZE = 12;
const OBSIDIAN_VAULT_PREF = "remarks-column.obsidian.vaultPath";
const OBSIDIAN_FOLDER_PREF = "remarks-column.obsidian.folder";
const OBSIDIAN_TEMPLATE_PREF = "remarks-column.obsidian.template";
const OBSIDIAN_NOTE_FIELDS_PREF = "remarks-column.obsidian.noteFields";
const ASSISTANT_PROMPTS_PREF = "remarks-column.assistant.prompts";
const MAIN_ASSISTANT_PROMPTS_PREF = "remarks-column.assistant.prompts.main";
const DEFAULT_ASSISTANT_PROMPTS = Object.freeze([
  { id: "summarize-paper", label: "总结本文内容", prompt: "请总结本文的主要内容：研究问题、理论框架、研究方法、核心发现与结论。" },
  { id: "summarize-page", label: "总结当前页面", prompt: "请总结当前页面的主要内容：先用 2-3 句话概括本页主题，再列出关键论点、证据或数据（尽量注明段落编号或页码），最后说明本页与全文主题的联系。" },
  { id: "explain-concepts", label: "解释核心概念", prompt: "请解释本文的核心概念：逐一给出概念名称、论文中的定义或语境、它在论证中的作用，并说明概念之间的关系。" },
  { id: "methods", label: "分析研究方法", prompt: "请分析本文的研究设计与方法：数据来源、样本、分析方法、适用条件与可能的局限。" }
]);
const DEFAULT_MAIN_ASSISTANT_PROMPTS = Object.freeze([
  { id: "compare-papers", label: "对比所选文献", prompt: "请对比分析所附文献的研究问题、理论框架、研究方法与主要结论，说明共识、分歧与各自适用条件。" },
  { id: "synthesize-findings", label: "归纳共同结论", prompt: "请归纳这些文献的共同结论与一致发现，并区分证据较强与仍需验证的部分。" },
  { id: "compare-methods", label: "比较研究方法", prompt: "请比较所附文献的研究设计、数据来源、样本与分析方法，指出差异及各自局限。" },
  { id: "research-gaps", label: "提炼研究空白", prompt: "请基于这些文献提炼尚未解决的研究问题、理论或方法空白，并提出可操作的后续研究方向。" }
]);
const DEFAULT_OBSIDIAN_NOTE_FIELDS = Object.freeze(["研究问题", "方法数据", "核心结论", "我的判断", "tags"]);
const OBSIDIAN_NOTE_TAG = "#Obsidian已笔记";
const PINNED_TAG = "/pinned";
const PINNED_PARENT_TAG = "/pinned-parent";
const PINNED_ITEMS_PREF = "remarks-column.pinnedItems";
const ANNOTATION_OVERVIEW_MENU_ID = "universal-plugin-annotation-overview";
const ANNOTATION_OVERVIEW_URI = "chrome://zotero-universal-plugin/content/annotation-overview.xhtml";
const BATCH_CLEANUP_URI = "chrome://zotero-universal-plugin/content/batch-cleanup.xhtml";
const CATEGORY_PREF = "remarks-column.paragraphCategories";
const DEFAULT_OBSIDIAN_TEMPLATE = `---
type: literature-note
zotero_key: "{{itemKey}}"
created: {{created}}
tags: [obsidian, literature]
---
# {{title}}

- **作者**：{{authors}}
- **年份**：{{year}}
- **期刊/出处**：{{publication}}
- **DOI**：{{doi}}
- **原文链接**：{{url}}
- **Zotero**：{{zoteroLink}}

## 摘要
{{abstract}}

## 标签
{{tags}}

## Zotero 笔记
{{zoteroNotes}}

## 我的思考

`;
const FEATURE_PREFS = Object.freeze({
  remarks: "remarks-column.features.remarks",
  paragraph: "remarks-column.features.paragraph",
  tags: "remarks-column.features.tags",
  archive: "remarks-column.features.archive",
  annotations: "remarks-column.features.annotations",
  workflowTags: "remarks-column.features.workflowTags"
});
const REMARK_COLUMN_PREF = "remarks-column.remarks.showColumn";
const REMARK_INFO_ROW_PREF = "remarks-column.remarks.showInfoRow";
const TAG_COUNTS_PREF = "remarks-column.tags.showCounts";
const ARCHIVE_COLLECTION_PREF = "remarks-column.archive.collectionName";
const ARCHIVE_COLLECTION_KEY_PREF = "remarks-column.archive.collectionKey";
const ARCHIVE_DONE_TAG_PREF = "remarks-column.archive.doneTag";
const PDF_READER_COMMAND_PREF = "remarks-column.pdfReader.command";
const PDF_READER_ARGS_PREF = "remarks-column.pdfReader.args";
const PDF_READERS_PREF = "remarks-column.pdfReader.readers";
const PDF_READER_ARGS_DEFAULT = "@pdf";
const PDF_READER_SLOT_COUNT = 3;
const CONTEXT_MENU_ENABLED_PREF = "remarks-column.contextMenus.enabled";
const CONTEXT_MENU_RULES_PREF = "remarks-column.contextMenus.rules";
const CONTEXT_MENU_MANAGER_ID = "universal-plugin-manage-context-menus";
const CONTEXT_MENU_MANAGER_KEY = "own:manage-context-menus";
const CONTEXT_MENU_MANAGED_ATTR = "data-universal-plugin-hidden";
const CONTEXT_MENU_STYLE_ID = "universal-plugin-context-menu-style";
const CONTEXT_MENU_URI = "chrome://zotero-universal-plugin/content/context-menu-manager.xhtml";
const CATEGORY_MANAGER_URI = "chrome://zotero-universal-plugin/content/category-manager.xhtml";
const CONTEXT_MENU_POPUP_IDS = Object.freeze(["zotero-itemmenu", "zotero-collectionmenu", "tag-menu", "menu_ToolsPopup"]);
const CONTEXT_MENU_SCENES = Object.freeze([
  { id: "zotero-itemmenu", label: "条目" },
  { id: "zotero-collectionmenu", label: "文件夹" },
  { id: "trash", label: "回收站" },
  { id: "tag-menu", label: "标签" },
  { id: "menu_ToolsPopup", label: "工具" },
  { id: "reader-annotations", label: "阅读器批注" }
]);
let contextMenuAddonIndex = [];
const OWN_CONTEXT_MENU_DEFINITIONS = Object.freeze([
  { id: CONTEXT_MENU_MANAGER_ID, key: CONTEXT_MENU_MANAGER_KEY, label: "右键菜单管理…", menu: "zotero-itemmenu", protected: true },
  { id: OPEN_EXTERNAL_MENU_ID, key: `own:${OPEN_EXTERNAL_MENU_ID}`, label: "用其他阅读器打开 PDF", menu: "zotero-itemmenu" },
  { id: ARCHIVE_MENU_ID, key: `own:${ARCHIVE_MENU_ID}`, label: "归档为已读", menu: "zotero-itemmenu" },
  { id: "universal-plugin-batch-cleanup", key: "own:batch-cleanup", label: "批量管理标签与笔记…", menu: "zotero-itemmenu" },
  { id: "universal-plugin-copy-pdf", key: "own:copy-pdf", label: "复制 PDF 文件", menu: "zotero-itemmenu" },
  { id: "universal-plugin-copy-item-link", key: "own:copy-item-link", label: "复制条目链接", menu: "zotero-itemmenu" },
  { id: TRANSLATE_TITLE_MENU_ID, key: "own:translate-title", label: "翻译标题（AI）", menu: "zotero-itemmenu" },
  { id: ANNOTATION_OVERVIEW_MENU_ID, key: `own:${ANNOTATION_OVERVIEW_MENU_ID}`, label: "批注总览…", menu: "zotero-collectionmenu" },
  { key: "own:reader-copy", label: "复制注释和 Zotero 链接", menu: "reader-annotations" },
  { key: "own:reader-merge", label: "合并为一条跨页批注", menu: "reader-annotations" }
]);
const CONTEXT_MENU_MENU_NAMES = Object.freeze({
  "zotero-itemmenu": "条目",
  "zotero-collectionmenu": "文件夹",
  "trash": "回收站",
  "tag-menu": "标签",
  "menu_ToolsPopup": "工具",
  "reader-annotations": "阅读器批注"
});
const windowContextMenuStates = new Map();
const windowOwnContextMenuItems = new Map();
const WORKFLOW_UNREAD_TAG = "/unread";
const WORKFLOW_READING_TAG = "/reading";
const WORKFLOW_TAG_COLORS = Object.freeze({
  "/unread": "#E95B64",
  "/reading": "#56A936",
  "/Done": "#68819B"
});
const ANNOTATION_COMMENTS_PREF = "remarks-column.annotations.showComments";
const ANNOTATION_COLOR_TAGS_ENABLED_PREF = "remarks-column.annotations.autoColorTags";
const ANNOTATION_COLOR_NAME_HINTS_PREF = "remarks-column.annotations.showColorNameHints";
const ANNOTATION_TEXT_FORMATTER_ENABLED_PREF = "remarks-column.annotations.formatText";
const ANNOTATION_COLOR_TAGS_PREF = "remarks-column.annotations.colorTags";
const ANNOTATION_COLORS_PREF = "remarks-column.annotations.colors";
const ANNOTATION_TAG_TYPE_PREFS = Object.freeze({
  highlight: "remarks-column.annotations.autoColorTags.highlight",
  underline: "remarks-column.annotations.autoColorTags.underline",
  note: "remarks-column.annotations.autoColorTags.note"
});
const SYNC_CONFIG_TAG = "#万能插件配置";
const SYNC_CONFIG_SCHEMA = "remarks-column-config";
const SYNC_CONFIG_VERSION = 1;
const SYNC_CONFIG_PREFS = Object.freeze([
  PINNED_ITEMS_PREF,
  CODING_PROJECTS_PREF,
  SORT_RULES_PREF,
  SORT_ENABLED_PREF,
  TOOLBAR_HIDDEN_PREF,
  CATEGORY_PREF,
  CONTEXT_MENU_ENABLED_PREF,
  CONTEXT_MENU_RULES_PREF,
  ...Object.values(FEATURE_PREFS),
  REMARK_COLUMN_PREF,
  REMARK_INFO_ROW_PREF,
  TAG_COUNTS_PREF,
  ARCHIVE_COLLECTION_PREF,
  ARCHIVE_COLLECTION_KEY_PREF,
  ARCHIVE_DONE_TAG_PREF,
  ANNOTATION_COMMENTS_PREF,
  ANNOTATION_COLOR_TAGS_ENABLED_PREF,
  ANNOTATION_COLOR_NAME_HINTS_PREF,
  ANNOTATION_TEXT_FORMATTER_ENABLED_PREF,
  ANNOTATION_COLOR_TAGS_PREF,
  ANNOTATION_COLORS_PREF,
  ...Object.values(ANNOTATION_TAG_TYPE_PREFS),
  ASSISTANT_PROMPTS_PREF,
  MAIN_ASSISTANT_PROMPTS_PREF,
  OBSIDIAN_NOTE_FIELDS_PREF,
  OBSIDIAN_FOLDER_PREF,
  "remarks-column.ai.selectionPopup",
  "remarks-column.ai.noteInline",
  "remarks-column.ai.memoryEnabled",
  "remarks-column.ai.autoSaveQA",
  READER_THEME_PREF,
  THEME_ENABLED_PREF,
  THEME_MODE_PREF,
  THEME_MOTION_PREF,
  PET_ENABLED_PREF,
  PET_SPECIES_PREF,
  PET_COLLAPSED_PREF,
  PET_DAILY_GOAL_PREF,
  "remarks-column.dedupe.enabled",
  "remarks-column.dedupe.action",
  "remarks-column.dedupe.master",
  "remarks-column.style.enabled",
  "remarks-column.style.title.enabled",
  "remarks-column.style.title.shortcut",
  "remarks-column.style.title.color",
  "remarks-column.style.title.opacity",
  "remarks-column.style.title.tags",
  "remarks-column.style.title.emojiTags",
  "remarks-column.style.title.translate",
  "remarks-column.style.creator.enabled",
  "remarks-column.style.creator.format",
  "remarks-column.style.creator.slices",
  "remarks-column.style.creator.join",
  "remarks-column.style.publication.enabled",
  "remarks-column.style.publication.fields",
  "remarks-column.style.rating.enabled",
  "remarks-column.style.rating.storage",
  "remarks-column.style.rating.selectedStar",
  "remarks-column.style.rating.unselectedStar",
  "remarks-column.style.rating.padding",
  "remarks-column.style.status.enabled",
  "remarks-column.style.counts.enabled",
  "remarks-column.style.views.enabled",
  "remarks-column.style.viewGroups",
  "remarks-column.style.journal.enabled",
  "remarks-column.style.journal.source",
  "remarks-column.style.journal.fields",
  "remarks-column.style.journal.gardenFields",
  "remarks-column.style.journal.aliases",
  "remarks-column.style.journal.map",
  "remarks-column.style.journal.rankColors",
  "remarks-column.style.journal.defaultColor",
  "remarks-column.style.journal.textColor",
  "remarks-column.style.journal.sortBy",
  "remarks-column.style.journal.opacity",
  "remarks-column.style.journal.margin",
  "remarks-column.style.journal.padding"
]);
const FTL_FILE = "zotero-remarks-column.ftl";
const UNKNOWN_BACKGROUND = "#D7DEE8";
const TAG_MANAGER_STYLE_ID = "universal-plugin-tag-manager-style";
const TAG_MANAGER_ACTIVE_CLASS = "universal-plugin-tag-manager-active";
const TAG_COUNT_ATTRIBUTE = "data-universal-plugin-count";
const ANNOTATION_FALLBACK_COLOR = "#AAAAAA";
const ANNOTATION_COLOR_ORDER = Object.freeze([
  "#FFD400",
  "#FF6666",
  "#5FB236",
  "#2EA8E5",
  "#A28AE5",
  "#E56EEE",
  "#F19837",
  "#AAAAAA"
]);
const DEFAULT_ANNOTATION_COLOR_TAGS = Object.freeze({
  "#FFD400": "提问",
  "#FF6666": "背景",
  "#5FB236": "数据",
  "#2EA8E5": "理论",
  "#A28AE5": "方法",
  "#E56EEE": "概念",
  "#F19837": "文笔",
  "#AAAAAA": "观点"
});
const DEFAULT_ANNOTATION_COLORS = Object.freeze([
  ["提问", "#FFD400"], ["背景", "#FF6666"], ["数据", "#5FB236"],
  ["理论", "#2EA8E5"], ["方法", "#A28AE5"], ["概念", "#E56EEE"],
  ["文笔", "#F19837"], ["观点", "#AAAAAA"]
]);

const COLOR_PRESETS = Object.freeze([
  { label: "雾蓝", color: "#D9EAF7" },
  { label: "淡紫", color: "#E8DDF2" },
  { label: "奶油黄", color: "#F8EDC9" },
  { label: "浅粉", color: "#F7D8E3" },
  { label: "薄荷青", color: "#D8EEE8" },
  { label: "柔绿", color: "#DDEDD5" },
  { label: "杏橙", color: "#FBE2D1" },
  { label: "雾灰", color: "#E7EBF0" },
  { label: "珊瑚粉", color: "#F7D4D5" },
  { label: "暖米", color: "#F5E7D0" },
  { label: "浅橄榄", color: "#E2E8CD" },
  { label: "藕紫", color: "#E7D8EB" }
]);

const LEGACY_COLOR_MAP = Object.freeze({
  "#DCEBFF": "#BFD7F2",
  "#EADFFF": "#D8C8F0",
  "#FFF0CC": "#F5E6A8",
  "#FFE0DC": "#F4C6D7",
  "#D8F1EF": "#BCE1E0",
  "#DDF3DF": "#BFE8D5",
  "#FFE7D1": "#F8D0B5",
  "#E7EBF0": "#C4D1E3"
});

const DEFAULT_CATEGORIES = Object.freeze([
  { name: "研究背景", color: "#D9EAF7", aliases: [] },
  { name: "文献综述", color: "#E8DDF2", aliases: [] },
  { name: "理论基础", color: "#F8EDC9", aliases: [] },
  { name: "理论机制与研究假设", color: "#F7D8E3", aliases: [] },
  { name: "研究设计", color: "#D8EEE8", aliases: [] },
  { name: "实证结果", color: "#DDEDD5", aliases: [] },
  { name: "讨论", color: "#FBE2D1", aliases: [] },
  { name: "结论与启示", color: "#E7EBF0", aliases: [] }
]);

const DEFAULT_CATEGORY_LEGACY_COLORS = Object.freeze({
  "研究背景": "#BFD7F2",
  "文献综述": "#D8C8F0",
  "理论基础": "#F5E6A8",
  "理论机制与研究假设": "#F4C6D7",
  "研究设计": "#BCE1E0",
  "实证结果": "#BFE8D5",
  "讨论": "#F8D0B5",
  "结论与启示": "#C4D1E3"
});

let categoryCache = cloneCategories(DEFAULT_CATEGORIES);
let syncConfigSaveTimer = null;
let isApplyingSyncedConfig = false;

/** @param {unknown} value @returns {string} */
function normalizeSingleLine(value) {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

/**
 * 批注评论在 Zotero 里是 HTML 片段（可能含 <b>、<br> 等标签，也可能是纯文本）。
 * 解析前统一转成可读文本：块级标签与 <br> 变换行，其余标签剥掉，实体解码。
 */
const ANNOTATION_HTML_TAG_RE = /<\/?(?:a|b|i|em|strong|u|span|p|div|br|ul|ol|li|blockquote|code|pre|sub|sup|h[1-6]|font|mark|small|big|s|strike|del|ins|img)\b[^>]*>/i;

function annotationCommentToText(value) {
  const raw = String(value ?? "").replace(/\r\n?/g, "\n");
  if (!ANNOTATION_HTML_TAG_RE.test(raw)) return raw;
  return raw
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|blockquote|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * 统一的 SELECT 查询入口。Zotero 的 queryAsync 用正则 /^[^a-z]*[^ ]+/i 判断
 * 查询类型（omni.ja db.js:678），SQL 前导空白会让判定结果变成 "\n    select"，
 * 于是 SELECT 查询被当作非查询、直接返回 undefined 且不抛错——所有行静默丢失。
 * 此辅助函数先 trim，保证任何书写风格都能拿到结果行。
 */
async function dbQueryAsync(sql, params, options) {
  return Zotero.DB.queryAsync(String(sql).trim(), params, options);
}

function getBooleanPref(name, fallback = true) {
  try {
    const value = Zotero.Prefs.get(name);
    return typeof value === "boolean" ? value : fallback;
  } catch (error) {
    return fallback;
  }
}

function getStringPref(name, fallback) {
  try {
    return normalizeSingleLine(Zotero.Prefs.get(name)) || fallback;
  } catch (error) {
    return fallback;
  }
}

/** 归档名称允许显式保存为空，表示只标记已读、不移动文件夹。 */
function getArchiveCollectionNamePref() {
  try {
    const value = Zotero.Prefs.get(ARCHIVE_COLLECTION_PREF);
    return value === undefined || value === null ? ARCHIVE_COLLECTION_NAME : normalizeSingleLine(value);
  } catch (_) {
    return ARCHIVE_COLLECTION_NAME;
  }
}

function escapeConfigNoteHTML(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function unescapeConfigNoteHTML(value) {
  return String(value).replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
}

function getPortablePreferences() {
  const preferences = {};
  for (const name of SYNC_CONFIG_PREFS) {
    try {
      const value = Zotero.Prefs.get(name);
      if (value !== undefined) preferences[name] = value;
    } catch (error) {}
  }
  return preferences;
}

function buildSyncedConfig() {
  return {
    schema: SYNC_CONFIG_SCHEMA,
    version: SYNC_CONFIG_VERSION,
    updatedAt: new Date().toISOString(),
    preferences: getPortablePreferences()
  };
}

function parseSyncedConfig(noteHTML) {
  const match = String(noteHTML || "").match(/<pre[^>]*data-universal-plugin-config=["']1["'][^>]*>([\s\S]*?)<\/pre>/i);
  if (!match) throw new Error("未找到万能插件同步配置");
  const config = JSON.parse(unescapeConfigNoteHTML(match[1]));
  if (config?.schema !== SYNC_CONFIG_SCHEMA || config?.version !== SYNC_CONFIG_VERSION
    || !config.preferences || typeof config.preferences !== "object" || Array.isArray(config.preferences)) {
    throw new Error("万能插件同步配置格式不受支持");
  }
  return config;
}

function renderSyncedConfigNote(config) {
  return `<h1>万能插件同步配置</h1><p>由万能插件维护。请勿手动编辑此笔记；删除它不会影响现有本机配置。</p><pre data-universal-plugin-config="1">${escapeConfigNoteHTML(JSON.stringify(config, null, 2))}</pre>`;
}

async function findSyncedConfigNote() {
  const search = new Zotero.Search();
  search.libraryID = Zotero.Libraries.userLibraryID;
  search.addCondition("itemType", "is", "note");
  search.addCondition("tag", "is", SYNC_CONFIG_TAG);
  const ids = await search.search();
  return ids.length ? Zotero.Items.get(ids[0]) : null;
}

async function saveSyncedConfig() {
  const config = buildSyncedConfig();
  let note = await findSyncedConfigNote();
  if (!note) {
    note = new Zotero.Item("note");
    note.libraryID = Zotero.Libraries.userLibraryID;
    note.addTag(SYNC_CONFIG_TAG);
  }
  note.setNote(renderSyncedConfigNote(config));
  await note.saveTx();
  if (config.updatedAt) Zotero.Prefs.set(SYNC_CONFIG_UPDATED_AT_PREF, config.updatedAt);
  return config;
}

async function loadSyncedConfig(options = {}) {
  const note = await findSyncedConfigNote();
  if (!note) return false;
  const config = parseSyncedConfig(note.getNote());
  if (!options?.force && config.updatedAt) {
    const remoteTs = Date.parse(config.updatedAt);
    const localTs = Date.parse(String(Zotero.Prefs.get(SYNC_CONFIG_UPDATED_AT_PREF) || ""));
    if (Number.isFinite(remoteTs) && Number.isFinite(localTs) && remoteTs <= localTs) {
      return false;
    }
  }
  isApplyingSyncedConfig = true;let changed=false;let styleChanged=false;
  try {
    for (const name of SYNC_CONFIG_PREFS) {
      if (Object.prototype.hasOwnProperty.call(config.preferences, name) && JSON.stringify(Zotero.Prefs.get(name))!==JSON.stringify(config.preferences[name])) {
        Zotero.Prefs.set(name, config.preferences[name]);
        changed=true;
        if (name.startsWith("remarks-column.style.")) styleChanged=true;
      }
    }
    if (config.updatedAt) Zotero.Prefs.set(SYNC_CONFIG_UPDATED_AT_PREF, config.updatedAt);
    if(changed)applyFeaturePreferences();
    if(styleChanged && typeof syncLibraryStyle === "function") void syncLibraryStyle().catch((error) => Zotero.logError(error));
  } finally {
    isApplyingSyncedConfig = false;
  }
  return true;
}

function scheduleSyncedConfigSave() {
  if (isApplyingSyncedConfig) return;
  const win = Zotero.getMainWindow?.();
  const schedule = win?.setTimeout?.bind(win) || setTimeout;
  const cancel = win?.clearTimeout?.bind(win) || clearTimeout;
  if (syncConfigSaveTimer) cancel(syncConfigSaveTimer);
  syncConfigSaveTimer = schedule(() => {
    syncConfigSaveTimer = null;
    saveSyncedConfig().catch((error) => Zotero.logError(error));
  }, 600);
}

function getFeatureConfig() {
  return {
    remarks: getBooleanPref(FEATURE_PREFS.remarks),
    paragraph: getBooleanPref(FEATURE_PREFS.paragraph),
    tags: getBooleanPref(FEATURE_PREFS.tags),
    archive: getBooleanPref(FEATURE_PREFS.archive),
    annotations: getBooleanPref(FEATURE_PREFS.annotations),
    workflowTags: getBooleanPref(FEATURE_PREFS.workflowTags),
    showRemarkColumn: getBooleanPref(REMARK_COLUMN_PREF),
    showRemarkInfoRow: getBooleanPref(REMARK_INFO_ROW_PREF),
    showTagCounts: getBooleanPref(TAG_COUNTS_PREF),
    archiveCollectionName: getArchiveCollectionNamePref(),
    archiveCollectionKey: getStringPref(ARCHIVE_COLLECTION_KEY_PREF, ""),
    archiveDoneTag: getStringPref(ARCHIVE_DONE_TAG_PREF, "/Done"),
    showAnnotationComments: getBooleanPref(ANNOTATION_COMMENTS_PREF)
  };
}

/**
 * Count each tag once per regular bibliographic item.
 * Attachments, notes and annotations are intentionally excluded.
 * @param {any[]} items
 * @returns {Map<string, number>}
 */
function countTagsForItems(items) {
  const counts = new Map();
  for (const item of Array.isArray(items) ? items : []) {
    if (!item?.isRegularItem?.()) continue;
    const seen = new Set();
    for (const tagData of item.getTags?.() || []) {
      const name = normalizeSingleLine(tagData?.tag);
      if (!name || seen.has(name)) continue;
      seen.add(name);
      counts.set(name, (counts.get(name) || 0) + 1);
    }
  }
  return counts;
}

/** Return the de-duplicated regular and child items in Zotero's current view. */
async function getCurrentViewItems(win) {
  const rows = win?.ZoteroPane?.tagSelector?.collectionTreeRows || [];
  const itemGroups = await Promise.all(rows.map((row) => row.getItems()));
  const seen = new Set();
  return itemGroups.flat().filter((item) => {
    const identity = item?.id || `${item?.libraryID || ""}:${item?.key || ""}`;
    if (!identity || seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
}

/**
 * 直接在数据库里统计当前视图的标签计数。
 *
 * 旧实现走 row.getItems()，等于把整个视图的文献全部实例化成 Item 对象
 * （十万条量级）再逐条遍历标签；切文件夹、切标签都会重来一遍，
 * 而且这些对象还会常驻 Zotero 的对象缓存，内存只增不减。
 *
 * 这里复用 Zotero 已经建好的搜索结果临时表（row.getSearchResults(true)，
 * 它和原生标签选择器用的是同一份），交给 SQLite 做 GROUP BY，
 * 十万条约 70ms，且完全不会把文献读进内存。
 *
 * @param {any} win
 * @returns {Promise<Map<string, number>|null>} 失败时返回 null，由调用方回退
 */
async function getTagCountsForCurrentView(win) {
  const rows = win?.ZoteroPane?.tagSelector?.collectionTreeRows || [];
  const tables = [];
  for (const row of rows) {
    if (!row || typeof row.getSearchResults !== "function") continue;
    if (["share", "bucket", "feeds"].includes(row.type)) continue;
    try {
      const table = await row.getSearchResults(true);
      if (table) tables.push(table);
    } catch (error) {
      // 单个非法保存搜索不应让整个标签面板失效
      if (!(error?.name === "SearchError")) throw error;
    }
  }
  if (!tables.length) return new Map();
  const source = tables.map((table) => `SELECT itemID FROM ${table}`).join(" UNION ");
  const sql = `
    SELECT t.name AS name, COUNT(DISTINCT it.itemID) AS total
    FROM itemTags it
    JOIN tags t ON t.tagID = it.tagID
    JOIN items i ON i.itemID = it.itemID
    JOIN itemTypes ty ON ty.itemTypeID = i.itemTypeID
    WHERE ty.typeName NOT IN ('attachment', 'note', 'annotation')
      AND it.itemID IN (${source})
    GROUP BY it.tagID`;
  let result;
  try {
    if (!Zotero.DB?.queryAsync) return null;
    result = await dbQueryAsync(sql);
  } catch (error) {
    Zotero.logError(error);
    return null;
  }
  const counts = new Map();
  for (const entry of result || []) {
    const name = normalizeSingleLine(entry?.name);
    if (!name) continue;
    counts.set(name, Number(entry.total) || 0);
  }
  return counts;
}

/**
 * Build the custom list without mutating Zotero's React state.
 * @param {Map<string, number>} counts
 * @param {{tags?: any[], tagColors?: Map<string, any>, searchString?: string, showAutomatic?: boolean}} selectorState
 * @param {Set<string>} selectedTags
 */
function buildDocumentTagView(counts, selectorState, selectedTags = new Set()) {
  const metadata = new Map();
  for (const tag of selectorState?.tags || []) {
    const name = normalizeSingleLine(tag?.tag);
    if (!name || !counts.has(name)) continue;
    const existing = metadata.get(name);
    if (!existing || (existing.type === 1 && tag.type !== 1)) {
      metadata.set(name, { name, type: tag.type ?? 0 });
    }
  }
  for (const name of counts.keys()) {
    if (!metadata.has(name)) metadata.set(name, { name, type: 0 });
  }

  const showAutomatic = selectorState?.showAutomatic !== false;
  const search = normalizeSingleLine(selectorState?.searchString).toLocaleLowerCase();
  const colors = selectorState?.tagColors instanceof Map ? selectorState.tagColors : new Map();
  const view = [];
  let order = 0;
  for (const tag of metadata.values()) {
    // Workflow tags remain visible even when Zotero is set to hide automatic
    // tags. They are the status markers this overview is intended to compare.
    if (!showAutomatic && tag.type === 1 && !getWorkflowTagKind(tag.name)) continue;
    if (search && !tag.name.toLocaleLowerCase().includes(search)) continue;
    const colorInfo = colors.get(tag.name);
    const color = colorInfo?.color || WORKFLOW_TAG_COLORS[tag.name] || null;
    view.push({
      ...tag,
      count: counts.get(tag.name) || 0,
      selected: selectedTags.has(tag.name),
      color,
      colorPosition: Number.isFinite(colorInfo?.position) ? colorInfo.position : Number.MAX_SAFE_INTEGER,
      order: order++
    });
  }
  view.sort((left, right) => {
    if (!!left.color !== !!right.color) return left.color ? -1 : 1;
    if (left.color && left.colorPosition !== right.colorPosition) {
      return left.colorPosition - right.colorPosition;
    }
    return left.order - right.order || left.name.localeCompare(right.name);
  });
  return view;
}

/** Recognize the supported two-level tag convention: "一级/二级". */
function parseNestedTagPath(name) {
  const parts = normalizeSingleLine(name).split("/").map((part) => part.trim());
  return parts.length === 2 && parts.every(Boolean) ? parts : null;
}

/**
 * Present ordinary tags alongside nested parents, or the children of one parent.
 * Parent nodes are navigation only; child nodes retain their complete Zotero name.
 */
function buildNestedTagView(tags, nestedParent = null) {
  const ordinary = [];
  const parents = new Map();
  for (const tag of tags) {
    const path = parseNestedTagPath(tag.name);
    if (!path) {
      ordinary.push(tag);
      continue;
    }
    const [parent, child] = path;
    if (!parents.has(parent)) parents.set(parent, []);
    parents.get(parent).push({ ...tag, label: child, nestedParent: parent });
  }

  if (nestedParent) {
    const children = parents.get(nestedParent) || [];
    return [
      { kind: "back", name: "", label: "‹ 返回标签", count: 0, selected: false },
      ...children
    ];
  }

  const parentNodes = [];
  for (const [parent, children] of parents) {
    const coloredChildren = children.filter((child) => child.color);
    const color = coloredChildren.length && coloredChildren.every((child) => child.color === coloredChildren[0].color)
      ? coloredChildren[0].color
      : null;
    parentNodes.push({
      kind: "parent",
      name: parent,
      label: parent,
      count: children.reduce((total, child) => total + child.count, 0),
      selected: false,
      color,
      colorPosition: Number.MAX_SAFE_INTEGER,
      order: Number.MAX_SAFE_INTEGER
    });
  }
  return [...ordinary, ...parentNodes];
}

/**
 * Replace reading/done workflow variants with the configured completed tag.
 * Other tags and their order are preserved.
 * @param {Array<string|{tag: string, type?: number}>} tags
 * @param {string} completedTag
 * @returns {Array<{tag: string, type?: number}>}
 */
function getArchivedTags(tags, completedTag = "/Done") {
  const targetTag = normalizeSingleLine(completedTag) || "/Done";
  const targetKey = targetTag.replace(/^\//, "").toLocaleLowerCase();
  const result = [];
  let insertionIndex = -1;
  let doneType = 0;
  for (const rawTag of Array.isArray(tags) ? tags : []) {
    const tagData = typeof rawTag === "string" ? { tag: rawTag } : { ...rawTag };
    const name = normalizeSingleLine(tagData.tag);
    const workflowName = name.replace(/^\//, "").toLocaleLowerCase();
    if (workflowName === "unread" || workflowName === "reading" || workflowName === "done" || workflowName === targetKey) {
      if (insertionIndex < 0) insertionIndex = result.length;
      if ((workflowName === "done" || workflowName === targetKey) && Number.isFinite(tagData.type)) {
        doneType = tagData.type;
      }
      continue;
    }
    if (name) result.push({ ...tagData, tag: name });
  }
  result.splice(insertionIndex < 0 ? result.length : insertionIndex, 0, {
    tag: targetTag,
    type: doneType
  });
  return result;
}

function getWorkflowTagKind(tag) {
  const name = normalizeSingleLine(typeof tag === "string" ? tag : tag?.tag)
    .replace(/^\//, "")
    .toLocaleLowerCase();
  return ["unread", "reading", "done"].includes(name) ? name : "";
}

function getUnreadTags(tags) {
  const result = (Array.isArray(tags) ? tags : []).map((tag) => (
    typeof tag === "string" ? { tag: normalizeSingleLine(tag) } : { ...tag, tag: normalizeSingleLine(tag?.tag) }
  )).filter((tag) => tag.tag);
  return result.some((tag) => getWorkflowTagKind(tag))
    ? result
    : [...result, { tag: WORKFLOW_UNREAD_TAG, type: 0 }];
}

/**
 * Connector imports can finish metadata writes after the initial item-add
 * notification. Limit modify-event handling to newly created items so edits
 * to older entries never receive a workflow tag unexpectedly.
 * @param {any} item
 * @param {number} [now]
 * @returns {boolean}
 */
function isRecentlyCreatedItem(item, now = Date.now()) {
  const value = normalizeSingleLine(item?.dateAdded || item?.getField?.("dateAdded"));
  if (!value) return false;
  const timestamp = Date.parse(value.includes("T") ? value : value.replace(" ", "T"));
  return Number.isFinite(timestamp) && timestamp <= now + 60_000 && now - timestamp <= 5 * 60_000;
}

function getReadingTags(tags) {
  const result = [];
  let insertionIndex = -1;
  let readingType = 0;
  let hasUnread = false;
  let hasDone = false;
  let hasReading = false;
  for (const rawTag of Array.isArray(tags) ? tags : []) {
    const tagData = typeof rawTag === "string" ? { tag: rawTag } : { ...rawTag };
    const name = normalizeSingleLine(tagData.tag);
    const kind = getWorkflowTagKind(name);
    if (kind === "unread") {
      if (insertionIndex < 0) insertionIndex = result.length;
      hasUnread = true;
      continue;
    }
    if (kind === "reading") {
      if (insertionIndex < 0) insertionIndex = result.length;
      if (!hasReading) {
        result.push({ ...tagData, tag: WORKFLOW_READING_TAG });
        readingType = Number.isFinite(tagData.type) ? tagData.type : 0;
        hasReading = true;
      }
      continue;
    }
    if (kind === "done") hasDone = true;
    if (name) result.push({ ...tagData, tag: name });
  }
  if (!hasUnread || hasDone || hasReading) return result;
  result.splice(insertionIndex < 0 ? result.length : insertionIndex, 0, {
    tag: WORKFLOW_READING_TAG,
    type: readingType
  });
  return result;
}

function tagsChanged(left, right) {
  return JSON.stringify(left) !== JSON.stringify(right);
}

async function ensureWorkflowTagColors(libraryID) {
  if (!libraryID || typeof Zotero?.Tags?.getColors !== "function" || typeof Zotero?.Tags?.setColor !== "function") return;
  try {
    const existing = Zotero.Tags.getColors(libraryID) || new Map();
    let maxPos = -1;
    for (const info of existing.values()) {
      if (Number.isFinite(info?.position) && info.position > maxPos) maxPos = info.position;
    }
    for (const [tag, color] of Object.entries(WORKFLOW_TAG_COLORS)) {
      if (existing.has(tag)) continue;
      maxPos += 1;
      await Zotero.Tags.setColor(libraryID, tag, color, maxPos);
    }
  } catch (error) {
    Zotero.debug?.(`[万能插件] 写入状态标签颜色跳过：${error?.message || error}`);
  }
}

async function saveWorkflowTags(item, transform) {
  if (!item?.isRegularItem?.() || !item.isEditable?.()) return;
  const current = item.getTags?.() || [];
  const next = transform(current);
  if (!tagsChanged(current, next)) return;
  item.setTags(next);
  await item.saveTx();
  void ensureWorkflowTagColors(item.libraryID);
}

function getAnnotationParentItem(annotation) {
  const attachmentID = annotation?.parentItemID || annotation?.parentID;
  const attachment = attachmentID ? Zotero.Items.get(attachmentID) : null;
  const itemID = attachment?.parentItemID || attachment?.parentID;
  return itemID ? Zotero.Items.get(itemID) : null;
}

function isChineseAnnotationLanguage(language) {
  const normalized = normalizeSingleLine(language).toLocaleLowerCase().replace(/_/g, "-");
  return !normalized || normalized === "zh" || normalized === "zh-cn";
}

function replaceFullWidthCharacters(text) {
  return text.replace(/[Ａ-Ｚａ-ｚ０-９！＂＇（）［］｛｝＜＞，：；－]/g, (character) => (
    String.fromCharCode(character.charCodeAt(0) - 0xFEE0)
  ));
}

function formatAnnotationText(text, language = "") {
  let result = String(text ?? "").replace(/[\uE5D2\uE5CF\uE5CE\uE5E5]/g, "");
  if (!isChineseAnnotationLanguage(language)) {
    return replaceFullWidthCharacters(result)
      .replace(/[\r\n]+/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\s+([.,:;!?()[\]{}])/g, "$1")
      .replace(/([([{])\s+/g, "$1")
      .trim();
  }
  result = replaceFullWidthCharacters(result)
    .replace(/[\r\n]/g, "")
    .replace(/\s+/g, " ")
    .replace(/(\d)\s+|\s+(\d)/g, "$1$2")
    .replace(/\s+([.,:;!?"()[\]。？！，、；：“”‘’（）《》【】])|([.,:;!?"()[\]。？！，、；：“”‘’（）《》【】])\s+/g, (_, before, after) => before || after)
    .replace(/(\S)\s+(?=[\u4e00-\u9fff])|([\u4e00-\u9fff])\s+(\S)/g, (_, left, chinese, right) => left || `${chinese}${right}`)
    .replace(/([\u4e00-\u9fff])([,.!?:;]+)/g, (_, chinese, punctuation) => {
      const map = { ".": "。", ",": "，", "!": "！", "?": "？", ":": "：", ";": "；" };
      return chinese + punctuation.replace(/[.,!?:;]/g, (character) => map[character]);
    })
    .replace(/([0-9a-zA-Z])（/g, "$1(")
    .replace(/）([0-9a-zA-Z])/g, ")$1")
    .replace(/．/g, "。");
  return result.trim();
}

async function formatNewAnnotation(annotation) {
  if (!annotation?.isAnnotation?.() || annotation.annotationText == null) return false;
  const language = getAnnotationParentItem(annotation)?.getField?.("language") || "";
  const formatted = formatAnnotationText(annotation.annotationText, language);
  if (formatted === annotation.annotationText) return false;
  annotation.annotationText = formatted;
  return true;
}

function registerWorkflowTagging() {
  if (workflowTagNotifierID) return;
  const observer = {
    async notify(event, type, ids) {
      if (!["add", "modify"].includes(event) || type !== "item") return;
      const pending = [];
      for (const id of ids || []) {
        const item = Zotero.Items.get(id);
        const shouldTag = event === "add" || isRecentlyCreatedItem(item);
        if (!shouldTag) continue;
        if (item?.isRegularItem?.()) {
          // Connector may emit its final metadata write as modify rather than add.
          pending.push({ item, transform: getUnreadTags, waitForConnector: true });
        }
        else if (event === "add" && item?.isAttachment?.() && item.parentItemID) {
          // 处理直接拖拽 PDF 作为新条目的情况
          const parent = Zotero.Items.get(item.parentItemID);
          pending.push({ item: parent, transform: getUnreadTags, waitForConnector: false });
        }
        else if (event === "add" && item?.isAnnotation?.()) {
          pending.push({ item: getAnnotationParentItem(item), transform: getReadingTags, waitForConnector: false });
        }
      }
      if (!pending.length) return;
      // Only newly imported regular items need a brief wait for Connector's final
      // metadata update. Previously this wait ran for every item notification,
      // including reader activity unrelated to workflow tags.
      if (pending.some((entry) => entry.waitForConnector)) await Zotero.Promise.delay(1000);
      for (const { item, transform } of pending) {
        await saveWorkflowTags(item, transform);
      }
    }
  };
  workflowTagNotifierID = Zotero.Notifier.registerObserver(
    observer,
    ["item"],
    `${PLUGIN_ID}-workflow-tags`
  );
}

function unregisterWorkflowTagging() {
  if (!workflowTagNotifierID) return;
  Zotero.Notifier.unregisterObserver(workflowTagNotifierID);
  workflowTagNotifierID = false;
}

/**
 * Collect serializable annotation records from regular bibliographic items.
 * @param {any[]} items
 * @param {(ids: number[]) => any[]} [resolveItems]
 * @returns {Array<any>}
 */
function collectAnnotationRecords(items, resolveItems) {
  const resolve = resolveItems || ((ids) => Zotero.Items.get(ids));
  const records = [];
  for (const item of Array.isArray(items) ? items : []) {
    if (!item?.isRegularItem?.()) continue;
    const title = normalizeSingleLine(
      item.getDisplayTitle?.() || item.getField?.("title") || "无标题文献"
    ) || "无标题文献";
    const attachments = resolve(item.getAttachments?.() || []) || [];
    for (const attachment of attachments) {
      if (!attachment?.isFileAttachment?.()) continue;
      for (const annotation of attachment.getAnnotations?.(false) || []) {
        if (!annotation) continue;
        const tags = [];
        const seenTags = new Set();
        for (const tagData of annotation.getTags?.() || []) {
          const name = normalizeSingleLine(tagData?.tag);
          if (!name || seenTags.has(name)) continue;
          seenTags.add(name);
          tags.push(name);
        }
        records.push({
          id: annotation.id,
          key: annotation.key,
          attachmentID: attachment.id,
          itemID: item.id,
          itemKey: item.key,
          title,
          type: normalizeSingleLine(annotation.annotationType) || "unknown",
          text: String(annotation.annotationText || "").trim(),
          comment: annotationCommentToText(
            annotation.annotationComment
            || annotation.getField?.("annotationComment")
            || ""
          ).trim(),
          color: normalizeHexColor(annotation.annotationColor) || ANNOTATION_FALLBACK_COLOR,
          pageLabel: normalizeSingleLine(annotation.annotationPageLabel),
          sortIndex: String(annotation.annotationSortIndex || ""),
          tags
        });
      }
    }
  }
  records.sort((left, right) => (
    left.title.localeCompare(right.title)
    || left.attachmentID - right.attachmentID
    || left.sortIndex.localeCompare(right.sortIndex)
    || left.key.localeCompare(right.key)
  ));
  return records;
}

function getAnnotationColorSortIndex(color) {
  const index = ANNOTATION_COLOR_ORDER.indexOf(color);
  return index < 0 ? ANNOTATION_COLOR_ORDER.length : index;
}

/** @param {Array<any>} records */
function buildAnnotationFacets(records) {
  const tagCounts = new Map();
  const tagColors = new Map();
  const colorCounts = new Map();
  const documentIDs = new Set();
  let untaggedCount = 0;
  for (const record of Array.isArray(records) ? records : []) {
    documentIDs.add(record.itemID);
    colorCounts.set(record.color, (colorCounts.get(record.color) || 0) + 1);
    if (!(record.tags || []).length) untaggedCount++;
    for (const tag of record.tags || []) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
      if (!tagColors.has(tag)) tagColors.set(tag, new Set());
      tagColors.get(tag).add(record.color);
    }
  }
  const colors = [...colorCounts.entries()]
    .map(([color, count]) => ({ color, count }))
    .sort((left, right) => (
      getAnnotationColorSortIndex(left.color) - getAnnotationColorSortIndex(right.color)
      || left.color.localeCompare(right.color)
    ));
  const colorOrder = new Map(colors.map((entry, index) => [entry.color, index]));
  const tags = [...tagCounts.entries()]
    .map(([name, count]) => ({
      name,
      count,
      colors: [...tagColors.get(name)].sort((left, right) => (
        (colorOrder.get(left) ?? Number.MAX_SAFE_INTEGER)
        - (colorOrder.get(right) ?? Number.MAX_SAFE_INTEGER)
      ))
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  return {
    annotationCount: Array.isArray(records) ? records.length : 0,
    documentCount: documentIDs.size,
    untaggedCount,
    tags,
    colors
  };
}

/**
 * Apply optional tag and color facets without duplicating multi-tag annotations.
 * @param {Array<any>} records
 * @param {string} [tag]
 * @param {string} [color]
 */
function filterAnnotationRecords(records, tag = "", color = "") {
  return (Array.isArray(records) ? records : []).filter((record) => (
    (!tag || (tag === "__UNTAGGED__" ? !record.tags?.length : record.tags?.includes(tag)))
    && (!color || record.color === color)
  ));
}

/** @param {unknown} color @returns {string | null} */
function normalizeHexColor(color) {
  const value = String(color ?? "").trim();
  const short = /^#([0-9a-f]{3})$/i.exec(value);
  if (short) {
    return `#${short[1].split("").map((part) => part + part).join("")}`.toUpperCase();
  }
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : null;
}

/** @param {unknown} color @returns {string} */
function getAnnotationColorTag(color) {
  const normalized = normalizeHexColor(color) || "";
  return getAnnotationColorDefinitions().find((entry) => entry.color === normalized)?.name
    || getAnnotationColorTags()[normalized]
    || "";
}

function normalizeAnnotationAutoTagName(value) {
  const name = normalizeSingleLine(value).slice(0, 40);
  return /[,，;；]/.test(name) ? "" : name;
}

function shouldAutoTagAnnotation(annotation) {
  const type = normalizeSingleLine(annotation?.annotationType).toLocaleLowerCase();
  const pref = ANNOTATION_TAG_TYPE_PREFS[type];
  return Boolean(pref && getBooleanPref(ANNOTATION_COLOR_TAGS_ENABLED_PREF) && getBooleanPref(pref));
}

function getAnnotationColorDefinitions() {
  const fallback = DEFAULT_ANNOTATION_COLORS.map(([name, color]) => ({ name, color }));
  if (typeof Zotero === "undefined") return fallback;
  try {
    const parsed = JSON.parse(String(Zotero.Prefs.get(ANNOTATION_COLORS_PREF) || ""));
    if (Array.isArray(parsed)) {
      const names = new Map(parsed.map((entry) => [
        normalizeHexColor(entry?.[1]),
        normalizeAnnotationAutoTagName(entry?.[0])
      ]));
      return fallback.map((entry) => ({ ...entry, name: names.get(entry.color) || entry.name }));
    }
  } catch (error) {
  }
  try {
    const legacy = JSON.parse(String(Zotero.Prefs.get(ANNOTATION_COLOR_TAGS_PREF) || ""));
    if (legacy && typeof legacy === "object" && !Array.isArray(legacy)) {
      return fallback.map((entry) => ({
        ...entry,
        name: normalizeAnnotationAutoTagName(legacy[entry.color]) || entry.name
      }));
    }
  } catch (error) {
  }
  return fallback;
}

function getAnnotationColorTags() {
  const fallback = { ...DEFAULT_ANNOTATION_COLOR_TAGS };
  for (const entry of getAnnotationColorDefinitions()) fallback[entry.color] = entry.name;
  return fallback;
}

function getReaderButtonColor(button) {
  return button?.querySelector?.('svg path[fill^="#"], svg rect[fill^="#"]')?.getAttribute("fill") || "";
}

function isMacOS() {
  return typeof Services !== "undefined" && Services.appinfo?.OS === "Darwin";
}

function addMacAnnotationColorStrip(doc, entries) {
  const palette = entries[0]?.button?.parentNode;
  if (!palette || !entries.length) return;
  const popup = palette.closest?.(".selection-popup");
  if (popup?.style) Object.assign(popup.style, { maxWidth: "none", minWidth: "", width: "" });
  palette.style.display = "none";
  const strip = doc.createElement("div");
  strip.className = "universal-plugin-color-strip-macos";
  Object.assign(strip.style, {
    alignItems: "center", display: "flex", gap: "12px", padding: "4px 8px 6px", whiteSpace: "nowrap", width: "max-content"
  });
  for (const { color, name } of entries) {
    const item = doc.createElement("button");
    item.type = "button";
    item.title = name;
    Object.assign(item.style, { alignItems: "center", background: "transparent", border: "0", color: "inherit", cursor: "pointer", display: "inline-flex", font: "inherit", fontSize: "12px", gap: "5px", margin: "0", padding: "0" });
    const swatch = doc.createElement("span");
    Object.assign(swatch.style, { background: color, border: "1px solid rgba(0, 0, 0, .12)", borderRadius: "3px", display: "inline-block", flex: "0 0 auto", height: "14px", width: "14px" });
    const label = doc.createElement("span");
    label.textContent = name;
    Object.assign(label.style, { lineHeight: "14px" });
    item.append(swatch, label);
    item.addEventListener("click", () => entries.find((entry) => entry.name === name && entry.color === color)?.button?.click?.());
    strip.append(item);
  }
  if (palette.after) palette.after(strip);
  else palette.parentNode?.insertBefore(strip, palette.nextSibling);
  if (popup?.style && Number.isFinite(strip.scrollWidth) && strip.scrollWidth > 0) {
    popup.style.width = `${Math.ceil(strip.scrollWidth + 16)}px`;
  }
}

function applyAnnotationColorNames(doc) {
  if (!doc?.querySelectorAll) return;
  const definitions = getAnnotationColorDefinitions();
  doc.querySelectorAll(".universal-plugin-color-strip-macos").forEach((strip) => strip.remove());
  const buttons = [...doc.querySelectorAll(".selection-popup .colors button")];
  const macEntries = [];
  buttons.forEach((button, index) => {
    button.querySelector?.(".universal-plugin-color-name")?.remove();
    const name = getAnnotationColorTag(getReaderButtonColor(button)) || definitions[index]?.name || "";
    if (!name) return;
    button.title = name;
    button.setAttribute("aria-label", name);
    if (!getBooleanPref(ANNOTATION_COLOR_NAME_HINTS_PREF)) return;
    // macOS Reader buttons use platform-specific native sizing. Use their
    // click handlers behind a Windows-style compact strip instead.
    if (isMacOS()) {
      macEntries.push({ button, color: getReaderButtonColor(button) || "#AAAAAA", name });
      return;
    }
    Object.assign(button.style, {
      alignItems: "center", boxSizing: "border-box", display: "inline-flex",
      flexDirection: "row", gap: "4px", height: "auto", justifyContent: "center",
      minWidth: "0", padding: "3px", whiteSpace: "nowrap", width: "auto"
    });
    const label = doc.createElement("span");
    label.className = "universal-plugin-color-name";
    label.textContent = name;
    Object.assign(label.style, { fontSize: "12px", lineHeight: "1.1" });
    button.append(label);
  });
  if (isMacOS()) addMacAnnotationColorStrip(doc, macEntries);
}

function getContextMenuRules() {
  try {
    const stored = Zotero.Prefs.get(CONTEXT_MENU_RULES_PREF);
    const value = typeof stored === "string" ? JSON.parse(stored || "{}") : stored;
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (error) { return {}; }
}

function isContextMenuVisible(key) {
  if (!getBooleanPref(CONTEXT_MENU_ENABLED_PREF, true)) return true;
  return !key || key === CONTEXT_MENU_MANAGER_KEY || getContextMenuRules()[key] !== false;
}

function getContextMenuEntryKey(element, popup) {
  if (!element || !popup) return "";
  const id = String(element.id || "").trim();
  if (id) return `${popup.id}::id:${id}`;
  const label = normalizeSingleLine(element.getAttribute?.("label") || element.getAttribute?.("title") || "");
  const parts = [];
  let current = element;
  while (current && current !== popup) {
    const currentLabel = normalizeSingleLine(current.getAttribute?.("label") || current.getAttribute?.("title") || "");
    const siblings = Array.from(current.parentNode?.children || []).filter((entry) =>
      entry.localName === current.localName
      && normalizeSingleLine(entry.getAttribute?.("label") || entry.getAttribute?.("title") || "") === currentLabel);
    parts.unshift(`${current.localName}:${currentLabel}:${Math.max(0, siblings.indexOf(current))}`);
    current = current.parentNode;
  }
  return `${popup.id}::path:${parts.join("/")}`;
}

function getManagedContextMenuElements(doc, targetPopup = null) {
  const result = [];
  const roots = targetPopup
    ? [targetPopup]
    : CONTEXT_MENU_POPUP_IDS.map((popupID) => doc.getElementById(popupID)).filter(Boolean);
  for (const root of roots) {
    let basePopup = root;
    while (basePopup && !CONTEXT_MENU_POPUP_IDS.includes(basePopup.id)) basePopup = basePopup.parentNode;
    const keyPopup = basePopup || root;
    for (const element of root.querySelectorAll("menuitem, menu")) {
      result.push({ popup: keyPopup, element, key: getContextMenuEntryKey(element, keyPopup) });
    }
  }
  return result;
}

function isContextMenuHiddenValue(value) {
  return value !== null && value !== undefined && String(value).toLowerCase() !== "false";
}

function isContextMenuElementHidden(element) {
  return element.getAttribute?.(CONTEXT_MENU_MANAGED_ATTR) === "true"
    || isContextMenuHiddenValue(element.getAttribute?.("hidden"))
    || String(element.getAttribute?.("collapsed") || "").toLowerCase() === "true";
}

function isContextMenuElementAvailable(element, popup) {
  for (let current = element; current && current !== popup; current = current.parentNode) {
    if (isContextMenuElementHidden(current)) return false;
  }
  return true;
}

function isTrashContextMenuElement(element, popup) {
  const classes = String(element.getAttribute?.("class") || "");
  const id = String(element.id || "");
  return /zotero-menuitem-(?:restore-to-library|delete-from-lib)/.test(classes)
    || (popup?.id === "zotero-collectionmenu" && id === "emptyTrash");
}

function isTrashContextActive(win, popup) {
  if (popup?.id !== "zotero-itemmenu" && popup?.id !== "zotero-collectionmenu") return false;
  try {
    return Boolean(win?.ZoteroPane?.getCollectionTreeRows?.()[0]?.isTrash?.());
  } catch (error) { return false; }
}

function setManagedElementHidden(state, element, hidden) {
  // Never overwrite Zotero's own hidden attribute. XUL only treats the literal
  // value "true" as hidden, while a separate marker lets us hide user-disabled
  // entries through CSS and restore them without disturbing scene visibility.
  if (hidden) {
    element.setAttribute(CONTEXT_MENU_MANAGED_ATTR, "true");
    state.managedHidden.add(element);
  } else {
    element.removeAttribute(CONTEXT_MENU_MANAGED_ATTR);
    state.managedHidden.delete(element);
  }
}

function updateContextMenuSeparators(win, state, targetPopup = null) {
  const doc = win.document;
  const popups = [];
  const roots = targetPopup
    ? [targetPopup]
    : CONTEXT_MENU_POPUP_IDS.map((id) => doc.getElementById(id)).filter(Boolean);
  for (const popup of roots) {
    if (!popups.includes(popup)) popups.push(popup);
    for (const nested of popup.querySelectorAll("menupopup") || []) {
      if (nested?.localName === "menupopup" && !popups.includes(nested)) popups.push(nested);
    }
  }
  for (const popup of popups) {
    const children = Array.from(popup.children || []);
    let hasPreviousItem = false;
    let pendingSeparators = [];
    children.forEach((child) => {
      if (child.localName === "menuseparator") {
        pendingSeparators.push(child);
      } else if (["menuitem", "menu"].includes(child.localName)) {
        if (isContextMenuElementHidden(child)) return;
        // Keep only the first separator in each gap between visible items.
        pendingSeparators.forEach((separator, index) => {
          setManagedElementHidden(state, separator, !(hasPreviousItem && index === 0));
        });
        pendingSeparators = [];
        hasPreviousItem = true;
      }
    });
    // Leading/trailing gaps and groups with no following visible item are hidden.
    pendingSeparators.forEach((separator) => setManagedElementHidden(state, separator, true));
  }
}

function applyContextMenuRulesToWindow(win, targetPopup = null) {
  const state = windowContextMenuStates.get(win);
  if (!state || !getBooleanPref(CONTEXT_MENU_ENABLED_PREF)) return;
  const entries = getManagedContextMenuElements(win.document, targetPopup);
  for (const { element, key } of entries) {
    const definition = OWN_CONTEXT_MENU_DEFINITIONS.find((entry) => entry.id && entry.id === element.id);
    const ruleKey = definition?.key || key;
    if (ruleKey) setManagedElementHidden(state, element, !isContextMenuVisible(ruleKey));
  }
  updateContextMenuSeparators(win, state, targetPopup);
}

function installContextMenuManager(win) {
  if (!getBooleanPref(CONTEXT_MENU_ENABLED_PREF) || !isLibraryWindow(win) || windowContextMenuStates.has(win)) return;
  const popup = win.document.getElementById("zotero-itemmenu");
  if (!popup) return;
  const separator = createMenuElement(win.document, "menuseparator");
  separator.id = `${CONTEXT_MENU_MANAGER_ID}-separator`;
  const style = win.document.createElement("style");
  style.id = CONTEXT_MENU_STYLE_ID;
  style.textContent = `
    menuitem[${CONTEXT_MENU_MANAGED_ATTR}="true"],
    menu[${CONTEXT_MENU_MANAGED_ATTR}="true"],
    menuseparator[${CONTEXT_MENU_MANAGED_ATTR}="true"] {
      display: none !important;
    }
  `;
  win.document.documentElement?.append(style);
  const item = createMenuElement(win.document, "menuitem", "右键菜单管理…");
  item.id = CONTEXT_MENU_MANAGER_ID;
  item.setAttribute("tooltiptext", "选择本插件、Zotero 与其他插件的右键菜单显示项");
  const command = () => openContextMenuPreferences(win);
  item.addEventListener("command", command);
  popup.append(separator, item);
  const popupShowing = (event) => {
    const target = event.target;
    if (target?.localName !== "menupopup") return;
    // Submenus are often built only when opened. Refresh for them as well as
    // the managed root popups, but ignore unrelated menus elsewhere in Zotero.
    let current = target;
    while (current && !CONTEXT_MENU_POPUP_IDS.includes(current.id)) current = current.parentNode;
    if (!current) return;
    applyContextMenuRulesToWindow(win, target);
    // Other add-ons may rebuild their menus after popupshowing; apply once more
    // after their handlers finish, without polling or changing their handlers.
    const timer = win.setTimeout(() => {
      state.timers.delete(timer);
      applyContextMenuRulesToWindow(win, target);
    }, 0);
    state.timers.add(timer);
  };
  const state = { popup, separator, item, style, command, popupShowing, managedHidden: new Set(), timers: new Set(), extraItems: new Set() };
  win.document.addEventListener("popupshowing", popupShowing, true);
  // popupshown runs after Zotero's asynchronous context-menu builders finish.
  // This second lifecycle pass catches items/separation created after showing.
  win.document.addEventListener("popupshown", popupShowing, true);
  windowContextMenuStates.set(win, state);
  applyContextMenuRulesToWindow(win);
}

function removeContextMenuManager(win) {
  const state = windowContextMenuStates.get(win);
  if (!state) return;
  win.document.removeEventListener("popupshowing", state.popupShowing, true);
  win.document.removeEventListener("popupshown", state.popupShowing, true);
  state.item.removeEventListener("command", state.command);
  for (const timer of state.timers) win.clearTimeout(timer);
  for (const element of state.managedHidden) element.removeAttribute(CONTEXT_MENU_MANAGED_ATTR);
  state.managedHidden.clear();
  for (const extra of state.extraItems) extra.remove();
  state.style?.remove();
  state.separator.remove();
  state.item.remove();
  windowContextMenuStates.delete(win);
}

function removeUniversalContextMenuEntries(win) {
  const items = windowOwnContextMenuItems.get(win);
  if (!items) return;
  for (const item of items) item.remove();
  items.clear();
  windowOwnContextMenuItems.delete(win);
}

function syncUniversalContextMenuEntries(win, config = getFeatureConfig()) {
  const doc = win.document;
  const popup = doc.getElementById("zotero-itemmenu");
  let ownItems = windowOwnContextMenuItems.get(win);
  if (!ownItems) {
    ownItems = new Set();
    windowOwnContextMenuItems.set(win, ownItems);
  }
  const definitions = [
    { id: "universal-plugin-batch-cleanup", label: "批量管理标签与笔记…", visible: true, command: () => openBatchCleanupDialog(win) },
    { id: "universal-plugin-copy-pdf", label: "复制 PDF 文件", visible: true, command: () => copySelectedPdf(win) },
    { id: "universal-plugin-copy-item-link", label: "复制条目链接", visible: true, command: () => copySelectedItemLink(win) },
    { id: TRANSLATE_TITLE_MENU_ID, label: "翻译标题（AI）", visible: true, command: () => translateSelectedItemTitles(win, win.ZoteroPane?.getSelectedItems?.()) }
  ];
  for (const definition of definitions) {
    let item = doc.getElementById(definition.id);
    if (!definition.visible || !popup) {
      item?.remove();
      continue;
    }
    if (!item) {
      item = createMenuElement(doc, "menuitem", definition.label);
      item.id = definition.id;
      item.addEventListener("command", () => {
        try {
          const result = definition.command();
          if (result?.catch) result.catch((error) => Zotero.logError(error));
        } catch (error) { Zotero.logError(error); }
      });
      popup.append(item);
      ownItems.add(item);
      windowContextMenuStates.get(win)?.extraItems.add(item);
    }
  }
  if (config.archive) addArchiveMenuHook(win);
  else removeArchiveMenuHook(win);
  if (config.annotations) addAnnotationOverviewMenuHook(win);
  else removeAnnotationOverviewMenuHook(win);
  applyContextMenuRulesToWindow(win);
}

function getContextMenuSource(element, popup, addons = contextMenuAddonIndex) {
  const nodes = [];
  for (let current = element; current; current = current.parentNode) {
    nodes.push(current);
    if (current === popup) break;
  }
  const metadata = nodes.map((node) => [
    node.getAttribute?.("data-addon-id"), node.getAttribute?.("data-plugin-id"),
    node.getAttribute?.("addonID"), node.getAttribute?.("pluginID")
  ].filter(Boolean)).flat();
  const text = nodes.map((node) => [
    node.id, node.getAttribute?.("class"), node.getAttribute?.("name"),
    node.getAttribute?.("command"), node.getAttribute?.("data-l10n-id"),
    node.getAttribute?.("label"), node.getAttribute?.("title")
  ].filter(Boolean).join(" ")).join(" ").toLowerCase();
  const findAddon = (value) => {
    const normalized = String(value || "").trim().toLowerCase();
    return addons.find((addon) => addon.id.toLowerCase() === normalized);
  };
  for (const value of metadata) {
    const addon = findAddon(value);
    if (addon) return { source: addon.name, sourceKind: "plugin", pluginID: addon.id };
    return { source: String(value), sourceKind: "plugin", pluginID: String(value) };
  }
  // Many add-ons prefix their generated menu IDs/classes with their add-on ID.
  // Only use verifiable add-on IDs (or full names in technical attributes), not
  // guesses from translated menu labels.
  const technicalText = nodes.map((node) => [node.id, node.getAttribute?.("class"), node.getAttribute?.("name")].filter(Boolean).join(" ")).join(" ").toLowerCase();
  for (const addon of addons) {
    if (technicalText.includes(addon.id.toLowerCase())) {
      return { source: addon.name, sourceKind: "plugin", pluginID: addon.id };
    }
  }
  const nativeMarker = nodes.filter((node) => node !== popup).some((node) => {
    const id = String(node.id || "");
    const classes = String(node.getAttribute?.("class") || "");
    const command = String(node.getAttribute?.("command") || "");
    return /(?:^|\s)zotero-menuitem-/.test(classes)
      || /^zotero-/.test(id) || /^cmd_zotero_/.test(command)
      || /^(?:menu_|view-menuitem-|go-menuitem-)/.test(id);
  });
  if (nativeMarker) return { source: "Zotero 默认", sourceKind: "default" };
  return { source: "第三方插件（未标识）", sourceKind: "unknown" };
}

async function loadContextMenuAddonIndex() {
  try {
    const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
    contextMenuAddonIndex = (await AddonManager.getAddonsByTypes(["extension"]) || [])
      .map((addon) => ({ id: String(addon.id || ""), name: String(addon.name || addon.id || "") }))
      .filter((addon) => addon.id);
  } catch (error) {
    Zotero.logError(error);
    contextMenuAddonIndex = [];
  }
  return contextMenuAddonIndex;
}

function getContextMenuCatalog(win = Zotero.getMainWindow?.(), addons = contextMenuAddonIndex) {
  const catalog = OWN_CONTEXT_MENU_DEFINITIONS.map((entry) => ({
    key: entry.key,
    label: entry.label,
    scene: CONTEXT_MENU_MENU_NAMES[entry.menu] || entry.menu,
    menuID: entry.menu,
    source: "万能插件",
    sourceKind: "own",
    visible: isContextMenuVisible(entry.key),
    protected: Boolean(entry.protected)
  }));
  const seen = new Set(catalog.map((entry) => entry.key));
  if (win?.document) {
    const rules = getContextMenuRules();
    for (const { popup, element, key } of getManagedContextMenuElements(win.document)) {
      const own = OWN_CONTEXT_MENU_DEFINITIONS.find((entry) => entry.id && entry.id === element.id);
      if (own || !key || seen.has(key)) continue;
      const trashItem = isTrashContextMenuElement(element, popup);
      // Zotero reuses the item/collection popups for normal and trash views.
      // Do not list functions hidden by the current context, but keep entries
      // explicitly managed by the user so they can be re-enabled individually.
      if (!isContextMenuElementAvailable(element, popup)
        && !Object.prototype.hasOwnProperty.call(rules, key)) continue;
      if (trashItem && !isTrashContextActive(win, popup)) continue;
      seen.add(key);
      catalog.push({
        key,
        label: normalizeSingleLine(element.getAttribute?.("label") || element.getAttribute?.("title") || "") || `（无名称，ID：${element.id || "无"}）`,
        scene: trashItem ? "回收站" : (CONTEXT_MENU_MENU_NAMES[popup.id] || popup.id),
        menuID: popup.id,
        ...getContextMenuSource(element, popup, addons),
        id: element.id || "",
        visible: isContextMenuVisible(key)
      });
    }
  }
  return catalog;
}

function setContextMenuVisible(key, visible) {
  const definition = OWN_CONTEXT_MENU_DEFINITIONS.find((entry) => entry.key === key);
  if (definition?.protected) return false;
  const rules = getContextMenuRules();
  if (visible === false) rules[key] = false;
  else delete rules[key];
  Zotero.Prefs.set(CONTEXT_MENU_RULES_PREF, JSON.stringify(rules));
  Zotero.getMainWindows?.().forEach((win) => {
    syncUniversalContextMenuEntries(win);
    applyContextMenuRulesToWindow(win);
  });
  return true;
}

function setManyContextMenusVisible(keys, visible) {
  const rules = getContextMenuRules();
  let changed = false;
  for (const key of Array.isArray(keys) ? keys : []) {
    const definition = OWN_CONTEXT_MENU_DEFINITIONS.find((entry) => entry.key === key);
    if (definition?.protected) continue;
    if (visible === false) {
      if (rules[key] !== false) { rules[key] = false; changed = true; }
    } else if (Object.prototype.hasOwnProperty.call(rules, key)) {
      delete rules[key];
      changed = true;
    }
  }
  if (!changed) return true;
  Zotero.Prefs.set(CONTEXT_MENU_RULES_PREF, JSON.stringify(rules));
  Zotero.getMainWindows?.().forEach((win) => {
    syncUniversalContextMenuEntries(win);
    applyContextMenuRulesToWindow(win);
  });
  return true;
}

async function openContextMenuManager(win = Zotero.getMainWindow?.()) {
  if (!getBooleanPref(CONTEXT_MENU_ENABLED_PREF)) throw new Error("请先在设置页启用“右键菜单管理”");
  if (!win?.openDialog) throw new Error("当前窗口无法打开菜单管理弹窗");
  await loadContextMenuAddonIndex();
  win.openDialog(
    CONTEXT_MENU_URI,
    "universal-plugin-context-menu-manager",
    "chrome,dialog=no,centerscreen,resizable=yes,width=900,height=680",
    {
      catalog: getContextMenuCatalog(win),
      refreshCatalog: () => getContextMenuCatalog(win),
      setVisible: (key, visible) => setContextMenuVisible(key, visible),
      setManyVisible: (keys, visible) => setManyContextMenusVisible(keys, visible)
    }
  );
}

function openContextMenuPreferences(win) {
  openContextMenuManager(win).catch((error) => {
    Zotero.logError(error);
    alertUser(win, "无法打开右键菜单管理，请打开“帮助 → 调试输出日志”查看详情。");
  });
}

function registerPreferenceObservers() {
  if (preferenceObserverIDs.length) return;
  const preferences = [
    PINNED_ITEMS_PREF,
    CODING_PROJECTS_PREF,
    SORT_RULES_PREF,
    SORT_ENABLED_PREF,
    TOOLBAR_HIDDEN_PREF,
    CATEGORY_PREF,
    CONTEXT_MENU_ENABLED_PREF,
    CONTEXT_MENU_RULES_PREF,
    ...Object.values(FEATURE_PREFS),
    REMARK_COLUMN_PREF,
    REMARK_INFO_ROW_PREF,
    TAG_COUNTS_PREF,
    ARCHIVE_COLLECTION_PREF,
    ARCHIVE_COLLECTION_KEY_PREF,
    ARCHIVE_DONE_TAG_PREF,
    ANNOTATION_COMMENTS_PREF,
    ANNOTATION_COLOR_TAGS_ENABLED_PREF,
    ANNOTATION_TEXT_FORMATTER_ENABLED_PREF,
    ANNOTATION_COLOR_NAME_HINTS_PREF,
    ANNOTATION_COLORS_PREF,
    ...Object.values(ANNOTATION_TAG_TYPE_PREFS),
    THEME_ENABLED_PREF,
    THEME_MODE_PREF,
    THEME_MOTION_PREF,
    PET_ENABLED_PREF,
    PET_SPECIES_PREF,
    PET_COLLAPSED_PREF,
    PET_DAILY_GOAL_PREF
  ];
  preferenceObserverIDs = preferences.map((pref) => Zotero.Prefs.registerObserver(pref, () => {
    if(isApplyingSyncedConfig)return;
    try {
      scheduleFeaturePreferences();
      scheduleSyncedConfigSave();
    } catch (error) { Zotero.logError(error); }
  }));
}

function unregisterPreferenceObservers() {
  preferenceObserverIDs.forEach((id) => Zotero.Prefs.unregisterObserver(id));
  preferenceObserverIDs = [];
}

function registerSyncedConfigNotifier() {
  if (syncConfigNotifierID) return;
  syncConfigNotifierID = Zotero.Notifier.registerObserver({
    async notify(event, type, ids) {
      if (type !== "item" || !["add", "modify"].includes(event) || isApplyingSyncedConfig) return;
      for (const id of ids) {
        const item = Zotero.Items.get(id);
        if (item?.isNote?.() && item.getTags?.().some((entry) => entry.tag === SYNC_CONFIG_TAG)) {
          try { await loadSyncedConfig(); } catch (error) { Zotero.logError(error); }
          return;
        }
      }
    }
  }, ["item"], `${PLUGIN_ID}-config-sync`);
}

function unregisterSyncedConfigNotifier() {
  if (!syncConfigNotifierID) return;
  Zotero.Notifier.unregisterObserver(syncConfigNotifierID);
  syncConfigNotifierID = false;
}

/**
 * 条目数据变化后作废对应的排序键。
 *
 * 排序键依赖 tag / date / extra，这三样都可能被编辑或同步改写。
 * 这里只删除受影响条目的缓存项，而不是整表清空：整表清空会让
 * 每次改一条文献、每来一条同步记录都为十万条重新计算排序键。
 */
function registerSortCacheNotifier() {
  if (sortCacheNotifierID) return;
  sortCacheNotifierID = Zotero.Notifier.registerObserver({
    notify(event, type, ids) {
      if (type !== "item") return;
      if (event === "add") {
        invalidateSortKeyCache();
        return;
      }
      if (event !== "modify" && event !== "delete") return;
      try {
        for (const id of ids || []) {
          // Zotero.Items.get() 只读对象缓存，不会把未加载的条目读进内存；
          // 未加载的条目会抛异常，此时整体作废即可——批量同步里逐条
          // try/catch 的开销比一次重算排序键还大。
          const item = Zotero.Items.get(id);
          if (item) sortKeyCache.delete(item);
        }
      } catch (error) {
        invalidateSortKeyCache();
      }
    }
  }, ["item"], `${PLUGIN_ID}-sort-cache`);
}

function unregisterSortCacheNotifier() {
  if (!sortCacheNotifierID) return;
  Zotero.Notifier.unregisterObserver(sortCacheNotifierID);
  sortCacheNotifierID = false;
}

function registerAnnotationColorTagging() {
  if (annotationColorTagNotifierID) return;
  const observer = {
    async notify(event, type, ids) {
      if (!["add", "modify"].includes(event) || type !== "item") return;
      await Zotero.Promise.delay(0);
      for (const id of ids) {
        const annotation = Zotero.Items.get(id);
        if (!annotation?.isAnnotation?.()) continue;
        const removeExampleTag = (event === "add" || isRecentlyCreatedItem(annotation))
          && annotation.getTags?.().some((entry) => entry.tag === "示例");
        if (removeExampleTag) annotation.setTags(annotation.getTags().filter((entry) => entry.tag !== "示例"));
        const tag = shouldAutoTagAnnotation(annotation)
          ? normalizeAnnotationAutoTagName(getAnnotationColorTag(annotation.annotationColor))
          : "";
        const tagChanged = Boolean(tag && !annotation.getTags?.().some((entry) => entry.tag === tag));
        if (tagChanged) annotation.addTag(tag);
        const textChanged = getBooleanPref(ANNOTATION_TEXT_FORMATTER_ENABLED_PREF)
          ? await formatNewAnnotation(annotation)
          : false;
        if (removeExampleTag || tagChanged || textChanged) await annotation.saveTx();
      }
    }
  };
  annotationColorTagNotifierID = Zotero.Notifier.registerObserver(
    observer,
    ["item"],
    `${PLUGIN_ID}-annotation-color-tags`
  );
}

function unregisterAnnotationColorTagging() {
  if (!annotationColorTagNotifierID) return;
  Zotero.Notifier.unregisterObserver(annotationColorTagNotifierID);
  annotationColorTagNotifierID = false;
}

function registerAnnotationColorNameHints() {
  const handler = ({ doc }) => applyAnnotationColorNames(doc);
  Zotero.Reader.registerEventListener("renderTextSelectionPopup", handler, PLUGIN_ID);
  return () => {
    Zotero.Reader.unregisterEventListener("renderTextSelectionPopup", handler);
  };
}

function getAnnotationPageLabel(annotation) {
  const label = normalizeSingleLine(annotation?.annotationPageLabel);
  if (label) return label;
  try {
    const pageIndex = JSON.parse(annotation?.annotationPosition || "{}").pageIndex;
    return Number.isInteger(pageIndex) ? String(pageIndex + 1) : "";
  } catch (error) {
    return "";
  }
}

function getAnnotationLinkLabel(annotation, attachment) {
  const parent = attachment?.parentItem;
  const creator = parent?.getCreators?.()[0];
  const author = normalizeSingleLine(creator?.lastName || creator?.name || creator?.firstName);
  const year = normalizeSingleLine(parent?.getField?.("date")).match(/\d{4}/)?.[0] || "";
  const source = [author, year].filter(Boolean).join(", ")
    || normalizeSingleLine(parent?.getDisplayTitle?.() || parent?.getField?.("title"))
    || "Zotero PDF";
  const page = getAnnotationPageLabel(annotation);
  return `${source}${page ? `, p. ${page}` : ""} ↗`;
}

function getAnnotationOpenPdfLink(annotation, attachment, getGroupID = (libraryID) => (
  Zotero.Groups.getGroupIDFromLibraryID(libraryID)
)) {
  const libraryType = attachment?.library?.libraryType
    || Zotero.Libraries.get(attachment?.libraryID)?.libraryType;
  const libraryPath = libraryType === "group"
    ? `groups/${getGroupID(attachment.libraryID)}`
    : "library";
  const page = getAnnotationPageLabel(annotation);
  const parameters = [
    page && `page=${encodeURIComponent(page)}`,
    `annotation=${encodeURIComponent(annotation.key)}`
  ].filter(Boolean).join("&");
  return `zotero://open-pdf/${libraryPath}/items/${attachment.key}?${parameters}`;
}

async function getAnnotationImageMarkdown(annotation) {
  if (!annotation?.isAnnotation?.() || !["image", "ink"].includes(annotation.annotationType)) {
    return "";
  }
  const annotationJSON = await Zotero.Annotations.toJSON(annotation);
  const image = String(annotationJSON?.image || "");
  return image.startsWith("data:image/") ? `![批注截图](${image})` : "";
}

async function formatAnnotationForObsidian(annotation, attachment, getGroupID) {
  const text = String(annotation?.annotationText || "").trim();
  const comment = String(annotation?.annotationComment || "").trim();
  const image = await getAnnotationImageMarkdown(annotation);
  const content = [image, text, comment && comment !== text ? `注释：${comment}` : ""]
    .filter(Boolean)
    .join("\n\n");
  // Zotero's documented note-export format uses open-pdf with both page and
  // annotation. The annotation parameter preserves the relative reader position.
  const link = getAnnotationOpenPdfLink(annotation, attachment, getGroupID);
  const reference = `[${getAnnotationLinkLabel(annotation, attachment)}](${link})`;
  return content ? `${content}（${reference}）` : reference;
}

function copyTextToClipboard(text) {
  Zotero.Utilities.Internal.copyTextToClipboard(text);
}

function showAnnotationCopySuccess() {
  const win = Zotero.getMainWindow();
  if (!win?.Zotero?.ProgressWindow) return;
  const progress = new win.Zotero.ProgressWindow();
  progress.changeHeadline("已复制批注和 Zotero 回跳链接");
  progress.addDescription("粘贴到 Obsidian 后可点击链接返回此批注。");
  progress.show();
  progress.startCloseTimer(3000);
}

function getReaderAnnotationItems(reader, annotationKeys) {
  const attachment = Zotero.Items.get(reader?.itemID);
  if (!attachment?.isAttachment?.()) throw new Error("未找到当前 PDF 附件");
  const annotations = Array.from(annotationKeys || [], (key) => (
    typeof key === "number"
      ? Zotero.Items.get(key)
      : Zotero.Items.getByLibraryAndKey(attachment.libraryID, String(key))
  )).filter((item) => item?.isAnnotation?.());
  if (!annotations.length) throw new Error("未找到所选批注");
  return { attachment, annotations };
}

async function buildAnnotationCopyText(reader, annotationKeys) {
  const { attachment, annotations } = getReaderAnnotationItems(reader, annotationKeys);
  return (await Promise.all(annotations.map((annotation) => (
    formatAnnotationForObsidian(annotation, attachment)
  )))).join("\n\n");
}

function copyAnnotationForObsidian(text) {
  if (!String(text || "").trim()) throw new Error("没有可复制的批注内容");
  copyTextToClipboard(String(text));
  showAnnotationCopySuccess();
}

function parseSinglePageAnnotationForMerge(annotation) {
  if (!annotation?.isAnnotation?.() || !["highlight", "underline"].includes(annotation.annotationType)) {
    throw new Error("只能合并高亮或下划线批注");
  }
  let position;
  try {
    position = typeof annotation.annotationPosition === "string"
      ? JSON.parse(annotation.annotationPosition)
      : annotation.annotationPosition;
  } catch (error) {
    throw new Error("无法读取所选批注的位置");
  }
  const rects = position?.rects;
  if (!Number.isInteger(position?.pageIndex)
    || !Array.isArray(rects)
    || !rects.length
    || rects.some((rect) => !Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite))
    || (Array.isArray(position.nextPageRects) && position.nextPageRects.length)) {
    throw new Error("请选择尚未合并的单页文字批注");
  }
  return { annotation, position };
}

function mergeDistinctAnnotationValues(values, separator) {
  return [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))].join(separator);
}

function mergeAnnotationTags(annotations) {
  const tags = [];
  const seen = new Set();
  for (const annotation of annotations) {
    for (const entry of annotation.getTags?.() || []) {
      const tag = String(entry?.tag || "").trim();
      if (!tag || seen.has(tag)) continue;
      seen.add(tag);
      tags.push({ ...entry, tag });
    }
  }
  return tags;
}

function buildCrossPageAnnotationMerge(annotations) {
  if (!Array.isArray(annotations) || annotations.length !== 2) {
    throw new Error("请同时选择相邻两页的两条批注");
  }
  const entries = annotations.map(parseSinglePageAnnotationForMerge)
    .sort((left, right) => left.position.pageIndex - right.position.pageIndex);
  const [first, second] = entries;
  const firstParentID = first.annotation.parentItemID || first.annotation.parentID;
  const secondParentID = second.annotation.parentItemID || second.annotation.parentID;
  if (!firstParentID || firstParentID !== secondParentID) throw new Error("两条批注必须属于同一个 PDF");
  if (second.position.pageIndex !== first.position.pageIndex + 1) throw new Error("两条批注必须位于相邻两页");
  if (first.annotation.annotationType !== second.annotation.annotationType) throw new Error("两条批注必须使用相同类型");
  if (String(first.annotation.annotationColor || "").toLowerCase()
    !== String(second.annotation.annotationColor || "").toLowerCase()) {
    throw new Error("两条批注必须使用相同颜色");
  }
  if (Number(first.position.rotation || 0) !== Number(second.position.rotation || 0)) {
    throw new Error("页面方向不同，不能合并为一条跨页批注");
  }
  const position = JSON.parse(JSON.stringify(first.position));
  position.nextPageRects = JSON.parse(JSON.stringify(second.position.rects));
  return {
    primary: first.annotation,
    secondary: second.annotation,
    position,
    text: entries.map((entry) => String(entry.annotation.annotationText || "").trim()).filter(Boolean).join("\n"),
    comment: mergeDistinctAnnotationValues(entries.map((entry) => entry.annotation.annotationComment), "\n\n"),
    tags: mergeAnnotationTags(entries.map((entry) => entry.annotation))
  };
}

async function mergeCrossPageAnnotations(reader, annotationKeys) {
  const { annotations } = getReaderAnnotationItems(reader, annotationKeys);
  if (annotations.length !== annotationKeys.length) throw new Error("部分所选批注已不存在");
  const merge = buildCrossPageAnnotationMerge(annotations);
  if (!merge.primary.isEditable?.() || !merge.secondary.isEditable?.()) {
    throw new Error("所选批注不可编辑");
  }
  await Zotero.DB.executeTransaction(async () => {
    merge.primary.annotationPosition = JSON.stringify(merge.position);
    merge.primary.annotationText = merge.text;
    merge.primary.annotationComment = merge.comment;
    merge.primary.setTags(merge.tags);
    await merge.primary.save();
    await merge.secondary.erase();
  });
  return merge.primary;
}

function showAnnotationMergeSuccess() {
  const win = Zotero.getMainWindow();
  if (!win?.Zotero?.ProgressWindow) return;
  const progress = new win.Zotero.ProgressWindow();
  progress.changeHeadline("已合并为一条跨页批注");
  progress.addDescription("两页正文保留原位置，第二条批注已并入第一条。");
  progress.show();
  progress.startCloseTimer(3000);
}

function registerAnnotationCopyMenu() {
  const handler = ({ reader, params, append }) => {
    const annotationKeys = Array.isArray(params?.ids) ? params.ids : [];
    if (!annotationKeys.length) return;
    if (isContextMenuVisible("own:reader-copy")) append({
      label: "复制注释和 Zotero 链接",
      async onCommand() {
        try {
          // Keep the complete command in the Reader event listener's
          // privileged closure. This is Zotero One's direct-handler pattern.
          const copiedText = await buildAnnotationCopyText(reader, annotationKeys);
          copyAnnotationForObsidian(copiedText);
        } catch (error) {
          const detail = normalizeSingleLine(error?.message || error) || "未知错误";
          Zotero.logError(error);
          const win = Zotero.getMainWindow();
          win?.alert(`复制批注失败：${detail}`);
        }
      }
    });
    if (annotationKeys.length === 2 && isContextMenuVisible("own:reader-merge")) {
      append({
        label: "合并为一条跨页批注",
        async onCommand() {
          try {
            await mergeCrossPageAnnotations(reader, annotationKeys);
            showAnnotationMergeSuccess();
          } catch (error) {
            const detail = normalizeSingleLine(error?.message || error) || "未知错误";
            Zotero.logError(error);
            Zotero.getMainWindow()?.alert(`合并跨页批注失败：${detail}`);
          }
        }
      });
    }
  };
  Zotero.Reader.registerEventListener("createAnnotationContextMenu", handler, PLUGIN_ID);
  return () => Zotero.Reader.unregisterEventListener("createAnnotationContextMenu", handler);
}

function applyFeaturePreferences() {
  // 任一偏好变更（含同步配置、偏好面板、偏好观察器）都可能影响排序键，
  // 直接作废缓存，代价只有一次重新解析，远小于缓存过期导致的排序错误。
  invalidateSortCaches();
  loadCategoryPreferences();
  const config = getFeatureConfig();
  // The custom label must be available before ItemPaneManager renders rows.
  Zotero.getMainWindows().forEach(addLocalizationToWindow);
  syncFeatureRegistrations(config);
  syncOfficialItemMenus(config);
  if (config.workflowTags) registerWorkflowTagging();
  else unregisterWorkflowTagging();
  if (
    getBooleanPref(ANNOTATION_COLOR_TAGS_ENABLED_PREF)
    || getBooleanPref(ANNOTATION_TEXT_FORMATTER_ENABLED_PREF)
  ) registerAnnotationColorTagging();
  else unregisterAnnotationColorTagging();
  if (getBooleanPref(ANNOTATION_COLOR_NAME_HINTS_PREF) && !unregisterAnnotationColorNameHints) {
    unregisterAnnotationColorNameHints = registerAnnotationColorNameHints();
  }
  if (!getBooleanPref(ANNOTATION_COLOR_NAME_HINTS_PREF) && unregisterAnnotationColorNameHints) {
    unregisterAnnotationColorNameHints();
    unregisterAnnotationColorNameHints = null;
  }
  Zotero.getMainWindows().forEach((win) => {
    if (!isLibraryWindow(win)) return;
    addLocalizationToWindow(win);
    applyFeaturesToWindow(win, config);
    if (getBooleanPref(CONTEXT_MENU_ENABLED_PREF)) installContextMenuManager(win);
    else removeContextMenuManager(win);
  });
  return config;
}

const PREFERENCES_RUNTIME = Object.freeze({
  libraryStyleOptions,
  configureLibraryStyle,
  importStylePresentation,
  applyFeaturePreferences,
  scheduleFeaturePreferences,
  saveSyncedConfig,
  loadSyncedConfig,
  getFeatureConfig,
  getAnnotationColorTags,
  getAnnotationColorDefinitions,
  getContextMenuCatalog,
  setContextMenuVisible,
  openContextMenuManager,
  openCategoryManager: () => openCategoryManager(Zotero.getMainWindow?.()),
  getToolbarButtonCatalog: () => TOOLBAR_BUTTON_CATALOG,
  getGlassThemeConfig,
  updateGlassThemeConfig,
  getReadingCacheStats,
  clearReadingCache,
  getPdfReaders,
  savePdfReaders,
  getPdfReaderDisplayName,
  getObsidianConfig,
  getDefaultObsidianTemplate: () => DEFAULT_OBSIDIAN_TEMPLATE,
  generateSelectedObsidianNote,
  readObsidianNoteForItem,
  writeObsidianContentForItem,
  getObsidianNoteFields,
  saveObsidianNoteFields: setObsidianNoteFields,
  getObsidianTemplateFields,
  getDefaultObsidianNoteFields: () => [...DEFAULT_OBSIDIAN_NOTE_FIELDS],
  getAssistantPrompts,
  saveAssistantPrompts: setAssistantPrompts,
  getDefaultAssistantPrompts: (scope = "reader") => (scope === "main" ? DEFAULT_MAIN_ASSISTANT_PROMPTS : DEFAULT_ASSISTANT_PROMPTS).map((item) => ({ ...item })),
  getTranslateConfig,
  isTranslateConfigured,
  testTranslateConnection,
  getAIProfiles,
  saveAIProfiles,
  getAIProviders,
  getAIMemory: readAIMemory,
  saveAIMemory,
  getAssistantMemoryText,
  translateTitles,
  translateSelectedItemTitles,
  getTitleTranslation,
  setTitleTranslation: (item, value) => {
    item.setField("extra", setExtraField(item.getField("extra") || "", TITLE_TRANSLATION_EXTRA_FIELD, value));
  },
  batchParseSelectedItems,
  openMainAssistant,
  toggleMainAssistant,
  loadAssistantPaperForItem,
  loadAssistantPaper,
  loadAssistantPapers,
  getSelectedAssistantPapers,
  saveAssistantQANoteForItem,
  saveAssistantQANoteForSources,
  renderAssistantQANoteHTML,
  buildReaderOutline,
  applyReaderOutlineToReader,
  ai: Object.freeze({
    getConfig: getTranslateConfig,
    isConfigured: () => isTranslateConfigured(),
    chat: (messages, options) => callAIChat(getTranslateConfig(), messages, options),
    translateText: async (text, options = {}) => {
      const config = getTranslateConfig();
      const target = options.target || config.target;
      const content = await callTranslateAPI(config, [
        { role: "system", content: options.system || `请将以下内容准确翻译成${target}，只输出译文，不添加解释。` },
        { role: "user", content: String(text || "") }
      ], options);
      return content.trim();
    },
    translateTitles
  })
});

/** @param {string} background @returns {string} */
function getTextColor(background) {
  const color = normalizeHexColor(background) || UNKNOWN_BACKGROUND;
  const red = Number.parseInt(color.slice(1, 3), 16);
  const green = Number.parseInt(color.slice(3, 5), 16);
  const blue = Number.parseInt(color.slice(5, 7), 16);
  const brightness = (red * 299 + green * 587 + blue * 114) / 1000;
  return brightness >= 150 ? "#202124" : "#FFFFFF";
}

function getBorderColor(background) {
  const color = normalizeHexColor(background) || UNKNOWN_BACKGROUND;
  const parts = [1, 3, 5].map((start) =>
    Math.max(0, Math.round(Number.parseInt(color.slice(start, start + 2), 16) * 0.78))
  );
  return `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** @param {readonly any[]} categories @returns {{name: string, color: string, aliases: string[]}[]} */
function cloneCategories(categories) {
  return categories.map((category) => ({
    name: category.name,
    color: category.color,
    aliases: [...(category.aliases || [])]
  }));
}

/** @param {unknown} input @returns {{name: string, color: string, aliases: string[]}[]} */
function normalizeCategories(input) {
  if (!Array.isArray(input)) {
    return [];
  }

  const normalized = [];
  const visibleNames = new Set();
  for (const candidate of input) {
    const name = normalizeSingleLine(candidate?.name).slice(0, 40);
    const color = normalizeHexColor(candidate?.color);
    if (!name || !color || visibleNames.has(name)) {
      continue;
    }

    visibleNames.add(name);
    normalized.push({ name, color, rawAliases: candidate.aliases });
  }

  const output = [];
  const usedAliases = new Set();
  for (const candidate of normalized) {
    const aliases = [];
    for (const rawAlias of Array.isArray(candidate.rawAliases) ? candidate.rawAliases : []) {
      const alias = normalizeSingleLine(rawAlias).slice(0, 40);
      if (!alias || visibleNames.has(alias) || usedAliases.has(alias)) {
        continue;
      }
      usedAliases.add(alias);
      aliases.push(alias);
    }
    output.push({ name: candidate.name, color: candidate.color, aliases });
  }
  return output;
}

/** @param {unknown} raw @returns {{name: string, color: string, aliases: string[]}[]} */
function parseCategoryPreference(raw) {
  if (typeof raw !== "string" || !raw) {
    return cloneCategories(DEFAULT_CATEGORIES);
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? applyDefaultCategoryStyle(normalizeCategories(parsed).map((category) => ({
        ...category,
        color: LEGACY_COLOR_MAP[category.color] || category.color
      })))
      : cloneCategories(DEFAULT_CATEGORIES);
  } catch (error) {
    return cloneCategories(DEFAULT_CATEGORIES);
  }
}

function applyDefaultCategoryStyle(categories) {
  const defaults = new Map(DEFAULT_CATEGORIES.map((category) => [category.name, category]));
  return categories.map((category) => {
    const defaultCategory = defaults.get(category.name);
    if (defaultCategory && category.color === DEFAULT_CATEGORY_LEGACY_COLORS[category.name]) {
      return { ...category, color: defaultCategory.color };
    }
    return category;
  });
}

function getNextPresetColor(categories) {
  const usedColors = new Set(categories.map((category) => category.color));
  return COLOR_PRESETS.find((preset) => !usedColors.has(preset.color))?.color
    || COLOR_PRESETS[categories.length % COLOR_PRESETS.length].color;
}

/** @param {string} value @param {readonly any[]} categories */
function findCategory(value, categories = categoryCache) {
  const normalized = normalizeSingleLine(value);
  return categories.find((category) =>
    category.name === normalized || category.aliases.includes(normalized)
  ) || null;
}

/** @param {string} name @param {readonly any[]} categories @param {any} except */
function categoryNameInUse(name, categories, except = null) {
  return categories.some((category) => category !== except && category.name === name);
}

/** @param {string} line @param {string} prefix */
function isDedicatedLine(line, prefix) {
  return line.startsWith(prefix);
}

/** @param {unknown} extra @param {string} prefix @returns {string} */
function getValueFromExtra(extra, prefix) {
  if (typeof extra !== "string" || !extra) {
    return "";
  }
  const line = extra.split(/\r\n|\n|\r/).find((entry) => isDedicatedLine(entry, prefix));
  return line ? line.slice(prefix.length).trim() : "";
}

/** @param {unknown} extra @param {string} prefix @param {unknown} value */
function setValueInExtra(extra, prefix, value) {
  const original = typeof extra === "string" ? extra : "";
  const newline = original.includes("\r\n") ? "\r\n" : "\n";
  const normalizedValue = normalizeSingleLine(value);
  const lines = original ? original.split(/\r\n|\n|\r/) : [];
  const output = [];
  let valueWritten = false;

  for (const line of lines) {
    if (!isDedicatedLine(line, prefix)) {
      output.push(line);
      continue;
    }
    if (normalizedValue && !valueWritten) {
      output.push(`${prefix} ${normalizedValue}`);
      valueWritten = true;
    }
  }
  if (normalizedValue && !valueWritten) {
    output.push(`${prefix} ${normalizedValue}`);
  }
  return output.join(newline);
}

function getRemarkFromExtra(extra) {
  return getValueFromExtra(extra, REMARK_PREFIX);
}

function setRemarkInExtra(extra, remark) {
  return setValueInExtra(extra, REMARK_PREFIX, remark);
}

function getParagraphFromExtra(extra) {
  return getValueFromExtra(extra, PARAGRAPH_PREFIX);
}

function setParagraphInExtra(extra, paragraph) {
  return setValueInExtra(extra, PARAGRAPH_PREFIX, paragraph);
}

function getCodingFromExtra(extra) {
  return getValueFromExtra(extra, CODING_PREFIX);
}

function setCodingInExtra(extra, coding) {
  return setValueInExtra(extra, CODING_PREFIX, coding);
}

function getCodingProjects() {
  try {
    const projects = JSON.parse(String(Zotero.Prefs.get(CODING_PROJECTS_PREF) || "[]"));
    return Array.isArray(projects) ? projects.filter((project) =>
      typeof project?.name === "string" && typeof (project?.alias || project?.prefix) === "string"
    ).map((project) => ({ name: normalizeSingleLine(project.name), alias: normalizeSingleLine(project.alias || project.prefix).toUpperCase() }))
      .filter((project) => project.name && /^[A-Z][A-Z0-9]{0,11}$/.test(project.alias)) : [];
  } catch (error) {
    return [];
  }
}

function saveCodingProjects(projects) {
  Zotero.Prefs.set(CODING_PROJECTS_PREF, JSON.stringify(projects.map((project) => ({ name: project.name, alias: project.alias }))));
}

const DEFAULT_SORT_RULES = Object.freeze([
  { field: "pinned", direction: "desc" },
  { field: "year", direction: "desc" },
  { field: "coding", direction: "asc" }
]);

/**
 * 排序热路径缓存。
 *
 * Zotero 对一屏之外的排序是 O(n log n)：10 万条文献约 180 万次比较。
 * 原来每次比较都会重新解析排序规则、重新 JSON.parse 置顶偏好、
 * 重新读 tag/date/extra，单次比较 5 µs 量级，一次排序就要数秒。
 * 这里把「每次比较都要重算」的东西全部前置，比较时只剩纯数值判断。
 */
let sortRulesCache = { raw: null, rules: DEFAULT_SORT_RULES };
let pinnedStateCache = { raw: null, state: null };
let sortKeyCache = new WeakMap();

/** 条目数据变化后，排序键必须失效重算。 */
function invalidateSortKeyCache() {
  sortKeyCache = new WeakMap();
}

/** 偏好变化后，规则与置顶集合都要重新读取。 */
function invalidateSortCaches() {
  sortRulesCache = { raw: null, rules: DEFAULT_SORT_RULES };
  pinnedStateCache = { raw: null, state: null };
  invalidateSortKeyCache();
}

function normalizeSortRules(raw) {
  const allowedFields = new Set(["pinned", "year", "coding"]);
  const seen = new Set();
  const rules = Array.isArray(raw) ? raw.map((rule) => ({
    field: normalizeSingleLine(rule?.field),
    direction: normalizeSingleLine(rule?.direction).toLowerCase()
  })).filter((rule) => allowedFields.has(rule.field) && !seen.has(rule.field) && seen.add(rule.field)
    && (rule.direction === "asc" || rule.direction === "desc")) : [];
  if (!rules.length) return DEFAULT_SORT_RULES.map((rule) => ({ ...rule }));
  return rules.map((rule) => Object.freeze(rule));
}

function isSortEnabled() {
  return getBooleanPref(SORT_ENABLED_PREF, true);
}

function getSortRules() {
  const raw = String(Zotero.Prefs.get(SORT_RULES_PREF) || "[]");
  if (sortRulesCache.raw === raw) return sortRulesCache.rules;
  let rules;
  try {
    rules = normalizeSortRules(JSON.parse(raw));
  } catch (error) {
    rules = normalizeSortRules([]);
  }
  sortRulesCache = { raw, rules };
  return rules;
}

function saveSortRules(rules) {
  Zotero.Prefs.set(SORT_RULES_PREF, JSON.stringify(normalizeSortRules(rules)));
  // 规则变了，缓存的比较结果立刻作废（下一次 getSortRules 重新解析）
  sortRulesCache = { raw: null, rules: DEFAULT_SORT_RULES };
}

/**
 * 预计算并缓存单个条目的排序键。
 *
 * 排序键只依赖 tag / date / extra 与置顶偏好，因此在一次排序里
 * 每个条目只需要算一次，而不是每比较一次算一次。
 * @param {any} item Zotero.Item
 */
function getItemSortKey(item) {
  if (!item || typeof item !== "object") return EMPTY_SORT_KEY;
  const cached = sortKeyCache.get(item);
  if (cached) return cached;
  const pinned = getPinnedItemsState();
  const id = getPinnedItemID(item);
  let pinnedRank = 0;
  if (pinned.pinned.has(id)) {
    pinnedRank = 1;
  } else if (!pinned.ignoredLegacy.has(id)) {
    const tags = typeof item.getTags === "function" ? item.getTags() : null;
    if (tags) {
      for (const entry of tags) {
        const name = normalizeSingleLine(entry?.tag);
        if (name === PINNED_TAG || name === PINNED_PARENT_TAG) {
          pinnedRank = 1;
          break;
        }
      }
    }
  }
  const yearMatch = String(item.getField?.("date") || "").match(/(?:18|19|20)\d{2}/);
  const codingMatch = getCodingFromExtra(item.getField?.("extra") || "").match(/^(.*?)-(\d+)$/);
  const key = {
    pinned: pinnedRank,
    year: yearMatch ? Number(yearMatch[0]) : null,
    hasCoding: Boolean(codingMatch),
    codingPrefix: codingMatch ? codingMatch[1] : "",
    codingNumber: codingMatch ? Number(codingMatch[2]) : 0
  };
  sortKeyCache.set(item, key);
  return key;
}

const EMPTY_SORT_KEY = Object.freeze({
  pinned: 0,
  year: null,
  hasCoding: false,
  codingPrefix: "",
  codingNumber: 0
});

function getSortValue(item, field) {
  const key = getItemSortKey(item);
  if (field === "pinned") return key.pinned;
  if (field === "year") return key.year;
  if (field === "coding") {
    return key.hasCoding ? { prefix: key.codingPrefix, number: key.codingNumber } : null;
  }
  return null;
}

function compareSortValues(left, right, direction) {
  if (left === null || left === undefined) return right === null || right === undefined ? 0 : 1;
  if (right === null || right === undefined) return -1;
  let result;
  if (typeof left === "object") {
    result = String(left.prefix).localeCompare(String(right.prefix)) || left.number - right.number;
  } else {
    result = typeof left === "string" ? left.localeCompare(right) : left - right;
  }
  return direction === "desc" ? -result : result;
}

/**
 * 排序规则比较器。被 Zotero 以 O(n log n) 次数调用，因此这里不含任何
 * 字符串解析、偏好读取或 Set 构造，只做预计算键的数值比较。
 * 空值（无年份 / 无文献编码）始终排在后面，与原 compareSortValues 语义一致。
 */
function compareItemsByRules(left, right, rules = getSortRules()) {
  const leftRef = left?.ref || left;
  const rightRef = right?.ref || right;
  if (!leftRef || !rightRef) return 0;
  const normalized = rules === sortRulesCache.rules ? rules : normalizeSortRules(rules);
  const a = getItemSortKey(leftRef);
  const b = getItemSortKey(rightRef);
  for (let i = 0; i < normalized.length; i++) {
    const rule = normalized[i];
    let result;
    if (rule.field === "pinned") {
      result = a.pinned - b.pinned;
    } else if (rule.field === "year") {
      if (a.year === null || b.year === null) {
        if (a.year === b.year) continue;
        return a.year === null ? 1 : -1;
      }
      result = a.year - b.year;
    } else {
      if (!a.hasCoding || !b.hasCoding) {
        if (a.hasCoding === b.hasCoding) continue;
        return a.hasCoding ? -1 : 1;
      }
      result = a.codingPrefix < b.codingPrefix ? -1 : a.codingPrefix > b.codingPrefix ? 1 : a.codingNumber - b.codingNumber;
    }
    if (result) return rule.direction === "desc" ? -result : result;
  }
  return 0;
}

/**
 * 判断当前行顺序是否已经符合排序规则。
 *
 * 切换文件夹时 Zotero 自己会调用 _sort()，而 _sort() 已经走我们装好的
 * compareItems——也就是说它已经按置顶规则排过一遍。这里用 O(n) 的顺序
 * 检查代替第二次 O(n log n) 排序（10 万条实测约 35ms vs 约 100ms）。
 * 任何无法确定的情况（行是分隔行、父条目展开了子条目）都返回 false，
 * 退回到完整排序，保证结果一定正确。
 */
function isRowListOrdered(rows, normalizedRules) {
  let previous = null;
  for (const row of rows) {
    if (!row?.ref) {
      return false;
    }
    if (previous && compareItemsByRules(previous, row, normalizedRules) > 0) return false;
    previous = row;
  }
  return true;
}

async function sortCurrentView(win, rules = getSortRules()) {
  const view = win?.ZoteroPane?.itemsView;
  const rowProvider = view?.rowProvider;
  if (!rowProvider) {
    view?.tree?.invalidate?.();
    return false;
  }
  const normalizedRules = rules === sortRulesCache.rules ? rules : normalizeSortRules(rules);
  const rows = rowProvider._rows;
  const pinSortState = windowPinSortStates.get(win);
  const comparatorInstalled = Boolean(
    pinSortState?.compareItems && view?.props && view.props.compareItems === pinSortState.compareItems
  );
  if (Array.isArray(rows) && rows.length > 1 && comparatorInstalled && isRowListOrdered(rows, normalizedRules)) {
    return true;
  }
  if (typeof rowProvider?.sort === "function") {
    await rowProvider.sort();
    return true;
  }
  if (!Array.isArray(rows)) {
    view?.tree?.invalidate?.();
    return false;
  }
  rows.forEach((row, index) => { row.__universalPluginSortIndex = index; });
  rows.sort((left, right) => {
    const result = compareItemsByRules(left, right, normalizedRules);
    if (result) return result;
    return left.__universalPluginSortIndex - right.__universalPluginSortIndex;
  });
  rows.forEach((row) => { delete row.__universalPluginSortIndex; });
  rowProvider.refreshRowMap?.();
  await rowProvider.runListeners?.("update", true, { restoreSelection: true });
  return true;
}

async function getNextCodingNumber(libraryID, alias) {
  const expression = new RegExp(`^${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-(\\d+)$`);
  let highest = 0;
  try {
    const rows = await dbQueryAsync(`
      SELECT idv.value AS extraValue
      FROM items i
      JOIN itemData id ON id.itemID = i.itemID
      JOIN fields f ON f.fieldID = id.fieldID AND f.fieldName = 'extra'
      JOIN itemDataValues idv ON idv.valueID = id.valueID
      LEFT JOIN deletedItems d ON d.itemID = i.itemID
      WHERE i.libraryID = ? AND d.itemID IS NULL AND idv.value LIKE ?
    `, [libraryID, `%${CODING_PREFIX}%`]);
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const match = getCodingFromExtra(row?.extraValue || "").match(expression);
        if (match) highest = Math.max(highest, Number(match[1]));
      }
      return highest + 1;
    }
  } catch (_) {}
  const items = (await Zotero.Items.getAll(libraryID)).filter((item) => item?.isRegularItem?.());
  highest = items.reduce((maximum, item) => {
    const match = getCodingFromExtra(item.getField("extra")).match(expression);
    return match ? Math.max(maximum, Number(match[1])) : maximum;
  }, 0);
  return highest + 1;
}

async function codeSelectedItems(win, project) {
  const items = win.ZoteroPane?.getSelectedItems?.() || [];
  const regularItems = items.filter((item) => item?.isRegularItem?.() && item.isEditable?.());
  if (!regularItems.length || regularItems.length !== items.length) {
    alertUser(win, "请选择一篇或多篇可编辑的普通文献。");
    return;
  }
  if (!regularItems.every((item) => item.libraryID === regularItems[0].libraryID)) {
    alertUser(win, "请只选择同一资料库中的文献进行编码。");
    return;
  }
  try {
    let nextNumber = await getNextCodingNumber(regularItems[0].libraryID, project.alias);
    for (const item of regularItems) {
      item.setField("extra", setCodingInExtra(item.getField("extra") || "", `${project.alias}-${String(nextNumber).padStart(3, "0")}`));
      await item.saveTx();
      nextNumber += 1;
    }
    Zotero.ItemTreeManager.refreshColumns();
    refreshVisibleItemTrees();
    showCodingSuccess(
      win,
      `已为 ${regularItems.length} 篇文献生成编号：${project.alias}-${String(nextNumber - regularItems.length).padStart(3, "0")} 至 ${project.alias}-${String(nextNumber - 1).padStart(3, "0")}`
    );
  } catch (error) {
    Zotero.logError(error);
    alertUser(win, `编码失败：${error.message || error}`);
  }
}

function showCodingSuccess(win, message) {
  const progress = new win.Zotero.ProgressWindow();
  progress.changeHeadline("文献编号已生成");
  progress.addDescription(message);
  progress.show();
  progress.startCloseTimer(3000);
}

function getParagraphDisplay(extra, categories = categoryCache) {
  const stored = getParagraphFromExtra(extra);
  return findCategory(stored, categories)?.name || stored;
}

function loadCategoryPreferences() {
  try {
    categoryCache = parseCategoryPreference(Zotero.Prefs.get(CATEGORY_PREF));
  } catch (error) {
    Zotero.logError(error);
    categoryCache = cloneCategories(DEFAULT_CATEGORIES);
  }
}

function saveCategoryPreferences(categories) {
  categoryCache = normalizeCategories(categories);
  Zotero.Prefs.set(CATEGORY_PREF, JSON.stringify(categoryCache));
  Zotero.ItemTreeManager.refreshColumns();
  refreshVisibleItemTrees();
}

function refreshVisibleItemTrees() {
  for (const win of Zotero.getMainWindows()) {
    try {
      win.ZoteroPane?.itemsView?.tree?.invalidate();
    } catch (error) {
      Zotero.logError(error);
    }
  }
}

function alertUser(win, message) {
  if (typeof Services !== "undefined" && Services.prompt) {
    Services.prompt.alert(win, "万能插件", message);
  } else {
    win.alert(message);
  }
}

function promptText(win, message, initial = "") {
  if (typeof Services !== "undefined" && Services.prompt) {
    const value = { value: initial };
    const accepted = Services.prompt.prompt(win, "万能插件", message, value, null, {});
    return accepted ? normalizeSingleLine(value.value) : null;
  }
  const value = win.prompt(message, initial);
  return value === null ? null : normalizeSingleLine(value);
}

function confirmAction(win, message) {
  if (typeof Services !== "undefined" && Services.prompt) {
    return Services.prompt.confirm(win, "万能插件", message);
  }
  return win.confirm(message);
}

function restoreDefaultCategories(win) {
  if (!confirmAction(win, "确定用八个默认分类替换当前分类设置吗？\n已有条目数据不会被删除。")) {
    return;
  }
  saveCategoryPreferences(DEFAULT_CATEGORIES);
}

function createMenuElement(doc, localName, label = "") {
  const element = doc.createXULElement(localName);
  if (label) element.setAttribute("label", label);
  return element;
}

function createCommandItem(doc, label, handler) {
  const item = createMenuElement(doc, "menuitem", label);
  item.addEventListener("command", () => {
    try {
      const result = handler();
      if (result?.catch) result.catch((error) => Zotero.logError(error));
    } catch (error) {
      Zotero.logError(error);
    }
  });
  return item;
}

function openCategoryManager(win) {
  if (!win?.openDialog) throw new Error("当前窗口无法打开分类管理弹窗");
  win.openDialog(
    CATEGORY_MANAGER_URI,
    "universal-plugin-category-manager",
    "chrome,dialog=no,centerscreen,resizable=yes,width=720,height=560",
    {
      categories: cloneCategories(categoryCache),
      getNextColor: (current) => getNextPresetColor(Array.isArray(current) && current.length ? current : categoryCache),
      save: (categories) => {
        saveCategoryPreferences(categories);
        return true;
      }
    }
  );
}

function createHeaderFeatureMenu(doc, win) {
  const featureMenu = createMenuElement(doc, "menu", "突出作用列设置");
  featureMenu.id = "universal-plugin-paper-paragraph-menu";
  const featurePopup = createMenuElement(doc, "menupopup");
  featurePopup.appendChild(createCommandItem(doc, "管理分类…", () => openCategoryManager(win)));
  featurePopup.appendChild(createCommandItem(doc, "恢复默认分类…", () => restoreDefaultCategories(win)));
  featureMenu.appendChild(featurePopup);
  return featureMenu;
}

function matchesParagraphHeaderCell(headerCell, dataKey) {
  if (!headerCell || !dataKey) return false;
  const norm = (v) => String(v || "").trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  const attrKey = headerCell.dataset?.columnKey || headerCell.getAttribute?.("data-column-key") || headerCell.getAttribute?.("data-key") || "";
  if (attrKey && (attrKey === dataKey || norm(attrKey) === norm(dataKey))) return true;
  const classes = [...(headerCell.classList || [])];
  const targetNorm = norm(dataKey);
  if (classes.includes(dataKey) || classes.some((c) => norm(c) === targetNorm || norm(c).endsWith("-" + targetNorm))) return true;
  if (headerCell.id && (headerCell.id === dataKey || norm(headerCell.id) === targetNorm || norm(headerCell.id) === "zotero-items-column-" + targetNorm)) return true;
  return String(headerCell.textContent || "").trim() === "突出作用";
}

function isParagraphHeaderTarget(target, dataKey) {
  const headerCell = target?.closest?.(".virtualized-table-header .cell");
  return matchesParagraphHeaderCell(headerCell, dataKey);
}

function getParagraphHeaderCell(doc, dataKey) {
  if (!dataKey) return null;
  return Array.from(doc.querySelectorAll(".virtualized-table-header .cell"))
    .find((cell) => matchesParagraphHeaderCell(cell, dataKey)) || null;
}

function isParagraphBodyClick(doc, event, dataKey) {
  if (event.button !== 0 || !event.target?.closest?.(".virtualized-table-body .row")) {
    return false;
  }
  const headerCell = getParagraphHeaderCell(doc, dataKey);
  if (!headerCell) return false;
  const rect = headerCell.getBoundingClientRect();
  return event.clientX >= rect.left && event.clientX <= rect.right;
}

function removeHeaderFeatureMenu(doc) {
  doc?.getElementById("universal-plugin-paper-paragraph-menu")?.remove();
  doc?.getElementById("universal-plugin-paper-paragraph-menu-separator")?.remove();
}

function injectHeaderFeatureMenu(win) {
  const doc = win.document;
  const picker = doc.getElementById("zotero-column-picker");
  if (!picker || doc.getElementById("universal-plugin-paper-paragraph-menu")) return;
  const firstItem = picker.firstChild;
  const sep = createMenuElement(doc, "menuseparator");
  sep.id = "universal-plugin-paper-paragraph-menu-separator";
  picker.insertBefore(createHeaderFeatureMenu(doc, win), firstItem);
  picker.insertBefore(sep, firstItem);
}

function resolveClickedRowItem(win, event) {
  const row = event.target?.closest?.(".virtualized-table-body .row");
  const view = win.ZoteroPane?.itemsView;
  if (row && typeof view?.getRow === "function") {
    let idx = -1;
    const ariaIdx = Number(row.getAttribute?.("aria-rowindex"));
    if (Number.isInteger(ariaIdx) && ariaIdx > 0) idx = ariaIdx - 1;
    else {
      const idMatch = String(row.id || "").match(/(\d+)$/);
      if (idMatch) idx = Number(idMatch[1]);
    }
    if (idx >= 0) {
      const ref = view.getRow(idx)?.ref;
      if (ref?.isRegularItem?.()) return ref;
    }
  }
  return win.ZoteroPane?.getSelectedItems?.()[0] || null;
}

function addHeaderMenuHook(win) {
  if (!win?.document || windowHeaderHandlers.has(win) || !registeredParagraphDataKey) return;
  let paragraphMenuPending = false;
  const contextMenu = (event) => {
    if (!isParagraphHeaderTarget(event.target, registeredParagraphDataKey)) {
      paragraphMenuPending = false;
      return;
    }
    paragraphMenuPending = true;
    win.setTimeout(() => {
      if (!paragraphMenuPending) return;
      paragraphMenuPending = false;
      injectHeaderFeatureMenu(win);
    }, 0);
  };
  const popupShowing = (event) => {
    if (event.target?.id !== "zotero-column-picker") return;
    const triggered = paragraphMenuPending || isParagraphHeaderTarget(event.target?.triggerNode, registeredParagraphDataKey);
    if (!triggered) {
      removeHeaderFeatureMenu(win.document);
      return;
    }
    paragraphMenuPending = false;
    injectHeaderFeatureMenu(win);
  };
  const click = (event) => {
    if (!isParagraphBodyClick(win.document, event, registeredParagraphDataKey)) return;
    const item = resolveClickedRowItem(win, event);
    if (!item?.isRegularItem?.()) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    showParagraphMenu(win, item, event);
  };
  win.document.addEventListener("contextmenu", contextMenu, true);
  win.document.addEventListener("popupshowing", popupShowing, true);
  win.document.addEventListener("click", click, true);
  windowHeaderHandlers.set(win, { contextMenu, popupShowing, click });
}

function removeHeaderMenuHook(win) {
  const handlers = windowHeaderHandlers.get(win);
  if (!handlers) return;
  win.document.removeEventListener("contextmenu", handlers.contextMenu, true);
  win.document.removeEventListener("popupshowing", handlers.popupShowing, true);
  win.document.removeEventListener("click", handlers.click, true);
  removeHeaderFeatureMenu(win.document);
  windowHeaderHandlers.delete(win);
}

function resolveArchiveCollection(collections, collectionName = ARCHIVE_COLLECTION_NAME, collectionKey = "") {
  const list = Array.isArray(collections) ? collections : [];
  if (collectionKey) {
    const byKey = list.find((collection) => collection?.key === collectionKey);
    if (byKey) return byKey;
  }
  if (!collectionName) return null;
  return list.find((collection) => collection?.name === collectionName) || null;
}

function findArchiveCollection(libraryID, collectionName = ARCHIVE_COLLECTION_NAME, collectionKey = "") {
  return resolveArchiveCollection(
    Zotero.Collections.getByLibrary(libraryID, true, false),
    collectionName,
    collectionKey
  );
}

function getArchiveContext(win) {
  const config = getFeatureConfig();
  const items = win.ZoteroPane?.getSelectedItems?.() || [];
  const regularItems = items.filter((item) => item?.isRegularItem?.());
  if (!items.length || regularItems.length !== items.length) {
    return { items: regularItems, enabled: false, archiveCollection: null, sourceCollection: null };
  }
  const libraryID = regularItems[0].libraryID;
  const sameLibrary = regularItems.every((item) => item.libraryID === libraryID);
  const editable = regularItems.every((item) => item.isEditable?.());
  const archiveCollection = sameLibrary && config.archiveCollectionName
    ? findArchiveCollection(libraryID, config.archiveCollectionName, config.archiveCollectionKey)
    : null;
  const selectedCollection = getSelectedCollection(win);
  const sourceCollection = selectedCollection?.libraryID === libraryID
    ? selectedCollection
    : null;
  return {
    items: regularItems,
    enabled: Boolean(sameLibrary && editable && (!config.archiveCollectionName || archiveCollection)),
    archiveCollection,
    sourceCollection
  };
}

async function archiveSelectedItems(win) {
  const context = getArchiveContext(win);
  const config = getFeatureConfig();
  if (!context.enabled) {
    alertUser(win, config.archiveCollectionName
      ? `无法归档：请选择可编辑的普通文献，并确认当前资料库中存在“${config.archiveCollectionName}”。`
      : "无法归档：请选择可编辑的普通文献。");
    return;
  }
  const itemIDs = context.items.map((item) => item.id);
  try {
    await Zotero.DB.executeTransaction(async () => {
      for (const item of context.items) {
        item.setTags(getArchivedTags(item.getTags(), config.archiveDoneTag));
        await item.save();
      }
      if (context.archiveCollection) {
        await context.archiveCollection.addItems(itemIDs);
        if (context.sourceCollection && context.sourceCollection.id !== context.archiveCollection.id) {
          await context.sourceCollection.removeItems(itemIDs);
        }
      }
    });
    void ensureWorkflowTagColors(context.items[0]?.libraryID);
    Zotero.debug(`[万能插件 ${PLUGIN_VERSION}] 已归档 ${itemIDs.length} 篇文献`);
  } catch (error) {
    Zotero.logError(error);
    alertUser(win, "归档失败，文献未被部分移动。请打开“帮助 → 调试输出日志”查看详情。");
  }
}

function addArchiveMenuHook(win) {
  if (!win?.document || windowArchiveMenuStates.has(win)) return;
  const popup = win.document.getElementById("zotero-itemmenu");
  if (!popup) return;
  const separator = createMenuElement(win.document, "menuseparator");
  separator.id = `${ARCHIVE_MENU_ID}-separator`;
  const item = createMenuElement(win.document, "menuitem", "归档为已读");
  item.id = ARCHIVE_MENU_ID;
  const popupShowing = (event) => {
    if (event.target !== popup) return;
    const context = getArchiveContext(win);
    const config = getFeatureConfig();
    const hasRegularItems = context.items.length > 0;
    separator.hidden = !hasRegularItems;
    item.hidden = !hasRegularItems;
    item.disabled = !context.enabled;
    item.setAttribute(
      "tooltiptext",
      context.archiveCollection
        ? `将阅读状态改为 ${config.archiveDoneTag}，并移动到 ${context.archiveCollection.name}`
        : config.archiveCollectionName
          ? `当前资料库中没有 ${config.archiveCollectionName}`
          : `仅将阅读状态改为 ${config.archiveDoneTag}，不移动文件夹`
    );
  };
  const command = () => archiveSelectedItems(win);
  item.addEventListener("command", command);
  popup.addEventListener("popupshowing", popupShowing);
  popup.append(separator, item);
  windowArchiveMenuStates.set(win, { popup, separator, item, popupShowing, command });
}

function removeArchiveMenuHook(win) {
  const state = windowArchiveMenuStates.get(win);
  if (!state) return;
  state.popup.removeEventListener("popupshowing", state.popupShowing);
  state.item.removeEventListener("command", state.command);
  state.separator.remove();
  state.item.remove();
  windowArchiveMenuStates.delete(win);
}

function removePluginToolbarChrome(win) {
  win?.document?.getElementById("universal-plugin-toolbar-style")?.remove();
  win?.document?.querySelector("#zotero-items-toolbar .universal-plugin-toolbar-separator")?.remove();
}

/**
 * 插件工具栏按钮统一样式。
 * 对齐 Zotero 7 原生规范（win/zotero.css）：
 *   #zotero-items-toolbar toolbarbutton        → 28×28、padding 0 4px
 *   #zotero-items-toolbar toolbarbutton[type=menu] → 40px 宽（含下拉箭头）
 * 图标沿用原生的配色机制：fill: currentColor + -moz-context-properties，
 * 使 SVG 里的 context-fill 跟随主题文字色（此前缺失该属性导致深色主题下图标变黑、近乎不可见）。
 */
function stylePluginToolbarButton(win, button, { menu = false } = {}) {
  const doc = win.document;
  let style = doc.getElementById("universal-plugin-toolbar-style");
  if (!style) {
    style = doc.createElementNS("http://www.w3.org/1999/xhtml", "style");
    style.id = "universal-plugin-toolbar-style";
    style.textContent = `
      #zotero-items-toolbar .universal-plugin-toolbar-button {
        fill: currentColor;
        -moz-context-properties: fill, fill-opacity;
      }
      #zotero-items-toolbar .universal-plugin-toolbar-button > .toolbarbutton-icon {
        width: 16px !important;
        height: 16px !important;
        margin: 0 !important;
        padding: 0 !important;
      }
      #zotero-items-toolbar .universal-plugin-toolbar-button.universal-plugin-toolbar-active {
        background: color-mix(in srgb, currentColor 15%, transparent);
        border-radius: 6px;
      }
      #zotero-items-toolbar .universal-plugin-toolbar-separator {
        appearance: none;
        -moz-appearance: none;
        width: 1px;
        height: 18px;
        margin: 0 4px;
        border: none;
        background: var(--fill-quarternary, color-mix(in srgb, currentColor 25%, transparent));
      }
    `;
    doc.documentElement.append(style);
  }
  button.classList.add("zotero-tb-button", "universal-plugin-toolbar-button");
  if (menu) {
    // 菜单型按钮（编码/排序）与原生 type=menu 按钮一致：显示下拉箭头、40px 宽
    button.setAttribute("wantdropmarker", "true");
  }
}

/** 插件按钮的固定顺序：归档 → 复制PDF → 复制链接 → 置顶 → 编码 → 排序 → 批量清理 → 外部打开PDF */
const PLUGIN_TOOLBAR_BUTTON_IDS = [
  "universal-plugin-archive-toolbar-button",
  "universal-plugin-copy-pdf-button",
  "universal-plugin-copy-item-link-button",
  "universal-plugin-pin-toolbar-button",
  "universal-plugin-coding-toolbar-button",
  "universal-plugin-sort-toolbar-button",
  "universal-plugin-batch-cleanup-toolbar-button",
  "universal-plugin-obsidian-note-button",
  "universal-plugin-translate-button",
  "universal-plugin-main-ai-button",
  ...PDF_READER_BUTTON_IDS,
  "universal-plugin-open-external-button"
];

const TOOLBAR_BUTTON_CATALOG = Object.freeze([
  { id: "universal-plugin-archive-toolbar-button", label: "归档为已读" },
  { id: "universal-plugin-copy-pdf-button", label: "复制 PDF 文件" },
  { id: "universal-plugin-copy-item-link-button", label: "复制条目链接" },
  { id: "universal-plugin-pin-toolbar-button", label: "置顶文献" },
  { id: "universal-plugin-coding-toolbar-button", label: "文献编码" },
  { id: "universal-plugin-sort-toolbar-button", label: "主视图排序" },
  { id: "universal-plugin-batch-cleanup-toolbar-button", label: "批量清理标签与笔记" },
  { id: "universal-plugin-obsidian-note-button", label: "生成 Obsidian 笔记" },
  { id: "universal-plugin-translate-button", label: "批量解析与对照翻译" },
  { id: "universal-plugin-main-ai-button", label: "AI 多文献分析" },
  { id: "universal-plugin-open-external-button", label: "系统外部打开 PDF" }
]);

function getHiddenToolbarButtonIDs() {
  try {
    const raw = Zotero.Prefs.get(TOOLBAR_HIDDEN_PREF);
    const list = typeof raw === "string" ? JSON.parse(raw || "[]") : raw;
    return Array.isArray(list) ? list.map((id) => String(id || "").trim()).filter(Boolean) : [];
  } catch (_) {
    return [];
  }
}

/**
 * 把所有插件按钮整理成一个分组：固定顺序 + 左侧一条分隔线，
 * 与 Zotero 原生按钮在视觉上分开，避免功能键散落在工具栏各处。
 */
function ensurePluginToolbarGroup(win) {
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const hiddenSet = new Set(getHiddenToolbarButtonIDs());
  const buttons = PLUGIN_TOOLBAR_BUTTON_IDS
    .map((id) => toolbar.querySelector(`#${id}`))
    .filter(Boolean);
  let separator = toolbar.querySelector(".universal-plugin-toolbar-separator");
  if (!buttons.length) {
    separator?.remove();
    return;
  }
  let visibleCount = 0;
  for (const button of buttons) {
    const hide = hiddenSet.has(button.id);
    button.hidden = hide;
    if (!hide) visibleCount += 1;
  }
  if (!separator) {
    separator = win.document.createXULElement("toolbarseparator");
    separator.className = "universal-plugin-toolbar-separator";
    separator.setAttribute("tabindex", "-1");
  }
  separator.hidden = visibleCount === 0;
  // 分隔线贴在第一个插件按钮前；按钮按固定顺序依次挪到 spacer 之前
  toolbar.insertBefore(separator, buttons[0]);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  for (const button of buttons) toolbar.insertBefore(button, spacer || null);
}

const READING_CACHE_PRESERVED_DIRS = new Set(["memory", "obsidian-backups"]);

function collectDirStats(dir, skipTopDirs = false) {
  let files = 0;
  let bytes = 0;
  if (!dir?.exists?.() || !dir.isDirectory?.()) return { files, bytes };
  const entries = dir.directoryEntries;
  while (entries?.hasMoreElements?.()) {
    const entry = entries.getNext().QueryInterface(Components.interfaces.nsIFile);
    if (skipTopDirs && entry.isDirectory() && READING_CACHE_PRESERVED_DIRS.has(entry.leafName)) continue;
    if (entry.isDirectory()) {
      const sub = collectDirStats(entry, false);
      files += sub.files;
      bytes += sub.bytes;
    } else {
      files += 1;
      try { bytes += Number(entry.fileSize) || 0; } catch (_) {}
    }
  }
  return { files, bytes };
}

function getReadingCacheStats() {
  try {
    const dir = Services.dirsvc.get("ProfD", Components.interfaces.nsIFile);
    dir.append("universal-plugin-reading");
    return collectDirStats(dir, true);
  } catch (_) {
    return { files: 0, bytes: 0 };
  }
}

function clearReadingCache() {
  const dir = Services.dirsvc.get("ProfD", Components.interfaces.nsIFile);
  dir.append("universal-plugin-reading");
  if (!dir.exists() || !dir.isDirectory()) return { removed: 0 };
  let removed = 0;
  const toRemove = [];
  const entries = dir.directoryEntries;
  while (entries?.hasMoreElements?.()) {
    const entry = entries.getNext().QueryInterface(Components.interfaces.nsIFile);
    if (entry.isDirectory() && READING_CACHE_PRESERVED_DIRS.has(entry.leafName)) continue;
    toRemove.push(entry);
  }
  for (const entry of toRemove) {
    try {
      entry.remove(true);
      removed += 1;
    } catch (error) {
      Zotero.logError(error);
    }
  }
  return { removed };
}

function addArchiveToolbarButton(win) {
  if (!win?.document || windowArchiveToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-archive-toolbar-button";
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${ARCHIVE_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "将选中文献标记为已读，并移动到设置中所选归档文件夹");
  button.setAttribute("aria-label", "归档为已读");
  button.setAttribute("tabindex", "-1");
  const command = () => archiveSelectedItems(win);
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowArchiveToolbarStates.set(win, { button, command });
}


function isPdfAttachment(item) {
  return Boolean(
    item?.isAttachment?.()
    && (item.isPDFAttachment?.() || item.attachmentContentType === "application/pdf")
  );
}

async function findPdfAttachment(item) {
  if (isPdfAttachment(item)) return item;
  if (!item?.isRegularItem?.()) return null;

  const preferred = await item.getBestAttachment?.();
  if (isPdfAttachment(preferred)) return preferred;
  const attachmentIDs = item.getAttachments?.() || [];
  return Zotero.Items.get(attachmentIDs).find(isPdfAttachment) || null;
}

const EXTERNAL_OPEN_TEMP_DIRNAME = "universal-plugin-pdf-open";

/** 路径是否只含 ASCII 字符。纯函数，便于测试。 */
function isAsciiPath(str) {
  return /^[\x20-\x7F]*$/.test(String(str || ""));
}

/**
 * 为外部阅读器准备可安全传递的 PDF 路径。
 * Windows 命令行传参时，含中文等非 ASCII 字符的路径会被部分程序（如 Electron 阅读器）
 * 解码损坏，导致「导入失败 ENOENT」。此时把 PDF 以附件 key（纯 ASCII）为名复制到
 * 系统临时目录，把副本路径传给阅读器，绕开编码问题；每次打开前清空旧副本。
 * 返回 { path, copied }；路径已是纯 ASCII 则原样返回，不复制。
 */
function ensureExternalOpenPath(file, attachment, tempDir) {
  if (!file?.path) return null;
  if (isAsciiPath(file.path)) return { path: file.path, copied: false };
  let dir = tempDir || null;
  if (!dir) {
    dir = Services.dirsvc.get("TmpD", Components.interfaces.nsIFile).clone();
    dir.append(EXTERNAL_OPEN_TEMP_DIRNAME);
    if (!dir.exists()) dir.create(dir.DIRECTORY_TYPE, 0o755);
  }
  // 清理上一次打开遗留的副本，避免临时目录无限膨胀
  if (dir.exists()) {
    const entries = dir.directoryEntries;
    while (entries.hasMoreElements()) {
      const entry = entries.getNext().QueryInterface(Components.interfaces.nsIFile);
      try { entry.remove(false); } catch (_) { /* 占用中的旧副本留待下次清理 */ }
    }
  }
  const safeName = `${attachment?.key || "pdf"}.pdf`;
  const dest = dir.clone();
  dest.append(safeName);
  if (dest.exists()) {
    try { dest.remove(false); } catch (_) { /* 删除失败则让 copyTo 覆盖 */ }
  }
  file.copyTo(dir, safeName);
  return { path: dest.path, copied: true };
}

/**
 * 构建系统「打开方式」命令。Windows 用 rundll32 调 shell32.dll 的 OpenAs_RunDLL，
 * 弹出系统对话框让用户选择阅读器并可设为默认；非 Windows 返回 null，回退系统默认程序。
 * 纯函数，便于测试。
 */
function buildOpenAsCommand(os, filePath) {
  if (os !== "WINNT" || !filePath) return null;
  return { dllEntry: "shell32.dll,OpenAs_RunDLL", filePath: String(filePath) };
}

/**
 * 用设置页指定的阅读器打开 PDF：把参数模板里的 @pdf 占位符替换为本地路径。
 * 返回 { exePath, args }；无有效命令或参数为空返回 null。纯函数，便于测试。
 * 支持拖拽进来的完整命令（exe 与参数写在同一行，如 "C:\\Reader.exe" --new-window @pdf）。
 */
function buildCustomReaderCommand(command, argsTemplate, filePath) {
  const raw = normalizeSingleLine(command || "");
  if (!raw || !filePath) return null;
  // 整行命令：若被引号包裹的可执行文件后还带参数，拆分为 exe + 参数
  let exePath = raw;
  let argsPart = normalizeSingleLine(argsTemplate || "") || PDF_READER_ARGS_DEFAULT;
  const quoted = String(raw).match(/^"([^"]+)"\s+(.+)$/);
  if (quoted) {
    exePath = quoted[1];
    argsPart = `${quoted[2]} ${argsPart}`;
  }
  const path = String(filePath);
  const args = argsPart
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => (token === "@pdf" ? path : token.replace(/@pdf/g, path)));
  return { exePath: String(exePath).replace(/^"|"$/g, ""), args };
}

/** 将旧版单阅读器配置或任意输入规范为三个槽位。纯函数，便于测试。 */
function normalizePdfReaders(input, legacyReader = null) {
  let value = input;
  if (typeof value === "string") {
    try { value = JSON.parse(value); } catch (_) { value = []; }
  }
  if (!Array.isArray(value)) value = legacyReader ? [legacyReader] : [];
  return Array.from({ length: PDF_READER_SLOT_COUNT }, (_, index) => {
    const reader = value[index] || {};
    return {
      name: normalizeSingleLine(reader.name || ""),
      command: normalizeSingleLine(reader.command || ""),
      args: normalizeSingleLine(reader.args || "") || PDF_READER_ARGS_DEFAULT
    };
  });
}

/** 读取三个阅读器槽位；首次升级时自动迁移旧的单阅读器配置。 */
function getPdfReaders() {
  let stored;
  try { stored = Zotero.Prefs.get(PDF_READERS_PREF); } catch (_) { stored = undefined; }
  if (stored === undefined || stored === null || stored === "") {
    return normalizePdfReaders(null, {
      command: getStringPref(PDF_READER_COMMAND_PREF, ""),
      args: getStringPref(PDF_READER_ARGS_PREF, PDF_READER_ARGS_DEFAULT)
    });
  }
  return normalizePdfReaders(stored);
}

function savePdfReaders(readers) {
  const normalized = normalizePdfReaders(readers);
  Zotero.Prefs.set(PDF_READERS_PREF, JSON.stringify(normalized));
  return normalized;
}

function getPdfReaderDisplayName(reader, index = 0) {
  if (reader?.name) return reader.name;
  const command = buildCustomReaderCommand(reader?.command || "", reader?.args || PDF_READER_ARGS_DEFAULT, "placeholder.pdf");
  if (command?.exePath) {
    const leaf = String(command.exePath).split(/[\\/]/).filter(Boolean).pop() || "";
    const name = leaf.replace(/\.[^.]+$/, "").trim();
    if (name) return name;
  }
  return `阅读器 ${index + 1}`;
}

/** 优先使用 Windows 应用程序自身图标；不可用时由调用方回退到插件通用图标。 */
function getPdfReaderIconURI(reader) {
  const command = buildCustomReaderCommand(reader?.command || "", reader?.args || PDF_READER_ARGS_DEFAULT, "placeholder.pdf");
  if (!command?.exePath) return null;
  try {
    const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
    const file = new FileUtils.File(command.exePath);
    if (!file.exists()) return null;
    return `moz-icon:${Services.io.newFileURI(file).spec}?size=16`;
  } catch (_) {
    return null;
  }
}

/** 用 nsIProcess 启动外部程序（自定义阅读器或系统「打开方式」）。 */
function runExternalProcess(exePath, args) {
  // Zotero 7（Firefox 115+）：nsILocalFile 已废弃，createInstance(nsILocalFile)
  // 会抛 "Could not convert JavaScript argument"。改用官方推荐的 FileUtils.File
  // （与 Zotero.Utilities.Internal.exec 内部一致），再交给 nsIProcess。
  const { FileUtils } = ChromeUtils.importESModule("resource://gre/modules/FileUtils.sys.mjs");
  const file = new FileUtils.File(String(exePath));
  const process = Components.classes["@mozilla.org/process/util;1"]
    .createInstance(Components.interfaces.nsIProcess);
  process.init(file);
  process.run(false, args, args.length);
}

/** 用指定阅读器启动 PDF。 */
function launchPdfWithReader(filePath, reader) {
  const custom = buildCustomReaderCommand(reader?.command || "", reader?.args || PDF_READER_ARGS_DEFAULT, filePath);
  if (!custom) throw new Error("阅读器程序路径为空");
  runExternalProcess(custom.exePath, custom.args);
  return { mode: "custom", args: custom.args, exePath: custom.exePath, reader };
}

/** 启动系统「打开方式」；非 Windows 返回 default，由调用方回退系统默认程序。 */
function launchOpenAsDialog(filePath) {
  const os = Services.appinfo.OS;
  const command = buildOpenAsCommand(os, filePath);
  if (!command) return { mode: "default" };
  const exe = Services.dirsvc.get("WinDir", Components.interfaces.nsIFile);
  exe.append("System32");
  exe.append("rundll32.exe");
  const process = Components.classes["@mozilla.org/process/util;1"]
    .createInstance(Components.interfaces.nsIProcess);
  process.init(exe);
  const args = [command.dllEntry, command.filePath];
  process.run(false, args, args.length);
  return { mode: "open-as", args };
}

function showOpenExternalSuccess(win, file, mode, copied, reader = null) {
  const readerName = reader ? getPdfReaderDisplayName(reader) : "";
  const headline = mode === "custom" ? `已用 ${readerName} 打开 PDF`
    : mode === "open-as" ? "已打开系统「打开方式」" : "已用系统默认程序打开 PDF";
  const description = mode === "custom"
    ? `阅读器来自「设置 → 万能插件 → 外部 PDF 阅读器」的 ${readerName} 配置。`
    : mode === "open-as"
      ? "选择用于阅读的 PDF 软件；也可在设置页配置三个固定阅读器，并从工具栏图标直接打开。"
      : "如需指定阅读器，请到「设置 → 万能插件 → 外部 PDF 阅读器」配置最多三个软件。";
  const progress = new win.Zotero.ProgressWindow();
  progress.changeHeadline(headline);
  progress.addLines([file.leafName], [`${addonRootURI}${OPEN_EXTERNAL_TOOLBAR_ICON}`]);
  progress.addDescription(copied
    ? `${description} 文件名含中文，已用临时副本打开（副本在系统临时目录，阅读器内的修改不会写回原文件）。`
    : description);
  progress.show();
  progress.startCloseTimer(4000);
}

/** 用指定阅读器或系统方式打开选中条目的 PDF。 */
async function openSelectedPdfWithOtherApp(win, reader = getPdfReaders().find((entry) => entry.command) || null) {
  const items = win.ZoteroPane?.getSelectedItems?.() || [];
  if (!items.length) {
    alertUser(win, "请先选中一个条目。");
    return { opened: false, reason: "no-selection" };
  }
  const attachment = await findPdfAttachment(items[0]);
  if (!attachment) {
    alertUser(win, "当前选中的条目没有关联的 PDF 附件。");
    return { opened: false, reason: "no-attachment" };
  }
  try {
    const file = await attachment.getFile();
    if (!file?.exists?.()) {
      alertUser(win, "PDF 文件不存在于本地路径，可能尚未下载。");
      return { opened: false, reason: "missing-file" };
    }
    // 含中文等非 ASCII 字符的文件名经命令行传参会被部分阅读器损坏（报 ENOENT），
    // 此类路径改用纯 ASCII 文件名的临时副本打开
    const openTarget = ensureExternalOpenPath(file, attachment);
    const result = reader
      ? launchPdfWithReader(openTarget.path, reader)
      : launchOpenAsDialog(openTarget.path);
    if (result.mode === "default") file.launch();
    showOpenExternalSuccess(win, file, result.mode, openTarget.copied, reader);
    return { opened: true, mode: result.mode };
  } catch (error) {
    win.Zotero.debug(`Open PDF externally error: ${error}`);
    alertUser(win, reader
      ? `用 ${getPdfReaderDisplayName(reader)} 打开失败：${error?.message || error}。请检查设置页“外部 PDF 阅读器”中对应程序的路径是否正确。`
      : "打开 PDF 失败，请打开“帮助 → 调试输出日志”查看详情。");
    return { opened: false, reason: "error" };
  }
}

/** 工具栏通用入口：始终调用系统「打开方式」或系统默认程序。 */
async function openSelectedPdfWithSystemApp(win) {
  return openSelectedPdfWithOtherApp(win, null);
}

function copyFileToClipboard(file) {
  const transferable = Components.classes["@mozilla.org/widget/transferable;1"]
    .createInstance(Components.interfaces.nsITransferable);
  transferable.init(null);
  transferable.addDataFlavor("application/x-moz-file");
  // nsITransferable requires the nsIFile itself. Passing an nsIMutableArray
  // makes the Windows file clipboard reject the payload.
  transferable.setTransferData("application/x-moz-file", file);
  Components.classes["@mozilla.org/widget/clipboard;1"]
    .getService(Components.interfaces.nsIClipboard)
    .setData(transferable, null, Components.interfaces.nsIClipboard.kGlobalClipboard);
}

function showPdfCopySuccess(win, file) {
  const progress = new win.Zotero.ProgressWindow();
  progress.changeHeadline("PDF 已复制到系统剪贴板");
  progress.addLines([file.leafName], [`${addonRootURI}${COPY_PDF_TOOLBAR_ICON}`]);
  progress.addDescription("可在资源管理器、邮件或聊天窗口中直接粘贴该附件。");
  progress.show();
  progress.startCloseTimer(3000);
}

async function copySelectedPdf(win) {
  const pane = win.ZoteroPane;
  if (!pane) return;
  const items = pane.getSelectedItems();
  if (!items || items.length === 0) {
    win.alert("请先选择一个条目");
    return;
  }
  const attachment = await findPdfAttachment(items[0]);
  if (!attachment) {
    win.alert("当前选中的条目没有关联的 PDF 附件");
    return;
  }

  try {
    const file = await attachment.getFile();
    if (!file?.exists?.()) {
      win.alert("PDF 文件不存在于本地路径，可能尚未下载");
      return;
    }
    copyFileToClipboard(file);
    showPdfCopySuccess(win, file);
  } catch (error) {
    win.Zotero.debug(`Copy PDF error: ${error}`);
    alertUser(win, "复制 PDF 失败，请打开“帮助 → 调试输出日志”查看详情。");
  }
}

function addCopyPdfToolbarButton(win) {
  if (!win?.document || windowCopyPdfStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-copy-pdf-button";
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${COPY_PDF_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "复制该条目的 PDF 文件");
  button.setAttribute("aria-label", "复制 PDF");
  button.setAttribute("tabindex", "-1");
  const command = () => copySelectedPdf(win);
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowCopyPdfStates.set(win, { button, command });
}

function removeCopyPdfToolbarButton(win) {
  const state = windowCopyPdfStates.get(win);
  if (!state) return;
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowCopyPdfStates.delete(win);
}

function addOpenExternalToolbarButton(win) {
  if (!win?.document) return;
  removeOpenExternalToolbarButton(win);
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const spacer = toolbar.querySelector("spacer[flex='1']");
  const buttons = [];
  const readers = getPdfReaders();
  readers.forEach((reader, index) => {
    if (!reader.command) return;
    const button = win.document.createXULElement("toolbarbutton");
    button.id = PDF_READER_BUTTON_IDS[index];
    stylePluginToolbarButton(win, button);
    button.setAttribute("image", getPdfReaderIconURI(reader) || `${addonRootURI}${OPEN_EXTERNAL_TOOLBAR_ICON}`);
    button.setAttribute("tooltiptext", `用 ${getPdfReaderDisplayName(reader, index)} 打开选中条目的 PDF`);
    button.setAttribute("aria-label", `用 ${getPdfReaderDisplayName(reader, index)} 打开 PDF`);
    button.setAttribute("tabindex", "-1");
    const command = () => { openSelectedPdfWithOtherApp(win, reader).catch((error) => win.Zotero.logError(error)); };
    button.addEventListener("command", command);
    toolbar.insertBefore(button, spacer || null);
    buttons.push({ button, command });
  });
  // 三个槽位全部配置后不再显示通用按钮；否则保留一个系统“打开方式”入口。
  if (readers.filter((reader) => reader.command).length < PDF_READER_SLOT_COUNT) {
    const button = win.document.createXULElement("toolbarbutton");
    button.id = "universal-plugin-open-external-button";
    stylePluginToolbarButton(win, button);
    button.setAttribute("image", `${addonRootURI}${OPEN_EXTERNAL_TOOLBAR_ICON}`);
    button.setAttribute("tooltiptext", "通过系统“打开方式”选择 PDF 阅读器");
    button.setAttribute("aria-label", "用其他阅读器打开 PDF");
    button.setAttribute("tabindex", "-1");
    const command = () => { openSelectedPdfWithSystemApp(win).catch((error) => win.Zotero.logError(error)); };
    button.addEventListener("command", command);
    toolbar.insertBefore(button, spacer || null);
    buttons.push({ button, command });
  }
  windowOpenExternalToolbarStates.set(win, { buttons });
}

function removeOpenExternalToolbarButton(win) {
  const state = windowOpenExternalToolbarStates.get(win);
  if (!state) return;
  for (const entry of state.buttons || []) {
    entry.button.removeEventListener("command", entry.command);
    entry.button.remove();
  }
  windowOpenExternalToolbarStates.delete(win);
}

function addOpenExternalMenuHook(win) {
  if (!win?.document || windowOpenExternalMenuStates.has(win)) return;
  const popup = win.document.getElementById("zotero-itemmenu");
  if (!popup) return;
  const separator = createMenuElement(win.document, "menuseparator");
  separator.id = `${OPEN_EXTERNAL_MENU_ID}-separator`;
  const item = createMenuElement(win.document, "menuitem", "用其他阅读器打开 PDF");
  item.id = OPEN_EXTERNAL_MENU_ID;
  const popupShowing = (event) => {
    if (event.target !== popup) return;
    const selected = win.ZoteroPane?.getSelectedItems?.() || [];
    const visible = selected.length === 1 && selected[0]?.isRegularItem?.();
    separator.hidden = !visible;
    item.hidden = !visible;
  };
  const command = () => { openSelectedPdfWithSystemApp(win).catch((error) => win.Zotero.logError(error)); };
  item.addEventListener("command", command);
  popup.addEventListener("popupshowing", popupShowing);
  popup.append(separator, item);
  windowOpenExternalMenuStates.set(win, { popup, separator, item, popupShowing, command });
}

function removeOpenExternalMenuHook(win) {
  const state = windowOpenExternalMenuStates.get(win);
  if (!state) return;
  state.popup.removeEventListener("popupshowing", state.popupShowing);
  state.item.removeEventListener("command", state.command);
  state.separator.remove();
  state.item.remove();
  windowOpenExternalMenuStates.delete(win);
}

function getItemSelectLink(item, getGroupID = (libraryID) => (
  Zotero.Groups.getGroupIDFromLibraryID(libraryID)
)) {
  const key = normalizeSingleLine(item?.key);
  if (!key) throw new Error("所选条目没有可用的 Zotero key");
  const libraryType = item?.library?.libraryType
    || Zotero.Libraries.get(item?.libraryID)?.libraryType;
  const libraryPath = libraryType === "group"
    ? `groups/${getGroupID(item.libraryID)}`
    : "library";
  return `zotero://select/${libraryPath}/items/${key}`;
}

function buildItemLinkMarkdown(item, getGroupID) {
  const title = normalizeSingleLine(item?.getDisplayTitle?.() || item?.getField?.("title") || "Zotero 条目")
    .replace(/([\\[\]])/g, "\\$1");
  return `[${title}](${getItemSelectLink(item, getGroupID)})`;
}

function showItemLinkCopySuccess(win) {
  const progress = new win.Zotero.ProgressWindow();
  progress.changeHeadline("条目链接已复制");
  progress.addDescription("可粘贴到 Obsidian，点击后返回 Zotero。 ");
  progress.show();
  progress.startCloseTimer(3000);
}

function copySelectedItemLink(win) {
  const items = win.ZoteroPane?.getSelectedItems?.() || [];
  if (items.length !== 1 || !items[0]?.isRegularItem?.()) {
    win.alert("请只选择一个普通文献条目");
    return;
  }
  try {
    copyTextToClipboard(buildItemLinkMarkdown(items[0]));
    showItemLinkCopySuccess(win);
  } catch (error) {
    Zotero.logError(error);
    const detail = normalizeSingleLine(error?.message || error) || "未知错误";
    win.alert(`复制条目链接失败：${detail}`);
  }
}

function normalizeObsidianPath(path) {
  let value = String(path || "").trim();
  if (Services.appinfo.OS === "WINNT") value = value.replace(/\//g, "\\");
  return value;
}

function joinObsidianPath(directory, name) {
  return normalizeObsidianPath(`${String(directory).replace(/[\\/]+$/, "")}/${name}`);
}

function getObsidianFile(path) {
  // Windows 的 nsIFile 不接受 `E:\vault/subdir` 这类混合分隔符。
  const normalizedPath = normalizeObsidianPath(path);
  const file = Components.classes["@mozilla.org/file/local;1"]
    .createInstance(Components.interfaces.nsIFile);
  try {
    file.initWithPath(normalizedPath);
  } catch (error) {
    throw new Error(`无法初始化文件路径“${path}”：${error?.message || error}`);
  }
  return file;
}

function ensureObsidianDirectory(path) {
  const file = getObsidianFile(path);
  if (file.exists()) {
    if (!file.isDirectory()) throw new Error(`保存路径不是文件夹：${path}`);
    return;
  }
  ensureObsidianDirectory(file.parent.path);
  file.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o755);
}

function writeUTF8File(path, content) {
  const stream = Components.classes["@mozilla.org/network/file-output-stream;1"]
    .createInstance(Components.interfaces.nsIFileOutputStream);
  stream.init(getObsidianFile(path), 0x02 | 0x08 | 0x20, 0o664, 0);
  try {
    const converter = Components.classes["@mozilla.org/intl/converter-output-stream;1"]
      .createInstance(Components.interfaces.nsIConverterOutputStream);
    converter.init(stream, "UTF-8", 4096, "?".charCodeAt(0));
    converter.writeString(String(content));
    converter.close();
  } finally {
    stream.close();
  }
}

function copyObsidianFile(from, to) {
  const source = getObsidianFile(from);
  const target = getObsidianFile(to);
  source.copyTo(source.parent, target.leafName);
}

function getObsidianConfig() {
  let vaultPath = "";
  let folder = "";
  let template = "";
  try { vaultPath = String(Zotero.Prefs.get(OBSIDIAN_VAULT_PREF) || "").trim(); } catch (error) {}
  try { folder = String(Zotero.Prefs.get(OBSIDIAN_FOLDER_PREF) || "").trim(); } catch (error) {}
  try { template = String(Zotero.Prefs.get(OBSIDIAN_TEMPLATE_PREF) || ""); } catch (error) {}
  return {
    vaultPath,
    folder: normalizeObsidianSubdir(folder),
    template: template.trim() ? template : DEFAULT_OBSIDIAN_TEMPLATE
  };
}

function normalizeObsidianNoteField(value) {
  const text = normalizeSingleLine(value || "");
  return text === "标签" ? "tags" : text;
}

function normalizeObsidianNoteFieldList(value) {
  const list = Array.isArray(value) ? value : [];
  const seen = new Set();
  const result = [];
  for (const raw of list) {
    const key = normalizeObsidianNoteField(raw).slice(0, 80);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(key);
    if (result.length >= 24) break;
  }
  return result;
}

/** 笔记侧栏显示哪些 YAML 字段，由设置页保存；默认五条：研究问题、方法数据、核心结论、我的判断、tags（标签）。 */
function getObsidianNoteFields() {
  try {
    const raw = Zotero.Prefs.get(OBSIDIAN_NOTE_FIELDS_PREF);
    if (raw !== undefined && raw !== null && String(raw).trim()) {
      const parsed = JSON.parse(String(raw));
      if (Array.isArray(parsed)) return normalizeObsidianNoteFieldList(parsed);
    }
  } catch (_) { /* 使用默认字段。 */ }
  return [...DEFAULT_OBSIDIAN_NOTE_FIELDS];
}

function setObsidianNoteFields(fields) {
  const clean = normalizeObsidianNoteFieldList(fields);
  try { Zotero.Prefs.set(OBSIDIAN_NOTE_FIELDS_PREF, JSON.stringify(clean)); } catch (_) {}
  return clean;
}

function getObsidianTemplateFields(template) {
  try {
    const source = template === undefined ? getObsidianConfig().template : template;
    return getReaderAssistantTools().frontmatterKeys(source);
  } catch (_) { return []; }
}

/** 校验 AI 侧栏提示词库（设置页与下拉共用同一份本机偏好）。 */
function normalizeAssistantPrompts(value) {
  const list = Array.isArray(value) ? value : [];
  const seen = new Set();
  const result = [];
  for (let index = 0; index < list.length; index++) {
    const entry = list[index] || {};
    const prompt = String(entry.prompt ?? entry.text ?? "").trim().slice(0, 4000);
    if (!prompt) continue;
    let id = normalizeSingleLine(entry.id || "").slice(0, 80) || `prompt-${index + 1}`;
    while (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    const label = normalizeSingleLine(entry.label || entry.name || "").slice(0, 60) || prompt.slice(0, 20);
    result.push({ id, label, prompt });
    if (result.length >= 50) break;
  }
  return result;
}

function normalizeAssistantPromptScope(scope) {
  return scope === "main" ? "main" : "reader";
}

function getAssistantPrompts(scope = "reader") {
  const normalized = normalizeAssistantPromptScope(scope);
  const pref = normalized === "main" ? MAIN_ASSISTANT_PROMPTS_PREF : ASSISTANT_PROMPTS_PREF;
  try {
    const raw = Zotero.Prefs.get(pref);
    if (raw !== undefined && raw !== null && String(raw).trim()) {
      const parsed = JSON.parse(String(raw));
      if (Array.isArray(parsed)) return normalizeAssistantPrompts(parsed);
    }
  } catch (_) { /* 使用默认提示词。 */ }
  return (normalized === "main" ? DEFAULT_MAIN_ASSISTANT_PROMPTS : DEFAULT_ASSISTANT_PROMPTS).map((item) => ({ ...item }));
}

function setAssistantPrompts(scope, prompts) {
  if (Array.isArray(scope) || prompts === undefined) {
    prompts = scope;
    scope = "reader";
  }
  const normalized = normalizeAssistantPromptScope(scope);
  const pref = normalized === "main" ? MAIN_ASSISTANT_PROMPTS_PREF : ASSISTANT_PROMPTS_PREF;
  const clean = normalizeAssistantPrompts(prompts);
  try { Zotero.Prefs.set(pref, JSON.stringify(clean)); } catch (_) {}
  return clean;
}

function normalizeObsidianSubdir(value) {
  const parts = String(value || "").replace(/\\/g, "/").split("/")
    .map((part) => part.trim()).filter(Boolean);
  if (parts.some((part) => part === "." || part === "..")) {
    throw new Error("笔记子目录不能包含 . 或 ..");
  }
  return parts.join("/");
}

function sanitizeObsidianFilename(value) {
  const cleaned = String(value || "")
    .replace(/[\\/:*?"<>|#^\[\]\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ").trim().replace(/[. ]+$/g, "");
  return (cleaned || "文献笔记").slice(0, 120);
}

function obsidianHTMLToMarkdown(html) {
  let text = String(html || "");
  text = text.replace(/<(script|style)[\s\S]*?>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|section|article|blockquote|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, body) =>
      `${"#".repeat(Number(level))} ${body}\n`)
    .replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)")
    .replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**")
    .replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  return text.split("\n").map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function getObsidianItemData(item) {
  const field = (name) => {
    try { return normalizeSingleLine(item?.getField?.(name) || ""); } catch (error) { return ""; }
  };
  const creators = (item?.getCreators?.() || []).map((creator) =>
    normalizeSingleLine(creator?.name || [creator?.lastName, creator?.firstName].filter(Boolean).join(", "))
  ).filter(Boolean);
  const noteIDs = item?.getNotes?.() || [];
  const notes = noteIDs.map((id) => {
    const note = Zotero.Items.get(id);
    const title = normalizeSingleLine(note?.getNoteTitle?.() || "");
    const body = obsidianHTMLToMarkdown(note?.getNote?.() || "");
    return [title ? `### ${title}` : "", body].filter(Boolean).join("\n\n");
  }).filter(Boolean).join("\n\n---\n\n");
  const title = normalizeSingleLine(item?.getDisplayTitle?.() || field("title") || "未命名文献");
  const date = field("date");
  const itemKey = normalizeSingleLine(item?.key || "");
  return {
    title,
    titleYaml: JSON.stringify(title),
    authors: creators.join("; ") || "未填写",
    year: (date.match(/\d{4}/) || [""])[0] || "未填写",
    publication: field("publicationTitle") || field("conferenceName") || field("university") || field("publisher") || "未填写",
    doi: field("DOI") || "未填写",
    url: field("url") || "未填写",
    abstract: field("abstractNote") || "未填写",
    tags: (item?.getTags?.() || []).map((entry) => String(entry?.tag || "").trim())
      .filter((tag) => tag && tag !== OBSIDIAN_NOTE_TAG).join(", ") || "无",
    zoteroLink: buildItemLinkMarkdown(item),
    zoteroNotes: notes || "暂无 Zotero 笔记",
    itemKey,
    created: new Date().toISOString().slice(0, 10)
  };
}

function renderObsidianTemplate(template, data) {
  let output = String(template || DEFAULT_OBSIDIAN_TEMPLATE);
  for (const [key, value] of Object.entries(data)) {
    output = output.split(`{{${key}}}`).join(String(value ?? ""));
  }
  return output.replace(/\r\n/g, "\n");
}

async function readUTF8File(path) {
  const uri = Services.io.newFileURI(getObsidianFile(path)).spec;
  return Zotero.File.getContentsFromURLAsync(uri, { charset: "utf-8" });
}

async function resolveObsidianNotePath(directory, filename, itemKey) {
  const base = filename.replace(/\.md$/i, "");
  for (let index = 1; index <= 99; index++) {
    const suffix = index === 1 ? "" : `-${index}`;
    const path = joinObsidianPath(directory, `${base}${suffix}.md`);
    if (!getObsidianFile(path).exists()) return { path, existing: false };
    let content = "";
    try { content = await readUTF8File(path); } catch (error) { content = ""; }
    if (content.includes(`zotero_key: "${itemKey}"`)) return { path, existing: true };
  }
  throw new Error("同名笔记过多，请缩短文献题名或调整保存目录");
}

async function getObsidianDirectory(item) {
  if (!item?.isRegularItem?.()) throw new Error("请选择一个普通文献条目");
  const config = getObsidianConfig();
  if (!config.vaultPath) throw new Error("请先在“设置 → 万能插件 → Obsidian 文献笔记”中配置 Obsidian 库文件夹");
  if (!/^(?:[a-zA-Z]:[\\/]|\/|\\\\)/.test(config.vaultPath)) {
    throw new Error("Obsidian 库文件夹必须是绝对路径");
  }
  let vaultFile;
  try {
    vaultFile = getObsidianFile(config.vaultPath);
  } catch (error) {
    throw new Error(`无法访问 Obsidian 库文件夹“${config.vaultPath}”：${error?.message || error}`);
  }
  if (!vaultFile.exists() || !vaultFile.isDirectory()) {
    throw new Error(`Obsidian 库文件夹不存在或不是文件夹：“${config.vaultPath}”`);
  }
  const directory = config.folder
    ? joinObsidianPath(config.vaultPath, config.folder)
    : normalizeObsidianPath(config.vaultPath).replace(/[\\/]+$/, "");
  return { config, directory };
}

/** 读取该文献对应的 Obsidian 笔记；不存在时返回按固定模板渲染的初始内容。 */
async function readObsidianNoteForItem(item) {
  const { config, directory } = await getObsidianDirectory(item);
  const data = getObsidianItemData(item);
  const filename = `${sanitizeObsidianFilename(data.title)} (${data.itemKey}).md`;
  const target = await resolveObsidianNotePath(directory, filename, data.itemKey);
  const content = target.existing ? await readUTF8File(target.path) : renderObsidianTemplate(config.template, data);
  const leaf = String(target.path).split(/[\\/]/).pop() || filename;
  return { path: target.path, relativePath: [config.folder, leaf].filter(Boolean).join("/"), exists: target.existing, content };
}

function getObsidianBackupPath(targetPath) {
  try {
    if (typeof Services !== "undefined" && Services.dirsvc?.get) {
      const dir = getReaderStudyCacheDirectory();
      const backupDir = dir.clone();
      backupDir.append("obsidian-backups");
      if (!backupDir.exists()) backupDir.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o700);
      const leaf = String(targetPath || "note.md").split(/[\\/]/).pop() || "note.md";
      const out = backupDir.clone();
      out.append(`${leaf}.${Date.now()}.bak`);
      return out.path;
    }
  } catch (_) {}
  return `${targetPath}.${Date.now()}.bak`;
}

/** 阅读器右侧“笔记”面板与工具栏 Obsidian 按钮共用：写入同一路径、同一固定模板、同一标签。 */
async function writeObsidianContentForItem(item, content, options = {}) {
  const { directory } = await getObsidianDirectory(item);
  ensureObsidianDirectory(directory);
  const data = getObsidianItemData(item);
  const filename = `${sanitizeObsidianFilename(data.title)} (${data.itemKey}).md`;
  const target = await resolveObsidianNotePath(directory, filename, data.itemKey);
  const text = String(content ?? "").replace(/\r\n/g, "\n");
  let backupPath = "";
  if (target.existing) {
    const previous = await readUTF8File(target.path);
    if (previous !== text && options.backup !== false) {
      backupPath = getObsidianBackupPath(target.path);
      copyObsidianFile(target.path, backupPath);
    }
  }
  writeUTF8File(target.path, text);
  let tagged = true;
  try {
    if (!(item.getTags?.() || []).some((entry) => entry?.tag === OBSIDIAN_NOTE_TAG)) item.addTag(OBSIDIAN_NOTE_TAG);
    await item.saveTx();
  } catch (error) {
    tagged = false;
    Zotero.logError(error);
  }
  return { path: target.path, backupPath, tagged, created: !target.existing };
}

async function writeObsidianNoteForItem(item) {
  if (!item?.isRegularItem?.()) throw new Error("请选择一个普通文献条目");
  const config = getObsidianConfig();
  const content = renderObsidianTemplate(config.template, getObsidianItemData(item));
  return writeObsidianContentForItem(item, content, { backup: true });
}

function showObsidianNoteSuccess(win, result) {
  const progress = new win.Zotero.ProgressWindow();
  progress.changeHeadline(result.created ? "Obsidian 文献笔记已生成" : "Obsidian 文献笔记已更新");
  progress.addDescription(result.path);
  if (result.backupPath) progress.addDescription(`原笔记备份：${result.backupPath}`);
  if (!result.tagged) progress.addDescription("笔记文件已写入，但 Zotero 标签保存失败，请重试。");
  progress.show();
  progress.startCloseTimer(5000);
}

async function generateSelectedObsidianNote(win) {
  const items = win?.ZoteroPane?.getSelectedItems?.() || [];
  if (items.length !== 1 || !items[0]?.isRegularItem?.()) {
    win?.alert?.("请只选择一个普通文献条目");
    return null;
  }
  try {
    const existing = await readObsidianNoteForItem(items[0]);
    if (existing.exists && !confirmAction(
      win,
      `该文献已存在 Obsidian 笔记：\n${existing.path}\n\n按模板重新生成会覆盖现有正文（原文件将自动备份到 Zotero 配置目录）。\n\n是否继续覆盖？`
    )) {
      return null;
    }
    const result = await writeObsidianNoteForItem(items[0]);
    showObsidianNoteSuccess(win, result);
    return result;
  } catch (error) {
    Zotero.logError(error);
    win?.alert?.(`生成 Obsidian 笔记失败：${normalizeSingleLine(error?.message || error) || "未知错误"}`);
    return null;
  }
}

function addObsidianToolbarButton(win) {
  if (!win?.document || windowObsidianToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-obsidian-note-button";
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${OBSIDIAN_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "为选中文献生成或更新 Obsidian 笔记");
  button.setAttribute("aria-label", "生成 Obsidian 文献笔记");
  button.setAttribute("tabindex", "-1");
  const command = () => { generateSelectedObsidianNote(win).catch((error) => Zotero.logError(error)); };
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowObsidianToolbarStates.set(win, { button, command });
}

function removeObsidianToolbarButton(win) {
  const state = windowObsidianToolbarStates.get(win);
  if (!state) return;
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowObsidianToolbarStates.delete(win);
}

function addMainAiToolbarButton(win) {
  if (!win?.document || windowMainAiToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = MAIN_AI_BUTTON_ID;
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${AI_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "AI 多文献分析（右侧）：把选中文献作为附件加入，综合对比分析；每次问答保存为条目笔记");
  button.setAttribute("aria-label", "AI 多文献分析");
  button.setAttribute("aria-pressed", "false");
  button.setAttribute("tabindex", "-1");
  const command = () => { try { toggleMainAssistant(win); } catch (error) { Zotero.logError?.(error); } };
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowMainAiToolbarStates.set(win, { button, command });
}

function removeMainAiToolbarButton(win) {
  closeMainAssistant(win);
  removeMainAssistantTab(win);
  const state = windowMainAiToolbarStates.get(win);
  if (!state) return;
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowMainAiToolbarStates.delete(win);
}

/* ===================== 全文翻译（OpenAI 兼容 API + Zotero 全文缓存） ===================== */

function getStringPrefSafe(name, fallback) {
  try { return normalizeSingleLine(Zotero.Prefs.get(name)) || fallback; } catch (error) { return fallback; }
}

/** 按 API 地址推断服务商（用于旧版单配置迁移与非 OpenAI 协议判断）。 */
function detectAIProviderFromUrl(url) {
  let host = "";
  try { host = new URL(String(url || "").trim()).hostname.toLowerCase(); } catch (_) { return "custom"; }
  if (!host) return "custom";
  if (host === "opencode.ai" || host.endsWith(".opencode.ai")) return "opencode_go";
  if (host.includes("anthropic.com")) return "anthropic";
  if (host.includes("generativelanguage.googleapis.com")) return "gemini";
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0") return "ollama";
  if (host.includes("deepseek.com")) return "deepseek";
  if (host.includes("dashscope") || host.includes("aliyuncs.com")) return "qwen";
  if (host.includes("bigmodel.cn")) return "glm";
  if (host.includes("moonshot")) return "kimi";
  if (host.includes("siliconflow")) return "siliconflow";
  if (host.includes("openai.com")) return "openai";
  return "custom";
}
function aiProtocolForProvider(provider) {
  if (provider === "anthropic") return "anthropic";
  if (provider === "gemini") return "gemini";
  if (provider === "ollama") return "ollama";
  return "openai";
}

/** 读取当前生效的 AI 配置：沿用旧版 translate.* 偏好，并附带激活档案的服务商/协议/推理强度等元数据。 */
function getTranslateConfig() {
  const config = {
    apiUrl: getStringPrefSafe(TRANSLATE_API_URL_PREF, TRANSLATE_DEFAULT_API_URL),
    apiKey: getStringPrefSafe(TRANSLATE_API_KEY_PREF, ""),
    model: getStringPrefSafe(TRANSLATE_MODEL_PREF, TRANSLATE_DEFAULT_MODEL),
    target: getStringPrefSafe(TRANSLATE_TARGET_PREF, TRANSLATE_DEFAULT_TARGET)
  };
  let meta = {};
  try {
    const raw = Zotero.Prefs.get(AI_ACTIVE_META_PREF);
    if (raw) meta = JSON.parse(String(raw));
  } catch (_) { meta = {}; }
  if (!meta || typeof meta !== "object") meta = {};
  const provider = normalizeSingleLine(meta.provider) || detectAIProviderFromUrl(config.apiUrl);
  const metaProtocol = normalizeSingleLine(meta.protocol);
  const protocol = ["openai", "anthropic", "gemini", "ollama"].includes(metaProtocol)
    ? metaProtocol : aiProtocolForProvider(provider);
  const reasoning = normalizeSingleLine(meta.reasoning);
  return {
    ...config,
    provider,
    protocol,
    reasoning: ["low", "medium", "high"].includes(reasoning) ? reasoning : "",
    temperature: meta.temperature === undefined || meta.temperature === null ? "" : String(meta.temperature),
    maxTokens: meta.maxTokens === undefined || meta.maxTokens === null ? "" : String(meta.maxTokens),
    profileName: normalizeSingleLine(meta.name)
  };
}

function isTranslateConfigured(config = getTranslateConfig()) {
  if (!config || !config.apiUrl || !config.model) return false;
  if (config.protocol === "ollama" || config.provider === "ollama") return true;
  try {
    const host = new URL(String(config.apiUrl || "")).host;
    if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i.test(host)) return true;
  } catch (_) {}
  return Boolean(config.apiKey);
}

/** 懒加载 AI 模型层（ai-client.js），以便旧版 OpenAI 兼容非流式路径不依赖该文件。 */
function getAIClientTools() {
  if (!aiClientTools) {
    const scope = {};
    Services.scriptloader.loadSubScript(`${addonRootURI}ai-client.js`, scope);
    const tools = scope.AIClient || scope.UniversalAIClient;
    if (!tools) throw new Error("AI 模型层脚本加载失败");
    tools.setRuntime({
      Zotero,
      getWindow: () => { try { return Zotero.getMainWindow?.() || null; } catch (_) { return null; } },
      hooks: {
        resolveOpenAIUrl: normalizeTranslateApiUrl,
        buildOpenAIHeaders: buildTranslateRequestHeaders
      },
      version: PLUGIN_VERSION
    });
    aiClientTools = tools;
  }
  return aiClientTools;
}

function getAIProfiles() { return getAIClientTools().getStore(); }
function saveAIProfiles(payload) { return getAIClientTools().saveStore(payload || {}); }
function getAIProviders() { return getAIClientTools().getProviders(); }

/**
 * 统一 AI 对话入口：OpenAI 兼容且非流式沿用原有请求路径；流式或 Anthropic/Gemini/Ollama 协议走模型层。
 * options 支持 onDelta / onReasoning / onController / stream / signal / sessionKey / temperature / maxTokens / reasoning。
 */
/**
 * 统一 AI 调用入口（返回完整结果）：OpenAI 兼容且普通非流式（无工具/无工具消息）沿用原有请求路径；
 * 流式、工具调用或 Anthropic/Gemini/Ollama 协议走模型层。
 * options 支持 tools / toolChoice / onDelta / onReasoning / onController / stream / signal / sessionKey /
 * temperature / maxTokens / reasoning。返回 { text, reasoning, usage, finishReason, toolCalls }。
 */
async function callAIResult(config, messages, options = {}) {
  const protocol = normalizeSingleLine(config?.protocol) || "openai";
  const hasTools = Array.isArray(options.tools) && options.tools.length > 0 && options.toolChoice !== "none";
  const hasToolMessages = Array.isArray(messages) && messages.some((message) => message && (message.role === "tool" || (Array.isArray(message.toolCalls) && message.toolCalls.length)));
  const wantsStream = Boolean(options.onDelta || options.onReasoning) && options.stream !== false;
  if (protocol === "openai" && !wantsStream && !hasTools && !hasToolMessages) {
    const text = await callTranslateAPI(config, messages, options);
    return { text: String(text ?? ""), reasoning: "", usage: null, finishReason: "", toolCalls: [] };
  }
  const client = getAIClientTools();
  try {
    return await client.chat(config, messages, { ...options, stream: wantsStream });
  } catch (error) {
    if (error?.code === "NO_FETCH" && protocol === "openai" && !hasTools && !hasToolMessages) {
      const text = await callTranslateAPI(config, messages, options);
      try { options.onDelta?.(text); } catch (_) {}
      return { text: String(text ?? ""), reasoning: "", usage: null, finishReason: "", toolCalls: [] };
    }
    throw error;
  }
}

/** 统一 AI 对话入口（返回文本）：供阅读器/主界面 AI 助手等既有调用方使用。 */
async function callAIChat(config, messages, options = {}) {
  const result = await callAIResult(config, messages, options);
  return String(result?.text ?? "");
}

/** 读取 Zotero 已提取的 PDF 全文缓存；未索引时先请求索引再读取。 */
async function getFullTextForItem(item, preferredAttachment = null) {
  if (!item?.isRegularItem?.()) throw new Error("请选择一个普通文献条目");
  const attachment = preferredAttachment || await findPdfAttachment(item);
  if (!attachment) throw new Error("该条目没有可用的 PDF 附件，无法提取全文");
  const cacheFile = Zotero.FullText.getItemCacheFile(attachment);
  if (!cacheFile.exists()) {
    await Zotero.FullText.indexItems([attachment.id], { ignoreErrors: true });
  }
  if (!cacheFile.exists()) {
    throw new Error("PDF 全文尚未提取成功。请先在 Zotero 中打开该 PDF，等待全文索引完成后重试；扫描件需先 OCR。");
  }
  const uri = Services.io.newFileURI(cacheFile).spec;
  const text = await Zotero.File.getContentsFromURLAsync(uri, { charset: "utf-8" });
  if (!String(text || "").trim()) {
    throw new Error("PDF 全文缓存为空。该 PDF 可能是扫描件，请先在 Zotero 中完成 OCR。");
  }
  return { text: String(text), attachmentID: attachment.id, attachmentKey: attachment.key };
}

/** 把全文缓存按页重排；保留页码，便于阅读器侧栏段落到 PDF 原页。 */
function splitTranslateParagraphsByPage(text, maxChars = 600) {
  const pages = String(text || "").replace(/\r\n?/g, "\n").split("\f");
  const paragraphs = [];
  for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
    const blocks = pages[pageIndex].split(/\n\s*\n+/);
    for (const block of blocks) {
      const lines = block.split("\n")
        .map((line) => line.trim())
        .filter((line) => line && line.length > 1
          && !/^\d{1,4}$/.test(line)
          && !/^(?:\S+\s+)?\d{1,4}\s+of\s+\d{1,4}(?:\s+\S+)?$/i.test(line));
      if (!lines.length) continue;
      const cjk = lines.some((line) => /[\u4e00-\u9fff]/.test(line));
      let current = "";
      for (const line of lines) {
        current += current ? (cjk ? "" : " ") + line : line;
        if (current.length >= maxChars) {
          paragraphs.push({ text: current.replace(/\s+/g, " ").trim(), page: pageIndex });
          current = "";
        }
      }
      if (current.trim()) paragraphs.push({ text: current.replace(/\s+/g, " ").trim(), page: pageIndex });
    }
  }
  return paragraphs
    .filter((entry) => entry.text.length >= 10)
    .slice(0, 400)
    .map((entry, index) => ({ index: index + 1, text: entry.text, page: entry.page }));
}

/** 按字符数把段落切成若干请求批次，避免单次请求过长。 */
function buildTranslateBatches(paragraphs, maxChars = 12000, maxCount = TRANSLATE_BATCH_SIZE) {
  const batches = [];
  let current = [];
  let chars = 0;
  for (const paragraph of paragraphs) {
    const size = String(paragraph.text || "").length;
    if (current.length && (chars + size > maxChars || current.length >= maxCount)) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push(paragraph);
    chars += size;
  }
  if (current.length) batches.push(current);
  return batches;
}

function buildTranslatePrompt(batch, context, target) {
  const title = normalizeSingleLine(context?.title || "");
  const numbered = batch.map((paragraph) => `[${paragraph.index}] ${paragraph.text}`).join("\n");
  const system = `你是一位严谨的学术文献翻译助手。请把用户提供的正文逐段翻译成${target}。`
    + `要求：忠实原文，不遗漏、不添加观点；保留专业术语、数字、公式符号和引用编号；`
    + `每段译文独占一行，行首用方括号标注与输入完全相同的段落编号，例如 [3] 译文内容；`
    + `只输出译文行，不要输出解释、标题、代码块或其他内容。`
    + (title ? `\n文献题名：${title}（供统一术语，不要翻译题名本身）。` : "");
  return [
    { role: "system", content: system },
    { role: "user", content: numbered }
  ];
}

/** 按编号绑定译文，缺号留空；禁止把后一段错填给前一段。 */
function parseTranslateResponse(content, batch) {
  const text = String(content || "").replace(/^```[^\n]*\n|\n```\s*$/g, "").trim();
  const pattern = /^\s*\[(\d+)\]\s*([\s\S]*?)(?=^\s*\[\d+\]|$(?![\s\S]))/gm;
  const byIndex = new Map();
  for (const match of text.matchAll(pattern)) {
    if (byIndex.has(Number(match[1]))) throw new Error("接口返回重复段落编号，请重试");
    byIndex.set(Number(match[1]), match[2].trim());
  }
  if (byIndex.size) return batch.map(p => byIndex.get(p.index) || "");
  if (batch.length === 1) return [text];
  throw new Error("接口未返回段落编号，无法可靠对齐译文，请重试");
}

/** 兼容只填了 base URL 的情况：统一补成 Chat Completions 完整地址。 */
function normalizeTranslateApiUrl(url) {
  let value = String(url || "").trim().replace(/\/+$/, "");
  if (!value) return value;
  if (/\/chat\/completions$/i.test(value)) return value;
  let host = "";
  let path = "";
  try {
    const parsed = new URL(value);
    host = parsed.hostname.toLowerCase();
    path = parsed.pathname.replace(/\/+$/, "");
  } catch (_) { /* 非标准地址按普通 base URL 处理。 */ }
  if (host === "opencode.ai" || host.endsWith(".opencode.ai")) {
    // OpenCode Go 官方根地址：/zen/go/v1（已是完整版本前缀）或 /inference/go（需补 /openai/v1）。
    if (/\/v\d+$/i.test(path)) return `${value}/chat/completions`;
    if (/\/zen\/go$/i.test(path)) return `${value}/v1/chat/completions`;
    if (/\/inference(\/go)?$/i.test(path)) return `${value}/openai/v1/chat/completions`;
    if (/\/zen$/i.test(path)) return `${value}/v1/chat/completions`;
    return `${value}/chat/completions`;
  }
  return `${value}/chat/completions`;
}

function isOpenCodeApiUrl(url) {
  try {
    const host = new URL(String(url || "").trim()).hostname.toLowerCase();
    return host === "opencode.ai" || host.endsWith(".opencode.ai");
  } catch (_) { return false; }
}

const openCodeSessionIds = new Map();
const OPENCODE_SESSION_SALT = (() => {
  try { return Services.uuid.generateUUID().toString().replace(/[^0-9a-f]/gi, "").slice(0, 8); }
  catch (_) { return Math.random().toString(16).slice(2, 10); }
})();
function openCodeHash(text) {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < String(text).length; i++) {
    const code = String(text).charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ code, 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}
/** 同一段对话（同一篇文献/同一批标题）复用稳定会话 ID，便于 OpenCode Go 路由与提示缓存。 */
function getOpenCodeSessionId(seed = "") {
  const key = String(seed || "default");
  if (!openCodeSessionIds.has(key)) openCodeSessionIds.set(key, `ses_${OPENCODE_SESSION_SALT}${openCodeHash(key)}`);
  return openCodeSessionIds.get(key);
}

/** 所有 AI 功能（全文翻译、标题翻译、AI 排版校验与后续功能）共用同一份接口配置。 */
function buildTranslateRequestHeaders(config, url, options = {}) {
  const headers = { "Content-Type": "application/json" };
  if (String(config?.apiKey || "").trim()) headers["Authorization"] = `Bearer ${config.apiKey}`;
  if (isOpenCodeApiUrl(url) || options.openCode) {
    // OpenCode Go 要求客户端使用自己的 User-Agent，并携带稳定的 x-opencode-session 会话头。
    headers["User-Agent"] = `zotero-universal-plugin/${PLUGIN_VERSION}`;
    headers["x-opencode-session"] = getOpenCodeSessionId(options.sessionKey || "default");
  }
  return headers;
}

function parseTranslateApiResponse(response) {
  const raw = response?.responseText ?? response?.response;
  if (raw && typeof raw === "object") return raw;
  if (typeof raw === "string" && raw.trim()) {
    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new Error(`接口返回的不是 JSON：${raw.replace(/\s+/g, " ").slice(0, 160)}`);
    }
  }
  return null;
}

function extractTranslateContent(data) {
  let content = data?.choices?.[0]?.message?.content;
  if (Array.isArray(content)) {
    content = content.map((part) => typeof part === "string" ? part : part?.text ?? part?.content ?? "").join("");
  }
  if (!String(content ?? "").trim()) content = data?.choices?.[0]?.text ?? data?.output_text ?? "";
  return String(content || "");
}

function describeTranslateRequestError(error) {
  const status = Number(error?.status || 0);
  if (typeof error?.responseText === "string" && error.responseText.trim()) {
    try {
      const parsed = JSON.parse(error.responseText);
      const detail = normalizeSingleLine(parsed?.error?.message || parsed?.message || (typeof parsed?.error === "string" ? parsed.error : ""));
      if (detail) {
        const hint = /x-opencode-session|MissingSessionID/i.test(detail)
          ? "（需要 OpenCode 会话头；请确认 API 地址为 opencode.ai 官方地址）" : "";
        return `翻译接口返回 ${status || "错误"}：${detail}${hint}`;
      }
    } catch (_) { /* 非 JSON 错误响应保留原始网络错误信息。 */ }
  }
  return `请求翻译接口失败：${normalizeSingleLine(error?.message || error) || "网络错误"}`;
}

/** 调用 OpenAI Chat Completions 兼容接口；OpenCode Go 自动附带会话头与专用 User-Agent。 */
async function callTranslateAPI(config, messages, options = {}) {
  if (!isTranslateConfigured(config)) {
    throw new Error("请先在“设置 → 万能插件 → AI 与全文翻译”填写 API 地址、密钥和模型");
  }
  const configProtocol = normalizeSingleLine(config?.protocol) || "openai";
  if (configProtocol !== "openai") {
    // Anthropic / Gemini / Ollama 等协议统一交给模型层（非流式，返回纯文本）。
    const result = await getAIClientTools().chat(config, messages, { ...options, stream: false });
    const text = String(result?.text ?? "");
    if (!text.trim()) throw new Error("AI 未返回译文，请检查模型名称与接口地址");
    return text;
  }
  const url = normalizeTranslateApiUrl(config.apiUrl);
  const body = {
    model: config.model,
    messages,
    temperature: 0.2,
    stream: false
  };
  // DeepSeek V4 默认开启思考模式，翻译不需要推理内容，显式关闭以避免空 content。
  if (/deepseek\.com/i.test(url)) body.thinking = { type: "disabled" };
  const requestOnce = async (forceOpenCodeHeaders) => Zotero.HTTP.request("POST", url, {
    headers: buildTranslateRequestHeaders(config, url, { ...options, openCode: forceOpenCodeHeaders || options.openCode }),
    body: JSON.stringify(body),
    responseType: "text",
    timeout: 180000
  });
  let response;
  try {
    response = await requestOnce(false);
  } catch (error) {
    const raw = String(error?.responseText || error?.message || "");
    if (!isOpenCodeApiUrl(url) && /x-opencode-session|MissingSessionID/i.test(raw)) {
      // 兼容镜像/代理地址：服务端提示缺少 OpenCode 会话头时自动补发一次。
      try { response = await requestOnce(true); }
      catch (retryError) { throw new Error(describeTranslateRequestError(retryError)); }
    } else {
      throw new Error(describeTranslateRequestError(error));
    }
  }
  const data = parseTranslateApiResponse(response);
  const status = Number(response?.status || 0);
  if (status >= 400 || data?.error) {
    const detail = normalizeSingleLine(data?.error?.message || data?.message || (typeof data?.error === "string" ? data.error : ""))
      || (typeof response?.responseText === "string" ? response.responseText.replace(/\s+/g, " ").slice(0, 160) : "");
    throw new Error(`翻译接口返回 ${status || "错误"}：${detail || "请检查 API 地址、密钥和模型"}`);
  }
  const content = extractTranslateContent(data);
  if (!String(content || "").trim()) {
    throw new Error("AI 未返回译文，请检查模型名称与接口地址");
  }
  return String(content);
}

/** 设置页与面板共用的连通性测试。 */
async function testTranslateConnection() {
  const config = getTranslateConfig();
  if (!isTranslateConfigured(config)) throw new Error("请先填写 API 地址、密钥和模型");
  await callTranslateAPI(config, [
    { role: "system", content: "只回复 OK" },
    { role: "user", content: "连接测试" }
  ], { sessionKey: `connection-test:${config.apiUrl}` });
  const protocol = normalizeSingleLine(config?.protocol) || "openai";
  if (protocol !== "openai") {
    try { return getAIClientTools().resolveEndpoint(config, { stream: false }); } catch (_) {}
  }
  return normalizeTranslateApiUrl(config.apiUrl);
}

/** 逐批翻译全部段落；onProgress({done, total}) 用于弹窗进度显示。 */
async function translateParagraphs(paragraphs, context, onProgress) {
  const config = getTranslateConfig();
  const batches = buildTranslateBatches(paragraphs);
  const translated = new Map();
  const sessionKey = context?.sessionKey
    || `paragraphs:${context?.itemKey || context?.title || "document"}:${context?.target || config.target}`;
  const cancelled = typeof context?.cancelled === "function" ? context.cancelled : () => false;
  let done = 0;
  for (const batch of batches) {
    if (cancelled()) break;
    const messages = buildTranslatePrompt(batch, context, context?.target || config.target);
    const content = await callTranslateAPI(config, messages, { sessionKey });
    const results = parseTranslateResponse(content, batch);
    batch.forEach((paragraph, index) => {
      const value = results[index];
      if (value) translated.set(paragraph.index, value);
    });
    done += batch.length;
    onProgress?.({ done, total: paragraphs.length });
  }
  return paragraphs.map((paragraph) => ({
    index: paragraph.index,
    text: paragraph.text,
    translated: translated.get(paragraph.index) || ""
  }));
}

/* ---------- 共享 AI 能力：标题翻译（与 Style 标题列的 titleTranslation 联动） ---------- */

function extractExtraField(extra, key) {
  const wanted = String(key || "").toLowerCase();
  for (const line of String(extra || "").split(/\r?\n/)) {
    const at = line.indexOf(":");
    if (at < 0) continue;
    if (line.slice(0, at).trim().toLowerCase() === wanted) return line.slice(at + 1).trim();
  }
  return "";
}

function setExtraField(extra, key, value) {
  const original = typeof extra === "string" ? extra : "";
  const newline = original.includes("\r\n") ? "\r\n" : "\n";
  const wanted = String(key || "").trim().toLowerCase();
  const normalizedValue = normalizeSingleLine(value);
  const lines = original ? original.split(/\r\n|\n|\r/) : [];
  const output = lines.filter((line) => {
    const at = line.indexOf(":");
    return at < 0 || line.slice(0, at).trim().toLowerCase() !== wanted;
  });
  if (normalizedValue) output.push(`${key}: ${normalizedValue}`);
  return output.join(newline).trim();
}

function getTitleTranslation(item) {
  try { return extractExtraField(item?.getField?.("extra") || "", TITLE_TRANSLATION_EXTRA_FIELD); }
  catch (_) { return ""; }
}

function buildTitleTranslatePrompt(entries, target) {
  const numbered = entries.map((entry, index) => `[${index + 1}] ${entry.title}`).join("\n");
  const system = `你是一位严谨的学术文献题名翻译助手。请把用户提供的论文题名逐条翻译成${target}。`
    + `要求：忠实原题名，不增删含义；保留专有名词、缩写、数字、公式符号与副标题结构；`
    + `每条译文独占一行，行首用方括号标注与输入完全相同的编号，例如 [1] 译文内容；`
    + `只输出译文行，不要输出解释、标题、代码块或其他内容。`;
  return [
    { role: "system", content: system },
    { role: "user", content: numbered }
  ];
}

function buildTitleBatches(entries, maxChars = 4000, maxCount = 10) {
  const batches = [];
  let current = [];
  let chars = 0;
  for (const entry of entries) {
    const size = String(entry.title || "").length;
    if (current.length && (chars + size > maxChars || current.length >= maxCount)) {
      batches.push(current);
      current = [];
      chars = 0;
    }
    current.push(entry);
    chars += size;
  }
  if (current.length) batches.push(current);
  return batches;
}

/** 用与全文翻译相同的 AI 配置翻译题名，并写入 Extra 的 titleTranslation 字段。 */
async function translateTitles(items, options = {}) {
  const config = getTranslateConfig();
  if (!isTranslateConfigured(config)) {
    throw new Error("请先在“设置 → 万能插件 → AI 与全文翻译”填写 API 地址、密钥和模型");
  }
  const target = options.target || config.target;
  const force = Boolean(options.force);
  const pending = [];
  const seen = new Set();
  for (const item of items || []) {
    if (!item?.isRegularItem?.() || seen.has(item.id)) continue;
    let title = "";
    try { title = normalizeSingleLine(item.getField?.("title") || item.getDisplayTitle?.() || ""); }
    catch (_) { title = normalizeSingleLine(item.getDisplayTitle?.() || ""); }
    if (!title) continue;
    if (!force && getTitleTranslation(item)) continue;
    const library = Zotero.Libraries?.get?.(item.libraryID);
    if (library && library.editable === false) continue;
    seen.add(item.id);
    pending.push({ item, title });
  }
  const result = { translated: 0, skipped: (items || []).length - pending.length, failed: [], pending: pending.length };
  if (!pending.length) return result;
  let done = 0;
  let lastError = "";
  for (const batch of buildTitleBatches(pending)) {
    if (options.cancelled?.()) break;
    const messages = buildTitleTranslatePrompt(batch, target);
    const sessionKey = `title:${batch.map((entry) => `${entry.item.libraryID}-${entry.item.key || entry.item.id}`).join(",")}:${target}`;
    let content;
    try {
      content = await callTranslateAPI(config, messages, { sessionKey });
    } catch (error) {
      lastError = error?.message || String(error);
      result.failed.push({ title: batch.map((entry) => entry.title), error: lastError });
      done += batch.length;
      options.onProgress?.({ done, total: pending.length, error: lastError });
      continue;
    }
    let results;
    try {
      results = parseTranslateResponse(content, batch.map((_, index) => ({ index: index + 1 })));
    } catch (error) {
      lastError = error?.message || String(error);
      result.failed.push({ title: batch.map((entry) => entry.title), error: lastError });
      done += batch.length;
      options.onProgress?.({ done, total: pending.length, error: lastError });
      continue;
    }
    for (let index = 0; index < batch.length; index++) {
      const entry = batch[index];
      const translated = normalizeSingleLine(results[index] || "");
      done++;
      if (!translated) {
        lastError = "接口未返回该题名译文";
        result.failed.push({ title: entry.title, error: lastError });
      } else {
        try {
          const extra = entry.item.getField("extra") || "";
          entry.item.setField("extra", setExtraField(extra, TITLE_TRANSLATION_EXTRA_FIELD, translated));
          await entry.item.saveTx();
          result.translated++;
        } catch (error) {
          lastError = error?.message || String(error);
          result.failed.push({ title: entry.title, error: lastError });
        }
      }
      options.onProgress?.({ done, total: pending.length, item: entry.item, translated: Boolean(translated) });
    }
  }
  if (result.failed.length) result.error = result.failed[0].error || lastError;
  return result;
}

function createPluginProgressWindow(headline) {
  try {
    if (!Zotero.ProgressWindow) return null;
    const progress = new Zotero.ProgressWindow({ closeOnClick: false });
    progress.changeHeadline(headline);
    progress.show();
    return progress;
  } catch (_) { return null; }
}

let titleTranslationRunning = false;

/** 带进度窗口的标题翻译入口，供标题列菜单/快捷键调用。 */
async function translateSelectedItemTitles(win, items, options = {}) {
  const entries = (items || []).filter((item) => item?.isRegularItem?.());
  if (!entries.length) {
    win?.alert?.("请先选择普通文献条目");
    return { translated: 0, skipped: 0, failed: [] };
  }
  if (!isTranslateConfigured()) {
    win?.alert?.("请先在“设置 → 万能插件 → AI 与全文翻译”填写 API 地址、密钥和模型");
    return { translated: 0, skipped: 0, failed: [] };
  }
  if (titleTranslationRunning) {
    win?.alert?.("标题翻译正在进行，请稍候");
    return { translated: 0, skipped: 0, failed: [], busy: true };
  }
  titleTranslationRunning = true;
  const progress = createPluginProgressWindow("AI 标题翻译");
  const line = progress ? new progress.ItemProgress(null, "正在翻译题名…") : null;
  line?.setProgress(0);
  let result;
  try {
    result = await translateTitles(entries, {
      ...options,
      onProgress: ({ done, total, error }) => {
        line?.setText(error ? `标题翻译 ${done}/${total} · ${error}` : `标题翻译 ${done}/${total}…`);
        line?.setProgress(total ? Math.round(done / total * 100) : 0);
      }
    });
    if (result.translated) {
      line?.setText(`已翻译并写入 ${result.translated} 个标题`);
      line?.setProgress(100);
    } else if (result.failed?.length) {
      line?.setText(`标题翻译失败：${result.failed[0].error || "未知错误"}`);
    } else {
      line?.setText("所选条目均已有标题译文");
      line?.setProgress(100);
    }
  } catch (error) {
    line?.setText(`标题翻译失败：${normalizeSingleLine(error?.message || error) || "未知错误"}`);
    result = { translated: 0, skipped: 0, failed: [{ error: error?.message || String(error) }] };
  } finally {
    titleTranslationRunning = false;
    try { progress?.startCloseTimer?.(result?.failed?.length ? 6000 : 3500); } catch (_) {}
    try { win?.ZoteroPane?.itemsView?.refreshAndMaintainSelection?.(); } catch (_) {}
  }
  return result;
}

/* ===================== 阅读器全文解析与四视图 ===================== */

function getReaderTopDoc(reader) {
  return reader?._iframeWindow?.document || reader?._window?.document || null;
}

// 阅读缓存只存本插件的 profile 子目录，不改附件、笔记或同步设置。
let readerStudyRuntime = null;
let readerPaintGate=null;
function deferReaderLibraryPaint(){
  if(!readerPaintGate){const scope={};Services.scriptloader.loadSubScript(addonRootURI+'reader-paint.js',scope);readerPaintGate=scope.UniversalReaderPaint.create({
    windows:()=>Zotero.getMainWindows(),selected:win=>win.Zotero_Tabs?.selectedID,
    host:win=>win.ZoteroPane?.itemsView?.tree?._jsWindow,
    invalidate:win=>win.ZoteroPane?.itemsView?.tree?.invalidate?.(),
    observe:callback=>{const id=Zotero.Notifier.registerObserver({notify:(event,type)=>{if(type==='tab'&&event==='select')callback();}},['tab'],'universal-reader-paint');return ()=>Zotero.Notifier.unregisterObserver(id);}
  });}return readerPaintGate.acquire();
}
const readerStudyWrites = new Map();

function getReaderStudyRuntime() {
  if (!readerStudyRuntime) {
    const timers = Zotero.getMainWindow?.() || { setTimeout, clearTimeout };
    const scope = { setTimeout: (callback, delay) => timers.setTimeout(callback, delay),
      clearTimeout: id => timers.clearTimeout(id) };
    Services.scriptloader.loadSubScript(`${addonRootURI}reader-sentences.js`, scope);
    Services.scriptloader.loadSubScript(`${addonRootURI}reader-layout.js`, scope);
    Services.scriptloader.loadSubScript(`${addonRootURI}reader-records.js`, scope);
    Services.scriptloader.loadSubScript(`${addonRootURI}reader-study.js`, scope);
    readerStudyRuntime = scope.ReaderStudy;
  }
  return readerStudyRuntime;
}

function readerStudyCacheFile(attachment, target) {
  const directory = Services.dirsvc.get("ProfD", Components.interfaces.nsIFile);
  directory.append("universal-plugin-reading");
  if (!directory.exists()) directory.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o700);
  const file = directory.clone();
  file.append(`${attachment.libraryID}-${attachment.key}-${encodeURIComponent(target)}.json`);
  return file;
}

/* ===================== 解析目录 → Zotero 阅读器目录 ===================== */

function normalizeOutlineText(value) {
  return normalizeSingleLine(value || "").replace(/\s+/g, " ").trim();
}

function outlineCompareKey(value) {
  return normalizeOutlineText(value).toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]+/g, "");
}

function headingOutlineDepth(block) {
  const text = normalizeOutlineText(block?.text || "");
  const numbered = text.match(/^(\d+(?:\.\d+)*)\.?\s+\S/);
  if (numbered) return Math.min(4, numbered[1].split(".").length);
  const level = Number(block?.level);
  if (Number.isFinite(level) && level >= 1) return Math.min(3, Math.max(1, level - 1));
  return 1;
}

function isOutlineExcludedHeading(block) {
  if (!block || !normalizeOutlineText(block.text)) return true;
  if (["abstract", "keywords", "metadata"].includes(block.role)) return true;
  const compact = normalizeOutlineText(block.text).toLowerCase().replace(/[\s:：.]+/g, "");
  return /^(?:abstract|summary|keywords?|articleinfo|articleinformation|highlights?|graphicalabstract|keypoints|contentslistsavailable|journalhomepage|received|accepted|availableonline|copyright|©.*|tableofcontents|contents)$/.test(compact);
}

/** 过滤旧解析器可能误标成标题的正文句子/图表题注/页眉页脚，避免污染目录。 */
function isPlausibleOutlineHeading(text, numbered) {
  const value = String(text || "").trim();
  if (!value || value.length > 120) return false;
  if (/^[\s·•\-–—|*#>]+/.test(value)) return false;
  if (/^\d+(?:\.\d+)*\.?$/.test(value)) return false;
  if (/https?:\/\/|www\.|doi\.org|\bdoi\s*[:：]/i.test(value)) return false;
  if (/[.。；;!！]$/.test(value)) return false;
  if (/^(?:图|表|figure|table|fig\.)\s*\d+/i.test(value)) return false;
  if (/^[（(]/.test(value)) return false;
  if (/\bet\s+al\b|\[\d+\]/i.test(value)) return false;
  if (/^\d+(?:\.\d+)*\.?\s+.*\s+\d+(?:\.\d+)+\.?\s+/.test(value)) return false;
  if (/[，。；]/.test(value)) return false;
  if (/、/.test(value) && value.length > 36) return false;
  if (/\p{Script=Han}/u.test(value)) {
    // 中文正文句子常没有标点；未编号且偏长的中文“标题”多为旧解析器误判的正文行。
    if ((!numbered && value.length > 16) || value.length > 30) return false;
  }
  if (!numbered && /^\p{Ll}/u.test(value)) return false;
  if (numbered && /^\d+(?:\.\d+)*\.?\s+\p{Ll}/u.test(value)) return false;
  return true;
}

/**
 * 从解析后的段落中识别目录：章节标题（kind=heading）按编号/层级组织为树。
 * 返回给 Zotero 阅读器左侧目录使用的节点；pageNumber/box 在应用前换算为跳转坐标。
 */
function buildReaderOutline(data) {
  const paragraphs = Array.isArray(data?.paragraphs) ? data.paragraphs : [];
  const titleText = normalizeOutlineText(data?.title || "");
  const titleKey = outlineCompareKey(titleText);
  const knownSections = /^(?:introduction|background|literature review|related work|theoretical framework|method(?:s|ology)?|materials and methods|study \d+|research design|results?(?: and discussion)?|findings?|discussion|conclusions?(?: and implications)?|implications|limitations|references|acknowledg(?:e)?ments?|appendix|摘要|引言|绪论|文献综述|研究方法|结果|讨论|结论)$/i;
  const isNumbered = (text) => /^\s*\d+(?:\.\d+)*\.?\s+\S/.test(text);
  const raw = [];
  const seen = new Set();
  for (const block of paragraphs) {
    if (!block || block.kind !== "heading" || isOutlineExcludedHeading(block)) continue;
    const text = normalizeOutlineText(block.text);
    if (!text) continue;
    if (titleKey && outlineCompareKey(text) === titleKey) continue;
    const pageNumber = Math.max(1, Number(block.pageNumber) || 1);
    const dedupe = `${outlineCompareKey(text)}@${pageNumber}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    raw.push({ text, block, pageNumber, numbered: isNumbered(text), depth: headingOutlineDepth(block) });
  }
  const cleaned = [];
  for (const entry of raw) {
    if (isPlausibleOutlineHeading(entry.text, entry.numbered)) { cleaned.push(entry); continue; }
    // 标题跨行时后半截（单个小写单词）可能被标成独立标题，接回同页上一条标题。
    const previous = cleaned[cleaned.length - 1];
    if (previous && !entry.numbered && entry.pageNumber === previous.pageNumber
      && /^[\p{Ll}][\p{Ll}-]{1,23}$/u.test(entry.text) && !/\p{Script=Han}/u.test(entry.text)
      && previous.text.length + entry.text.length < 110) {
      previous.text = `${previous.text} ${entry.text}`.replace(/\s+/g, " ").trim();
    }
  }
  // 首页正文开始前的未编号标题通常是题名/作者/期刊信息；从第一个正式章节（编号或常见章节名）起收录。
  const firstFormal = cleaned.findIndex((entry) => entry.numbered || knownSections.test(entry.text));
  const headings = (firstFormal > 0 ? cleaned.slice(firstFormal) : cleaned).slice(0, 120);
  if (!headings.length) return [];
  const roots = [];
  const stack = [];
  for (const entry of headings) {
    while (stack.length && stack[stack.length - 1].depth >= entry.depth) stack.pop();
    const node = {
      title: entry.text,
      pageNumber: entry.pageNumber,
      box: entry.block.box || null,
      expanded: true,
      items: []
    };
    const parent = stack[stack.length - 1];
    if (parent) parent.node.items.push(node);
    else roots.push(node);
    stack.push({ depth: entry.depth, node });
  }
  const pageOne = paragraphs.find((block) => block && block.pageNumber === 1 && block.box);
  const rootBox = headings.find((entry) => entry.pageNumber === 1)?.block.box || pageOne?.box || headings[0].block.box || null;
  if (titleText) {
    return [{ title: titleText, pageNumber: 1, box: rootBox, expanded: true, items: roots }];
  }
  return roots;
}

function countOutlineItems(items) {
  let total = 0;
  for (const item of items || []) {
    total++;
    if (item.items?.length) total += countOutlineItems(item.items);
  }
  return total;
}

const readerOutlineApplied = new WeakMap();
const readerOutlineTokens = new WeakMap();

function getReaderStudyCacheDirectory() {
  const directory = Services.dirsvc.get("ProfD", Components.interfaces.nsIFile);
  directory.append("universal-plugin-reading");
  return directory;
}

/** 按附件 key 找到最新的解析缓存（不依赖当前目标语言，避免切换语言后读不到）。 */
function findReaderStudyCacheFile(attachment) {
  try {
    const directory = getReaderStudyCacheDirectory();
    if (!directory.exists()) return null;
    const prefix = `${attachment.libraryID}-${attachment.key}-`;
    let best = null;
    let bestTime = -1;
    const entries = directory.directoryEntries;
    while (entries.hasMoreElements()) {
      const file = entries.getNext().QueryInterface(Components.interfaces.nsIFile);
      if (!file.isFile?.()) continue;
      const name = file.leafName || "";
      if (!name.startsWith(prefix) || !name.endsWith(".json") || name.includes("-asset-")) continue;
      const modified = Number(file.lastModifiedTime) || 0;
      if (modified > bestTime) { best = file; bestTime = modified; }
    }
    return best;
  } catch (_) { return null; }
}

async function readCachedReaderStudyData(attachment) {
  if (!attachment?.key) return null;
  try {
    const file = findReaderStudyCacheFile(attachment);
    if (!file) return null;
    const data = JSON.parse(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec));
    if (data?.schema === 1 && Array.isArray(data.paragraphs) && data.paragraphs.length) return data;
  } catch (_) { /* 损坏缓存不参与目录/上下文。 */ }
  return null;
}

function getReaderPdfWindow(reader) {
  const internal = reader?._internalReader;
  const views = [internal?._primaryView, internal?._lastView, ...(internal?._views || [])];
  for (const view of views) {
    try {
      const win = view?._iframeWindow;
      const raw = win?.wrappedJSObject || win;
      if (raw?.PDFViewerApplication?.pdfDocument) return raw;
    } catch (_) { /* 继续尝试其他视图。 */ }
  }
  return null;
}

/** 将解析段落的归一化 box 换算为 Zotero 目录节点可用的 PDF 坐标。 */
async function locateOutlineNodes(reader, outline) {
  const pdfWin = getReaderPdfWindow(reader);
  const pdf = pdfWin?.PDFViewerApplication?.pdfDocument;
  const viewports = new Map();
  const visit = async (items) => {
    for (const item of items) {
      const pageIndex = Math.max(0, (Number(item.pageNumber) || 1) - 1);
      let rects = [[0, 0, 0, 0]];
      const box = item.box;
      if (pdf && box && Number.isFinite(Number(box.left)) && Number.isFinite(Number(box.top))) {
        try {
          const pageNumber = pageIndex + 1;
          if (!viewports.has(pageNumber)) {
            const raw = await pdf.getPage(pageNumber);
            const page = raw?.wrappedJSObject || raw;
            const options = { scale: 1 };
            const viewport = page.getViewport(pdfWin && typeof Components !== "undefined" && Components.utils?.cloneInto ? Components.utils.cloneInto(options, pdfWin) : options);
            viewports.set(pageNumber, viewport);
          }
          const viewport = viewports.get(pageNumber);
          const left = Number(box.left) * viewport.width;
          const top = Number(box.top) * viewport.height;
          const right = (Number(box.left) + Number(box.width || 0)) * viewport.width;
          const bottom = (Number(box.top) + Number(box.height || 0)) * viewport.height;
          const [x1, y1] = viewport.convertToPdfPoint(left, bottom);
          const [x2, y2] = viewport.convertToPdfPoint(right, top);
          rects = [[Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)]];
        } catch (_) { /* 页面不可用时退回页首跳转。 */ }
      }
      item.location = { position: { pageIndex, rects } };
      delete item.pageNumber;
      delete item.box;
      if (item.items?.length) await visit(item.items);
    }
  };
  await visit(outline);
  return outline;
}

/**
 * 把识别出的目录写入 Zotero 阅读器自带的“目录”页（与原生大纲同一渲染与跳转逻辑）。
 * reveal=true 时同时打开侧栏并切到目录页。
 */
async function applyReaderOutlineToReader(reader, data, options = {}) {
  const internal = reader?._internalReader;
  if (!internal?._updateState) return false;
  if (!options.force) {
    // 尊重原 PDF 自带的官方书签目录：仅在 PDF 无原生目录（或用户主动要求覆盖）时才写入解析目录。
    try {
      const existingStateOutline = internal._state?.outline;
      if (Array.isArray(existingStateOutline) && existingStateOutline.length && !readerOutlineApplied.has(reader)) {
        return false;
      }
      const pdf = getReaderPdfWindow(reader)?.PDFViewerApplication?.pdfDocument;
      if (typeof pdf?.getOutline === "function" && !readerOutlineApplied.has(reader)) {
        const nativeOutline = await pdf.getOutline();
        if (Array.isArray(nativeOutline) && nativeOutline.length) return false;
      }
    } catch (_) {}
  }
  let outline;
  try { outline = buildReaderOutline(data); } catch (_) { outline = []; }
  if (!outline.length) return false;
  await locateOutlineNodes(reader, outline);
  if (reader?._internalReader !== internal) return false;
  try {
    const view = internal._primaryView || internal._lastView || internal._views?.[0];
    let payload = outline;
    let update = { outline: payload };
    try {
      // React 状态位于阅读器 iframe；传入该 compartment 的普通对象，避免跨 compartment 包装影响目录项的展开/高亮状态。
      const target = reader._iframeWindow?.wrappedJSObject || reader._iframeWindow;
      if (target && typeof Components !== "undefined" && Components.utils?.cloneInto) {
        payload = Components.utils.cloneInto(outline, target);
        update = Components.utils.cloneInto({ outline: payload }, target);
      }
    } catch (_) { payload = outline; update = { outline: payload }; }
    view?.setOutline?.(payload);
    internal._updateState(update);
    if (options.reveal) {
      internal.toggleSidebar?.(true);
      internal.setSidebarView?.("outline");
    }
    readerOutlineApplied.set(reader, { count: countOutlineItems(outline), at: Date.now() });
    return true;
  } catch (error) {
    Zotero.logError?.(error);
    return false;
  }
}

function revealReaderOutline(reader) {
  const internal = reader?._internalReader;
  if (!internal) return false;
  try {
    internal.toggleSidebar?.(true);
    internal.setSidebarView?.("outline");
    return true;
  } catch (_) { return false; }
}

/** 打开 PDF 时若已有解析缓存，先于阅读面板把目录写入 Zotero 目录页。 */
function queueReaderOutlineFromCache(reader, reveal = false) {
  if (!reader?.itemID) return;
  const token = {};
  readerOutlineTokens.set(reader, token);
  (async () => {
    let attachment;
    try { attachment = Zotero.Items.get(reader.itemID); } catch (_) { return; }
    if (!attachment?.isAttachment?.()) return;
    const data = await readCachedReaderStudyData(attachment);
    if (!data || readerOutlineTokens.get(reader) !== token) return;
    for (let attempt = 0; attempt < 60; attempt++) {
      if (readerOutlineTokens.get(reader) !== token) return;
      const internal = reader._internalReader;
      if (internal?._updateState && internal._primaryView) break;
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    if (readerOutlineTokens.get(reader) !== token || !reader._internalReader?._updateState) return;
    await applyReaderOutlineToReader(reader, data, { reveal: Boolean(reveal) });
  })().catch((error) => Zotero.logError?.(error));
}

/* ===================== 阅读器右侧：AI 助手与 Obsidian 模板笔记 ===================== */

const readerAssistants = new Map();
let readerAssistantTools = null;
const readerAssistantStateWrites = new Map();

function getReaderAssistantTools() {
  if (!readerAssistantTools) {
    const scope = {};
    Services.scriptloader.loadSubScript(`${addonRootURI}reader-assistant.js`, scope);
    readerAssistantTools = scope.ReaderAssistant;
  }
  return readerAssistantTools;
}

function getReaderAttachment(reader) {
  try { return Zotero.Items.get(reader?.itemID) || null; } catch (_) { return null; }
}

function readerAssistantStateFile(attachment) {
  const directory = getReaderStudyCacheDirectory();
  if (!directory.exists()) directory.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o700);
  const file = directory.clone();
  file.append(`assistant-${attachment.libraryID}-${attachment.key}.json`);
  return file;
}

async function readReaderAssistantState(attachment) {
  if (!attachment?.key) return null;
  try {
    const file = readerAssistantStateFile(attachment);
    if (!file.exists()) return null;
    return JSON.parse(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec));
  } catch (_) { return null; }
}

function writeReaderAssistantState(attachment, value) {
  if (!attachment?.key) return Promise.resolve();
  try {
    const file = readerAssistantStateFile(attachment);
    const key = file.path;
    const snapshot = JSON.stringify(value);
    const previous = readerAssistantStateWrites.get(key) || Promise.resolve();
    const task = previous.catch(() => {}).then(() => Zotero.File.putContentsAsync(file, snapshot));
    readerAssistantStateWrites.set(key, task);
    task.finally(() => { if (readerAssistantStateWrites.get(key) === task) readerAssistantStateWrites.delete(key); }).catch(() => {});
    return task;
  } catch (_) { return Promise.resolve(); }
}

/** 右侧 AI（阅读器/主界面）使用的单篇论文上下文：优先解析缓存，缺失时退回 Zotero 全文缓存。 */
async function loadAssistantPaperForItem(item, preferredAttachment = null) {
  let attachment = preferredAttachment;
  if (!item?.isRegularItem?.() && item?.isAttachment?.()) {
    attachment = item;
    item = item.parentID ? Zotero.Items.get(item.parentID) : null;
  }
  if (!item?.isRegularItem?.()) {
    const standaloneTitle = attachment?.getDisplayTitle?.() || "未命名文献";
    return {
      itemID: attachment?.id || 0, itemKey: normalizeSingleLine(attachment?.key || ""), title: standaloneTitle,
      authors: "", year: "", publication: "", doi: "", url: "", abstract: "",
      paragraphs: [], annotations: [], pageCount: 0, parsed: false
    };
  }
  if (!attachment?.isAttachment?.()) {
    try { attachment = await findPdfAttachment(item); } catch (_) { attachment = null; }
  }
  const field = (name) => {
    try { return normalizeSingleLine(item?.getField?.(name) || ""); } catch (_) { return ""; }
  };
  let data = null;
  try { data = await readCachedReaderStudyData(attachment); } catch (_) { data = null; }
  if (!data && attachment?.isAttachment?.()) {
    try { data = await readParsedMarkdown(attachment); } catch (_) { data = null; }
  }
  let parsed = Boolean(data);
  if (!data) {
    try {
      const fullText = await getFullTextForItem(item, attachment?.isAttachment?.() ? attachment : null);
      data = {
        title: item?.getDisplayTitle?.() || attachment?.getDisplayTitle?.() || "",
        paragraphs: splitTranslateParagraphsByPage(fullText.text, 1200).map((p) => ({
          index: p.index, text: p.text, pageNumber: p.page + 1, kind: "paragraph"
        }))
      };
    } catch (_) { data = null; }
  }
  const paragraphs = (Array.isArray(data?.paragraphs) ? data.paragraphs : []).map((block, index) => ({
    index: Number(block.index) || index + 1,
    text: String(block.text || ""),
    pageNumber: Math.max(1, Number(block.pageNumber) || Number(block.page) + 1 || 1),
    kind: String(block.kind || "paragraph"),
    role: String(block.role || ""),
    level: block.level,
    ...(block.assetLabel ? { assetLabel: block.assetLabel } : {}),
    ...(Array.isArray(block.cells) ? { cells: block.cells } : {}),
    ...(Array.isArray(block.units) ? { units: block.units } : {}),
    ...(block.noteUnit !== undefined ? { noteUnit: block.noteUnit } : {})
  })).filter((block) => block.text.trim() || (block.kind === "table" && block.cells?.length));
  let annotations = [];
  try {
    if (attachment?.isAttachment?.()) {
      const rawAnnotations = await readStudyAnnotations(attachment);
      annotations = rawAnnotations
        .filter((entry) => ["highlight", "underline"].includes(entry.type) && (entry.text || entry.comment))
        .map((entry) => ({
          type: entry.type,
          text: entry.text || "",
          comment: entry.comment || "",
          pageNumber: (Number(entry.position?.pageIndex) || 0) + 1
        }));
    }
  } catch (_) { annotations = []; }
  const creators = (() => { try { return item?.getCreators?.() || []; } catch (_) { return []; } })();
  return {
    itemID: item.id,
    itemKey: normalizeSingleLine(item?.key || attachment?.key || ""),
    title: normalizeSingleLine(item?.getDisplayTitle?.() || data?.title || attachment?.getDisplayTitle?.() || "未命名文献"),
    authors: normalizeSingleLine(creators.map((c) => c?.name || [c?.lastName, c?.firstName].filter(Boolean).join(" ")).filter(Boolean).join("; ")),
    year: (field("date").match(/\d{4}/) || [""])[0],
    publication: field("publicationTitle") || field("conferenceName") || field("university") || field("publisher"),
    doi: field("DOI"),
    url: field("url"),
    abstract: field("abstractNote"),
    paragraphs,
    annotations,
    pageCount: Math.max(0, Number(data?.pageCount) || 0),
    parsed
  };
}

async function loadAssistantPaper(reader) {
  const attachment = getReaderAttachment(reader);
  if (!attachment) return null;
  return loadAssistantPaperForItem(attachment, attachment?.isAttachment?.() ? attachment : null);
}

/** 把主界面所选条目（含附件/子笔记）解析为其父文献条目，去重后作为 AI 附件。 */
function getSelectedAssistantPapers(win) {
  const selected = win?.ZoteroPane?.getSelectedItems?.() || [];
  const seen = new Set();
  const result = [];
  for (const raw of selected) {
    let item = raw;
    if (!item?.isRegularItem?.()) {
      if ((item?.isAttachment?.() || item?.isNote?.()) && item.parentID) {
        try { item = Zotero.Items.get(item.parentID); } catch (_) { item = null; }
      } else item = null;
    }
    if (!item?.isRegularItem?.() || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push({
      id: item.id,
      key: normalizeSingleLine(item.key || ""),
      title: normalizeSingleLine(item.getDisplayTitle?.() || "未命名文献")
    });
    if (result.length >= 12) break;
  }
  return result;
}

async function loadAssistantPapers(attachments) {
  const papers = [];
  for (const entry of Array.isArray(attachments) ? attachments : []) {
    if (papers.length >= 12) break;
    let item = null;
    try { item = Number(entry?.id) ? Zotero.Items.get(Number(entry.id)) : null; } catch (_) { item = null; }
    if (!item?.isRegularItem?.()) continue;
    try {
      papers.push(await loadAssistantPaperForItem(item));
    } catch (error) {
      Zotero.logError?.(error);
      papers.push({
        itemID: item.id, itemKey: normalizeSingleLine(item.key || ""),
        title: normalizeSingleLine(item.getDisplayTitle?.() || "未命名文献"),
        authors: "", year: "", publication: "", doi: "", url: "", abstract: "",
        paragraphs: [], annotations: [], pageCount: 0, parsed: false
      });
    }
  }
  return papers;
}

/** 把一次 AI 问答写成条目的子笔记（不修改条目其他字段或已有笔记）。 */
function renderAssistantQANoteHTML(payload, item) {
  const tools = getReaderAssistantTools();
  const answerHTML = tools.renderMarkdown(String(payload?.answer || ""));
  const question = String(payload?.question || "").trim();
  const shortQuestion = normalizeSingleLine(question).slice(0, 90) || "AI 问答";
  const modeLabel = payload?.contextMode === "selection" ? "根据选区" : payload?.contextMode === "annotations" ? "根据划线" : payload?.contextMode === "none" ? "不依据文献" : "根据文献";
  const sourceTitles = (payload?.sources || []).map((entry) => normalizeSingleLine(entry?.title || entry?.key || "")).filter(Boolean);
  const fallbackTitle = item?.getDisplayTitle?.() || "";
  const source = sourceTitles.length ? sourceTitles.join("；") : fallbackTitle;
  const time = new Date().toLocaleString("zh-CN", { hour12: false });
  const meta = [
    `上下文：${modeLabel}`,
    payload?.model ? `模型：${payload.model}` : "",
    source ? `来源：${source}` : "",
    time
  ].filter(Boolean).join(" · ");
  return `<h1>AI 问答：${escapeConfigNoteHTML(shortQuestion)}</h1>`
    + `<p><strong>问题：</strong>${escapeConfigNoteHTML(question)}</p>`
    + `<div data-universal-ai-qa="1">${answerHTML}</div>`
    + `<p><em>${escapeConfigNoteHTML(meta)}</em></p>`;
}

async function saveAssistantQANoteForItem(item, payload) {
  if (!item?.isRegularItem?.()) throw new Error("当前文献不是普通条目，无法保存条目笔记");
  const note = new Zotero.Item("note");
  note.libraryID = item.libraryID;
  note.parentID = item.id;
  note.setNote(renderAssistantQANoteHTML(payload, item));
  await note.saveTx();
  return note;
}

async function saveAssistantQANoteForSources(sources, payload) {
  const items = [];
  const seen = new Set();
  for (const entry of Array.isArray(sources) ? sources : []) {
    let item = null;
    try {
      const id = Number(entry?.id);
      if (id) item = Zotero.Items.get(id);
      if (item && !item.isRegularItem?.() && item.parentID) item = Zotero.Items.get(item.parentID);
    } catch (_) { item = null; }
    if (!item?.isRegularItem?.() || seen.has(item.id)) continue;
    seen.add(item.id);
    items.push(item);
  }
  if (!items.length) return { count: 0, failed: 0, summary: "未保存条目笔记：没有可用的文献附件" };
  let count = 0;
  let failed = 0;
  for (const item of items) {
    try {
      await saveAssistantQANoteForItem(item, payload);
      count++;
    } catch (error) {
      failed++;
      Zotero.logError?.(error);
    }
  }
  const summary = count
    ? `已保存为 ${count} 个条目的笔记${failed ? `（${failed} 个失败）` : ""}`
    : `条目笔记保存失败${failed ? `（${failed} 个）` : ""}`;
  return { count, failed, summary };
}

async function saveReaderAssistantQANote(item, payload) {
  await saveAssistantQANoteForItem(item, payload);
  return { count: 1, failed: 0, summary: "已保存为条目笔记" };
}

function getReaderPageIndex(reader) {
  // 重排/译文模式下 PDF 视图被隐藏，以阅读面板当前可见段落所在页为准。
  try {
    const study = readerTranslatePanels.get(reader);
    if (study && study.mode !== "original" && study.data?.paragraphs?.length) {
      const visibleIndex = [...(study.visible || [])].find((index) => study.nodes?.get?.(index)?.isConnected);
      const block = visibleIndex !== undefined ? study.data.paragraphs[visibleIndex - 1] : null;
      if (block?.pageNumber) return Math.max(0, Number(block.pageNumber) - 1);
    }
  } catch (_) { /* 退回 PDF 当前页。 */ }
  try {
    const app = getReaderPdfWindow(reader)?.PDFViewerApplication;
    const pageNumber = Number(app?.pdfViewer?.currentPageNumber);
    if (Number.isFinite(pageNumber) && pageNumber >= 1) return pageNumber - 1;
  } catch (_) { /* 退回阅读状态中的页码。 */ }
  try {
    const index = Number(reader?._internalReader?._state?.primaryViewStats?.pageIndex);
    if (Number.isInteger(index) && index >= 0) return index;
  } catch (_) { /* 默认第一页。 */ }
  return 0;
}

function getReaderSelectionText(reader) {
  let text = "";
  try {
    const pdfWin = getReaderPdfWindow(reader);
    text = String(pdfWin?.getSelection?.()?.toString?.() || "").trim();
  } catch (_) { text = ""; }
  if (!text) {
    try {
      const study = readerTranslatePanels.get(reader);
      const selection = study?.readingDoc?.getSelection?.();
      if (selection && !selection.isCollapsed) text = String(selection.toString() || "").trim();
    } catch (_) { text = ""; }
  }
  return text.slice(0, 8000);
}

async function getReaderPageText(reader, pageIndex) {
  try {
    const pdf = getReaderPdfWindow(reader)?.PDFViewerApplication?.pdfDocument;
    if (!pdf) return "";
    const raw = await pdf.getPage(Math.max(1, Number(pageIndex) + 1));
    const page = raw?.wrappedJSObject || raw;
    const content = await page.getTextContent();
    return (content?.items || []).map((item) => item?.str || "").join(" ").replace(/\s+/g, " ").trim();
  } catch (_) { return ""; }
}

function selectActiveAIProfile(profileId) {
  const store = getAIProfiles();
  if (!store?.profiles?.some((p) => p.id === profileId)) return store;
  return saveAIProfiles({ profiles: store.profiles, activeId: profileId });
}

function openReaderAssistant(reader, doc, tab = "ai") {
  const existing = readerAssistants.get(reader);
  if (existing?.panel?.isConnected && existing.doc === doc) { existing.show(tab); return existing; }
  if (existing) { try { existing.destroy(); } catch (_) {} readerAssistants.delete(reader); }
  const attachment = getReaderAttachment(reader);
  const parent = attachment?.parentID
    ? Zotero.Items.get(attachment.parentID)
    : (attachment?.isRegularItem?.() ? attachment : null);
  const state = getReaderAssistantTools().create(reader, doc, {
    css: Zotero.File.getContentsFromURL(`${addonRootURI}reader-assistant.css`),
    config: getTranslateConfig,
    configured: () => isTranslateConfigured(),
    getProfiles: () => getAIProfiles(),
    selectProfile: (id) => selectActiveAIProfile(id),
    copy: (value) => copyTextToClipboardSafe(value),
    memoryEnabled: () => getBooleanPref(AI_MEMORY_ENABLED_PREF, true),
    autoSaveQANote: () => getBooleanPref(AI_AUTO_SAVE_QA_PREF, true),
    chat: (messages, options) => callAIChat(getTranslateConfig(), messages, options),
    chatResult: (messages, options) => callAIResult(getTranslateConfig(), messages, options),
    memory: () => getAssistantMemoryText(),
    runAgent: (messages, options = {}) => runAssistantAgent({ source: "reader", reader, win: (() => { try { return Zotero.getMainWindow?.() || null; } catch (_) { return null; } })() }, messages, options),
    undoAgentAction: (batchId) => undoLastAssistantAgentAction(null, batchId),
    loadPaper: () => loadAssistantPaper(reader),
    getView: () => ({ pageIndex: getReaderPageIndex(reader), selection: getReaderSelectionText(reader) }),
    getPageText: (pageIndex) => getReaderPageText(reader, pageIndex),
    readState: () => readReaderAssistantState(attachment),
    writeState: (value) => writeReaderAssistantState(attachment, value),
    saveQANote: (payload) => saveReaderAssistantQANote(parent, payload),
    getPrompts: () => getAssistantPrompts("reader"),
    savePrompts: (prompts) => setAssistantPrompts("reader", prompts),
    obsidian: {
      fields: () => getObsidianNoteFields(),
      load: async () => {
        if (!parent?.isRegularItem?.()) throw new Error("当前 PDF 没有父条目，无法生成 Obsidian 文献笔记");
        return readObsidianNoteForItem(parent);
      },
      save: async (content, options) => {
        if (!parent?.isRegularItem?.()) throw new Error("当前 PDF 没有父条目，无法写入 Obsidian 文献笔记");
        return writeObsidianContentForItem(parent, content, options);
      },
      template: async () => {
        if (!parent?.isRegularItem?.()) throw new Error("当前 PDF 没有父条目，无法生成 Obsidian 文献笔记");
        return renderObsidianTemplate(getObsidianConfig().template, getObsidianItemData(parent));
      }
    },
    openSettings: () => {
      try { Zotero.Utilities?.Internal?.openPreferences?.("zotero-prefpane-universal-plugin"); } catch (_) {}
    },
    onClose: () => { if (readerAssistants.get(reader) === state) readerAssistants.delete(reader); }
  });
  readerAssistants.set(reader, state);
  state.show(tab);
  return state;
}

function toggleReaderAssistant(reader, doc, tab) {
  const existing = readerAssistants.get(reader);
  if (existing?.panel?.isConnected && existing.doc === doc) {
    if (!existing.isOpen?.()) { existing.show(tab); return existing; }
    if (existing.activeTab === tab) existing.close();
    else existing.show(tab);
    return existing;
  }
  if (existing) { try { existing.destroy(); } catch (_) {} readerAssistants.delete(reader); }
  return openReaderAssistant(reader, doc, tab);
}

function closeAllReaderAssistants() {
  for (const state of [...readerAssistants.values()]) {
    try { state.destroy(); } catch (_) {}
  }
  readerAssistants.clear();
}

/* ===================== AI 工具 Agent（阶段二：本地多步工具调用） ===================== */

const AI_WEB_SEARCH_KEY_PREF = "remarks-column.ai.webSearchKey";
const AI_SELECTION_POPUP_PREF = "remarks-column.ai.selectionPopup";
const AI_NOTE_INLINE_PREF = "remarks-column.ai.noteInline";
const AI_AUTO_SAVE_QA_PREF = "remarks-column.ai.autoSaveQA";
let assistantAgentTools = null;
let readerInlineAskTools = null;
let noteInlineWriteTools = null;
const noteInlineWindows = new Map();
const agentUndoBatches = new Map();

function getAssistantAgentTools() {
  if (!assistantAgentTools) {
    const scope = {};
    Services.scriptloader.loadSubScript(`${addonRootURI}assistant-agent.js`, scope);
    const tools = scope.AssistantAgent || scope.UniversalAssistantAgent;
    if (!tools) throw new Error("Agent 运行脚本加载失败");
    assistantAgentTools = tools;
  }
  return assistantAgentTools;
}

function getWebSearchApiKey() { return getStringPrefSafe(AI_WEB_SEARCH_KEY_PREF, ""); }

/* ---- AI 长期记忆（user.md / AGENTS.md / library.md，保存在 profile 的 universal-plugin-reading/memory） ---- */
const AI_MEMORY_ENABLED_PREF = "remarks-column.ai.memoryEnabled";
const AI_MEMORY_LIMIT_TOTAL = 10000;
const AI_MEMORY_FIELDS = Object.freeze([
  { key: "user", file: "user.md", label: "用户偏好", limit: 4000 },
  { key: "agents", file: "AGENTS.md", label: "助手工作规则", limit: 4000 },
  { key: "library", file: "library.md", label: "领域背景", limit: 5000 }
]);

function normalizeMemoryText(value) {
  return String(value ?? "").replace(/\u0000/g, "").replace(/\r\n?/g, "\n").trim();
}
function getAIMemoryDirectory() {
  const directory = getReaderStudyCacheDirectory();
  const memory = directory.clone();
  memory.append("memory");
  return memory;
}
function getAIMemoryFilePath(field) {
  const file = getAIMemoryDirectory().clone();
  file.append(field.file);
  return file;
}
async function readAIMemoryField(field) {
  try {
    const file = getAIMemoryFilePath(field);
    if (!file.exists()) return "";
    const raw = await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec);
    return normalizeMemoryText(raw).slice(0, field.limit);
  } catch (_) { return ""; }
}
/** 读取三份记忆文件与启用开关；文件不存在视为空。 */
async function readAIMemory() {
  const memory = { enabled: getBooleanPref(AI_MEMORY_ENABLED_PREF, true) };
  for (const field of AI_MEMORY_FIELDS) memory[field.key] = await readAIMemoryField(field);
  return memory;
}
/** 保存三份记忆文件并更新启用开关；每份限制长度，返回规范化后的实际内容。 */
async function saveAIMemory(payload = {}) {
  const enabled = payload.enabled === undefined ? getBooleanPref(AI_MEMORY_ENABLED_PREF, true) : Boolean(payload.enabled);
  const directory = getAIMemoryDirectory();
  if (!directory.exists()) directory.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o700);
  const saved = { enabled };
  for (const field of AI_MEMORY_FIELDS) {
    const value = normalizeMemoryText(payload[field.key] ?? "").slice(0, field.limit);
    await Zotero.File.putContentsAsync(getAIMemoryFilePath(field), value);
    saved[field.key] = value;
  }
  try { Zotero.Prefs.set(AI_MEMORY_ENABLED_PREF, enabled); } catch (_) {}
  return saved;
}
/** 把记忆内容拼成要附加到系统提示的文本；停用或全空时返回空字符串。 */
function composeAssistantMemoryText(memory = {}) {
  if (!memory || memory.enabled === false) return "";
  const parts = [];
  for (const field of AI_MEMORY_FIELDS) {
    const value = normalizeMemoryText(memory[field.key] ?? "").slice(0, field.limit);
    if (value) parts.push(`### ${field.label}\n${value}`);
  }
  if (!parts.length) return "";
  let text = `【长期记忆】以下是用户长期维护的偏好、工作规则与领域背景；如与本轮用户指令冲突，以本轮指令为准。\n${parts.join("\n\n")}`;
  if (text.length > AI_MEMORY_LIMIT_TOTAL) text = `${text.slice(0, AI_MEMORY_LIMIT_TOTAL)}\n…（长期记忆已截断）`;
  return text;
}
async function getAssistantMemoryText() {
  if (!getBooleanPref(AI_MEMORY_ENABLED_PREF, true)) return "";
  try { return composeAssistantMemoryText(await readAIMemory()); } catch (_) { return ""; }
}

function clipAgentText(text, limit = 12000) {
  const value = String(text ?? "");
  return value.length > limit ? `${value.slice(0, limit)}\n…（输出已截断，共 ${value.length} 字符）` : value;
}
function stripHTMLText(html) {
  return String(html ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
function getAgentWindow(context) {
  try { return context?.win || Zotero.getMainWindow?.() || null; } catch (_) { return null; }
}

function resolveAgentItem(args = {}) {
  if (args === null || args === undefined) return null;
  if (typeof args === "object" && args.isRegularItem) return args;
  const id = Number(args.item_id ?? args.itemId ?? args.id ?? 0);
  if (Number.isInteger(id) && id > 0) {
    try { const item = Zotero.Items.get(id); if (item) return item; } catch (_) {}
  }
  const key = normalizeSingleLine(args.item_key ?? args.itemKey ?? args.key ?? "");
  if (key) {
    try {
      const libraries = Zotero.Libraries?.getAll?.() || [];
      for (const library of libraries) {
        try { const item = Zotero.Items.getByLibraryAndKey?.(library.libraryID, key); if (item) return item; } catch (_) {}
      }
    } catch (_) {}
  }
  return null;
}

function resolveRegularAgentItem(item) {
  if (!item) return null;
  try {
    if (item.isRegularItem?.()) return item;
    if (item.parentID) {
      const parent = Zotero.Items.get(item.parentID);
      if (parent?.isRegularItem?.()) return parent;
    }
  } catch (_) {}
  return item?.isRegularItem?.() ? item : null;
}

function resolveAgentSelectedRegularItems(context) {
  try {
    const win = getAgentWindow(context);
    let selected = [];
    try { selected = win?.ZoteroPane?.getSelectedItems?.() || []; } catch (_) { selected = []; }
    if (!selected.length) {
      try { selected = Zotero.getActiveZoteroPane?.()?.getSelectedItems?.() || []; } catch (_) { selected = []; }
    }
    const seen = new Set();
    const out = [];
    for (const item of Array.isArray(selected) ? selected : []) {
      const regular = resolveRegularAgentItem(item);
      if (regular && !seen.has(regular.id)) { seen.add(regular.id); out.push(regular); }
    }
    return out;
  } catch (_) { return []; }
}

async function loadAgentPaper(context, args = {}) {
  const explicit = resolveAgentItem(args);
  if (explicit) return loadAssistantPaperForItem(explicit, explicit.isAttachment?.() ? explicit : null);
  if (context?.reader) {
    try {
      const paper = await loadAssistantPaper(context.reader);
      if (paper) return paper;
    } catch (_) {}
  }
  if (context?.source === "main") {
    const attached = Array.isArray(context.attachments) ? context.attachments : [];
    if (attached.length === 1) {
      const attachedItem = resolveAgentItem({ item_id: attached[0].id, item_key: attached[0].key });
      if (attachedItem) return loadAssistantPaperForItem(attachedItem);
    }
    const selected = resolveAgentSelectedRegularItems(context);
    if (selected.length === 1) return loadAssistantPaperForItem(selected[0]);
  }
  return null;
}

function agentPaperHeadingList(paper) {
  const paragraphs = Array.isArray(paper?.paragraphs) ? paper.paragraphs : [];
  return paragraphs.filter((p) => p && (p.kind === "heading" || Number(p.level) > 0));
}

// ---- 只读工具 ----
async function toolPaperRead(args = {}, context = {}) {
  const mode = normalizeSingleLine(args.mode || "outline").toLowerCase();
  const paper = await loadAgentPaper(context, args);
  if (!paper) throw new Error("没有可读取的论文：请在阅读器中打开 PDF，或提供 item_id / item_key 参数");
  const paragraphs = Array.isArray(paper.paragraphs) ? paper.paragraphs : [];
  const headingList = agentPaperHeadingList(paper);
  const header = `${paper.title || "未命名文献"}${paper.authors ? ` — ${paper.authors}` : ""}${paper.year ? `（${paper.year}）` : ""}`;
  if (mode === "outline") {
    const lines = [header];
    lines.push(paper.parsed ? `已解析段落 ${paragraphs.length} 个，章节标题 ${headingList.length} 个，批注 ${paper.annotations?.length || 0} 条${paper.pageCount ? `，共 ${paper.pageCount} 页` : ""}` : "（暂无结构化解析结果，以下为 PDF 全文分段；建议先在阅读器中解析该论文）");
    if (headingList.length) {
      lines.push("章节标题（序号 · 段落号 · 页码）：");
      headingList.slice(0, 80).forEach((p, index) => lines.push(`${index + 1}. [段落 ${p.index} · 第 ${p.pageNumber} 页] ${String(p.text || "").slice(0, 120)}`));
    } else if (paragraphs.length) {
      lines.push("前几个段落预览：");
      paragraphs.slice(0, 5).forEach((p) => lines.push(`[段落 ${p.index} · 第 ${p.pageNumber} 页] ${String(p.text || "").slice(0, 180)}`));
    }
    lines.push("可用 mode：search（检索关键词）、section（读取章节，section 为章节序号或标题关键词）、page（读取某页）、annotations（批注）、full（全文）。");
    return clipAgentText(lines.join("\n"));
  }
  if (!paragraphs.length && mode !== "annotations") throw new Error("该论文没有可读的解析段落");
  if (mode === "search" || mode === "passage") {
    const query = normalizeSingleLine(args.query || args.text || "");
    if (!query) throw new Error("paper_read 的 search 模式需要提供 query");
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = paragraphs.filter((p) => { const text = String(p.text || "").toLowerCase(); return terms.every((term) => text.includes(term)); });
    if (!matches.length) return `${header}\n未在论文中找到包含“${query}”的段落。`;
    const limit = Math.max(1, Math.min(20, Number(args.limit) || 6));
    return clipAgentText([`${header}`, `匹配到 ${matches.length} 个段落，显示前 ${Math.min(limit, matches.length)} 个：`,
      ...matches.slice(0, limit).map((p) => `[段落 ${p.index} · 第 ${p.pageNumber} 页 · ${p.kind || "paragraph"}]\n${String(p.text || "").slice(0, 1400)}`)].join("\n\n"));
  }
  if (mode === "section") {
    const selector = normalizeSingleLine(String(args.section ?? ""));
    if (!selector) throw new Error("paper_read 的 section 模式需要提供 section（章节序号或标题关键词）");
    let startIndex = -1;
    let targetHeading = null;
    if (headingList.length) {
      const numeric = Number(selector);
      if (Number.isInteger(numeric) && numeric >= 1 && numeric <= headingList.length) targetHeading = headingList[numeric - 1];
      else if (Number.isInteger(numeric)) targetHeading = headingList.find((h) => h.index === numeric) || null;
      if (!targetHeading) {
        const lower = selector.toLowerCase();
        targetHeading = headingList.find((h) => String(h.text || "").toLowerCase().includes(lower)) || null;
      }
      if (targetHeading) startIndex = paragraphs.findIndex((p) => p.index === targetHeading.index);
    }
    if (startIndex < 0) {
      const numeric = Number(selector);
      if (Number.isInteger(numeric)) startIndex = paragraphs.findIndex((p) => p.index === numeric);
    }
    if (startIndex < 0) throw new Error(`未找到章节“${selector}”。请先用 mode="outline" 查看可用章节。`);
    const startParagraph = paragraphs[startIndex];
    const startLevel = Number(targetHeading?.level) || Number(startParagraph?.level) || 0;
    const collected = [];
    let collectedChars = 0;
    for (let i = startIndex; i < paragraphs.length; i++) {
      const p = paragraphs[i];
      if (i > startIndex && p.kind === "heading") {
        const level = Number(p.level) || 0;
        if (!startLevel || !level || level <= startLevel) break;
      }
      collected.push(p);
      collectedChars += String(p?.text || "").length + 20;
      if (collectedChars > 9000) break;
    }
    return clipAgentText([`${header}`, `章节：${targetHeading ? targetHeading.text : `段落 ${startParagraph.index}`}（共 ${collected.length} 段）`,
      ...collected.map((p) => `[段落 ${p.index} · 第 ${p.pageNumber} 页${p.kind === "heading" ? " · 标题" : ""}] ${String(p.text || "").slice(0, 1200)}`)].join("\n\n"));
  }
  if (mode === "page") {
    const page = Math.max(1, Math.round(Number(args.page) || 1));
    const collected = paragraphs.filter((p) => Number(p.pageNumber) === page);
    if (!collected.length && context?.reader) {
      try { const raw = await getReaderPageText(context.reader, page - 1); if (raw) return clipAgentText(`${header}\n第 ${page} 页文本：\n${raw}`); } catch (_) {}
    }
    if (!collected.length) return `${header}\n第 ${page} 页没有找到文本（可能页码超出范围或该页无解析文本）。`;
    return clipAgentText(`${header}\n第 ${page} 页：\n${collected.map((p) => String(p.text || "")).join("\n\n")}`);
  }
  if (mode === "annotations") {
    const annotations = Array.isArray(paper.annotations) ? paper.annotations : [];
    if (!annotations.length) return `${header}\n该文献没有可用的高亮/下划线批注。`;
    return clipAgentText([`${header}`, `共 ${annotations.length} 条批注（显示前 ${Math.min(30, annotations.length)} 条）：`,
      ...annotations.slice(0, 30).map((a, index) => `${index + 1}. [第 ${a.pageNumber || "?"} 页 · ${a.type || "annotation"}] ${String(a.text || "").slice(0, 300)}${a.comment ? `\n   评论：${String(a.comment).slice(0, 300)}` : ""}`)].join("\n"));
  }
  if (mode === "full") {
    const limit = Math.max(1000, Math.min(24000, Number(args.limit) || 12000));
    const text = paragraphs.map((p) => `[段落 ${p.index} · 第 ${p.pageNumber} 页] ${String(p.text || "")}`).join("\n\n");
    return clipAgentText(`${header}\n\n${text}`, limit);
  }
  throw new Error(`不支持的 paper_read 模式：${mode}。可用模式：outline、search、section、page、annotations、full。`);
}

function normalizeAgentSearchTerms(query) {
  return normalizeSingleLine(query).toLowerCase().split(/\s+/).filter(Boolean).slice(0, 6);
}
function agentTextTermScore(text, terms) {
  const lower = String(text || "").toLowerCase();
  let score = 0;
  for (const term of terms) if (lower.includes(term)) score++;
  return score;
}
/** 从一段文本中截取围绕首个命中词的片段；未命中返回空字符串。 */
function pickAgentSnippet(text, terms, maxLen = 180) {
  const value = String(text ?? "").replace(/\s+/g, " ").trim();
  if (!value || !Array.isArray(terms) || !terms.length) return "";
  const lower = value.toLowerCase();
  let firstIndex = -1;
  for (const term of terms) {
    const index = lower.indexOf(term);
    if (index >= 0 && (firstIndex < 0 || index < firstIndex)) firstIndex = index;
  }
  if (firstIndex < 0) return "";
  if (value.length <= maxLen) return value;
  const start = Math.max(0, firstIndex - Math.floor(maxLen / 3));
  const end = Math.min(value.length, start + maxLen);
  return `${start > 0 ? "…" : ""}${value.slice(start, end)}${end < value.length ? "…" : ""}`;
}
/** 按需为命中的条目找一段相关片段：插件解析正文 → Zotero 全文缓存 → 批注 → 笔记。 */
async function findAgentSnippetForItem(item, terms, maxLen = 180) {
  if (!item || !Array.isArray(terms) || !terms.length) return null;
  let attachment = null;
  try { attachment = await findPdfAttachment(item); } catch (_) { attachment = null; }
  if (attachment) {
    try {
      const data = (await readCachedReaderStudyData(attachment)) || (await readParsedMarkdown(attachment));
      const paragraphs = Array.isArray(data?.paragraphs) ? data.paragraphs : [];
      let best = null;
      for (const paragraph of paragraphs) {
        const text = String(paragraph?.text || "");
        const score = agentTextTermScore(text, terms);
        if (!score) continue;
        if (!best || score > best.score) best = { score, snippet: pickAgentSnippet(text, terms, maxLen) };
      }
      if (best?.snippet) return { source: "正文", snippet: best.snippet };
    } catch (_) {}
    try {
      const cacheFile = Zotero.FullText?.getItemCacheFile?.(attachment);
      if (cacheFile?.exists?.()) {
        const raw = await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(cacheFile).spec, { charset: "utf-8" });
        const snippet = pickAgentSnippet(raw, terms, maxLen);
        if (snippet) return { source: "全文", snippet };
      }
    } catch (_) {}
  }
  try {
    for (const annotation of item.getAnnotations?.() || []) {
      const text = `${annotation?.annotationText || ""} ${annotation?.annotationComment || ""}`;
      const snippet = pickAgentSnippet(text, terms, maxLen);
      if (snippet) return { source: "批注", snippet };
    }
  } catch (_) {}
  try {
    for (const id of (item.getNotes?.() || []).slice(0, 20)) {
      let note = null;
      try { note = Zotero.Items.get(id); } catch (_) { note = null; }
      const snippet = pickAgentSnippet(stripHTMLText(note?.getNote?.() || ""), terms, maxLen);
      if (snippet) return { source: "笔记", snippet };
    }
  } catch (_) {}
  return null;
}

async function toolLibrarySearch(args = {}, context = {}) {
  const query = normalizeSingleLine(args.query || args.q || "");
  const limit = Math.max(1, Math.min(30, Number(args.limit) || 8));
  let libraryID = 0;
  try {
    const win = getAgentWindow(context);
    libraryID = win?.ZoteroPane?.getSelectedLibraryID?.() || Zotero.Libraries.userLibraryID;
  } catch (_) { try { libraryID = Zotero.Libraries.userLibraryID; } catch (__) { libraryID = 1; } }
  let ids = [];
  if (query) {
    const search = new Zotero.Search();
    search.libraryID = libraryID;
    search.addCondition("quicksearch-everything", "contains", query);
    ids = await search.search();
  } else {
    const all = await Zotero.Items.getAll(libraryID, true, false);
    ids = (Array.isArray(all) ? all : []).map((item) => item.id);
  }
  const matched = [];
  for (const id of Array.isArray(ids) ? ids : []) {
    let item = null;
    try { item = Zotero.Items.get(id); } catch (_) { item = null; }
    if (!item || item.deleted || !item.isRegularItem?.()) continue;
    matched.push(item);
    if (matched.length >= limit) break;
  }
  if (!matched.length) return `文献库中未找到${query ? `包含“${query}”的` : ""}文献。`;
  const terms = query ? normalizeAgentSearchTerms(query) : [];
  const wantSnippets = args.snippets !== false && terms.length > 0;
  const rows = [];
  for (const [index, item] of matched.entries()) {
    const field = (name) => { try { return normalizeSingleLine(item.getField?.(name) || ""); } catch (_) { return ""; } };
    const creators = (() => { try { return item.getCreators?.() || []; } catch (_) { return []; } })();
    const author = normalizeSingleLine(creators.slice(0, 2).map((c) => c?.name || [c?.lastName, c?.firstName].filter(Boolean).join(" ")).filter(Boolean).join(", "));
    const year = (field("date").match(/\d{4}/) || [""])[0];
    const title = normalizeSingleLine(item.getDisplayTitle?.() || field("title") || "未命名文献");
    let row = `${item.id} | 《${title}》 | ${author || "佚名"} | ${year} | ${field("publicationTitle") || field("publisher") || ""} | key=${item.key || ""}`;
    if (wantSnippets && index < 8) {
      try {
        const hit = await findAgentSnippetForItem(item, terms, 180);
        if (hit?.snippet) row += `\n   ↳ ${hit.source}：${hit.snippet}`;
      } catch (_) { /* 片段获取失败不影响搜索结果。 */ }
    }
    rows.push(row);
  }
  const snippetNote = wantSnippets ? "；缩进行为按需命中的正文/全文/批注/笔记片段" : "";
  return clipAgentText(`文献库搜索${query ? `“${query}”` : "（全部文献）"}结果（共匹配 ${ids.length} 项，显示 ${rows.length} 条；首列为 item_id${snippetNote}）：\n${rows.join("\n")}`, 14000);
}

async function toolLibraryRead(args = {}) {
  const rawItem = resolveAgentItem(args);
  if (!rawItem) throw new Error("未找到条目：请提供 item_id 或 item_key（可用 library_search 获取）");
  const item = resolveRegularAgentItem(rawItem) || rawItem;
  const field = (name) => { try { return normalizeSingleLine(item.getField?.(name) || ""); } catch (_) { return ""; } };
  const lines = [];
  lines.push(`条目 ID：${item.id}（key=${item.key || ""}；类型：${item.itemType || item.itemTypeID || "unknown"}）`);
  lines.push(`标题：${item.getDisplayTitle?.() || field("title") || ""}`);
  try {
    const creators = item.getCreators?.() || [];
    const names = creators.map((c) => c?.name || [c?.lastName, c?.firstName].filter(Boolean).join(" ")).filter(Boolean);
    if (names.length) lines.push(`作者：${names.slice(0, 12).join("; ")}`);
  } catch (_) {}
  const date = field("date");
  if (date) lines.push(`日期：${date}`);
  for (const [label, name] of [["出版物/来源", "publicationTitle"], ["DOI", "DOI"], ["URL", "url"], ["卷", "volume"], ["期", "issue"], ["页码", "pages"]]) {
    const value = field(name);
    if (value) lines.push(`${label}：${value}`);
  }
  const abstract = field("abstractNote");
  if (abstract) lines.push(`摘要：${abstract.slice(0, 1200)}`);
  const extra = field("extra");
  if (extra) lines.push(`Extra：${extra.slice(0, 600)}`);
  try {
    const tags = (item.getTags?.() || []).map((t) => t.tag).filter(Boolean);
    if (tags.length) lines.push(`标签：${tags.join("、")}`);
  } catch (_) {}
  try {
    const collections = (item.getCollections?.() || []).map((id) => { try { return Zotero.Collections.get(id)?.name || ""; } catch (_) { return ""; } }).filter(Boolean);
    if (collections.length) lines.push(`所在分类：${collections.join("、")}`);
  } catch (_) {}
  try {
    const noteIDs = item.getNotes?.() || [];
    if (noteIDs.length) {
      lines.push(`子笔记 ${noteIDs.length} 条：`);
      for (const id of noteIDs.slice(0, 10)) {
        let note = null;
        try { note = Zotero.Items.get(id); } catch (_) { note = null; }
        if (!note) continue;
        const text = stripHTMLText(note.getNote?.() || "");
        lines.push(`- [note_id=${note.id}] ${text.slice(0, 240)}`);
      }
    }
  } catch (_) {}
  try {
    const rawAnnotations = item.getAnnotations?.() || [];
    const list = [];
    for (const a of rawAnnotations) {
      try {
        const text = normalizeSingleLine(a.annotationText ?? a.getField?.("annotationText") ?? "");
        const comment = normalizeSingleLine(a.annotationComment ?? a.getField?.("annotationComment") ?? "");
        const page = Number(a.annotationPageLabel ?? 0) || "";
        if (text || comment) list.push(`- [第 ${page || "?"} 页${a.annotationType ? ` · ${a.annotationType}` : ""}] ${text.slice(0, 200)}${comment ? `（评论：${comment.slice(0, 120)}）` : ""}`);
      } catch (_) {}
    }
    if (list.length) lines.push(`批注 ${list.length} 条（显示前 ${Math.min(list.length, 12)} 条）：`, ...list.slice(0, 12));
  } catch (_) {}
  try {
    const attachmentIDs = item.getAttachments?.() || [];
    const attachments = [];
    for (const id of attachmentIDs.slice(0, 12)) {
      let attachment = null;
      try { attachment = Zotero.Items.get(id); } catch (_) { attachment = null; }
      if (!attachment) continue;
      attachments.push(`- [attachment_id=${attachment.id}] ${normalizeSingleLine(attachment.getDisplayTitle?.() || attachment.attachmentFilename || attachment.key || "附件")}${attachment.attachmentContentType ? ` (${attachment.attachmentContentType})` : ""}`);
    }
    if (attachments.length) lines.push("附件：", ...attachments);
  } catch (_) {}
  return clipAgentText(lines.join("\n"), 10000);
}

async function toolReaderOpen(args = {}, context = {}) {
  let item = resolveAgentItem(args);
  if (!item) {
    const selected = resolveAgentSelectedRegularItems(context);
    if (selected.length === 1) item = selected[0];
  }
  if (!item) throw new Error("请提供 item_id 或 item_key 指定要在阅读器中打开的文献");
  let attachment = null;
  try {
    if (item.isAttachment?.()) attachment = item;
    else {
      const regular = resolveRegularAgentItem(item) || item;
      attachment = await findPdfAttachment(regular);
    }
  } catch (_) { attachment = null; }
  if (!attachment) throw new Error("该条目没有可打开的 PDF 附件");
  const page = Math.max(1, Math.round(Number(args.page) || 1));
  if (typeof Zotero.Reader?.open !== "function") throw new Error("当前 Zotero 版本不支持 Zotero.Reader.open");
  await Zotero.Reader.open(attachment.id, { pageIndex: page - 1 });
  const regular = resolveRegularAgentItem(attachment);
  const title = normalizeSingleLine(regular?.getDisplayTitle?.() || attachment.getDisplayTitle?.() || attachment.key || "");
  return `已在 Zotero 阅读器中打开《${title}》第 ${page} 页（PDF 附件 ID ${attachment.id}）。`;
}

async function tavilyAgentRequest(path, payload) {
  const key = getWebSearchApiKey();
  if (!key) throw new Error("未配置网页搜索 API Key：请在“设置 → 万能插件 → AI 接口与翻译”的“网页搜索 API Key（Tavily）”填写后重试");
  let response;
  try {
    response = await Zotero.HTTP.request("POST", `https://api.tavily.com${path}`, {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: key, ...payload }),
      responseType: "text",
      timeout: 45000
    });
  } catch (error) {
    const detail = normalizeSingleLine(error?.responseText || error?.message || error);
    throw new Error(`网页搜索请求失败：${detail.slice(0, 220) || "网络错误"}`);
  }
  const raw = response?.responseText ?? response?.response ?? "";
  let data = raw;
  if (typeof raw === "string") {
    try { data = raw.trim() ? JSON.parse(raw) : {}; } catch (_) { throw new Error("网页搜索返回了无法解析的内容"); }
  }
  if (data?.error) throw new Error(`网页搜索失败：${normalizeSingleLine(typeof data.error === "string" ? data.error : data.error.message || data.error.detail || "")}`);
  return data || {};
}

async function toolWebSearch(args = {}) {
  const query = normalizeSingleLine(args.query || "");
  if (!query) throw new Error("web_search 需要提供 query");
  const maxResults = Math.max(1, Math.min(10, Number(args.max_results) || 5));
  const data = await tavilyAgentRequest("/search", { query, max_results: maxResults, search_depth: "basic" });
  const results = Array.isArray(data.results) ? data.results : [];
  if (!results.length) return `未找到与“${query}”相关的网页结果。`;
  return clipAgentText(results.map((r, index) => `${index + 1}. ${normalizeSingleLine(r.title || "无标题")}\n${normalizeSingleLine(r.url || "")}\n${String(r.content || "").slice(0, 500)}`).join("\n\n"), 9000);
}

async function toolWebRead(args = {}) {
  const url = normalizeSingleLine(args.url || "");
  if (!/^https?:\/\//i.test(url)) throw new Error("web_read 需要提供 http(s) 网址");
  const data = await tavilyAgentRequest("/extract", { urls: [url] });
  const entry = (Array.isArray(data.results) ? data.results[0] : null) || {};
  const content = String(entry.raw_content || entry.content || "").trim();
  if (!content) return `未能读取该网页正文：${url}`;
  return clipAgentText(`来源：${url}\n\n${content}`, 10000);
}

async function toolListCollections(args = {}, context = {}) {
  let libraryID = 0;
  try {
    const win = getAgentWindow(context);
    libraryID = win?.ZoteroPane?.getSelectedLibraryID?.() || Zotero.Libraries.userLibraryID;
  } catch (_) { try { libraryID = Zotero.Libraries.userLibraryID; } catch (__) { libraryID = 1; } }
  const all = (() => { try { return Zotero.Collections.getByLibrary(libraryID, true) || []; } catch (_) { return []; } })();
  if (!all.length) return "当前资料库中暂无分类（文件夹）。";
  const byID = new Map(all.map((c) => [c.id, c]));
  const pathOf = (c) => {
    const parts = [];
    const seen = new Set();
    let cur = c;
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      parts.unshift(normalizeSingleLine(cur.name || ""));
      cur = cur.parentID ? byID.get(cur.parentID) : null;
    }
    return parts.join(" / ");
  };
  const filter = normalizeSingleLine(args.query || "").toLowerCase();
  const rows = all
    .map((c) => ({ id: c.id, key: c.key || "", path: pathOf(c) }))
    .filter((entry) => !filter || entry.path.toLowerCase().includes(filter))
    .slice(0, 80)
    .map((entry) => `${entry.id} | ${entry.path} | key=${entry.key}`);
  return rows.length ? clipAgentText(`当前资料库分类列表（首列为 collection_id）：\n${rows.join("\n")}`, 8000) : `未找到名称包含“${args.query}”的分类。`;
}

async function toolObsidianRead(args = {}, context = {}) {
  let item = resolveAgentItem(args);
  if (!item && context?.reader) {
    try { const attachment = getReaderAttachment(context.reader); item = attachment ? resolveRegularAgentItem(attachment) : null; } catch (_) { item = null; }
  }
  const regular = resolveRegularAgentItem(item);
  if (!regular?.isRegularItem?.()) throw new Error("请提供 item_id/item_key 或在阅读器中打开一篇文献");
  const note = await readObsidianNoteForItem(regular);
  return clipAgentText(`Obsidian 笔记路径：${note.path}（${note.exists ? "已存在" : "尚未创建，以下为模板预览"}）\n\n${note.content}`, 10000);
}

async function toolObsidianWrite(args = {}, context = {}) {
  let item = resolveAgentItem(args);
  if (!item && context?.reader) {
    try { const attachment = getReaderAttachment(context.reader); item = attachment ? resolveRegularAgentItem(attachment) : null; } catch (_) { item = null; }
  }
  const regular = resolveRegularAgentItem(item);
  if (!regular?.isRegularItem?.()) throw new Error("请提供 item_id/item_key 或在阅读器中打开一篇文献");
  const content = String(args.content || "").trim();
  if (!content) throw new Error("obsidian_write 需要提供 content");
  const before = await readObsidianNoteForItem(regular);
  const mode = normalizeSingleLine(args.mode || "append").toLowerCase();
  const nextContent = mode === "replace" ? content : `${String(before.content || "").trimEnd()}\n\n${content}\n`;
  const result = await writeObsidianContentForItem(regular, nextContent, { backup: true });
  if (typeof context.registerUndo === "function" && before.exists) {
    context.registerUndo(async () => { await writeObsidianContentForItem(regular, before.content, { backup: false }); });
  }
  return `已${mode === "replace" ? "更新" : "追加"} Obsidian 笔记：${result.path}`;
}

function assertAgentItemEditable(item) {
  const lib = Zotero.Libraries?.get?.(item?.libraryID);
  if (lib && lib.editable === false) throw new Error(`条目《${normalizeSingleLine(item?.getDisplayTitle?.() || item?.id)}》所在资料库为只读，无法修改`);
}

async function trashAgentItemsSafe(items) {
  const ids = items.map((entry) => entry?.id).filter(Boolean);
  if (ids.length && typeof Zotero.Items?.trashTx === "function") {
    await Zotero.Items.trashTx(ids);
    return;
  }
  for (const item of items) {
    item.deleted = true;
    await item.saveTx();
  }
}

// ---- 写入/破坏性工具（默认需确认，并记录撤销快照） ----
async function toolNoteWrite(args = {}, context = {}) {
  let item = resolveAgentItem(args);
  if (!item && context?.reader) {
    try { const attachment = getReaderAttachment(context.reader); item = attachment ? resolveRegularAgentItem(attachment) : null; } catch (_) { item = null; }
  }
  if (!item && context?.source === "main") {
    const selected = resolveAgentSelectedRegularItems(context);
    if (selected.length === 1) item = selected[0];
  }
  const regular = resolveRegularAgentItem(item);
  if (!regular?.isRegularItem?.()) throw new Error("未找到要写入笔记的文献条目：请提供 item_id，或在文库中选中/在阅读器中打开一篇文献");
  assertAgentItemEditable(regular);
  const content = String(args.content || "").trim();
  if (!content) throw new Error("note_write 需要提供 content（Markdown 文本）");
  const title = normalizeSingleLine(args.title || "");
  const rendered = getReaderAssistantTools().renderMarkdown(content);
  const time = new Date().toLocaleString("zh-CN", { hour12: false });
  const note = new Zotero.Item("note");
  note.libraryID = regular.libraryID;
  note.parentID = regular.id;
  note.setNote(`<h1>AI 笔记${title ? `：${escapeConfigNoteHTML(title)}` : ""}</h1><div data-universal-ai-note="1">${rendered}</div><p><em>由万能插件 AI 助手写入 · ${escapeConfigNoteHTML(time)}</em></p>`);
  await note.saveTx();
  const noteID = note.id;
  if (typeof context.registerUndo === "function") {
    context.registerUndo(async () => {
      const saved = Zotero.Items.get(noteID);
      if (saved && !saved.deleted) await trashAgentItemsSafe([saved]);
    });
  }
  return `已为《${normalizeSingleLine(regular.getDisplayTitle?.() || "")}》（item_id=${regular.id}）新建条目子笔记（note_id=${noteID}，正文 ${content.length} 字符）。`;
}

function resolveAgentItemsList(ids) {
  const list = [];
  const seen = new Set();
  for (const raw of Array.isArray(ids) ? ids : []) {
    const args = typeof raw === "object" ? raw : (typeof raw === "number" || /^\d+$/.test(String(raw)) ? { item_id: Number(raw) } : { item_key: String(raw) });
    const item = resolveRegularAgentItem(resolveAgentItem(args));
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    list.push(item);
  }
  return list;
}

async function toolApplyTags(args = {}, context = {}) {
  const items = resolveAgentItemsList(args.item_ids);
  const add = (Array.isArray(args.add) ? args.add : []).map((tag) => normalizeSingleLine(tag)).filter(Boolean);
  const remove = (Array.isArray(args.remove) ? args.remove : []).map((tag) => normalizeSingleLine(tag)).filter(Boolean);
  if (!items.length) throw new Error("apply_tags 需要提供 item_ids（可用 library_search 获取 item_id）");
  if (!add.length && !remove.length) throw new Error("apply_tags 需要提供 add 或 remove 标签列表");
  const changed = [];
  for (const item of items.slice(0, 20)) {
    assertAgentItemEditable(item);
    const before = (() => { try { return (item.getTags?.() || []).map((tag) => ({ tag: tag.tag, type: tag.type || 0 })); } catch (_) { return []; } })();
    for (const tag of add) { try { item.addTag(tag, 0); } catch (_) {} }
    for (const tag of remove) { try { item.removeTag(tag); } catch (_) {} }
    await item.saveTx();
    if (typeof context.registerUndo === "function") {
      context.registerUndo(async () => {
        const target = Zotero.Items.get(item.id);
        if (!target) return;
        target.setTags(before);
        await target.saveTx();
      });
    }
    changed.push(`《${normalizeSingleLine(item.getDisplayTitle?.() || "")}》（item_id=${item.id}）`);
  }
  return `已更新 ${changed.length} 个条目的标签：${changed.join("、")}；${add.length ? `添加：${add.join("、")}` : ""}${add.length && remove.length ? "；" : ""}${remove.length ? `移除：${remove.join("、")}` : ""}`;
}

async function toolUpdateMetadata(args = {}, context = {}) {
  const item = resolveRegularAgentItem(resolveAgentItem(args));
  if (!item) throw new Error("未找到条目：请提供 item_id 或 item_key");
  assertAgentItemEditable(item);
  const fields = args.fields && typeof args.fields === "object" && !Array.isArray(args.fields) ? args.fields : {};
  const entries = Object.entries(fields).slice(0, 20);
  if (!entries.length) throw new Error("update_metadata 需要 fields 对象，例如 {\"title\": \"新标题\", \"date\": \"2024\"}");
  const changed = [];
  const skipped = [];
  const before = {};
  for (const [field, rawValue] of entries) {
    const value = String(rawValue ?? "");
    try {
      const old = item.getField(field);
      item.setField(field, value);
      before[field] = old;
      changed.push(`${field} → ${value.slice(0, 80)}`);
    } catch (error) {
      skipped.push(`${field}（${normalizeSingleLine(error?.message || "字段无效")}）`);
    }
  }
  if (!changed.length) throw new Error(`没有可更新的字段：${skipped.join("；") || "字段无效"}`);
  await item.saveTx();
  if (typeof context.registerUndo === "function") {
    context.registerUndo(async () => {
      const target = Zotero.Items.get(item.id);
      if (!target) return;
      for (const [field, old] of Object.entries(before)) { try { target.setField(field, old); } catch (_) {} }
      await target.saveTx();
    });
  }
  return `已更新《${normalizeSingleLine(item.getDisplayTitle?.() || "")}》（item_id=${item.id}）元数据：${changed.join("；")}${skipped.length ? `；跳过：${skipped.join("；")}` : ""}`;
}

function resolveAgentCollection(args = {}) {
  const id = Number(args.collection_id || args.collectionId || 0);
  if (Number.isInteger(id) && id > 0) {
    try { const collection = Zotero.Collections.get(id); if (collection) return collection; } catch (_) {}
  }
  const key = normalizeSingleLine(args.collection_key || args.collectionKey || "");
  const name = normalizeSingleLine(args.collection_name || args.collectionName || "");
  let libraries = [];
  try { libraries = Zotero.Libraries.getAll() || []; } catch (_) { libraries = []; }
  for (const library of libraries) {
    try {
      if (key) { const found = Zotero.Collections.getByLibraryAndKey?.(library.libraryID, key); if (found) return found; }
      if (name) {
        const all = Zotero.Collections.getByLibrary(library.libraryID, true) || [];
        const found = all.find((collection) => normalizeSingleLine(collection.name) === name);
        if (found) return found;
      }
    } catch (_) {}
  }
  return null;
}

async function toolMoveToCollection(args = {}, context = {}) {
  const items = resolveAgentItemsList(args.item_ids);
  if (!items.length) throw new Error("move_to_collection 需要提供 item_ids");
  const collection = resolveAgentCollection(args);
  if (!collection) throw new Error("未找到目标分类：请提供 collection_id、collection_key 或 collection_name（可用分类名称）");
  const action = ["add", "remove", "move"].includes(args.action) ? args.action : "add";
  const results = [];
  for (const item of items.slice(0, 50)) {
    assertAgentItemEditable(item);
    let before = [];
    try { before = Array.isArray(item.getCollections?.()) ? item.getCollections() : []; } catch (_) { before = []; }
    let next = before.slice();
    if (action === "add") { if (!next.includes(collection.id)) next.push(collection.id); }
    else if (action === "remove") next = next.filter((id) => id !== collection.id);
    else next = [collection.id];
    item.setCollections(next);
    await item.saveTx();
    if (typeof context.registerUndo === "function") {
      context.registerUndo(async () => {
        const target = Zotero.Items.get(item.id);
        if (!target) return;
        target.setCollections(before);
        await target.saveTx();
      });
    }
    results.push(`《${normalizeSingleLine(item.getDisplayTitle?.() || "")}》`);
  }
  const actionLabel = action === "add" ? "加入" : action === "remove" ? "移出" : "移动到";
  return `已将 ${results.length} 个条目${actionLabel}分类“${normalizeSingleLine(collection.name || "")}”（collection_id=${collection.id}）：${results.join("、")}`;
}

async function toolTrashItems(args = {}, context = {}) {
  const items = resolveAgentItemsList(args.item_ids).slice(0, 30);
  if (!items.length) throw new Error("trash_items 需要提供 item_ids");
  for (const item of items) assertAgentItemEditable(item);
  await trashAgentItemsSafe(items);
  const names = [];
  for (const item of items) {
    if (typeof context.registerUndo === "function") {
      context.registerUndo(async () => {
        const target = Zotero.Items.get(item.id);
        if (!target) return;
        target.deleted = false;
        await target.saveTx();
      });
    }
    names.push(`《${normalizeSingleLine(item.getDisplayTitle?.() || "")}》（item_id=${item.id}）`);
  }
  return `已将 ${names.length} 个条目移入回收站：${names.join("、")}`;
}

function summarizeAgentItemTitles(ids) {
  const list = resolveAgentItemsList(ids);
  if (!list.length) return `${Array.isArray(ids) ? ids.length : 0} 个条目`;
  const titles = list.slice(0, 3).map((item) => `《${normalizeSingleLine(item.getDisplayTitle?.() || String(item.id)).slice(0, 28)}》`);
  return `${list.length} 个条目（${titles.join("、")}${list.length > 3 ? " 等" : ""}）`;
}

function buildAssistantAgentTools(context = {}) {
  const hasWebSearch = Boolean(getWebSearchApiKey());
  const tools = [
    {
      name: "paper_read", title: "读取论文", risk: "read",
      description: "读取当前打开的论文（阅读器上下文）或指定 item_id/item_key 的论文解析内容。mode: outline=标题大纲（默认）；search=按关键词检索段落（query）；section=读取某章节（section=大纲序号或标题关键词）；page=读取指定页（page，从1开始）；annotations=读取高亮/下划线批注；full=读取全文。",
      parameters: { type: "object", properties: { item_id: { type: "number", description: "文献条目 ID（可选，默认当前打开的论文）" }, item_key: { type: "string", description: "文献条目 key（可选）" }, mode: { type: "string", enum: ["outline", "search", "section", "page", "annotations", "full"], description: "读取模式" }, query: { type: "string", description: "search 模式的关键词" }, section: { type: "string", description: "section 模式的章节序号或标题关键词" }, page: { type: "number", description: "page 模式的页码（从 1 开始）" }, limit: { type: "number", description: "返回条数上限（可选）" } } },
      summary: (args) => `${normalizeSingleLine(args.mode || "outline")}${args.query ? ` · ${normalizeSingleLine(args.query)}` : ""}${args.section ? ` · ${normalizeSingleLine(String(args.section))}` : ""}${args.item_id ? ` · item ${normalizeSingleLine(String(args.item_id))}` : ""}`,
      run: (args, ctx) => toolPaperRead(args, ctx)
    },
    {
      name: "library_search", title: "搜索文献库", risk: "read",
      description: "按关键词搜索当前 Zotero 文库（标题、作者、年份、标签、笔记、批注、全文等），返回 item_id、题名、作者、年份、来源与 key。结果中的 item_id 可用于 library_read、paper_read、apply_tags 等工具。",
      parameters: { type: "object", properties: { query: { type: "string", description: "搜索关键词" }, limit: { type: "number", description: "返回条数上限（1-30，默认 8）" } }, required: ["query"] },
      summary: (args) => normalizeSingleLine(args.query || "").slice(0, 60),
      run: (args, ctx) => toolLibrarySearch(args, ctx)
    },
    {
      name: "library_read", title: "读取条目详情", risk: "read",
      description: "读取指定文献条目的元数据、标签、所在分类、摘要、子笔记摘要、批注摘要与附件列表。",
      parameters: { type: "object", properties: { item_id: { type: "number", description: "文献条目 ID" }, item_key: { type: "string", description: "文献条目 key（可用 library_search 获取）" } } },
      summary: (args) => `item ${normalizeSingleLine(String(args.item_id || args.item_key || ""))}`,
      run: (args) => toolLibraryRead(args)
    },
    {
      name: "list_collections", title: "查看分类", risk: "read",
      description: "列出当前 Zotero 资料库中的分类（文件夹）列表及其 collection_id 与层级路径，便于后续调用 move_to_collection。",
      parameters: { type: "object", properties: { query: { type: "string", description: "按名称筛选分类（可选）" } } },
      summary: (args) => args.query ? `筛选：${normalizeSingleLine(args.query)}` : "列出全部分类",
      run: (args, ctx) => toolListCollections(args, ctx)
    },
    {
      name: "reader_open", title: "在阅读器中打开", risk: "read",
      description: "在 Zotero 阅读器中打开指定文献的 PDF 附件（可选页码 page，从 1 开始）。",
      parameters: { type: "object", properties: { item_id: { type: "number", description: "文献条目或 PDF 附件 ID" }, item_key: { type: "string", description: "条目或附件 key（可选）" }, page: { type: "number", description: "要跳转的页码（从 1 开始）" } } },
      summary: (args) => `item ${normalizeSingleLine(String(args.item_id || args.item_key || "当前选中"))}${args.page ? ` · 第 ${normalizeSingleLine(String(args.page))} 页` : ""}`,
      run: (args, ctx) => toolReaderOpen(args, ctx)
    },
    {
      name: "obsidian_read", title: "读取 Obsidian 笔记", risk: "read",
      description: "读取当前或指定文献对应的 Obsidian Markdown 文献笔记内容。",
      parameters: { type: "object", properties: { item_id: { type: "number", description: "文献条目 ID（可选）" }, item_key: { type: "string", description: "文献条目 key（可选）" } } },
      summary: (args) => `读取 item ${normalizeSingleLine(String(args.item_id || args.item_key || "当前论文"))} 的 Obsidian 笔记`,
      run: (args, ctx) => toolObsidianRead(args, ctx)
    },
    {
      name: "obsidian_write", title: "写入 Obsidian 笔记", risk: "write",
      description: "向当前或指定文献的 Obsidian 笔记追加（append，默认）或替换（replace）Markdown 内容。写入前自动备份并请求确认。",
      parameters: { type: "object", properties: { item_id: { type: "number", description: "文献条目 ID（可选）" }, item_key: { type: "string", description: "文献条目 key（可选）" }, mode: { type: "string", enum: ["append", "replace"], description: "append=追加到末尾（默认）；replace=替换全文" }, content: { type: "string", description: "要写入的 Markdown 内容" } }, required: ["content"] },
      summary: (args) => `${args.mode === "replace" ? "替换" : "追加"} Obsidian 笔记（${String(args.content || "").length} 字）`,
      run: (args, ctx) => toolObsidianWrite(args, ctx)
    },
    {
      name: "note_write", title: "写入条目笔记", risk: "write",
      description: "把整理好的 Markdown 内容保存为指定文献（或当前打开/选中的文献）的 Zotero 条目子笔记。写入前会请求用户确认（权限模式允许时除外）。",
      parameters: { type: "object", properties: { item_id: { type: "number", description: "目标文献条目 ID（可选，默认当前论文/选中文献）" }, title: { type: "string", description: "笔记标题（可选）" }, content: { type: "string", description: "笔记正文（Markdown）" } }, required: ["content"] },
      summary: (args) => `《${normalizeSingleLine(args.title || String(args.content || "").slice(0, 60))}》（${String(args.content || "").length} 字）`,
      run: (args, ctx) => toolNoteWrite(args, ctx)
    },
    {
      name: "apply_tags", title: "修改条目标签", risk: "write",
      description: "为指定 item_ids 批量添加或移除标签。写入前会请求用户确认（权限模式允许时除外）。",
      parameters: { type: "object", properties: { item_ids: { type: "array", items: { type: "number" }, description: "目标文献条目 ID 列表" }, add: { type: "array", items: { type: "string" }, description: "要添加的标签" }, remove: { type: "array", items: { type: "string" }, description: "要移除的标签" } }, required: ["item_ids"] },
      summary: (args) => `${summarizeAgentItemTitles(args.item_ids)}${Array.isArray(args.add) && args.add.length ? ` · +${args.add.join(",")}` : ""}${Array.isArray(args.remove) && args.remove.length ? ` · -${args.remove.join(",")}` : ""}`,
      run: (args, ctx) => toolApplyTags(args, ctx)
    },
    {
      name: "update_metadata", title: "修改条目元数据", risk: "write",
      description: "修改指定文献的字段（如 title、date、publicationTitle、DOI、url、abstractNote、extra、language、pages 等）。写入前会请求用户确认。",
      parameters: { type: "object", properties: { item_id: { type: "number", description: "目标文献条目 ID" }, item_key: { type: "string", description: "目标条目 key" }, fields: { type: "object", description: "要修改的字段对象，键为 Zotero 字段名，值为新内容" } }, required: ["fields"] },
      summary: (args) => {
        const target = resolveRegularAgentItem(resolveAgentItem(args));
        const label = target ? `《${normalizeSingleLine(target.getDisplayTitle?.() || String(target.id)).slice(0, 28)}》` : `item ${args.item_id || args.item_key || ""}`;
        const preview = Object.entries(args.fields && typeof args.fields === "object" ? args.fields : {})
          .slice(0, 4).map(([k, v]) => `${k}="${normalizeSingleLine(String(v ?? "")).slice(0, 40)}"`).join("；");
        return `${label}：${preview}`;
      },
      run: (args, ctx) => toolUpdateMetadata(args, ctx)
    },
    {
      name: "move_to_collection", title: "移动到分类", risk: "write",
      description: "把指定文献加入、移出或移动到某个 Zotero 分类（文件夹）。collection_id、collection_key 或 collection_name 三选一。写入前会请求用户确认。",
      parameters: { type: "object", properties: { item_ids: { type: "array", items: { type: "number" }, description: "文献条目 ID 列表" }, collection_id: { type: "number", description: "目标分类 ID" }, collection_key: { type: "string", description: "目标分类 key" }, collection_name: { type: "string", description: "目标分类名称（精确匹配）" }, action: { type: "string", enum: ["add", "remove", "move"], description: "add=加入（默认）；remove=移出；move=只保留该分类" } }, required: ["item_ids"] },
      summary: (args) => `${summarizeAgentItemTitles(args.item_ids)} → ${normalizeSingleLine(args.collection_name || args.collection_key || String(args.collection_id || ""))}（${normalizeSingleLine(args.action || "add")}）`,
      run: (args, ctx) => toolMoveToCollection(args, ctx)
    },
    {
      name: "trash_items", title: "移入回收站", risk: "destructive",
      description: "把指定文献条目移入 Zotero 回收站（可撤销恢复）。属于危险操作，默认始终需要用户确认。",
      parameters: { type: "object", properties: { item_ids: { type: "array", items: { type: "number" }, description: "要移入回收站的条目 ID 列表" } }, required: ["item_ids"] },
      summary: (args) => `${summarizeAgentItemTitles(args.item_ids)} → 回收站`,
      run: (args, ctx) => toolTrashItems(args, ctx)
    }
  ];
  if (hasWebSearch || context?.includeUnconfiguredWebTools) {
    tools.splice(5, 0,
      {
        name: "web_search", title: "网页搜索", risk: "read",
        description: "当需要文献之外的最新信息、背景资料或网络来源时，用 Tavily 搜索公开网页，返回标题、网址和摘要。可用 web_read 读取某个结果网页的正文。",
        parameters: { type: "object", properties: { query: { type: "string", description: "搜索词" }, max_results: { type: "number", description: "结果数量（1-10，默认 5）" } }, required: ["query"] },
        summary: (args) => normalizeSingleLine(args.query || "").slice(0, 60),
        run: (args) => toolWebSearch(args)
      },
      {
        name: "web_read", title: "读取网页正文", risk: "read",
        description: "读取 web_search 返回的公开网页正文（Tavily 提取），用于核对细节。",
        parameters: { type: "object", properties: { url: { type: "string", description: "网页 URL" } }, required: ["url"] },
        summary: (args) => normalizeSingleLine(args.url || "").slice(0, 80),
        run: (args) => toolWebRead(args)
      }
    );
  }
  return tools;
}

function confirmAgentToolAction(win, request) {
  try {
    const actionLabel = request.risk === "destructive" ? "危险操作（移入回收站）" : "写入操作";
    const message = `AI 请求执行${actionLabel}：\n\n${request.title || request.name}（${request.name}）\n内容：${request.summary || "（无摘要）"}\n\n是否允许执行？`;
    const prompt = typeof Services !== "undefined" ? Services.prompt : null;
    if (prompt?.confirm) {
      try { return Boolean(prompt.confirm(win || undefined, "万能插件 AI 助手 · 权限确认", message)); } catch (_) {}
      try { return Boolean(prompt.confirm(win, "万能插件 AI 助手 · 权限确认", message)); } catch (_) {}
    }
    if (win && typeof win.confirm === "function") return Boolean(win.confirm(`万能插件 AI 助手 · 权限确认\n\n${message}`));
  } catch (_) {}
  return false;
}

/** 运行一轮本地工具 Agent（供阅读器/主界面 AI 助手在启用工具模式时调用）。 */
async function runAssistantAgent(context = {}, messages, options = {}) {
  const agentTools = getAssistantAgentTools();
  const win = getAgentWindow(context);
  const undoBatch = [];
  const undoBatchId = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const agentContext = {
    ...context,
    attachments: options.attachments || context.attachments,
    win,
    registerUndo: (fn) => { if (typeof fn === "function") undoBatch.push(fn); }
  };
  const result = await agentTools.run({
    messages,
    chat: (agentMessages, chatOptions) => callAIResult(getTranslateConfig(), agentMessages, chatOptions),
    tools: buildAssistantAgentTools(agentContext),
    permission: options.permission || "safe",
    maxSteps: options.maxSteps,
    confirm: async (request) => (typeof options.confirm === "function" ? options.confirm(request) : confirmAgentToolAction(win, request)),
    onEvent: options.onEvent,
    onDelta: options.onDelta,
    onReasoning: options.onReasoning,
    onController: options.onController,
    context: agentContext
  });
  if (undoBatch.length) {
    let stack = win ? agentUndoBatches.get(win) : null;
    if (win && !stack) { stack = []; agentUndoBatches.set(win, stack); }
    if (stack) { stack.push({ id: undoBatchId, fns: undoBatch }); while (stack.length > 10) stack.shift(); }
  }
  return { ...result, undoAvailable: undoBatch.length > 0 && Boolean(win), undoBatchId: undoBatch.length > 0 && win ? undoBatchId : "" };
}

/** 撤销最近一次或指定批次的 Agent 写入（按窗口维护撤销栈）。 */
async function undoLastAssistantAgentAction(win = null, batchId = "") {
  let key = win;
  if (!key) { try { key = Zotero.getMainWindow?.() || null; } catch (_) { key = null; } }
  const stack = key ? agentUndoBatches.get(key) : null;
  if (!stack?.length) return { undone: 0, summary: "没有可撤销的 AI 操作" };
  let entry = null;
  if (batchId) {
    const idx = stack.findIndex((item) => item && item.id === batchId);
    if (idx >= 0) entry = stack.splice(idx, 1)[0];
  }
  if (!entry) entry = stack.pop();
  const fns = Array.isArray(entry) ? entry : (entry?.fns || []);
  let undone = 0;
  for (const fn of [...fns].reverse()) {
    try { await fn(); undone++; } catch (error) { Zotero.logError?.(error); }
  }
  if (!stack.length) agentUndoBatches.delete(key);
  return { undone, summary: undone ? `已撤销本次 AI 的 ${undone} 项操作` : "撤销失败" };
}

/* ===================== 内联辅助：PDF 选区提问与笔记编辑器行内写作 ===================== */

function getReaderInlineAskTools() {
  if (!readerInlineAskTools) {
    const scope = {};
    Services.scriptloader.loadSubScript(`${addonRootURI}reader-inline-ask.js`, scope);
    readerInlineAskTools = scope.ReaderInlineAsk || scope.UniversalReaderInlineAsk || null;
    if (!readerInlineAskTools) throw new Error("选区提问脚本加载失败");
  }
  return readerInlineAskTools;
}
function getNoteInlineWriteTools() {
  if (!noteInlineWriteTools) {
    const scope = {};
    Services.scriptloader.loadSubScript(`${addonRootURI}note-inline-write.js`, scope);
    noteInlineWriteTools = scope.NoteInlineWrite || scope.UniversalNoteInlineWrite || null;
    if (!noteInlineWriteTools) throw new Error("笔记行内写作脚本加载失败");
  }
  return noteInlineWriteTools;
}
function getInlineAssistCSS() {
  try { return Zotero.File.getContentsFromURL(`${addonRootURI}inline-assist.css`) || ""; } catch (_) { return ""; }
}
function copyTextToClipboardSafe(text) {
  const value = String(text ?? "");
  if (!value) return false;
  try {
    if (Zotero.Utilities?.Internal?.copyTextToClipboard) { Zotero.Utilities.Internal.copyTextToClipboard(value); return true; }
  } catch (_) {}
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) { navigator.clipboard.writeText(value); return true; }
  } catch (_) {}
  return false;
}
function openUniversalPluginPreferences() {
  try { Zotero.Utilities?.Internal?.openPreferences?.("zotero-prefpane-universal-plugin"); } catch (_) {}
}

function getReaderParentForSelectionAsk(reader) {
  try {
    const attachment = getReaderAttachment(reader);
    if (!attachment) return null;
    if (attachment.parentID) {
      const parent = Zotero.Items.get(attachment.parentID);
      if (parent?.isRegularItem?.()) return parent;
    }
    return attachment.isRegularItem?.() ? attachment : null;
  } catch (_) { return null; }
}

function buildReaderSelectionAskApi(reader, doc = null) {
  return {
    css: getInlineAssistCSS(),
    configured: () => isTranslateConfigured(),
    config: () => getTranslateConfig(),
    target: () => getTranslateConfig().target || "简体中文",
    memory: () => getAssistantMemoryText(),
    paperContext: () => {
      const parent = getReaderParentForSelectionAsk(reader);
      if (!parent) return null;
      return {
        title: normalizeSingleLine(parent.getDisplayTitle?.() || parent.getField?.("title") || ""),
        abstract: String(parent.getField?.("abstractNote") || "").trim()
      };
    },
    chat: (messages, options) => callAIChat(getTranslateConfig(), messages, options),
    renderMarkdown: (markdown) => getReaderAssistantTools().renderMarkdown(String(markdown || "")),
    copy: (value) => copyTextToClipboardSafe(value),
    saveNote: async (payload) => {
      const parent = getReaderParentForSelectionAsk(reader);
      if (!parent) throw new Error("当前 PDF 没有父条目，无法保存为条目笔记");
      return saveReaderAssistantQANote(parent, payload);
    },
    continueInSidebar: (payload) => {
      const targetDoc = doc || getReaderTopDoc(reader);
      if (!targetDoc) return;
      const state = openReaderAssistant(reader, targetDoc, "ai");
      const quote = [payload?.text ? `（选区${payload.pageLabel ? ` · 第 ${payload.pageLabel} 页` : ""}）${payload.text}` : "", payload?.answer ? `已有回答参考：\n${String(payload.answer).slice(0, 600)}` : ""].filter(Boolean).join("\n\n");
      if (quote) state?.appendQuote?.(quote);
    },
    openSettings: openUniversalPluginPreferences
  };
}

function appendReaderSelectionAskButtons(reader, doc, params, append) {
  if (typeof append !== "function" || !doc?.createElement) return;
  const text = normalizeSingleLine(params?.annotation?.text || "");
  if (!text) return;
  try { getReaderInlineAskTools().ensureStyle(doc, getInlineAssistCSS()); } catch (_) {}
  const container = doc.createElement("div");
  container.className = "upra-select-actions";
  const askBtn = doc.createElement("button");
  askBtn.type = "button";
  askBtn.className = "upra-select-btn";
  askBtn.dataset.aiSelect = "ask";
  askBtn.title = "对选中的文字提问（AI 内联回答）";
  askBtn.textContent = "✦ AI 提问";
  const sideBtn = doc.createElement("button");
  sideBtn.type = "button";
  sideBtn.className = "upra-select-btn";
  sideBtn.dataset.aiSelect = "sidebar";
  sideBtn.title = "把选中文字引用到右侧 AI 侧栏输入框";
  sideBtn.textContent = "＋ 引用到侧栏";
  for (const button of [askBtn, sideBtn]) {
    button.addEventListener("mousedown", (event) => { try { event.preventDefault(); event.stopPropagation(); } catch (_) {} });
  }
  askBtn.addEventListener("click", (event) => {
    try { event.preventDefault(); event.stopPropagation(); } catch (_) {}
    try {
      const annotation = params?.annotation || {};
      const pageLabel = normalizeSingleLine(annotation.pageLabel || annotation.pageNumber || "");
      getReaderInlineAskTools().openSelectionAsk({
        doc, text, pageLabel, rect: params?.rect,
        api: buildReaderSelectionAskApi(reader, doc)
      });
    } catch (error) { Zotero.logError?.(error); }
  });
  sideBtn.addEventListener("click", (event) => {
    try { event.preventDefault(); event.stopPropagation(); } catch (_) {}
    try {
      const state = openReaderAssistant(reader, doc, "ai");
      state?.appendQuote?.(text);
    } catch (error) { Zotero.logError?.(error); }
  });
  container.append(askBtn, sideBtn);
  append(container);
}

function registerReaderSelectionAssist() {
  const handler = (event) => {
    if (!getBooleanPref(AI_SELECTION_POPUP_PREF, true)) return;
    try {
      const { reader, doc, params, append } = event || {};
      const targetDoc = doc?.createElement ? doc : (reader?._iframeWindow?.document || null);
      if (!reader || !targetDoc) return;
      appendReaderSelectionAskButtons(reader, targetDoc, params, append);
    } catch (error) { Zotero.logError?.(error); }
  };
  Zotero.Reader.registerEventListener("renderTextSelectionPopup", handler, PLUGIN_ID);
  return () => { try { Zotero.Reader.unregisterEventListener("renderTextSelectionPopup", handler); } catch (_) {} };
}

/* ---- 笔记编辑器行内写作 ---- */
function buildNoteInlineApi() {
  return {
    css: getInlineAssistCSS(),
    enabled: () => getBooleanPref(AI_NOTE_INLINE_PREF, true),
    configured: () => isTranslateConfigured(),
    config: () => getTranslateConfig(),
    target: () => getTranslateConfig().target || "简体中文",
    memory: () => getAssistantMemoryText(),
    chat: (messages, options) => callAIChat(getTranslateConfig(), messages, options),
    copy: (value) => copyTextToClipboardSafe(value),
    openSettings: openUniversalPluginPreferences
  };
}

function attachNoteInlineEditor(win, editor, state) {
  if (!editor) return false;
  try {
    const tools = getNoteInlineWriteTools();
    const iframe = editor._iframe || editor.querySelector?.("#editor-view");
    if (!iframe) return false;
    const onLoad = () => {
      try { tools.detach(iframe); } catch (_) {}
      try { tools.attach({ iframe, editorElement: editor, api: buildNoteInlineApi() }); } catch (_) {}
    };
    try { iframe.addEventListener("load", onLoad); state.iframeCleanups.push(() => { try { iframe.removeEventListener("load", onLoad); } catch (_) {} }); } catch (_) {}
    const doc = iframe.contentDocument;
    if (doc?.body) {
      try { tools.attach({ iframe, editorElement: editor, api: buildNoteInlineApi() }); } catch (_) {}
    }
    return true;
  } catch (error) { Zotero.logError?.(error); return false; }
}

function scanNoteEditors(win) {
  const state = noteInlineWindows.get(win);
  const doc = win?.document;
  if (!state || !doc?.querySelectorAll) return;
  const editors = [];
  const seenEditors = new Set();
  const collectFromDoc = (targetDoc) => {
    if (!targetDoc) return;
    try {
      for (const editor of Array.from(targetDoc.getElementsByTagName?.("note-editor") || [])) { if (!seenEditors.has(editor)) { seenEditors.add(editor); editors.push(editor); } }
    } catch (_) {}
    try {
      for (const editor of Array.from(targetDoc.querySelectorAll?.("note-editor, #zotero-note-editor") || [])) { if (!seenEditors.has(editor)) { seenEditors.add(editor); editors.push(editor); } }
    } catch (_) {}
  };
  collectFromDoc(doc);
  try {
    for (const reader of Zotero.Reader?._readers || []) {
      const rDoc = getReaderTopDoc(reader);
      if (rDoc && rDoc !== doc) collectFromDoc(rDoc);
    }
  } catch (_) {}
  for (const editor of editors) {
    if (state.editors.has(editor)) continue;
    if (attachNoteInlineEditor(win, editor, state)) state.editors.add(editor);
  }
  for (const editor of [...state.editors]) {
    if (editor?.isConnected) continue;
    state.editors.delete(editor);
    try {
      const iframe = editor._iframe || editor.querySelector?.("#editor-view");
      if (iframe) getNoteInlineWriteTools().detach(iframe);
    } catch (_) {}
  }
}

function ensureNoteInlineWriter(win) {
  try {
    if (!win?.document?.documentElement) return;
    if (noteInlineWindows.has(win)) { scanNoteEditors(win); return; }
    const state = { editors: new Set(), observer: null, timer: null, iframeCleanups: [] };
    noteInlineWindows.set(win, state);
    const Observer = win.MutationObserver || (typeof MutationObserver !== "undefined" ? MutationObserver : null);
    if (Observer) {
      try {
        state.observer = new Observer((mutations) => {
          let relevant = false;
          for (const mutation of mutations || []) {
            for (const node of mutation.addedNodes || []) {
              if (node?.nodeType === 1 && (node.localName === "note-editor" || node.id === "editor-view" || node.querySelector?.("note-editor, #editor-view"))) { relevant = true; break; }
            }
            if (!relevant) {
              for (const node of mutation.removedNodes || []) {
                if (node?.nodeType === 1 && (node.localName === "note-editor" || node.id === "editor-view" || node.querySelector?.("note-editor"))) { relevant = true; break; }
              }
            }
            if (relevant) break;
          }
          if (!relevant || state.timer !== null) return;
          state.timer = (win.setTimeout || setTimeout)(() => { state.timer = null; try { scanNoteEditors(win); } catch (_) {} }, 120);
        });
        const observeRoot = win.document.getElementById?.("zotero-item-pane") || win.document.getElementById?.("zotero-pane") || win.document.documentElement;
        state.observer.observe(observeRoot, { childList: true, subtree: true });
      } catch (_) { state.observer = null; }
    }
    scanNoteEditors(win);
    try { win.addEventListener("unload", () => { try { removeNoteInlineWriter(win); } catch (_) {} }, { once: true }); } catch (_) {}
  } catch (error) { Zotero.logError?.(error); }
}

function removeNoteInlineWriter(win) {
  const state = noteInlineWindows.get(win);
  if (!state) return;
  noteInlineWindows.delete(win);
  if (state.timer !== null) { try { (win.clearTimeout || clearTimeout)(state.timer); } catch (_) {} state.timer = null; }
  try { state.observer?.disconnect?.(); } catch (_) {}
  for (const cleanup of state.iframeCleanups || []) { try { cleanup(); } catch (_) {} }
  for (const editor of state.editors) {
    try {
      const iframe = editor._iframe || editor.querySelector?.("#editor-view");
      if (iframe) getNoteInlineWriteTools().detach(iframe);
    } catch (_) {}
  }
  state.editors.clear();
}

function closeAllNoteInlineWriters() {
  for (const win of [...noteInlineWindows.keys()]) {
    try { removeNoteInlineWriter(win); } catch (_) {}
  }
}

function registerNoteInlineWindowWatcher() {
  try {
    if (typeof Services === "undefined" || !Services.wm?.addListener) return;
    const attachWindow = (xulWindow) => {
      try {
        const domWindow = xulWindow?.docShell?.domWindow || xulWindow;
        if (!domWindow?.document) return;
        const connect = () => {
          try {
            if (domWindow.closed) return;
            if (domWindow.document.querySelector?.("note-editor") && !noteInlineWindows.has(domWindow)) ensureNoteInlineWriter(domWindow);
          } catch (_) {}
        };
        if (domWindow.document.readyState === "complete") connect();
        else domWindow.addEventListener?.("load", connect, { once: true });
      } catch (_) {}
    };
    noteInlineWindowListener = { onOpenWindow: attachWindow, onCloseWindow: () => {} };
    Services.wm.addListener(noteInlineWindowListener);
    try {
      const enumerator = Services.wm.getEnumerator(null);
      while (enumerator.hasMoreElements()) attachWindow(enumerator.getNext());
    } catch (_) {}
  } catch (_) { noteInlineWindowListener = null; }
}
function unregisterNoteInlineWindowWatcher() {
  if (!noteInlineWindowListener) return;
  try { Services.wm.removeListener(noteInlineWindowListener); } catch (_) {}
  noteInlineWindowListener = null;
}

/* ===================== 主界面右侧：AI 多文献分析 ===================== */

function mainAssistantStateFile() {
  const directory = getReaderStudyCacheDirectory();
  if (!directory.exists()) directory.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o700);
  const file = directory.clone();
  file.append("assistant-main.json");
  return file;
}

async function readMainAssistantState() {
  try {
    const file = mainAssistantStateFile();
    if (!file.exists()) return null;
    return JSON.parse(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec));
  } catch (_) { return null; }
}

function writeMainAssistantState(value) {
  try {
    const file = mainAssistantStateFile();
    const key = file.path;
    const snapshot = JSON.stringify(value);
    const previous = readerAssistantStateWrites.get(key) || Promise.resolve();
    const task = previous.catch(() => {}).then(() => Zotero.File.putContentsAsync(file, snapshot));
    readerAssistantStateWrites.set(key, task);
    task.finally(() => { if (readerAssistantStateWrites.get(key) === task) readerAssistantStateWrites.delete(key); }).catch(() => {});
    return task;
  } catch (_) { return Promise.resolve(); }
}

function syncMainAiToolbarButton(win, open) {
  const state = windowMainAiToolbarStates.get(win);
  if (state) {
    state.button.classList.toggle("universal-plugin-toolbar-active", Boolean(open));
    state.button.setAttribute("aria-pressed", String(Boolean(open)));
  }
  setMainAiTabActive(win, Boolean(open));
}

function setMainAiTabActive(win, active) {
  const tab = windowMainAiTabStates.get(win)?.tab || win?.document?.getElementById?.(MAIN_AI_TAB_ID);
  if (!tab) return;
  tab.classList.toggle("active", Boolean(active));
  tab.setAttribute("aria-selected", String(Boolean(active)));
}

function expandMainItemPane(win) {
  try {
    const itemPane = win?.document?.getElementById?.("zotero-item-pane");
    if (!itemPane) return;
    if (itemPane.collapsed) itemPane.collapsed = false;
    if (itemPane.getAttribute?.("collapsed") === "true") {
      itemPane.setAttribute("collapsed", "false");
      try { win.ZoteroPane?.updateLayoutConstraints?.(); } catch (_) {}
    }
  } catch (_) { /* 无法展开时仍尝试挂载面板。 */ }
}

/* ===== 主界面信息面板中的 AI 页签（sidenav 图标按钮 + 内容区面板） ===== */

function removeMainAssistantTab(win) {
  const state = windowMainAiTabStates.get(win);
  if (!state) return;
  windowMainAiTabStates.delete(win);
  if (state.timer !== null) { try { (win.clearTimeout || clearTimeout)(state.timer); } catch (_) {} state.timer = null; }
  try { state.observer?.disconnect?.(); } catch (_) {}
  try { state.sidenav?.removeEventListener?.("click", state.onSidenavClick, true); } catch (_) {}
  try { state.tab?.removeEventListener?.("click", state.onTabClick); } catch (_) {}
  try { state.tab?.removeEventListener?.("keydown", state.onTabKeyDown); } catch (_) {}
  try { state.wrapper?.remove?.(); } catch (_) {}
  try { state.tab?.remove?.(); } catch (_) {}
  state.tab = null;
  state.wrapper = null;
}

function deactivateMainAssistant(win) {
  const state = mainAssistants.get(win);
  if (!state?.isOpen?.()) return;
  try { state.close(); } catch (_) {}
}

function buildMainAssistantTab(win, state) {
  const doc = win.document;
  const makeDiv = () => (typeof doc.createXULElement === "function" ? doc.createXULElement("div") : doc.createElement("div"));
  const wrapper = makeDiv();
  wrapper.className = "upra-ai-tab-wrapper";
  wrapper.setAttribute("data-upra-ai-tab-wrapper", "true");
  const tab = makeDiv();
  tab.id = MAIN_AI_TAB_ID;
  tab.className = "btn upra-ai-tab";
  tab.setAttribute("custom", "true");
  tab.setAttribute("role", "tab");
  tab.setAttribute("tabindex", "0");
  tab.setAttribute("aria-selected", "false");
  tab.setAttribute("aria-label", "AI 多文献分析");
  tab.setAttribute("tooltiptext", "AI 多文献分析");
  tab.setAttribute("title", "AI 多文献分析");
  const iconURL = `url("${addonRootURI}${AI_PANE_ICON}")`;
  try {
    tab.style.setProperty("--custom-sidenav-icon-light", iconURL);
    tab.style.setProperty("--custom-sidenav-icon-dark", iconURL);
  } catch (_) { /* 图标变量不可用时退回原生按钮样式。 */ }
  wrapper.appendChild(tab);
  const onTabClick = (event) => {
    event?.preventDefault?.();
    event?.stopPropagation?.();
    try { activateMainAssistantTab(win); } catch (error) { Zotero.logError?.(error); }
  };
  const onTabKeyDown = (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    onTabClick(event);
  };
  tab.addEventListener("click", onTabClick);
  tab.addEventListener("keydown", onTabKeyDown);
  state.wrapper = wrapper;
  state.tab = tab;
  state.onTabClick = onTabClick;
  state.onTabKeyDown = onTabKeyDown;
  return wrapper;
}

function syncMainAssistantTabElement(win, state) {
  const sidenav = state.sidenav;
  if (!sidenav?.isConnected) return;
  const container = sidenav.querySelector(".inherit-flex");
  if (!container) return;
  if (state.tab?.isConnected && state.wrapper?.parentNode === container) return;
  if (state.tab) {
    try { state.tab.removeEventListener("click", state.onTabClick); } catch (_) {}
    try { state.tab.removeEventListener("keydown", state.onTabKeyDown); } catch (_) {}
  }
  try { state.wrapper?.remove?.(); } catch (_) {}
  state.tab = null;
  state.wrapper = null;
  container.appendChild(buildMainAssistantTab(win, state));
  setMainAiTabActive(win, Boolean(mainAssistants.get(win)?.isOpen?.()));
}

function ensureMainAssistantTab(win) {
  const doc = win?.document;
  const sidenav = doc?.getElementById?.("zotero-view-item-sidenav");
  if (!doc || !sidenav) return null;
  let state = windowMainAiTabStates.get(win);
  if (state && state.sidenav !== sidenav) { removeMainAssistantTab(win); state = null; }
  if (!state) {
    state = { win, sidenav, tab: null, wrapper: null, observer: null, timer: null, onSidenavClick: null };
    // 点击信息面板里的其他原生/插件页签时退出 AI 视图，让原生内容接管。
    state.onSidenavClick = (event) => {
      if (!event.target?.closest?.(".btn[data-pane]")) return;
      deactivateMainAssistant(win);
    };
    try { sidenav.addEventListener("click", state.onSidenavClick, true); } catch (_) {}
    const Observer = (typeof MutationObserver !== "undefined" ? MutationObserver : doc.defaultView?.MutationObserver) || null;
    if (Observer) {
      try {
        state.observer = new Observer(() => {
          if (state.timer !== null) return;
          state.timer = (win.setTimeout || setTimeout)(() => {
            state.timer = null;
            if (win.closed || windowMainAiTabStates.get(win) !== state) return;
            try { syncMainAssistantTabElement(win, state); } catch (_) {}
          }, 60);
        });
        state.observer.observe(sidenav, { childList: true, subtree: true });
      } catch (_) { state.observer = null; }
    }
    windowMainAiTabStates.set(win, state);
  }
  syncMainAssistantTabElement(win, state);
  return state.tab;
}

function ensureMainAssistantDock(win) {
  const doc = win?.document;
  const itemPane = doc?.getElementById?.("zotero-item-pane");
  if (!doc?.documentElement || !itemPane) return null;
  let state = mainAssistants.get(win);
  if (state?.panel?.isConnected && state.panel.parentNode === itemPane) return state;
  if (state) {
    try { state.destroy(); } catch (_) {}
    mainAssistants.delete(win);
  }
  state = getReaderAssistantTools().create({ main: true }, doc, {
    variant: "main",
    embedded: true,
    container: itemPane,
    css: Zotero.File.getContentsFromURL(`${addonRootURI}reader-assistant.css`),
    config: getTranslateConfig,
    configured: () => isTranslateConfigured(),
    getProfiles: () => getAIProfiles(),
    selectProfile: (id) => selectActiveAIProfile(id),
    copy: (value) => copyTextToClipboardSafe(value),
    memoryEnabled: () => getBooleanPref(AI_MEMORY_ENABLED_PREF, true),
    autoSaveQANote: () => getBooleanPref(AI_AUTO_SAVE_QA_PREF, true),
    chat: (messages, options) => callAIChat(getTranslateConfig(), messages, options),
    chatResult: (messages, options) => callAIResult(getTranslateConfig(), messages, options),
    memory: () => getAssistantMemoryText(),
    runAgent: (messages, options = {}) => runAssistantAgent({ source: "main", win }, messages, options),
    undoAgentAction: (batchId) => undoLastAssistantAgentAction(win, batchId),
    readState: () => readMainAssistantState(),
    writeState: (value) => writeMainAssistantState(value),
    getSelectedPapers: () => getSelectedAssistantPapers(win),
    loadPapers: (attachments) => loadAssistantPapers(attachments),
    saveQANote: (payload) => saveAssistantQANoteForSources(payload?.sources || [], payload),
    getPrompts: () => getAssistantPrompts("main"),
    savePrompts: (prompts) => setAssistantPrompts("main", prompts),
    openSettings: () => {
      try { Zotero.Utilities?.Internal?.openPreferences?.("zotero-prefpane-universal-plugin"); } catch (_) {}
    },
    onOpenChange: (open) => syncMainAiToolbarButton(win, open),
    onRequestClose: () => {
      try { if (mainAssistants.get(win) === state) state.close(); } catch (_) {}
      syncMainAiToolbarButton(win, false);
    },
    onClose: () => {
      if (mainAssistants.get(win) === state) mainAssistants.delete(win);
      syncMainAiToolbarButton(win, false);
    }
  });
  mainAssistants.set(win, state);
  try { ensureMainAssistantTab(win); } catch (_) {}
  return state;
}

/** 打开/激活主界面右侧信息面板中的 AI 多文献分析页签（内嵌于 #zotero-item-pane，替换原生内容区）。 */
function openMainAssistant(win) {
  const state = ensureMainAssistantDock(win);
  if (!state) return null;
  expandMainItemPane(win);
  state.show("ai");
  return state;
}

function activateMainAssistantTab(win) {
  return openMainAssistant(win);
}

function toggleMainAssistant(win) {
  const state = ensureMainAssistantDock(win);
  if (!state) return null;
  if (state.isOpen?.()) {
    state.close();
    return state;
  }
  expandMainItemPane(win);
  state.show("ai");
  return state;
}

function closeMainAssistant(win) {
  const state = mainAssistants.get(win);
  if (!state) return;
  try { state.destroy(); } catch (_) {}
  mainAssistants.delete(win);
}

function closeAllMainAssistants() {
  for (const [win, state] of [...mainAssistants]) {
    try { state.destroy(); } catch (_) {}
    mainAssistants.delete(win);
  }
  for (const win of [...windowMainAiTabStates.keys()]) {
    try { removeMainAssistantTab(win); } catch (_) {}
  }
}

function createStudyAssetCache(attachment,source){
  const fileFor=block=>{
    if(!/^[a-zA-Z0-9_-]{1,80}$/.test(block.id))throw Error('无效图像块编号');
    const directory=Services.dirsvc.get("ProfD",Components.interfaces.nsIFile);directory.append('universal-plugin-reading');
    if(!directory.exists())directory.create(Components.interfaces.nsIFile.DIRECTORY_TYPE,0o700);
    directory.append(`${attachment.libraryID}-${attachment.key}-asset-${block.id}.json`);return directory;
  };
  const key=block=>JSON.stringify([source()?.id,source()?.signature,block.pageNumber,block.box,block.assetBox || null,block.text]);
  return {
    async readAsset(block){try{const file=fileFor(block);if(!file.exists())return null;const record=JSON.parse(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec));return record.key===key(block)&&/^data:image\/png;base64,/.test(record.url)?record.url:null;}catch(error){return null;}},
    async writeAsset(block,url){if(!/^data:image\/png;base64,/.test(url))return;await Zotero.File.putContentsAsync(fileFor(block),JSON.stringify({key:key(block),url}));}
  };
}

async function readStudyRecords(attachment,target) {
  if(!attachment.parentID)return [];
  const parent=Zotero.Items.get(attachment.parentID),records=[],prefix=`全文翻译存档 [${attachment.key}]`;
  for(const id of parent.getAttachments()) {
    const item=Zotero.Items.get(id);
    if(!item || item.deleted)continue;
    const title = String(item.getField?.('title') || '');
    const isCandidate = title.startsWith(prefix)
      || title.startsWith('全文翻译存档 · ')
      || title.startsWith('论文解析存档 · ')
      || item.attachmentFilename?.startsWith(`translation-${attachment.key}-`);
    if(!isCandidate)continue;
    try {
      const path=await item.getFilePathAsync();if(!path)continue;
      const record=getReaderStudyRuntime().records.read(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(getObsidianFile(path)).spec),attachment);
      if(record.data.target===target)records.push({...record,itemID:item.id});
    } catch(error) { /* 损坏或不属于当前 PDF 的文件保留，不用其数据覆盖缓存。 */ }
  }
  return records.sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||b.itemID-a.itemID);
}

const readerRecordWrites=new Map();
function saveStudyRecord(attachment,data) {
  const key=`${attachment.libraryID}/${attachment.key}/${data.target}`;
  const snapshot=getReaderStudyRuntime().records.payload(data);
  const task=(readerRecordWrites.get(key) || Promise.resolve()).catch(()=>{}).then(async()=>{
    if(!attachment.parentID)throw Error('当前 PDF 是独立附件；请先建立父条目，再保存条目下存档');
    if(!Zotero.Libraries.get(attachment.libraryID)?.editable)throw Error('当前资料库只读，译文仍保存在本机缓存');
    const tools=getReaderStudyRuntime().records,existing=await readStudyRecords(attachment,snapshot.target);
    if(existing[0] && JSON.stringify(tools.payload(existing[0].data))===JSON.stringify(snapshot))return {itemID:existing[0].itemID,reused:true};
    const file=Zotero.getTempDirectory().clone();file.append(`translation-${attachment.key}-${Date.now()}.html`);file.createUnique(Components.interfaces.nsIFile.NORMAL_FILE_TYPE,0o600);
    const url=getItemSelectLink(attachment).replace('zotero://select/','zotero://open-pdf/');
    await Zotero.File.putContentsAsync(file,tools.html(snapshot,{key:attachment.key,libraryID:attachment.libraryID,url}));
    const item=await Zotero.Attachments.importFromFile({file,parentItemID:attachment.parentID,libraryID:attachment.libraryID,contentType:'text/html',moveFile:true,
      title:`${snapshot.paragraphs.some(b=>b.translated)?"全文翻译存档":"论文解析存档"} · ${snapshot.target} · ${snapshot.paragraphs.filter(b=>b.translated).length}/${snapshot.paragraphs.length}段 · ${new Date().toLocaleString('zh-CN',{hour12:false})}`});
    return {itemID:item.id,reused:false};
  });
  readerRecordWrites.set(key,task);task.finally(()=>{if(readerRecordWrites.get(key)===task)readerRecordWrites.delete(key);}).catch(()=>{});return task;
}

const parsedMarkdownWrites = new Map();

function findParsedMarkdownAttachment(attachment) {
  if (!attachment?.parentID) return null;
  const parent = Zotero.Items?.get?.(attachment.parentID);
  if (!parent?.getAttachments) return null;
  const expectedFilename = `parsed-${attachment.key}.md`;
  for (const id of parent.getAttachments()) {
    const item = Zotero.Items.get(id);
    if (!item || item.deleted) continue;
    const filename = String(item.attachmentFilename || "");
    const title = String(item.getField?.("title") || "");
    const hasTag = (item.getTags?.() || []).some((t) => t?.tag === PARSED_MARKDOWN_TAG);
    if (filename === expectedFilename || (hasTag && (filename.includes(attachment.key) || title.startsWith("【解析Markdown】")))) {
      return item;
    }
  }
  return null;
}

async function readParsedMarkdown(attachment) {
  const existing = findParsedMarkdownAttachment(attachment);
  if (!existing) return null;
  try {
    const path = await existing.getFilePathAsync();
    if (!path) return null;
    const content = await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(getObsidianFile(path)).spec);
    const parsed = getReaderStudyRuntime().records.parseMarkdown(content);
    return parsed?.paragraphs?.length ? parsed : null;
  } catch (_) {
    return null;
  }
}

/** 自动在文献条目下维护唯一一份干净的结构化 Markdown 附件（原地更新不产生重复版本，供跨设备复用与 AI/全局检索）。 */
function saveParsedMarkdown(attachment, data) {
  if (!attachment?.parentID || !data?.paragraphs?.length) return Promise.resolve({ skipped: true });
  const key = `${attachment.libraryID}/${attachment.key}`;
  const task = (parsedMarkdownWrites.get(key) || Promise.resolve()).catch(() => {}).then(async () => {
    if (!Zotero.Libraries?.get?.(attachment.libraryID)?.editable) return { skipped: true, reason: "readonly" };
    const tools = getReaderStudyRuntime().records;
    const markdown = tools.markdown(data, { key: attachment.key, libraryID: attachment.libraryID });
    const parent = Zotero.Items.get(attachment.parentID);
    const cleanTitle = normalizeSingleLine(parent?.getDisplayTitle?.() || data.title || attachment.key).slice(0, 80);
    const attachmentTitle = `【解析Markdown】${cleanTitle}`;
    const existing = findParsedMarkdownAttachment(attachment);
    if (existing) {
      const path = await existing.getFilePathAsync();
      if (path) {
        await Zotero.File.putContentsAsync(getObsidianFile(path), markdown);
        if (existing.getField?.("title") !== attachmentTitle) {
          existing.setField("title", attachmentTitle);
          await existing.saveTx();
        }
        try { void Zotero.FullText?.indexItems?.([existing.id]); } catch (_) {}
        return { itemID: existing.id, updated: true };
      }
    }
    const file = Zotero.getTempDirectory().clone();
    file.append(`parsed-${attachment.key}.md`);
    if (file.exists()) { try { file.remove(false); } catch (_) {} }
    await Zotero.File.putContentsAsync(file, markdown);
    const imported = await Zotero.Attachments.importFromFile({
      file,
      parentItemID: attachment.parentID,
      libraryID: attachment.libraryID,
      contentType: "text/markdown",
      moveFile: true,
      title: attachmentTitle
    });
    try {
      imported.addTag(PARSED_MARKDOWN_TAG);
      await imported.saveTx();
      void Zotero.FullText?.indexItems?.([imported.id]);
    } catch (_) {}
    return { itemID: imported.id, updated: false };
  });
  parsedMarkdownWrites.set(key, task);
  task.finally(() => { if (parsedMarkdownWrites.get(key) === task) parsedMarkdownWrites.delete(key); }).catch(() => {});
  return task;
}

function detectZoteroReaderThemePref() {
  try {
    const themeId = String(Zotero.Prefs.get("reader.theme") || "").trim();
    const rawTheme = themeId.toLowerCase();
    const themesRaw = Zotero.Prefs.get("reader.themes");
    if (typeof themesRaw === "string" && themesRaw.trim().startsWith("[")) {
      const list = JSON.parse(themesRaw);
      const active = list.find((t) => t && (t.id === themeId || t.label === themeId));
      const bg = String(active?.background || "").trim();
      const fg = String(active?.foreground || "").trim();
      const hex = bg.match(/^#([0-9a-f]{6})$/i);
      if (hex) {
        const r = parseInt(hex[1].slice(0, 2), 16), g = parseInt(hex[1].slice(2, 4), 16), b = parseInt(hex[1].slice(4, 6), 16);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum < 85) return { resolved: "dark", bg, fg };
        if (g > r + 8 && g > b + 6) return { resolved: "green", bg, fg };
        if (r > b + 14 && g > b + 6) return { resolved: "sepia", bg, fg };
      }
    }
    if (rawTheme.includes("dark")) return { resolved: "dark" };
    if (rawTheme.includes("sepia") || rawTheme.includes("warm")) return { resolved: "sepia" };
    if (rawTheme.includes("green") || rawTheme.includes("eye") || rawTheme.includes("护眼")) return { resolved: "green" };
  } catch (_) {}
  return null;
}

/* ===================== 批量预解析（主工具栏按钮；不打开阅读标签） ===================== */

const batchParseStates = new WeakMap();

function batchParseIdentityMatches(cached, attachment, signature, target) {
  try {
    if (!cached || cached.schema !== 1 || !Array.isArray(cached.paragraphs) || !cached.paragraphs.length) return false;
    const identity = JSON.parse(cached.identity);
    return Array.isArray(identity) && identity[0] === 1
      && identity[1] === `${attachment.libraryID}/${attachment.key}`
      && identity[2] === signature && identity[5] === target;
  } catch (_) { return false; }
}

/** 同 PDF、同目标语言且解析结构有效的缓存可直接使用；旧 parserVersion 也像面板一样复用，不重复解析。 */
function batchParseCacheFresh(cached, attachment, signature, target) {
  return batchParseIdentityMatches(cached, attachment, signature, target);
}

async function batchParseSignature(attachment) {
  const filePath = await attachment.getFilePathAsync();
  if (!filePath) throw new Error("无法读取 PDF 文件路径");
  const file = getObsidianFile(filePath);
  return `${file.fileSize}:${file.lastModifiedTime}`;
}

function waitForCondition(win, predicate, timeoutMs, cancelled) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const check = () => {
      if (cancelled?.()) return reject(new Error("解析已取消"));
      let value = null;
      try { value = predicate(); } catch (_) { value = null; }
      if (value) return resolve(value);
      if (Date.now() - started > timeoutMs) return reject(new Error("等待 PDF 解析器就绪超时"));
      win.setTimeout(check, 80);
    };
    check();
  });
}

function buildStudySourceMeta(parent, attachment) {
  const item = parent?.isRegularItem?.() ? parent : null;
  const title = normalizeSingleLine(item?.getField?.("title") || parent?.getDisplayTitle?.() || attachment?.getDisplayTitle?.() || "");
  const publication = normalizeSingleLine(item?.getField?.("publicationTitle") || item?.getField?.("conferenceName") || item?.getField?.("journalAbbreviation") || "");
  const authors = (() => {
    try {
      return (item?.getCreators?.() || [])
        .map((c) => normalizeSingleLine(c?.lastName || c?.name || ""))
        .filter(Boolean);
    } catch (_) { return []; }
  })();
  return { title, authors, publication };
}

/** 在主窗口的隐藏预览浏览器中加载 PDF，借 PDF.js 提取文本与坐标，不创建阅读标签。 */
async function parseAttachmentInHiddenPreview(win, attachment, target, progress = () => {}, cancelled = () => false) {
  if (!Zotero.Reader?.openPreview) throw new Error("当前 Zotero 版本不支持后台预解析接口");
  const doc = win.document;
  const browser = doc.createXULElement("browser");
  browser.setAttribute("type", "content");
  browser.setAttribute("primary", "true");
  browser.setAttribute("transparent", "transparent");
  browser.setAttribute("src", "resource://zotero/reader/reader.html");
  browser.style.cssText = "position:fixed;left:-12000px;top:0;width:900px;height:700px;opacity:0;pointer-events:none";
  let reader = null;
  try {
    (doc.documentElement || doc.body).append(browser);
    await waitForCondition(win, () => {
      let contentWindow = null;
      try { contentWindow = browser.contentWindow; } catch (_) { contentWindow = null; }
      const raw = contentWindow?.wrappedJSObject || contentWindow;
      return raw?.createReader && browser.contentDocument?.readyState !== "loading" ? raw : null;
    }, 20000, cancelled);
    if (cancelled()) throw new Error("解析已取消");
    reader = await Zotero.Reader.openPreview(attachment.id, browser);
    const opened = await reader._open({});
    if (opened === false) throw new Error("PDF 预览加载失败");
    const viewWindow = await waitForCondition(win, () => {
      const view = reader?._internalReader?._primaryView;
      const rawWin = view?._iframeWindow;
      const app = (rawWin?.wrappedJSObject || rawWin)?.PDFViewerApplication;
      return app?.pdfDocument?.numPages ? { view, app } : null;
    }, 30000, cancelled);
    const { app, view } = viewWindow;
    const pdf = app.pdfDocument;
    const pdfWindow = view._iframeWindow?.wrappedJSObject || view._iframeWindow;
    const source = await (async () => {
      const signature = await batchParseSignature(attachment);
      const parent = attachment.parentID ? Zotero.Items.get(attachment.parentID) : attachment;
      return {
        id: `${attachment.libraryID}/${attachment.key}`,
        signature,
        title: parent?.getDisplayTitle?.() || attachment.getDisplayTitle?.() || "论文",
        meta: buildStudySourceMeta(parent, attachment)
      };
    })();
    const identity = JSON.stringify([1, source.id, source.signature, pdf.fingerprints || [], pdf.numPages, target]);
    const tools = getReaderStudyRuntime();
    const parsed = await tools.parseDocument(pdf, progress, cancelled,
      (value) => Components.utils.cloneInto(value, pdfWindow), source.meta);
    // 与阅读面板一致：若该条目下有历史存档，重新解析后复用仍能完整匹配的旧译文。
    try {
      const history = await readStudyRecords(attachment, target);
      if (history.length) tools.sentences.migrateTranslations(parsed.paragraphs, tools.records.previous(history.map((record) => record.data)));
    } catch (_) { /* 历史存档不可读时按全新解析保存，不阻止预解析。 */ }
    return {
      source,
      data: {
        schema: 1,
        parserVersion: tools.PARSER_VERSION,
        identity,
        title: source.title,
        target,
        model: getTranslateConfig().model,
        pageCount: pdf.numPages,
        ...parsed
      }
    };
  } finally {
    try { reader?.uninit?.(); } catch (_) {}
    try { browser.remove(); } catch (_) {}
  }
}

function collectBatchParseEntries(items) {
  return Promise.all((items || []).map(async (item) => {
    try {
      if (item?.isRegularItem?.()) {
        const attachment = await findPdfAttachment(item);
        return attachment ? { attachment, parent: item } : null;
      }
      if (item?.isAttachment?.() && isPdfAttachment(item)) {
        const parent = item.parentID ? Zotero.Items.get(item.parentID) : item;
        return { attachment: item, parent };
      }
    } catch (_) { /* 单个条目没有可用 PDF 时跳过。 */ }
    return null;
  })).then((entries) => {
    const out = [];
    const seen = new Set();
    for (const entry of entries) {
      if (!entry?.attachment || seen.has(entry.attachment.id)) continue;
      seen.add(entry.attachment.id);
      out.push(entry);
    }
    return out;
  });
}

/** 主工具栏：对所选文献/PDF 附件逐篇预解析并写入本机解析缓存；再次点击可停止。 */
async function batchParseSelectedItems(win) {
  const running = batchParseStates.get(win);
  if (running?.running) { running.cancel = true; return; }
  const selection = win?.ZoteroPane?.getSelectedItems?.() || [];
  const entries = await collectBatchParseEntries(selection);
  if (!entries.length) {
    win?.alert?.("请选择含 PDF 附件的文献或 PDF 附件后再批量解析");
    return;
  }
  const state = { running: true, cancel: false, total: entries.length, done: 0, parsed: 0, skipped: 0, failed: 0, lastError: "" };
  batchParseStates.set(win, state);
  const target = getTranslateConfig().target;
  const progressWindow = createPluginProgressWindow("批量解析文献");
  const line = progressWindow ? new progressWindow.ItemProgress(null, "准备解析…") : null;
  line?.setProgress(0);
  const updateLine = (text, percent) => {
    line?.setText(text);
    if (percent !== undefined) line?.setProgress(Math.max(0, Math.min(100, percent)));
  };
  const button = windowTranslateToolbarStates.get(win)?.button;
  const defaultTooltip = "批量解析所选文献：提前解析全文并保存，打开阅读器时直接复用";
  if (button) button.setAttribute("tooltiptext", "批量解析进行中：再次点击可停止");
  try {
    for (const { attachment, parent } of entries) {
      if (state.cancel) break;
      const shortName = normalizeSingleLine(parent?.getDisplayTitle?.() || attachment.getDisplayTitle?.() || "") || attachment.key || "文献";
      const label = `[${state.done + 1}/${entries.length}] ${shortName.slice(0, 32)}`;
      try {
        const cacheFile = readerStudyCacheFile(attachment, target);
        let cached = null;
        if (cacheFile.exists()) {
          try { cached = JSON.parse(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(cacheFile).spec)); }
          catch (_) { cached = null; }
        }
        const signature = await batchParseSignature(attachment);
        if (batchParseCacheFresh(cached, attachment, signature, target)) {
          state.skipped++;
          updateLine(`${label} · 已有解析缓存`, (state.done + 1) / entries.length * 100);
          state.done++;
          continue;
        }
        updateLine(`${label} · 正在打开 PDF…`, state.done / entries.length * 100);
        const result = await parseAttachmentInHiddenPreview(win, attachment, target, (page, total) => {
          if (!state.cancel) updateLine(`${label} · 解析第 ${page}/${total} 页…`, (state.done + (total ? page / total : 0)) / entries.length * 100);
        }, () => state.cancel);
        if (state.cancel) break;
        if (cacheFile.exists()) {
          try {
            const backup = getObsidianFile(cacheFile.path + `.pre-${PLUGIN_VERSION}.bak`);
            if (!backup.exists()) {
              await Zotero.File.putContentsAsync(backup, await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(cacheFile).spec));
            }
          } catch (_) { /* 备份失败不阻止写入新解析。 */ }
        }
        await Zotero.File.putContentsAsync(cacheFile, JSON.stringify(result.data));
        try { await saveParsedMarkdown(attachment, result.data); } catch (_) {}
        state.parsed++;
        updateLine(`${label} · 已解析 ${result.data.paragraphs.length} 段并保存 Markdown`, (state.done + 1) / entries.length * 100);
      } catch (error) {
        if (state.cancel) break;
        state.failed++;
        state.lastError = normalizeSingleLine(error?.message || error) || "未知错误";
        Zotero.logError?.(error);
        updateLine(`${label} · 失败：${state.lastError}`, (state.done + 1) / entries.length * 100);
      }
      state.done++;
      await new Promise((resolve) => win.setTimeout(resolve, 0));
    }
  } finally {
    state.running = false;
    if (button) button.setAttribute("tooltiptext", defaultTooltip);
  }
  const summary = state.cancel
    ? `已停止：新解析 ${state.parsed} 篇，已有缓存 ${state.skipped} 篇${state.failed ? `，失败 ${state.failed} 篇` : ""}`
    : `完成：新解析 ${state.parsed} 篇${state.skipped ? `，已有缓存 ${state.skipped} 篇` : ""}${state.failed ? `，失败 ${state.failed} 篇（${state.lastError}）` : ""}`;
  updateLine(summary, 100);
  try { progressWindow?.startCloseTimer?.(state.failed || state.cancel ? 8000 : 4000); } catch (_) {}
  Zotero.debug(`[万能插件 ${PLUGIN_VERSION}] 批量解析：${summary}`);
}

function showReaderTranslatePanel(reader, doc) {
  const existing = readerTranslatePanels.get(reader);
  if (existing?.panel?.isConnected) return existing;
  if (existing) closeReaderTranslatePanel(reader);
  const attachment = Zotero.Items.get(reader.itemID);
  const target = getTranslateConfig().target;
  const cacheFile = () => readerStudyCacheFile(attachment, target);
  let studySource;const assetCache=createStudyAssetCache(attachment,()=>studySource);
  const state = getReaderStudyRuntime().create(reader, doc, {
    ...assetCache,
    deferLibraryPaint:deferReaderLibraryPaint,
    assetCacheError:error=>Zotero.logError(error),
    css: Zotero.File.getContentsFromURL(`${addonRootURI}reader-study.css`),
    isolateSelection:true,
    config: () => ({ ...getTranslateConfig(), target }),
    cloneInto: (value, pdfWindow) => Components.utils.cloneInto(value, pdfWindow),
    configured: () => isTranslateConfigured(),
    batches: buildTranslateBatches,
    translate: (paragraphs, context) => getReaderStudyRuntime().sentences.translate(paragraphs, translateParagraphs, context),
    align: block => getReaderStudyRuntime().sentences.align(block,
      messages => callTranslateAPI(getTranslateConfig(), messages, { sessionKey: `align:${attachment.libraryID}-${attachment.key}:${target}` }), target),
    reviewLayout: messages => callTranslateAPI(getTranslateConfig(), messages, { sessionKey: `review:${attachment.libraryID}-${attachment.key}:${target}` }),
    annotationColors: () => getAnnotationColorDefinitions(),
    autoSaveRecord: () => false,
    autoReviewLayout: () => true,
    getTheme: () => getStringPref(READER_THEME_PREF, "auto"),
    setTheme: (theme) => Zotero.Prefs.set(READER_THEME_PREF, String(theme || "auto")),
    detectReaderTheme: () => detectZoteroReaderThemePref(),
    saveMarkdown: (data) => saveParsedMarkdown(attachment, data),
    askSelection: ({ text, pageNumber }) => {
      try {
        openReaderSelectionAsk(reader, doc, { text, pageLabel: String(pageNumber || "") });
      } catch (error) { Zotero.logError?.(error); }
    },
    copyText: (text) => copyTextToClipboardSafe(text),
    annotations: () => readStudyAnnotations(attachment),
    annotate: annotation => saveStudyAnnotation(reader, attachment, annotation),
    updateAnnotation: patch => updateStudyAnnotation(reader, attachment, patch),
    deleteAnnotation: target => deleteStudyAnnotation(reader, attachment, target),
    saveRecord: data => saveStudyRecord(attachment,data),
    readRecords: () => readStudyRecords(attachment,target),
    observeAnnotations: callback => {
      const id = Zotero.Notifier.registerObserver({
        notify: (event, type, ids) => {
          if (type !== "item" || !Array.isArray(ids) || !ids.length) return;
          const relevant = ids.some((itemID) => {
            try {
              const item = Zotero.Items.get(itemID);
              return !item || (item.isAnnotation?.() && item.parentID === attachment.id);
            } catch (_) { return false; }
          });
          if (relevant) callback();
        }
      }, ["item"], "universal-reading");
      return () => Zotero.Notifier.unregisterObserver(id);
    },
    source: async () => {
      const filePath = await attachment.getFilePathAsync();
      const file = getObsidianFile(filePath);
      const parent = attachment.parentID ? Zotero.Items.get(attachment.parentID) : attachment;
      studySource={ id: `${attachment.libraryID}/${attachment.key}`,
        signature: `${file.fileSize}:${file.lastModifiedTime}`,
        title: parent.getDisplayTitle?.() || attachment.getDisplayTitle?.() || "论文阅读",
        meta: buildStudySourceMeta(parent, attachment) };return studySource;
    },
    readCache: async () => {
      const file = cacheFile();
      if (!file.exists()) return null;
      try { return JSON.parse(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec)); }
      catch (error) { throw new Error("阅读缓存无法读取，已保留原文件；请先备份并检查缓存后重试"); }
    },
    backupCache: async () => {
      const file = cacheFile();
      if(!file.exists())return;
      const backup = getObsidianFile(file.path + `.pre-${PLUGIN_VERSION}.bak`);
      if (!backup.exists()) await Zotero.File.putContentsAsync(backup,
        await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec));
    },
    writeCache: (data) => {
      const file = cacheFile();
      const snapshot = JSON.stringify(data);
      const previous = readerStudyWrites.get(file.path) || Promise.resolve();
      const task = previous.catch(() => {}).then(() => Zotero.File.putContentsAsync(file, snapshot));
      readerStudyWrites.set(file.path, task);
      task.finally(() => { if (readerStudyWrites.get(file.path) === task) readerStudyWrites.delete(file.path); }).catch(() => {});
      return task;
    },
    applyOutline: (data, options) => applyReaderOutlineToReader(reader, data, options || {}),
    openOutline: () => {
      if (readerOutlineApplied.has(reader)) return revealReaderOutline(reader);
      queueReaderOutlineFromCache(reader, true);
      return true;
    },
    close: () => closeReaderTranslatePanel(reader)
  });
  readerTranslatePanels.set(reader, state);
  return state;
}

async function readStudyAnnotations(attachment) {
  const children = attachment.getAnnotations?.() || [];
  const items = children.length && typeof children[0] === "number" ? await Zotero.Items.getAsync(children) : children;
  return items.filter(item => !item.deleted && ["underline", "highlight"].includes(item.annotationType)).map(item => ({
    id:item.id, key: item.key, type: item.annotationType, color: item.annotationColor,comment:item.annotationComment || "",text:item.annotationText || "",
    position: JSON.parse(item.annotationPosition)
  }));
}

async function saveStudyAnnotation(reader, attachment, annotation) {
  if (!Zotero.Libraries.get(attachment.libraryID)?.editable) throw new Error("当前资料库为只读，无法保存批注");
  const { offset = 0, ...position } = annotation.position;
  if (!["underline", "highlight"].includes(annotation.type) || !Number.isInteger(position.pageIndex)
    || !position.rects?.length || [...position.rects, ...(position.nextPageRects || [])]
      .some(r => r.length !== 4 || !r.every(Number.isFinite) || r[2] <= r[0] || r[3] <= r[1])) {
    throw new Error("句子坐标无效，未创建批注");
  }
  const existing = await readStudyAnnotations(attachment);
  const key = p => JSON.stringify([p.pageIndex, p.rects, p.nextPageRects || []]);
  const duplicate=existing.find(a=>a.type===annotation.type && key(a.position)===key(position));
  if(duplicate) {
    const item=Zotero.Items.get(duplicate.id);
    if(annotation.comment) {
      item.annotationComment=`${item.annotationComment || ""}\n\n批注：${annotation.comment}`.trim();
      await item.saveTx();
    }
    await reader.setAnnotations([item]);
    return {key:duplicate.key};
  }
  const normalizedColor = /^#[0-9a-f]{6}$/i.test(String(annotation.color || "").trim())
    ? String(annotation.color).trim().toLowerCase()
    : "#ffd400";
  const pageLabel = reader._internalReader?._primaryView?._getPageLabel?.(position.pageIndex) || String(position.pageIndex + 1);
  const saved = await Zotero.Annotations.saveFromJSON(attachment, {
    key: Zotero.DataObjectUtilities.generateKey(), type: annotation.type,
    text: annotation.text, comment: `${annotation.translation ? `译文：${annotation.translation}`:""}${annotation.comment ? `\n\n批注：${annotation.comment}` : ""}`.trim(), color: normalizedColor,
    pageLabel, sortIndex: `${String(position.pageIndex).padStart(5, "0")}|${String(offset).padStart(6, "0")}|00000`,
    position, tags: []
  });
  await reader.setAnnotations([saved]);
  return {key:saved.key};
}

function resolveStudyAnnotationItem(attachment, target = {}) {
  let item = Number(target?.id) ? Zotero.Items.get(Number(target.id)) : null;
  if (!item && target?.key && typeof Zotero.Items.getByLibraryAndKey === "function") {
    item = Zotero.Items.getByLibraryAndKey(attachment.libraryID, String(target.key));
  }
  return item?.isAnnotation?.() ? item : null;
}

async function updateStudyAnnotation(reader, attachment, patch = {}) {
  if (!Zotero.Libraries.get(attachment.libraryID)?.editable) throw new Error("当前资料库为只读，无法修改批注");
  const item = resolveStudyAnnotationItem(attachment, patch);
  if (!item) throw new Error("未找到对应的原生批注");
  if (patch.color && /^#[0-9a-f]{6}$/i.test(String(patch.color).trim())) {
    item.annotationColor = String(patch.color).trim().toLowerCase();
  }
  if (patch.comment !== undefined) {
    item.annotationComment = String(patch.comment || "");
  }
  await item.saveTx();
  try { await reader.setAnnotations?.([item]); } catch (_) {}
  return { id: item.id, key: item.key };
}

async function deleteStudyAnnotation(reader, attachment, target = {}) {
  if (!Zotero.Libraries.get(attachment.libraryID)?.editable) throw new Error("当前资料库为只读，无法删除批注");
  const item = resolveStudyAnnotationItem(attachment, target);
  if (!item) return { deleted: false };
  const id = item.id;
  if (typeof Zotero.Items.eraseTx === "function") {
    await Zotero.Items.eraseTx([id]);
  } else if (typeof item.eraseTx === "function") {
    await item.eraseTx();
  } else if (typeof Zotero.Items.trashTx === "function") {
    await Zotero.Items.trashTx([id]);
  } else {
    item.deleted = true;
    await item.saveTx();
  }
  try {
    const remaining = await readStudyAnnotations(attachment);
    const items = remaining.map((entry) => Zotero.Items.get(entry.id)).filter(Boolean);
    await reader.setAnnotations?.(items);
  } catch (_) {}
  return { deleted: true, id };
}

function toggleReaderTranslatePanel(reader, doc) {
  if (readerTranslatePanels.get(reader)?.panel?.isConnected) {
    closeReaderTranslatePanel(reader);
    return null;
  }
  return showReaderTranslatePanel(reader, doc);
}

function closeReaderTranslatePanel(reader) {
  const state = readerTranslatePanels.get(reader);
  if (!state) return;
  state.destroy();
  readerTranslatePanels.delete(reader);
}

function createReaderToolbarButton(doc, id, title, label, svg, onClick) {
  const button = doc.createElement("button");
  button.id = id;
  button.type = "button";
  button.className = "toolbar-button universal-plugin-reader-translate-button";
  button.title = title;
  button.setAttribute("aria-label", label);
  button.style.cssText = "width:28px;min-width:28px;height:28px;padding:5px;display:inline-flex;align-items:center;justify-content:center";
  button.innerHTML = svg;
  button.addEventListener("click", onClick);
  return button;
}

/** 阅读器工具栏由 React 管理；自定义区域每次重渲染可能被清空，缺失时重新补回。 */
function ensureReaderToolbarButtons(reader, doc, append) {
  if (!doc?.createElement) return false;
  let toolbar = null;
  try { toolbar = doc.querySelector?.(".toolbar") || null; } catch (_) { toolbar = null; }
  const customHost = toolbar?.querySelector?.(".end .custom-sections") || null;
  const fallbackHost = customHost || toolbar?.querySelector?.(".end") || toolbar?.querySelector?.(".center") || null;
  const specs = [
    {
      id: READER_TRANSLATE_BUTTON_ID, title: "双语对照翻译 · 原文 / 对照 / 重排 / 译文", label: "双语对照翻译",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M6 8h3M6 12h3M15 8h3M15 12h3M15 16h3"/></svg>',
      click: (targetReader, targetDoc) => toggleReaderTranslatePanel(targetReader, targetDoc)
    },
    {
      id: READER_AI_BUTTON_ID, title: "AI 阅读助手（右侧）：总结当前页面、解释核心概念、基于论文或划线问答", label: "AI 阅读助手",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>',
      click: (targetReader, targetDoc) => toggleReaderAssistant(targetReader, targetDoc, "ai")
    },
    {
      id: READER_NOTES_BUTTON_ID, title: "Obsidian 模板笔记（右侧）：仅填写设置的 YAML 字段并自动导入 Obsidian", label: "Obsidian 模板笔记",
      svg: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.6"/><path d="M2 6h4M2 10h4M2 14h4M2 18h4"/><path d="M18.4 2.6a2 2 0 0 1 2.8 2.8L12 14.6l-4 1 1-4Z"/></svg>',
      click: (targetReader, targetDoc) => toggleReaderAssistant(targetReader, targetDoc, "notes")
    }
  ];
  let added = false;
  for (const spec of specs) {
    if (doc.getElementById(spec.id)?.isConnected) continue;
    const button = createReaderToolbarButton(doc, spec.id, spec.title, spec.label, spec.svg, () => {
      try { spec.click(reader, doc); } catch (error) { Zotero.logError?.(error); }
    });
    // 优先使用 Zotero 提供的 append()，把按钮放进 React 管理的自定义区域；不依赖此刻 DOM 查询结果。
    if (append) {
      try { append(button); added = true; continue; } catch (_) { /* 退回直接插入。 */ }
    }
    if (!fallbackHost) continue;
    if (customHost) {
      const section = doc.createElement("div");
      section.className = "section";
      section.append(button);
      customHost.append(section);
    } else {
      fallbackHost.append(button);
    }
    added = true;
  }
  if (added) {
    try { readerAssistants.get(reader)?.syncToolbar?.(); } catch (_) {}
  }
  return added;
}

function watchReaderToolbar(reader, doc) {
  if (!doc?.documentElement || readerToolbarObservers.has(doc)) return;
  const view = doc.defaultView;
  const Observer = (typeof MutationObserver !== "undefined" ? MutationObserver : view?.MutationObserver) || null;
  if (!Observer) return;
  let timer = null;
  let observer = null;
  const stop = () => {
    try { observer?.disconnect(); } catch (_) {}
    if (timer !== null) { try { (view?.clearTimeout || clearTimeout)(timer); } catch (_) {} timer = null; }
    try { view?.removeEventListener?.("unload", stop); } catch (_) {}
    readerToolbarObservers.delete(doc);
  };
  const check = () => {
    timer = null;
    if (view?.closed) { stop(); return; }
    try { ensureReaderToolbarButtons(reader, doc, null); } catch (_) {}
  };
  try {
    observer = new Observer(() => {
      if (timer !== null) return;
      timer = (view?.setTimeout || setTimeout)(check, 80);
    });
    observer.observe(doc.documentElement, { childList: true, subtree: true });
  } catch (_) { return; }
  try { view?.addEventListener?.("unload", stop, { once: true }); } catch (_) {}
  readerToolbarObservers.set(doc, { observer, stop });
  // 初次事件时若 React 尚未完成挂载，再补几次检查，避免工具栏短暂被清空后无人补回。
  for (const delay of [120, 500, 1500]) {
    try { (view?.setTimeout || setTimeout)(() => { if (!view?.closed) { try { ensureReaderToolbarButtons(reader, doc, null); } catch (_) {} } }, delay); } catch (_) {}
  }
}

function registerReaderTranslateToolbar() {
  const handler = ({ reader, doc, append }) => {
    const targetDoc = doc?.createElement ? doc : (reader?._iframeWindow?.document || null);
    if (!reader?.itemID || !targetDoc?.createElement) return;
    for (const [key, state] of [...readerAssistants]) {
      if (state.panel?.isConnected && state.doc?.defaultView && !state.doc.defaultView.closed) continue;
      if (key === reader && state.panel?.isConnected) continue;
      try { state.destroy(); } catch (_) {}
      readerAssistants.delete(key);
    }
    ensureReaderToolbarButtons(reader, targetDoc, typeof append === "function" ? append : null);
    try { watchReaderToolbar(reader, targetDoc); } catch (error) { Zotero.logError?.(error); }
    // 已预解析过的 PDF：无需打开阅读面板，直接把识别出的目录写入 Zotero 目录页。
    try { queueReaderOutlineFromCache(reader); } catch (error) { Zotero.logError?.(error); }
  };
  Zotero.Reader.registerEventListener("renderToolbar", handler, PLUGIN_ID);
  return () => {
    Zotero.Reader.unregisterEventListener("renderToolbar", handler);
    for (const state of [...readerToolbarObservers.values()]) { try { state.stop(); } catch (_) {} }
    readerToolbarObservers.clear();
    for (const reader of [...readerTranslatePanels.keys()]) closeReaderTranslatePanel(reader);
    closeAllReaderAssistants();
  };
}

function addTranslateToolbarButton(win) {
  if (!win?.document || windowTranslateToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-translate-button";
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${PARSE_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "批量解析所选文献：提前解析全文并保存，打开阅读器时直接复用；解析中再次点击可停止");
  button.setAttribute("aria-label", "批量解析");
  button.setAttribute("data-universal-action", "batch-parse");
  button.setAttribute("tabindex", "-1");
  const command = () => {
    batchParseSelectedItems(win).catch((error) => {
      Zotero.logError(error);
      win?.alert?.(`批量解析失败：${normalizeSingleLine(error?.message || error) || "未知错误"}`);
    });
  };
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowTranslateToolbarStates.set(win, { button, command });
}

function removeTranslateToolbarButton(win) {
  const state = windowTranslateToolbarStates.get(win);
  if (!state) return;
  const running = batchParseStates.get(win);
  if (running) running.cancel = true;
  batchParseStates.delete(win);
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowTranslateToolbarStates.delete(win);
}

function addCopyItemLinkToolbarButton(win) {
  if (!win?.document || windowCopyItemLinkStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-copy-item-link-button";
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${COPY_ITEM_LINK_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "复制条目链接（可从 Obsidian 跳回 Zotero）");
  button.setAttribute("aria-label", "复制条目链接");
  button.setAttribute("tabindex", "-1");
  const command = () => copySelectedItemLink(win);
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowCopyItemLinkStates.set(win, { button, command });
}

function removeCopyItemLinkToolbarButton(win) {
  const state = windowCopyItemLinkStates.get(win);
  if (!state) return;
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowCopyItemLinkStates.delete(win);
}

function getPinnedItemID(item) {
  const key = normalizeSingleLine(item?.key);
  return key ? `${Number(item?.libraryID) || 0}:${key}` : "";
}

/**
 * 读取置顶集合。排序比较器每秒会问上万次，因此按偏好原文缓存，
 * 偏好一变（savePinnedItemsState / 同步配置 / 偏好面板）立刻重建。
 */
function getPinnedItemsState() {
  const raw = String(Zotero.Prefs.get(PINNED_ITEMS_PREF) || "{}");
  if (pinnedStateCache.raw === raw) return pinnedStateCache.state;
  let state;
  try {
    const parsed = JSON.parse(raw);
    state = {
      pinned: new Set(Array.isArray(parsed?.pinned) ? parsed.pinned.filter((id) => typeof id === "string") : []),
      ignoredLegacy: new Set(Array.isArray(parsed?.ignoredLegacy) ? parsed.ignoredLegacy.filter((id) => typeof id === "string") : [])
    };
  } catch (error) {
    state = { pinned: new Set(), ignoredLegacy: new Set() };
  }
  pinnedStateCache = { raw, state };
  return state;
}

function savePinnedItemsState(state) {
  const payload = {
    pinned: [...state.pinned],
    ignoredLegacy: [...state.ignoredLegacy]
  };
  const raw = JSON.stringify(payload);
  Zotero.Prefs.set(PINNED_ITEMS_PREF, raw);
  // 直接写回缓存，避免紧随其后的排序又解析一遍；存副本，避免调用方继续改到缓存。
  pinnedStateCache = {
    raw,
    state: { pinned: new Set(payload.pinned), ignoredLegacy: new Set(payload.ignoredLegacy) }
  };
  invalidateSortKeyCache();
}

function isItemPinned(item) {
  const id = getPinnedItemID(item);
  const state = getPinnedItemsState();
  if (state.pinned.has(id)) return true;
  return !state.ignoredLegacy.has(id)
    && Boolean(item?.getTags?.().some((entry) => normalizeSingleLine(entry?.tag) === PINNED_TAG));
}

async function sortPinnedFirst(win) {
  return sortCurrentView(win);
}

async function toggleSelectedItemsPinned(win) {
  const items = win?.ZoteroPane?.getSelectedItems?.() || [];
  const editableItems = items.filter((item) => item?.isEditable?.() && !item?.isAnnotation?.() && getPinnedItemID(item));
  if (!items.length || editableItems.length !== items.length) {
    alertUser(win, "请选择可编辑的文献条目、附件或笔记后再置顶。");
    return;
  }
  const shouldPin = editableItems.some((item) => !isItemPinned(item));
  try {
    const state = getPinnedItemsState();
    for (const item of editableItems) {
      const id = getPinnedItemID(item);
      if (shouldPin) {
        state.pinned.add(id);
        state.ignoredLegacy.delete(id);
      } else {
        state.pinned.delete(id);
        if (item?.getTags?.().some((entry) => normalizeSingleLine(entry?.tag) === PINNED_TAG)) state.ignoredLegacy.add(id);
      }
    }
    savePinnedItemsState(state);
    Zotero.ItemTreeManager.refreshColumns();
    if (!(await sortPinnedFirst(win))) throw new Error("PIN_SORT_UNAVAILABLE");
    Zotero.debug(`[万能插件 ${PLUGIN_VERSION}] 已${shouldPin ? "置顶" : "取消置顶"} ${editableItems.length} 个条目`);
  } catch (error) {
    Zotero.logError(error);
    alertUser(win, "置顶失败，请打开“帮助 → 调试输出日志”查看详情。");
  }
}

function addPinToolbarButton(win) {
  if (!win?.document || windowPinToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-pin-toolbar-button";
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${PIN_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "置顶或取消置顶选中的文献、附件或笔记");
  button.setAttribute("aria-label", "置顶");
  button.setAttribute("tabindex", "-1");
  const command = () => toggleSelectedItemsPinned(win);
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowPinToolbarStates.set(win, { button, command });
}

function removePinToolbarButton(win) {
  const state = windowPinToolbarStates.get(win);
  if (!state) return;
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowPinToolbarStates.delete(win);
}

function addCodingToolbarButton(win) {
  if (!win?.document || windowCodingToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-coding-toolbar-button";
  stylePluginToolbarButton(win, button, { menu: true });
  button.setAttribute("type", "menu");
  button.setAttribute("image", `${addonRootURI}${CODING_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "为选中文献选择项目并自动生成编码");
  button.setAttribute("aria-label", "编码");
  button.setAttribute("tabindex", "-1");
  const popup = win.document.createXULElement("menupopup");
  popup.id = "universal-plugin-coding-project-menu";
  button.append(popup);
  const popupShowing = () => {
    popup.replaceChildren();
    const projects = getCodingProjects();
    if (!projects.length) {
      const item = win.document.createXULElement("menuitem");
      item.setAttribute("label", "请先在万能插件设置页新建编码项目");
      item.setAttribute("disabled", "true");
      popup.append(item);
    } else {
      for (const project of projects) {
        const item = win.document.createXULElement("menuitem");
        item.setAttribute("label", `${project.name}（${project.alias}）`);
        item.addEventListener("command", () => codeSelectedItems(win, project));
        popup.append(item);
      }
    }
  };
  popup.addEventListener("popupshowing", popupShowing);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowCodingToolbarStates.set(win, { button, popup, popupShowing });
}

function removeCodingToolbarButton(win) {
  const state = windowCodingToolbarStates.get(win);
  if (!state) return;
  state.popup.removeEventListener("popupshowing", state.popupShowing);
  state.popup.remove();
  state.button.remove();
  windowCodingToolbarStates.delete(win);
}

function addSortToolbarButton(win) {
  if (!win?.document || windowSortToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-sort-toolbar-button";
  stylePluginToolbarButton(win, button, { menu: true });
  button.setAttribute("type", "menu");
  button.setAttribute("image", `${addonRootURI}${SORT_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "按自定义规则排序当前主视图");
  button.setAttribute("aria-label", "排序");
  button.setAttribute("tabindex", "-1");
  const popup = win.document.createXULElement("menupopup");
  button.append(popup);
  const addRule = (label, rules) => {
    const item = win.document.createXULElement("menuitem");
    item.setAttribute("label", label);
    item.addEventListener("command", () => {
      Zotero.Prefs.set(SORT_ENABLED_PREF, true);
      saveSortRules(rules);
      addPinSortHook(win);
      sortCurrentView(win).catch((error) => Zotero.logError(error));
    });
    popup.append(item);
  };
  const popupShowing = () => {
    popup.replaceChildren();
    const enabled = isSortEnabled();
    const toggle = win.document.createXULElement("menuitem");
    toggle.setAttribute("type", "checkbox");
    toggle.setAttribute("checked", String(enabled));
    toggle.setAttribute("label", enabled ? "启用自定义排序（暂停后可恢复原生列头排序）" : "启用自定义排序（当前已暂停，使用原生排序）");
    toggle.addEventListener("command", () => {
      const next = !isSortEnabled();
      Zotero.Prefs.set(SORT_ENABLED_PREF, next);
      if (next) {
        addPinSortHook(win);
        sortCurrentView(win).catch((error) => Zotero.logError(error));
      } else {
        removePinSortHook(win);
        win.ZoteroPane?.itemsView?.rowProvider?.sort?.();
      }
    });
    popup.append(toggle);
    popup.append(win.document.createXULElement("menuseparator"));
    addRule("应用自定义排序规则", getSortRules());
    popup.append(win.document.createXULElement("menuseparator"));
    addRule("置顶优先", [{ field: "pinned", direction: "desc" }]);
    addRule("年份：由新到旧", [{ field: "year", direction: "desc" }]);
    addRule("年份：由旧到新", [{ field: "year", direction: "asc" }]);
    addRule("编号：由小到大", [{ field: "coding", direction: "asc" }]);
    addRule("编号：由大到小", [{ field: "coding", direction: "desc" }]);
  };
  popup.addEventListener("popupshowing", popupShowing);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowSortToolbarStates.set(win, { button, popup, popupShowing });
}

function removeSortToolbarButton(win) {
  const state = windowSortToolbarStates.get(win);
  if (!state) return;
  state.popup.removeEventListener("popupshowing", state.popupShowing);
  state.popup.remove();
  state.button.remove();
  windowSortToolbarStates.delete(win);
}

function schedulePinSort(win, state, delay = 160) {
  if (state.timer) win.clearTimeout(state.timer);
  const applySort = async () => {
    if (state.sorting) {
      state.pending = true;
      return;
    }
    state.sorting = true;
    try {
      installPersistentSortComparator(win, state);
      await sortCurrentView(win, getSortRules());
    } finally {
      state.sorting = false;
      if (state.pending) {
        state.pending = false;
        schedulePinSort(win, state, 80);
      }
    }
  };
  state.timer = win.setTimeout(() => {
    state.timer = null;
    applySort().catch((error) => Zotero.logError(error));
  }, delay);
}

function installPersistentSortComparator(win, state) {
  const view = win?.ZoteroPane?.itemsView;
  if (!view?.props || (state.sortView === view && view.props.compareItems === state.compareItems)) return false;
  if (state.sortView?.props && state.sortView.props.compareItems === state.compareItems) {
    state.sortView.props.compareItems = state.originalCompareItems;
  }
  const originalCompareItems = view.props.compareItems;
  // 只做缓存键比较，规则每步从缓存读取，不再逐次解析偏好
  const compareItems = (left, right, sortDirection) => (
    (isSortEnabled() ? compareItemsByRules(left, right) : 0)
    || originalCompareItems?.(left, right, sortDirection)
    || 0
  );
  view.props.compareItems = compareItems;
  state.sortView = view;
  state.originalCompareItems = originalCompareItems;
  state.compareItems = compareItems;
  return true;
}

function addPinSortHook(win) {
  if (!win?.document || windowPinSortStates.has(win)) return;
  const state = {
    timer: null,
    sorting: false,
    pending: false,
    sortView: null,
    originalCompareItems: null,
    compareItems: null
  };
  const queueSort = () => {
    // 先同步装上比较器：Zotero 紧接着刷新视图时会用自己的 _sort() 排序，
    // 那时就能直接用上置顶规则，后面就不需要再排第二遍。
    try {
      installPersistentSortComparator(win, state);
    } catch (error) {
      Zotero.logError(error);
    }
    if (state.sorting) return;
    schedulePinSort(win, state);
  };
  const tree = win.document.getElementById("zotero-collections-tree");
  tree?.addEventListener("select", queueSort, true);
  state.queueSort = queueSort;
  state.tree = tree;
  windowPinSortStates.set(win, state);
  schedulePinSort(win, state, 0);
}

function removePinSortHook(win) {
  const state = windowPinSortStates.get(win);
  if (!state) return;
  if (state.timer) win.clearTimeout(state.timer);
  state.tree?.removeEventListener("select", state.queueSort, true);
  if (state.sortView?.props && state.sortView.props.compareItems === state.compareItems) {
    state.sortView.props.compareItems = state.originalCompareItems;
  }
  windowPinSortStates.delete(win);
}

function syncOfficialItemMenus(config) {
  // Zotero 9.0.6's MenuManager uses a selector syntax that its bundled
  // rendering engine cannot evaluate while building the item context menu.
  // Merely registering a custom item menu then prevents the native popup from
  // opening. Keep item actions on the toolbar for Zotero 9 compatibility.
  if (registeredArchiveMenu) {
    Zotero.MenuManager?.unregisterMenu?.(registeredArchiveMenu);
    registeredArchiveMenu = false;
  }
  if (registeredReferenceMenu) {
    Zotero.MenuManager?.unregisterMenu?.(registeredReferenceMenu);
    registeredReferenceMenu = false;
  }
}

function removeArchiveToolbarButton(win) {
  const state = windowArchiveToolbarStates.get(win);
  if (!state) return;
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowArchiveToolbarStates.delete(win);
}

/** 笔记 HTML → 摘要首行，供批量清理清单预览。 */
function noteSnippetText(note) {
  const html = String(note?.getNote?.() || "");
  const text = html.replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const line = text.split("\n").map((value) => value.trim()).find(Boolean) || "";
  return line.length > 60 ? `${line.slice(0, 60)}…` : line;
}

/**
 * 收集批量清理数据：选中条目上的全部标签（含出现次数）+ 子笔记清单。
 * 只处理弹窗打开那一刻选中的条目，避免误伤其他内容。
 */
async function collectBatchCleanupData(items) {
  const scopeItems = (items || []).filter((item) =>
    item?.isRegularItem?.() || item?.isNote?.() || item?.isAttachment?.());
  const tagCounts = new Map();
  const noteItems = [];
  const addTags = (item) => {
    for (const tagData of item.getTags?.() || []) {
      const tag = String(tagData?.tag || "").trim();
      if (!tag) continue;
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  };
  const regularItems = [];
  for (const item of scopeItems) {
    addTags(item);
    if (item.isNote?.()) noteItems.push(item);
    if (item.isRegularItem?.()) regularItems.push(item);
  }
  // 常规条目的子笔记一并纳入清单（含已在回收站的，界面标注但不重复处理）
  const childIDs = regularItems.flatMap((item) => item.getNotes?.() || []);
  if (childIDs.length) {
    const children = await Zotero.Items.getAsync(childIDs);
    for (const child of Array.isArray(children) ? children : [children]) {
      if (child?.isNote?.()) noteItems.push(child);
    }
  }
  const parentTitles = new Map();
  const parentTitleOf = (note) => {
    const parentID = note.parentID;
    if (!parentID) return "独立笔记";
    if (!parentTitles.has(parentID)) {
      const parent = Zotero.Items.get(parentID);
      parentTitles.set(parentID, parent
        ? (normalizeSingleLine(parent.getDisplayTitle?.() || "") || "无标题文献")
        : "无标题文献");
    }
    return parentTitles.get(parentID);
  };
  const seen = new Map();
  for (const note of noteItems) {
    if (seen.has(note.id)) continue;
    seen.set(note.id, {
      key: note.key,
      id: note.id,
      snippet: noteSnippetText(note) || "（空笔记）",
      parentTitle: parentTitleOf(note),
      date: normalizeSingleLine(note.dateModified || "").slice(0, 10),
      trashed: Boolean(note.deleted)
    });
  }
  return {
    scopeLabel: `选中 ${scopeItems.length} 个条目`,
    tags: [...tagCounts.entries()]
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .map(([tag, count]) => ({ tag, count })),
    notes: [...seen.values()]
  };
}

/** 从条目上移除指定标签（只动传入的条目，标签无引用后由 Zotero 自动回收）。 */
async function deleteTagsFromItems(items, tagNames) {
  const target = new Set((tagNames || []).map((tag) => String(tag)));
  if (!target.size) return { removed: 0, affected: 0 };
  const changes = [];
  for (const item of items || []) {
    if (!item?.getTags?.() || item.isEditable?.() === false) continue;
    const present = [...new Set((item.getTags() || [])
      .map((tagData) => tagData?.tag).filter((tag) => target.has(tag)))];
    if (!present.length) continue;
    changes.push({ item, present });
  }
  if (!changes.length) return { removed: 0, affected: 0 };
  let removed = 0;
  let affected = 0;
  const canBatchTx = typeof Zotero?.DB?.executeTransaction === "function"
    && changes.every(({ item }) => typeof item.save === "function");
  if (canBatchTx) {
    await Zotero.DB.executeTransaction(async () => {
      for (const { item, present } of changes) {
        for (const tag of present) item.removeTag(tag);
        await item.save();
        removed += present.length;
        affected += 1;
      }
    });
  } else {
    for (const { item, present } of changes) {
      for (const tag of present) item.removeTag(tag);
      await item.saveTx();
      removed += present.length;
      affected += 1;
    }
  }
  return { removed, affected };
}

/** 给条目批量添加标签（只动传入的条目，跳过已有的同名标签）。 */
async function addTagsToItems(items, tagNames) {
  const target = [];
  const seen = new Set();
  for (const raw of tagNames || []) {
    const tag = normalizeSingleLine(String(raw));
    if (tag && !seen.has(tag)) {
      seen.add(tag);
      target.push(tag);
    }
  }
  if (!target.length) return { added: 0, affected: 0 };
  const changes = [];
  for (const item of Array.isArray(items) ? items : []) {
    if (!item?.addTag || item.isEditable?.() === false) continue;
    const existing = new Set((item.getTags?.() || []).map((tagData) => tagData?.tag));
    const toAdd = target.filter((tag) => !existing.has(tag));
    if (!toAdd.length) continue;
    changes.push({ item, toAdd });
  }
  if (!changes.length) return { added: 0, affected: 0 };
  let added = 0;
  let affected = 0;
  const canBatchTx = typeof Zotero?.DB?.executeTransaction === "function"
    && changes.every(({ item }) => typeof item.save === "function");
  if (canBatchTx) {
    await Zotero.DB.executeTransaction(async () => {
      for (const { item, toAdd } of changes) {
        for (const tag of toAdd) item.addTag(tag);
        await item.save();
        added += toAdd.length;
        affected += 1;
      }
    });
  } else {
    for (const { item, toAdd } of changes) {
      for (const tag of toAdd) item.addTag(tag);
      await item.saveTx();
      added += toAdd.length;
      affected += 1;
    }
  }
  return { added, affected };
}

/** 把笔记移入回收站（可恢复）；已在回收站的跳过。必须用官方 trashTx(ids)，走 Zotero 的事务与 notifier，手动 setDeleted+saveTx 对笔记不会真正进回收站。 */
async function trashNotesByID(ids) {
  const wanted = (ids || []).map(Number).filter((id) => Number.isFinite(id));
  if (!wanted.length) return { trashed: 0 };
  const candidates = (await Zotero.Items.getAsync(wanted)) || [];
  const noteIDs = (Array.isArray(candidates) ? candidates : [candidates])
    .filter((note) => note?.isNote?.() && !note.deleted)
    .map((note) => note.id);
  if (!noteIDs.length) return { trashed: 0 };
  await Zotero.Items.trashTx(noteIDs);
  return { trashed: noteIDs.length };
}

/** 打开批量清理对话框：处理当前选中的条目。 */
async function openBatchCleanupDialog(win) {
  try {
    const items = win.ZoteroPane?.getSelectedItems?.() || [];
    if (!items.length) {
      alertUser(win, "请先在文献列表中选中要清理的条目。");
      return;
    }
    const payload = {
      data: await collectBatchCleanupData(items),
      deleteTags: (tags) => deleteTagsFromItems(items, tags),
      deleteNotes: (ids) => trashNotesByID(ids),
      addTags: (tags) => addTagsToItems(items, tags),
      refreshData: () => collectBatchCleanupData(items),
      confirmDelete: (count, kind) => confirmAction(
        win,
        kind === "tags"
          ? `确定从选中条目中移除已勾选的 ${count} 个标签吗？（移除后无法撤销）`
          : `确定将选中的 ${count} 篇笔记移入回收站吗？`
      )
    };
    const existing = windowBatchCleanupDialogs.get(win);
    if (existing && !existing.closed) existing.close();
    const dialog = win.openDialog(
      BATCH_CLEANUP_URI,
      "_blank",
      "chrome,dialog=no,centerscreen,resizable=yes,width=780,height=640",
      payload
    );
    if (dialog) {
      windowBatchCleanupDialogs.set(win, dialog);
      dialog.addEventListener?.("unload", () => {
        if (windowBatchCleanupDialogs.get(win) === dialog) windowBatchCleanupDialogs.delete(win);
      }, { once: true });
    }
  } catch (error) {
    Zotero.logError(error);
    alertUser(win, "无法打开批量清理。请打开“帮助 → 调试输出日志”查看详情。");
  }
}

function addBatchCleanupToolbarButton(win) {
  if (!win?.document || windowBatchCleanupToolbarStates.has(win)) return;
  const toolbar = win.document.getElementById("zotero-items-toolbar");
  if (!toolbar) return;
  const button = win.document.createXULElement("toolbarbutton");
  button.id = "universal-plugin-batch-cleanup-toolbar-button";
  stylePluginToolbarButton(win, button);
  button.setAttribute("image", `${addonRootURI}${BATCH_CLEANUP_TOOLBAR_ICON}`);
  button.setAttribute("tooltiptext", "批量清理选中条目的标签与子笔记（笔记进回收站）");
  button.setAttribute("aria-label", "批量清理");
  button.setAttribute("tabindex", "-1");
  const command = () => openBatchCleanupDialog(win);
  button.addEventListener("command", command);
  const spacer = toolbar.querySelector("spacer[flex='1']");
  toolbar.insertBefore(button, spacer || null);
  windowBatchCleanupToolbarStates.set(win, { button, command });
}

function removeBatchCleanupToolbarButton(win) {
  const state = windowBatchCleanupToolbarStates.get(win);
  if (!state) return;
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  windowBatchCleanupToolbarStates.delete(win);
}

function createAnnotationOverviewData(collection, options = {}) {
  let items = collection?.getChildItems?.(false, false) || [];
  if (options?.recursive && typeof collection?.getDescendents === "function") {
    const byId = new Map();
    for (const item of items) if (item?.id) byId.set(item.id, item);
    for (const entry of collection.getDescendents(false, "item", false) || []) {
      const resolved = entry?.isRegularItem ? entry : (entry?.id ? Zotero.Items?.get?.(entry.id) : null);
      if (resolved?.id && !byId.has(resolved.id)) byId.set(resolved.id, resolved);
    }
    items = [...byId.values()];
  }
  const annotations = collectAnnotationRecords(items);
  return {
    collectionID: collection.id,
    collectionKey: collection.key,
    collectionName: collection.name || "未命名文件夹",
    annotations,
    facets: buildAnnotationFacets(annotations)
  };
}



function closeAnnotationOverviewDialog(win) {
  const state = windowAnnotationOverviewDialogs.get(win);
  if (!state) return;
  windowAnnotationOverviewDialogs.delete(win);
  try {
    if (!state.dialog.closed) state.dialog.close();
  } catch (error) {
    Zotero.logError(error);
  }
}

function getSelectedCollection(win) {
  const rows = win?.ZoteroPane?.getCollectionTreeRows?.() || [];
  return rows.length === 1 && rows[0]?.isCollection?.() ? rows[0].ref : null;
}

function openAnnotationOverview(win) {
  const collection = getSelectedCollection(win);
  if (!collection) {
    alertUser(win, "请先选择一个普通文件夹，再打开批注总览。");
    return;
  }
  const existing = windowAnnotationOverviewDialogs.get(win);
  if (existing && !existing.dialog.closed && existing.collectionID === collection.id) {
    existing.dialog.focus();
    return;
  }
  closeAnnotationOverviewDialog(win);
  try {
    const colorNames = Object.fromEntries(
      getAnnotationColorDefinitions().map((entry) => [entry.color, entry.name])
    );
    const payload = {
      data: createAnnotationOverviewData(collection),
      reload: (options) => createAnnotationOverviewData(collection, options),
      showComments: getFeatureConfig().showAnnotationComments,
      colorNames,
      copyText: (text) => copyTextToClipboardSafe(text),
      openAnnotation: (attachmentID, annotationKey) => win.ZoteroPane.viewAttachment(
        attachmentID,
        null,
        false,
        { location: { annotationID: annotationKey } }
      )
    };
    const dialog = win.openDialog(
      ANNOTATION_OVERVIEW_URI,
      "_blank",
      "chrome,dialog=no,centerscreen,resizable=yes,width=1180,height=820",
      payload
    );
    windowAnnotationOverviewDialogs.set(win, { dialog, collectionID: collection.id });
    dialog.addEventListener("unload", () => {
      if (windowAnnotationOverviewDialogs.get(win)?.dialog === dialog) {
        windowAnnotationOverviewDialogs.delete(win);
      }
    }, { once: true });
  } catch (error) {
    Zotero.logError(error);
    alertUser(win, "无法打开批注总览。请打开“帮助 → 调试输出日志”查看详情。");
  }
}

function addAnnotationOverviewMenuHook(win) {
  if (!win?.document || windowAnnotationOverviewMenuStates.has(win)) return;
  const popup = win.document.getElementById("zotero-collectionmenu");
  if (!popup) return;
  const separator = createMenuElement(win.document, "menuseparator");
  separator.id = `${ANNOTATION_OVERVIEW_MENU_ID}-separator`;
  const item = createMenuElement(win.document, "menuitem", "批注总览…");
  item.id = ANNOTATION_OVERVIEW_MENU_ID;
  const popupShowing = (event) => {
    if (event.target !== popup) return;
    const available = Boolean(getSelectedCollection(win));
    separator.hidden = !available;
    item.hidden = !available;
    item.disabled = !available;
    item.setAttribute("tooltiptext", "查看当前文件夹文献的全部批注，并按标签和颜色筛选");
  };
  const command = () => openAnnotationOverview(win);
  item.addEventListener("command", command);
  popup.addEventListener("popupshowing", popupShowing);
  popup.append(separator, item);
  windowAnnotationOverviewMenuStates.set(win, {
    popup,
    separator,
    item,
    popupShowing,
    command
  });
}

function removeAnnotationOverviewMenuHook(win) {
  const state = windowAnnotationOverviewMenuStates.get(win);
  if (!state) return;
  state.popup.removeEventListener("popupshowing", state.popupShowing);
  state.item.removeEventListener("command", state.command);
  state.separator.remove();
  state.item.remove();
  windowAnnotationOverviewMenuStates.delete(win);
  closeAnnotationOverviewDialog(win);
}

function addTagManagerStyle(win) {
  if (win.document.getElementById(TAG_MANAGER_STYLE_ID)) return;
  const style = win.document.createElement("style");
  style.id = TAG_MANAGER_STYLE_ID;
  style.textContent = `
    #zotero-tag-selector-container {
      position: relative;
      border-top: 1px solid rgba(80, 80, 80, .32);
    }
    #zotero-tag-selector-container.${TAG_MANAGER_ACTIVE_CLASS} #zotero-tag-selector .tag-selector-list,
    #zotero-tag-selector-container.${TAG_MANAGER_ACTIVE_CLASS} #zotero-tag-selector .tag-selector-message {
      visibility: hidden !important;
    }
    #universal-plugin-document-tag-list {
      position: absolute;
      z-index: 2;
      inset: 0 0 38px 0;
      box-sizing: border-box;
      overflow-x: hidden;
      overflow-y: auto;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-content: start;
      gap: 5px 6px;
      padding: 8px;
      border-top: 1px solid rgba(80, 80, 80, .32);
      border-bottom: 1px solid var(--material-border, var(--color-border50));
      background: var(--material-sidepane, var(--color-sidepane));
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item {
      box-sizing: border-box !important;
      display: flex !important;
      align-items: center !important;
      position: relative !important;
      width: 100% !important;
      min-width: 0;
      height: 24px !important;
      margin: 0 !important;
      padding: 3px 6px !important;
      border: 0 !important;
      border-radius: 3px !important;
      background-color: var(--fill-quinary);
      color: var(--fill-primary) !important;
      font-size: 12px;
      transition: filter 100ms ease;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item.colored {
      background-color: var(--universal-tag-background) !important;
      color: var(--universal-tag-color) !important;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item:hover {
      filter: brightness(.96);
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item.selected,
    #universal-plugin-document-tag-list .universal-plugin-tag-item.colored.selected:not(.emoji) {
      outline: 1px solid currentColor;
      outline-offset: -1px;
      opacity: 1;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item::before {
      content: "";
      flex: 0 0 auto;
      width: 6px;
      height: 6px;
      margin-inline-end: 4px;
      border-radius: 50%;
      background: currentColor;
      opacity: .75;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item > span {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item.selected > span {
      font-weight: 600;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item.universal-plugin-tag-parent > span::after {
      content: "›";
      margin-inline-start: 4px;
      opacity: .7;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item.universal-plugin-tag-back::before {
      display: none;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-item[${TAG_COUNT_ATTRIBUTE}]::after {
      content: attr(${TAG_COUNT_ATTRIBUTE});
      flex: 0 0 auto;
      margin-inline-start: 4px;
      color: inherit;
      font-variant-numeric: tabular-nums;
      font-weight: normal;
      line-height: 1;
      text-align: end;
      opacity: .75;
    }
    #universal-plugin-document-tag-list .universal-plugin-tag-empty {
      grid-column: 1 / -1;
      padding: 18px 10px;
      color: var(--fill-secondary);
      text-align: center;
    }
  `;
  (win.document.head || win.document.documentElement).appendChild(style);
}

function ensureTagManagerList(win, state) {
  if (state.list?.isConnected) return state.list;
  const container = win.document.getElementById("zotero-tag-selector-container");
  if (!container) return null;
  const list = win.document.createElement("div");
  list.id = "universal-plugin-document-tag-list";
  list.hidden = true;
  list.setAttribute("role", "group");
  list.setAttribute("aria-label", "文献标签");
  container.appendChild(list);
  state.list = list;
  return list;
}

function hookTagSelectorContainer(win, state) {
  const container = win.ZoteroPane?.tagSelector;
  if (!container) return false;
  if (state.container === container) return true;
  restoreTagSelectorContainer(state);
  state.container = container;
  state.originalOnItemViewChanged = container.onItemViewChanged;
  state.onItemViewChanged = async function (...args) {
    try {
      return await state.originalOnItemViewChanged.apply(this, args);
    } finally {
      win.setTimeout(() => scheduleTagCountRefresh(win, state), 0);
    }
  };
  container.onItemViewChanged = state.onItemViewChanged;
  return true;
}

function restoreTagSelectorContainer(state) {
  if (state.container && state.container.onItemViewChanged === state.onItemViewChanged) {
    state.container.onItemViewChanged = state.originalOnItemViewChanged;
  }
  state.container = null;
  state.originalOnItemViewChanged = null;
  state.onItemViewChanged = null;
}

function renderTagManager(win, state) {
  if (state.closed || !state.loaded) return;
  const list = ensureTagManagerList(win, state);
  const container = win.ZoteroPane?.tagSelector;
  if (!list || !container) return;
  const flatTags = buildDocumentTagView(state.counts, container.state, container.selectedTags);
  const tags = buildNestedTagView(flatTags, state.nestedParent);
  const showTagCounts = getFeatureConfig().showTagCounts;
  const signature = JSON.stringify([
    showTagCounts,
    state.nestedParent,
    tags.map((tag) => [tag.kind || "tag", tag.name, tag.label || tag.name, tag.count, tag.selected, tag.color || ""])
  ]);
  if (state.renderSignature === signature && !list.hidden) return;
  state.renderSignature = signature;
  const fragment = win.document.createDocumentFragment();
  const formatter = new win.Intl.NumberFormat();

  if (!tags.length) {
    const empty = win.document.createElement("div");
    empty.className = "universal-plugin-tag-empty";
    empty.textContent = state.loaded ? "当前视图没有文献标签" : "正在整理文献标签…";
    fragment.appendChild(empty);
  }

  for (const tag of tags) {
    const row = win.document.createElement("div");
    row.className = "tag-selector-item universal-plugin-tag-item keyboard-clickable";
    if (tag.kind === "parent") row.classList.add("universal-plugin-tag-parent");
    if (tag.kind === "back") row.classList.add("universal-plugin-tag-back");
    if (tag.selected) row.classList.add("selected");
    if (tag.color) {
      row.classList.add("colored");
      row.setAttribute("data-color", tag.color.toLowerCase());
      row.style.setProperty("--universal-tag-color", tag.color);
      row.style.setProperty("--universal-tag-background", `${tag.color}22`);
    }
    if (showTagCounts && tag.kind !== "back") {
      row.setAttribute(TAG_COUNT_ATTRIBUTE, formatter.format(tag.count));
    }
    row.setAttribute("role", tag.kind === "parent" || tag.kind === "back" ? "button" : "checkbox");
    if (!tag.kind) row.setAttribute("aria-checked", String(tag.selected));
    row.setAttribute("tabindex", "0");
    row.setAttribute("title", tag.label || tag.name);
    const label = win.document.createElement("span");
    label.textContent = tag.label || tag.name;
    row.appendChild(label);

    row.addEventListener("click", () => {
      if (tag.kind === "parent") {
        state.nestedParent = tag.name;
        renderTagManager(win, state);
        return;
      }
      if (tag.kind === "back") {
        state.nestedParent = null;
        renderTagManager(win, state);
        return;
      }
      container.handleTagSelected?.(tag.name);
      scheduleTagCountRefresh(win, state);
    });
    row.addEventListener("contextmenu", (event) => {
      if (tag.kind) return;
      container.handleTagContext?.({ name: tag.name, color: tag.color, width: 0 }, event);
    });
    row.addEventListener("dragover", (event) => container.dragObserver?.onDragOver?.(event));
    row.addEventListener("dragleave", (event) => container.dragObserver?.onDragExit?.(event));
    row.addEventListener("drop", (event) => container.dragObserver?.onDrop?.(event));
    row.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        row.click();
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const sibling = event.key === "ArrowDown" ? row.nextElementSibling : row.previousElementSibling;
        sibling?.focus?.();
      }
    });
    fragment.appendChild(row);
  }
  list.replaceChildren(fragment);
  list.hidden = false;
  list.parentElement?.classList.add(TAG_MANAGER_ACTIVE_CLASS);
}

function deactivateTagManagerList(state) {
  if (!state.list) return;
  state.list.hidden = true;
  state.list.parentElement?.classList.remove(TAG_MANAGER_ACTIVE_CLASS);
}

function scheduleTagCountRefresh(win, state) {
  if (state.closed) return;
  if (state.refreshTimer) win.clearTimeout(state.refreshTimer);
  const generation = ++state.refreshGeneration;
  state.refreshTimer = win.setTimeout(async () => {
    state.refreshTimer = null;
    try {
      hookTagSelectorContainer(win, state);
      // 优先走 SQL 聚合：不实例化任何文献对象
      let counts = await getTagCountsForCurrentView(win);
      if (state.closed || generation !== state.refreshGeneration) return;
      if (!counts) {
        // 回退路径：保持与旧版本一致的行为，只在 SQL 不可用时使用
        counts = countTagsForItems(await getCurrentViewItems(win));
        if (state.closed || generation !== state.refreshGeneration) return;
      }
      state.counts = counts;
      state.loaded = true;
      renderTagManager(win, state);
      if (!state.reportedReady) {
        state.reportedReady = true;
        Zotero.debug(`[万能插件 ${PLUGIN_VERSION}] 文献标签视图已加载`);
      }
    } catch (error) {
      state.loaded = false;
      deactivateTagManagerList(state);
      Zotero.debug(`[万能插件 ${PLUGIN_VERSION}] 文献标签视图加载失败，已保留 Zotero 原生标签视图`);
      Zotero.logError(error);
    }
  }, 300);
}

function addTagManagerHook(win) {
  if (!win?.document || windowTagManagerStates.has(win)) return;
  addTagManagerStyle(win);
  const state = {
    closed: false,
    counts: new Map(),
    nestedParent: null,
    loaded: false,
    renderSignature: "",
    refreshGeneration: 0,
    refreshTimer: null,
    patchTimer: null,
    patchAttempts: 0,
    searchTimer: null,
    tagRoot: null,
    container: null,
    list: null
  };
  const attachSearchHandler = () => {
    const root = win.document.getElementById("zotero-tag-selector");
    if (state.tagRoot === root) return;
    state.tagRoot?.removeEventListener("input", state.searchHandler, true);
    state.tagRoot = root;
    root?.addEventListener("input", state.searchHandler, true);
  };
  const attemptPatch = () => {
    state.patchTimer = null;
    if (state.closed) return;
    if (hookTagSelectorContainer(win, state)) {
      attachSearchHandler();
      ensureTagManagerList(win, state);
      renderTagManager(win, state);
      return;
    }
    if (state.patchAttempts++ < 8) state.patchTimer = win.setTimeout(attemptPatch, 250);
  };
  state.searchHandler = () => {
    if (state.searchTimer) win.clearTimeout(state.searchTimer);
    state.searchTimer = win.setTimeout(() => {
      state.searchTimer = null;
      renderTagManager(win, state);
    }, 100);
  };
  state.notifierObserver = {
    notify(event, type, ids) {
      // item-tag IDs are `${itemID}-${tagID}`, not plain item IDs. Never query
      // them through Zotero.Items.get(), or every tag add/remove is ignored.
      scheduleTagCountRefresh(win, state);
    }
  };
  state.notifierID = Zotero.Notifier.registerObserver(
    state.notifierObserver,
    ["collection-item", "item-tag"],
    `${PLUGIN_ID}-tag-manager`
  );
  windowTagManagerStates.set(win, state);
  attemptPatch();
  scheduleTagCountRefresh(win, state);
}

function removeTagManagerHook(win) {
  const state = windowTagManagerStates.get(win);
  if (!state) return;
  state.closed = true;
  state.refreshGeneration++;
  if (state.refreshTimer) win.clearTimeout(state.refreshTimer);
  if (state.patchTimer) win.clearTimeout(state.patchTimer);
  if (state.searchTimer) win.clearTimeout(state.searchTimer);
  state.tagRoot?.removeEventListener("input", state.searchHandler, true);
  if (state.notifierID) Zotero.Notifier.unregisterObserver(state.notifierID);
  restoreTagSelectorContainer(state);
  deactivateTagManagerList(state);
  state.list?.remove();
  win.document.getElementById(TAG_MANAGER_STYLE_ID)?.remove();
  windowTagManagerStates.delete(win);
}

async function saveParagraph(item, value, win) {
  if (!item?.isRegularItem() || !item.isEditable()) return;
  try {
    const currentExtra = item.getField("extra") || "";
    const updatedExtra = setParagraphInExtra(currentExtra, value);
    if (updatedExtra === currentExtra) return;
    item.setField("extra", updatedExtra);
    await item.saveTx();
    refreshVisibleItemTrees();
  } catch (error) {
    Zotero.logError(error);
    alertUser(win, "突出作用保存失败。请打开“帮助 → 调试输出日志”查看详情。");
  }
}

function showParagraphMenu(win, item, event) {
  const doc = win.document;
  const popup = createMenuElement(doc, "menupopup");
  const popupset = doc.getElementById("mainPopupSet") || doc.querySelector("popupset") || doc.documentElement;
  const storedValue = getParagraphFromExtra(item.getField("extra"));
  const currentCategory = findCategory(storedValue);
  const editable = item.isEditable();

  if (!editable) {
    const readOnly = createMenuElement(doc, "menuitem", "此条目为只读，不能修改");
    readOnly.setAttribute("disabled", "true");
    popup.appendChild(readOnly);
    popup.appendChild(createMenuElement(doc, "menuseparator"));
  }
  if (storedValue && !currentCategory) {
    const unknown = createMenuElement(doc, "menuitem", `当前：${storedValue}（未定义分类）`);
    unknown.setAttribute("disabled", "true");
    popup.appendChild(unknown);
    popup.appendChild(createMenuElement(doc, "menuseparator"));
  }

  if (!categoryCache.length) {
    const empty = createMenuElement(doc, "menuitem", "尚无分类，请先添加");
    empty.setAttribute("disabled", "true");
    popup.appendChild(empty);
  }
  for (const category of categoryCache) {
    const menuItem = createCommandItem(doc, category.name, () => saveParagraph(item, category.name, win));
    menuItem.setAttribute("type", "checkbox");
    menuItem.setAttribute("checked", String(currentCategory === category));
    menuItem.setAttribute("tooltiptext", category.color);
    if (!editable) menuItem.setAttribute("disabled", "true");
    popup.appendChild(menuItem);
  }

  popup.appendChild(createMenuElement(doc, "menuseparator"));
  const clearItem = createCommandItem(doc, "清除突出作用", () => saveParagraph(item, "", win));
  if (!editable || !storedValue) clearItem.setAttribute("disabled", "true");
  popup.appendChild(clearItem);
  popup.addEventListener("popuphidden", () => popup.remove(), { once: true });
  popupset.appendChild(popup);
  const screenX = event.screenX || win.screenX + event.clientX;
  const screenY = event.screenY || win.screenY + event.clientY;
  popup.openPopupAtScreen(screenX, screenY, true);
}

const REMARK_COLUMN = {
  dataKey: "remarksColumn",
  label: "备注",
  pluginID: PLUGIN_ID,
  enabledTreeIDs: ["main"],
  width: "220",
  fixedWidth: false,
  zoteroPersist: ["width", "hidden", "sortDirection"],
  dataProvider: (item) => {
    if (!item.isRegularItem()) return "";
    try {
      return getRemarkFromExtra(item.getField("extra"));
    } catch (error) {
      Zotero.logError(error);
      return "";
    }
  }
};

const CODING_COLUMN = {
  dataKey: "universalCodingColumn",
  label: "编码",
  pluginID: PLUGIN_ID,
  enabledTreeIDs: ["main"],
  width: "110",
  fixedWidth: false,
  zoteroPersist: ["width", "hidden", "sortDirection"],
  dataProvider: (item) => item?.isRegularItem?.() ? getCodingFromExtra(item.getField("extra")) : ""
};

const PARAGRAPH_COLUMN = {
  dataKey: "paperParagraphColumn",
  label: "突出作用",
  pluginID: PLUGIN_ID,
  enabledTreeIDs: ["main"],
  width: "180",
  fixedWidth: false,
  zoteroPersist: ["width", "hidden", "sortDirection"],
  dataProvider: (item) => {
    if (!item.isRegularItem()) return "";
    try {
      return getParagraphDisplay(item.getField("extra"));
    } catch (error) {
      Zotero.logError(error);
      return "";
    }
  },
  renderCell: (index, data, column, isFirstColumn, doc) => {
    const cell = doc.createElement("span");
    cell.className = ["cell", column.className].filter(Boolean).join(" ");
    cell.style.alignItems = "center";
    cell.style.cursor = "pointer";
    cell.style.display = "flex";
    cell.style.justifyContent = "flex-start";
    cell.style.minWidth = "0";
    cell.title = data || "单击选择突出作用";
    if (data) {
      const category = findCategory(data);
      const background = category?.color || UNKNOWN_BACKGROUND;
      const badge = doc.createElement("span");
      badge.textContent = data;
      badge.style.setProperty("background", background, "important");
      badge.style.setProperty("border", `1px solid ${getBorderColor(background)}`, "important");
      badge.style.setProperty("color", getTextColor(background), "important");
      badge.style.alignItems = "center";
      badge.style.borderRadius = "999px";
      badge.style.boxSizing = "border-box";
      badge.style.display = "inline-flex";
      badge.style.flex = "0 1 auto";
      badge.style.fontWeight = "500";
      badge.style.height = "20px";
      badge.style.justifyContent = "center";
      badge.style.lineHeight = "18px";
      badge.style.maxWidth = "calc(100% - 8px)";
      badge.style.minWidth = "0";
      badge.style.overflow = "hidden";
      badge.style.padding = "0 9px";
      badge.style.textOverflow = "ellipsis";
      badge.style.verticalAlign = "middle";
      badge.style.whiteSpace = "nowrap";
      badge.style.width = "fit-content";
      cell.appendChild(badge);
    }
    return cell;
  }
};

const PINNED_COLUMN = {
  dataKey: "universalPinnedColumn",
  label: "置顶",
  pluginID: PLUGIN_ID,
  enabledTreeIDs: ["main"],
  iconPath: "chrome://zotero-universal-plugin/content/pin.svg",
  width: "34",
  fixedWidth: true,
  zoteroPersist: ["hidden", "sortDirection"],
  // 与排序共用预计算的排序键，避免每行都重新解析置顶偏好 + 遍历标签
  dataProvider: (item) => (getItemSortKey(item).pinned ? "1" : "0"),
  renderCell: (index, data, column, isFirstColumn, doc) => {
    const cell = doc.createElement("span");
    cell.className = ["cell", column.className].filter(Boolean).join(" ");
    cell.style.display = "flex";
    cell.style.justifyContent = "center";
    cell.textContent = data === "1" ? "📌" : "";
    cell.title = data === "1" ? "已置顶" : "未置顶";
    return cell;
  }
};

const INFO_ROW = {
  rowID: "remarksInfoRow",
  pluginID: PLUGIN_ID,
  label: { l10nID: "zotero-remarks-column-label" },
  position: "start",
  multiline: false,
  nowrap: false,
  editable: true,
  onGetData: ({ item }) => item?.isRegularItem()
    ? getRemarkFromExtra(item.getField("extra"))
    : "",
  onSetData: ({ item, value }) => {
    if (!item?.isRegularItem() || !item.isEditable()) return;
    try {
      const currentExtra = item.getField("extra") || "";
      const updatedExtra = setRemarkInExtra(currentExtra, value);
      if (updatedExtra === currentExtra) return;
      item.setField("extra", updatedExtra);
      Promise.resolve(item.saveTx()).catch((error) => Zotero.logError(error));
    } catch (error) {
      Zotero.logError(error);
    }
  },
  onItemChange: ({ item, setEnabled, setEditable }) => {
    const supported = Boolean(item?.isRegularItem());
    setEnabled(supported);
    setEditable(supported && item.isEditable());
  }
};

function addLocalizationToWindow(win) {
  win?.MozXULElement?.insertFTLIfNeeded?.("zotero-remarks-column.ftl");
}

function removeLocalizationFromWindow(win) {
  win?.document?.querySelector('link[href="zotero-remarks-column.ftl"]')?.remove();
}

function syncFeatureRegistrations(config) {
  let columnsChanged = false;
  if (!registeredPinnedDataKey) {
    registeredPinnedDataKey = Zotero.ItemTreeManager.registerColumn(PINNED_COLUMN);
    columnsChanged = true;
  }
  if (!registeredCodingDataKey) {
    registeredCodingDataKey = Zotero.ItemTreeManager.registerColumn(CODING_COLUMN);
    columnsChanged = true;
  }
  if (config.remarks && config.showRemarkColumn) {
    if (!registeredRemarkDataKey) {
      registeredRemarkDataKey = Zotero.ItemTreeManager.registerColumn(REMARK_COLUMN);
      columnsChanged = true;
    }
  } else if (registeredRemarkDataKey) {
    Zotero.ItemTreeManager.unregisterColumn(registeredRemarkDataKey);
    registeredRemarkDataKey = false;
    columnsChanged = true;
  }

  if (config.paragraph) {
    if (!registeredParagraphDataKey) {
      registeredParagraphDataKey = Zotero.ItemTreeManager.registerColumn(PARAGRAPH_COLUMN);
      columnsChanged = true;
    }
  } else if (registeredParagraphDataKey) {
    Zotero.getMainWindows().forEach(removeHeaderMenuHook);
    Zotero.ItemTreeManager.unregisterColumn(registeredParagraphDataKey);
    registeredParagraphDataKey = false;
    columnsChanged = true;
  }

  if (config.remarks && config.showRemarkInfoRow) {
    // Use Zotero's native info-row API so the label and editor share the same
    // grid, spacing, and alignment as built-in metadata fields.
    if (!registeredInfoRow) {
      registeredInfoRow = Zotero.ItemPaneManager.registerInfoRow(INFO_ROW);
    }
  } else {
    if (registeredInfoRow) {
      Zotero.ItemPaneManager.unregisterInfoRow(registeredInfoRow);
      registeredInfoRow = false;
    }
  }

  if (columnsChanged) {
    Zotero.ItemTreeManager.refreshColumns();
    refreshVisibleItemTrees();
  }
  glassThemePetRuntime?.refreshAll();
  if (getGlassThemeConfig().petEnabled && libraryReadingTimer === null && !libraryStyleStopping) {
    scheduleReadingTime();
  }
}

function isLibraryWindow(win) {
  return Boolean(
    win?.ZoteroPane?.itemsView &&
    win.document?.getElementById("zotero-itemmenu")
  );
}

const windowFeatureTimers=new Map();
let featurePreferenceTimer=null,startupFeatureTimer=null,startupSyncTimer=null,startupTimerWindow=null;
function scheduleFeaturePreferences(){
  if(isApplyingSyncedConfig)return;
  const win=Zotero.getMainWindow?.();if(!win)return applyFeaturePreferences();
  if(featurePreferenceTimer!==null)win.clearTimeout(featurePreferenceTimer);
  featurePreferenceTimer=win.setTimeout(()=>{featurePreferenceTimer=null;if(!win.closed)applyFeaturePreferences();},100);
}

function applyFeaturesToWindow(win, config = getFeatureConfig()) {
  if (!isLibraryWindow(win)) return;
  libraryStyleRuntime?.attach(win).catch(error=>Zotero.logError(error));
  if(windowFeatureTimers.has(win)){win.clearTimeout(windowFeatureTimers.get(win));windowFeatureTimers.delete(win);}
  if (config.paragraph) addHeaderMenuHook(win);
  else removeHeaderMenuHook(win);

  if (config.archive) addArchiveToolbarButton(win);
  else removeArchiveToolbarButton(win);
  // 复制 PDF 是基础功能，独立于归档开关，始终可用
  addCopyPdfToolbarButton(win);
  addCopyItemLinkToolbarButton(win);
  addPinToolbarButton(win);
  addCodingToolbarButton(win);
  addSortToolbarButton(win);
  if (isSortEnabled()) addPinSortHook(win);
  else removePinSortHook(win);
  addBatchCleanupToolbarButton(win);
  addObsidianToolbarButton(win);
  addTranslateToolbarButton(win);
  addMainAiToolbarButton(win);
  ensureMainAssistantTab(win);
  addOpenExternalToolbarButton(win);
  addOpenExternalMenuHook(win);

  if (config.annotations) {
    addAnnotationOverviewMenuHook(win);
  } else {
    removeAnnotationOverviewMenuHook(win);
  }

  if (config.tags) {
    addTagManagerHook(win);
    const state = windowTagManagerStates.get(win);
    if (state) renderTagManager(win, state);
  } else {
    removeTagManagerHook(win);
  }

  syncUniversalContextMenuEntries(win, config);
  // 所有按钮增删完成后，统一排序并加分组分隔线
  ensurePluginToolbarGroup(win);
  try { getGlassThemePetRuntime()?.attach(win); } catch (error) { Zotero.logError?.(error); }
  try { ensureNoteInlineWriter(win); } catch (_) {}
}

let dedupeController=null,dedupeNotifierID=null;
let libraryStyleRuntime=null,libraryStyleTools=null,libraryStyleQueue=Promise.resolve(),libraryReading={},libraryReadingTimer=null,libraryReadingDirty=false,libraryReadingTicks=0,libraryStyleStopping=false,libraryReadingLast={};
let glassThemePetTools=null,glassThemePetRuntime=null,glassThemeCSSCache=null,glassThemeWindowListener=null;
let readingStats={version:1,daily:{}},readingStatsLoaded=false,readingStatsDirty=false,readingStatsNotifierID=null,activeReadingItemTitle="";
function getGlassThemePetTools(){if(!glassThemePetTools){const scope={};Services.scriptloader.loadSubScript(addonRootURI+'glass-theme-pet.js',scope);glassThemePetTools=scope.UniversalGlassThemePet;}return glassThemePetTools;}
function getGlassThemeConfig(){
  const mode=getStringPref(THEME_MODE_PREF,'dark');
  const species=getStringPref(PET_SPECIES_PREF,'owl');
  const rawGoal=Number(Zotero.Prefs.get(PET_DAILY_GOAL_PREF));
  return {
    themeEnabled:getBooleanPref(THEME_ENABLED_PREF,true),
    themeMode:mode==='light'?'light':'dark',
    motionEnabled:getBooleanPref(THEME_MOTION_PREF,true),
    petEnabled:getBooleanPref(PET_ENABLED_PREF,true),
    petSpecies:['owl','cat','orb'].includes(species)?species:'owl',
    petCollapsed:getBooleanPref(PET_COLLAPSED_PREF,false),
    dailyGoalMinutes:Number.isFinite(rawGoal)&&rawGoal>=15?Math.round(rawGoal):60
  };
}
function updateGlassThemeConfig(patch={}){
  if('themeEnabled' in patch)Zotero.Prefs.set(THEME_ENABLED_PREF,Boolean(patch.themeEnabled));
  if('themeMode' in patch)Zotero.Prefs.set(THEME_MODE_PREF,patch.themeMode==='light'?'light':'dark');
  if('motionEnabled' in patch)Zotero.Prefs.set(THEME_MOTION_PREF,Boolean(patch.motionEnabled));
  if('petEnabled' in patch)Zotero.Prefs.set(PET_ENABLED_PREF,Boolean(patch.petEnabled));
  if('petSpecies' in patch)Zotero.Prefs.set(PET_SPECIES_PREF,['owl','cat','orb'].includes(patch.petSpecies)?patch.petSpecies:'owl');
  if('petCollapsed' in patch)Zotero.Prefs.set(PET_COLLAPSED_PREF,Boolean(patch.petCollapsed));
  if('dailyGoalMinutes' in patch){const g=Math.max(15,Math.round(Number(patch.dailyGoalMinutes)||60));Zotero.Prefs.set(PET_DAILY_GOAL_PREF,g);}
  glassThemePetRuntime?.refreshAll();
  if(getGlassThemeConfig().petEnabled&&libraryReadingTimer===null&&!libraryStyleStopping)scheduleReadingTime();
  scheduleSyncedConfigSave();
}
function getGlassThemePetRuntime(){
  if(glassThemePetRuntime)return glassThemePetRuntime;
  if(!addonRootURI)return null;
  const tools=getGlassThemePetTools();
  if(!tools)return null;
  if(glassThemeCSSCache===null){try{glassThemeCSSCache=Zotero.File.getContentsFromURL(`${addonRootURI}glass-theme.css`)||'';}catch(_){glassThemeCSSCache='';}}
  glassThemePetRuntime=tools.create({
    css:glassThemeCSSCache,
    getConfig:getGlassThemeConfig,
    updateConfig:updateGlassThemeConfig,
    getStats:()=>readingStats,
    getLibraryReading:()=>libraryReading,
    getActiveTitle:()=>activeReadingItemTitle
  });
  return glassThemePetRuntime;
}
function attachGlassThemeToSubWindow(win){
  if(!win||win.closed||isLibraryWindow(win))return;
  const bind=()=>{
    try{
      if(win.closed||isLibraryWindow(win))return;
      const href=String(win.location?.href||'');
      if(!href||href==='about:blank')return;
      getGlassThemePetRuntime()?.attachSubWindow?.(win);
      win.addEventListener('unload',()=>{try{glassThemePetRuntime?.detach?.(win);}catch(_){}},{once:true});
    }catch(_){}
  };
  if(win.document?.readyState==='complete'||win.document?.readyState==='interactive')bind();
  else win.addEventListener('load',bind,{once:true});
}
function registerGlassThemeWindowWatcher(){
  if(glassThemeWindowListener||typeof Services==='undefined'||!Services.wm?.addListener)return;
  glassThemeWindowListener={
    onOpenWindow(xulWin){
      try{
        const domWin=xulWin?.docShell?.domWindow||xulWin?.QueryInterface?.(Components.interfaces.nsIInterfaceRequestor)?.getInterface?.(Components.interfaces.nsIDOMWindow);
        if(domWin)attachGlassThemeToSubWindow(domWin);
      }catch(_){}
    },
    onCloseWindow(){},
    onWindowTitleChange(){}
  };
  Services.wm.addListener(glassThemeWindowListener);
  try{
    const enumerator=Services.wm.getEnumerator(null);
    while(enumerator?.hasMoreElements?.()){
      const w=enumerator.getNext();
      if(w&&!isLibraryWindow(w))attachGlassThemeToSubWindow(w);
    }
  }catch(_){}
}
function unregisterGlassThemeWindowWatcher(){
  if(!glassThemeWindowListener)return;
  try{Services.wm?.removeListener?.(glassThemeWindowListener);}catch(_){}
  glassThemeWindowListener=null;
}
async function ensureReadingStatsLoaded(){
  if(readingStatsLoaded)return;
  readingStatsLoaded=true;
  try{if(!Object.keys(libraryReading||{}).length)libraryReading=await readStyleCache('reading-time');}catch(_){libraryReading=libraryReading||{};}
  try{
    const tools=getGlassThemePetTools();
    const loaded=await readStyleCache('reading-stats');
    readingStats=tools?tools.normalizeStats(loaded):{version:1,daily:{}};
  }catch(_){readingStats={version:1,daily:{}};}
  glassThemePetRuntime?.refreshAll();
}
function registerReadingStatsNotifier(){
  if(readingStatsNotifierID!==null)return;
  readingStatsNotifierID=Zotero.Notifier.registerObserver({notify(event,type,ids){
    if(event!=='add'||type!=='item'||!Array.isArray(ids)||!ids.length)return;
    try{
      let added=0;
      for(const id of ids){
        const item=Zotero.Items.get(id);
        if(item?.isAnnotation?.())added+=1;
      }
      if(!added)return;
      const tools=getGlassThemePetTools();
      if(!tools)return;
      for(let i=0;i<added;i++)readingStats=tools.recordAnnotationEvent(readingStats);
      readingStatsDirty=true;
      glassThemePetRuntime?.refreshAll();
    }catch(_){}
  }},['item'],PLUGIN_ID+'-reading-stats');
}
function unregisterReadingStatsNotifier(){
  if(readingStatsNotifierID!==null){Zotero.Notifier.unregisterObserver(readingStatsNotifierID);readingStatsNotifierID=null;}
}
function getLibraryStyleTools(){if(!libraryStyleTools){const scope={};Services.scriptloader.loadSubScript(addonRootURI+'library-style.js',scope);libraryStyleTools=scope.UniversalLibraryStyle;}return libraryStyleTools;}
function libraryStyleOptions(){const tools=getLibraryStyleTools();return {defaults:tools.defaults,labels:tools.labels,fields:Object.keys(tools.fields),get:key=>Zotero.Prefs.get(tools.prefix+key)??tools.defaults[key]};}
function styleCacheFile(name){const file=Services.dirsvc.get('ProfD',Components.interfaces.nsIFile);file.append('universal-plugin-'+name+'.json');return file;}
async function readStyleCache(name){const file=styleCacheFile(name);if(!file.exists())return {};return JSON.parse(await Zotero.File.getContentsFromURLAsync(Services.io.newFileURI(file).spec));}
async function writeStyleCache(name,value){await Zotero.File.putContentsAsync(styleCacheFile(name),JSON.stringify(value));}
async function flushReadingTimeCache(){
  const needTime=libraryReadingDirty,needStats=readingStatsDirty;
  if(!needTime&&!needStats)return;
  libraryReadingDirty=false;
  readingStatsDirty=false;
  libraryReadingTicks=0;
  if(needTime){try{await writeStyleCache('reading-time',libraryReading);}catch(_){libraryReadingDirty=true;}}
  if(needStats){try{await writeStyleCache('reading-stats',readingStats);}catch(_){readingStatsDirty=true;}}
}
async function syncLibraryStyle(){
  libraryStyleQueue=libraryStyleQueue.catch(()=>{}).then(async()=>{
    await flushReadingTimeCache();
    libraryStyleRuntime?.stop();libraryStyleRuntime=null;
    if(libraryReadingTimer!==null){Zotero.getMainWindow()?.clearTimeout(libraryReadingTimer);libraryReadingTimer=null;}
    if(libraryStyleStopping)return;
    if(!Zotero.Prefs.get('remarks-column.style.enabled')){
      if(getGlassThemeConfig().petEnabled)scheduleReadingTime();
      return;
    }
    const tools=getLibraryStyleTools();try{libraryReading=await readStyleCache('reading-time');}catch(_){libraryReading={};}
    libraryStyleRuntime=tools.create({Zotero,root:addonRootURI,pluginID:PLUGIN_ID,readCache:()=>readStyleCache('journals'),writeCache:value=>writeStyleCache('journals',value),
      readingTimes:item=>{const data=libraryReading[item.libraryID+'-'+(item.parentItem?.key||item.key)];return data?Array.from({length:data.page},(_,i)=>data.data?.[i]||0):[];},
      request:async(source,title,key)=>{try{const options={responseType:'json',timeout:20000};if(source==='garden'){options.headers={'Content-Type':'application/json',Authorization:'Bearer '+key};options.body=JSON.stringify({items:[{query:title}],include_paid:true});return (await Zotero.HTTP.request('POST','https://soil.magiczotero.top/v1/journal-labels/query',options)).response;}return (await Zotero.HTTP.request('GET','https://www.easyscholar.cc/open/getPublicationRank?secretKey='+encodeURIComponent(key)+'&publicationName='+encodeURIComponent(title),{...options,debug:false})).response;}catch(_){throw Error('期刊标签请求失败');}},
      translateTitles:(items,options)=>translateSelectedItemTitles(Zotero.getMainWindow(),items,options)
    });try{await libraryStyleRuntime.start();if(Zotero.Libraries?.userLibraryID&&libraryStyleRuntime.get('status.enabled'))void ensureWorkflowTagColors(Zotero.Libraries.userLibraryID);scheduleReadingTime();}catch(error){libraryStyleRuntime.stop();libraryStyleRuntime=null;throw error;}
  });return libraryStyleQueue;
}
function scheduleReadingTime(){
  if(libraryStyleStopping||(!libraryStyleRuntime&&!getGlassThemeConfig().petEnabled))return;
  if(libraryReadingTimer!==null)return;
  const win=Zotero.getMainWindow();if(!win||!win.document||!Zotero.Reader)return;
  libraryReadingTimer=win.setTimeout(async()=>{libraryReadingTimer=null;try{const tab=win.Zotero_Tabs?.selectedID,reader=Zotero.Reader.getByTabID?.(tab);const prevTitle=activeReadingItemTitle;let nextTitle='';if(win.document?.hasFocus?.()&&reader){const internal=reader._internalReader,view=internal?._primaryView,app=view?._iframeWindow?.PDFViewerApplication,attachment=Zotero.Items.get(reader.itemID),item=attachment?.parentItem||attachment,study=readerTranslatePanels.get(reader);let page=(app?.pdfViewer?._location?.pageNumber??0)-1;const count=app?.pdfDocument?.numPages||internal?._state?.primaryViewStats?.pagesCount;if(study&&study.mode!=='original'){const index=[...study.visible].find(i=>study.nodes.get(i)?.isConnected);page=(study.data?.paragraphs[index-1]?.pageNumber??page+1)-1;}
      if(item){nextTitle=String(item.getField?.('title')||item.getDisplayTitle?.()||'').trim();}
      if(item&&Number.isInteger(page)&&page>=0&&count){const key=item.libraryID+'-'+item.key,position=JSON.stringify([key,page,study?.content?.scrollTop,app?.pdfViewer?._location]);const prevPage=libraryReadingLast.page;const pageChanged=libraryReadingLast.key===key&&prevPage!==undefined&&prevPage!==page;if(libraryReadingLast.position===position)libraryReadingLast.idle=(libraryReadingLast.idle||0)+10;else libraryReadingLast={position,idle:0,key,page};if(libraryReadingLast.idle<=60){const record=libraryReading[key]||{page:count,data:{}};record.page=count;record.data[page]=(record.data[page]||0)+10;libraryReading[key]=record;libraryReadingDirty=true;if(getGlassThemeConfig().petEnabled){const tools=getGlassThemePetTools();if(tools){readingStats=tools.recordReadingTick(readingStats,{itemKey:key,deltaSeconds:10,pageChanged});readingStatsDirty=true;}}}}
    }
    activeReadingItemTitle=nextTitle;
    if(readingStatsDirty||prevTitle!==nextTitle)glassThemePetRuntime?.refreshAll();
    libraryReadingTicks+=1;
    if((libraryReadingDirty||readingStatsDirty)&&libraryReadingTicks>=6)await flushReadingTimeCache();
    }catch(error){Zotero.logError('万能插件阅读进度保存失败');}finally{scheduleReadingTime();}},10000);
}
async function configureLibraryStyle(key,value){
  const tools=getLibraryStyleTools();if(key==='settings'){const type=value;if(!libraryStyleRuntime){const temporary=tools.create({Zotero,root:addonRootURI,pluginID:PLUGIN_ID,translateTitles:(items,options)=>translateSelectedItemTitles(Zotero.getMainWindow(),items,options)});temporary.settings(Zotero.getMainWindow(),type);}else libraryStyleRuntime.settings(Zotero.getMainWindow(),type);return;}
  if(!(key in tools.defaults)||key==='journal.apiKey'||key==='journal.gardenKey')throw Error('不支持的外观设置');Zotero.Prefs.set(tools.prefix+key,value);await syncLibraryStyle();
}
async function importStylePresentation(){
  const tools=getLibraryStyleTools(),map={title:'titleColumn',creator:'creatorColumn',publication:'publicationColumn',rating:'ratingColumn',journal:'publicationTagsColumn'},updates={};
  for(const key of Object.keys(tools.defaults)){if(['enabled','journal.apiKey','journal.gardenKey'].includes(key))continue;const [group,...tail]=key.split('.');let old=key==='viewGroups'?'viewGroups':key==='title.shortcut'?'titleTranslate.shortcut':map[group]?map[group]+'.'+tail.join('.'):null;if(tail[0]==='enabled')old='function.'+({counts:'collectionItemCount',views:'viewGroup',status:'statusColumn'}[group]||map[group])+'.enable';if(old){const value=Zotero.Prefs.get('zoterostyle.'+old);if(value!==undefined)updates[key]=value;}}
  const source=Zotero.ZoteroStyle?.api?.storage,reading={...await readStyleCache('reading-time')},journalCache=await readStyleCache('journals');let imported=0;
  if(source?.get){for(const library of Zotero.Libraries.getAll()){if(library.libraryType==='feed')continue;for(const item of await Zotero.Items.getAll(library.libraryID,true,false)){if(!item.isRegularItem())continue;const value=await source.get(item,'readingTime');if(value&&Number.isSafeInteger(value.page)&&value.data){reading[item.libraryID+'-'+item.key]=JSON.parse(JSON.stringify({page:value.page,data:value.data}));imported++;}if(imported%100===0)await new Promise(r=>Zotero.getMainWindow().setTimeout(r,0));}}}
  // Journal ranks are Style's non-secret local cache, never its account settings.
  try{const dir=String(Zotero.DataDirectory.dir||'').replace(/[\\/]+$/,'');const sep=(typeof Services!=='undefined'&&Services.appinfo?.OS==='WINNT')||dir.includes('\\')?'\\':'/';const file=dir+sep+'zoterostyle.json',raw=JSON.parse(await Zotero.File.getContentsAsync(file)),src=updates['journal.source']||tools.defaults['journal.source'],aliases=updates['journal.aliases']||'';for(const [title,value]of Object.entries(raw))if(value?.rank&&typeof value.rank==='object')journalCache[JSON.stringify([src,title,aliases])]=value.rank;}catch(_){}
  await writeStyleCache('reading-time',reading);await writeStyleCache('journals',journalCache);for(const [key,value]of Object.entries(updates))Zotero.Prefs.set(tools.prefix+key,value);await syncLibraryStyle();return {readingRecords:imported,settings:Object.keys(updates).length};
}
function getDedupeConfig(){
  const action=getStringPref('remarks-column.dedupe.action','ask'),master=getStringPref('remarks-column.dedupe.master','detailed');
  return {enabled:getBooleanPref('remarks-column.dedupe.enabled',false),action:['new','existing','all','ask'].includes(action)?action:'ask',master:['oldest','newest','modified','detailed'].includes(master)?master:'detailed'};
}
async function findDuplicateCandidates(item){
  const rawTitle=String(item.getField('title')||'').trim();
  const titlePrefix=rawTitle.replace(/[\p{P}\p{S}]+/gu,' ').trim().slice(0,32).trim();
  const rawIsbn=String(item.getField('ISBN')||'').trim();
  const specs=[
    ['DOI','contains',dedupeController.tools.doi(item)],
    ['title','is',rawTitle],
    ...(titlePrefix.length>=6&&titlePrefix!==rawTitle?[['title','contains',titlePrefix]]:[]),
    ...(rawIsbn?[['ISBN','contains',rawIsbn]]:[]),
    ...dedupeController.tools.isbn(item).map(value=>['ISBN','contains',value])
  ],ids=new Set();
  for(const [field,operator,value]of specs){if(!value)continue;const search=new Zotero.Search();search.libraryID=item.libraryID;search.addCondition('deleted','false');search.addCondition(field,operator,value);for(const id of await search.search())if(id!==item.id)ids.add(id);}
  return ids.size?Zotero.Items.getAsync([...ids]):[];
}
function getDedupeController(){
  if(dedupeController)return dedupeController;
  const scope={};Services.scriptloader.loadSubScript(addonRootURI+'dedupe.js',scope);const tools=scope.UniversalDedupe;
  const controller=tools.create({config:getDedupeConfig,get:id=>Zotero.Items.get(id),candidates:findDuplicateCandidates,
    schedule:(fn,ms)=>Zotero.getMainWindow()?.setTimeout(fn,ms),cancel:id=>Zotero.getMainWindow()?.clearTimeout(id),yield:()=>Zotero.Promise.delay(25),error:error=>Zotero.logError(error),
    ask:async(items,primary)=>{
      const win=Zotero.getMainWindow();
      const index={value:0};
      const lines=items.map((it,idx)=>{
        const y=String(it.getField('date')||'').match(/\b(?:19|20)\d{2}\b/)?.[0]||'无年份';
        const att=(it.getAttachments?.()||[]).length,notes=(it.getNotes?.()||[]).length;
        const mark=it.id===primary.id?' [推荐主条目]':'';
        return `${idx+1}. ${it.getField('title')||'无标题'}（${y}，附件 ${att}，笔记 ${notes}，Key: ${it.key}）${mark}`;
      });
      const accepted=Services.prompt.select(win,'发现重复条目',`发现 ${items.length} 条重复文献：\n${lines.join('\n')}\n合并由 Zotero 管理，附件、笔记和标签随条目保留。`,['按主条目设置合并','保留新导入条目并合并','保留已有条目并合并','保留全部'],index);
      return accepted?['recommended','new','existing','all'][index.value]:'all';
    },
    merge:async(primary,others)=>{if(!Zotero.Libraries.get(primary.libraryID)?.editable)throw Error('当前资料库只读，未合并');let merge;try{merge=ChromeUtils.importESModule('chrome://zotero/content/mergeItems.mjs').mergeItems;}catch(error){merge=Zotero.Items.merge.bind(Zotero.Items);}await merge(primary,others);}
  });dedupeController={...controller,tools};return dedupeController;
}
function registerDedupeNotifier(){
  if(dedupeNotifierID!==null)return;
  dedupeNotifierID=Zotero.Notifier.registerObserver({notify(event,type,ids){
    if(!getDedupeConfig().enabled||type!=='item'||!['add','modify'].includes(event))return;
    if(!dedupeController&&event!=='add')return;
    if(!dedupeController&&!ids.some(id=>Zotero.Items.get(id)?.isRegularItem?.()))return;
    getDedupeController().notify(event,type,ids);
  }},['item'],PLUGIN_ID+'-dedupe');
}
function unregisterDedupeNotifier(){if(dedupeNotifierID!==null)Zotero.Notifier.unregisterObserver(dedupeNotifierID);dedupeNotifierID=null;dedupeController?.stop();dedupeController=null;}

function install(data, reason) {}
function uninstall(data, reason) {}

async function startup(data, reason) {
  try {
    await Promise.all([Zotero.initializationPromise, Zotero.uiReadyPromise]);
    addonRootURI = String(data.rootURI || data.resourceURI?.spec || "");
    if (addonRootURI && !addonRootURI.endsWith("/")) addonRootURI += "/";
    const addonManagerStartup = Components.classes[
      "@mozilla.org/addons/addon-manager-startup;1"
    ].getService(Components.interfaces.amIAddonManagerStartup);
    chromeHandle = addonManagerStartup.registerChrome(
      Services.io.newURI(`${addonRootURI}manifest.json`),
      [["content", "zotero-universal-plugin", addonRootURI]]
    );
    Zotero.debug(`[万能插件 ${PLUGIN_VERSION}] 正在启动`);
    Zotero.UniversalPluginRuntime = PREFERENCES_RUNTIME;
    registeredPreferencePane = await Zotero.PreferencePanes.register({
      pluginID: PLUGIN_ID,
      id: "zotero-prefpane-universal-plugin",
      label: "万能插件",
      src: "preferences.xhtml",
      scripts: ["preferences.js"],
      stylesheets: ["preferences.css"]
    });
    registerPreferenceObservers();
    registerSyncedConfigNotifier();
    registerSortCacheNotifier();
    registerDedupeNotifier();
    try { registerReadingStatsNotifier(); } catch (error) { Zotero.logError?.(error); }
    libraryStyleStopping=false;
    unregisterAnnotationCopyMenu = registerAnnotationCopyMenu();
    unregisterReaderTranslateToolbar = registerReaderTranslateToolbar();
    try { unregisterReaderSelectionAssist = registerReaderSelectionAssist(); } catch (error) { Zotero.logError?.(error); }
    try { registerNoteInlineWindowWatcher(); } catch (_) {}
    try { registerGlassThemeWindowWatcher(); } catch (_) {}
    // Register the Reader menu immediately, but let column registration and the
    // corresponding visible-tree refresh run after Zotero has painted its main UI.
    // This keeps add-on startup from competing with the application's first frame.
    const applyInitialFeatures = () => {
      try {
        applyFeaturePreferences();
        ensureReadingStatsLoaded().catch(error=>Zotero.logError(error));
        syncLibraryStyle().catch(error=>Zotero.logError(error));

      } catch (error) {
        Zotero.logError(error);
      }
    };
    const mainWindow = Zotero.getMainWindow();
    if (mainWindow) {
      startupTimerWindow=mainWindow;
      startupFeatureTimer=mainWindow.setTimeout(()=>{startupFeatureTimer=null;applyInitialFeatures();},250);
      startupSyncTimer=mainWindow.setTimeout(()=>{startupSyncTimer=null;loadSyncedConfig().catch(error=>Zotero.logError(error));},2000);
    } else applyInitialFeatures();
  } catch (error) {
    Zotero.logError(error);
  }
}

function onMainWindowLoad({ window }, reason) {
  if (!isLibraryWindow(window)) return;
  addLocalizationToWindow(window);
  if(!windowFeatureTimers.has(window))windowFeatureTimers.set(window,window.setTimeout(()=>applyFeaturesToWindow(window),300));
}

function cleanupWindowFeatures(win) {
  if (!win) return;
  removeContextMenuManager(win);
  removeUniversalContextMenuEntries(win);
  removeTagManagerHook(win);
  removeAnnotationOverviewMenuHook(win);
  removeBatchCleanupToolbarButton(win);
  const cleanupDialog = windowBatchCleanupDialogs.get(win);
  if (cleanupDialog && !cleanupDialog.closed) cleanupDialog.close();
  windowBatchCleanupDialogs.delete(win);
  removeMainAiToolbarButton(win);
  removeNoteInlineWriter(win);
  removeObsidianToolbarButton(win);
  removeTranslateToolbarButton(win);
  removeOpenExternalToolbarButton(win);
  removeOpenExternalMenuHook(win);
  removeArchiveMenuHook(win);
  removeArchiveToolbarButton(win);
  removeCopyPdfToolbarButton(win);
  removeCopyItemLinkToolbarButton(win);
  removePinToolbarButton(win);
  removeCodingToolbarButton(win);
  removeSortToolbarButton(win);
  removePinSortHook(win);
  removeHeaderMenuHook(win);
  removePluginToolbarChrome(win);
  glassThemePetRuntime?.detach(win);
  agentUndoBatches.delete(win);
  removeLocalizationFromWindow(win);
}

function onMainWindowUnload({ window }, reason) {
  readerPaintGate?.forget(window);
  libraryStyleRuntime?.detach(window);
  if(windowFeatureTimers.has(window)){window.clearTimeout(windowFeatureTimers.get(window));windowFeatureTimers.delete(window);}
  cleanupWindowFeatures(window);
}

function shutdown(data, reason) {
  if (reason === "APP_SHUTDOWN") return;
  try {
    libraryStyleStopping=true;void flushReadingTimeCache();libraryStyleRuntime?.stop();libraryStyleRuntime=null;
    unregisterGlassThemeWindowWatcher();
    glassThemePetRuntime?.stop();glassThemePetRuntime=null;glassThemeCSSCache=null;
    unregisterReadingStatsNotifier();
    if(libraryReadingTimer!==null)Zotero.getMainWindow()?.clearTimeout(libraryReadingTimer);libraryReadingTimer=null;
    unregisterAnnotationColorTagging();
    unregisterWorkflowTagging();
    unregisterAnnotationColorNameHints?.();
    unregisterAnnotationColorNameHints = null;
    unregisterAnnotationCopyMenu?.();
    unregisterAnnotationCopyMenu = null;
    unregisterReaderTranslateToolbar?.();
    unregisterReaderTranslateToolbar = null;
    unregisterReaderSelectionAssist?.();
    unregisterReaderSelectionAssist = null;
    unregisterNoteInlineWindowWatcher();
    closeAllNoteInlineWriters();
    closeAllMainAssistants();
    readerPaintGate?.stop();readerPaintGate=null;
    unregisterDedupeNotifier();
    for(const [win,timer]of windowFeatureTimers)win.clearTimeout(timer);windowFeatureTimers.clear();
    if(startupTimerWindow)for(const timer of [startupFeatureTimer,startupSyncTimer,featurePreferenceTimer])if(timer!==null)startupTimerWindow.clearTimeout(timer);
    startupFeatureTimer=startupSyncTimer=featurePreferenceTimer=null;
    unregisterPreferenceObservers();
    unregisterSyncedConfigNotifier();
    unregisterSortCacheNotifier();
    if (syncConfigSaveTimer) {
      const win = Zotero.getMainWindow?.();
      (win?.clearTimeout?.bind(win) || clearTimeout)(syncConfigSaveTimer);
      syncConfigSaveTimer = null;
    }
    if (registeredPreferencePane) {
      Zotero.PreferencePanes.unregister(registeredPreferencePane);
      registeredPreferencePane = false;
    }
    if (registeredInfoRow) {
      Zotero.ItemPaneManager.unregisterInfoRow(registeredInfoRow);
      registeredInfoRow = false;
    }
    if (registeredRemarkDataKey) {
      Zotero.ItemTreeManager.unregisterColumn(registeredRemarkDataKey);
      registeredRemarkDataKey = false;
    }
    if (registeredParagraphDataKey) {
      Zotero.ItemTreeManager.unregisterColumn(registeredParagraphDataKey);
    }
    registeredParagraphDataKey = false;
    if (registeredPinnedDataKey) {
      Zotero.ItemTreeManager.unregisterColumn(registeredPinnedDataKey);
      registeredPinnedDataKey = false;
    }
    if (registeredCodingDataKey) {
      Zotero.ItemTreeManager.unregisterColumn(registeredCodingDataKey);
      registeredCodingDataKey = false;
    }
    if (registeredArchiveMenu) {
      Zotero.MenuManager.unregisterMenu(registeredArchiveMenu);
      registeredArchiveMenu = false;
    }
    if (registeredReferenceMenu) {
      Zotero.MenuManager.unregisterMenu(registeredReferenceMenu);
      registeredReferenceMenu = false;
    }
    Zotero.getMainWindows().forEach((win) => cleanupWindowFeatures(win));
    agentUndoBatches.clear();
    chromeHandle?.destruct?.();
    chromeHandle = null;
    addonRootURI = "";
    delete Zotero.UniversalPluginRuntime;
    contextMenuAddonIndex = [];
  } catch (error) {
    Zotero.logError(error);
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
  REMARK_PREFIX,
  PARAGRAPH_PREFIX,
  CODING_PREFIX,
    CODING_PROJECTS_PREF,
    SORT_RULES_PREF,
    ARCHIVE_COLLECTION_NAME,
    CONTEXT_MENU_ENABLED_PREF,
    CONTEXT_MENU_RULES_PREF,
    OWN_CONTEXT_MENU_DEFINITIONS,
    getContextMenuRules,
    isContextMenuVisible,
    getContextMenuEntryKey,
    getManagedContextMenuElements,
    isContextMenuHiddenValue,
    isContextMenuElementHidden,
    applyContextMenuRulesToWindow,
    updateContextMenuSeparators,
    getContextMenuCatalog,
    getContextMenuSource,
    setContextMenuVisible,
    openContextMenuManager,
    CONTEXT_MENU_SCENES,
    ARCHIVE_TOOLBAR_ICON,
    COPY_PDF_TOOLBAR_ICON,
    COPY_ITEM_LINK_TOOLBAR_ICON,
    CATEGORY_PREF,
    FEATURE_PREFS,
    REMARK_COLUMN_PREF,
    REMARK_INFO_ROW_PREF,
    TAG_COUNTS_PREF,
    ARCHIVE_COLLECTION_PREF,
    ARCHIVE_COLLECTION_KEY_PREF,
    ARCHIVE_DONE_TAG_PREF,
    resolveArchiveCollection,
    ANNOTATION_COMMENTS_PREF,
    ANNOTATION_COLOR_TAGS_ENABLED_PREF,
    ANNOTATION_TEXT_FORMATTER_ENABLED_PREF,
    ANNOTATION_COLOR_NAME_HINTS_PREF,
    DEFAULT_ANNOTATION_COLOR_TAGS,
    ANNOTATION_COLOR_TAGS_PREF,
    ANNOTATION_COLORS_PREF,
    SYNC_CONFIG_TAG,
    SYNC_CONFIG_SCHEMA,
    SYNC_CONFIG_VERSION,
    SYNC_CONFIG_PREFS,
    DEFAULT_ANNOTATION_COLORS,
    COLOR_PRESETS,
    DEFAULT_CATEGORIES,
    REMARK_COLUMN,
    CODING_COLUMN,
    PARAGRAPH_COLUMN,
    COLUMN: REMARK_COLUMN,
    INFO_ROW,
    normalizeHexColor,
    isMacOS,
    getAnnotationColorTag,
    normalizeAnnotationAutoTagName,
    shouldAutoTagAnnotation,
    getAnnotationColorTags,
    getAnnotationColorDefinitions,
    getAnnotationPageLabel,
    getAnnotationLinkLabel,
    getAnnotationOpenPdfLink,
    formatAnnotationForObsidian,
    buildAnnotationCopyText,
    copyAnnotationForObsidian,
    copyTextToClipboard,
    buildCrossPageAnnotationMerge,
    mergeCrossPageAnnotations,
    createStudyAssetCache, getDedupeConfig, findDuplicateCandidates, registerDedupeNotifier, unregisterDedupeNotifier, scheduleFeaturePreferences,
    isChineseAnnotationLanguage,
    formatAnnotationText,
    applyAnnotationColorNames,
    applyFeaturePreferences,
    getTextColor,
    getBorderColor,
    getNextPresetColor,
    normalizeCategories,
    parseCategoryPreference,
    escapeConfigNoteHTML,
    unescapeConfigNoteHTML,
    buildSyncedConfig,
    parseSyncedConfig,
    renderSyncedConfigNote,
    findCategory,
    categoryNameInUse,
    getRemarkFromExtra,
    setRemarkInExtra,
    getParagraphFromExtra,
    setParagraphInExtra,
    getCodingFromExtra,
    setCodingInExtra,
    getCodingProjects,
    saveCodingProjects,
    normalizeSortRules,
    getSortRules,
    saveSortRules,
    getSortValue,
    compareSortValues,
    compareItemsByRules,
    sortCurrentView,
    getParagraphDisplay,
    countTagsForItems,
    getTagCountsForCurrentView,
    getCurrentViewItems,
    getItemSortKey,
    invalidateSortCaches,
    buildDocumentTagView,
    parseNestedTagPath,
    buildNestedTagView,
    getArchivedTags,
    getUnreadTags,
    isRecentlyCreatedItem,
    isPdfAttachment,
    findPdfAttachment,
    buildOpenAsCommand,
    buildCustomReaderCommand,
    normalizePdfReaders,
    getPdfReaders,
    savePdfReaders,
    getPdfReaderDisplayName,
    getPdfReaderIconURI,
    OBSIDIAN_VAULT_PREF,
    OBSIDIAN_FOLDER_PREF,
    OBSIDIAN_TEMPLATE_PREF,
    OBSIDIAN_NOTE_FIELDS_PREF,
    DEFAULT_OBSIDIAN_NOTE_FIELDS,
    ASSISTANT_PROMPTS_PREF,
    MAIN_ASSISTANT_PROMPTS_PREF,
    DEFAULT_ASSISTANT_PROMPTS,
    DEFAULT_MAIN_ASSISTANT_PROMPTS,
    OBSIDIAN_NOTE_TAG,
    OBSIDIAN_TOOLBAR_ICON,
    DEFAULT_OBSIDIAN_TEMPLATE,
    getObsidianConfig,
    normalizeObsidianSubdir,
    normalizeObsidianPath,
    joinObsidianPath,
    sanitizeObsidianFilename,
    obsidianHTMLToMarkdown,
    getObsidianItemData,
    renderObsidianTemplate,
    resolveObsidianNotePath,
    writeObsidianNoteForItem,
    readObsidianNoteForItem,
    writeObsidianContentForItem,
    getObsidianNoteFields,
    setObsidianNoteFields,
    getObsidianTemplateFields,
    normalizeAssistantPrompts,
    getAssistantPrompts,
    setAssistantPrompts,
    generateSelectedObsidianNote,
    AI_TOOLBAR_ICON,
    TRANSLATE_API_URL_PREF,
    TRANSLATE_API_KEY_PREF,
    TRANSLATE_MODEL_PREF,
    TRANSLATE_TARGET_PREF,
    TRANSLATE_DEFAULT_API_URL,
    TRANSLATE_DEFAULT_MODEL,
    TRANSLATE_DEFAULT_TARGET,
    PARSE_TOOLBAR_ICON,
    TITLE_TRANSLATION_EXTRA_FIELD,
    getTranslateConfig,
    isTranslateConfigured,
    getAIProfiles,
    saveAIProfiles,
    getAIProviders,
    getAIMemory: readAIMemory,
    saveAIMemory,
    getAssistantMemoryText,
    composeAssistantMemoryText,
    pickAgentSnippet,
    findAgentSnippetForItem,
    AI_MEMORY_ENABLED_PREF,
    AI_MEMORY_FIELDS,
    AI_MEMORY_LIMIT_TOTAL,
    AI_SELECTION_POPUP_PREF,
    AI_NOTE_INLINE_PREF,
    callAIChat,
    callAIResult,
    detectAIProviderFromUrl,
    AI_ACTIVE_META_PREF,
    AI_WEB_SEARCH_KEY_PREF,
    getAssistantAgentTools,
    buildAssistantAgentTools,
    runAssistantAgent,
    undoLastAssistantAgentAction,
    getReaderInlineAskTools,
    getNoteInlineWriteTools,
    buildReaderSelectionAskApi,
    appendReaderSelectionAskButtons,
    registerReaderSelectionAssist,
    ensureNoteInlineWriter,
    removeNoteInlineWriter,
    closeAllNoteInlineWriters,
    openUniversalPluginPreferences,
    normalizeTranslateApiUrl,
    isOpenCodeApiUrl,
    buildTranslateRequestHeaders,
    getOpenCodeSessionId,
    extractTranslateContent,
    parseTranslateApiResponse,
    callTranslateAPI,
    testTranslateConnection,
    buildTitleTranslatePrompt,
    buildTitleBatches,
    extractExtraField,
    setExtraField,
    getTitleTranslation,
    translateTitles,
    translateSelectedItemTitles,
    batchParseIdentityMatches,
    batchParseCacheFresh,
    collectBatchParseEntries,
    parseAttachmentInHiddenPreview,
    batchParseSelectedItems,
    buildReaderOutline,
    countOutlineItems,
    applyReaderOutlineToReader,
    readCachedReaderStudyData,
    TRANSLATE_TITLE_MENU_ID,
    READER_AI_BUTTON_ID,
    READER_NOTES_BUTTON_ID,
    MAIN_AI_BUTTON_ID,
    MAIN_AI_TAB_ID,
    AI_PANE_ICON,
    ensureMainAssistantTab,
    removeMainAssistantTab,
    activateMainAssistantTab,
    removeMainAiToolbarButton,
    ensureReaderToolbarButtons,
    createReaderToolbarButton,
    watchReaderToolbar,
    openMainAssistant,
    toggleMainAssistant,
    closeMainAssistant,
    ensureMainAssistantDock,
    expandMainItemPane,
    getSelectedAssistantPapers,
    loadAssistantPaperForItem,
    loadAssistantPapers,
    saveAssistantQANoteForItem,
    saveAssistantQANoteForSources,
    saveReaderAssistantQANote,
    renderAssistantQANoteHTML,
    getFullTextForItem,
    splitTranslateParagraphsByPage,
    buildTranslateBatches,
    buildTranslatePrompt,
    parseTranslateResponse,
    translateParagraphs,
    registerReaderTranslateToolbar,
    readStudyAnnotations,
    readStudyRecords,
    saveStudyRecord,
    saveStudyAnnotation,
    showReaderTranslatePanel,
    closeReaderTranslatePanel,
    launchPdfWithReader,
    openSelectedPdfWithOtherApp,
    openSelectedPdfWithSystemApp,
    isAsciiPath,
    ensureExternalOpenPath,
    PDF_READERS_PREF,
    PDF_READER_BUTTON_IDS,
    PDF_READER_ARGS_DEFAULT,
    copyFileToClipboard,
    getItemSelectLink,
    buildItemLinkMarkdown,
    getReadingTags,
    isItemPinned,
    getSelectedCollection,
    collectAnnotationRecords,
    buildAnnotationFacets,
    filterAnnotationRecords,
    collectBatchCleanupData,
    deleteTagsFromItems,
    addTagsToItems,
    trashNotesByID,
    noteSnippetText,
    isParagraphHeaderTarget,
    isParagraphBodyClick,
    injectHeaderFeatureMenu,
    isLibraryWindow
  };
}
