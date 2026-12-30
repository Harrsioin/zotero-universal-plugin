(function () {
  "use strict";
  let payload = null;
  const $ = (id) => document.getElementById(id);
  const sceneOrder = ["条目", "文件夹", "回收站", "标签", "工具", "阅读器批注"];
  let catalog = [];
  let activeScene = "all";
  let search = "";
  let sourceFilter = "all";

  function createElement(name, className, text) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function isPlugin(entry) {
    return entry.sourceKind === "plugin" || entry.sourceKind === "unknown";
  }

  function matches(entry) {
    if (activeScene !== "all" && entry.scene !== activeScene) return false;
    if (sourceFilter === "default" && entry.sourceKind !== "default") return false;
    if (sourceFilter === "plugin" && !isPlugin(entry)) return false;
    if (sourceFilter === "own" && entry.sourceKind !== "own") return false;
    if (!search) return true;
    return `${entry.label} ${entry.source} ${entry.scene}`.toLowerCase().includes(search);
  }

  function renderScenes() {
    const host = $("context-menu-scenes");
    host.replaceChildren();
    const scenes = [{ id: "all", label: "全部场景" }, ...sceneOrder.map((label) => ({ id: label, label }))];
    for (const scene of scenes) {
      const count = scene.id === "all" ? catalog.length : catalog.filter((entry) => entry.scene === scene.id).length;
      const button = createElement("button", `context-menu-scene${activeScene === scene.id ? " active" : ""}`);
      button.type = "button";
      button.append(createElement("span", "", scene.label), createElement("span", "context-menu-count", String(count)));
      button.addEventListener("click", () => {
        activeScene = scene.id;
        renderScenes();
        renderList();
      });
      host.append(button);
    }
  }

  function sourceBadge(entry) {
    const kind = entry.sourceKind === "default" ? "default" : entry.sourceKind === "own" ? "own" : "plugin";
    const badge = createElement("span", `context-menu-badge ${kind}`, entry.source);
    badge.title = kind === "default" ? "Zotero 原生默认功能" : kind === "own" ? "来自万能插件" : "来自第三方插件";
    return badge;
  }

  function updateSummary() {
    const entries = catalog.filter(matches);
    const shown = entries.filter((entry) => entry.visible !== false).length;
    $("context-menu-summary").textContent = `${entries.length} 项功能 · 显示 ${shown} 项 · 隐藏 ${entries.length - shown} 项`;
  }

  function renderList() {
    const host = $("context-menu-list");
    host.replaceChildren();
    const entries = catalog.filter(matches);
    $("context-menu-title").textContent = activeScene === "all" ? "全部场景" : activeScene;
    updateSummary();
    $("context-menu-scene-all").disabled = activeScene === "all";
    $("context-menu-empty").hidden = entries.length > 0;
    for (const entry of entries) {
      const row = createElement("label", "context-menu-row");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = entry.visible !== false;
      checkbox.disabled = Boolean(entry.protected);
      checkbox.setAttribute("aria-label", entry.label);
      checkbox.addEventListener("change", () => {
        const result = payload?.setVisible?.(entry.key, checkbox.checked);
        if (result === false) checkbox.checked = true;
        else entry.visible = checkbox.checked;
        $("context-menu-status").textContent = checkbox.checked ? `已显示：${entry.label}` : `已隐藏：${entry.label}`;
        updateSummary();
      });
      const text = createElement("span", "context-menu-row-text");
      const name = createElement("span", "context-menu-name", entry.label);
      name.title = entry.id ? `ID：${entry.id}` : entry.label;
      text.append(name);
      if (entry.protected) text.append(createElement("span", "context-menu-protected", "固定入口"));
      row.append(checkbox, text, sourceBadge(entry));
      host.append(row);
    }
  }

  function refresh() {
    try {
      const next = payload?.refreshCatalog?.();
      if (Array.isArray(next)) catalog = next;
      renderScenes();
      renderList();
      $("context-menu-status").textContent = `已刷新，共 ${catalog.length} 项`;
    } catch (error) {
      $("context-menu-status").textContent = `刷新失败：${error.message || error}`;
    }
  }

  function init() {
    try {
      payload = window.arguments?.[0];
      catalog = Array.isArray(payload?.catalog) ? payload.catalog : [];
      $("context-menu-search")?.addEventListener("input", (event) => {
        search = String(event.target.value || "").trim().toLowerCase();
        renderList();
      });
      $("context-menu-source-filter")?.addEventListener("change", (event) => {
        sourceFilter = event.target.value || "all";
        renderList();
      });
      $("context-menu-refresh")?.addEventListener("click", refresh);
      $("context-menu-close")?.addEventListener("click", () => window.close());
      $("context-menu-show-all")?.addEventListener("click", () => {
        const keys = catalog.map((entry) => entry.key);
        if (typeof payload?.setManyVisible === "function") payload.setManyVisible(keys, true);
        else for (const entry of catalog) payload?.setVisible?.(entry.key, true);
        catalog = payload?.refreshCatalog?.() || catalog;
        renderScenes();
        renderList();
        $("context-menu-status").textContent = "已恢复全部菜单显示";
      });
      $("context-menu-scene-all")?.addEventListener("click", () => {
        const entries = activeScene === "all" ? catalog : catalog.filter((entry) => entry.scene === activeScene);
        const keys = entries.map((entry) => entry.key);
        if (typeof payload?.setManyVisible === "function") payload.setManyVisible(keys, true);
        else for (const entry of entries) payload?.setVisible?.(entry.key, true);
        catalog = payload?.refreshCatalog?.() || catalog;
        renderScenes();
        renderList();
        $("context-menu-status").textContent = "当前分类已全部显示";
      });
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") window.close();
      });
      renderScenes();
      renderList();
      if (!catalog.length) $("context-menu-status").textContent = "未扫描到菜单，请先在 Zotero 中打开一次对应右键菜单，再点“刷新列表”。";
    } catch (error) {
      const status = $("context-menu-status");
      if (status) status.textContent = `初始化失败：${error.message || error}`;
      throw error;
    }
  }

  // XUL dialog scripts run while the document is still being parsed. Wait for
  // DOMContentLoaded, as the existing batch-cleanup dialog does.
  if (document.readyState === "complete") init();
  else document.addEventListener("DOMContentLoaded", init, { once: true });
})();
