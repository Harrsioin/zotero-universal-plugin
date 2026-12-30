(function () {
  "use strict";

  const COLOR_NAMES = new Map([
    ["#FFD400", "黄色"],
    ["#FF6666", "红色"],
    ["#5FB236", "绿色"],
    ["#2EA8E5", "蓝色"],
    ["#A28AE5", "紫色"],
    ["#E56EEE", "洋红"],
    ["#F19837", "橙色"],
    ["#AAAAAA", "灰色"]
  ]);
  const TYPE_NAMES = new Map([
    ["highlight", "高亮批注"],
    ["underline", "下划线批注"],
    ["note", "便签批注"],
    ["image", "图片批注"],
    ["ink", "手写批注"]
  ]);
  const UNTAGGED = "__UNTAGGED__";

  let payload = null;
  let overview = null;
  let selectedTag = "";
  let selectedColor = "";
  let selectedType = "";
  let searchQuery = "";
  let recursive = false;
  let customColorNames = null;

  function element(name, className = "", text = "") {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function colorName(color) {
    const upper = String(color || "").toUpperCase();
    return customColorNames?.get(upper) || COLOR_NAMES.get(upper) || COLOR_NAMES.get(color) || color;
  }

  function setSwatchColor(node, color) {
    node.style.setProperty("--annotation-color", color);
  }

  function currentRecords() {
    const q = searchQuery.toLowerCase();
    return (overview.annotations || []).filter((annotation) => (
      (!selectedTag || (
        selectedTag === UNTAGGED
          ? !(annotation.tags || []).length
          : annotation.tags?.includes(selectedTag)
      ))
      && (!selectedColor || annotation.color === selectedColor)
      && (!selectedType || annotation.type === selectedType)
      && (!q || `${annotation.title || ""} ${annotation.text || ""} ${annotation.comment || ""} ${(annotation.tags || []).join(" ")}`.toLowerCase().includes(q))
    ));
  }

  function buildMarkdown(records) {
    const lines = [`# 批注总览 — ${overview.collectionName || "未命名文件夹"}`, ""];
    const byColor = new Map();
    for (const item of records) {
      if (!byColor.has(item.color)) byColor.set(item.color, []);
      byColor.get(item.color).push(item);
    }
    for (const [color, list] of byColor) {
      lines.push(`## ${colorName(color)}（${list.length}）`, "");
      for (const ann of list) {
        const typeLabel = TYPE_NAMES.get(ann.type) || ann.type || "批注";
        const loc = ann.pageLabel ? `p.${ann.pageLabel}` : "";
        const tagStr = (ann.tags || []).length ? ` · 标签：${ann.tags.join(", ")}` : "";
        lines.push(`- **${ann.title}**${loc ? ` (${loc})` : ""} [${typeLabel}]${tagStr}`);
        if (ann.text) lines.push(`  > ${ann.text.replace(/\r?\n/g, "\n  > ")}`);
        if (ann.comment && payload?.showComments !== false) lines.push(`  - 评论：${ann.comment.replace(/\r?\n/g, " ")}`);
      }
      lines.push("");
    }
    return lines.join("\n").trim() + "\n";
  }

  function createFilterButton({ label, count, active, colors = [], onClick }) {
    const button = element("button", `filter-button${active ? " active" : ""}`);
    button.type = "button";
    const dots = element("span", "filter-dots");
    for (const color of colors.slice(0, 4)) {
      const dot = element("span", "filter-dot");
      setSwatchColor(dot, color);
      dots.appendChild(dot);
    }
    if (colors.length) button.appendChild(dots);
    button.appendChild(element("span", "filter-label", label));
    button.appendChild(element("span", "filter-count", String(count)));
    button.addEventListener("click", onClick);
    return button;
  }

  function renderTagFilters() {
    const container = document.getElementById("tag-filters");
    container.replaceChildren();
    container.appendChild(createFilterButton({
      label: "全部标签",
      count: overview.facets.annotationCount,
      active: !selectedTag,
      onClick: () => {
        selectedTag = "";
        render();
      }
    }));
    for (const tag of overview.facets.tags || []) {
      container.appendChild(createFilterButton({
        label: tag.name,
        count: tag.count,
        colors: tag.colors || [],
        active: selectedTag === tag.name,
        onClick: () => {
          selectedTag = selectedTag === tag.name ? "" : tag.name;
          render();
        }
      }));
    }
    if (overview.facets.untaggedCount) {
      container.appendChild(createFilterButton({
        label: "无标签",
        count: overview.facets.untaggedCount,
        colors: ["#AAAAAA"],
        active: selectedTag === UNTAGGED,
        onClick: () => {
          selectedTag = selectedTag === UNTAGGED ? "" : UNTAGGED;
          render();
        }
      }));
    }
  }

  function createColorChip(label, count, color, active, onClick) {
    const button = element("button", `color-chip${active ? " active" : ""}`);
    button.type = "button";
    if (color) {
      const swatch = element("span", "color-swatch");
      setSwatchColor(swatch, color);
      button.appendChild(swatch);
    }
    button.appendChild(element("span", "color-name", label));
    button.appendChild(element("span", "color-count", String(count)));
    button.addEventListener("click", onClick);
    return button;
  }

  function renderColorFilters() {
    const container = document.getElementById("color-filters");
    container.replaceChildren();
    container.appendChild(createColorChip(
      "全部颜色",
      overview.facets.annotationCount,
      "",
      !selectedColor,
      () => {
        selectedColor = "";
        render();
      }
    ));
    for (const entry of overview.facets.colors || []) {
      container.appendChild(createColorChip(
        colorName(entry.color),
        entry.count,
        entry.color,
        selectedColor === entry.color,
        () => {
          selectedColor = selectedColor === entry.color ? "" : entry.color;
          render();
        }
      ));
    }
  }

  function createAnnotationCard(annotation) {
    const card = element("article", "annotation-card");
    setSwatchColor(card, annotation.color);

    const metadata = element("div", "annotation-metadata");
    metadata.appendChild(element("div", "paper-title", annotation.title));
    const location = element("div", "annotation-location");
    if (annotation.type && annotation.type !== "highlight") {
      location.appendChild(element("span", "annotation-type-badge", TYPE_NAMES.get(annotation.type) || annotation.type));
    }
    location.appendChild(document.createTextNode(annotation.pageLabel ? `第 ${annotation.pageLabel} 页` : "页码未标注"));
    metadata.appendChild(location);
    card.appendChild(metadata);

    const text = annotation.text || TYPE_NAMES.get(annotation.type) || "批注";
    const annotationBlock = element("div", "annotation-body");
    annotationBlock.appendChild(element("span", "content-label", "批注"));
    annotationBlock.appendChild(element("div", "annotation-text", text));
    card.appendChild(annotationBlock);

    if (payload?.showComments !== false) {
      const comment = element("div", `annotation-comment${annotation.comment ? "" : " empty"}`);
      comment.appendChild(element("span", "content-label", "评论"));
      comment.appendChild(element(
        "div",
        "comment-text",
        annotation.comment || "无评论"
      ));
      card.appendChild(comment);
    }

    const footer = element("div", "annotation-footer");
    const tags = element("div", "annotation-tags");
    for (const tag of annotation.tags || []) {
      tags.appendChild(element("span", "annotation-tag", tag));
    }
    if (!(annotation.tags || []).length) {
      tags.appendChild(element("span", "annotation-tag muted", "无标签"));
    }
    footer.appendChild(tags);

    const openButton = element("button", "open-annotation-button", "在 PDF 中打开");
    openButton.type = "button";
    openButton.addEventListener("click", async () => {
      if (typeof payload.openAnnotation !== "function") return;
      openButton.disabled = true;
      try {
        await Promise.resolve(payload.openAnnotation(annotation.attachmentID, annotation.key));
      } finally {
        openButton.disabled = false;
      }
    });
    footer.appendChild(openButton);
    card.appendChild(footer);
    return card;
  }

  function renderContent() {
    const content = document.getElementById("annotation-content");
    content.replaceChildren();
    const records = currentRecords();
    document.getElementById("overview-stats").textContent = [
      `${overview.facets.documentCount} 篇文献`,
      `${overview.facets.annotationCount} 条批注`,
      `当前显示 ${records.length} 条`
    ].join(" · ");
    if (!records.length) {
      content.appendChild(element(
        "div",
        "empty-state",
        overview.facets.annotationCount
          ? "没有符合当前标签和颜色筛选的批注。"
          : "这个文件夹中的文献暂时没有批注。"
      ));
      return;
    }

    const groups = new Map();
    for (const annotation of records) {
      if (!groups.has(annotation.color)) groups.set(annotation.color, []);
      groups.get(annotation.color).push(annotation);
    }
    const orderedColors = (overview.facets.colors || []).map((entry) => entry.color);
    for (const color of groups.keys()) {
      if (!orderedColors.includes(color)) orderedColors.push(color);
    }
    for (const color of orderedColors) {
      const annotations = groups.get(color);
      if (!annotations?.length) continue;
      const section = element("section", "annotation-group");
      const heading = element("div", "group-heading");
      const swatch = element("span", "group-swatch");
      setSwatchColor(swatch, color);
      heading.appendChild(swatch);
      heading.appendChild(element("h2", "group-title", colorName(color)));
      heading.appendChild(element("span", "group-count", `${annotations.length} 条`));
      section.appendChild(heading);
      const cards = element("div", "annotation-cards");
      for (const annotation of annotations) cards.appendChild(createAnnotationCard(annotation));
      section.appendChild(cards);
      content.appendChild(section);
    }
  }

  function render() {
    renderTagFilters();
    renderColorFilters();
    renderContent();
  }

  async function refresh() {
    const button = document.getElementById("refresh-button");
    if (typeof payload.reload !== "function") return;
    button.disabled = true;
    try {
      overview = await Promise.resolve(payload.reload({ recursive }));
      if (selectedTag && selectedTag !== UNTAGGED && !(overview.facets?.tags || []).some((t) => t.name === selectedTag)) {
        selectedTag = "";
      }
      if (selectedColor && !(overview.facets?.colors || []).some((c) => c.color === selectedColor)) {
        selectedColor = "";
      }
      render();
    } finally {
      button.disabled = false;
    }
  }

  function initialize() {
    payload = window.arguments?.[0] || null;
    overview = payload?.data || null;
    if (!overview) {
      document.body.replaceChildren(element("div", "empty-state", "无法读取批注数据。"));
      return;
    }
    if (payload?.colorNames) {
      customColorNames = new Map();
      const entries = payload.colorNames instanceof Map ? payload.colorNames.entries() : Object.entries(payload.colorNames);
      for (const [hex, name] of entries) {
        if (hex && name) customColorNames.set(String(hex).toUpperCase(), String(name));
      }
    }
    document.title = `批注总览 — ${overview.collectionName}`;
    document.getElementById("collection-title").textContent = overview.collectionName;
    document.getElementById("refresh-button").addEventListener("click", refresh);
    const searchInput = document.getElementById("search-input");
    if (searchInput) {
      searchInput.addEventListener("input", (event) => {
        searchQuery = String(event.target.value || "").trim();
        renderContent();
      });
    }
    const typeFilter = document.getElementById("type-filter");
    if (typeFilter) {
      typeFilter.addEventListener("change", (event) => {
        selectedType = String(event.target.value || "");
        renderContent();
      });
    }
    const recursiveToggle = document.getElementById("recursive-toggle");
    if (recursiveToggle) {
      recursiveToggle.addEventListener("change", () => {
        recursive = Boolean(recursiveToggle.checked);
        void refresh();
      });
    }
    const exportButton = document.getElementById("export-markdown-button");
    if (exportButton) {
      exportButton.addEventListener("click", async () => {
        const records = currentRecords();
        if (!records.length) return;
        const markdown = buildMarkdown(records);
        let copied = false;
        if (typeof payload?.copyText === "function") {
          copied = Boolean(await Promise.resolve(payload.copyText(markdown)));
        } else if (navigator.clipboard?.writeText) {
          try { await navigator.clipboard.writeText(markdown); copied = true; } catch (_) {}
        }
        const prev = exportButton.textContent;
        exportButton.textContent = copied ? `已复制 ${records.length} 条` : "复制失败";
        window.setTimeout(() => { exportButton.textContent = prev; }, 1800);
      });
    }
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") window.close();
    });
    render();
  }

  window.addEventListener("DOMContentLoaded", initialize, { once: true });
}());
