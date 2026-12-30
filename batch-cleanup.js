(function () {
  "use strict";
  let payload = null;
  let tags = [];
  let notes = [];
  let pendingTags = [];
  let tagQuery = "";
  let noteQuery = "";
  const selectedTags = new Set();
  const selectedNotes = new Set();

  const $ = (id) => document.getElementById(id);
  const element = (name, className, textContent) => {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (textContent !== undefined) node.textContent = textContent;
    return node;
  };
  function visibleTags() {
    const query = tagQuery.toLowerCase();
    return tags.filter((entry) => entry.tag.toLowerCase().includes(query));
  }

  function visibleNotes() {
    const query = noteQuery.toLowerCase();
    return notes.filter((entry) => `${entry.snippet} ${entry.parentTitle || ""}`.toLowerCase().includes(query));
  }

  function renderTags() {
    const host = $("tags-list");
    host.replaceChildren();
    const visible = visibleTags();
    for (const entry of visible) {
      const row = element("label", "cleanup-row");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedTags.has(entry.tag);
      checkbox.addEventListener("change", () => {
        if (checkbox.checked) selectedTags.add(entry.tag);
        else selectedTags.delete(entry.tag);
        updateTagSummary();
      });
      const name = element("span", "cleanup-row-main", entry.tag);
      name.title = entry.tag;
      row.append(checkbox, name, element("span", "cleanup-row-meta cleanup-count-badge", `${entry.count} 个条目`));
      host.append(row);
    }
    $("tags-empty").hidden = visible.length > 0;
    $("tags-empty").textContent = tagQuery ? "没有匹配的标签。" : "选中的条目上没有任何标签。";
    updateTagSummary();
  }

  function updateTagSummary() {
    $("tags-summary").textContent = `共 ${tags.length} 个标签 · 已选 ${selectedTags.size} 个`;
    $("tags-delete").disabled = selectedTags.size === 0;
  }

  function renderNotes() {
    const host = $("notes-list");
    host.replaceChildren();
    const visible = visibleNotes();
    for (const entry of visible) {
      const row = element("label", "cleanup-row cleanup-note-row");
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = selectedNotes.has(entry.id);
      checkbox.disabled = Boolean(entry.trashed);
      if (entry.trashed) row.classList.add("cleanup-row-disabled");
      else checkbox.addEventListener("change", () => {
        if (checkbox.checked) selectedNotes.add(entry.id);
        else selectedNotes.delete(entry.id);
        updateNoteSummary();
      });
      const main = element("span", "cleanup-row-main", entry.snippet);
      main.title = entry.snippet;
      const meta = entry.trashed ? "已在回收站" : [entry.parentTitle, entry.date].filter(Boolean).join(" · ") || "独立笔记";
      row.append(checkbox, main, element("span", "cleanup-row-meta", meta));
      host.append(row);
    }
    $("notes-empty").hidden = visible.length > 0;
    $("notes-empty").textContent = noteQuery ? "没有匹配的笔记。" : "选中的条目没有可清理的子笔记。";
    $("notes-delete").disabled = selectedNotes.size === 0;
    updateNoteSummary();
  }

  function updateNoteSummary() {
    $("notes-summary").textContent = `共 ${notes.length} 篇笔记 · 可清理 ${notes.filter((entry) => !entry.trashed).length} 篇 · 已选 ${selectedNotes.size} 篇`;
    $("notes-delete").disabled = selectedNotes.size === 0;
  }

  async function refreshData() {
    if (!payload?.refreshData) return;
    payload.data = await payload.refreshData();
    tags = Array.isArray(payload.data?.tags) ? payload.data.tags : [];
    notes = Array.isArray(payload.data?.notes) ? payload.data.notes : [];
    for (const tag of selectedTags) if (!tags.some((entry) => entry.tag === tag)) selectedTags.delete(tag);
    for (const id of selectedNotes) if (!notes.some((entry) => entry.id === id && !entry.trashed)) selectedNotes.delete(id);
    $("cleanup-scope").textContent = `${payload.data?.scopeLabel || ""} · ${tags.length} 个标签 · ${notes.length} 篇笔记`;
  }

  async function runDelete(kind, { hostPayloadKey, resultNode, after }) {
    const items = kind === "tags" ? [...selectedTags] : [...selectedNotes];
    if (!items.length) return;
    if (typeof payload?.confirmDelete === "function") {
      const ok = await Promise.resolve(payload.confirmDelete(items.length, kind));
      if (!ok) return;
    }
    const button = $(kind === "tags" ? "tags-delete" : "notes-delete");
    button.disabled = true;
    resultNode.textContent = "处理中…";
    try {
      const result = await payload[hostPayloadKey](items);
      await refreshData();
      renderTags();
      renderNotes();
      renderAddPanel(false);
      resultNode.textContent = after(result);
    } catch (error) {
      resultNode.textContent = `失败：${error?.message || error}`;
      button.disabled = false;
    }
  }

  function parseTagInput(text) {
    return [...new Set(String(text || "")
      .split(/[;,，、；\r\n]+/)
      .map((tag) => tag.trim())
      .filter(Boolean))];
  }

  function renderAddPanel(clearResult = true) {
    const existingHost = $("add-existing-tags");
    const previewHost = $("add-tags-preview");
    existingHost.replaceChildren();
    previewHost.replaceChildren();
    if (!tags.length) {
      existingHost.append(element("span", "cleanup-chip cleanup-chip-empty", "本批条目暂无标签"));
    } else {
      for (const entry of tags) {
        const chip = element("button", "cleanup-chip", entry.tag);
        chip.type = "button";
        chip.title = `添加 ${entry.tag}`;
        chip.addEventListener("click", () => addPending([entry.tag]));
        existingHost.append(chip);
      }
    }
    if (!pendingTags.length) {
      previewHost.append(element("span", "cleanup-chip cleanup-chip-empty", "尚未加入标签"));
    } else {
      for (const tag of pendingTags) {
        const chip = element("button", "cleanup-chip cleanup-chip-pending", `${tag} ×`);
        chip.type = "button";
        chip.title = `移除 ${tag}`;
        chip.addEventListener("click", () => {
          pendingTags = pendingTags.filter((item) => item !== tag);
          renderAddPanel();
        });
        previewHost.append(chip);
      }
    }
    $("add-count").textContent = String(pendingTags.length);
    $("add-summary").textContent = `${payload?.data?.scopeLabel || ""} · 已有 ${tags.length} 个标签`;
    const hasDraft = Boolean($("add-tags-input")?.value?.trim());
    $("add-tags-submit").disabled = pendingTags.length === 0 && !hasDraft;
    if (clearResult) $("add-result").textContent = "";
  }

  function addPending(list) {
    const seen = new Set(pendingTags);
    for (const tag of list || []) {
      if (tag && !seen.has(tag)) { seen.add(tag); pendingTags.push(tag); }
    }
    renderAddPanel();
  }

  function render() {
    const data = payload?.data;
    if (!data) {
      $("cleanup-scope").textContent = "无法读取选中条目。";
      return;
    }
    tags = Array.isArray(data.tags) ? data.tags : [];
    notes = Array.isArray(data.notes) ? data.notes : [];
    $("cleanup-scope").textContent = `${data.scopeLabel || ""} · ${tags.length} 个标签 · ${notes.length} 篇笔记`;
    renderTags();
    renderNotes();
    renderAddPanel();
  }

  window.addEventListener("DOMContentLoaded", () => {
    payload = window.arguments?.[0];
    render();
    $("tags-search").addEventListener("input", (event) => { tagQuery = event.target.value.trim(); renderTags(); });
    $("notes-search").addEventListener("input", (event) => { noteQuery = event.target.value.trim(); renderNotes(); });
    $("tags-select-all").addEventListener("click", () => {
      visibleTags().forEach((entry) => selectedTags.add(entry.tag));
      renderTags();
    });
    $("tags-clear").addEventListener("click", () => { selectedTags.clear(); renderTags(); });
    $("notes-select-all").addEventListener("click", () => {
      visibleNotes().filter((entry) => !entry.trashed).forEach((entry) => selectedNotes.add(entry.id));
      renderNotes();
    });
    $("notes-clear").addEventListener("click", () => { selectedNotes.clear(); renderNotes(); });
    $("tags-delete").addEventListener("click", () => runDelete("tags", {
      hostPayloadKey: "deleteTags",
      resultNode: $("tags-result"),
      after: (result) => `已从 ${result?.affected ?? 0} 个条目移除 ${result?.removed ?? 0} 个标签`
    }));
    $("notes-delete").addEventListener("click", () => runDelete("notes", {
      hostPayloadKey: "deleteNotes",
      resultNode: $("notes-result"),
      after: (result) => `已把 ${result?.trashed ?? 0} 篇笔记移入回收站`
    }));
    $("add-tags-parse").addEventListener("click", () => {
      addPending(parseTagInput($("add-tags-input").value));
      $("add-tags-input").value = "";
    });
    $("add-tags-input").addEventListener("input", () => {
      const hasDraft = Boolean($("add-tags-input").value.trim());
      $("add-tags-submit").disabled = pendingTags.length === 0 && !hasDraft;
    });
    $("add-tags-input").addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        $("add-tags-parse").click();
      }
    });
    $("add-clear").addEventListener("click", () => {
      pendingTags = [];
      $("add-tags-input").value = "";
      renderAddPanel();
    });
    $("add-tags-submit").addEventListener("click", async () => {
      const draft = parseTagInput($("add-tags-input").value);
      if (draft.length) {
        addPending(draft);
        $("add-tags-input").value = "";
      }
      if (!pendingTags.length) return;
      const button = $("add-tags-submit");
      button.disabled = true;
      $("add-result").textContent = "处理中…";
      try {
        const result = await payload.addTags(pendingTags.slice());
        pendingTags = [];
        $("add-tags-input").value = "";
        await refreshData();
        renderAddPanel(false);
        renderTags();
        $("add-result").textContent = `已给 ${result?.affected ?? 0} 个条目添加 ${result?.added ?? 0} 个标签`;
      } catch (error) {
        $("add-result").textContent = `失败：${error?.message || error}`;
        button.disabled = false;
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") window.close();
    });
  }, { once: true });
}());
