/* 阅读器全文解析、四视图与段落同步。由 bootstrap 注入文件和 AI 接口。 */
var ReaderStudy = (() => {
  "use strict";
  const VERSION = 1;
  const PARSER_VERSION = 12;
  const sentences = typeof ReaderSentences !== "undefined" ? ReaderSentences : require("./reader-sentences.js");
  const layoutTools = typeof ReaderLayout !== "undefined" ? ReaderLayout : require("./reader-layout.js");
  const records = typeof ReaderRecords !== "undefined" ? ReaderRecords : require("./reader-records.js");
  const documents = new Map();
  const applicationWindows = new WeakMap();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function pdfApplication(reader, doc) {
    const primary = reader?._internalReader?._primaryView?._iframeWindow;
    const top = reader?._iframeWindow;
    const windows = [primary?.wrappedJSObject || primary, top?.wrappedJSObject || top, doc?.defaultView];
    for (let i = 0; i < windows.length && i < 12; i++) {
      const win = windows[i];
      try {
        if (win?.PDFViewerApplication?.pdfDocument) {
          applicationWindows.set(win.PDFViewerApplication, win);
          return win.PDFViewerApplication;
        }
        for (const frame of win?.document?.querySelectorAll("iframe") || []) {
          const inner = frame.contentWindow?.wrappedJSObject || frame.contentWindow;
          if (inner && !windows.includes(inner)) windows.push(inner);
        }
      } catch (error) { /* 非 PDF 的跨域内嵌页不参与解析。 */ }
    }
    return null;
  }

  const CJK_CHAR = /[\u3400-\u9fff]/u;
  const CJK_OR_PUNCT = /[\u3400-\u9fff，。；：！？、（）【】《》“”‘’—…]/u;

  /** 中文 PDF 抽取常把字间空隙变成空格；在不改变英文句内空格的前提下压缩中文排版空格。 */
  function normalizeCjkSpacing(input) {
    let value = String(input ?? "").replace(/[\s\u00a0\u3000]+/g, " ").trim();
    if (!CJK_CHAR.test(value)) return value;
    let prefix = "";
    const numbered = value.match(/^(\d{1,2}(?:\.\d{1,2}){0,3}) (?=[\u3400-\u9fff“（《A-Za-z])/);
    if (numbered && !/^(?:个|种|类|项|名|位|次|年|月|日|%|％|元|万|亿)/.test(value.slice(numbered[0].length))) {
      prefix = `${numbered[1]} `;
      value = value.slice(numbered[0].length);
    }
    value = value
      .replace(/(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])/g, "")
      .replace(/(?<=[\u3400-\u9fff])\s+(?=[，。；：！？、）】》”’])/g, "")
      .replace(/(?<=[（【《“‘])\s+(?=[\u3400-\u9fff])/g, "")
      .replace(/(?<=[\u3400-\u9fff])\s+(?=[“‘（【《])/g, "")
      .replace(/(?<=[”’）】》])\s+(?=[\u3400-\u9fff])/g, "")
      .replace(/(?<=[\u3400-\u9fff])\s+(?=[A-Za-z0-9])/g, "")
      .replace(/(?<=[A-Za-z0-9%])\s+(?=[\u3400-\u9fff])/g, "")
      .replace(/\s+(?=[，。；：！？、）】》”’])/g, "")
      .replace(/(?<=[（【《“‘])\s+/g, "")
      .replace(/(\d) (?=\d{3}(?:\D|$))/g, "$1")
      .replace(/\s*—+\s*/g, "—")
      .replace(/\s+/g, " ")
      .trim();
    return prefix + value;
  }

  /** 中文正文里的直引号成对替换为中文弯引号（仅在引号成对时替换，避免未配对引号导致后续全部反转）。 */
  function normalizeChineseQuotes(text) {
    const value = String(text ?? "");
    if (!value.includes('"') || !CJK_CHAR.test(value)) return value;
    const han = (value.match(/[\u3400-\u9fff]/gu) || []).length;
    const latin = (value.match(/[A-Za-z]/g) || []).length;
    if (han < 4 || han < latin) return value;
    const quoteCount = (value.match(/"/g) || []).length;
    if (quoteCount % 2 !== 0) return value;
    let opening = true;
    return value.replace(/"/g, () => {
      const quote = opening ? "“" : "”";
      opening = !opening;
      return quote;
    });
  }

  function joinText(left, right) {
    if (/\p{L}-$/u.test(left) && /^\p{Ll}/u.test(right)) return left.slice(0, -1) + right;
    if (!left) return right;
    if (!right) return left;
    const tail = left.slice(-1), head = right.slice(0, 1);
    if (CJK_OR_PUNCT.test(tail) || CJK_OR_PUNCT.test(head)) {
      if (/[A-Za-z0-9]$/.test(tail) && /^[A-Za-z0-9]/.test(head)) return left + " " + right;
      return left + right;
    }
    return left + " " + right;
  }

  const statisticalProse=text=>/\b(?:SE|BootSE|BootCI|CI)\s*(?:[=\[]|[（(])|\b(?:significant|mediation|effect|showing)\b.*[=<>]/i.test(text);
  function normalizeCompare(text) {
    return String(text || "").normalize("NFKC").toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, "");
  }
  function isMetaRunningHeader(text, top, bottom, pageNumber, meta) {
    if (!meta || !(top < .12 || bottom > .91)) return false;
    const raw = String(text || "").trim();
    if (!raw || raw.length > 120) return false;
    const stripped = raw.replace(/^\d{1,4}\s*[|·•–—-]?\s*|\s*[|·•–—-]?\s*\d{1,4}$/g, "").trim();
    const norm = normalizeCompare(stripped);
    if (!norm || norm.length < 2) return false;
    const pub = normalizeCompare(meta.publication);
    if (pub.length >= 4 && (pageNumber > 1 || top < .08 || bottom > .91)
      && (norm === pub || norm.includes(pub) && norm.length <= pub.length + 32)) return true;
    if (pageNumber <= 1) return false;
    const authors = Array.isArray(meta.authors) ? meta.authors : [];
    const words = stripped.split(/\s+/).filter(Boolean);
    for (const a of authors) {
      const an = normalizeCompare(a);
      if (an.length >= 2 && (norm === an || norm === `${an}etal`
        || (words.length <= 4 && norm.endsWith(an) && norm.length <= an.length + 12))) return true;
    }
    if (authors.length >= 2) {
      const combo = authors.map(normalizeCompare).filter((x) => x.length >= 2);
      if (combo.length && combo.every((a) => norm.includes(a)) && norm.length <= combo.join("").length + 8) return true;
    }
    const title = normalizeCompare(meta.title);
    if (title.length >= 10 && norm.length >= 4 && title.startsWith(norm) && norm.length < title.length * 0.95) return true;
    return false;
  }
  function runningMatter(text,top,bottom,pageNumber=2,meta=null) {
    const trimmed = String(text || "").trim();
    if (isMetaRunningHeader(trimmed, top, bottom, pageNumber, meta)) return true;
    if ((top < .08 || bottom > .92) && /^(?:(?:[-–—·•]\s*)?\d{1,4}(?:\s*[-–—·•])?|(?:page\s+)?\d{1,4}\s*(?:of|\/)\s*\d{1,4})$/i.test(trimmed)) return true;
    return (top<.13 || bottom>.92) && (/^[\p{L}\s.,’'-]{1,90}\bet\s+al\.?$/iu.test(trimmed)
      || /^.{3,100}\b\d{1,4}\s*\((?:19|20)\d{2}\)\s*[\d–-]+$/u.test(trimmed)
      || (pageNumber >= 2 && top < .09 && /^(?:\d{1,4}\s+)?[A-Z][A-Z\s&.,'’-]{1,40}(?:\s+\d{1,4})?$/.test(trimmed) && !/[.!?]$/.test(trimmed) && trimmed.split(/\s+/).length <= 5));
  }

  const publicationLine=text=>{
    const trimmed=String(text||'').trim();
    return /^(?:\*?\s*corresponding\s+author\b|correspondence\s*:?$|e[ -]?mail\s+address(?:es)?\s*:|email\s*:|https?:\/\/(?:dx\.)?doi\.org\/|received\s+(?:\d|in\s+revised)|accepted\s+\d|available\s+online\b|\d{4}[-–]\d{3}[\dX]\s*\/|©|copyright\b|all rights reserved\b|published by\b|published online\s*:|to cite this article\s*:|to link to this article\s*:|submit your article to this journal\b|article views\s*:|view related articles\b|view crossmark data\b|full terms\s*&\s*conditions\b|supplemental data for this article\b|supplementary material for this article\b|present address\s*:|special\s+issue\s+article$|original\s+(?:research\s+)?article$|research\s+article$|review\s+article$|short\s+communication$|full\s+length\s+article$|open\s+access$)/i.test(trimmed)
      || /\b(?:this is an open access article|distributed under the terms of the creative commons|creativecommons\.org\/licenses\/|permits unrestricted use,\s*distribution,\s*and reproduction|the terms on which this article has been published|allow the posting of the accepted manuscript|trading as taylor\s*&\s*francis|informa uk limited|both authors['’] affiliation at the time|affiliation at the time data for this study|downloaded from https?:\/\/onlinelibrary\.wiley\.com|wiley online library|wileyonlinelibrary\.com|see the terms and conditions \(https?:\/\/onlinelibrary\.wiley\.com)\b/i.test(trimmed)
      || /^[【\[]?\s*(?:收稿日期|修回日期|录用日期|出版日期|基金项目|作者简介|第一作者|通讯作者|通信作者|研究方向|中图分类号|文献标识码|文献标志码|文章编号|引用格式|作者贡献|利益冲突|数据可用性)\s*[】\]]?\s*[:：]?/u.test(trimmed)
      || /^(?:DOI|doi)\s*[:：]\s*10\./u.test(trimmed);
  };
  function isPublisherCoverPage(items, pageNumber) {
    if (pageNumber !== 1 || !Array.isArray(items) || !items.length) return false;
    const joined = items.map((item) => String(item?.text || "")).join(" ");
    const signals = [
      /to cite this article\s*:/i,
      /to link to this article\s*:/i,
      /view crossmark data/i,
      /view related articles/i,
      /submit your article to this journal/i,
      /full terms\s*&\s*conditions of access/i,
      /trading as taylor\s*&\s*francis/i,
      /article views\s*:\s*\d/i,
      /downloaded from\s+https?:\/\//i,
      /terms and conditions of use/i
    ];
    let hits = 0;
    for (const re of signals) if (re.test(joined)) hits += 1;
    return hits >= 2;
  }
  const emailPattern=/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
  function cleanPublicationBlock(original){
    if(!['paragraph','heading','footnote'].includes(original.kind))return original;
    const contact=/\bE[ -]?mail\s+address(?:es)?\s*:/i.exec(original.text);
    if(contact&&emailPattern.test(original.text.slice(contact.index)) && (original.pageNumber===1||original.box.top+original.box.height>.55)){
      return contact.index ? layoutTools.sliceBlock(original,0,contact.index):null;
    }
    return original;
  }

  // 先按基线聚行，再将同一行中跨栏的大空隙分开；禁止左右栏拼成一句。
  function pageBlocks(items, width, height, pageNumber, assets = [], context = {}) {
    const sorted = items.filter(x => x.text?.trim() && x.width > 0 && x.height > 0 && !runningMatter(x.text,x.top/height,(x.top+x.height)/height,pageNumber,context.meta))
      .slice().sort((a, b) => a.top - b.top || a.left - b.left);
    const rows = [];
    for (const item of sorted) {
      const baseline=item.baseline ?? item.top+item.height*.85;
      let row = rows.slice(-4).find(r => Math.abs(r.baseline-baseline)<Math.max(r.fontSize,item.height)*.42
        || Math.min(r.fontSize,item.height)<Math.max(r.fontSize,item.height)*.75 && Math.abs(r.baseline-baseline)<Math.max(r.fontSize,item.height)*.85
          && Math.min(r.top+r.height,item.top+item.height)-Math.max(r.top,item.top)>Math.min(r.fontSize,item.height)*.25);
      if (!row) { row = { top: item.top, height: item.height, baseline,fontSize:item.height, items: [] }; rows.push(row); }
      const bottom=Math.max(row.top+row.height,item.top+item.height);
      row.top=Math.min(row.top,item.top);row.height=bottom-row.top;
      if(item.height>=row.fontSize){row.baseline=baseline;row.fontSize=item.height;}
      row.items.push(item);
    }
    const lines = [];
    for (const row of rows) {
      let line = null;
      for (const item of row.items.sort((a, b) => a.left - b.left)) {
        if (!line || item.left - line.right > Math.max(item.height * 1.6, width * 0.018)) {
          line = { ...item, right: item.left + item.width, bottom: item.top + item.height,
            fontNames: [String(item.fontFamily || item.font || "") + (item.bold ? " bold" : "")] };
          lines.push(line);
        } else {
          const gap = item.left - line.right;
          line.text += (gap > item.height * 0.12 ? " " : "") + item.text;
          line.fontNames.push(String(item.fontFamily || item.font || "") + (item.bold ? " bold" : ""));
          line.right = Math.max(line.right, item.left + item.width);
          line.bottom = Math.max(line.bottom, item.top + item.height);
          line.top=Math.min(line.top,item.top);line.height=Math.max(line.height,item.height);
        }
      }
    }
    const boldFontPattern = /(?:fzht|simhei|heiti|黑体|yahei.*bold|\bbold\b|\bblack\b|semibold|demi)/i;
    const italicFontPattern = /(?:italic|oblique)/i;
    for (const line of lines) {
      line.text = normalizeCjkSpacing(line.text);
      const names = (line.fontNames || []).map((name) => String(name || ""));
      line.fontKey = [...new Set(names.map((name) => name.toLowerCase()))].sort().join("|");
      line.allBold = names.length > 0 && names.every((name) => boldFontPattern.test(name));
      line.allItalic = names.length > 0 && names.every((name) => italicFontPattern.test(name));
      line.boldFont = names.some((name) => boldFontPattern.test(name));
    }
    const fonts=lines.map(l=>l.height).sort((a,b)=>a-b),normalFont=fonts[Math.floor(fonts.length*.7)]||10;
    // 分栏隔离页脚删除：双栏页面左侧栏的作者脚注不应误删右侧栏底部正文；同时支持短横线脚注分隔线与前两页（兼容出版社封面页）。
    const isFrontPage = pageNumber === 1 || (pageNumber === 2 && context.hadCoverPage);
    const footnoteRules = (Array.isArray(context.rules) ? context.rules : []).filter((r) => {
      const rw = (r.right ?? (r.left + r.width)) - r.left;
      const rh = Math.abs((r.bottom ?? (r.top + r.height)) - r.top);
      return r.top > height * 0.50 && rh <= 3.5 && rw >= width * 0.06 && rw <= width * 0.62;
    });
    const footerTriggers=lines.filter(l=>l.top>height*.5 && (/^\*?\s*corresponding\s+author\b/i.test(l.text.trim())
      || /^contact\s+.+@/i.test(l.text.trim())
      || (isFrontPage || l.top > height * 0.68) && l.height<normalFont*.98 && (emailPattern.test(l.text)||/^e[ -]?mail\s+address(?:es)?\s*:/i.test(l.text)||/\b(?:this is an open access article|creativecommons\.org|affiliation at the time)\b/i.test(l.text))));
    const midX = width / 2;
    const hasTwoColBody = lines.some(l=>l.right < midX - width*0.02) && lines.some(l=>l.left > midX + width*0.02);
    for(let i=lines.length-1;i>=0;i--) {
      const l = lines[i];
      if (publicationLine(l.text)) { lines.splice(i,1); continue; }
      const underFootnoteRule = l.height <= normalFont * 0.94 && footnoteRules.some((r) => {
        if (l.top < r.top - 1) return false;
        const rRight = r.right ?? (r.left + r.width);
        if (!hasTwoColBody) return true;
        const rLeftCol = rRight <= midX + width * 0.03;
        const rRightCol = r.left >= midX - width * 0.03;
        if (rLeftCol && !rRightCol && l.left >= midX - width * 0.02) return false;
        if (rRightCol && !rLeftCol && l.right <= midX + width * 0.02) return false;
        return true;
      });
      if (underFootnoteRule) { lines.splice(i,1); continue; }
      const matchedTrigger = footerTriggers.find(t => {
        if (l.top < t.top - 1) return false;
        if (!hasTwoColBody) return true;
        const tLeft = t.right <= midX + width*0.02;
        const tRight = t.left >= midX - width*0.02;
        // 仅保护严格处于另一栏的正文行，跨栏页脚（如 Elsevier 版权行）仍随页脚清除。
        if (tLeft && !tRight && l.left >= midX - width*0.02) return false;
        if (tRight && !tLeft && l.right <= midX + width*0.02) return false;
        return true;
      });
      if (matchedTrigger) lines.splice(i,1);
    }
    const alignedItems=lines.map(l=>({...l,width:l.right-l.left}));
    // 首面的关键词侧栏与摘要使用不同栏宽（既支持左关键词/右摘要，也支持 Taylor & Francis 式的左摘要/右关键词），不能套用下方正文的栏沟。
    if(!context.frontMatterHandled) {
      const compact=text=>text.replace(/[\s:：]/g,"").toLowerCase();
      const abstract=alignedItems.find(i=>compact(i.text)==="abstract");
      const keywords=alignedItems.find(i=>/^keywords?$/.test(compact(i.text)));
      const kwLeftOfAbs = abstract && keywords && keywords.left + keywords.width < abstract.left
        && keywords.top >= abstract.top - abstract.height && keywords.top < abstract.top + height * .25;
      const absLeftOfKw = abstract && keywords && abstract.left + abstract.width < keywords.left
        && Math.abs(keywords.top - abstract.top) < height * .25;
      const fullSizes = alignedItems.map(x => x.height).sort((a, b) => a - b);
      const pageBodySize = Number(context.bodySize) > 0 ? Number(context.bodySize) : (fullSizes[Math.floor(fullSizes.length / 2)] || 10);
      if (kwLeftOfAbs || absLeftOfKw) {
        const leftAnchor = kwLeftOfAbs ? keywords : abstract;
        const rightAnchor = kwLeftOfAbs ? abstract : keywords;
        const topAnchor = Math.min(abstract.top, keywords.top);
        const start = topAnchor - Math.max(abstract.height, keywords.height) * .3;
        const end = Math.min(height * .94, ...alignedItems.filter(i => i.top > Math.max(abstract.top + abstract.height, keywords.top + keywords.height)
          && (/^(?:1(?:\.\d+)*\.?\s+\p{L}|introduction\b|background\b|materials and methods\b)/iu.test(i.text.trim())
            || (i.left < leftAnchor.left + leftAnchor.height && i.left + i.width > rightAnchor.left)
            || /^(?:https?:\/\/(?:dx\.)?doi\.org\/|received\s+\d|\*?\s*corresponding author)/i.test(i.text.trim()))).map(i => i.top));
        const leftBandItems = alignedItems.filter(i => i.top >= start && i.top < end && i.left + i.width < rightAnchor.left);
        const cut = leftBandItems.length
          ? (Math.max(...leftBandItems.map(i => i.left + i.width)) + rightAnchor.left) / 2
          : (leftAnchor.left + leftAnchor.width + rightAnchor.left) / 2;
        const band = i => i.top >= start && i.top < end;
        const absGroup = alignedItems.filter(i => band(i) && (kwLeftOfAbs ? i.left >= cut : i.left < cut));
        const kwGroup = alignedItems.filter(i => band(i) && (kwLeftOfAbs ? i.left < cut : i.left >= cut));
        const groups = [alignedItems.filter(i => !band(i) && i.top < start), absGroup, kwGroup, alignedItems.filter(i => i.top >= end)];
        return groups.flatMap((group, index) => pageBlocks(group, width, height, pageNumber,
          assets.filter(a => index === 0 ? a.box.top * height < start : index === 3 ? a.box.top * height >= end :
            a.box.top * height >= start && a.box.top * height < end && (index === 1 ? (kwLeftOfAbs ? a.box.left * width >= cut : a.box.left * width < cut) : (kwLeftOfAbs ? a.box.left * width < cut : a.box.left * width >= cut))),
          { ...context, bodySize: pageBodySize, frontMatterHandled: true, singleColumn: index === 1 || index === 2, role: index === 1 ? "abstract" : index === 2 ? "keywords" : undefined }));
      }
      // Wiley / Oxford / SAGE 等版式：左侧为窄作者单位/通讯地址栏，右侧为宽摘要栏（Keywords 在下一页）。
      if (abstract && abstract.left > width * 0.22 && !keywords) {
        const start = abstract.top - abstract.height * 0.6;
        const leftSidebar = alignedItems.filter(i => i.top >= start - height * 0.08 && i.left + i.width < abstract.left - width * 0.01);
        const sidebarText = leftSidebar.map(i => i.text).join(" ");
        const isAuthorSidebar = leftSidebar.length >= 2 && (emailPattern.test(sidebarText)
          || /\b(?:correspondence|university|department|college|institute|school|faculty|hospital|center|centre|orcid)\b/i.test(sidebarText));
        if (isAuthorSidebar) {
          const end = Math.min(height * .96, ...alignedItems.filter(i => i.top > abstract.top + abstract.height
            && (/^(?:1(?:\.\d+)*\.?\s+\p{L}|introduction\b|background\b|keywords?\b)/iu.test(i.text.trim())
              || (i.left < leftSidebar[0].left + abstract.height && i.left + i.width > abstract.left + width * 0.1))).map(i => i.top));
          const cut = (Math.max(...leftSidebar.map(i => i.left + i.width)) + abstract.left) / 2;
          const band = i => i.top >= start && i.top < end;
          const groups = [
            alignedItems.filter(i => !band(i) && i.top < start && !leftSidebar.includes(i)),
            alignedItems.filter(i => band(i) && i.left >= cut),
            alignedItems.filter(i => i.top >= end && !leftSidebar.includes(i))
          ];
          return groups.flatMap((group, index) => pageBlocks(group, width, height, pageNumber,
            assets.filter(a => index === 0 ? a.box.top * height < start : index === 2 ? a.box.top * height >= end : a.box.top * height >= start && a.box.top * height < end && a.box.left * width >= cut),
            { ...context, bodySize: pageBodySize, frontMatterHandled: true, singleColumn: index === 1, role: index === 1 ? "abstract" : undefined }));
        }
      }
    }
    // 栏沟可能远离页面中线（例如左侧作者信息、右侧摘要）。
    let columns = null;
    const columnLines=lines.filter(l=>l.top>height*.06 && l.bottom<height*.95 && l.right-l.left>width*.08);
    for (const edge of context.singleColumn ? []:columnLines) {
      const boundary = edge.right + width * .012;
      if (boundary < width * .18 || boundary > width * .82) continue;
      const left = columnLines.filter(x => x.right <= boundary);
      const right = columnLines.filter(x => x.left >= boundary);
      if (left.length < 4 || right.length < 4) continue;
      const gap = Math.min(...right.map(x => x.left)) - Math.max(...left.map(x => x.right));
      if (gap < width * .018) continue;
      const overlap = Math.min(Math.max(...left.map(x => x.bottom)), Math.max(...right.map(x => x.bottom)))
        - Math.max(Math.min(...left.map(x => x.top)), Math.min(...right.map(x => x.top)));
      if (overlap < height * .06) continue;
      const score = left.length + right.length + Math.min(left.length, right.length) * .3;
      if (!columns || score > columns.score) columns = { boundary:(Math.max(...left.map(l=>l.right))+Math.min(...right.map(l=>l.left)))/2,score };
    }
    if (!columns && !context.singleColumn && context.docColumnBoundary) {
      const b = context.docColumnBoundary;
      const l = columnLines.filter(x => x.right <= b);
      const r = columnLines.filter(x => x.left >= b);
      if (l.length >= 1 && r.length >= 1 && Math.min(...r.map(x => x.left)) - Math.max(...l.map(x => x.right)) >= width * .015) {
        columns = { boundary: b, score: l.length + r.length };
      }
    }
    const left=columns ? lines.filter(l=>l.right<=columns.boundary):[];
    const right=columns ? lines.filter(l=>l.left>=columns.boundary):[];
    const twoColumns = !!columns;
    const sizes = lines.map(x => x.height).sort((a, b) => a - b);
    const localBodySize = sizes[Math.floor(sizes.length / 2)] || 12;
    const globalBodySize = Number(context.bodySize) > 0 ? Number(context.bodySize) : 0;
    // 附录等正文页（行数较多）可能整体使用更大字号；明显大于全篇正文字号时改用本页中位字号，但不影响仅有几行标题的页首分区。
    const bodySize = globalBodySize > 0 && !(lines.length >= 12 && localBodySize > globalBodySize * 1.18) ? globalBodySize : localBodySize;
    const ordered = [];
    const assetLines=assets.map(asset=>({asset,top:asset.box.top*height,bottom:(asset.box.top+asset.box.height)*height,
      left:asset.box.left*width,right:(asset.box.left+asset.box.width)*width,height:asset.box.height*height}));
    if (twoColumns) {
      const cut=(Math.max(...left.map(l=>l.right))+Math.min(...right.map(l=>l.left)))/2;
      const wide=new Set(lines.filter(l=>!left.includes(l) && !right.includes(l)));
      for(const line of lines.slice().sort((a,b)=>a.top-b.top)) {
        const preceding=lines.filter(p=>p.top<line.top && p.bottom<=line.top+bodySize*.3 && wide.has(p)
          && Math.abs(p.left-line.left)<bodySize && Math.abs(p.height-line.height)<bodySize*.18)
          .sort((a,b)=>b.top-a.top)[0];
        if(preceding && line.top-preceding.bottom<bodySize*.65)wide.add(line);
      }
      // 位于双栏区域下方、紧邻全宽正文前的短章节标题（如 Introduction）应归入全宽流，避免被提前排到右栏关键词之前。
      const rightColBottom = right.length ? Math.max(...right.map(l => l.bottom)) : 0;
      const leftColBottom = left.length ? Math.max(...left.map(l => l.bottom)) : 0;
      const firstWideBelowBoth = lines.filter(l => wide.has(l) && l.top >= Math.min(leftColBottom, rightColBottom))
        .sort((a, b) => a.top - b.top)[0];
      if (firstWideBelowBoth) {
        for (const line of lines) {
          if (wide.has(line)) continue;
          const isLeft = line.right <= cut;
          const oppBottom = isLeft ? rightColBottom : leftColBottom;
          if (line.top > oppBottom + bodySize * 0.5 && line.bottom <= firstWideBelowBoth.top + bodySize * 0.4
            && firstWideBelowBoth.top - line.bottom < bodySize * 3.5) {
            wide.add(line);
          }
        }
      }
      const spanning=[...lines.filter(l=>wide.has(l)),...assetLines.filter(l=>l.left<cut && l.right>cut)].sort((a,b)=>a.top-b.top);
      const narrow=[...lines.filter(l=>!wide.has(l)),...assetLines.filter(l=>!(l.left<cut && l.right>cut))];
      let start=-Infinity;
      for(const divider of [...spanning,{top:Infinity}]) {
        for(const column of [0,1]) {
          ordered.push(...narrow.filter(l=>l.top>=start && l.top<divider.top && (column===0 ? l.right<=cut:l.left>=cut))
            .sort((a,b)=>a.top-b.top).map(l=>({...l,column})));
        }
        if(Number.isFinite(divider.top))ordered.push({...divider,column:2});
        start=divider.top;
      }
    } else ordered.push(...[...lines,...assetLines].sort((a, b) => a.top - b.top || a.left - b.left).map(x => ({ ...x, column: 0 })));
    const blocks = [];
    let group = null;
    let previous = null;
    let references=!!context.references;
    const flush = () => {
      if (!group) return;
      group.text = normalizeChineseQuotes(group.text.replace(/\s+/g, " ").trim());
      const headingLike = !group.reference && (group.forceHeading
        || group.fontHeading && group.text.length < 180 && !statisticalProse(group.text)
        || group.fontSize > bodySize * 1.18 && group.text.length < 260 && !statisticalProse(group.text));
      group.kind = group.reference ? "reference" : headingLike ? "heading" : "paragraph";
      if(context.role)group.role=context.role;
      if(group.kind==="heading")group.level=Math.min(4,group.text.match(/^\d+(?:\.\d+)*/)?.[0].split('.').length+1 || (group.fontSize>bodySize*1.6?1:2));
      group.box = { left: group.left / width, top: group.top / height,
        width: (group.right - group.left) / width, height: (group.bottom - group.top) / height };
      group.margin = group.top < height * 0.10 || group.bottom > height * 0.94;
      const columnLines=lines.filter(l=>!twoColumns || (group.column===0 ? l.right<=columns.boundary:group.column===1 ? l.left>=columns.boundary:true));
      group.endsLineFull=!!previous && previous.right>=Math.max(...columnLines.map(l=>l.right))-bodySize*2;
      if(group.kind==="paragraph" && ((group.top>height*.7 && group.fontSize<bodySize*.86 && /^(?:\[\d+\]|【\d+】|\d+[.)]?\s)/.test(group.text))
        || (group.top>height*.78 && group.fontSize<bodySize*.86 && group.text.length<320)))group.kind="footnote";
      delete group.left; delete group.right; delete group.top; delete group.bottom;
      blocks.push(group); group = null;
    };
    for (const line of ordered) {
      if(line.asset) {flush();blocks.push({...line.asset,column:line.column});previous=null;continue;}
      const headingKey=line.text.replace(/\s/g,"").toLowerCase();
      const compactHeading=headingKey.replace(/[【】\[\]：:]/g,"");
      const referenceHeading=/^(?:references|bibliography|参考文献)$/.test(compactHeading);
      const knownChineseHeading=/^(?:(?:摘要|关键词)|引言|绪论|结语|结论|参考文献|致谢|附录|研究背景|研究意义|文献综述|研究设计|研究方法|结果与分析|结果与讨论|讨论|政策建议|研究局限)$/.test(compactHeading);
      const numberedRest=line.text.replace(/^\d+(?:\.\d+)*\s+/,"");
      const numberedPlain=numberedRest.replace(/[“"][^”"]*[”"]/g,"");
      const chineseNumberedHeading=!references && CJK_CHAR.test(line.text)
        && (/^\d{1,2}(?:\.\d{1,2}){0,3}(?:\s+|、)\S/.test(line.text)
          || /^(?:[一二三四五六七八九十]+、|（[一二三四五六七八九十]+）|\([一二三四五六七八九十]+\)|第[一二三四五六七八九十\d]+[章节部分篇])\s*\S/.test(line.text))
        && !/[。；，！!？?]/.test(numberedPlain)
        && !/^(?:个|种|类|项|名|位|次|年|月|日|%|％|元|万|亿)/.test(numberedRest)
        && !/[［\[（(]\s*\d+\s*[］\])]?/.test(numberedRest)
        && numberedRest.length <= 70;
      const explicitHeading=referenceHeading || knownChineseHeading
        || /^(?:abstract|keywords?:?|articleinfo|introduction|conclusion|acknowledg(?:e)?ments|fundinginformation|conflictofintereststatement|dataavailabilitystatement|orcid)$/.test(headingKey)
        || /^\d+(?:\.\d+)*\.?\s*(?:\|\s*)?[A-Z][^.!?]{2,110}$/.test(line.text)
        || chineseNumberedHeading;
      if(previous && referenceHeading)flush();
      const boldCjkHeading=line.allBold && CJK_CHAR.test(line.text) && line.text.length<=100
        && !/[。；，]/.test(line.text) && !statisticalProse(line.text);
      const boldLatinHeading=(line.allBold || line.allItalic) && !CJK_CHAR.test(line.text) && line.text.length<=110
        && !/[.!?;]/.test(line.text) && !statisticalProse(line.text)
        && /^[\p{Lu}\d]/u.test(line.text) && (line.text.match(/\p{L}+/gu) || []).length <= 14;
      const appendixTitleHeading=/^(?:appendix|附录)\s+[A-Za-z0-9]+[.:：]?\s+\S/i.test(line.text) && (line.allBold || /^(?:appendix|附录)/i.test(line.text));
      const fontHeading=!references && !/^(?:图|表|figure|table|fig\.)\s*\d/iu.test(line.text)
        && (boldCjkHeading || boldLatinHeading || appendixTitleHeading);
      const heading = line.height > bodySize * 1.18 || fontHeading;
      const previousHeading = Boolean(group?.forceHeading || group?.fontHeading || previous && previous.height > bodySize * 1.18);
      const isLargeTitleLine = group && previous && group.fontSize > bodySize * 1.22
        && Math.abs(line.height - group.fontSize) <= Math.max(1.8, group.fontSize * 0.14)
        && line.top - previous.bottom <= line.height * 0.72;
      const alignedWithHeading = group && (
        Math.abs(line.left - group.left) <= bodySize * 0.55
        || Math.abs(((line.left + line.right) / 2) - ((group.left + group.right) / 2)) <= bodySize * 1.6
      );
      const headingContinuation = previousHeading && !explicitHeading
        && context.role !== "keywords" && context.role !== "abstract"
        && (isLargeTitleLine || line.fontKey === group?.headingFontKey)
        && alignedWithHeading
        && (group.text || "").length < (isLargeTitleLine ? 240 : 120)
        && line.text.length <= (isLargeTitleLine ? 120 : 75)
        && !/[。；]/.test(line.text);
      const newParagraph = !previous || line.column !== previous.column
        || line.top - previous.bottom > bodySize * 0.7
        || Math.abs(line.height - previous.height) > bodySize * 0.18
        || (!references && line.left - previous.left > bodySize * 0.9 && /[.!?。！？][”’"']?$/.test(previous.text))
        || (references && line.left<=(group?.left ?? line.left)+bodySize*.35 && /^(?:\[\d+\]|(?:van\s+|de\s+|von\s+)?\p{Lu}[\p{L}'’.-]+,\s*\p{Lu})/u.test(line.text))
        || ((explicitHeading || group?.forceHeading || heading) && !headingContinuation)
        || (heading !== (previous.height > bodySize * 1.18 || Boolean(group?.fontHeading)) && !headingContinuation);
      if (newParagraph) flush();
      if (!group) {
        group = { text: line.text, pageNumber, column: line.column, fontSize: line.height,reference:references&&!referenceHeading,forceHeading:explicitHeading,
          fontHeading: fontHeading && !explicitHeading,
          headingFontKey: explicitHeading || fontHeading ? line.fontKey : "",
          left: line.left, right: line.right, top: line.top, bottom: line.bottom,
          parts:[{pageNumber,box:{left:line.left/width,top:line.top/height,width:(line.right-line.left)/width,height:(line.bottom-line.top)/height},start:0,end:line.text.length}],
          startsParagraph:line.left>Math.min(...lines.filter(l=>!twoColumns || (line.column===0 ? l.right<=columns.boundary:line.column===1 ? l.left>=columns.boundary:true)).map(l=>l.left))+bodySize*.8 };
        if(context.role==="keywords"&&!explicitHeading)group.units=[{start:0,end:line.text.length}];
      }
      else {
        const joined=joinText(group.text,line.text),start=joined.length-line.text.length;
        if(start<group.text.length)group.parts.at(-1).end=start;
        group.parts.push({pageNumber,box:{left:line.left/width,top:line.top/height,width:(line.right-line.left)/width,height:(line.bottom-line.top)/height},start,end:joined.length});
        group.text=joined;
        if(group.units)group.units.push({start:group.text.length-line.text.length,end:group.text.length});
        group.left = Math.min(group.left, line.left); group.right = Math.max(group.right, line.right);
        group.bottom = Math.max(group.bottom, line.bottom);
      }
      previous = line;
      if(referenceHeading)references=true;
      else if(/^(?:appendix|supplementary|supporting information|附录|附表)\b/i.test(line.text) || /^附录/.test(line.text.trim()))references=false;
    }
    flush();
    return blocks;
  }

  function textItems(content, viewport) {
    const v = viewport.transform;
    return content.items.filter(x => x.str?.trim() && x.transform).map(item => {
      const t = item.transform;
      const x = v[0] * t[4] + v[2] * t[5] + v[4];
      const y = v[1] * t[4] + v[3] * t[5] + v[5];
      const height = Math.hypot(v[0] * t[2] + v[2] * t[3], v[1] * t[2] + v[3] * t[3]);
      const chars = Array.isArray(item.chars) ? item.chars : [];
      const actualFont = chars.find((ch) => ch?.fontName)?.fontName || "";
      const fontFamily = actualFont || content.styles?.[item.fontName]?.fontFamily || "";
      const bold = chars.some((ch) => ch?.bold) || /bold|black|heavy|semibold|demi|fzht|simhei|heiti/i.test(actualFont);
      return { text: item.str, left: x, baseline:y, top: y - height * 0.85,
        width: Math.abs(item.width * viewport.scale), height: height || item.height || 10,
        font: item.fontName || "", fontFamily, bold,
        math:/math|symbol|cmmi|cmsy|cmex|mtmi|mtsy/i.test(item.fontName+" "+fontFamily) };
    });
  }

  function readingContent(blocks, meta = null) {
    const firstPage = blocks.length ? Math.min(...blocks.map((b) => b.pageNumber || 1)) : 1;
    const frontEnd=blocks.find(b=>b.pageNumber===firstPage && (/^(abstract|摘要|introduction)$/i.test(b.text.replace(/\s/g,""))
      || /^[【\[]?\s*摘\s*要\s*[】\]]?\s*[:：]/u.test(b.text)
      || /^1\.?\s+introduction/i.test(b.text)
      || /^1\s+(?:引\s*言|绪\s*论)/u.test(b.text)));
    const titleCandidates = frontEnd ? blocks.filter(b=>b.pageNumber===firstPage && b.kind==="heading" && b.box.top<frontEnd.box.top
      && b.box.top>.03 && !/journal|contents lists|sciencedirect|special issue|original article|research article|review article/i.test(b.text)) : [];
    const title = titleCandidates.slice().sort((a,b)=>b.fontSize-a.fontSize)[0];
    // 合并被拆成两行的同字号大标题块（仅限真正的大字号紧邻续行，不误并下方作者行）。
    const titleParts = title && title.fontSize > 11.5 ? titleCandidates.filter(b => b !== title
      && Math.abs(b.fontSize - title.fontSize) <= Math.max(1.5, title.fontSize * 0.12)
      && b.box.top > title.box.top && b.box.top - (title.box.top + title.box.height) < 0.025)
      .sort((a, b) => a.box.top - b.box.top) : [];
    const titleSet = new Set(title ? [title, ...titleParts] : []);
    const paragraphs=[];let excluded=false;let skipNextEditorName=false;let inAbstract=false;let skipCorrespondence=false;
    for(const input of blocks) {
      const original=cleanPublicationBlock(input);if(!original||!original.text)continue;
      const trimmedText = original.text.trim();
      const key=original.text.replace(/[\s:：【】\[\]]/g,"").toLowerCase();
      if(original.pageNumber===firstPage && /^correspondence\s*:?$/i.test(trimmedText)) {
        skipCorrespondence=true;
        continue;
      }
      if(skipCorrespondence) {
        skipCorrespondence=false;
        if(original.pageNumber===firstPage && (emailPattern.test(trimmedText) || /\b(?:university|department|college|institute|school|uk|usa|china)\b/i.test(trimmedText) || trimmedText.length < 180)) continue;
      }
      if(original.pageNumber===firstPage && /^(?:associate|handling|guest|action|section|academic)\s+editors?\b/i.test(trimmedText) && trimmedText.length <= 120) {
        if(/^(?:associate|handling|guest|action|section|academic)\s+editors?\s*:?$/i.test(trimmedText)) skipNextEditorName=true;
        continue;
      }
      if(skipNextEditorName) {
        skipNextEditorName=false;
        if(original.pageNumber===firstPage && trimmedText.length<=80 && !/[.!?。！？]/.test(trimmedText)) continue;
      }
      if(/^(creditauthorshipcontributionstatement|authorcontributions|declarationofcompetinginterest|disclosurestatement|notesoncontributors)/.test(key))excluded=true;
      if(/^(?:appendix|supplementary|supporting information)\b/i.test(original.text) || /^(?:附录|附表)/.test(trimmedText)) excluded=false;
      if(original.kind==="heading") {
        if(/^(references|bibliography|参考文献|acknowledg(?:e)?ments|funding(?:information)?|conflictofinterest(?:statement)?|disclosurestatement|notesoncontributors|author(?:contributions|biographies)|declarationofcompetinginterest|dataavailability(?:statement)?)$/.test(key))excluded=true;
        else if(/^(appendix|supplementary)\b/i.test(original.text) || /^(?:附录|附表)/.test(trimmedText))excluded=false;
      }
      const isAuthorCorrOnFirstPage = original.pageNumber === firstPage
        && (emailPattern.test(trimmedText) || /\b(?:correspondence|e-?mail\s*:)\b/i.test(trimmedText))
        && trimmedText.length < 280;
      if(publicationLine(original.text) || isAuthorCorrOnFirstPage || emailPattern.test(original.text)&&original.box.top>.55 || runningMatter(original.text,original.box.top,original.box.top+original.box.height,original.pageNumber,meta) || excluded || original.kind==="footnote" || original.kind==="reference" || original.role==="metadata" || key==="articleinfo"
        || original.pageNumber===firstPage && /^(?:associate|handling|guest|action|section|academic)\s+editors?$/i.test(trimmedText)
        || original.pageNumber===firstPage && /^(?:article\s+history|check\s+for\s+updates)$/i.test(trimmedText)
        || original.pageNumber===firstPage && /^\d+\s*\p{Lu}[\p{L}]*\s+(?:Research|University|Department|Institute|School|Center|Centre|Laboratory|College|Academy)/u.test(original.text)
        || /^(?:https?:\/\/(?:dx\.)?doi\.org\/|received\s+\d|available online|\*?\s*corresponding author|e-mail address:|contents lists available|journal homepage:)/i.test(original.text)
        || original.box.top>.82 && /copyright|©|all rights reserved/i.test(original.text)
        || title && original.pageNumber===firstPage && original.box.top<frontEnd.box.top && !titleSet.has(original))continue;
      const block={...original,parts:(original.parts || [{pageNumber:original.pageNumber,box:original.box,start:0,end:original.text.length}]).map(p=>({...p}))};
      if (title && titleParts.includes(original)) {
        const titleBlock = paragraphs.find((p) => p.pageNumber === firstPage && p.kind === "heading" && p.text.startsWith(title.text));
        if (titleBlock) {
          const joined = joinText(titleBlock.text, block.text), start = joined.length - block.text.length;
          if (start < titleBlock.text.length) titleBlock.parts.at(-1).end = start;
          titleBlock.parts.push(...block.parts.map(p => ({ ...p, start: p.start + start, end: p.end + start })));
          titleBlock.text = joined;
          continue;
        }
      }
      if (/^a\s*b\s*s\s*t\s*r\s*a\s*c\s*t(?:[.:\s]|$)/i.test(trimmedText) || /^[【\[]?\s*摘\s*要\s*[】\]]?\s*[:：]?/u.test(trimmedText)) {
        inAbstract = true; block.role = "abstract";
      } else if (/^[【\[]?\s*关\s*键\s*词\s*[】\]]?\s*[:：]?/u.test(trimmedText) || /^key\s*words?\b/i.test(trimmedText)) {
        inAbstract = false; block.role = "keywords";
      } else if (/^(?:\d+(?:\.\d+)*\.?\s*(?:\|\s*)?)?introduction\b/i.test(trimmedText) || (block.kind === "heading" && !titleSet.has(original))) {
        inAbstract = false;
      } else if (inAbstract && block.kind === "paragraph" && !block.role) {
        block.role = "abstract";
      }
      let previousIndex=paragraphs.length-1;
      while(previousIndex>=0 && ['figure','table','equation'].includes(paragraphs[previousIndex].kind))previousIndex--;
      const previous=paragraphs[previousIndex],last=previous?.parts.at(-1);
      const roleCompatible = previous?.role === block.role || (previous?.role === "abstract" && !block.role);
      const continuation=previous?.kind==="paragraph" && block.kind==="paragraph" && !previous.units && !block.units
        && roleCompatible
        && (!/[.!?。！？][”’"')\]]?$/.test(previous.text)
          || /\b(?:et al|e\.g|i\.e|Fig|Eq)\.$/i.test(previous.text)
          || (last.pageNumber!==block.pageNumber || previous.column!==block.column) && previous.endsLineFull && block.startsParagraph===false)
        && /^[\p{L}\d(\[]/u.test(block.text)
        && (last.pageNumber!==block.pageNumber || previous.column!==block.column || /^[\p{Ll}\d(\[]/u.test(block.text)
          || block.box.top-last.box.top-last.box.height<.035)
        && (Math.abs(previous.fontSize-block.fontSize)<Math.max(1.2,previous.fontSize*.15) || statisticalProse(previous.text) || statisticalProse(block.text))
        && (last.pageNumber===block.pageNumber || last.pageNumber+1===block.pageNumber && block.box.top<.3 && (last.box.top+last.box.height>.65 || last.pageNumber===firstPage && last.box.top+last.box.height>.45));
      if(continuation) {
        const joined=joinText(previous.text,block.text),start=joined.length-block.text.length;
        if(start<previous.text.length)last.end=start;
        previous.parts.push(...block.parts.map(p=>({...p,start:p.start+start,end:p.end+start})));previous.text=joined;previous.endsLineFull=block.endsLineFull;
      } else paragraphs.push(block);
    }
    return paragraphs;
  }

  async function parseDocument(pdf, progress, cancelled = () => false, pdfOptions = value => value, meta = null) {
    const blocks = [];
    const emptyPages = [];
    const pagePayloads = [];
    const heightWeights = new Map();
    let references=false;
    for (let number = 1; number <= pdf.numPages; number++) {
      if (cancelled()) throw new Error("解析已停止");
      const result = await pdf.getPage(number);
      // await 会重新引入 Firefox Xray 包装，需在返回后取回原始 PDFPageProxy。
      const page = result.wrappedJSObject || result;
      const viewport = page.getViewport(pdfOptions({ scale: 1 }));
      if (!Number.isFinite(viewport.width) || !Number.isFinite(viewport.height)) {
        throw new Error(`第 ${number} 页尺寸无效，PDF 窗口参数传递失败`);
      }
      const content = await page.getTextContent();
      const items = textItems(content, viewport);
      // 以整篇文献的字数加权高度估计正文字号，避免参考文献页/页脚小字较多的页面把正文误判为标题。
      for (const item of items) {
        if (!item.text?.trim() || !Number.isFinite(item.height)) continue;
        const key = Math.round(item.height * 2) / 2;
        heightWeights.set(key, (heightWeights.get(key) || 0) + item.text.trim().length);
      }
      const operatorResult=page.getOperatorList ? await page.getOperatorList() : null;
      const pdfOps = applicationWindows.get(pdf)?.pdfjsLib?.OPS || null;
      const drawings = operatorResult ? layoutTools.graphics(operatorResult.wrappedJSObject || operatorResult, viewport, pdfOps) : {rules:[],images:[]};
      const extracted = layoutTools.extract(items, viewport, number, drawings);
      pagePayloads.push({ number, items, viewport, drawings, extracted, empty: !items.length });
      progress(number, pdf.numPages);
      // 分页让出 UI 线程，避免已缓存的 PDF Promise 连续解析触发慢脚本警告。
      await new Promise(resolve => setTimeout(resolve, 0));
    }
    let bodySize = 0;
    if (heightWeights.size) {
      const total = [...heightWeights.values()].reduce((sum, value) => sum + value, 0);
      let accumulated = 0;
      for (const [height, weight] of [...heightWeights.entries()].sort((a, b) => a[0] - b[0])) {
        accumulated += weight;
        if (accumulated >= total / 2) { bodySize = height; break; }
      }
    }
    let docColumnBoundary = 0;
    const twoColBounds = [];
    const hadCoverPage = pagePayloads.length > 1 && isPublisherCoverPage(pagePayloads[0].items, 1);
    for (const payload of pagePayloads) {
      if (cancelled()) throw new Error("解析已停止");
      const { number, viewport, drawings, extracted } = payload;
      if (number === 1 && hadCoverPage) continue;
      const parsed = pageBlocks(extracted.items, viewport.width, viewport.height, number, extracted.blocks, { references, bodySize, docColumnBoundary, hadCoverPage, rules: drawings?.rules || [], meta });
      const hasL = parsed.some((p) => p.column === 0 && p.kind === "paragraph");
      const hasR = parsed.some((p) => p.column === 1 && p.kind === "paragraph");
      if (hasL && hasR) {
        const maxL = Math.max(...parsed.filter((p) => p.column === 0).map((p) => (p.box.left + p.box.width) * viewport.width));
        const minR = Math.min(...parsed.filter((p) => p.column === 1).map((p) => p.box.left * viewport.width));
        if (minR > maxL) { twoColBounds.push((maxL + minR) / 2); docColumnBoundary = twoColBounds.sort((a, b) => a - b)[Math.floor(twoColBounds.length / 2)]; }
      }
      if(parsed.some(p=>p.kind==="heading" && /^(references|bibliography|参考文献)$/i.test(p.text.replace(/[\s:：【】\[\]]/g,""))))references=true;
      if (payload.empty) emptyPages.push(number);
      blocks.push(...parsed);
    }
    // 去掉多页重复的边缘文字（兼容奇偶页交替页眉，≥25% 且至少出现 2 页）及纯页码，不按长度删除正文标题、图题。
    const margins = new Map();
    const marginKey = block => block.text.replace(/\d+/g, "#").trim().toLowerCase();
    for (const block of blocks.filter(b => b.margin)) {
      const key = marginKey(block);
      if (!margins.has(key)) margins.set(key, new Set());
      margins.get(key).add(block.pageNumber);
    }
    const repeatThreshold = Math.max(2, Math.floor(pdf.numPages * 0.25));
    const filtered = blocks.filter(b => !(b.margin && (/^\d+$/.test(b.text)
      || margins.get(marginKey(b)).size >= repeatThreshold
      || isMetaRunningHeader(b.text, b.box.top, b.box.top + b.box.height, b.pageNumber, meta))));
    const paragraphs = readingContent(filtered, meta);
    paragraphs.forEach((block, i) => { block.index = i + 1; block.id = `p${block.pageNumber}-b${i + 1}`; delete block.margin; });
    let abstract=false;
    for(const block of paragraphs) {
      if(/^a\s*b\s*s\s*t\s*r\s*a\s*c\s*t\b/i.test(block.text) || /^abstract(?:[.:\s]|$)/i.test(block.text)
        || /^[【\[]?\s*摘\s*要\s*[】\]]?\s*[:：]?/u.test(block.text)) {abstract=true;block.role="abstract";}
      else if(/^[【\[]?\s*关\s*键\s*词\s*[】\]]?\s*[:：]?/u.test(block.text)) {abstract=false;block.role="keywords";}
      else if(/^(?:key\s*words|\d+(?:\.\d+)*\.?\s+introduction|introduction)\b/i.test(block.text)
        || /^\d+(?:\.\d+)*\.?\s+\S/.test(block.text) && block.kind==="heading") {abstract=false;}
      else if(abstract && block.kind==="paragraph" && !block.role)block.role="abstract";
    }
    if (!paragraphs.length) throw new Error("未解析到可复制文本；扫描件请先完成 OCR，再重新打开。");
    return { paragraphs, emptyPages };
  }

  function cacheValid(data, identity) {
    return data?.schema === VERSION && data.identity === identity && Array.isArray(data.paragraphs)
      && data.paragraphs.length > 0 && data.paragraphs.every((p, i) => p.index === i + 1
        && typeof p.text === "string" && p.box && Number.isFinite(p.box.top));
  }

  async function loadDocument(app, api, progress, cancelled) {
    const pdf = app.pdfDocument;
    const source = await api.source();
    const config = api.config();
    const identity = JSON.stringify([VERSION, source.id, source.signature, pdf.fingerprints || [], pdf.numPages, config.target]);
    if (!documents.has(identity)) {
      const task = (async () => {
        let cached,cacheError,history=[];
        try{cached=await api.readCache();}catch(error){cacheError=error;}
        if(!cached && api.readRecords) {
          history=await api.readRecords();
          cached=history.find(record=>cacheValid(record.data,identity))?.data || null;
          if(cached){if(cacheError&&api.backupCache)await api.backupCache();await api.writeCache(cached);}
        }
        if(cacheError&&!cached)throw cacheError;
        const reusable = cacheValid(cached, identity);
        const outdated = reusable && cached.parserVersion !== PARSER_VERSION;
        // 旧缓存若含中文，或结构质量检查发现明显问题（标题异常/表格缺单元格/标题并入正文等），升级后自动备份并重新解析；
        // 其余正常的旧解析继续按原规则复用，由用户决定是否手动“更新匹配”。
        const chineseCache = outdated && cached.paragraphs.some((block) => CJK_CHAR.test(block.text || ""));
        const suspiciousCache = outdated && parseQualityIssues(cached.paragraphs, source.meta || { title: source.title }).length > 0;
        if (reusable && !chineseCache && !suspiciousCache) return { ...cached, reusedParse:true, parserOutdated:outdated, saved: true, busy: false };
        if(cached && api.backupCache)await api.backupCache();
        const parsed = await parseDocument(pdf, progress, cancelled,
          value => api.cloneInto ? api.cloneInto(value, applicationWindows.get(app)) : value, source.meta || null);
        const previousData = [...(cached?.paragraphs ? [cached] : []), ...history.map(record=>record.data)];
        if(previousData.length) {
          sentences.migrateTranslations(parsed.paragraphs,records.previous(previousData));
        }
        const data = { schema: VERSION, parserVersion: PARSER_VERSION, identity, title: source.title, target: config.target,
          model: config.model, pageCount: pdf.numPages, ...parsed };
        await api.writeCache(data);
        return { ...data, saved: true, busy: false };
      })();
      documents.set(identity, task);
      task.catch(() => documents.delete(identity));
    }
    return documents.get(identity);
  }

  function cachePayload(data) {
    const { busy, saved, ...payload } = data;
    return { ...payload, updatedAt: new Date().toISOString() };
  }

  async function canvasPNG(canvas,doc) {
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(Error("图表编码失败")),"image/png"));
    return new Promise((resolve,reject)=>{
      const reader=new doc.defaultView.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error("读取图表预览失败"));reader.readAsDataURL(blob);
    });
  }
  async function renderAsset(app,block,doc,api,state) {
    const cached=await api.readAsset?.(block);if(cached)return cached;
    const persist=async url=>{try{await api.writeAsset?.(block,url);}catch(error){api.assetCacheError?.(error);}return url;};
    if(api.renderAsset) return persist(await api.renderAsset(block));
    const raw=await app.pdfDocument.getPage(block.pageNumber),page=raw.wrappedJSObject || raw;
    const win=applicationWindows.get(app),options=value=>api.cloneInto ? api.cloneInto(value,win) : value;
    const crop=block.assetBox || block.box;
    const scale=Math.min(2.5,2400/Math.max(1,crop.width*app.pdfViewer.getPageView(block.pageNumber-1)?.viewport?.width || 600));
    const viewport=page.getViewport(options({scale}));
    const canvas=(win?.document || doc).createElement("canvas");
    canvas.width=Math.ceil(crop.width*viewport.width);canvas.height=Math.ceil(crop.height*viewport.height);
    const args=options({background:"#ffffff",transform:[1,0,0,1,-crop.left*viewport.width,-crop.top*viewport.height]});
    args.viewport=viewport;args.canvasContext=canvas.getContext("2d");
    const task=page.render(args);
    if(state)task.onContinue=resume=>{
      const proceed=()=>{if(state.closed){task.cancel();return;}const delay=(state.scrollingUntil || 0)-Date.now();if(delay>0)setTimeout(proceed,delay);else resume();};proceed();
    };
    await task.promise;
    try {return persist(await canvasPNG(canvas,canvas.ownerDocument || doc));}
    finally {canvas.width=canvas.height=0;}
  }

  async function translateMissing(data, api, progress, cancelled = () => false, targets = data.paragraphs) {
    if (data.busy) throw new Error("这篇文献正在翻译，请稍候");
    const pending = targets.filter(p => !p.translated);
    if (pending.length && !api.configured()) throw new Error("请先到“设置 → 万能插件 → 全文翻译”配置 AI 接口");
    data.model = api.config().model;
    data.busy = true;
    let done = 0;
    try {
      if (data.saved === false) {
        await api.writeCache(cachePayload(data));
        data.saved = true;
      }
      for (const batch of api.batches(pending)) {
        if (cancelled()) break;
        const results = await api.translate(batch, { title: data.title, target: data.target, model: data.model, sessionKey: data.identity || data.title, cancelled });
        for (const result of results) {
          const block = batch.find(p => p.index === result.index);
          if (block && result.translated) {
            block.translated = result.translated;
            if (result.sentences?.length) block.sentences = result.sentences;
            else delete block.sentences;
          }
        }
        data.saved = false;
        await api.writeCache(cachePayload(data));
        data.saved = true;
        done += batch.length;
        progress(done, pending.length);
        if (batch.some(p => !p.translated)) throw new Error("接口漏译部分段落，已保存成功部分；再次点击可补译。");
      }
    } finally { data.busy = false; }
  }

  const element = (doc, name, cls, text) => {
    const node = doc.createElement(name);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  // 锚点之间插值，长段内继续平滑跟随，不以整篇滚动百分比替代段落对应。
  function lowerBound(points,value,from) {
    let low=0,high=points.length;
    while(low<high){const mid=(low+high)>>1;if(points[mid][from]<value)low=mid+1;else high=mid;}
    return low;
  }
  function interpolate(points, value, from, to, presorted=false) {
    if (!points.length) return null;
    const sorted = presorted ? points:points.slice().sort((a, b) => a[from] - b[from]);
    if (value <= sorted[0][from]) return sorted[0][to];
    const i=lowerBound(sorted,value,from);
    if(i<sorted.length) {
      const a = sorted[i - 1], b = sorted[i];
      const fraction = clamp((value - a[from]) / Math.max(1, b[from] - a[from]), 0, 1);
      return a[to] + fraction * (b[to] - a[to]);
    }
    return sorted[sorted.length - 1][to];
  }

  /** 判断系统解析是否存在明显结构问题；仅在异常时自动启用 AI 解析兜底。 */
  function parseQualityIssues(paragraphs, meta = null) {
    const issues = [];
    if (!Array.isArray(paragraphs) || !paragraphs.length) return issues;
    const headings = paragraphs.filter((p) => p.kind === "heading");
    if (headings.length > 15 && headings.length / paragraphs.length > 0.35) issues.push("标题数量异常");
    if (headings.some((p) => typeof p.text === "string" && p.text.length > 160)) issues.push("标题内容异常");
    const mergedHeading = /^(?:BACKGROUND AND RATIONALE|BACKGROUND|INTRODUCTION|METHODS?|METHODOLOGY|RESULTS?(?: AND DISCUSSION)?|DISCUSSION|CONCLUSIONS?|LITERATURE REVIEW|THEORETICAL FRAMEWORK)\s+[A-Z][a-z]/;
    if (paragraphs.some((p) => p.kind === "paragraph" && mergedHeading.test(String(p.text || "").trim()))) issues.push("章节标题疑似并入正文");
    if (paragraphs.some((p) => p.kind === "table" && !(Array.isArray(p.cells) && p.cells.some((row) => Array.isArray(row) && row.length)))) issues.push("表格单元格缺失");
    if (paragraphs.some((p) => p.pageNumber === 1 && p.kind === "paragraph"
      && /^\d+\s*\p{Lu}[\p{L}]*\s+(?:Research|University|Department|Institute|School|Center|Centre|Laboratory|College|Academy)/u.test(String(p.text || "").trim()))) issues.push("作者单位疑似混入正文");
    if (paragraphs.some((p) => /\b(?:this is an open access article|creativecommons\.org\/licenses|to cite this article:|view crossmark data|both authors['’] affiliation|affiliation at the time data for this study|downloaded from https?:\/\/onlinelibrary\.wiley\.com)\b/i.test(String(p.text || "")))) issues.push("页脚版权或作者单位混入正文");
    if (paragraphs.some((p) => /^correspondence\s*:?$/i.test(String(p.text || "").trim()) || (p.pageNumber === 1 && emailPattern.test(String(p.text || ""))))) issues.push("通讯作者信息混入正文");
    if (paragraphs.some((p) => /^(?:associate|handling|guest|action|section|academic)\s+editors?\b/i.test(String(p.text || "").trim()) && String(p.text || "").trim().length <= 120)) issues.push("期刊编辑元信息混入正文");
    const introIdx = paragraphs.findIndex((p) => p.kind === "heading" && /^(?:\d+\.?\s+)?introduction$/i.test(String(p.text || "").trim()));
    const kwIdx = paragraphs.findIndex((p) => p.role === "keywords" || /^keywords?$/i.test(String(p.text || "").trim()));
    if (introIdx >= 0 && kwIdx > introIdx) issues.push("引言标题与关键词顺序错位");
    const metaTitle = normalizeCompare(meta?.title);
    if (metaTitle.length >= 16) {
      const firstH = paragraphs[0]?.kind === "heading" ? normalizeCompare(paragraphs[0].text) : "";
      if (firstH.length >= 6 && metaTitle.startsWith(firstH) && firstH.length < metaTitle.length * 0.85) issues.push("文章标题被截断");
    }
    const metaAuthors = Array.isArray(meta?.authors) ? meta.authors.map(normalizeCompare).filter((a) => a.length >= 3) : [];
    if (metaAuthors.length && paragraphs.some((p) => metaAuthors.includes(normalizeCompare(p.text)))) issues.push("页眉作者姓氏混入正文");
    return issues;
  }

  function create(reader, doc, api) {
    let style = doc.getElementById("universal-plugin-reader-translate-style");
    if (!style) {
      style = element(doc, "style"); style.id = "universal-plugin-reader-translate-style";
      style.textContent = api.css; doc.head.append(style);
    }
    const panel = element(doc, "section", "uprs-shell");
    panel.id = "universal-plugin-reader-translate-panel";
    panel.innerHTML = `<header class="uprs-toolbar"><span class="uprs-title">论文阅读</span>
      <nav aria-label="阅读格式"><button data-mode="original">原文</button><button data-mode="bilingual">对照</button><button data-mode="reflow">重排</button><button data-mode="translation">译文</button></nav>
      <button data-action="smaller" title="缩小文字" aria-label="缩小文字">A−</button><button data-action="larger" title="放大文字" aria-label="放大文字">A＋</button>
      <button data-action="theme" title="切换护眼/阅读主题（默认自动跟随 Zotero 护眼色）">主题：自动</button>
      <button data-action="outline" title="打开 Zotero 左侧目录：显示解析识别出的章节，点击直接跳转">目录</button>
      <button data-action="tool-highlight" aria-pressed="false" title="连续划线模式：开启后选中文字即自动高亮">高亮</button>
      <button data-action="translate-page" title="优先翻译当前可见页/屏幕段落">翻译本页</button>
      <button data-action="translate">全文翻译</button><button data-action="stop" hidden>停止</button>
      <details class="uprs-more"><summary title="更多解析、同步与存档操作">更多 ▾</summary><div class="uprs-more-menu">
        <button data-action="sync" aria-pressed="false" title="双栏滚动默认独立；需要时开启联动">滚动同步：关</button>
        <button data-action="align" title="主动对齐当前可见段落的原译句子">重试对齐</button>
        <button data-action="review-layout" title="将原文单元和坐标发给当前 AI 校正标题、段落与非正文；旧解析先存档，不发送译文/批注">AI 解析校验</button>
        <button data-action="rematch" title="重新解析并匹配已有译文，不重新翻译">更新匹配</button>
        <button data-action="export-record" title="将当前解析与译文另存为 Zotero 离线 HTML 附件">导出 HTML 译文存档</button>
      </div></details>
      <button data-action="close" aria-label="关闭论文阅读">关闭</button></header>
      <div class="uprs-info" role="status">正在解析整篇论文…</div><div class="uprs-notice" role="alert" hidden></div>
      <div class="uprs-selection" hidden><div class="uprs-sel-row"><div class="uprs-colors" data-role="colors"></div><button data-action="highlight" title="用当前颜色高亮">高亮</button><button data-action="ask-ai" title="就所选内容向 AI 提问">✦ AI</button><button data-action="copy-selection" title="复制所选文字">复制</button></div><div class="uprs-sel-comment"><input data-comment placeholder="添加批注后回车或点保存…" aria-label="批注内容"><button data-action="comment">保存批注</button></div><span class="uprs-sel-meta">对应完整原句</span></div>
      <div class="uprs-mark-popover" hidden><div class="uprs-sel-row"><div class="uprs-colors" data-role="mark-colors"></div><button data-action="mark-locate" title="在左侧 PDF 定位此批注">定位</button><button data-action="mark-delete" class="uprs-btn-danger" title="从 Zotero 删除此高亮批注">删除</button></div><div class="uprs-sel-comment"><input data-mark-comment placeholder="编辑批注后回车保存…" aria-label="编辑批注"><button data-action="mark-save">保存</button></div></div>
      <div class="uprs-divider" role="separator" aria-label="调整对照宽度" aria-orientation="vertical" tabindex="0"></div>
      <div class="uprs-content" tabindex="0"><article class="uprs-document"></article></div>`;
    doc.body.append(panel);
    const defaultColors = [
      { name: "黄色", color: "#ffd400" }, { name: "红色", color: "#ff6666" }, { name: "绿色", color: "#5fb236" }, { name: "蓝色", color: "#2ea8e5" },
      { name: "紫色", color: "#a28ae5" }, { name: "洋红", color: "#e56eee" }, { name: "橙色", color: "#f19837" }, { name: "灰色", color: "#aaaaaa" }
    ];
    const paletteColors = (() => {
      try {
        const list = api.annotationColors?.();
        if (Array.isArray(list) && list.length) {
          return list.map((entry) => ({ ...entry, color: String(entry.color || "#ffd400").toLowerCase() }));
        }
      } catch (_) {}
      return defaultColors;
    })();
    let selectedMarkColor = (paletteColors[0]?.color || "#ffd400").toLowerCase();
    const colorsHost = panel.querySelector('[data-role="colors"]');
    const markColorsHost = panel.querySelector('[data-role="mark-colors"]');
    for (const [host, actionName] of [[colorsHost, "pick-color"], [markColorsHost, "mark-recolor"]]) {
      if (!host) continue;
      for (const entry of paletteColors) {
        const swatch = element(doc, "button", "uprs-swatch");
        swatch.type = "button";
        swatch.dataset.action = actionName;
        swatch.dataset.color = entry.color;
        swatch.title = `${entry.name || entry.color}高亮`;
        swatch.style.background = entry.color;
        if (actionName === "pick-color" && entry.color.toLowerCase() === selectedMarkColor.toLowerCase()) swatch.classList.add("active");
        host.append(swatch);
      }
    }
    const state = { reader, doc, panel, data: null, app: null, mode: "bilingual", syncEnabled:false, closed: false,
      stop: false, ignorePDF: 0, ignoreText: 0, direction: "pdf", frame: null, cleanups: [],
      pages: new Map(), positions: new Map(), nodes:new Map(), rendered:new Map(), visible:new Set(), hydrate:new Set(), selected: [], fontSize: 16, split: 50, marking: false,
      theme: (typeof api.getTheme === "function" ? api.getTheme() : "auto") || "auto",
      alignmentQueue: new Set(), alignmentFailed: new Set(), alignmentTasks:new Map(), pendingSelection:[], images: new Map(), annotations: [] };
    const contentHost = panel.querySelector(".uprs-content");
    let content=contentHost,article=panel.querySelector("article"),readingDoc=doc,readingFrame=null,frameReady=Promise.resolve(),frameTimer=null,frameResolve=()=>{};
    const closeButton=panel.querySelector('[data-action="close"]'),earlyClose=()=>api.close ? api.close():state.destroy();
    closeButton.addEventListener('click',earlyClose);
    if(api.isolateSelection) {
      // Zotero 在宿主文档处理 PDF 选区；独立文档避免它清除译文拖选。
      const frame=element(doc,"iframe","uprs-reading-frame");frame.title="译文阅读与批注";frame.style.cssText="border:0;width:100%;height:100%;flex:1;min-height:0";frame.src="about:blank";
      frameReady=new Promise((resolve,reject)=>{
        frameResolve=resolve;frameTimer=setTimeout(()=>reject(Error("译文阅读层加载超时")),5000);
        frame.addEventListener("load",()=>{clearTimeout(frameTimer);frameTimer=null;resolve();},{once:true});
      });
      readingFrame=frame;
      contentHost.replaceChildren(frame);contentHost.style.cssText="padding:0;overflow:hidden;display:flex";
    }
    function initialize() {
    if(api.deferLibraryPaint)state.cleanups.push(api.deferLibraryPaint());
    closeButton.removeEventListener('click',earlyClose);
    if(readingFrame) {
      readingDoc=readingFrame.contentDocument;readingDoc.documentElement.style.cssText="height:100%;user-select:text";
      readingDoc.body.style.cssText="margin:0;height:100%;user-select:text";
      const style=readingDoc.createElement("style");style.textContent=api.css;readingDoc.head.append(style);
      content=element(readingDoc,"div","uprs-content");content.style.cssText="height:100%;width:100%;box-sizing:border-box";
      article=element(readingDoc,"article","uprs-document");content.append(article);readingDoc.body.append(content);
    }
    state.readingDoc=readingDoc;state.content=content;state.article=article;
    const THEME_ORDER = ["auto", "green", "sepia", "light", "dark"];
    const THEME_LABELS = { auto: "主题：自动", green: "护眼绿", sepia: "暖纸", light: "浅色", dark: "深色" };
    function classifyColor(colorStr) {
      const str = String(colorStr || "").trim();
      let r, g, b, a = 1;
      const hex = str.match(/^#([0-9a-f]{6})$/i);
      const rgb = str.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
      if (hex) {
        r = parseInt(hex[1].slice(0, 2), 16); g = parseInt(hex[1].slice(2, 4), 16); b = parseInt(hex[1].slice(4, 6), 16);
      } else if (rgb) {
        r = Number(rgb[1]); g = Number(rgb[2]); b = Number(rgb[3]); a = rgb[4] === undefined ? 1 : Number(rgb[4]);
      } else return null;
      if (a < 0.2) return null;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const bg = `rgb(${r}, ${g}, ${b})`;
      if (lum < 85) return { resolved: "dark", bg };
      if (g > r + 8 && g > b + 6 && lum > 130) return { resolved: "green", bg };
      if (r > b + 14 && g > b + 6 && lum > 155) return { resolved: "sepia", bg };
      return null;
    }
    function detectZoteroTheme() {
      try {
        // 1. 优先读取 Zotero 7+/10 阅读器实时内部状态中的当前主题色（最准确，覆盖自定义护眼绿/暖纸/深色）。
        const internalTheme = reader?._internalReader?._state?.theme;
        if (internalTheme?.background) {
          const hit = classifyColor(internalTheme.background);
          if (hit) return { ...hit, fg: internalTheme.foreground || "" };
          const label = `${internalTheme.id || ""} ${internalTheme.label || ""}`.toLowerCase();
          if (label.includes("dark")) return { resolved: "dark", bg: internalTheme.background, fg: internalTheme.foreground || "" };
          if (label.includes("sepia")) return { resolved: "sepia", bg: internalTheme.background, fg: internalTheme.foreground || "" };
        }
        // 2. 读取 Zotero 偏好中的阅读器主题配置。
        const hint = api.detectReaderTheme?.();
        if (hint && typeof hint === "object" && (hint.bg || hint.resolved)) return hint;
        // 3. 回退探测阅读器 PDF 页面元素（.page / .canvasWrapper / #viewerContainer）的实际渲染背景色。
        const view = reader?._internalReader?._primaryView;
        const pdfDoc = view?._iframeWindow?.document || doc;
        for (const sel of [".page", ".canvasWrapper", "#viewerContainer", ".pdfViewer", "body"]) {
          const probe = pdfDoc?.querySelector?.(sel);
          const bg = probe && pdfDoc?.defaultView?.getComputedStyle?.(probe)?.backgroundColor;
          const hit = classifyColor(bg);
          if (hit) return hit;
        }
        if (doc.defaultView?.matchMedia?.("(prefers-color-scheme: dark)")?.matches) return { resolved: "dark" };
      } catch (_) {}
      return { resolved: "light" };
    }
    function applyTheme(nextTheme = state.theme) {
      state.theme = THEME_ORDER.includes(nextTheme) ? nextTheme : "auto";
      const detected = state.theme === "auto" ? detectZoteroTheme() : { resolved: state.theme };
      const resolved = detected.resolved || "light";
      for (const target of [panel, content, readingDoc?.documentElement].filter(Boolean)) {
        target.dataset.theme = resolved;
        if (detected.bg && state.theme === "auto") target.style.setProperty("--uprs-custom-bg", detected.bg);
        else target.style.removeProperty("--uprs-custom-bg");
        if (detected.fg && state.theme === "auto") target.style.setProperty("--uprs-custom-fg", detected.fg);
        else target.style.removeProperty("--uprs-custom-fg");
      }
      const btn = panel.querySelector('[data-action="theme"]');
      if (btn) btn.textContent = THEME_LABELS[state.theme] || "主题：自动";
    }
    applyTheme(state.theme);
    const getSelection=()=>readingDoc.getSelection();
    const closeMore = () => {
      const more = panel.querySelector(".uprs-more");
      if (more?.open) more.open = false;
    };
    const moreDetails = panel.querySelector(".uprs-more");
    const moreSummary = moreDetails?.querySelector("summary");
    const moreMenu = moreDetails?.querySelector(".uprs-more-menu");
    const positionMoreMenu = () => {
      if (!moreDetails?.open || !moreSummary || !moreMenu) return;
      try {
        const rect = moreSummary.getBoundingClientRect();
        const winW = doc.defaultView?.innerWidth || 1000;
        const top = Math.max(8, Math.round(rect.bottom + 4));
        const right = Math.max(8, Math.round(winW - rect.right));
        moreMenu.style.top = `${top}px`;
        moreMenu.style.right = `${right}px`;
        moreMenu.style.left = "auto";
      } catch (_) {}
    };
    moreDetails?.addEventListener("toggle", positionMoreMenu);
    const onOutsideMore = (event) => {
      if (moreDetails?.open && !moreDetails.contains(event.target)) moreDetails.open = false;
    };
    const onKeyCloseMore = (event) => {
      if (event.key === "Escape" && moreDetails?.open) moreDetails.open = false;
    };
    doc.addEventListener("mousedown", onOutsideMore, true);
    doc.addEventListener("keydown", onKeyCloseMore, true);
    readingDoc.addEventListener("mousedown", onOutsideMore, true);
    state.cleanups.push(() => {
      moreDetails?.removeEventListener("toggle", positionMoreMenu);
      doc.removeEventListener("mousedown", onOutsideMore, true);
      doc.removeEventListener("keydown", onKeyCloseMore, true);
      readingDoc.removeEventListener("mousedown", onOutsideMore, true);
    });
    const info = panel.querySelector(".uprs-info");
    const selectionBar = panel.querySelector(".uprs-selection");
    const markPopover = panel.querySelector(".uprs-mark-popover");
    let activeMarkContext = null;
    let pointerSelecting = false;
    const applyOutline = (reveal) => {
      if (!api.applyOutline || !state.data?.paragraphs?.length) return;
      try {
        const task = api.applyOutline(state.data, { reveal });
        if (task?.catch) task.catch(() => {});
      } catch (_) { /* 目录写入失败不影响正文阅读。 */ }
    };
    let deferred=null,hoverTimer=null;
    const viewportObserver=readingDoc.defaultView.IntersectionObserver ? new readingDoc.defaultView.IntersectionObserver(entries=>{
      for(const entry of entries) {
        const index=Number(entry.target.dataset.index);
        if(entry.isIntersecting)state.visible.add(index);else state.visible.delete(index);
      }
      deferReadingWork();
    },{root:content,rootMargin:"350px 0px"}):null;
    function visibleBlocks() {
      if(viewportObserver)return [...state.visible].map(i=>state.nodes.get(i)).filter(Boolean);
      const bounds=content.getBoundingClientRect(),bottom=bounds.bottom || bounds.top+(bounds.height || 800);
      return [...state.nodes.values()].filter(node=>{const r=node.getBoundingClientRect();return r.bottom>=bounds.top-350&&r.top<=bottom+350;});
    }
    function deferReadingWork() {
      if(deferred!==null)clearTimeout(deferred);
      deferred=setTimeout(()=>{
        deferred=null;if(state.closed||state.mode==="original")return;
        article.classList.remove("uprs-scrolling");
        if(getSelection()?.isCollapsed&&!state.marking)for(const index of state.hydrate)replaceBlock(state.data.paragraphs[index-1]);
        loadOpenAssets();queueAlignment();refreshMarks(false);
      },180);
    }
    function invalidateAnchors() {state.anchors=null;state.syncPoints=new Map();}
    function registerNode(node) {
      const index=Number(node.dataset.index),block=state.data.paragraphs[index-1];state.nodes.set(index,node);
      state.rendered.set(index,{translated:block.translated,sentences:block.sentences});viewportObserver?.observe(node);
    }
    function replaceBlock(block) {
      const old=state.nodes.get(block.index),replacement=makeBlock(block);
      if(old)viewportObserver?.unobserve(old);
      old?.replaceWith(replacement);registerNode(replacement);state.hydrate.delete(block.index);invalidateAnchors();loadOpenAssets(replacement);
    }
    const notice = text => { const node = panel.querySelector(".uprs-notice"); node.textContent = text; node.hidden = !text; };
    const status = () => {
      if (!state.data) return;
      const count = state.data.paragraphs.filter(p => p.translated).length;
      panel.querySelector('[data-action="translate"]').textContent = count === state.data.paragraphs.length
        ? (state.data.saved ? "翻译完成" : "重试保存") : "全文翻译";
      info.textContent = `${state.data.pageCount} 页 · ${state.data.paragraphs.length} 段 · 已翻译 ${count}/${state.data.paragraphs.length} · ${state.data.saved ? (state.data.reusedParse?"已读取保存的解析":"解析已保存至本机") : "尚未保存"}`;
      if (state.data.emptyPages.length) info.textContent += ` · 第 ${state.data.emptyPages.join("、")} 页无文本，需 OCR`;
    };
    const originalBlock=block=>block.sentences?.length ? block:{...block,translated:"",sentences:sentences.sourcePairs(block)};
    function sentenceText(block, original, unit) {
      const sourceView = original || !block.translated;
      const viewBlock = sourceView ? originalBlock(block) : block;
      const node = element(doc, "div", original ? "uprs-original" : "uprs-translation" + (block.translated ? "" : " uprs-missing"));
      if(unit) { node.dataset.start=String(unit.start);node.dataset.end=String(unit.end); }
      const text = sourceView ? viewBlock.text : viewBlock.translated;
      if (!viewBlock.sentences?.length) { node.textContent = (unit && sourceView) ? viewBlock.text.slice(unit.start,unit.end) : text; return node; }
      let cursor = unit ? (sourceView ? unit.start : null) : 0;
      viewBlock.sentences.forEach((sentence, i) => {
        if(unit && (sentence.start<unit.start || sentence.end>unit.end)) return;
        const start = sourceView ? sentence.start : sentence.targetStart;
        const end = sourceView ? sentence.end : sentence.targetEnd;
        if(cursor===null) cursor=start;
        node.append(doc.createTextNode(text.slice(cursor, start)));
        const span = element(doc, "span", "uprs-sentence", text.slice(start, end));
        span.dataset.sentence = String(i); span.title = "点击定位原文；选中文字可同步批注";
        node.append(span); cursor = end;
      });
      if(!unit) node.append(doc.createTextNode(text.slice(cursor)));
      return node;
    }
    function closeLightbox() {
      if (state.lightbox) { state.lightbox.remove(); state.lightbox = null; }
      if (state.lightboxKeyHandler) { doc.removeEventListener("keydown", state.lightboxKeyHandler); state.lightboxKeyHandler = null; }
    }
    function openLightbox(url, caption) {
      if (!url || state.closed) return;
      closeLightbox();
      const overlay = element(doc, "div", "uprs-lightbox");
      overlay.setAttribute("role", "dialog"); overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-label", caption || "图像预览");
      const bar = element(doc, "div", "uprs-lightbox-bar");
      const label = element(doc, "div", "uprs-lightbox-caption", caption || "图像预览");
      const close = element(doc, "button", "uprs-lightbox-close", "×");
      close.type = "button"; close.title = "关闭（Esc）"; close.setAttribute("aria-label", "关闭图像预览");
      close.addEventListener("click", closeLightbox);
      bar.append(label, close);
      const image = element(doc, "img", "uprs-lightbox-image");
      image.src = url; image.alt = caption || "图像预览"; image.title = "点击切换原始尺寸 / 适应窗口";
      image.addEventListener("click", () => overlay.classList.toggle("zoomed"));
      overlay.append(bar, image);
      overlay.addEventListener("click", (event) => { if (event.target === overlay) closeLightbox(); });
      doc.body.append(overlay);
      state.lightbox = overlay;
      state.lightboxKeyHandler = (event) => { if (event.key === "Escape") { event.preventDefault(); closeLightbox(); } };
      doc.addEventListener("keydown", state.lightboxKeyHandler);
    }
    async function assetImage(block,host) {
      if(!state.images.has(block.id)) {
        const task=(state.imageTask || Promise.resolve()).catch(()=>{}).then(async()=>{
          while(!state.closed && Date.now()<(state.scrollingUntil || 0))await new Promise(resolve=>setTimeout(resolve,180));
          if(state.closed)return null;
          if(viewportObserver&&!state.visible.has(block.index)){state.images.delete(block.id);delete host.dataset.loading;return null;}
          return renderAsset(state.app,block,doc,api,state);
        });
        state.imageTask=task;state.images.set(block.id,task);
      }
      try {
        const url=await state.images.get(block.id);
        if(!url || state.closed || !host.isConnected) return;
        const image=element(doc,"img","uprs-asset-image");image.src=url;image.alt=block.assetLabel;image.decoding="async";image.addEventListener("load",invalidateAnchors,{once:true});
        image.title="点击放大查看";image.tabIndex=0;image.setAttribute("role","button");image.setAttribute("aria-label",`放大查看 ${block.assetLabel || "图像"}`);
        image.addEventListener("click",()=>openLightbox(url,block.assetLabel));
        image.addEventListener("keydown",(event)=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openLightbox(url,block.assetLabel);}});
        host.replaceChildren(image);invalidateAnchors();
      } catch(error) { state.images.delete(block.id);host.textContent=`图表预览失败：${error.message}，可点“定位原文”查看。`; }
    }
    function loadOpenAssets(root=article) {
      const roots=root===article ? visibleBlocks():[root];
      for(const node of roots)for(const host of node.querySelectorAll(".uprs-asset-original[open] .uprs-asset-preview")) {
        if(host.dataset.loading)continue;host.dataset.loading="true";
        const block=state.data.paragraphs[Number(node.dataset.index)-1];assetImage(block,host);
      }
    }
    function makeBlock(block) {
      const node=element(doc,"section","uprs-block"+(block.kind==="heading" ? " uprs-heading":"")+(block.role==="abstract"?" uprs-abstract":"")+(block.role==="keywords"?" uprs-keywords":""));
      node.dataset.index=String(block.index);node.dataset.kind=block.kind;
      if(block.level)node.dataset.level=String(block.level);
      if(["table","figure","equation"].includes(block.kind)) {
        const caption=block.kind==="equation" ? element(doc,"div","uprs-equation-label",block.assetLabel):sentenceText(block,state.mode==="reflow",block.units[0]);
        if(block.kind!=="figure")node.append(caption);
        const original=element(doc,"details","uprs-asset-original");
        original.append(element(doc,"summary","",block.kind==="table" ? "查看原版表格":block.kind==="equation"?"原版公式":"原版图像"));
        const image=element(doc,"div","uprs-asset-preview","停止滚动后生成清晰预览…");
        const viewport=state.app.pdfViewer.getPageView(block.pageNumber-1)?.viewport;
        const aspectBox = block.assetBox || block.box;
        image.style.aspectRatio=String(aspectBox.width*(viewport?.width || 600)/(aspectBox.height*(viewport?.height || 800)));
        original.append(image);
        if(block.kind!=="table" || !block.cells.length) original.open=true;
        original.addEventListener("toggle",()=>{if(original.open && (!viewportObserver || state.visible.has(block.index)))loadOpenAssets(node);});
        node.append(original);
        if(block.kind==="figure")node.append(caption);
        if(block.kind==="table" && block.cells.length) {
          const scroll=element(doc,"div","uprs-table-scroll"),table=element(doc,"table","uprs-table");
          table.style.minWidth=`${Math.max(420,block.cells[0].length*65)}px`;
          if(block.columnWidths?.length) {
            const cols=element(doc,"colgroup");
            for(const width of block.columnWidths){const col=element(doc,"col");col.style.width=`${width*100}%`;cols.append(col);}table.append(cols);
          }
          if(block.headerGroups?.length) {
            const tr=element(doc,"tr");
            for(const group of block.headerGroups) {
              const th=element(doc,"th");th.colSpan=group.span;
              if(group.unit!==undefined)th.append(sentenceText(block,state.mode==="reflow",block.units[group.unit]));tr.append(th);
            }
            table.append(tr);
          }
          for(const [rowIndex,row] of block.cells.entries()) {
            const tr=element(doc,"tr");
            for(const cell of row) {
              const td=element(doc,rowIndex===0?"th":"td");
              if(cell.unit!==undefined) {
                td.append(sentenceText(block,state.mode==="reflow",block.units[cell.unit]));
              }
              tr.append(td);
            }
            table.append(tr);
          }
          scroll.append(table);node.append(scroll);
          if(block.noteUnit!==undefined) {const notes=sentenceText(block,state.mode==="reflow",block.units[block.noteUnit]);notes.classList.add("uprs-table-notes");node.append(notes);}
        }
      } else if(block.role==="keywords"&&block.units?.length) {
        for(const unit of block.units) {
          node.append(sentenceText(block,state.mode==="reflow",unit));
        }
      } else {
        node.append(sentenceText(block,state.mode==="reflow"));
      }
      const actions = element(doc, "div", "uprs-block-actions");
      const action=element(doc,"button","uprs-locate","定位原文");
      action.dataset.action="locate";action.dataset.index=String(block.index);actions.append(action);
      if(state.mode!=="reflow") {
        const edit=element(doc,"button","uprs-edit",block.translated?"重译":"翻译本段");
        edit.dataset.action="translate-block";edit.title="调用已配置 AI；完成后自动保存";actions.append(edit);
      }
      node.append(actions);
      return node;
    }
    function setActive(index) {
      if(state.active===index)return;
      state.nodes.get(state.active)?.classList.remove("uprs-active");state.nodes.get(index)?.classList.add("uprs-active");
      state.active = index;
    }
    function render(updatedOnly=false) {
      if (!state.data || state.closed) return;
      if(updatedOnly) {
        for(const block of state.data.paragraphs) {
          const previous=state.rendered.get(block.index);
          if(previous?.translated!==block.translated || previous?.sentences!==block.sentences)replaceBlock(block);
        }
        status();refreshMarks();return;
      }
      state.hoverToken = (state.hoverToken || 0) + 1; clearPreview();
      const top = content.scrollTop;
      viewportObserver?.disconnect();state.visible.clear();state.nodes.clear();invalidateAnchors();
      article.replaceChildren();
      for (const block of state.data.paragraphs) {
        const node=makeBlock(block);article.append(node);registerNode(node);
      }
      state.ignoreText = Date.now() + 80;
      content.scrollTop = top;
      state.selected = []; selectionBar.hidden = true;
      state.nodes.get(state.active)?.classList.add("uprs-active"); status(); refreshMarks();
      loadOpenAssets();
    }
    function layout() {
      article.classList.toggle("uprs-windowed",!state.syncEnabled);
      invalidateAnchors();
      doc.body.classList.add("universal-plugin-study-open");
      doc.body.dataset.universalStudyMode = state.mode;
      panel.dataset.mode = state.mode;
      for (const button of panel.querySelectorAll("[data-mode]")) {
        const active = button.dataset.mode === state.mode;
        button.classList.toggle("active", active); button.setAttribute("aria-pressed", String(active));
      }
      const top = contentHost.getBoundingClientRect().top;
      if (top > 0) doc.body.style.setProperty("--uprs-top", `${top}px`);
    }
    async function positionFor(block, sentenceIndex) {
      const resolvedBlock = block?.sentences?.length ? block : originalBlock(block);
      const sentence = resolvedBlock.sentences?.[sentenceIndex];
      if (!sentence) throw new Error("未找到对应原句范围，请重新划选后再试");
      const key = `${resolvedBlock.index}:${sentenceIndex}:${sentence.source}`;
      if (!state.positions.has(key)) {
        const task = (async () => {
          const parts = resolvedBlock.parts || [{ pageNumber: resolvedBlock.pageNumber, start: 0, end: resolvedBlock.text.length }];
          const data = new Map();
          for (const part of parts.filter(p => p.end > sentence.start && p.start < sentence.end)) {
            if (!state.pages.has(part.pageNumber)) {
              const options = { pageIndex: part.pageNumber - 1 };
              const task = state.app.pdfDocument.getPageData(api.cloneInto ? api.cloneInto(options, applicationWindows.get(state.app)) : options);
              state.pages.set(part.pageNumber, task);
              Promise.resolve(task).catch(() => state.pages.delete(part.pageNumber));
            }
            const result = await state.pages.get(part.pageNumber);
            data.set(part.pageNumber, result.wrappedJSObject || result);
          }
          return sentences.sentencePosition(resolvedBlock, sentence, data);
        })();
        state.positions.set(key, task);
        task.catch(() => state.positions.delete(key));
      }
      return state.positions.get(key);
    }
    function clearPreview() {
      for (const node of state.preview || []) node.remove();
      state.preview = [];
    }
    async function focusSentence(block, index, navigate = false) {
      const token = state.hoverToken = (state.hoverToken || 0) + 1;
      try {
        const position = await positionFor(block, index);
        if (state.closed || token !== state.hoverToken) return;
        clearPreview();
        if (navigate) {
          state.lastSentence={block,index};
          const r = position.rects[0];
          const options = { pageNumber: position.pageIndex + 1, destArray: [null, { name: "XYZ" }, r[0], r[3] + 22, null] };
          state.app.pdfViewer.scrollPageIntoView(api.cloneInto ? api.cloneInto(options, applicationWindows.get(state.app)) : options);
        }
        for (const [pageIndex, rects] of [[position.pageIndex, position.rects], [position.pageIndex + 1, position.nextPageRects || []]]) {
          const view = state.app.pdfViewer.getPageView(pageIndex);
          if (!view?.viewport?.convertToViewportRectangle || !view.div) continue;
          for (const rect of rects) {
            const [x1, y1, x2, y2] = view.viewport.convertToViewportRectangle(rect);
            const box = element(view.div.ownerDocument, "div");
            box.style.cssText = `position:absolute;pointer-events:none;z-index:4;background:rgba(55,125,235,.16);border-bottom:1px solid #5289d9;left:${Math.min(x1,x2)}px;top:${Math.min(y1,y2)}px;width:${Math.abs(x2-x1)}px;height:${Math.abs(y2-y1)}px`;
            view.div.append(box); (state.preview ||= []).push(box);
          }
        }
        setActive(block.index);
      } catch (error) { if (navigate && !state.closed) notice(error.message); }
    }
    let refreshRunning = false, refreshAgain = false;
    async function refreshMarks(reload=true) {
      if (!api.annotations || !state.data || state.closed) return;
      if (refreshRunning) { refreshAgain = true;if(reload)state.reloadMarks=true;return; }
      refreshRunning = true;
      try {
        do {
          refreshAgain = false;
          const annotations = reload || state.reloadMarks ? await api.annotations():state.annotations;
          state.reloadMarks=false;
          const signature=JSON.stringify(annotations);
          if(signature!==state.markSignature){state.markSignature=signature;state.markVersion=(state.markVersion || 0)+1;}
          state.annotations=annotations;
          if (state.closed) return;
          for(const node of visibleBlocks()) {
            if(node.uprsMarkVersion===state.markVersion)continue;
            if(Date.now()<(state.scrollingUntil || 0))break;
            const block=state.data.paragraphs[Number(node.dataset.index)-1];
            const candidates=annotations.filter(a=>(block.parts || [{pageNumber:block.pageNumber}]).some(p=>p.pageNumber-1===a.position.pageIndex || p.pageNumber-2===a.position.pageIndex));
            for (const span of node.querySelectorAll("[data-sentence]")) {
            span.classList.remove("uprs-highlighted"); span.style.removeProperty("--uprs-mark-color");
            delete span.dataset.hasComment; delete span.dataset.commentText; span.__uprsMarks = null;
            span.removeAttribute("title");
            if (!candidates.length) continue;
            try {
              const shownBlock=(span.closest(".uprs-original") || !block.translated) ? originalBlock(block):block;
              const sentence=shownBlock.sentences[Number(span.dataset.sentence)],views=new Map();
              for(const part of block.parts || [{pageNumber:block.pageNumber}]) {
                const view=state.app.pdfViewer.getPageView(part.pageNumber-1)?.viewport?.viewBox;if(view)views.set(part.pageNumber,view);
              }
              if (state.closed) return;
              const matched = candidates.filter(a => sentences.matchesAnnotation(shownBlock,sentence,a,views));
              if (matched.length) {
                span.__uprsMarks = matched;
                const latest = matched[matched.length - 1];
                const color = /^#[0-9a-f]{6}$/i.test(latest.color) ? latest.color.toLowerCase() : "#ffd400";
                span.classList.add("uprs-highlighted");
                span.style.setProperty("--uprs-mark-color", color);
                const rawComment = String(latest.comment || "").trim();
                const isAutoOnly = /^译文：/.test(rawComment) && !rawComment.includes("\n\n批注：");
                const userNote = rawComment.includes("\n\n批注：")
                  ? rawComment.split("\n\n批注：").slice(1).join("\n\n批注：").trim()
                  : (isAutoOnly ? "" : rawComment);
                if (userNote) {
                  span.dataset.hasComment = "true";
                  span.dataset.commentText = userNote;
                  span.title = userNote;
                }
              }
            } catch (error) { /* 不能准确定位的句子不猜测批注。 */ }
            }
            node.uprsMarkVersion=state.markVersion;
            await new Promise(resolve=>setTimeout(resolve,0));
            if(state.closed)return;
          }
        } while (refreshAgain && !state.closed);
      } catch (error) { if (!state.closed) notice(`读取原文批注失败：${error.message}`); }
      finally { refreshRunning = false; }
    }
    function queueAlignment() {
      if(!state.allowAlignment || !api.align || !state.data || state.closed || state.mode==="original")return;
      for(const node of visibleBlocks()) {
        const block=state.data.paragraphs[Number(node.dataset.index)-1];
        if(block.translated && !block.sentences?.length && !state.alignmentFailed.has(block.index)) state.alignmentQueue.add(block.index);
      }
      drainAlignment();
    }
    async function drainAlignment() {
      if(state.alignmentRunning || state.data.busy || state.closed || Date.now()<(state.scrollingUntil || 0))return;
      state.alignmentRunning=true;
      try {
        for(const index of state.alignmentQueue) {
          if(state.closed || state.data.busy || Date.now()<(state.scrollingUntil || 0))break;
          state.alignmentQueue.delete(index);
          const block=state.data.paragraphs[index-1];if(block.sentences?.length)continue;
          state.data.busy=true;
          try {
            const task=api.align(block);state.alignmentTasks.set(index,task);
            const pairs=await task;
            block.sentences=pairs;state.data.saved=false;
            await api.writeCache(cachePayload(state.data));state.data.saved=true;
            if(!state.closed) {
              const node=article.querySelector(`.uprs-block[data-index="${index}"]`);
              // 保留用户当前选区；松开选区后再更新这一段，避免后台对齐打断选择。
              if(Date.now()<(state.scrollingUntil || 0) || !getSelection()?.isCollapsed && node?.contains(getSelection()?.anchorNode)) {state.needsHydration=true;state.hydrate.add(index);}
              else replaceBlock(block);
              status();refreshMarks();
            }
          } catch(error) {
            state.alignmentFailed.add(index);
            if(!state.closed)notice(`第 ${index} 段自动对齐暂未完成：${error.message}。可点“重试对齐”，其他段落继续处理。`);
          } finally {state.alignmentTasks.delete(index);state.data.busy=false;}
        }
      } finally {state.alignmentRunning=false;if(state.closed)documents.delete(state.data.identity);}
    }
    async function editBlocks(blocks, alignOnly) {
      if (!state.data || state.data.busy) return;
      state.data.busy = true; state.stop = false; notice("");
      panel.querySelector('[data-action="stop"]').hidden = false;
      try {
        if (!api.configured()) throw new Error("请先配置全文翻译 AI 接口");
        for (const block of blocks) {
          if (state.closed || state.stop) break;
          if (alignOnly) {
            if (!block.translated || block.sentences?.length) continue;
            block.sentences = await api.align(block);
          } else {
            const result = (await api.translate([block], { title: state.data.title, target: state.data.target, model: api.config().model }))[0];
            if (!result?.translated) throw new Error("接口没有返回完整译文，已保留原有结果");
            block.translated = result.translated; block.sentences = result.sentences;
          }
          state.positions.clear(); state.data.saved = false;
          await api.writeCache(cachePayload(state.data)); state.data.saved = true;
          render();
        }
        if (!state.closed) info.textContent += " · 句子对应与译文已保存";
        if (!state.closed) await saveRecord();
      } catch (error) { if (!state.closed) { render(); notice(error.message || String(error)); } }
      finally {
        state.data.busy = false;
        panel.querySelector('[data-action="stop"]').hidden = true;
        if (state.closed) documents.delete(state.data.identity);
      }
    }
    async function annotate(type,color) {
      if (state.marking || !state.selected.length && !state.pendingSelection.length) return;
      state.marking = true;
      const resolvedColor = (/^#[0-9a-f]{6}$/i.test(color || "") ? color : (type === "underline" ? "#2ea8e5" : selectedMarkColor || "#ffd400")).toLowerCase();
      const userComment = selectionBar.querySelector("[data-comment]").value.trim();
      // 乐观即时着色 + 收起悬浮条，点击色点 0ms 响应更丝滑。
      const optimisticSpans = [];
      for (const { block, index } of state.selected) {
        const node = state.nodes.get(block.index);
        const span = node?.querySelector(`[data-sentence="${index}"]`);
        if (span) {
          optimisticSpans.push({ span, had: span.classList.contains("uprs-highlighted"), prevColor: span.style.getPropertyValue("--uprs-mark-color") });
          span.classList.add("uprs-highlighted");
          span.style.setProperty("--uprs-mark-color", resolvedColor);
        }
      }
      selectionBar.hidden = true;
      try { getSelection()?.removeAllRanges?.(); } catch (_) {}
      try {
        for(const pending of state.pendingSelection) {
          const block=pending.block;
          if(!block.sentences?.length) {
            if(!api.align || !api.configured())throw Error("此段旧译文尚无句子对应，请先配置接口并对齐本段；原译文和存档均保留");
            block.sentences=await (state.alignmentTasks.get(block.index) || api.align(block));
            state.data.saved=false;await api.writeCache(cachePayload(state.data));state.data.saved=true;
          }
          block.sentences.forEach((sentence,index)=>{
            const start=pending.original ? sentence.start:sentence.targetStart,end=pending.original ? sentence.end:sentence.targetEnd;
            if(end>pending.start && start<pending.end)state.selected.push({block,index});
          });
          replaceBlock(block);
        }
        state.pendingSelection=[];state.needsHydration=false;
        if(!state.selected.length)throw Error("未找到所选文字的句子对应，原有译文已保留");
        // 先核对所有坐标，任何一句不匹配时都不开始写入。
        const entries = await Promise.all(state.selected.map(async ({ block, index }) => {
          const resolvedBlock = block?.sentences?.length ? block : originalBlock(block);
          return {
            block: resolvedBlock, sentence: resolvedBlock.sentences[index], position: await positionFor(resolvedBlock, index)
          };
        }));
        if (state.closed) return;
        // 连续同页或相邻两页选句合并为单条批注，避免跨 3 句生成 3 条重复批注。
        const merged = [];
        for (const entry of entries) {
          const prev = merged[merged.length - 1];
          const canMerge = prev && !entry.position.nextPageRects && (
            (prev.position.pageIndex === entry.position.pageIndex && !prev.position.nextPageRects)
            || (prev.position.pageIndex + 1 === entry.position.pageIndex && !prev.position.nextPageRects)
            || (prev.position.nextPageRects && prev.position.pageIndex + 1 === entry.position.pageIndex)
          );
          if (canMerge) {
            if (prev.position.pageIndex === entry.position.pageIndex) {
              prev.position.rects = [...prev.position.rects, ...entry.position.rects];
            } else {
              prev.position.nextPageRects = [...(prev.position.nextPageRects || []), ...entry.position.rects];
            }
            prev.text = `${prev.text} ${entry.sentence.source}`.trim();
            if (entry.block.translated && entry.sentence.target) {
              prev.translation = `${prev.translation || ""}${prev.translation ? " " : ""}${entry.sentence.target}`.trim();
            }
          } else {
            merged.push({
              type,
              text: entry.sentence.source,
              translation: entry.block.translated ? entry.sentence.target : "",
              position: {
                pageIndex: entry.position.pageIndex,
                rects: entry.position.rects.map((r) => r.slice()),
                ...(entry.position.nextPageRects ? { nextPageRects: entry.position.nextPageRects.map((r) => r.slice()) } : {}),
                offset: entry.position.offset
              },
              comment: userComment,
              color: resolvedColor
            });
          }
        }
        for (const item of merged) await api.annotate(item);
        state.lastSentence=state.selected[0];
        if(state.lastSentence && state.mode==="bilingual" && state.syncEnabled)await focusSentence(state.lastSentence.block,state.lastSentence.index,true);
        selectionBar.querySelector("[data-comment]").value="";
        state.selected = [];
        await refreshMarks();
        notice("");
        if (!state.closed) info.textContent += ` · 已同步 ${entries.length} 个原句（${merged.length} 条批注）`;
      } catch (error) {
        for (const item of optimisticSpans) {
          if (!item.had) item.span.classList.remove("uprs-highlighted");
          if (item.prevColor) item.span.style.setProperty("--uprs-mark-color", item.prevColor);
          else item.span.style.removeProperty("--uprs-mark-color");
        }
        if (!state.closed) notice(error.message || String(error));
      }
      finally { state.marking = false; }
    }
    function hideMarkPopover() {
      activeMarkContext = null;
      if (markPopover) markPopover.hidden = true;
    }
    function showMarkPopover(span) {
      if (!markPopover || !span?.__uprsMarks?.length) return;
      const mark = span.__uprsMarks[span.__uprsMarks.length - 1];
      const blockNode = span.closest(".uprs-block");
      const block = blockNode ? state.data?.paragraphs?.[Number(blockNode.dataset.index) - 1] : null;
      const targetBlock = block && (span.closest(".uprs-original") || !block.translated) ? originalBlock(block) : block;
      activeMarkContext = { span, mark, block: targetBlock, sentenceIndex: Number(span.dataset.sentence) };
      const currentColor = String(mark.color || "#ffd400").toLowerCase();
      for (const sw of markPopover.querySelectorAll(".uprs-swatch")) {
        sw.classList.toggle("active", String(sw.dataset.color || "").toLowerCase() === currentColor);
      }
      const input = markPopover.querySelector("[data-mark-comment]");
      if (input) input.value = span.dataset.commentText || "";
      markPopover.hidden = false;
      positionFloatingBar(markPopover, span);
    }
    async function recolorActiveMark(color) {
      if (!activeMarkContext?.mark || !api.updateAnnotation) return;
      const { span, mark } = activeMarkContext;
      const nextColor = String(color || "#ffd400").toLowerCase();
      span.style.setProperty("--uprs-mark-color", nextColor);
      mark.color = nextColor;
      hideMarkPopover();
      try {
        await api.updateAnnotation({ id: mark.id, key: mark.key, color: nextColor });
        await refreshMarks();
      } catch (error) {
        if (!state.closed) notice(`修改高亮颜色失败：${error.message || error}`);
        await refreshMarks();
      }
    }
    async function saveActiveMarkComment() {
      if (!activeMarkContext?.mark || !api.updateAnnotation) return;
      const { span, mark } = activeMarkContext;
      const note = String(markPopover?.querySelector("[data-mark-comment]")?.value || "").trim();
      const raw = String(mark.comment || "");
      const transPart = /^译文：/.test(raw) ? raw.split("\n\n批注：")[0] : "";
      const nextComment = transPart ? (note ? `${transPart}\n\n批注：${note}` : transPart) : note;
      if (note) { span.dataset.hasComment = "true"; span.dataset.commentText = note; span.title = note; }
      else { delete span.dataset.hasComment; delete span.dataset.commentText; span.removeAttribute("title"); }
      mark.comment = nextComment;
      hideMarkPopover();
      try {
        await api.updateAnnotation({ id: mark.id, key: mark.key, comment: nextComment });
        await refreshMarks();
        if (!state.closed) info.textContent = note ? `批注已更新：${note}` : "批注已清空";
      } catch (error) {
        if (!state.closed) notice(`更新批注失败：${error.message || error}`);
        await refreshMarks();
      }
    }
    async function deleteActiveMark() {
      if (!activeMarkContext?.mark || !api.deleteAnnotation) return;
      const { span, mark } = activeMarkContext;
      hideMarkPopover();
      // 乐观移除同一条批注覆盖的所有句子高亮，0ms 即时消色。
      for (const el of article.querySelectorAll(".uprs-highlighted")) {
        if (el.__uprsMarks?.some((m) => (mark.key && m.key === mark.key) || (mark.id && m.id === mark.id))) {
          el.classList.remove("uprs-highlighted");
          el.style.removeProperty("--uprs-mark-color");
          delete el.dataset.hasComment; delete el.dataset.commentText; el.removeAttribute("title");
          el.__uprsMarks = null;
        }
      }
      try {
        await api.deleteAnnotation({ id: mark.id, key: mark.key });
        await refreshMarks();
        if (!state.closed) info.textContent = "已删除高亮批注";
      } catch (error) {
        if (!state.closed) notice(`删除高亮失败：${error.message || error}`);
        await refreshMarks();
      }
    }
    function anchorPoints() {
      if(state.anchors)return state.anchors;
      if (!state.app || !state.data) return [];
      const viewer = state.app.pdfViewer;
      const container = viewer.container;
      if (!container) return [];
      const bounds = container.getBoundingClientRect();
      const textBounds = content.getBoundingClientRect();
      const points = [];
      const pageBounds=new Map();
      for (const block of state.data.paragraphs) {
        const pageView = viewer.getPageView(block.pageNumber - 1);
        const page = pageView?.div;
        const node = state.nodes.get(block.index);
        if (!page || !node) continue;
        if(!pageBounds.has(block.pageNumber))pageBounds.set(block.pageNumber,page.getBoundingClientRect());
        const rect = pageBounds.get(block.pageNumber);
        const text = node.getBoundingClientRect();
        points.push({ index: block.index, pdf: rect.top - bounds.top + container.scrollTop + block.box.top * rect.height,
          text: text.top - textBounds.top + content.scrollTop });
      }
      state.anchors=points;return points;
    }
    function sync(direction) {
      if (!state.syncEnabled || state.closed || state.mode !== "bilingual" || !state.data) return;
      const now = Date.now();
      if (direction === "pdf" && now < state.ignorePDF || direction === "text" && now < state.ignoreText) return;
      const container = state.app.pdfViewer.container;
      const anchors = anchorPoints();
      const from = direction === "pdf" ? "pdf" : "text";
      const to = direction === "pdf" ? "text" : "pdf";
      const cacheKey=direction+":"+(state.column || 0);
      let points=state.syncPoints.get(cacheKey);
      if(!points) {
        points=anchors;
        if (direction === "pdf") {
        const wanted = state.column || 0;
        const pagesWithColumn=new Set(state.data.paragraphs.filter(p=>p.column===wanted).map(p=>p.pageNumber));
        points = points.filter(point => {
          const block = state.data.paragraphs[point.index - 1];
          return block.column === undefined || block.column === 2 || block.column === wanted
            || !pagesWithColumn.has(block.pageNumber);
        });
        }
        points=points.slice().sort((a,b)=>a[from]-b[from]);state.syncPoints.set(cacheKey,points);
      }
      const position = (direction === "pdf" ? container.scrollTop : content.scrollTop) + 24;
      const value = interpolate(points, position, from, to,true);
      if (value === null) return;
      const at=lowerBound(points,position,from),next=points[Math.min(at,points.length-1)],prev=points[Math.max(0,at-1)];
      const nearest=Math.abs(prev[from]-position)<=Math.abs(next[from]-position)?prev:next;
      setActive(nearest?.index);
      if (direction === "text" && nearest) state.column = state.data.paragraphs[nearest.index - 1].column || 0;
      if (direction === "pdf") { state.ignoreText = now + 100; content.scrollTop = Math.max(0, value - 24); }
      else { state.ignorePDF = now + 100; container.scrollTop = Math.max(0, value - 24); }
    }
    function schedule(direction) {
      if(!state.syncEnabled || state.mode!=="bilingual")return;
      state.scrollingUntil=Date.now()+180;
      if(hoverTimer!==null){clearTimeout(hoverTimer);hoverTimer=null;}
      state.hoverToken++;clearPreview();
      state.direction = direction;
      if (state.frame !== null) return;
      state.frame = doc.defaultView.requestAnimationFrame(() => { state.frame = null; sync(state.direction); });
    }
    function listen(target, type, fn) {
      target.addEventListener(type, fn, { passive: true });
      state.cleanups.push(() => target.removeEventListener(type, fn));
    }
    function locate(index) {
      const block = state.data?.paragraphs.find(p => p.index === index);
      if (!block || !state.app) return;
      if(state.lastSentence?.block.id===block.id)return focusSentence(block,state.lastSentence.index,true);
      state.lastSentence=null;
      const viewport = state.app.pdfViewer.getPageView(block.pageNumber - 1)?.viewport;
      if (viewport?.convertToPdfPoint) {
        const [x, y] = viewport.convertToPdfPoint(block.box.left * viewport.width, block.box.top * viewport.height);
        const options = { pageNumber: block.pageNumber, destArray: [null, { name: "XYZ" }, x, y, null] };
        state.app.pdfViewer.scrollPageIntoView(api.cloneInto ? api.cloneInto(options, applicationWindows.get(state.app)) : options);
      } else {
        const options = { pageNumber: block.pageNumber };
        state.app.pdfViewer.scrollPageIntoView(api.cloneInto ? api.cloneInto(options, applicationWindows.get(state.app)) : options);
      }
      setActive(index);
    }
    async function run(targets = null) {
      if (!state.data) return;
      if (state.data.busy) { notice("这篇文献正在另一阅读窗口中翻译，请稍候"); return; }
      const targetBlocks = Array.isArray(targets) && targets.length ? targets : state.data.paragraphs;
      const isFull = targetBlocks === state.data.paragraphs;
      if (targetBlocks.every(p => p.translated) && state.data.saved) {
        status();
        if (isFull && api.autoSaveRecord?.() !== false) await saveRecord();
        return;
      }
      state.stop = false; notice("");
      const button = panel.querySelector('[data-action="translate"]');
      const pageButton = panel.querySelector('[data-action="translate-page"]');
      const stop = panel.querySelector('[data-action="stop"]');
      button.disabled = true; if (pageButton) pageButton.disabled = true; stop.hidden = false;
      try {
        await translateMissing(state.data, api, (done, total) => {
          render(true); info.textContent += ` · 本次 ${done}/${total}`;
        }, () => state.stop || state.closed, targetBlocks);
        if (!state.closed) { render(true); status(); if (state.stop) info.textContent += " · 已停止，可继续"; }
        if (!state.closed && isFull && api.autoSaveRecord?.() !== false) await saveRecord();
      } catch (error) { if (!state.closed) { render(true); notice(error.message || String(error)); } }
      finally {
        button.disabled = false; if (pageButton) pageButton.disabled = false; stop.hidden = true;
        if (state.closed) documents.delete(state.data.identity);
        else queueAlignment();
      }
    }
    function currentPageBlocks() {
      if (!state.data?.paragraphs?.length) return [];
      const currentPage = Number(state.app?.pdfViewer?.currentPageNumber) || 0;
      const visibleIndices = new Set(visibleBlocks().map((node) => Number(node.dataset.index)));
      const visible = state.data.paragraphs.filter((p) => visibleIndices.has(p.index) && !p.translated);
      if (visible.length) return visible;
      if (currentPage >= 1) {
        const onPage = state.data.paragraphs.filter((p) => p.pageNumber === currentPage && !p.translated);
        if (onPage.length) return onPage;
      }
      return state.data.paragraphs.filter((p) => !p.translated).slice(0, 8);
    }
    async function saveRecord() {
      if(!api.saveRecord)return;
      if(!state.data?.paragraphs.length)return;
      try {const result=await api.saveRecord(cachePayload(state.data));if(!state.closed)notice(result.reused?"条目下已有相同解析/译文存档":"已在文献条目下保存解析与译文存档；历史文件保留");}
      catch(error){if(!state.closed)notice(`本机解析与译文已保留，但条目存档失败：${error.message || String(error)}`);}
    }
    async function rematch() {
      if(!state.data || state.data.busy || state.marking){notice("请等待当前操作完成后再更新匹配");return;}
      state.data.busy=true;state.stop=false;const button=panel.querySelector('[data-action="rematch"]');button.disabled=true;
      try {
        if(api.saveRecord && state.data.paragraphs.length)await api.saveRecord(cachePayload(state.data));
        const history=api.readRecords ? await api.readRecords():[];
        const parsed=await parseDocument(state.app.pdfDocument,(page,total)=>{if(!state.closed)info.textContent=`更新匹配 ${page}/${total} 页…`;},()=>state.closed||state.stop,
          value=>api.cloneInto ? api.cloneInto(value,applicationWindows.get(state.app)):value, (await api.source().catch(() => null))?.meta || null);
        sentences.migrateTranslations(parsed.paragraphs,records.previous([state.data,...history.map(record=>record.data)]));
        if(state.closed||state.stop)return;
        const next={...cachePayload(state.data),...parsed,parserVersion:PARSER_VERSION,reusedParse:false,parserOutdated:false};
        await api.writeCache(next);Object.assign(state.data,next,{saved:true});state.pages.clear();state.positions.clear();state.images.clear();state.hydrate.clear();state.pendingSelection=[];state.lastSentence=null;
        render();applyOutline(false);void api.saveMarkdown?.(cachePayload(state.data))?.catch?.(()=>{});await saveRecord();
        const reused=parsed.paragraphs.filter(b=>b.translated).length;
        notice(`更新匹配完成：复用 ${reused}/${parsed.paragraphs.length} 段译文；未调用翻译接口。未匹配部分的历史存档保留。`);
      }catch(error){if(!state.closed)notice(`更新匹配未完成，旧译文保留：${error.message || String(error)}`);}
      finally {state.data.busy=false;button.disabled=false;if(state.closed)documents.delete(state.data.identity);else status();}
    }
    async function reviewLayout(auto = false) {
      if(!state.data || state.data.busy || state.marking) {if(!auto)notice("请等待当前翻译或对齐完成，再校验排版");return;}
      if(!api.configured() || !api.reviewLayout) {if(!auto)notice("请先配置全文翻译 AI 接口");return;}
      if(state.data.parserVersion!==PARSER_VERSION){if(!auto)notice("此解析来自旧版本，请先点击“更新匹配”重新识别正文与页脚，再进行 AI 排版校验；旧解析和译文仍保留。");return;}
      state.data.busy=true;state.stop=false;
      notice(auto ? "系统解析检测到结构异常，正在使用 AI 解析校验…" : "");
      const button=panel.querySelector('[data-action="review-layout"]');button.disabled=true;
      panel.querySelector('[data-action="stop"]').hidden=false;
      try {
        if(api.saveRecord)await api.saveRecord(cachePayload(state.data));
        const reviewed=await layoutTools.review(readingContent(state.data.paragraphs),api.reviewLayout,
          (done,total)=>{if(!state.closed)info.textContent=`AI 排版校验 ${done}/${total} 段…`;},()=>state.stop||state.closed);
        if(state.closed||state.stop)return;
        const paragraphs=reviewed.paragraphs;
        const payload={...cachePayload(state.data),paragraphs,layoutExcluded:reviewed.excluded,layoutReviewed:true};
        await api.writeCache(payload);
        state.data.paragraphs=paragraphs;state.data.layoutExcluded=reviewed.excluded;state.data.layoutReviewed=true;state.data.saved=true;
        state.positions.clear();state.alignmentQueue.clear();state.alignmentFailed.clear();state.lastSentence=null;state.pendingSelection=[];
        render();applyOutline(false);void api.saveMarkdown?.(cachePayload(state.data))?.catch?.(()=>{});notice("AI 内容排版已保存：按完整段落组织，非正文已分离，原文坐标与旧存档保留；现有译文仅在完整匹配时复用。");
      } catch(error) {if(!state.closed)notice(error.message || String(error));}
      finally {state.data.busy=false;button.disabled=false;panel.querySelector('[data-action="stop"]').hidden=true;if(state.closed)documents.delete(state.data.identity);else {status();queueAlignment();}}
    }
    const handleAction=event=>{
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.mode) {
        const oldMode = state.mode;
        const index = state.active || Number([...article.querySelectorAll("[data-index]")]
          .find(node => node.getBoundingClientRect().bottom > content.getBoundingClientRect().top + 24)?.dataset.index);
        state.mode = button.dataset.mode; layout(); render();
        if(state.mode==="original" && state.lastSentence)focusSentence(state.lastSentence.block,state.lastSentence.index,true);
        else queueAlignment();
        if (state.mode === "bilingual") {
          if (state.syncEnabled && ["reflow", "translation"].includes(oldMode) && index) locate(index);
          doc.defaultView.requestAnimationFrame(() => sync("pdf"));
        } else if (state.mode !== "original" && index) article.querySelector(`[data-index="${index}"]`)?.scrollIntoView({ block: "start" });
      } else if (button.dataset.action === "close") api.close();
      else if (button.dataset.action === "stop") state.stop = true;
      else if (button.dataset.action === "translate") run();
      else if (button.dataset.action === "translate-page") {
        const list = currentPageBlocks();
        if (!list.length) notice("当前页及可见段落均已翻译");
        else run(list);
      }
      else if (button.dataset.action === "export-record") {
        const more = button.closest("details");
        if (more) more.open = false;
        saveRecord();
      }
      else if (button.dataset.action === "review-layout") {
        const more = button.closest("details");
        if (more) more.open = false;
        reviewLayout(false);
      }
      else if(button.dataset.action==="sync") {
        state.syncEnabled=!state.syncEnabled;button.textContent=`滚动同步：${state.syncEnabled?"开":"关"}`;button.setAttribute("aria-pressed",String(state.syncEnabled));layout();
      }
      else if(button.dataset.action==="theme") {
        const next = THEME_ORDER[(THEME_ORDER.indexOf(state.theme) + 1) % THEME_ORDER.length];
        applyTheme(next);
        try { api.setTheme?.(next); } catch (_) {}
      }
      else if(button.dataset.action==="ask-ai") {
        const selText = String(getSelection()?.toString() || "").trim()
          || state.selected.map(({ block, index }) => block.sentences?.[index]?.source || "").filter(Boolean).join(" ");
        const pageNum = state.selected[0]?.block?.pageNumber || state.pendingSelection[0]?.block?.pageNumber || 1;
        if (selText && typeof api.askSelection === "function") {
          selectionBar.hidden = true;
          api.askSelection({ text: selText, pageNumber: pageNum });
        }
      }
      else if(button.dataset.action==="copy-selection") {
        const selText = String(getSelection()?.toString() || "").trim()
          || state.selected.map(({ block, index }) => block.sentences?.[index]?.source || "").filter(Boolean).join(" ");
        if (selText) {
          if (typeof api.copyText === "function") api.copyText(selText);
          else try { doc.defaultView?.navigator?.clipboard?.writeText?.(selText); } catch (_) {}
          info.textContent = "已复制所选文字";
          selectionBar.hidden = true;
        }
      }
      else if(button.dataset.action==="outline") api.openOutline?.();
      else if(button.dataset.action==="rematch") {
        const more = button.closest("details");
        if (more) more.open = false;
        rematch();
      }
      else if(button.dataset.action?.startsWith("tool-")) {
        const type=button.dataset.action.slice(5);state.annotationTool=state.annotationTool===type ? null:type;
        for(const toolButton of panel.querySelectorAll('[data-action^="tool-"]')) {
          const active=toolButton.dataset.action===`tool-${state.annotationTool}`;toolButton.classList.toggle("active",active);toolButton.setAttribute("aria-pressed",String(active));
        }
      }
      else if (button.dataset.action === "pick-color") {
        const picked = String(button.dataset.color || "").toLowerCase();
        if (/^#[0-9a-f]{6}$/.test(picked)) {
          selectedMarkColor = picked;
          for (const sw of selectionBar.querySelectorAll(".uprs-swatch")) sw.classList.toggle("active", sw === button);
          if (state.selected.length || state.pendingSelection.length) annotate("highlight", selectedMarkColor);
        }
      }
      else if (button.dataset.action === "mark-recolor") {
        const picked = String(button.dataset.color || "").toLowerCase();
        if (/^#[0-9a-f]{6}$/.test(picked)) void recolorActiveMark(picked);
      }
      else if (button.dataset.action === "mark-save") void saveActiveMarkComment();
      else if (button.dataset.action === "mark-delete") void deleteActiveMark();
      else if (button.dataset.action === "mark-locate") {
        if (activeMarkContext?.block) {
          const { block, sentenceIndex } = activeMarkContext;
          hideMarkPopover();
          focusSentence(block, sentenceIndex, true);
        }
      }
      else if (button.dataset.action === "locate") locate(Number(button.dataset.index));
      else if (button.dataset.action === "align") {
        const more = button.closest("details");
        if (more) more.open = false;
        state.allowAlignment=true;state.alignmentFailed.clear();queueAlignment();state.allowAlignment=false;
      }
      else if (button.dataset.action === "translate-block") {
        const block = state.data?.paragraphs[Number(button.closest(".uprs-block").dataset.index) - 1];
        if (block) editBlocks([block], false);
      } else if (["underline", "highlight"].includes(button.dataset.action)) annotate(button.dataset.action, button.dataset.action === "highlight" ? selectedMarkColor : undefined);
      else if(button.dataset.action==="comment") {
        if(!selectionBar.querySelector("[data-comment]").value.trim())notice("请先输入批注内容");else annotate("highlight", selectedMarkColor);
      }
      else if (["smaller", "larger"].includes(button.dataset.action)) {
        state.fontSize = clamp(state.fontSize + (button.dataset.action === "larger" ? 1 : -1), 14, 28);
        panel.style.setProperty("--uprs-font-size", `${state.fontSize}px`);
        if(readingDoc!==doc)readingDoc.documentElement.style.setProperty("--uprs-font-size",`${state.fontSize}px`);
      }
    };
    panel.addEventListener("click",handleAction);if(readingDoc!==doc)article.addEventListener("click",handleAction);
    selectionBar.addEventListener("mousedown", event => {if(event.target.closest("button")){selectionChanged();event.preventDefault();}});
    selectionBar.querySelector("[data-comment]")?.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        if (selectionBar.querySelector("[data-comment]").value.trim()) annotate("highlight", selectedMarkColor);
      } else if (event.key === "Escape") {
        selectionBar.hidden = true;
      }
    });
    markPopover?.querySelector("[data-mark-comment]")?.addEventListener("keydown", event => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        void saveActiveMarkComment();
      } else if (event.key === "Escape") {
        hideMarkPopover();
      }
    });
    function positionFloatingBar(bar, target) {
      if (!bar || !target || !panel.isConnected) return;
      try {
        const rect = target.getBoundingClientRect?.();
        const panelRect = panel.getBoundingClientRect?.();
        if (!rect || !panelRect || (!rect.width && !rect.height) || !panelRect.width) return;
        const frameRect = readingFrame ? readingFrame.getBoundingClientRect?.() : null;
        const ox = frameRect ? frameRect.left - panelRect.left : -panelRect.left;
        const oy = frameRect ? frameRect.top - panelRect.top : -panelRect.top;
        const barW = Math.min(340, Math.max(260, bar.offsetWidth || 300));
        const barH = Math.max(70, bar.offsetHeight || 82);
        let left = ox + rect.left + rect.width / 2 - barW / 2;
        let top = oy + rect.top - barH - 8;
        if (top < 46) top = oy + rect.bottom + 8;
        left = clamp(left, 10, Math.max(10, panelRect.width - barW - 10));
        top = clamp(top, 46, Math.max(46, panelRect.height - barH - 10));
        bar.style.left = `${Math.round(left)}px`;
        bar.style.top = `${Math.round(top)}px`;
        bar.style.right = "auto";
      } catch (_) {}
    }
    function positionSelectionBar(range) { positionFloatingBar(selectionBar, range); }
    function selectionChanged() {
      if (state.marking || state.closed || pointerSelecting) return;
      const selected = getSelection();
      if(selectionBar.contains(doc.activeElement) && selected?.isCollapsed)return;
      state.selected = [];
      state.pendingSelection=[];
      let activeRange = null;
      if (selected && !selected.isCollapsed && selected.rangeCount) {
        const range = selected.getRangeAt(0);
        activeRange = range;
        const seen = new Set();
        for (const span of article.querySelectorAll("[data-sentence]")) {
          if (!range.intersectsNode(span)) continue;
          const candidate = readingDoc.createRange(); candidate.selectNodeContents(span);
          if (range.compareBoundaryPoints(3, candidate) >= 0 || range.compareBoundaryPoints(1, candidate) <= 0) continue;
          let block = state.data.paragraphs[Number(span.closest(".uprs-block").dataset.index) - 1];
          if (span.closest(".uprs-original") || !block.translated) block = originalBlock(block);
          const index = Number(span.dataset.sentence), key = `${block.index}:${index}`;
          if (!seen.has(key)) { state.selected.push({ block, index }); seen.add(key); }
        }
        for(const host of article.querySelectorAll(".uprs-original,.uprs-translation")) {
          if(host.querySelector("[data-sentence]") || !range.intersectsNode(host))continue;
          const check=readingDoc.createRange();check.selectNodeContents(host);
          if(range.compareBoundaryPoints(3,check)>=0 || range.compareBoundaryPoints(1,check)<=0)continue;
          const block=state.data.paragraphs[Number(host.closest(".uprs-block").dataset.index)-1];
          if(!block.translated)continue;
          const offset=(container,offset)=>{const prefix=readingDoc.createRange();prefix.selectNodeContents(host);prefix.setEnd(container,offset);return prefix.toString().length;};
          const original=host.classList.contains("uprs-original"),base=original ? Number(host.dataset.start || 0):0;
          state.pendingSelection.push({block,original,start:base+(host.contains(range.startContainer)?offset(range.startContainer,range.startOffset):0),end:base+(host.contains(range.endContainer)?offset(range.endContainer,range.endOffset):host.textContent.length)});
        }
      }
      selectionBar.hidden = !state.selected.length && !state.pendingSelection.length;
      if (!selectionBar.hidden) {
        hideMarkPopover();
        const meta = selectionBar.querySelector(".uprs-sel-meta");
        if (meta) meta.textContent = state.pendingSelection.length ? "自动对齐所选文字后同步两侧" : `点颜色直接高亮 · 对应 ${state.selected.length} 句`;
        positionSelectionBar(activeRange);
      }
      if(selected?.isCollapsed && state.needsHydration) {state.needsHydration=false;deferReadingWork();}
    }
    readingDoc.addEventListener("selectionchange", selectionChanged);
    state.cleanups.push(() => readingDoc.removeEventListener("selectionchange", selectionChanged));
    listen(article, "mousedown", () => { pointerSelecting = true; selectionBar.hidden = true; hideMarkPopover(); });
    const finishPointerSelect = () => {
      const wasDragging = pointerSelecting;
      pointerSelecting = false;
      selectionChanged();
      if (!wasDragging) return;
      const tool = state.annotationTool ? { type: state.annotationTool } : null;
      if (["underline", "highlight"].includes(tool?.type) && (state.selected.length || state.pendingSelection.length)) annotate(tool.type, tool.color);
    };
    listen(article, "mouseup", () => {
      pointerSelecting = false;
      selectionChanged();
      const tool = state.annotationTool ? { type: state.annotationTool } : null;
      if (["underline", "highlight"].includes(tool?.type) && (state.selected.length || state.pendingSelection.length)) annotate(tool.type, tool.color);
    });
    if (readingDoc !== doc) listen(doc, "mouseup", finishPointerSelect);
    listen(doc, "mousedown", (event) => {
      if (markPopover && !markPopover.hidden && !markPopover.contains(event.target)) hideMarkPopover();
    });
    listen(article,"keyup",selectionChanged);
    article.addEventListener("click", event => {
      if(state.annotationTool)return;
      if (!getSelection()?.isCollapsed) return;
      const span = event.target.closest("[data-sentence]");
      if (span) {
        if (span.classList.contains("uprs-highlighted") && span.__uprsMarks?.length && (api.updateAnnotation || api.deleteAnnotation)) {
          showMarkPopover(span);
          if (span.dataset.commentText) info.textContent = `批注：${span.dataset.commentText}`;
          return;
        }
        hideMarkPopover();
        if (span.dataset.commentText) info.textContent = `批注：${span.dataset.commentText}`;
        if (state.mode !== "bilingual") return;
        const block = state.data.paragraphs[Number(span.closest(".uprs-block").dataset.index) - 1];
        const targetBlock = span.closest(".uprs-original") || !block.translated ? originalBlock(block) : block;
        focusSentence(targetBlock, Number(span.dataset.sentence), true);
      } else {
        hideMarkPopover();
      }
    });
    article.addEventListener("mouseover", event => {
      if(state.mode!=="bilingual")return;
      const span = event.target.closest("[data-sentence]");
      if (span && !span.contains(event.relatedTarget) && Date.now()>=(state.scrollingUntil || 0)) {
        if(hoverTimer!==null)clearTimeout(hoverTimer);
        hoverTimer=setTimeout(()=>{
          hoverTimer=null;
          if(!state.closed){
            const block = state.data.paragraphs[Number(span.closest(".uprs-block").dataset.index) - 1];
            const targetBlock = span.closest(".uprs-original") || !block.translated ? originalBlock(block) : block;
            focusSentence(targetBlock, Number(span.dataset.sentence));
          }
        },180);
      }
    });
    article.addEventListener("mouseout", event => {
      const span = event.target.closest("[data-sentence]");
      if (span && !span.contains(event.relatedTarget)) { if(hoverTimer!==null)clearTimeout(hoverTimer);hoverTimer=null;state.hoverToken++; clearPreview(); }
    });
    const divider = panel.querySelector(".uprs-divider");
    function setSplit(value) {
      invalidateAnchors();
      state.split = clamp(value, 30, 70);
      doc.body.style.setProperty("--uprs-left-width", `${state.split}%`);
      doc.body.style.setProperty("--uprs-right-width", `calc((100% - var(--uprs-side,0px) - var(--uprs-assistant,0px)) * ${1 - state.split / 100})`);
      divider.setAttribute("aria-valuenow", String(Math.round(state.split)));
    }
    divider.setAttribute("aria-valuemin", "30"); divider.setAttribute("aria-valuemax", "70");
    divider.addEventListener("pointerdown", event => {
      divider.setPointerCapture(event.pointerId); state.dragging = true; event.preventDefault();
    });
    divider.addEventListener("pointermove", event => {
      if (!state.dragging) return;
      const rect = panel.getBoundingClientRect();
      setSplit((event.clientX - rect.left) / rect.width * 100);
    });
    divider.addEventListener("pointerup", () => { state.dragging = false; });
    divider.addEventListener("lostpointercapture", () => { state.dragging = false; });
    divider.addEventListener("keydown", event => {
      if (["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); setSplit(state.split + (event.key === "ArrowLeft" ? -2 : 2)); }
    });
    setSplit(50);
    state.destroy = () => {
      if(state.closed)return;
      state.closed = true; state.stop = true;
      if(deferred!==null)clearTimeout(deferred);if(hoverTimer!==null)clearTimeout(hoverTimer);viewportObserver?.disconnect();
      if (state.frame !== null) doc.defaultView.cancelAnimationFrame(state.frame);
      for (const cleanup of state.cleanups) cleanup();
      state.hoverToken++; clearPreview(); closeLightbox();
      panel.remove(); doc.body.classList.remove("universal-plugin-study-open"); delete doc.body.dataset.universalStudyMode;
      doc.body.style.removeProperty("--uprs-top");
      doc.body.style.removeProperty("--uprs-left-width");
      doc.body.style.removeProperty("--uprs-right-width");
      if (!doc.querySelector("#universal-plugin-reader-translate-panel")) {
        try { doc.getElementById("universal-plugin-reader-translate-style")?.remove(); } catch (_) {}
      }
      if (state.data && !state.data.busy) documents.delete(state.data.identity);
    };
    state.initializePromise = (async () => {
      try {
        for (let i = 0; i < 80 && !state.closed; i++) {
          state.app = pdfApplication(reader, doc);
          if (state.app) break;
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        if (state.closed) return;
        if (!state.app) throw new Error("PDF 解析器尚未就绪，请关闭本面板后重试");
        state.data = await loadDocument(state.app, api, (page, total) => {
          if (!state.closed) info.textContent = `正在解析全文 ${page}/${total} 页…`;
        }, () => state.closed);
        if (state.closed) return;
        applyTheme(state.theme);
        render();
        // 解析完成后自动在条目下维护唯一一份干净 Markdown（不阻塞阅读）；仅在 PDF 无自带目录时静默补充目录。
        if (!state.data.reusedParse) void api.saveMarkdown?.(cachePayload(state.data))?.catch?.(() => {});
        applyOutline(false);
        if(state.data.parserOutdated)notice("已直接读取以前保存的解析；如需采用新版排版规则，请点击“更多 → 更新匹配”，打开不会自动重新解析。");
        if (api.observeAnnotations) state.cleanups.push(api.observeAnnotations(refreshMarks));
        const container = state.app.pdfViewer.container;
        listen(container, "scroll", () => schedule("pdf"));
        listen(content, "scroll", () => schedule("text"));
        listen(content,"scroll",()=>{state.scrollingUntil=Date.now()+180;if(!article.classList.contains("uprs-scrolling"))article.classList.add("uprs-scrolling");deferReadingWork();});
        // 用户新输入立即接管，程序触发的 scroll 不反向驱动，避免往返振荡。
        for (const type of ["wheel", "pointerdown", "touchstart", "keydown"]) {
          listen(content, type, () => { state.ignoreText = 0; state.ignorePDF = Date.now() + 180; });
          listen(container, type, event => {
            state.ignorePDF = 0; state.ignoreText = Date.now() + 180;
            if (type === "pointerdown") {
              const page = event.target.closest?.(".page");
              if (page) {
                const bounds = page.getBoundingClientRect();
                state.column = event.clientX > bounds.left + bounds.width / 2 ? 1 : 0;
                schedule("pdf");
              }
            }
          });
        }
        if (doc.defaultView.ResizeObserver) {
          const resize = new doc.defaultView.ResizeObserver(() => { layout(); schedule(state.direction); });
          resize.observe(content); resize.observe(container);
          const articleResize=new doc.defaultView.ResizeObserver(invalidateAnchors);articleResize.observe(article);
          state.cleanups.push(() => {resize.disconnect();articleResize.disconnect();});
        }
        listen(doc.defaultView,"resize",()=>{invalidateAnchors();schedule(state.direction);});
        const eventBus=state.app.eventBus;
        if(eventBus?.on && eventBus?.off) {
          const changed=()=>{invalidateAnchors();schedule(state.direction);};
          for(const name of ["scalechanging","rotationchanging","pagesinit"]) {eventBus.on(name,changed);state.cleanups.push(()=>eventBus.off(name,changed));}
        }
        sync("pdf");
        queueAlignment();
        const issues = parseQualityIssues(state.data.paragraphs, (await api.source().catch(() => null))?.meta || { title: state.data.title });
        if (issues.length && state.data.parserVersion === PARSER_VERSION && !state.data.layoutReviewed) {
          const allowAuto = api.autoReviewLayout === undefined ? true : Boolean(api.autoReviewLayout());
          if (allowAuto && api.configured?.() && api.reviewLayout) await reviewLayout(true);
          else if (!state.closed) notice(`系统解析检测到可能的结构问题（${issues.join("、")}）；可点击“更多 → AI 解析校验”修正。`);
        }
      } catch (error) { if (!state.closed) { info.textContent = "解析未完成"; notice(error.message || String(error)); } }
    })();
    layout();
    }
    state.destroy=()=>{state.closed=true;state.stop=true;if(frameTimer!==null)clearTimeout(frameTimer);frameResolve();panel.remove();};
    state.ready=(async()=>{
      try{await frameReady;if(state.closed)return;initialize();await state.initializePromise;}
      catch(error){if(!state.closed){const notice=panel.querySelector('.uprs-notice');notice.textContent=error.message || String(error);notice.hidden=false;}}
    })();
    return state;
  }
  return { PARSER_VERSION, create, pageBlocks, textItems, parseDocument, pdfApplication, loadDocument,
    cacheValid, cachePayload, translateMissing, interpolate, sentences, renderAsset, canvasPNG, readingContent, parseQualityIssues, records };
})();
if (typeof module !== "undefined") module.exports = ReaderStudy;
