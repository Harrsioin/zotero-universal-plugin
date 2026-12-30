/* 阅读器右侧面板：AI 助手（复用全文翻译的 AI 配置）与 Obsidian 固定模板笔记。 */
var ReaderAssistant = (() => {
  "use strict";
  const MAX_CONTEXT_CHARS = 14000;
  const MAX_MULTI_CONTEXT_CHARS = 18000;
  const MAX_HISTORY_MESSAGES = 12;
  const NOTE_AUTOSAVE_DELAY = 1500;
  const NOTE_BACKUP_INTERVAL = 5 * 60 * 1000;
  const DEFAULT_NOTE_FIELDS = Object.freeze(["研究问题", "方法数据", "核心结论", "我的判断", "tags"]);
  const FALLBACK_PROMPTS = Object.freeze([
    { id: "summarize-paper", label: "总结本文内容", prompt: "请总结本文的主要内容：研究问题、理论框架、研究方法、核心发现与结论。" },
    { id: "summarize-page", label: "总结当前页面", prompt: "请总结当前页面的主要内容：先用 2-3 句话概括本页主题，再列出关键论点、证据或数据（尽量注明段落编号或页码），最后说明本页与全文主题的联系。" },
    { id: "explain-concepts", label: "解释核心概念", prompt: "请解释本文的核心概念：逐一给出概念名称、论文中的定义或语境、它在论证中的作用，并说明概念之间的关系。" },
    { id: "methods", label: "分析研究方法", prompt: "请分析本文的研究设计与方法：数据来源、样本、分析方法、适用条件与可能的局限。" }
  ]);
  const CONTEXT_MODES = Object.freeze(["pdf", "annotations", "none"]);
  const INPUT_HEIGHT_MIN = 44;
  const INPUT_HEIGHT_MAX = 360;
  const INPUT_HEIGHT_DEFAULT = 58;

  function normalizeText(value) {
    return String(value ?? "").replace(/\u0000/g, "").replace(/\r\n?/g, "\n").trim();
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[ch]));
  }

  function inlineMarkdown(escaped) {
    const codeSpans = [];
    let out = String(escaped).replace(/`([^`\n]+)`/g, (_, code) => {
      const token = `\u0000CODE${codeSpans.length}\u0000`;
      codeSpans.push(`<code>${code}</code>`);
      return token;
    });
    out = out
      .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
      .replace(/__([^_\n]+)__/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>")
      .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
    return out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)] || "");
  }

  /** 轻量 Markdown → 安全 HTML；先转义所有原始 HTML，再处理常见语法。 */
  function renderMarkdown(source) {
    const text = normalizeText(source);
    if (!text) return "";
    const lines = text.split("\n");
    const html = [];
    let paragraph = [];
    let listType = "";
    let quote = [];
    const flushParagraph = () => {
      if (!paragraph.length) return;
      html.push(`<p>${paragraph.map((line) => inlineMarkdown(escapeHTML(line))).join("<br>")}</p>`);
      paragraph = [];
    };
    const closeList = () => { if (listType) { html.push(`</${listType}>`); listType = ""; } };
    const flushQuote = () => {
      if (!quote.length) return;
      html.push(`<blockquote>${quote.map((line) => inlineMarkdown(escapeHTML(line))).join("<br>")}</blockquote>`);
      quote = [];
    };
    const openList = (type) => {
      if (listType !== type) { closeList(); html.push(`<${type}>`); listType = type; }
    };
    const splitTableRow = (line) => {
      let row = String(line || "").trim();
      if (row.startsWith("|")) row = row.slice(1);
      if (row.endsWith("|") && !row.endsWith("\\|")) row = row.slice(0, -1);
      const cells = [];
      let current = "";
      let inCode = false;
      for (let index = 0; index < row.length; index++) {
        const ch = row[index];
        if (ch === "\\" && row[index + 1] === "|") { current += "|"; index++; continue; }
        if (ch === "`") { inCode = !inCode; current += ch; continue; }
        if (ch === "|" && !inCode) { cells.push(current.trim()); current = ""; continue; }
        current += ch;
      }
      cells.push(current.trim());
      return cells;
    };
    const tableSeparator = (line) => {
      if (!String(line || "").includes("|")) return null;
      const cells = splitTableRow(line);
      if (cells.length < 2 || !cells.every((cell) => /^:?-{2,}:?$/.test(cell))) return null;
      return cells.map((cell) => cell.startsWith(":") && cell.endsWith(":") ? "center" : cell.endsWith(":") ? "right" : cell.startsWith(":") ? "left" : "");
    };
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const fence = line.match(/^\s*```/);
      if (fence) {
        flushParagraph(); flushQuote(); closeList();
        const code = [];
        for (i++; i < lines.length && !/^\s*```/.test(lines[i]); i++) code.push(lines[i]);
        html.push(`<pre><code>${escapeHTML(code.join("\n"))}</code></pre>`);
        continue;
      }
      if (!line.trim()) { flushParagraph(); flushQuote(); closeList(); continue; }
      const heading = line.match(/^\s{0,3}(#{1,4})\s+(.+?)\s*#*\s*$/);
      if (heading) {
        flushParagraph(); flushQuote(); closeList();
        const level = heading[1].length + 2;
        html.push(`<h${level}>${inlineMarkdown(escapeHTML(heading[2]))}</h${level}>`);
        continue;
      }
      // GFM 表格：表头行 + 分隔行（--- / :---: 等），单元格内支持行内 Markdown。
      if (line.includes("|") && i + 1 < lines.length) {
        const aligns = tableSeparator(lines[i + 1]);
        if (aligns) {
          flushParagraph(); flushQuote(); closeList();
          const headers = splitTableRow(line);
          const rows = [];
          let rowIndex = i + 2;
          while (rowIndex < lines.length && lines[rowIndex].trim() && lines[rowIndex].includes("|") && !tableSeparator(lines[rowIndex])) {
            rows.push(splitTableRow(lines[rowIndex]));
            rowIndex++;
          }
          const columns = Math.max(headers.length, aligns.length, ...rows.map((row) => row.length));
          const alignStyle = (column) => aligns[column] ? ` style="text-align:${aligns[column]}"` : "";
          const headCells = Array.from({ length: columns }, (_, column) =>
            `<th${alignStyle(column)}>${inlineMarkdown(escapeHTML(headers[column] || ""))}</th>`).join("");
          const bodyRows = rows.map((row) => `<tr>${Array.from({ length: columns }, (_, column) =>
            `<td${alignStyle(column)}>${inlineMarkdown(escapeHTML(row[column] || ""))}</td>`).join("")}</tr>`).join("");
          html.push(`<div class="upra-table-wrap"><table><thead><tr>${headCells}</tr></thead>${bodyRows ? `<tbody>${bodyRows}</tbody>` : ""}</table></div>`);
          i = rowIndex - 1;
          continue;
        }
      }
      if (/^\s*(?:---+|\*\*\*+|___+)\s*$/.test(line)) {
        flushParagraph(); flushQuote(); closeList(); html.push("<hr>"); continue;
      }
      const bullet = line.match(/^\s*[-*•]\s+(.+)$/);
      if (bullet) { flushParagraph(); flushQuote(); openList("ul"); html.push(`<li>${inlineMarkdown(escapeHTML(bullet[1]))}</li>`); continue; }
      const ordered = line.match(/^\s*\d+[.)、]\s+(.+)$/);
      if (ordered) { flushParagraph(); flushQuote(); openList("ol"); html.push(`<li>${inlineMarkdown(escapeHTML(ordered[1]))}</li>`); continue; }
      const quoted = line.match(/^\s*>\s?(.*)$/);
      if (quoted) { flushParagraph(); closeList(); quote.push(quoted[1]); continue; }
      flushQuote(); closeList(); paragraph.push(line);
    }
    flushParagraph(); flushQuote(); closeList();
    return html.join("");
  }

  function canonicalNoteFieldKey(key) {
    const value = String(key ?? "").trim();
    if (!value) return "";
    return value === "标签" ? "tags" : value;
  }

  function noteFieldLabel(key) {
    const canonical = canonicalNoteFieldKey(key);
    return canonical === "tags" ? "标签" : canonical;
  }

  function normalizeNoteFieldList(value) {
    const list = Array.isArray(value) ? value : [];
    const seen = new Set();
    const result = [];
    for (const raw of list) {
      const key = canonicalNoteFieldKey(raw).slice(0, 80);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      result.push(key);
      if (result.length >= 24) break;
    }
    return result;
  }

  function normalizeContextMode(value) {
    return CONTEXT_MODES.includes(value) ? value : "pdf";
  }

  const AGENT_PERMISSION_MODES = Object.freeze(["safe", "auto", "yolo"]);
  function normalizeAgentPermission(value) {
    return AGENT_PERMISSION_MODES.includes(value) ? value : "safe";
  }

  function normalizeAssistantPrefs(raw) {
    const height = Number(raw?.inputHeight);
    return {
      inputHeight: Number.isFinite(height)
        ? Math.max(INPUT_HEIGHT_MIN, Math.min(INPUT_HEIGHT_MAX, Math.round(height)))
        : INPUT_HEIGHT_DEFAULT,
      contextMode: normalizeContextMode(raw?.contextMode),
      customPrompt: String(raw?.customPrompt ?? "").slice(0, 4000),
      agentEnabled: Boolean(raw?.agentEnabled),
      agentPermission: normalizeAgentPermission(raw?.agentPermission)
    };
  }

  function normalizeAttachments(raw) {
    const list = Array.isArray(raw) ? raw : [];
    const seen = new Set();
    const result = [];
    for (const entry of list) {
      const key = String(entry?.key ?? "").trim();
      const id = Number(entry?.id);
      const identity = key || (Number.isFinite(id) ? `id:${id}` : "");
      if (!identity || seen.has(identity)) continue;
      seen.add(identity);
      result.push({
        id: Number.isFinite(id) ? id : 0,
        key,
        title: String(entry?.title ?? "").trim() || key || "未命名文献"
      });
      if (result.length >= 12) break;
    }
    return result;
  }

  function normalizeFieldValue(value) {
    return String(value ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").replace(/\s+$/, "");
  }

  function stripYamlComment(text) {
    let quote = "";
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quote) {
        if (ch === "\\" && quote === '"') { i++; continue; }
        if (ch === quote) quote = "";
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === "#" && (i === 0 || /\s/.test(text[i - 1]))) return text.slice(0, i).trimEnd();
    }
    return text;
  }

  function unquoteYamlScalar(raw) {
    let text = stripYamlComment(String(raw ?? "").trim());
    if (!text) return "";
    if (text.startsWith('"')) {
      try { return String(JSON.parse(text)); } catch (_) {
        if (text.endsWith('"') && text.length >= 2) {
          return text.slice(1, -1).replace(/\\n/g, "\n").replace(/\\"/g, '"').replace(/\\\\/g, "\\");
        }
      }
    }
    if (text.startsWith("'") && text.endsWith("'") && text.length >= 2) {
      return text.slice(1, -1).replace(/''/g, "'");
    }
    return text;
  }

  function splitYamlFlowList(inner) {
    const items = [];
    let current = "";
    let quote = "";
    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (quote) {
        current += ch;
        if (ch === "\\" && quote === '"' && i + 1 < inner.length) { current += inner[++i]; continue; }
        if (ch === quote) quote = "";
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; current += ch; continue; }
      if (ch === ",") { items.push(current.trim()); current = ""; continue; }
      current += ch;
    }
    if (current.trim() || items.length) items.push(current.trim());
    return items.filter((item) => item !== "");
  }

  function parseFrontmatterEntry(lines, start, end) {
    const match = lines[start].match(/^([^\s#][^:]*?)\s*:\s*(.*)$/);
    if (!match) return null;
    let replaceEnd = end;
    while (replaceEnd > start + 1 && !lines[replaceEnd - 1].trim()) replaceEnd--;
    const key = match[1].trim();
    const rest = stripYamlComment(match[2].trim());
    const continuation = lines.slice(start + 1, replaceEnd);
    if (/^[|>][+-]?\d*$/.test(rest)) {
      const style = rest[0];
      const nonblank = continuation.filter((line) => line.trim());
      const indent = nonblank.length
        ? Math.min(...nonblank.map((line) => (line.match(/^\s*/) || [""])[0].length))
        : 0;
      const dedented = continuation.map((line) => line.trim() ? line.slice(indent) : "");
      let value;
      if (style === "|") value = dedented.join("\n");
      else {
        const folded = [];
        let buffer = [];
        for (const line of dedented) {
          if (!line.trim()) {
            if (buffer.length) { folded.push(buffer.join(" ")); buffer = []; }
            folded.push("");
          } else buffer.push(line.trim());
        }
        if (buffer.length) folded.push(buffer.join(" "));
        value = folded.join("\n").replace(/\n{3,}/g, "\n\n");
      }
      value = normalizeFieldValue(value);
      return { key, rawKey: key, value, array: null, style: "block" };
    }
    if (!rest) {
      const items = [];
      let isList = false;
      for (const line of continuation) {
        if (!line.trim()) continue;
        const itemMatch = line.match(/^\s*-\s*(.*)$/);
        if (!itemMatch) { isList = false; break; }
        isList = true;
        items.push(unquoteYamlScalar(itemMatch[1]));
      }
      if (isList) return { key, rawKey: key, value: items.join(", "), array: items, style: "list" };
      return { key, rawKey: key, value: "", array: null, style: "plain" };
    }
    if (/^\[[\s\S]*\]\s*$/.test(rest)) {
      const inner = rest.slice(1, -1);
      const items = splitYamlFlowList(inner).map(unquoteYamlScalar);
      return { key, rawKey: key, value: items.join(", "), array: items, style: "flow" };
    }
    const value = normalizeFieldValue(unquoteYamlScalar(rest));
    return { key, rawKey: key, value, array: null, style: "scalar" };
  }

  function parseFrontmatter(content) {
    const source = String(content ?? "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const lines = source.split("\n");
    let closing = -1;
    if (lines.length && lines[0].trim() === "---") {
      for (let i = 1; i < lines.length; i++) {
        if (/^(?:---|\.\.\.)\s*$/.test(lines[i])) { closing = i; break; }
      }
    }
    if (closing <= 0) return { hasFrontmatter: false, closing: -1, lines, entries: [] };
    const spans = [];
    let current = null;
    for (let i = 1; i < closing; i++) {
      const line = lines[i];
      if (/^[^\s#-][^:]*:/.test(line)) {
        if (current) { current.end = i; spans.push(current); }
        current = { start: i, end: closing };
      }
    }
    if (current) { current.end = closing; spans.push(current); }
    const entries = [];
    for (const span of spans) {
      const parsed = parseFrontmatterEntry(lines, span.start, span.end);
      if (!parsed) continue;
      // 字段结束行去掉与下一字段之间的空行，替换时保留原分隔空行。
      let replaceEnd = span.end;
      while (replaceEnd > span.start + 1 && !lines[replaceEnd - 1].trim()) replaceEnd--;
      Object.assign(parsed, { start: span.start, end: replaceEnd });
      entries.push(parsed);
    }
    return { hasFrontmatter: true, closing, lines, entries };
  }

  function frontmatterKeys(content) {
    const parsed = parseFrontmatter(content);
    const seen = new Set();
    const result = [];
    for (const entry of parsed.entries) {
      const key = canonicalNoteFieldKey(entry.key);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      result.push(key);
    }
    return result;
  }

  function readNoteFieldValues(content, fieldKeys = DEFAULT_NOTE_FIELDS) {
    const fields = normalizeNoteFieldList(fieldKeys);
    const parsed = parseFrontmatter(content);
    const values = {};
    for (const field of fields) {
      const entry = parsed.entries.find((item) => canonicalNoteFieldKey(item.key) === field);
      values[field] = entry ? normalizeFieldValue(entry.value) : "";
    }
    return values;
  }

  function yamlFlowScalar(text) {
    const value = String(text ?? "");
    if (!value) return '""';
    if (/^[A-Za-z0-9_\u3400-\u9fff][A-Za-z0-9 _\-./\u3400-\u9fff]*$/.test(value) && !/\s$/.test(value)) {
      if (!/^(?:true|false|null|yes|no|on|off|~)$/i.test(value)) return value;
    }
    return JSON.stringify(value);
  }

  function serializeNoteFieldLines(rawKey, canonicalKey, rawValue) {
    const value = normalizeFieldValue(rawValue);
    if (canonicalKey === "tags") {
      const seen = new Set();
      const tags = value.split(/[,，\n]/).map((item) => item.trim()).filter((item) => {
        if (!item || seen.has(item)) return false;
        seen.add(item);
        return true;
      });
      return [`${rawKey}: [${tags.map(yamlFlowScalar).join(", ")}]`];
    }
    if (!value) return [`${rawKey}: ""`];
    if (value.includes("\n")) {
      return [`${rawKey}: |-`, ...value.split("\n").map((line) => (line ? `  ${line}` : ""))];
    }
    return [`${rawKey}: ${JSON.stringify(value)}`];
  }

  /** 只更新指定 YAML 字段，保留模板/笔记正文与其他字段的原始写法。 */
  function updateNoteFieldValues(content, updates, fieldKeys = null) {
    const source = String(content ?? "").replace(/\r\n?/g, "\n");
    const parsed = parseFrontmatter(source);
    const fields = fieldKeys ? normalizeNoteFieldList(fieldKeys) : Object.keys(updates || {}).map(canonicalNoteFieldKey);
    const updatesByKey = {};
    for (const field of fields) {
      const raw = updates && Object.prototype.hasOwnProperty.call(updates, field)
        ? updates[field]
        : Object.entries(updates || {}).find(([key]) => canonicalNoteFieldKey(key) === field)?.[1];
      updatesByKey[field] = normalizeFieldValue(raw);
    }
    if (!parsed.hasFrontmatter) {
      const insertLines = [];
      for (const field of fields) {
        const value = updatesByKey[field];
        if (!value) continue;
        const lines = serializeNoteFieldLines(field, field, value);
        insertLines.push(...lines);
      }
      if (!insertLines.length) return source;
      return `---\n${insertLines.join("\n")}\n---\n${source}`;
    }
    const lines = parsed.lines.slice();
    const edits = [];
    const insertions = [];
    for (const field of fields) {
      const value = updatesByKey[field];
      const entry = parsed.entries.find((item) => canonicalNoteFieldKey(item.key) === field);
      if (entry) {
        const current = normalizeFieldValue(entry.value);
        if (current === value) continue;
        edits.push({ start: entry.start, end: entry.end, lines: serializeNoteFieldLines(entry.rawKey || entry.key, field, value) });
      } else if (field === "tags") {
        const tags = value.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
        if (tags.length) insertions.push(...serializeNoteFieldLines("tags", "tags", value));
      } else if (value) {
        insertions.push(...serializeNoteFieldLines(field, field, value));
      }
    }
    if (insertions.length) edits.push({ start: parsed.closing, end: parsed.closing, lines: insertions });
    edits.sort((a, b) => b.start - a.start);
    for (const edit of edits) lines.splice(edit.start, edit.end - edit.start, ...edit.lines);
    return lines.join("\n");
  }

  function paragraphPage(paragraph) {
    const number = Number(paragraph?.pageNumber);
    if (Number.isFinite(number) && number >= 1) return Math.floor(number);
    const zeroBased = Number(paragraph?.page);
    if (Number.isFinite(zeroBased) && zeroBased >= 0) return Math.floor(zeroBased) + 1;
    return 0;
  }

  const QUERY_STOPWORDS = new Set([
    "the", "and", "for", "that", "with", "this", "from", "are", "was", "were", "have", "has", "what", "how", "why", "paper", "study",
    "本文", "论文", "研究", "内容", "什么", "哪些", "如何", "怎么", "请问", "一下", "主要", "分析", "总结", "解释", "介绍", "说明", "列出", "概括"
  ]);

  function queryTokens(text) {
    const source = String(text || "").toLowerCase();
    const raw = new Set();
    for (const word of source.match(/[a-z0-9][a-z0-9_-]{1,}/g) || []) raw.add(word);
    for (const run of source.match(/[\u3400-\u9fff]+/g) || []) {
      if (run.length === 1) raw.add(run);
      for (let i = 0; i < run.length - 1; i++) raw.add(run.slice(i, i + 2));
    }
    const filtered = [...raw].filter((token) => !QUERY_STOPWORDS.has(token));
    return filtered.length ? filtered : [...raw];
  }

  function relevanceScore(text, tokens) {
    const lower = String(text || "").toLowerCase();
    let score = 0;
    for (const token of tokens) if (lower.includes(token)) score += token.length > 2 ? 2 : 1;
    return score;
  }

  function selectRelevantParagraphs(paragraphs, query, limit = 10) {
    const tokens = queryTokens(query);
    const scored = paragraphs.map((paragraph, index) => ({ paragraph, index, score: relevanceScore(paragraph.text, tokens) }));
    scored.sort((a, b) => b.score - a.score || a.index - b.index);
    const positive = scored.filter((entry) => entry.score > 0).slice(0, limit);
    const chosen = positive.length ? positive : scored.slice(0, Math.min(limit, scored.length));
    return chosen.sort((a, b) => a.index - b.index).map((entry) => entry.paragraph);
  }

  function formatParagraphForAI(paragraph, maxChars = 1800) {
    const page = paragraphPage(paragraph);
    const kind = String(paragraph?.kind || "paragraph");
    const tag = `[p${paragraph.index}${page ? ` · 第${page}页` : ""}]`;
    let body = "";
    if (kind === "table" && Array.isArray(paragraph?.cells) && paragraph.cells.length) {
      const colCount = Math.max(...paragraph.cells.map((r) => Array.isArray(r) ? r.length : 0), 1);
      const cell = (v) => String(v || "").replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();
      const norm = (row) => Array.from({ length: colCount }, (_, i) => cell(row?.[i]?.text || ""));
      const rows = [
        `| ${norm(paragraph.cells[0]).join(" | ")} |`,
        `| ${Array(colCount).fill("---").join(" | ")} |`,
        ...paragraph.cells.slice(1).map((r) => `| ${norm(r).join(" | ")} |`)
      ];
      body = `${paragraph.assetLabel ? `**${normalizeText(paragraph.assetLabel)}**\n` : ""}${rows.join("\n")}`;
    } else if (kind === "heading") {
      const level = Math.min(4, Math.max(2, Number(paragraph.level) || 2));
      body = `${"#".repeat(level)} ${normalizeText(paragraph.text).replace(/\s+/g, " ")}`;
    } else if (kind === "equation") {
      body = `$$${normalizeText(paragraph.text).replace(/\s+/g, " ")}$$`;
    } else if (kind === "figure") {
      body = `> [图] ${normalizeText(paragraph.text).replace(/\s+/g, " ")}`;
    } else {
      body = normalizeText(paragraph.text).replace(/\s+/g, " ");
    }
    if (!body) return "";
    const room = Math.max(0, maxChars - tag.length - 2);
    if (room < 100) return "";
    if (body.length > room) body = `${body.slice(0, room - 1)}…`;
    return kind === "table" ? `${tag}\n${body}` : `${tag} ${body}`;
  }

  function buildPaperContext(paper, options = {}) {
    const contextMode = normalizeContextMode(options.contextMode);
    if (contextMode === "none") return "";
    const paragraphs = (paper?.paragraphs || []).filter((p) => /[\p{L}\p{N}]/u.test(String(p?.text || "")));
    const lines = ["【文献信息】"];
    if (paper?.title) lines.push(`题名：${paper.title}`);
    if (paper?.authors) lines.push(`作者：${paper.authors}`);
    if (paper?.year) lines.push(`年份：${paper.year}`);
    if (paper?.publication) lines.push(`出处：${paper.publication}`);
    if (paper?.doi) lines.push(`DOI：${paper.doi}`);
    if (paper?.abstract) lines.push(`摘要：${paper.abstract}`);
    const selection = normalizeText(options.selection || "");
    if (contextMode === "annotations") {
      const annotations = (paper?.annotations || []).filter((entry) => normalizeText(entry?.text) || normalizeText(entry?.comment));
      lines.push("【用户划线/批注】");
      if (!annotations.length) {
        lines.push("（当前文献还没有划线或批注；请先提示用户在 PDF 中划线或添加批注。）");
      } else {
        let used = 0;
        for (const [index, entry] of annotations.entries()) {
          const page = Number(entry?.pageNumber);
          const label = `[划线 ${index + 1}${page ? ` · 第${page}页` : ""}]`;
          const text = normalizeText(entry.text).replace(/\s+/g, " ");
          const comment = normalizeText(entry.comment).replace(/\s+/g, " ");
          const line = `${label} ${text}${comment ? ` ｜批注：${comment}` : ""}`.trim();
          if (used + line.length > MAX_CONTEXT_CHARS) break;
          lines.push(line.slice(0, 1800));
          used += line.length + 1;
        }
      }
      if (selection) lines.push(`【用户当前选中的文字】\n${selection.slice(0, 4000)}`);
      return lines.join("\n");
    }
    const headings = paragraphs.filter((p) => p.kind === "heading").map((p) => normalizeText(p.text)).filter(Boolean).slice(0, 40);
    if (headings.length) lines.push(`章节标题：${headings.join("；")}`);
    const pageIndex = Number.isInteger(options.pageIndex) ? options.pageIndex : null;
    const action = options.action || "ask";
    const isPageRequest = action === "page" || /本页|这一页|当前页|当前页面|这页|this page|current page/i.test(options.question || "");
    let selected = [];
    if (isPageRequest && pageIndex !== null) {
      selected = paragraphs.filter((p) => paragraphPage(p) === pageIndex + 1 && p.kind !== "reference");
      if (!selected.length) {
        const pageText = normalizeText(options.pageText || "");
        if (pageText) lines.push(`【第 ${pageIndex + 1} 页文本】\n${pageText.slice(0, 6000)}`);
        else selected = paragraphs.slice(0, 12);
      }
    } else if (action === "concepts") {
      const abstract = paragraphs.filter((p) => p.role === "abstract");
      const body = paragraphs.filter((p) => p.kind === "paragraph" && p.role !== "reference");
      const seen = new Set();
      selected = [...abstract, ...body].filter((p) => {
        const key = `${p.index}:${p.text.slice(0, 60)}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 16);
    } else if (action === "prompt" && /总结|概括|综述|全文|本文|研究框架|主要结论|核心发现/.test(options.question || "")) {
      // 提示词要求总结全文时，覆盖摘要与全文均匀抽样的正文，避免只检索到局部段落。
      const abstract = paragraphs.filter((p) => p.role === "abstract");
      const body = paragraphs.filter((p) => p.kind === "paragraph" && p.role !== "abstract" && p.role !== "reference");
      const step = Math.max(1, Math.floor(body.length / 14));
      const spread = body.filter((_, index) => index % step === 0).slice(0, 16);
      const seen = new Set();
      selected = [...abstract, ...spread].filter((p) => {
        if (seen.has(p.index)) return false;
        seen.add(p.index);
        return true;
      }).sort((a, b) => (Number(a.index) || 0) - (Number(b.index) || 0));
    } else {
      const query = [options.question, options.selection].filter(Boolean).join("\n");
      selected = selectRelevantParagraphs(paragraphs.filter((p) => p.kind !== "reference"), query, 10);
    }
    const budget = Math.max(2000, MAX_CONTEXT_CHARS - lines.join("\n").length);
    const passages = [];
    let used = 0;
    for (const paragraph of selected) {
      const room = Math.min(1800, budget - used);
      if (room < 120) break;
      const formatted = formatParagraphForAI(paragraph, room);
      if (!formatted) continue;
      passages.push(formatted);
      used += formatted.length + 1;
    }
    if (passages.length) lines.push(`【相关正文片段】\n${passages.join("\n")}`);
    else if (paragraphs.length) lines.push(`【正文开头】\n${paragraphs.slice(0, 6).map((p) => normalizeText(p.text).slice(0, 700)).join("\n")}`);
    if (selection) lines.push(`【用户当前选中的文字】\n${selection.slice(0, 4000)}`);
    return lines.join("\n");
  }

  function buildChatMessages(input = {}) {
    const target = input.target || "简体中文";
    const action = input.action || "ask";
    const contextMode = normalizeContextMode(input.contextMode);
    const customPrompt = normalizeText(input.customPrompt || "");
    let system;
    if (contextMode === "none") {
      system = `你是一位严谨、清晰的 AI 助手。请使用${target}回答（除非用户明确要求其他语言）。可以使用 Markdown 小标题、要点列表和公式来组织答案。本次对话不依据任何文献内容，请直接回答用户问题，不要假装阅读过文献。`;
    } else if (contextMode === "annotations") {
      const instruction = "请主要依据用户提供的划线、批注与所选文字回答。引用时注明划线编号或页码；如果划线/批注内容不足以回答，请明确说明，可补充一般性解释但需注明不是来自划线内容。不要编造未出现的论文原文。";
      const context = buildPaperContext(input.paper || {}, { ...input, contextMode, action });
      system = `你是一位严谨、清晰的学术论文阅读助手。请使用${target}回答（除非用户明确要求其他语言）。可以使用 Markdown 小标题和要点列表来组织答案。\n\n${instruction}\n\n${context}`;
    } else {
      const instruction = action === "page"
        ? "请总结当前页面的主要内容：先用 2-3 句话概括本页主题，再列出关键论点、证据或数据（尽量注明段落编号），最后说明本页与全文主题的联系。只依据提供的页面内容，不要编造。"
        : action === "concepts"
          ? "请解释本文的核心概念：逐一给出概念名称、论文中的定义或语境、它在论证中的作用，并说明概念之间的关系。只依据提供的论文内容；信息不足时请明确说明。"
          : action === "prompt"
            ? "请完成用户给出的提示词要求。优先依据提供的论文内容；如果论文内容不足以回答，请明确说明，可以补充一般性解释但需注明不是来自论文原文。"
            : "请回答用户关于这篇论文的问题。优先依据提供的论文内容；如果论文内容不足以回答，请明确说明，可以补充一般性解释但需注明不是来自论文原文。";
      const context = buildPaperContext(input.paper || {}, { ...input, contextMode, action });
      system = `你是一位严谨、清晰的学术论文阅读助手，正在帮助用户阅读和理解这篇文献。请使用${target}回答（除非用户明确要求其他语言）。可以使用 Markdown 小标题、要点列表和公式来组织答案；引用论文内容时尽量注明段落编号或页码。\n\n${instruction}\n\n${context}`;
    }
    if (customPrompt) system += `\n\n【用户内嵌提示词】\n${customPrompt}\n请在遵守事实与引用边界的前提下遵循以上提示词。`;
    const memory = normalizeText(input.memory || "");
    if (memory) system += `\n\n${memory}`;
    const messages = [{ role: "system", content: system }];
    const history = (input.history || []).filter((message) => message && !message.error
      && (message.role === "user" || message.role === "assistant") && normalizeText(message.content)).slice(-MAX_HISTORY_MESSAGES);
    for (const message of history) messages.push({ role: message.role, content: String(message.content) });
    const userText = normalizeText(input.question || "");
    messages.push({
      role: "user",
      content: userText || (action === "page" ? "请总结当前页面。" : action === "concepts" ? "请解释本文的核心概念。" : "请回答我的问题。")
    });
    return messages;
  }

  function buildMultiPaperContext(papers, options = {}) {
    const contextMode = normalizeContextMode(options.contextMode);
    if (contextMode === "none") return "";
    const list = (Array.isArray(papers) ? papers : []).filter(Boolean);
    if (!list.length) return "";
    const perPaperBudget = Math.max(1200, Math.floor(MAX_MULTI_CONTEXT_CHARS / list.length));
    const chunks = [];
    const query = [options.question, options.selection].filter(Boolean).join("\n");
    list.forEach((paper, index) => {
      const section = [];
      const title = normalizeText(paper?.title || "未命名文献");
      const idSuffix = paper?.itemID ? `（item_id=${paper.itemID}${paper?.itemKey ? ` · key=${paper.itemKey}` : ""}）` : "";
      section.push(`【文献 ${index + 1}】${title}${idSuffix}`);
      const meta = [];
      if (paper?.authors) meta.push(`作者：${paper.authors}`);
      if (paper?.year) meta.push(`年份：${paper.year}`);
      if (paper?.publication) meta.push(`出处：${paper.publication}`);
      if (paper?.doi) meta.push(`DOI：${paper.doi}`);
      if (meta.length) section.push(meta.join(" · "));
      if (paper?.abstract) section.push(`摘要：${normalizeText(paper.abstract).slice(0, Math.min(800, Math.floor(perPaperBudget * 0.45)))}`);
      let used = section.join("\n").length;
      if (contextMode === "annotations") {
        const annotations = (paper?.annotations || []).filter((entry) => normalizeText(entry?.text) || normalizeText(entry?.comment));
        section.push("【划线/批注】");
        if (!annotations.length) section.push("（该文献暂无划线或批注）");
        else {
          for (const [annotationIndex, entry] of annotations.entries()) {
            const page = Number(entry?.pageNumber);
            const text = normalizeText(entry.text).replace(/\s+/g, " ");
            const comment = normalizeText(entry.comment).replace(/\s+/g, " ");
            const line = `[划线 ${annotationIndex + 1}${page ? ` · 第${page}页` : ""}] ${text}${comment ? ` ｜批注：${comment}` : ""}`.trim();
            if (used + line.length > perPaperBudget) break;
            section.push(line.slice(0, 1400));
            used += line.length + 1;
          }
        }
      } else {
        const paragraphs = (paper?.paragraphs || []).filter((p) => /[\p{L}\p{N}]/u.test(String(p?.text || "")) && p.kind !== "reference");
        const chosen = query
          ? selectRelevantParagraphs(paragraphs, query, 6)
          : paragraphs.slice(0, 5);
        const passages = [];
        for (const paragraph of chosen) {
          const room = Math.min(1100, perPaperBudget - used - 2);
          if (room < 100) break;
          const formatted = formatParagraphForAI(paragraph, room);
          if (!formatted) continue;
          passages.push(formatted);
          used += formatted.length + 1;
        }
        if (passages.length) section.push(`【相关正文片段】\n${passages.join("\n")}`);
        else section.push("（该文献暂无可用正文解析或全文，仅有元数据）");
      }
      chunks.push(section.join("\n").slice(0, perPaperBudget));
    });
    return chunks.join("\n\n").slice(0, MAX_MULTI_CONTEXT_CHARS);
  }

  function buildMultiPaperMessages(input = {}) {
    const target = input.target || "简体中文";
    const contextMode = normalizeContextMode(input.contextMode);
    const customPrompt = normalizeText(input.customPrompt || "");
    const papers = Array.isArray(input.papers) ? input.papers.filter(Boolean) : [];
    const context = buildMultiPaperContext(papers, input);
    let system;
    if (contextMode === "none" || !papers.length) {
      system = contextMode === "none"
        ? `你是一位严谨、清晰的 AI 助手。请使用${target}回答（除非用户明确要求其他语言）。可以使用 Markdown 小标题、要点列表来组织答案。本次对话不依据任何文献内容。`
        : `你是一位严谨、清晰的学术研究助手。请使用${target}回答（除非用户明确要求其他语言）。用户尚未添加任何文献附件；请提示用户可先点击“添加选中文献”以进行多文献分析，或直接回答用户的一般问题。`;
    } else {
      const focus = contextMode === "annotations" ? "请主要依据各文献的划线/批注进行分析；引用时注明【文献 N】与页码或划线编号。" : "请综合各文献的正文片段与元数据进行分析；引用时注明【文献 N】与题名或页码。";
      system = `你是一位严谨、清晰的学术研究助手，正在帮助用户分析、比较所附的多篇文献。请使用${target}回答（除非用户明确要求其他语言）。可以使用 Markdown 小标题、对比列表来组织答案；不要编造未提供的内容，信息不足时请明确说明。\n\n${focus}\n\n${context}`;
    }
    if (customPrompt) system += `\n\n【用户内嵌提示词】\n${customPrompt}\n请在遵守事实与引用边界的前提下遵循以上提示词。`;
    const memory = normalizeText(input.memory || "");
    if (memory) system += `\n\n${memory}`;
    const messages = [{ role: "system", content: system }];
    const history = (input.history || []).filter((message) => message && !message.error
      && (message.role === "user" || message.role === "assistant") && normalizeText(message.content)).slice(-MAX_HISTORY_MESSAGES);
    for (const message of history) messages.push({ role: message.role, content: String(message.content) });
    const userText = normalizeText(input.question || "");
    messages.push({
      role: "user",
      content: userText || (contextMode === "none" || !papers.length ? "请回答我的问题。" : "请分析并比较所附文献的主要内容、研究方法与结论。")
    });
    return messages;
  }

  function normalizeChatState(raw) {
    const items = Array.isArray(raw?.items) ? raw.items.filter((chat) => chat && typeof chat.id === "string" && Array.isArray(chat.messages))
      .map((chat) => ({
        id: chat.id,
        title: String(chat.title || "新会话").slice(0, 40),
        messages: chat.messages.filter((message) => message && ["user", "assistant"].includes(message.role) && typeof message.content === "string")
          .map((message) => ({
            role: message.role, content: String(message.content), action: String(message.action || ""),
            ...(message.error ? { error: true } : {}),
            ...(message.stopped ? { stopped: true } : {}),
            ...(message.reasoning ? { reasoning: String(message.reasoning).slice(0, 12000) } : {}),
            ...(message.usage && typeof message.usage === "object" ? {
              usage: {
                input: Number(message.usage.input || 0) || 0,
                output: Number(message.usage.output || 0) || 0,
                total: Number(message.usage.total || 0) || 0
              }
            } : {}),
            ...(message.noteInfo ? { noteInfo: String(message.noteInfo).slice(0, 160) } : {}),
            ...(Array.isArray(message.tools) && message.tools.length ? {
              tools: message.tools.slice(0, 12).map((tool) => ({
                name: String(tool?.name || "").slice(0, 40),
                risk: String(tool?.risk || "").slice(0, 12),
                summary: String(tool?.summary || "").slice(0, 160),
                status: String(tool?.status || "").slice(0, 12),
                ok: Boolean(tool?.ok),
                denied: Boolean(tool?.denied),
                preview: String(tool?.preview || "").slice(0, 200)
              }))
            } : {})
          }))
          .slice(-80)
      })) : [];
    if (!items.length) items.push({ id: "default", title: "默认会话", messages: [] });
    const activeId = items.some((chat) => chat.id === raw?.activeId) ? raw.activeId : items[0].id;
    return {
      activeId, items: items.slice(0, 12),
      prefs: normalizeAssistantPrefs(raw?.prefs),
      attachments: normalizeAttachments(raw?.attachments)
    };
  }

  const ICON_SPARK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>';
  const ICON_NOTE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8.6"/><path d="M2 6h4M2 10h4M2 14h4M2 18h4"/><path d="M18.4 2.6a2 2 0 0 1 2.8 2.8L12 14.6l-4 1 1-4Z"/></svg>';

  /**
   * 取一个真正的 HTML 文档来解析面板模板。
   * Zotero 主窗口是 XHTML（application/xhtml+xml）文档：其 implementation.createHTMLDocument() 在 chrome 中解析模板时会丢弃
   * select/button/input 等表单控件（实测），而 DOMParser("text/html") 能完整保留；仅此文档用于解析与建节点，最终仍 importNode 到目标文档。
   */
  function createTemplateDocument(doc) {
    if (doc.contentType === "text/html") return doc;
    try {
      const Parser = doc.defaultView?.DOMParser || (typeof DOMParser !== "undefined" ? DOMParser : null);
      if (Parser) {
        const parsed = new Parser().parseFromString("<!doctype html><html><head></head><body></body></html>", "text/html");
        if (parsed && parsed.contentType === "text/html" && typeof parsed.createElement === "function") return parsed;
      }
    } catch (_) { /* 退回 createHTMLDocument。 */ }
    try { return doc.implementation.createHTMLDocument(""); } catch (_) { return doc; }
  }

  /** 在非 HTML（XHTML/XUL）文档中设置富文本 HTML：XHTML 文档的 innerHTML 按 XML 片段解析，<br>/<hr> 等会报错，改用 DOMParser 解析后导入节点。 */
  function setRichHTML(doc, element, html) {
    if (!element) return;
    if (doc.contentType === "text/html") { element.innerHTML = html; return; }
    try {
      const Parser = doc.defaultView?.DOMParser || (typeof DOMParser !== "undefined" ? DOMParser : null);
      if (Parser) {
        const parsed = new Parser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
        const body = parsed?.body;
        if (body) {
          element.replaceChildren(...Array.from(body.childNodes, (node) => doc.importNode(node, true)));
          return;
        }
      }
    } catch (_) { /* 回退 XML 片段解析。 */ }
    try { element.innerHTML = html; } catch (_) { element.textContent = String(html).replace(/<[^>]*>/g, ""); }
  }

  function create(reader, doc, api) {
    const isMain = api.variant === "main";
    const embedded = Boolean(api.embedded);
    // 主窗口的 Zotero 文档没有 <body>（XUL window 根节点），统一挂载到可用根元素。
    const root = doc.body || doc.documentElement;
    const mountTarget = api.container || (isMain
      ? (doc.getElementById?.("zotero-pane") || doc.getElementById?.("zotero-pane-stack") || root)
      : root);
    const HTML_NS = "http://www.w3.org/1999/xhtml";
    const createEl = (tag) => doc.contentType === "text/html" ? doc.createElement(tag) : doc.createElementNS(HTML_NS, tag);
    const setRootFlag = (name, value) => {
      if (doc.body?.dataset) doc.body.dataset[name] = value;
      else root.setAttribute(`data-${name.replace(/[A-Z]/g, (ch) => "-" + ch.toLowerCase())}`, value);
    };
    const clearRootFlag = (name) => {
      if (doc.body?.dataset) delete doc.body.dataset[name];
      else root.removeAttribute(`data-${name.replace(/[A-Z]/g, (ch) => "-" + ch.toLowerCase())}`);
    };
    // 非 HTML（XUL/XHTML XML）文档用真正的 HTML 文档解析面板模板，再导入目标文档，避免 XML 解析器拒绝 HTML 布尔属性/空元素或 chrome 解析器丢弃表单控件。
    const htmlDoc = createTemplateDocument(doc);
    const panelId = isMain ? "universal-plugin-main-assistant" : "universal-plugin-reader-assistant";
    const styleId = isMain ? "universal-plugin-main-assistant-style" : "universal-plugin-reader-assistant-style";
    let style = doc.getElementById(styleId);
    if (!style) {
      const rawStyle = htmlDoc.createElement("style");
      rawStyle.id = styleId;
      rawStyle.textContent = api.css || "";
      style = htmlDoc === doc ? rawStyle : doc.importNode(rawStyle, true);
      (doc.head || doc.documentElement).append(style);
    }
    let panel = htmlDoc.createElement("aside");
    panel.className = `upra-shell${isMain ? " upra-main-shell" : ""}${embedded ? " upra-embedded-shell" : ""}${embedded && isMain ? " upra-main-dock" : ""}`;
    panel.id = panelId;
    const tabsHtml = isMain
      ? `<nav class="upra-tabs" role="tablist" aria-label="右侧面板"><span class="upra-main-title">${ICON_SPARK}<span>AI 多文献分析</span></span></nav>`
      : `<nav class="upra-tabs" role="tablist" aria-label="右侧面板">
          <button type="button" role="tab" class="upra-tab active" data-tab="ai" aria-selected="true">${ICON_SPARK}<span>Agent</span></button>
          <button type="button" role="tab" class="upra-tab" data-tab="notes" aria-selected="false">${ICON_NOTE}<span>笔记</span></button>
        </nav>`;
    const attachmentButtonHtml = isMain
      ? `<button type="button" class="upra-btn upra-attach-add" data-action="add-selected" title="把文库中选中的文献作为附件加入（不写入输入框）">＋ 文献<span class="upra-attach-count" data-role="attachment-count"></span></button>`
      : "";
    const attachmentHtml = isMain
      ? `<div class="upra-attachments" data-role="attachments" hidden>
          <span class="upra-attach-status" data-role="attachment-status" role="status" hidden></span>
          <div class="upra-chips" data-role="attachment-chips"></div>
        </div>`
      : "";
    const promptHtml = `<div class="upra-prompt-library" data-role="prompt-library">
        <select class="upra-prompt-select" data-role="prompt-select" aria-label="提示词"><option value="">选择提示词…</option></select>
        <button type="button" class="upra-prompt-action" data-action="send-prompt" title="发送所选提示词" aria-label="发送所选提示词" disabled>➤</button>
        <button type="button" class="upra-prompt-action" data-action="new-prompt" title="新建提示词" aria-label="新建提示词">＋</button>
        <button type="button" class="upra-prompt-action" data-action="edit-prompt" title="修改所选提示词" aria-label="修改提示词" disabled>✎</button>
        <button type="button" class="upra-prompt-action" data-action="delete-prompt" title="删除所选提示词" aria-label="删除提示词" disabled>🗑</button>
      </div>
      <div class="upra-prompt-editor" data-role="prompt-editor" hidden>
        <input class="upra-prompt-label-input" data-role="prompt-label" type="text" maxlength="60" placeholder="提示词名称" aria-label="提示词名称">
        <textarea class="upra-prompt-text-input" data-role="prompt-text" rows="3" placeholder="提示词内容；保存后可在下拉中选择并发送" aria-label="提示词内容"></textarea>
        <div class="upra-prompt-editor-bar"><span class="upra-prompt-editor-status" data-role="prompt-editor-status" role="status"></span><button type="button" class="upra-btn" data-action="prompt-cancel">取消</button><button type="button" class="upra-btn upra-primary" data-action="prompt-save">保存</button></div>
      </div>`;
    const quoteHtml = isMain
      ? ""
      : `<button type="button" class="upra-quote-btn" data-action="quote" title="引用 PDF 中当前选中的文字">❝ 引用选中</button>`;
    const notesPaneHtml = isMain
      ? ""
      : `<section class="upra-pane upra-pane-notes" data-pane="notes" role="tabpanel" hidden>
          <div class="upra-note-head">
            <div class="upra-note-title">Obsidian 文献笔记</div>
            <div class="upra-note-path" data-role="note-path"></div>
          </div>
          <div class="upra-note-hint" data-role="note-hint" hidden></div>
          <div class="upra-note-fields" data-role="note-fields"></div>
          <div class="upra-note-empty" data-role="note-empty" hidden></div>
          <div class="upra-note-bar">
            <label class="upra-note-auto" title="停止输入后自动写入 Obsidian 笔记文件"><input type="checkbox" data-role="note-auto" checked><span>自动导入</span></label>
            <span class="upra-note-status" data-role="note-status" role="status"></span>
            <button type="button" class="upra-btn" data-action="note-ai-fill" title="调用 AI 从当前论文自动提取并填充空白 YAML 字段">✦ AI 提取</button>
            <button type="button" class="upra-btn" data-action="note-template" title="按设置中的固定模板重新生成（文献元数据自动填充）">恢复模板</button>
            <button type="button" class="upra-btn upra-primary" data-action="note-save" title="保存并导入 Obsidian（Ctrl+S）">保存并导入</button>
          </div>
        </section>`;
    panel.innerHTML = `<button type="button" class="upra-resizer" data-role="resizer" title="拖动调整右侧面板宽度" aria-label="调整右侧面板宽度"></button>
      <header class="upra-head">
        ${tabsHtml}
        <button type="button" class="upra-icon-btn" data-action="close" title="关闭右侧面板" aria-label="关闭右侧面板">×</button>
      </header>
      <section class="upra-pane upra-pane-ai" data-pane="ai" role="tabpanel">
        <div class="upra-compact-bar upra-ai-top">
          <select class="upra-conv-select" data-role="conversation" aria-label="会话"></select>
          <button type="button" class="upra-icon-btn" data-action="new-chat" title="新建会话" aria-label="新建会话">＋</button>
          <button type="button" class="upra-icon-btn" data-action="delete-chat" title="删除当前会话" aria-label="删除当前会话">🗑</button>
          ${attachmentButtonHtml}
          <button type="button" class="upra-options-btn" data-action="toggle-options" data-role="options-toggle" aria-expanded="false" title="展开/收起提示词、上下文与工具 Agent 选项">⚙ 选项</button>
        </div>
        ${attachmentHtml}
        <div class="upra-options-drawer" data-role="options-drawer" hidden>
          ${promptHtml}
          <div class="upra-mode-row">
            <label class="upra-mode-label"><span>上下文</span>
              <select class="upra-mode-select" data-role="context-mode" aria-label="AI 上下文来源">
                <option value="pdf">${isMain ? "根据文献附件" : "根据本篇 PDF"}</option>
                <option value="annotations">根据划线</option>
                <option value="none">不依据文献</option>
              </select>
            </label>
            <button type="button" class="upra-memory-pill" data-action="open-settings" data-role="memory-pill" hidden title="AI 长期记忆已启用（点击前往设置页查看或编辑）">记忆✓</button>
            <button type="button" class="upra-prompt-toggle" data-action="toggle-prompt" aria-expanded="false" title="内嵌自定义系统提示词">内嵌提示词</button>
          </div>
          <div class="upra-agent-row">
            <label class="upra-agent-toggle" title="启用后 AI 可调用工具：读取当前论文、检索文献库、网页搜索、写入笔记或标签等（写入前按权限确认）"><input type="checkbox" data-role="agent-enabled"><span>工具 Agent</span></label>
            <select class="upra-agent-permission" data-role="agent-permission" aria-label="工具权限模式" title="工具权限：每次确认=所有写入均需确认；写入自动=仅危险操作确认；全部自动=不再确认">
              <option value="safe">权限：每次确认</option>
              <option value="auto">权限：写入自动</option>
              <option value="yolo">权限：全部自动</option>
            </select>
          </div>
          <div class="upra-prompt-panel" data-role="prompt-panel" hidden>
            <textarea class="upra-prompt-input" data-role="custom-prompt" rows="3" placeholder="内嵌提示词（可选）：例如请从方法论角度批判性分析，并指出研究局限…" aria-label="内嵌提示词"></textarea>
          </div>
        </div>
        <div class="upra-config-hint" data-role="config-hint" hidden><span>尚未配置 AI 接口。请先在设置中填写与全文翻译相同的 API 地址、密钥和模型。</span><button type="button" class="upra-link-btn" data-action="open-settings">打开设置</button></div>
        <div class="upra-messages" data-role="messages" role="log" aria-live="polite"></div>
        <div class="upra-composer">
          <div class="upra-input-resizer" data-role="input-resizer" role="separator" aria-orientation="horizontal" tabindex="0" title="拖动调整输入框高度（双击恢复默认）" aria-label="调整输入框高度"><span></span></div>
          <div class="upra-composer-box">
            <textarea class="upra-input" data-role="input" rows="2" placeholder="问一个问题，或引用选中的文字…" aria-label="向 AI 提问"></textarea>
            <div class="upra-composer-bar">
              ${quoteHtml}
              <select class="upra-model-select" data-role="model-select" aria-label="切换模型配置" hidden></select>
              <span class="upra-model" data-role="model" title="与全文翻译共用同一 AI 配置"></span>
              <button type="button" class="upra-send" data-action="send" title="发送（Enter）" aria-label="发送">➤</button>
            </div>
          </div>
        </div>
      </section>
      ${notesPaneHtml}`;
    if (htmlDoc !== doc) panel = doc.importNode(panel, true);
    // 清理此前失败创建残留的同名面板，避免叠加/重复 ID。
    try {
      let stale = doc.getElementById(panelId);
      while (stale) { stale.remove(); stale = doc.getElementById(panelId); }
    } catch (_) { /* 清理失败不阻止挂载。 */ }
    mountTarget.append(panel);
    // 主界面面板是信息面板内的 AI 页签：默认隐藏，由页签/工具栏按钮激活后占据信息面板内容区。
    if (embedded) panel.hidden = true;

    const $ = (selector) => panel.querySelector(selector);
    const messagesEl = $('[data-role="messages"]');
    const inputEl = $('[data-role="input"]');
    const sendBtn = $('[data-action="send"]');
    const quoteBtn = $('[data-action="quote"]');
    const modelEl = $('[data-role="model"]');
    const modelSelect = $('[data-role="model-select"]');
    const memoryPill = $('[data-role="memory-pill"]');
    const configHint = $('[data-role="config-hint"]');
    const conversationEl = $('[data-role="conversation"]');
    const modeSelect = $('[data-role="context-mode"]');
    const agentEnabledEl = $('[data-role="agent-enabled"]');
    const agentPermissionEl = $('[data-role="agent-permission"]');
    const promptSelect = $('[data-role="prompt-select"]');
    const promptSendBtn = $('[data-action="send-prompt"]');
    const promptEditBtn = $('[data-action="edit-prompt"]');
    const promptDeleteBtn = $('[data-action="delete-prompt"]');
    const promptEditor = $('[data-role="prompt-editor"]');
    const promptLabelInput = $('[data-role="prompt-label"]');
    const promptTextInput = $('[data-role="prompt-text"]');
    const promptEditorStatus = $('[data-role="prompt-editor-status"]');
    const promptToggle = $('[data-action="toggle-prompt"]');
    const promptPanel = $('[data-role="prompt-panel"]');
    const promptInput = $('[data-role="custom-prompt"]');
    const inputResizer = $('[data-role="input-resizer"]');
    const optionsToggle = $('[data-role="options-toggle"]');
    const optionsDrawer = $('[data-role="options-drawer"]');
    const attachmentsEl = $('[data-role="attachments"]');
    const attachmentCountEl = $('[data-role="attachment-count"]');
    const chipsEl = $('[data-role="attachment-chips"]');
    const attachmentStatusEl = $('[data-role="attachment-status"]');
    const notePane = $('[data-pane="notes"]');
    const noteFieldsEl = $('[data-role="note-fields"]');
    const noteEmptyEl = $('[data-role="note-empty"]');
    const noteAutoEl = $('[data-role="note-auto"]');
    const noteStatusEl = $('[data-role="note-status"]');
    const notePathEl = $('[data-role="note-path"]');
    const noteHintEl = $('[data-role="note-hint"]');
    const noteSaveBtn = $('[data-action="note-save"]');
    const resizer = $('[data-role="resizer"]');

    const initial = normalizeChatState(null);
    const state = {
      reader, doc, panel, activeTab: "ai", open: false, closed: false, width: 352,
      busy: false, requestId: 0, paper: null, paperPromise: null,
      chats: { activeId: initial.activeId, items: initial.items },
      prefs: initial.prefs, attachments: initial.attachments, promptOpen: false, optionsOpen: false,
      prompts: [], promptEditor: { open: false, mode: "new", id: null },
      prefsTouched: false,
      mainPapers: null, mainPapersSignature: "", mainPapersPromise: null, mainPapersPromiseSignature: "",
      statusTimer: null, saveTimer: null, streamingMessage: null, streamingChat: null, streamView: null, streamAbort: null,
      note: {
        loaded: false, loading: false, path: "", relativePath: "", exists: false,
        savedContent: "", baseContent: "", savedValues: {}, dirtyOverride: false,
        fieldKeys: [], fields: [], timer: null, saving: false, token: 0, pendingManual: false, lastBackupAt: 0
      }
    };

    function setCssVar(name, value) {
      for (const target of [panel, root]) {
        try { target?.style?.setProperty?.(name, value); } catch (_) {}
      }
    }

    function removeCssVar(name) {
      for (const target of [panel, root]) {
        try { target?.style?.removeProperty?.(name); } catch (_) {}
      }
    }

    function setWidth(width) {
      state.width = Math.max(300, Math.min(640, Math.round(width)));
      if (state.open) {
        setCssVar("--uprs-assistant-width", `${state.width}px`);
        setCssVar("--uprs-assistant", `${state.width}px`);
      }
    }

    function syncToolbar() {
      if (isMain) {
        try { api.onOpenChange?.(state.open); } catch (_) {}
        return;
      }
      for (const [id, tab] of [["universal-plugin-reader-ai-button", "ai"], ["universal-plugin-reader-notes-button", "notes"]]) {
        const button = doc.getElementById(id);
        if (!button) continue;
        const active = state.open && state.activeTab === tab;
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      }
    }

    function activeChat() {
      let chat = state.chats.items.find((entry) => entry.id === state.chats.activeId);
      if (!chat) {
        chat = state.chats.items[0];
        if (!chat) {
          chat = { id: "default", title: "默认会话", messages: [] };
          state.chats.items.push(chat);
        }
        state.chats.activeId = chat.id;
      }
      return chat;
    }

    function saveState() {
      if (state.saveTimer !== null) doc.defaultView.clearTimeout(state.saveTimer);
      state.saveTimer = doc.defaultView.setTimeout(() => {
        state.saveTimer = null;
        if (state.closed) return;
        try {
          const snapshot = JSON.parse(JSON.stringify({
            activeId: state.chats.activeId, items: state.chats.items,
            prefs: state.prefs, attachments: state.attachments
          }));
          const task = api.writeState?.(snapshot);
          if (task?.catch) task.catch(() => {});
        } catch (_) { /* 会话保存失败不影响当前对话。 */ }
      }, 250);
    }

    function placeholderText() {
      if (!api.configured?.()) return "请先配置 AI 接口（与全文翻译相同）…";
      const mode = state.prefs.contextMode;
      if (state.prefs.agentEnabled) return isMain ? "提问，或让 AI 检索文献库/读取论文/写入笔记…" : "提问，或让 AI 读论文/检索文献库/写入笔记…";
      if (mode === "none") return "输入问题（不依据文献内容）…";
      if (mode === "annotations") return isMain ? "针对划线/批注提问…" : "针对划线/批注提问，或引用选中文字…";
      return isMain ? "输入问题，将结合已添加的文献附件分析…" : "问一个问题，或引用选中的文字…";
    }

    function sanitizePromptList(value) {
      const list = Array.isArray(value) ? value : [];
      const seen = new Set();
      const result = [];
      for (let index = 0; index < list.length; index++) {
        const entry = list[index] || {};
        const prompt = String(entry.prompt ?? entry.text ?? "").trim().slice(0, 4000);
        if (!prompt) continue;
        let id = String(entry.id ?? "").trim().slice(0, 80) || `prompt-${index + 1}`;
        while (seen.has(id)) id = `${id}-${index + 1}`;
        seen.add(id);
        const label = String(entry.label ?? entry.name ?? "").trim().slice(0, 60) || prompt.slice(0, 20);
        result.push({ id, label, prompt });
        if (result.length >= 50) break;
      }
      return result;
    }

    function fallbackPromptList() {
      return FALLBACK_PROMPTS.map((prompt) => ({ ...prompt }));
    }

    function loadPromptList() {
      try {
        const list = api.getPrompts?.();
        if (Array.isArray(list)) return sanitizePromptList(list);
      } catch (_) { /* 使用内置提示词。 */ }
      return fallbackPromptList();
    }

    function selectedPrompt() {
      if (!promptSelect) return null;
      return state.prompts.find((item) => item.id === promptSelect.value) || null;
    }

    function renderPromptOptions(selectedId = "") {
      if (!promptSelect) return;
      const previous = selectedId || promptSelect.value;
      promptSelect.replaceChildren();
      const placeholder = createEl("option");
      placeholder.value = "";
      placeholder.textContent = state.prompts.length ? "选择提示词…" : "暂无提示词，可点＋新建";
      promptSelect.append(placeholder);
      for (const item of state.prompts) {
        const option = createEl("option");
        option.value = item.id;
        option.textContent = item.label;
        promptSelect.append(option);
      }
      promptSelect.value = state.prompts.some((item) => item.id === previous) ? previous : "";
      updatePromptButtons();
    }

    function updatePromptButtons() {
      const has = Boolean(selectedPrompt());
      if (promptSendBtn) promptSendBtn.disabled = !has || state.busy || !api.configured?.();
      if (promptEditBtn) promptEditBtn.disabled = !has;
      if (promptDeleteBtn) promptDeleteBtn.disabled = !has;
    }

    function refreshPromptLibrary(selectedId = null) {
      state.prompts = loadPromptList();
      renderPromptOptions(selectedId === null ? (promptSelect?.value || "") : selectedId);
    }

    function persistPrompts(next, selectedId = "") {
      state.prompts = sanitizePromptList(next);
      try {
        const task = api.savePrompts?.(state.prompts.map((item) => ({ ...item })));
        if (task?.catch) task.catch(() => {});
      } catch (_) { /* 本地列表仍可使用。 */ }
      renderPromptOptions(selectedId);
    }

    function setPromptEditorStatus(text) {
      if (promptEditorStatus) promptEditorStatus.textContent = text || "";
    }

    function openPromptEditor(mode, item = null) {
      state.promptEditor = { open: true, mode, id: item?.id || null };
      if (promptEditor) promptEditor.hidden = false;
      if (promptLabelInput) promptLabelInput.value = item?.label || "";
      if (promptTextInput) promptTextInput.value = item?.prompt || "";
      setPromptEditorStatus(mode === "edit" ? "修改后点击保存" : "填写名称和内容后点击保存");
      try { (mode === "new" ? promptLabelInput : promptTextInput)?.focus?.(); } catch (_) {}
    }

    function closePromptEditor() {
      state.promptEditor = { open: false, mode: "new", id: null };
      if (promptEditor) promptEditor.hidden = true;
      setPromptEditorStatus("");
    }

    function savePromptEditor() {
      const label = String(promptLabelInput?.value || "").trim().slice(0, 60);
      const prompt = String(promptTextInput?.value || "").trim().slice(0, 4000);
      if (!prompt) {
        setPromptEditorStatus("请填写提示词内容");
        try { promptTextInput?.focus?.(); } catch (_) {}
        return;
      }
      const finalLabel = label || prompt.slice(0, 20);
      if (state.promptEditor.mode === "new") {
        const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        persistPrompts([...state.prompts, { id, label: finalLabel, prompt }], id);
      } else {
        const id = state.promptEditor.id;
        persistPrompts(state.prompts.map((item) => item.id === id ? { ...item, label: finalLabel, prompt } : item), id);
      }
      closePromptEditor();
    }

    function deleteSelectedPrompt() {
      const item = selectedPrompt();
      if (!item) return;
      let confirmed = true;
      try {
        if (typeof doc.defaultView.confirm === "function") confirmed = doc.defaultView.confirm(`删除提示词“${item.label}”？`);
      } catch (_) { confirmed = true; }
      if (!confirmed) return;
      persistPrompts(state.prompts.filter((entry) => entry.id !== item.id), "");
      if (state.promptEditor.id === item.id) closePromptEditor();
    }

    function sendSelectedPrompt() {
      const item = selectedPrompt();
      if (!item || state.busy) return;
      if (!api.configured?.()) { updateConfigUI(); configHint.scrollIntoView?.({ block: "nearest" }); return; }
      const action = !isMain && (item.id === "summarize-page" || /本页|这一页|当前页|当前页面|this page|current page/i.test(item.prompt || ""))
        ? "page"
        : "prompt";
      send(item.prompt, action).catch(() => {});
    }

    function updatePrefsUI() {
      if (modeSelect) modeSelect.value = state.prefs.contextMode;
      if (agentEnabledEl) agentEnabledEl.checked = Boolean(state.prefs.agentEnabled);
      if (agentPermissionEl) agentPermissionEl.value = state.prefs.agentPermission || "safe";
      if (promptInput && doc.activeElement !== promptInput) promptInput.value = state.prefs.customPrompt;
      if (promptPanel) promptPanel.hidden = !state.promptOpen;
      if (promptToggle) {
        promptToggle.setAttribute("aria-expanded", String(state.promptOpen));
        promptToggle.classList.toggle("has-prompt", Boolean(String(state.prefs.customPrompt || "").trim()));
      }
      inputEl.style.height = `${state.prefs.inputHeight}px`;
    }

    function updateConfigUI() {
      const config = api.config?.() || {};
      const configured = Boolean(api.configured?.());
      modelEl.textContent = config.model ? `模型 ${config.model}` : "未配置模型";
      modelEl.title = `${config.profileName ? `模型配置：${config.profileName} · ` : ""}与全文翻译共用同一 AI 配置${config.model ? `：${config.model}` : ""}${config.target ? ` · 目标语言：${config.target}` : ""}`;
      if (modelSelect && typeof api.getProfiles === "function" && typeof api.selectProfile === "function") {
        try {
          const store = api.getProfiles();
          const profiles = Array.isArray(store?.profiles) ? store.profiles : [];
          if (profiles.length > 0) {
            modelSelect.replaceChildren();
            for (const profile of profiles) {
              const opt = createEl("option");
              opt.value = profile.id;
              opt.textContent = `${profile.name || profile.model || "默认"} (${profile.model || "未填"})`;
              modelSelect.append(opt);
            }
            if (store.activeId) modelSelect.value = store.activeId;
            modelSelect.hidden = false;
            modelEl.hidden = true;
          } else {
            modelSelect.hidden = true;
            modelEl.hidden = false;
          }
        } catch (_) {
          modelSelect.hidden = true;
          modelEl.hidden = false;
        }
      }
      if (memoryPill) {
        let activeMem = false;
        try { activeMem = Boolean(api.memoryEnabled?.()); } catch (_) { activeMem = false; }
        memoryPill.hidden = !activeMem;
      }
      configHint.hidden = configured;
      sendBtn.disabled = !configured || state.busy;
      if (quoteBtn) quoteBtn.disabled = false;
      updatePromptButtons();
      inputEl.placeholder = placeholderText();
    }

    function updateBusyUI() {
      sendBtn.textContent = state.busy ? "■" : "➤";
      sendBtn.title = state.busy ? "停止生成" : "发送（Enter）";
      sendBtn.setAttribute("aria-label", state.busy ? "停止生成" : "发送");
      sendBtn.classList.toggle("upra-stop", state.busy);
      sendBtn.disabled = state.busy ? false : !api.configured?.();
      updatePromptButtons();
    }

    function reasoningNode(message, open = false) {
      const details = createEl("details");
      details.className = "upra-reasoning";
      if (open) details.setAttribute("open", "");
      const summary = createEl("summary");
      summary.textContent = "思考过程";
      const body = createEl("div");
      body.className = "upra-reasoning-body";
      body.textContent = message.reasoning || "";
      details.append(summary, body);
      return details;
    }

    const TOOL_LABELS = {
      paper_read: "读取论文", library_search: "搜索文献库", library_read: "读取条目", list_collections: "查看分类",
      reader_open: "打开阅读器", web_search: "网页搜索", web_read: "读取网页",
      obsidian_read: "读取 Obsidian", obsidian_write: "写入 Obsidian",
      note_write: "写入笔记", apply_tags: "修改标签", update_metadata: "修改元数据",
      move_to_collection: "移动到分类", trash_items: "移入回收站"
    };
    const TOOL_RISKS = { note_write: "write", apply_tags: "write", update_metadata: "write", move_to_collection: "write", obsidian_write: "write", trash_items: "destructive" };

    function toolStatusIcon(status) {
      return status === "running" ? "…" : status === "ok" ? "✓" : status === "denied" ? "⛔" : "✗";
    }

    function renderToolItem(tool) {
      const item = createEl("div");
      item.className = "upra-tool-item";
      const status = tool.status || (tool.ok ? "ok" : "error");
      const risk = tool.risk || TOOL_RISKS[tool.name] || "read";
      item.dataset.status = status;
      const head = createEl("div");
      head.className = "upra-tool-head";
      const icon = createEl("span");
      icon.className = "upra-tool-icon";
      icon.textContent = toolStatusIcon(status);
      const name = createEl("span");
      name.className = "upra-tool-name";
      const riskLabel = risk === "write" ? "写入" : risk === "destructive" ? "危险" : "读取";
      name.textContent = `${TOOL_LABELS[tool.name] || tool.name || "工具"}（${riskLabel}）`;
      head.append(icon, name);
      item.append(head);
      if (tool.summary) {
        const summary = createEl("div");
        summary.className = "upra-tool-summary";
        summary.textContent = tool.summary;
        item.append(summary);
      }
      if (tool.preview) {
        const preview = createEl("div");
        preview.className = "upra-tool-preview";
        preview.textContent = tool.preview;
        item.append(preview);
      }
      return item;
    }

    function toolDetailsNode(message, open = false) {
      const tools = Array.isArray(message.tools) ? message.tools : [];
      const details = createEl("details");
      details.className = "upra-tools";
      if (open) details.setAttribute("open", "");
      const summary = createEl("summary");
      const okCount = tools.filter((tool) => tool.status === "ok" || (!tool.status && tool.ok)).length;
      const running = tools.some((tool) => tool.status === "running");
      summary.textContent = running ? `工具调用（进行中：${tools.length} 个）` : `工具调用（${okCount}/${tools.length} 成功）`;
      const list = createEl("div");
      list.className = "upra-tool-list";
      for (const tool of tools) list.append(renderToolItem(tool));
      details.append(summary, list);
      if (message.undoAvailable) {
        const button = createEl("button");
        button.type = "button";
        button.className = "upra-tool-undo";
        button.dataset.action = "undo-agent";
        if (message.undoBatchId) button.dataset.undoBatchId = String(message.undoBatchId);
        button.textContent = "撤销本次写入";
        details.append(button);
      } else if (message.undoResult) {
        const note = createEl("div");
        note.className = "upra-tool-undo-result";
        note.textContent = message.undoResult;
        details.append(note);
      }
      return details;
    }

    function upsertStreamingTools(view, message) {
      if (!view?.bubble) return;
      const tools = Array.isArray(message.tools) ? message.tools : [];
      if (!tools.length) return;
      let details = view.bubble.querySelector(".upra-tools");
      if (!details) {
        details = createEl("details");
        details.className = "upra-tools";
        details.setAttribute("open", "");
        const summary = createEl("summary");
        summary.textContent = "工具调用";
        const list = createEl("div");
        list.className = "upra-tool-list";
        details.append(summary, list);
        view.bubble.insertBefore(details, view.bubble.firstChild);
      }
      const okCount = tools.filter((tool) => tool.status === "ok").length;
      const running = tools.some((tool) => tool.status === "running");
      const summary = details.querySelector("summary");
      if (summary) summary.textContent = running ? `工具调用（进行中：${tools.length} 个）` : `工具调用（${okCount}/${tools.length} 成功）`;
      const list = details.querySelector(".upra-tool-list");
      if (list) {
        list.replaceChildren();
        for (const tool of tools) list.append(renderToolItem(tool));
      }
    }

    function messageNode(message, msgIndex = -1) {
      const wrapper = createEl("div");
      wrapper.className = `upra-msg upra-msg-${message.role}${message.error ? " upra-msg-error" : ""}${message.stopped ? " upra-msg-stopped" : ""}`;
      if (msgIndex >= 0) wrapper.dataset.msgIndex = String(msgIndex);
      const avatar = createEl("div");
      avatar.className = "upra-avatar";
      avatar.textContent = message.role === "user" ? "我" : "AI";
      const bubble = createEl("div");
      bubble.className = "upra-bubble";
      const contentEl = createEl("div");
      contentEl.className = "upra-content";
      if (message.role === "assistant" && !message.error) {
        if (Array.isArray(message.tools) && message.tools.length) bubble.append(toolDetailsNode(message, Boolean(message.streaming)));
        if (message.reasoning && String(message.reasoning).trim()) bubble.append(reasoningNode(message, Boolean(message.streaming)));
        if (message.streaming) {
          bubble.classList.add("upra-streaming");
          contentEl.classList.add("upra-stream-text");
          contentEl.textContent = message.content || "正在思考…";
        } else {
          setRichHTML(doc, contentEl, renderMarkdown(message.content));
        }
      } else {
        contentEl.textContent = message.content;
      }
      bubble.append(contentEl);
      if (message.role === "assistant" && !message.streaming && !message.error && normalizeText(message.content)) {
        const bar = createEl("div");
        bar.className = "upra-msg-actions";
        const addActionBtn = (action, label, title) => {
          const btn = createEl("button");
          btn.type = "button";
          btn.className = "upra-msg-btn";
          btn.dataset.action = action;
          btn.dataset.msgIndex = String(msgIndex);
          btn.textContent = label;
          btn.title = title;
          bar.append(btn);
        };
        if (typeof api.copy === "function") addActionBtn("copy-msg", "复制", "复制 Markdown 回答");
        if (typeof api.saveQANote === "function") addActionBtn("save-msg-note", "存笔记", "保存本条问答为 Zotero 条目笔记");
        addActionBtn("regen-msg", "重试", "重新生成回答");
        if (message.usage && (message.usage.input || message.usage.output || message.usage.total)) {
          const u = createEl("span");
          u.className = "upra-msg-usage";
          u.textContent = `↑${message.usage.input || 0} ↓${message.usage.output || 0}`;
          u.title = `Token 用量：输入 ${message.usage.input || 0}，输出 ${message.usage.output || 0}，合计 ${message.usage.total || 0}`;
          bar.append(u);
        }
        if (bar.childNodes.length) bubble.append(bar);
      }
      if (message.role === "assistant" && message.noteInfo) {
        const note = createEl("div");
        note.className = "upra-msg-note";
        note.textContent = message.noteInfo;
        bubble.append(note);
      }
      wrapper.append(avatar, bubble);
      return wrapper;
    }

    function attachStreamingView() {
      const nodes = messagesEl.querySelectorAll(".upra-msg-assistant");
      const root = nodes[nodes.length - 1];
      if (!root) return null;
      return { root, bubble: root.querySelector(".upra-bubble"), contentEl: root.querySelector(".upra-content") };
    }

    function ensureStreamingReasoning(view, message) {
      if (!view?.bubble) return null;
      let details = view.bubble.querySelector(".upra-reasoning");
      if (!details) {
        details = reasoningNode({ reasoning: "" }, true);
        view.bubble.insertBefore(details, view.contentEl || null);
      }
      details.setAttribute("open", "");
      const body = details.querySelector(".upra-reasoning-body");
      if (body) body.textContent = message.reasoning || "";
      return body;
    }

    function typingNode() {
      const wrapper = createEl("div");
      wrapper.className = "upra-msg upra-msg-assistant upra-typing";
      const avatar = createEl("div");
      avatar.className = "upra-avatar";
      avatar.textContent = "AI";
      const bubble = createEl("div");
      bubble.className = "upra-bubble";
      bubble.textContent = "正在思考…";
      wrapper.append(avatar, bubble);
      return wrapper;
    }

    function renderConversations() {
      conversationEl.replaceChildren();
      for (const chat of state.chats.items) {
        const option = createEl("option");
        option.value = chat.id;
        option.textContent = chat.title || "新会话";
        conversationEl.append(option);
      }
      conversationEl.value = activeChat().id;
    }

    function renderMessages() {
      const chat = activeChat();
      messagesEl.replaceChildren();
      if (!chat.messages.length) {
        const welcome = createEl("div");
        welcome.className = "upra-welcome";
        const title = createEl("div");
        title.className = "upra-welcome-title";
        title.textContent = isMain ? "AI 多文献分析" : "AI 阅读助手";
        const text = createEl("div");
        text.className = "upra-welcome-text";
        text.textContent = isMain
          ? "先点击“添加选中文献”把多篇文献作为附件加入，再提问进行综合或对比分析。AI 接口与全文翻译共用同一份配置；每次回答会保存为相应条目的 Zotero 笔记。"
          : "基于当前论文提问，或引用 PDF 中选中的文字。可在上方切换上下文来源、内嵌提示词；每次回答会保存为条目笔记。AI 接口与全文翻译共用同一份配置。";
        welcome.append(title, text);
        messagesEl.append(welcome);
      } else {
        chat.messages.forEach((message, index) => messagesEl.append(messageNode(message, index)));
      }
      if (state.busy && state.streamingChat === chat && !state.streamingMessage) messagesEl.append(typingNode());
      if (state.busy && state.streamingChat === chat && state.streamingMessage) state.streamView = attachStreamingView();
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function ensurePaper() {
      if (state.paper) return Promise.resolve(state.paper);
      if (!state.paperPromise) {
        state.paperPromise = Promise.resolve(api.loadPaper?.()).then((paper) => {
          state.paper = paper || null;
          state.paperPromise = null;
          return state.paper;
        }).catch((error) => { state.paperPromise = null; throw error; });
      }
      return state.paperPromise;
    }

    function ensureMainPapers() {
      const requested = state.attachments.slice();
      const signature = requested.map((entry) => `${entry.id || entry.key}`).join(",");
      if (state.mainPapers && state.mainPapersSignature === signature) return Promise.resolve(state.mainPapers);
      if (state.mainPapersPromise && state.mainPapersPromiseSignature === signature) return state.mainPapersPromise;
      const promise = Promise.resolve(api.loadPapers?.(requested) || []).then((papers) => {
        if (state.mainPapersPromise === promise) {
          state.mainPapers = Array.isArray(papers) ? papers : [];
          state.mainPapersSignature = signature;
          state.mainPapersPromise = null;
        }
        return Array.isArray(papers) ? papers : [];
      }).catch((error) => {
        if (state.mainPapersPromise === promise) state.mainPapersPromise = null;
        throw error;
      });
      state.mainPapersPromise = promise;
      state.mainPapersPromiseSignature = signature;
      return promise;
    }

    async function send(question, action = "ask") {
      if (state.busy || state.closed) return;
      const text = normalizeText(question);
      const fallbackQuestions = { page: "请总结当前页面。", concepts: "请解释本文的核心概念。" };
      const shown = text || fallbackQuestions[action] || "";
      if (!shown) return;
      if (!api.configured?.()) { updateConfigUI(); configHint.scrollIntoView?.({ block: "nearest" }); return; }
      const contextMode = state.prefs.contextMode;
      const agentMode = Boolean(state.prefs.agentEnabled && typeof api.runAgent === "function");
      if (isMain && contextMode !== "none" && !state.attachments.length && !agentMode) {
        setAttachmentStatus("请先添加文献附件，或启用“工具 Agent”/将上下文切换为“不依据文献”");
        return;
      }
      if (isMain && action !== "ask" && action !== "prompt") action = "ask";
      const isPageQuestion = !isMain && (action === "page" || /本页|这一页|当前页|当前页面|这页|this page|current page/i.test(shown));
      if (isPageQuestion && contextMode === "pdf") action = "page";
      if ((contextMode !== "pdf" && action === "page") || (contextMode !== "pdf" && action === "concepts")) action = "ask";
      const chat = activeChat();
      const history = chat.messages.slice();
      let view = {};
      if (!isMain) { try { view = api.getView?.() || {}; } catch (_) { view = {}; } }
      const requestId = ++state.requestId;
      state.busy = true;
      state.streamingMessage = null;
      state.streamingChat = chat;
      state.streamView = null;
      state.streamAbort = null;
      chat.messages.push({ role: "user", content: shown, action });
      if (chat.title === "默认会话" || chat.title === "新会话") chat.title = shown.length > 24 ? `${shown.slice(0, 24)}…` : shown;
      if (!state.chats.items.includes(chat)) state.chats.items.push(chat);
      if (state.chats.items.length > 12) state.chats.items = state.chats.items.slice(-12);
      saveState();
      renderConversations();
      updateBusyUI();
      renderMessages();
      let assistantMessage = null;
      let flushTimer = null;
      let abortFn = null;
      let cancelled = false;
      const clearFlush = () => {
        if (flushTimer !== null) { try { doc.defaultView.clearTimeout(flushTimer); } catch (_) {} flushTimer = null; }
      };
      const flushStream = () => {
        flushTimer = null;
        if (state.closed || !assistantMessage) return;
        const sv = state.streamView;
        if (!sv || !sv.root?.isConnected) return;
        if (Array.isArray(assistantMessage.tools) && assistantMessage.tools.length) {
          try { upsertStreamingTools(sv, assistantMessage); } catch (_) {}
        }
        if (assistantMessage.reasoning) {
          try { ensureStreamingReasoning(sv, assistantMessage); } catch (_) {}
        }
        if (sv.contentEl) sv.contentEl.textContent = assistantMessage.content || "正在思考…";
        try { messagesEl.scrollTop = messagesEl.scrollHeight; } catch (_) {}
      };
      const scheduleFlush = () => {
        if (flushTimer !== null) return;
        try { flushTimer = doc.defaultView.setTimeout(flushStream, 40); } catch (_) { flushStream(); }
      };
      try {
        const config = api.config?.() || {};
        let memoryText = "";
        try { memoryText = String(await api.memory?.() || ""); } catch (_) { memoryText = ""; }
        let messages;
        let sessionKey;
        let sources = [];
        if (isMain) {
          let papers = [];
          if (contextMode !== "none" && state.attachments.length) papers = await ensureMainPapers();
          messages = buildMultiPaperMessages({
            papers, history, question: shown, action, contextMode,
            customPrompt: state.prefs.customPrompt, target: config.target, memory: memoryText
          });
          sessionKey = `assistant:multi:${state.attachments.map((entry) => entry.key || entry.id).join("+").slice(0, 60)}:${chat.id}`;
          sources = state.attachments.map((entry) => ({ id: entry.id, key: entry.key, title: entry.title }));
        } else {
          let paper = null;
          if (contextMode !== "none") paper = await ensurePaper();
          let pageText = "";
          if (action === "page" && contextMode === "pdf") {
            try { pageText = String(await api.getPageText?.(view.pageIndex) || ""); } catch (_) { pageText = ""; }
          }
          messages = buildChatMessages({
            paper, history, question: shown, action,
            pageIndex: view.pageIndex, pageText,
            selection: contextMode === "none" ? "" : view.selection,
            target: config.target, contextMode, customPrompt: state.prefs.customPrompt, memory: memoryText
          });
          sessionKey = `assistant:${paper?.itemKey || "paper"}:${chat.id}`;
          if (paper) sources = [{ id: paper.itemID || 0, key: paper.itemKey || "", title: paper.title || "" }];
        }
        if (agentMode && sources.length && messages[0]?.role === "system") {
          const refLines = sources.filter((s) => s.id || s.key).map((s, idx) => `- [${idx + 1}] item_id=${s.id || "?"} key=${s.key || "?"} 《${s.title || "未命名"}》`);
          if (refLines.length) messages[0].content += `\n\n【当前上下文文献 ID（可直接传给工具参数）】\n${refLines.join("\n")}`;
        }
        if (state.closed || requestId !== state.requestId) return;
        // 先占位助手消息，流式分片直接写入该气泡；结束后再整体按 Markdown 渲染。
        assistantMessage = { role: "assistant", content: "", reasoning: "", streaming: true };
        chat.messages.push(assistantMessage);
        state.streamingMessage = assistantMessage;
        if (state.activeTab === "ai" && activeChat() === chat) {
          renderMessages();
          state.streamView = attachStreamingView();
        }
        const onDelta = (piece) => {
          if (requestId !== state.requestId || state.closed || !assistantMessage) return;
          const textPiece = String(piece ?? "");
          if (!textPiece) return;
          assistantMessage.content += textPiece;
          scheduleFlush();
        };
        const onReasoning = (piece) => {
          if (requestId !== state.requestId || state.closed || !assistantMessage) return;
          const reasoningPiece = String(piece ?? "");
          if (!reasoningPiece) return;
          assistantMessage.reasoning = (assistantMessage.reasoning || "") + reasoningPiece;
          scheduleFlush();
        };
        state.streamAbort = () => {
          cancelled = true;
          try { abortFn?.(); } catch (_) {}
        };
        const registerController = (fn) => {
          abortFn = fn;
          if (cancelled || requestId !== state.requestId || state.closed) { try { fn(); } catch (_) {} }
        };
        let wroteNoteViaTool = false;
        if (agentMode) {
          assistantMessage.tools = [];
          const onAgentEvent = (event) => {
            if (requestId !== state.requestId || state.closed || !assistantMessage) return;
            const type = String(event?.type || "");
            if (type === "tool-call") {
              assistantMessage.tools.push({
                id: String(event.id || ""), name: String(event.name || ""), risk: String(event.risk || "read"),
                summary: String(event.summary || ""), status: "running"
              });
              scheduleFlush();
            } else if (type === "tool-result") {
              const list = assistantMessage.tools || [];
              let record = list.find((entry) => event.id && entry.id === event.id)
                || [...list].reverse().find((entry) => entry.name === event.name && entry.status === "running");
              if (!record) {
                record = { id: String(event.id || ""), name: String(event.name || ""), risk: TOOL_RISKS[event.name] || "read", summary: "" };
                list.push(record);
              }
              record.status = String(event.status || (event.denied ? "denied" : event.ok ? "ok" : "error"));
              record.ok = Boolean(event.ok);
              record.denied = Boolean(event.denied);
              record.preview = String(event.preview || "");
              if (record.name === "note_write" && record.ok) wroteNoteViaTool = true;
              scheduleFlush();
            }
          };
          const agentResult = await api.runAgent(messages, {
            sessionKey,
            attachments: isMain ? state.attachments.slice() : undefined,
            permission: normalizeAgentPermission(state.prefs.agentPermission),
            onDelta, onReasoning, onEvent: onAgentEvent, onController: registerController
          });
          if (state.closed || requestId !== state.requestId) return;
          clearFlush();
          delete assistantMessage.streaming;
          const agentText = normalizeText(agentResult?.text) || normalizeText(assistantMessage.content);
          assistantMessage.content = agentText || "（AI 未返回内容）";
          if (agentResult?.usage) assistantMessage.usage = agentResult.usage;
          if (agentResult?.undoAvailable) {
            assistantMessage.undoAvailable = true;
            if (agentResult?.undoBatchId) assistantMessage.undoBatchId = String(agentResult.undoBatchId);
          }
        } else {
          const raw = typeof api.chatResult === "function"
            ? await api.chatResult(messages, { sessionKey, onDelta, onReasoning, onController: registerController })
            : await api.chat(messages, { sessionKey, onDelta, onReasoning, onController: registerController });
          if (state.closed || requestId !== state.requestId) return;
          clearFlush();
          delete assistantMessage.streaming;
          const content = raw && typeof raw === "object" ? raw.text : raw;
          if (raw && typeof raw === "object" && raw.usage) assistantMessage.usage = raw.usage;
          assistantMessage.content = normalizeText(content) || normalizeText(assistantMessage.content) || "（AI 未返回内容）";
        }
        saveState();
        const shouldAutoSave = typeof api.autoSaveQANote === "function" ? Boolean(api.autoSaveQANote()) : true;
        const skipDuplicateAgentNote = wroteNoteViaTool && typeof api.autoSaveQANote === "function";
        if (shouldAutoSave && !skipDuplicateAgentNote && typeof api.saveQANote === "function") {
          const answer = assistantMessage.content;
          try {
            const saved = await api.saveQANote({
              question: shown, answer, action, contextMode,
              model: config.model || "", target: config.target || "", sources,
              source: isMain ? "main" : "reader"
            });
            if (saved?.summary) {
              assistantMessage.noteInfo = String(saved.summary).slice(0, 160);
              saveState();
            }
          } catch (noteError) {
            assistantMessage.noteInfo = `条目笔记保存失败：${String(noteError?.message || noteError || "未知错误")}`.slice(0, 160);
            saveState();
          }
        }
      } catch (error) {
        clearFlush();
        if (state.closed) return;
        if (requestId !== state.requestId) return; // 已由 stopRequest 收尾
        if (assistantMessage) {
          delete assistantMessage.streaming;
          if (!normalizeText(assistantMessage.content)) {
            const index = chat.messages.indexOf(assistantMessage);
            const failed = { role: "assistant", content: `请求失败：${error?.message || String(error)}`, error: true };
            if (index >= 0) chat.messages[index] = failed; else chat.messages.push(failed);
          } else {
            assistantMessage.content += `\n\n（生成中断：${error?.message || String(error)}）`;
          }
        } else {
          chat.messages.push({ role: "assistant", content: `请求失败：${error?.message || String(error)}`, error: true });
        }
        saveState();
      } finally {
        clearFlush();
        if (requestId === state.requestId) {
          state.busy = false;
          state.streamingMessage = null;
          state.streamingChat = null;
          state.streamView = null;
          state.streamAbort = null;
          updateBusyUI();
          if (!state.closed) renderMessages();
        }
      }
    }

    function stopRequest() {
      if (!state.busy) return;
      state.requestId++;
      state.busy = false;
      const abort = state.streamAbort;
      const targetChat = state.streamingChat || activeChat();
      state.streamAbort = null;
      state.streamingMessage = null;
      state.streamingChat = null;
      state.streamView = null;
      try { abort?.(); } catch (_) {}
      for (const message of targetChat.messages) {
        if (message && message.streaming) {
          delete message.streaming;
          message.stopped = true;
          if (!normalizeText(message.content)) message.content = "（已停止生成）";
        }
      }
      saveState();
      updateBusyUI();
      renderMessages();
    }

    function appendQuote(text) {
      const value = normalizeText(text || "");
      if (!value || !inputEl) return false;
      const quoted = value.split("\n").map((line) => `> ${line}`).join("\n");
      const current = String(inputEl.value || "").trim();
      inputEl.value = current ? `${quoted}\n\n${current}` : `${quoted}\n\n`;
      try { inputEl.focus?.(); inputEl.setSelectionRange?.(inputEl.value.length, inputEl.value.length); } catch (_) {}
      return true;
    }

    function quoteSelection() {
      if (!quoteBtn) return;
      let selection = "";
      try { selection = normalizeText(api.getView?.()?.selection || ""); } catch (_) { selection = ""; }
      if (!selection) {
        inputEl.placeholder = "未检测到选中文字：请先在 PDF 或阅读面板中拖选文字";
        doc.defaultView.setTimeout(() => { if (!state.closed) inputEl.placeholder = placeholderText(); }, 2600);
        return;
      }
      const quoted = selection.split("\n").map((line) => `> ${line}`).join("\n");
      const current = inputEl.value.trim();
      inputEl.value = current ? `${quoted}\n\n${current}` : `${quoted}\n\n`;
      inputEl.focus();
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    }

    function newChat() {
      if (state.busy) stopRequest();
      const chat = activeChat();
      if (!chat.messages.length && (chat.title === "默认会话" || chat.title === "新会话")) {
        inputEl.focus();
        return;
      }
      const id = `c${Date.now().toString(36)}`;
      state.chats.items.push({ id, title: "新会话", messages: [] });
      state.chats.activeId = id;
      saveState();
      renderConversations();
      renderMessages();
      updateConfigUI();
      inputEl.focus();
    }

    function deleteCurrentChat() {
      if (state.busy) stopRequest();
      const chat = activeChat();
      if (state.chats.items.length <= 1) {
        chat.title = "默认会话";
        chat.messages = [];
      } else {
        state.chats.items = state.chats.items.filter((entry) => entry.id !== chat.id);
        state.chats.activeId = state.chats.items[0].id;
      }
      saveState();
      renderConversations();
      renderMessages();
    }

    function setAttachmentStatus(text) {
      if (!attachmentStatusEl) return;
      attachmentStatusEl.textContent = text || "";
      if (state.statusTimer !== null) { doc.defaultView.clearTimeout(state.statusTimer); state.statusTimer = null; }
      if (attachmentStatusEl) {
        attachmentStatusEl.hidden = !text;
      }
      if (attachmentsEl) {
        attachmentsEl.hidden = !state.attachments.length && !text;
      }
      if (text) {
        state.statusTimer = doc.defaultView.setTimeout(() => {
          state.statusTimer = null;
          if (!state.closed && attachmentStatusEl) {
            attachmentStatusEl.textContent = "";
            attachmentStatusEl.hidden = true;
            if (attachmentsEl) attachmentsEl.hidden = !state.attachments.length;
          }
        }, 4000);
      }
    }

    function renderAttachments() {
      if (attachmentCountEl) {
        attachmentCountEl.textContent = state.attachments.length ? ` (${state.attachments.length})` : "";
      }
      if (!chipsEl) return;
      chipsEl.replaceChildren();
      if (!state.attachments.length) {
        if (attachmentsEl) attachmentsEl.hidden = !(attachmentStatusEl && !attachmentStatusEl.hidden && attachmentStatusEl.textContent);
        return;
      }
      if (attachmentsEl) attachmentsEl.hidden = false;
      for (const entry of state.attachments) {
        const identity = entry.key || `id:${entry.id}`;
        const chip = createEl("span");
        chip.className = "upra-chip";
        chip.dataset.attachmentKey = identity;
        const title = createEl("span");
        title.className = "upra-chip-title";
        title.textContent = entry.title;
        title.title = entry.title;
        const remove = createEl("button");
        remove.type = "button";
        remove.className = "upra-chip-remove";
        remove.dataset.action = "remove-attachment";
        remove.dataset.attachmentKey = identity;
        remove.title = "移除此文献附件";
        remove.setAttribute("aria-label", `移除 ${entry.title}`);
        remove.textContent = "×";
        chip.append(title, remove);
        chipsEl.append(chip);
      }
    }

    async function addSelectedPapers() {
      try {
        const selected = await api.getSelectedPapers?.();
        if (state.closed) return;
        const list = Array.isArray(selected) ? selected : [];
        const existing = new Set(state.attachments.map((entry) => entry.key || `id:${entry.id}`));
        let added = 0;
        for (const paper of list) {
          const key = String(paper?.key || "").trim();
          const id = Number(paper?.id);
          const identity = key || (Number.isFinite(id) ? `id:${id}` : "");
          if (!identity || existing.has(identity) || state.attachments.length >= 12) continue;
          existing.add(identity);
          state.attachments.push({
            id: Number.isFinite(id) ? id : 0, key,
            title: String(paper?.title || key || "未命名文献").trim() || "未命名文献"
          });
          added++;
        }
        if (added) {
          state.mainPapers = null;
          state.mainPapersSignature = "";
          saveState();
          renderAttachments();
          setAttachmentStatus(`已添加 ${added} 篇文献附件`);
        } else {
          setAttachmentStatus(list.length ? "所选文献已在附件列表中" : "请先在文库中选中要分析的文献");
        }
      } catch (error) {
        setAttachmentStatus(`添加失败：${String(error?.message || error || "未知错误")}`);
      }
    }

    function noteStatus(text, kind = "") {
      if (!noteStatusEl) return;
      noteStatusEl.textContent = text;
      noteStatusEl.dataset.kind = kind;
    }

    function setNotePath(text) {
      if (!notePathEl) return;
      notePathEl.textContent = text || "";
      notePathEl.title = text || "";
    }

    function getConfiguredNoteFields() {
      try {
        const fields = api.obsidian?.fields?.();
        if (Array.isArray(fields)) return normalizeNoteFieldList(fields);
      } catch (_) { /* 使用默认字段。 */ }
      return [...DEFAULT_NOTE_FIELDS];
    }

    function renderNoteFields(fields) {
      if (!noteFieldsEl) return;
      noteFieldsEl.replaceChildren();
      state.note.fields = [];
      state.note.fieldKeys = fields.slice();
      for (const key of fields) {
        const label = createEl("label");
        label.className = "upra-note-field";
        const title = createEl("span");
        title.className = "upra-note-field-label";
        title.textContent = noteFieldLabel(key);
        title.title = `YAML 字段：${key}`;
        const input = createEl("textarea");
        input.className = "upra-note-field-input";
        input.dataset.field = key;
        input.rows = key === "tags" ? 1 : 2;
        input.spellcheck = false;
        input.disabled = true;
        input.placeholder = key === "tags" ? "多个标签用逗号分隔，例如：obsidian, 精读" : `填写「${noteFieldLabel(key)}」…`;
        input.setAttribute("aria-label", noteFieldLabel(key));
        label.append(title, input);
        noteFieldsEl.append(label);
        state.note.fields.push({ key, el: input });
      }
      if (noteEmptyEl) {
        const none = !fields.length;
        noteEmptyEl.hidden = !none;
        if (none) noteEmptyEl.textContent = "尚未选择笔记侧栏字段。请到“设置 → 万能插件 → Obsidian 文献笔记”勾选要在此处填写的字段。";
      }
    }

    function collectNoteFieldValues() {
      const values = {};
      for (const field of state.note.fields) values[field.key] = field.el.value;
      return values;
    }

    function isNoteDirty() {
      if (state.note.dirtyOverride) return true;
      const current = collectNoteFieldValues();
      for (const key of state.note.fieldKeys) {
        if (normalizeFieldValue(current[key]) !== normalizeFieldValue(state.note.savedValues[key])) return true;
      }
      return false;
    }

    function fillNoteFields(content) {
      const values = readNoteFieldValues(content, state.note.fieldKeys);
      const savedValues = {};
      for (const field of state.note.fields) {
        field.el.disabled = false;
        field.el.value = values[field.key] || "";
        savedValues[field.key] = normalizeFieldValue(field.el.value);
      }
      state.note.savedValues = savedValues;
      state.note.baseContent = content;
      state.note.dirtyOverride = false;
    }

    function scheduleNoteSave(delay = NOTE_AUTOSAVE_DELAY) {
      if (state.note.timer !== null) doc.defaultView.clearTimeout(state.note.timer);
      state.note.timer = doc.defaultView.setTimeout(() => {
        state.note.timer = null;
        if (!state.closed && noteAutoEl?.checked) saveNote(false);
      }, delay);
    }

    async function loadNote(force = false) {
      if (!notePane || state.note.loading || (state.note.loaded && !force)) return;
      state.note.loading = true;
      noteStatus("正在读取 Obsidian 笔记…", "loading");
      const fields = getConfiguredNoteFields();
      renderNoteFields(fields);
      try {
        const result = await api.obsidian.load();
        if (state.closed) return;
        state.note.loaded = true;
        state.note.path = String(result?.path || "");
        state.note.relativePath = String(result?.relativePath || result?.path || "");
        state.note.exists = Boolean(result?.exists);
        const content = String(result?.content ?? "");
        fillNoteFields(content);
        state.note.savedContent = content;
        if (noteSaveBtn) noteSaveBtn.disabled = false;
        if (noteHintEl) { noteHintEl.hidden = true; noteHintEl.textContent = ""; }
        setNotePath(`保存位置：${state.note.relativePath}${state.note.exists ? "（已有笔记，继续编辑）" : "（新建：固定模板已预填）"}`);
        if (!fields.length) noteStatus("请在设置中选择要显示的笔记字段", "warn");
        else noteStatus(state.note.exists ? "已载入 Obsidian 中的现有笔记" : "已按固定模板生成，填写后自动导入", "");
      } catch (error) {
        if (state.closed) return;
        state.note.loaded = false;
        for (const field of state.note.fields) { field.el.disabled = true; field.el.value = ""; }
        if (noteSaveBtn) noteSaveBtn.disabled = true;
        setNotePath("");
        if (noteHintEl) { noteHintEl.hidden = false; noteHintEl.textContent = String(error?.message || error || "未知错误"); }
        noteStatus("未连接 Obsidian", "error");
      } finally {
        state.note.loading = false;
      }
    }

    async function saveNote(manual = false) {
      if (state.closed || !notePane) return;
      if (state.note.loading) return;
      if (state.note.saving) { if (manual) state.note.pendingManual = true; return; }
      if (!manual && !noteAutoEl?.checked) return;
      if (state.note.timer !== null) { doc.defaultView.clearTimeout(state.note.timer); state.note.timer = null; }
      if (!state.note.loaded) return;
      if (!state.note.fieldKeys.length) { noteStatus("请先在设置中选择笔记字段", "warn"); return; }
      const values = collectNoteFieldValues();
      const content = updateNoteFieldValues(state.note.baseContent, values, state.note.fieldKeys);
      if (!content.trim()) { noteStatus("笔记为空，未写入 Obsidian", "warn"); return; }
      const token = ++state.note.token;
      state.note.saving = true;
      noteStatus(manual ? "正在导入 Obsidian…" : "正在自动导入 Obsidian…", "saving");
      const now = Date.now();
      const allowBackup = manual || now - (state.note.lastBackupAt || 0) > NOTE_BACKUP_INTERVAL;
      try {
        const result = await api.obsidian.save(content, { backup: allowBackup });
        if (state.closed || token !== state.note.token) return;
        state.note.path = String(result?.path || state.note.path);
        state.note.savedContent = content;
        state.note.baseContent = content;
        const savedValues = {};
        for (const key of state.note.fieldKeys) savedValues[key] = normalizeFieldValue(values[key]);
        state.note.savedValues = savedValues;
        state.note.dirtyOverride = false;
        state.note.exists = true;
        if (allowBackup && result?.backupPath) state.note.lastBackupAt = now;
        const time = new Date().toLocaleTimeString("zh-CN", { hour12: false });
        const leaf = String(result?.path || state.note.relativePath || "").split(/[\\/]/).pop() || "";
        if (leaf) {
          const folder = state.note.relativePath.includes("/") ? state.note.relativePath.split("/").slice(0, -1).join("/") : "";
          state.note.relativePath = [folder, leaf].filter(Boolean).join("/");
          setNotePath(`已导入：${state.note.relativePath}`);
        }
        noteStatus(`${result?.created ? "已新建" : "已更新"} Obsidian 笔记 · ${time}${result?.tagged === false ? "（Zotero 标签保存失败）" : ""}`, result?.tagged === false ? "warn" : "saved");
      } catch (error) {
        if (state.closed || token !== state.note.token) return;
        noteStatus(`导入失败：${String(error?.message || error || "未知错误")}`, "error");
      } finally {
        state.note.saving = false;
        if (state.note.pendingManual && !state.closed) {
          state.note.pendingManual = false;
          saveNote(true);
        }
      }
    }

    async function resetNoteTemplate() {
      if (!notePane) return;
      if (!state.note.loaded) { loadNote(true); return; }
      if (isNoteDirty() && doc.defaultView.confirm
        && !doc.defaultView.confirm("按设置中的固定模板重新生成整篇笔记？侧栏外字段与正文修改将被模板内容替换。")) return;
      try {
        const template = String(await api.obsidian.template() ?? "");
        if (state.closed) return;
        const fields = getConfiguredNoteFields();
        const signature = fields.join("\u0001");
        if (signature !== state.note.fieldKeys.join("\u0001")) renderNoteFields(fields);
        state.note.baseContent = template;
        const values = readNoteFieldValues(template, state.note.fieldKeys);
        for (const field of state.note.fields) {
          field.el.disabled = false;
          field.el.value = values[field.key] || "";
        }
        state.note.dirtyOverride = true;
        noteStatus("已按固定模板重新生成，等待导入", "dirty");
        if (noteAutoEl?.checked) scheduleNoteSave(400);
      } catch (error) {
        noteStatus(`读取模板失败：${String(error?.message || error || "未知错误")}`, "error");
      }
    }

    async function aiFillNoteFields() {
      if (!notePane || state.note.loading) return;
      if (!api.configured?.()) { noteStatus("请先在设置中配置 AI 接口", "error"); return; }
      if (!state.note.loaded) await loadNote();
      if (!state.note.loaded || !state.note.fieldKeys.length) { noteStatus("请先在设置中选择要提取的字段", "warn"); return; }
      noteStatus("正在用 AI 提取论文要点…", "loading");
      try {
        const paper = await ensurePaper();
        const config = api.config?.() || {};
        const context = buildPaperContext(paper || {}, { contextMode: "pdf", action: "prompt", question: "总结本文的研究问题、方法数据、核心结论与关键标签" });
        const keys = state.note.fieldKeys;
        const sys = `你是严谨的学术笔记提取助手。请严格根据提供的论文内容，用${config.target || "简体中文"}提取以下 YAML 字段并仅返回一个 JSON 对象，键名必须完全一致：${keys.join("、")}。每个字段用简洁准确的 1-3 句话概括（tags 字段用逗号分隔 3-6 个关键词）；论文未提及的字段填 ""。只输出合法 JSON，不要代码块或额外说明。`;
        const raw = await api.chat([{ role: "system", content: sys }, { role: "user", content: context }], { stream: false });
        if (state.closed) return;
        const cleaned = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");
        const parsed = JSON.parse(start >= 0 && end > start ? cleaned.slice(start, end + 1) : cleaned);
        let filled = 0;
        for (const field of state.note.fields) {
          const val = parsed?.[field.key];
          if (val === undefined || val === null) continue;
          const text = Array.isArray(val) ? val.join(", ") : String(val).trim();
          if (!text) continue;
          if (!field.el.value.trim()) { field.el.value = text; filled++; }
        }
        if (filled) {
          state.note.dirtyOverride = true;
          noteStatus(`AI 已填充 ${filled} 个空白字段，请核对`, "dirty");
          if (noteAutoEl?.checked) scheduleNoteSave(600);
        } else {
          noteStatus("所有字段已有内容或未提取到新内容（清空字段后可重新提取）", "warn");
        }
      } catch (error) {
        if (!state.closed) noteStatus(`AI 提取失败：${String(error?.message || error || "未知错误")}`, "error");
      }
    }

    function flushNote() {
      if (!notePane) return;
      if (state.note.timer !== null) { doc.defaultView.clearTimeout(state.note.timer); state.note.timer = null; }
      if (state.note.loaded && noteAutoEl?.checked && isNoteDirty()) saveNote(false);
    }

    function setActiveTab(tab, options = {}) {
      const next = isMain ? "ai" : (tab === "notes" ? "notes" : "ai");
      const previous = state.activeTab;
      state.activeTab = next;
      for (const button of panel.querySelectorAll("[data-tab]")) {
        const active = button.dataset.tab === next;
        button.classList.toggle("active", active);
        button.setAttribute("aria-selected", String(active));
      }
      for (const pane of panel.querySelectorAll("[data-pane]")) pane.hidden = pane.dataset.pane !== next;
      if (!isMain) {
        if (previous === "notes" && next !== "notes") flushNote();
        if (next === "notes") {
          if (state.note.loaded) {
            const signature = getConfiguredNoteFields().join("\u0001");
            if (signature !== state.note.fieldKeys.join("\u0001")) {
              if (isNoteDirty()) flushNote();
              state.note.loaded = false;
            }
          }
          loadNote();
        } else {
          refreshPromptLibrary();
          if (previous !== "ai" || options.forceConfig) {
            updateConfigUI();
            renderMessages();
          }
          updateBusyUI();
          if (options.focus) inputEl.focus();
        }
      } else {
        refreshPromptLibrary();
        updateConfigUI();
        updateBusyUI();
        if (options.focus) inputEl.focus();
      }
      syncToolbar();
    }

    function syncHostAiState(open) {
      if (!embedded || !isMain) return;
      try {
        const host = panel.parentNode;
        if (host?.classList) host.classList.toggle("upra-ai-active", Boolean(open && !panel.hidden));
      } catch (_) { /* 宿主不支持 classList 时仅依靠面板自身显示。 */ }
    }

    function applyOpenState(open) {
      state.open = Boolean(open);
      panel.hidden = !state.open;
      if (embedded) { syncHostAiState(state.open); syncToolbar(); return; }
      if (state.open) {
        setRootFlag("uprsAssistantOpen", "true");
        if (isMain) {
          try {
            const top = Number(api.getTopOffset?.());
            if (Number.isFinite(top) && top > 0) setCssVar("--upra-main-top", `${Math.round(top)}px`);
          } catch (_) { /* 使用默认顶部间距。 */ }
        }
        setWidth(state.width);
      } else {
        clearRootFlag("uprsAssistantOpen");
        removeCssVar("--uprs-assistant-width");
        removeCssVar("--uprs-assistant");
      }
      syncToolbar();
    }

    function show(tab = "ai") {
      if (state.closed) return;
      const wasOpen = state.open;
      applyOpenState(true);
      setActiveTab(isMain ? "ai" : tab, { forceConfig: true, focus: wasOpen && (isMain || tab === "ai") });
      if (isMain || tab === "ai") {
        renderConversations();
        renderMessages();
        renderAttachments();
        updatePrefsUI();
        updateConfigUI();
        updateBusyUI();
      }
      if (!isMain && tab === "notes") updatePrefsUI();
    }

    function close() {
      if (state.closed) return;
      flushNote();
      setAttachmentStatus("");
      applyOpenState(false);
    }

    function submitInput() {
      if (state.busy) return;
      if (!api.configured?.()) { updateConfigUI(); configHint.scrollIntoView?.({ block: "nearest" }); return; }
      const value = inputEl.value;
      if (!normalizeText(value)) { inputEl.focus(); return; }
      inputEl.value = "";
      send(value, "ask").catch(() => {});
    }

    function handleClick(event) {
      const button = event.target.closest?.("button");
      if (!button || !panel.contains(button)) return;
      if (button.dataset.tab) { setActiveTab(button.dataset.tab, { forceConfig: true }); return; }
      const action = button.dataset.action;
      if (action === "close") {
        if (embedded && typeof api.onRequestClose === "function") api.onRequestClose();
        else close();
      }
      else if (action === "send") {
        if (state.busy) stopRequest();
        else submitInput();
      } else if (action === "send-prompt") sendSelectedPrompt();
      else if (action === "new-prompt") openPromptEditor("new");
      else if (action === "edit-prompt") {
        const item = selectedPrompt();
        if (item) openPromptEditor("edit", item);
      }
      else if (action === "delete-prompt") deleteSelectedPrompt();
      else if (action === "prompt-save") savePromptEditor();
      else if (action === "prompt-cancel") closePromptEditor();
      else if (action === "quote") quoteSelection();
      else if (action === "new-chat") newChat();
      else if (action === "delete-chat") deleteCurrentChat();
      else if (action === "copy-msg") {
        const idx = Number(button.dataset.msgIndex);
        const msg = activeChat().messages[idx];
        if (msg?.content && typeof api.copy === "function") {
          try { api.copy(msg.content); button.textContent = "已复制"; doc.defaultView.setTimeout(() => { if (!state.closed) button.textContent = "复制"; }, 1400); } catch (_) {}
        }
      } else if (action === "save-msg-note") {
        const idx = Number(button.dataset.msgIndex);
        const chat = activeChat();
        const msg = chat.messages[idx];
        if (msg?.content && typeof api.saveQANote === "function") {
          const prevUser = [...chat.messages.slice(0, idx)].reverse().find((entry) => entry.role === "user");
          const config = api.config?.() || {};
          const sources = isMain
            ? state.attachments.map((entry) => ({ id: entry.id, key: entry.key, title: entry.title }))
            : (state.paper ? [{ id: state.paper.itemID || 0, key: state.paper.itemKey || "", title: state.paper.title || "" }] : []);
          button.disabled = true;
          Promise.resolve(api.saveQANote({
            question: prevUser?.content || "AI 问答", answer: msg.content, action: msg.action || "ask",
            contextMode: state.prefs.contextMode, model: config.model || "", target: config.target || "",
            sources, source: isMain ? "main" : "reader"
          })).then((saved) => {
            if (state.closed) return;
            msg.noteInfo = String(saved?.summary || "已保存为条目笔记").slice(0, 160);
            saveState();
            renderMessages();
          }).catch((err) => {
            if (state.closed) return;
            msg.noteInfo = `条目笔记保存失败：${String(err?.message || err || "未知错误")}`.slice(0, 160);
            renderMessages();
          });
        }
      } else if (action === "regen-msg") {
        if (state.busy) return;
        const idx = Number(button.dataset.msgIndex);
        const chat = activeChat();
        const prevUserIndex = (() => { for (let i = idx - 1; i >= 0; i--) if (chat.messages[i]?.role === "user") return i; return -1; })();
        if (prevUserIndex >= 0) {
          const prevUser = chat.messages[prevUserIndex];
          chat.messages.splice(prevUserIndex);
          send(prevUser.content, prevUser.action || "ask").catch(() => {});
        }
      } else if (action === "toggle-options") {
        state.optionsOpen = !state.optionsOpen;
        if (optionsDrawer) optionsDrawer.hidden = !state.optionsOpen;
        if (optionsToggle) {
          optionsToggle.setAttribute("aria-expanded", String(state.optionsOpen));
          optionsToggle.classList.toggle("active", state.optionsOpen);
        }
      } else if (action === "toggle-prompt") {
        state.promptOpen = !state.promptOpen;
        if (promptPanel) promptPanel.hidden = !state.promptOpen;
        if (promptToggle) promptToggle.setAttribute("aria-expanded", String(state.promptOpen));
        if (state.promptOpen) promptInput?.focus?.();
      } else if (action === "add-selected") { addSelectedPapers().catch(() => {}); }
      else if (action === "remove-attachment") {
        const identity = button.dataset.attachmentKey;
        state.attachments = state.attachments.filter((entry) => (entry.key || `id:${entry.id}`) !== identity);
        state.mainPapers = null;
        state.mainPapersSignature = "";
        saveState();
        renderAttachments();
        setAttachmentStatus("已移除文献附件");
      } else if (action === "open-settings") { try { api.openSettings?.(); } catch (_) {} }
      else if (action === "note-save") saveNote(true);
      else if (action === "note-ai-fill") { aiFillNoteFields().catch(() => {}); }
      else if (action === "note-template") resetNoteTemplate();
      else if (action === "undo-agent") {
        const batchId = button.dataset.undoBatchId || "";
        try {
          Promise.resolve(api.undoAgentAction?.(batchId)).then((result) => {
            if (state.closed) return;
            const chat = activeChat();
            const target = (batchId && chat.messages.find((m) => m && m.undoBatchId === batchId))
              || [...chat.messages].reverse().find((m) => m && m.undoAvailable);
            if (target) {
              target.undoAvailable = false;
              target.undoResult = result?.summary || "已撤销";
            }
            saveState();
            if (state.activeTab === "ai") renderMessages();
          }).catch(() => {});
        } catch (_) { /* 无撤销能力时忽略。 */ }
      }
    }

    panel.addEventListener("click", handleClick);

    conversationEl?.addEventListener("change", () => {
      if (!conversationEl) return;
      if (state.busy) stopRequest();
      state.chats.activeId = conversationEl.value;
      saveState();
      renderMessages();
    });

    modelSelect?.addEventListener("change", () => {
      if (!modelSelect?.value || typeof api.selectProfile !== "function") return;
      try {
        api.selectProfile(modelSelect.value);
        updateConfigUI();
      } catch (_) {}
    });

    promptSelect?.addEventListener("change", updatePromptButtons);
    promptSelect?.addEventListener("dblclick", () => { if (selectedPrompt()) sendSelectedPrompt(); });
    promptLabelInput?.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); promptTextInput?.focus?.(); }
    });

    modeSelect?.addEventListener("change", () => {
      state.prefs.contextMode = normalizeContextMode(modeSelect.value);
      state.prefsTouched = true;
      saveState();
      updatePrefsUI();
      updateConfigUI();
      updateBusyUI();
    });

    agentEnabledEl?.addEventListener("change", () => {
      state.prefs.agentEnabled = Boolean(agentEnabledEl.checked);
      state.prefsTouched = true;
      saveState();
      updateConfigUI();
    });
    agentPermissionEl?.addEventListener("change", () => {
      state.prefs.agentPermission = normalizeAgentPermission(agentPermissionEl.value);
      state.prefsTouched = true;
      saveState();
    });

    promptInput?.addEventListener("input", () => {
      state.prefs.customPrompt = promptInput.value.slice(0, 4000);
      state.prefsTouched = true;
      saveState();
      promptToggle?.classList.toggle("has-prompt", Boolean(state.prefs.customPrompt.trim()));
    });

    inputEl?.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault();
        submitInput();
      }
    });
    inputEl?.addEventListener("focus", updateConfigUI);

    function setInputHeight(value) {
      const viewportMax = Math.max(INPUT_HEIGHT_MIN, Math.floor((Number(doc.defaultView.innerHeight) || 720) * 0.55));
      const max = Math.min(INPUT_HEIGHT_MAX, viewportMax);
      state.prefs.inputHeight = Math.max(INPUT_HEIGHT_MIN, Math.min(max, Math.round(Number(value) || INPUT_HEIGHT_DEFAULT)));
      inputEl.style.height = `${state.prefs.inputHeight}px`;
    }

    if (inputResizer) {
      let resizing = false;
      let startY = 0;
      let startHeight = 0;
      inputResizer.addEventListener("pointerdown", (event) => {
        resizing = true;
        startY = Number(event.clientY) || 0;
        startHeight = state.prefs.inputHeight;
        try { inputResizer.setPointerCapture?.(event.pointerId); } catch (_) {}
        event.preventDefault();
      });
      inputResizer.addEventListener("pointermove", (event) => {
        if (!resizing) return;
        state.prefsTouched = true;
        setInputHeight(startHeight - ((Number(event.clientY) || 0) - startY));
      });
      const finishResize = () => {
        if (!resizing) return;
        resizing = false;
        if (!state.closed) saveState();
      };
      inputResizer.addEventListener("pointerup", finishResize);
      inputResizer.addEventListener("lostpointercapture", finishResize);
      inputResizer.addEventListener("dblclick", () => {
        state.prefsTouched = true;
        setInputHeight(INPUT_HEIGHT_DEFAULT);
        saveState();
      });
      inputResizer.addEventListener("keydown", (event) => {
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
        event.preventDefault();
        state.prefsTouched = true;
        const step = event.key === "ArrowUp" ? 16 : event.key === "ArrowDown" ? -16 : 0;
        setInputHeight(event.key === "Home" ? INPUT_HEIGHT_DEFAULT : state.prefs.inputHeight + step);
        saveState();
      });
    }

    if (noteFieldsEl) {
      noteFieldsEl.addEventListener("input", () => {
        if (state.note.timer !== null) { doc.defaultView.clearTimeout(state.note.timer); state.note.timer = null; }
        if (!isNoteDirty()) {
          noteStatus("与 Obsidian 文件一致", "");
          return;
        }
        noteStatus(noteAutoEl?.checked ? "有未导入的修改，停止输入后自动导入…" : "有未导入的修改（自动导入已关闭）", "dirty");
        if (noteAutoEl?.checked) scheduleNoteSave();
      });
      noteFieldsEl.addEventListener("keydown", (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          saveNote(true);
        }
      });
    }
    noteAutoEl?.addEventListener("change", () => {
      if (noteAutoEl.checked && state.note.loaded && isNoteDirty()) scheduleNoteSave(200);
    });

    let dragging = false;
    resizer?.addEventListener("pointerdown", (event) => {
      dragging = true;
      try { resizer.setPointerCapture?.(event.pointerId); } catch (_) {}
      event.preventDefault();
    });
    resizer?.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      setWidth(doc.defaultView.innerWidth - event.clientX);
    });
    const stopDragging = () => { dragging = false; };
    resizer?.addEventListener("pointerup", stopDragging);
    resizer?.addEventListener("lostpointercapture", stopDragging);

    // 读取已保存的会话与面板设置。
    Promise.resolve(api.readState?.()).then((raw) => {
      if (state.closed || !raw) return;
      const normalized = normalizeChatState(raw);
      const chatActivity = state.chats.items.length > 1 || state.chats.items.some((chat) => chat.messages.length);
      if (!chatActivity) {
        state.chats = { activeId: normalized.activeId, items: normalized.items };
        renderConversations();
        if (state.activeTab === "ai") renderMessages();
      }
      if (!state.prefsTouched) {
        state.prefs = normalized.prefs;
        updatePrefsUI();
        updateConfigUI();
        updateBusyUI();
      }
      if (!state.attachments.length && normalized.attachments.length) {
        state.attachments = normalized.attachments;
        renderAttachments();
      }
    }).catch(() => {});

    state.show = show;
    state.close = close;
    state.appendQuote = appendQuote;
    state.isOpen = () => state.open && !state.closed;
    state.activeTab = "ai";
    state.syncToolbar = syncToolbar;
    state.destroy = () => {
      if (state.closed) return;
      flushNote();
      state.closed = true;
      if (state.statusTimer !== null) doc.defaultView.clearTimeout(state.statusTimer);
      if (state.saveTimer !== null) doc.defaultView.clearTimeout(state.saveTimer);
      if (state.note.timer !== null) doc.defaultView.clearTimeout(state.note.timer);
      state.requestId++;
      try { state.streamAbort?.(); } catch (_) {}
      state.streamAbort = null;
      state.streamingMessage = null;
      const host = panel.parentNode;
      applyOpenState(false);
      try { host?.classList?.remove?.("upra-ai-active"); } catch (_) {}
      panel.remove();
      try { api.onClose?.(); } catch (_) {}
      if (style?.isConnected && !doc.querySelector(`#${panelId}`)) style.remove();
    };
    refreshPromptLibrary();
    updatePrefsUI();
    renderAttachments();
    syncToolbar();
    return state;
  }

  return {
    create, buildPaperContext, buildChatMessages, buildMultiPaperContext, buildMultiPaperMessages,
    renderMarkdown, escapeHTML, normalizeChatState, normalizeAssistantPrefs, normalizeAttachments,
    selectRelevantParagraphs, queryTokens, relevanceScore, paragraphPage,
    canonicalNoteFieldKey, noteFieldLabel, normalizeNoteFieldList, frontmatterKeys, parseFrontmatter,
    readNoteFieldValues, updateNoteFieldValues,
    DEFAULT_NOTE_FIELDS, FALLBACK_PROMPTS, CONTEXT_MODES, AGENT_PERMISSION_MODES, MAX_CONTEXT_CHARS, MAX_MULTI_CONTEXT_CHARS, MAX_HISTORY_MESSAGES,
    INPUT_HEIGHT_MIN, INPUT_HEIGHT_MAX, INPUT_HEIGHT_DEFAULT
  };
})();
if (typeof module !== "undefined") module.exports = ReaderAssistant;
