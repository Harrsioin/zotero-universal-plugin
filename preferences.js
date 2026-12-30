(() => {
  const PREFS = Object.freeze({ annotationAutoTags: "remarks-column.annotations.autoColorTags", annotationAutoTagsHighlight: "remarks-column.annotations.autoColorTags.highlight", annotationAutoTagsUnderline: "remarks-column.annotations.autoColorTags.underline", annotationAutoTagsNote: "remarks-column.annotations.autoColorTags.note", annotationFormatText: "remarks-column.annotations.formatText", annotationColorHints: "remarks-column.annotations.showColorNameHints", annotationColors: "remarks-column.annotations.colors", codingProjects: "remarks-column.coding.projects", sortRules: "remarks-column.sort.rules", sortEnabled: "remarks-column.sort.enabled", toolbarHidden: "remarks-column.toolbar.hidden", themeEnabled: "remarks-column.theme.enabled", themeMode: "remarks-column.theme.mode", themeMotion: "remarks-column.theme.motion", petEnabled: "remarks-column.pet.enabled", petSpecies: "remarks-column.pet.species", petDailyGoal: "remarks-column.pet.dailyGoalMinutes", remarks: "remarks-column.features.remarks", paragraph: "remarks-column.features.paragraph", tags: "remarks-column.features.tags", workflowTags: "remarks-column.features.workflowTags", archive: "remarks-column.features.archive", annotations: "remarks-column.features.annotations", pdfReaderCommand: "remarks-column.pdfReader.command", pdfReaderArgs: "remarks-column.pdfReader.args", pdfReaders: "remarks-column.pdfReader.readers", obsidianVaultPath: "remarks-column.obsidian.vaultPath", obsidianFolder: "remarks-column.obsidian.folder", obsidianTemplate: "remarks-column.obsidian.template", obsidianNoteFields: "remarks-column.obsidian.noteFields", aiWebSearchKey: "remarks-column.ai.webSearchKey", aiMemoryEnabled: "remarks-column.ai.memoryEnabled", aiSelectionPopup: "remarks-column.ai.selectionPopup", aiNoteInline: "remarks-column.ai.noteInline", aiAutoSaveQA: "remarks-column.ai.autoSaveQA", translateApiUrl: "remarks-column.translate.apiUrl", translateApiKey: "remarks-column.translate.apiKey", translateModel: "remarks-column.translate.model", translateTarget: "remarks-column.translate.target", assistantPrompts: "remarks-column.assistant.prompts", assistantPromptsMain: "remarks-column.assistant.prompts.main", archiveCollectionName: "remarks-column.archive.collectionName", archiveCollectionKey: "remarks-column.archive.collectionKey", contextMenus: "remarks-column.contextMenus.enabled", contextMenuRules: "remarks-column.contextMenus.rules" });
  const DEFAULT_COLORS = Object.freeze([["提问", "#FFD400"], ["背景", "#FF6666"], ["数据", "#5FB236"], ["理论", "#2EA8E5"], ["方法", "#A28AE5"], ["概念", "#E56EEE"], ["文笔", "#F19837"], ["观点", "#AAAAAA"]]);
  function get(pref, fallback) { try { const value = Zotero.Prefs.get(pref); return value === undefined || value === null || value === "" ? fallback : value; } catch (error) { return fallback; } }
  function save(pref, value) { Zotero.Prefs.set(pref, value); if(Zotero.UniversalPluginRuntime?.scheduleFeaturePreferences)Zotero.UniversalPluginRuntime.scheduleFeaturePreferences();else Zotero.UniversalPluginRuntime?.applyFeaturePreferences?.(); }
  function bindCheckbox(doc, id, pref, defaultValue = true) { const input = doc.getElementById(id); if (!input) return; const current = get(pref, defaultValue); input.checked = defaultValue ? current !== false : current === true; input.addEventListener("change", () => save(pref, input.checked)); }
  function readColors() { try { const value = JSON.parse(get(PREFS.annotationColors, "[]")); return Array.isArray(value) && value.length === DEFAULT_COLORS.length ? value : DEFAULT_COLORS; } catch (error) { return DEFAULT_COLORS; } }
  function saveColors(doc, colors) { save(PREFS.annotationColors, JSON.stringify(colors)); renderColors(doc); }
  function renderColors(doc) { const host = doc.getElementById("universal-color-tag-editor"); if (!host) return; host.replaceChildren(); readColors().forEach(([name, color], index) => { const row = doc.createElement("div"); row.className = "universal-color-row"; const swatch = doc.createElement("span"); swatch.className = "universal-fixed-color"; swatch.style.backgroundColor = color; const input = doc.createElement("input"); input.value = name; input.addEventListener("change", () => { const colors = readColors(); colors[index] = [input.value.trim() || DEFAULT_COLORS[index][0], color]; saveColors(doc, colors); }); row.append(swatch, input); host.append(row); }); }
  function readCodingProjects() { try { const value = JSON.parse(get(PREFS.codingProjects, "[]")); return Array.isArray(value) ? value.map((project) => ({ name: String(project?.name || "").trim(), alias: String(project?.alias || project?.prefix || "").trim().toUpperCase() })).filter((project) => project.name && /^[A-Z][A-Z0-9]{0,11}$/.test(project.alias)) : []; } catch (error) { return []; } }
  function saveCodingProjects(doc, projects) { save(PREFS.codingProjects, JSON.stringify(projects)); renderCodingProjects(doc); }
  function renderCodingProjects(doc) {
    const host = doc.getElementById("universal-coding-projects");
    const status = doc.getElementById("universal-coding-status");
    const setStatus = (text) => { if (status) status.textContent = text || ""; };
    if (!host) return;
    host.replaceChildren();
    readCodingProjects().forEach((project, index) => {
      const row = doc.createElement("div");
      row.className = "universal-coding-project-row";
      const name = doc.createElement("input");
      name.value = project.name;
      name.setAttribute("aria-label", "项目名称");
      const alias = doc.createElement("input");
      alias.value = project.alias;
      alias.setAttribute("aria-label", "英文别称");
      alias.maxLength = 12;
      const update = () => {
        const projects = readCodingProjects();
        const next = { name: name.value.trim(), alias: alias.value.trim().toUpperCase() };
        if (!next.name) { setStatus("项目名称不能为空"); return; }
        if (!/^[A-Z][A-Z0-9]{0,11}$/.test(next.alias)) { setStatus("英文别称须以大写字母开头，1-12 位字母或数字"); return; }
        if (projects.some((entry, i) => i !== index && entry.alias === next.alias)) { setStatus(`英文别称 ${next.alias} 已存在`); return; }
        projects[index] = next;
        setStatus("已保存");
        saveCodingProjects(doc, projects);
      };
      name.addEventListener("change", update);
      alias.addEventListener("change", update);
      const remove = doc.createElement("button");
      remove.type = "button";
      remove.textContent = "删除";
      remove.addEventListener("click", () => { setStatus("已删除"); saveCodingProjects(doc, readCodingProjects().filter((_, current) => current !== index)); });
      row.append(name, alias, remove);
      host.append(row);
    });
  }
  function bindCodingProjects(doc) {
    renderCodingProjects(doc);
    doc.getElementById("universal-add-coding-project")?.addEventListener("click", () => {
      const projects = readCodingProjects();
      const used = new Set(projects.map((p) => p.alias));
      let n = 1;
      while (used.has(`NEW${n}`)) n += 1;
      projects.push({ name: `新项目 ${n}`, alias: `NEW${n}` });
      saveCodingProjects(doc, projects);
      const status = doc.getElementById("universal-coding-status");
      if (status) status.textContent = `已新建 NEW${n}`;
    });
  }
  function bindPdfReader(doc) {
    const status = doc.getElementById("universal-pdf-reader-status");
    const DEFAULT_ARGS = "@pdf";
    const setStatus = (text) => { if (status) status.textContent = text || ""; };
    const readReaders = () => Zotero.UniversalPluginRuntime?.getPdfReaders?.() || normalizeReadersLocally();
    const normalizeReadersLocally = () => {
      const raw = get(PREFS.pdfReaders, "");
      let stored = [];
      if (raw) {
        try { stored = JSON.parse(raw); } catch (_) { stored = []; }
      } else {
        const legacyCommand = get(PREFS.pdfReaderCommand, "");
        if (legacyCommand) stored = [{ command: legacyCommand, args: get(PREFS.pdfReaderArgs, DEFAULT_ARGS) }];
      }
      if (!Array.isArray(stored)) stored = [];
      return Array.from({ length: 3 }, (_, index) => ({
        name: String(stored[index]?.name || "").trim(),
        command: String(stored[index]?.command || "").trim(),
        args: String(stored[index]?.args || "").trim() || DEFAULT_ARGS
      }));
    };
    const persist = (readers) => {
      const normalized = Zotero.UniversalPluginRuntime?.savePdfReaders?.(readers) || readers;
      save(PREFS.pdfReaders, JSON.stringify(normalized));
      return normalized;
    };
    // Zotero 7（Firefox 115+）的 nsIFilePicker.init() 首参必须是 window.browsingContext，
    // 直接传 window 会抛“无法转换”异常。Zotero 官方 FilePicker 模块内部已做该转换，
    // 且 show() 返回 Promise、file 直接是路径字符串，优先使用。
    async function pickExecutablePath(title) {
      const parent = Zotero.getMainWindow?.() || doc.defaultView
        || Services.wm?.getMostRecentWindow?.("navigator:browser");
      if (!parent) throw new Error("无法获取主窗口");
      try {
        const { FilePicker } = ChromeUtils.importESModule(
          "chrome://zotero/content/modules/filePicker.mjs");
        const fp = new FilePicker();
        fp.init(parent, title, fp.modeOpen);
        fp.appendFilter("可执行文件", "*.exe; *.app");
        fp.appendFilters(fp.filterAll);
        const result = await fp.show();
        return result === fp.returnOK ? (fp.file || null) : null;
      } catch (error) {
        Zotero.logError?.(`FilePicker 模块不可用，改用原生选择器：${error}`);
      }
      const ctx = parent.browsingContext;
      if (!ctx) throw new Error("无法获取窗口浏览上下文");
      const picker = Components.classes["@mozilla.org/filepicker;1"]
        .createInstance(Components.interfaces.nsIFilePicker);
      picker.init(ctx, title, Components.interfaces.nsIFilePicker.modeOpen);
      picker.appendFilter("可执行文件", "*.exe; *.app");
      const result = await new Promise((resolve) => picker.open(resolve));
      return result === Components.interfaces.nsIFilePicker.returnOK
        ? (picker.file?.path || null) : null;
    }
    const slots = Array.from({ length: 3 }, (_, index) => ({
      index,
      name: doc.getElementById(`universal-pdf-reader-${index + 1}-name`),
      command: doc.getElementById(`universal-pdf-reader-${index + 1}-command`),
      args: doc.getElementById(`universal-pdf-reader-${index + 1}-args`),
      browse: doc.getElementById(`universal-pdf-reader-${index + 1}-browse`),
      summary: doc.getElementById(`universal-pdf-reader-${index + 1}-summary`)
    }));
    const render = () => {
      const readers = readReaders();
      slots.forEach((slot) => {
        const reader = readers[slot.index];
        if (slot.name) slot.name.value = reader.name;
        if (slot.command) slot.command.value = reader.command;
        if (slot.args) slot.args.value = reader.args || DEFAULT_ARGS;
        if (slot.summary) {
          const label = Zotero.UniversalPluginRuntime?.getPdfReaderDisplayName?.(reader, slot.index) || `阅读器 ${slot.index + 1}`;
          slot.summary.textContent = reader.command ? `工具栏图标：${label}` : "未配置";
        }
      });
    };
    const updateSlot = (slot) => {
      const readers = readReaders();
      readers[slot.index] = {
        name: slot.name?.value.trim() || "",
        command: slot.command?.value.trim() || "",
        args: slot.args?.value.trim() || DEFAULT_ARGS
      };
      persist(readers);
      render();
      setStatus("已保存");
    };
    slots.forEach((slot) => {
      slot.name?.addEventListener("change", () => updateSlot(slot));
      slot.command?.addEventListener("change", () => updateSlot(slot));
      slot.args?.addEventListener("change", () => updateSlot(slot));
      slot.browse?.addEventListener("click", async () => {
        try {
          setStatus(`正在选择阅读器 ${slot.index + 1}…`);
          const path = await pickExecutablePath(`选择 PDF 阅读器 ${slot.index + 1}`);
          if (!path) { setStatus(""); return; }
          if (slot.command) slot.command.value = path;
          updateSlot(slot);
          setStatus(`阅读器 ${slot.index + 1} 已选择：${path}`);
        } catch (error) { setStatus(`选择失败：${error.message || error}`); }
      });
    });
    render();
  }
  const DEFAULT_OBSIDIAN_NOTE_FIELDS = Object.freeze(["研究问题", "方法数据", "核心结论", "我的判断", "tags"]);
  function canonicalNoteField(value) { const key = String(value || "").trim(); return key === "标签" ? "tags" : key; }
  function noteFieldLabel(key) { return key === "tags" ? "标签（tags）" : key; }
  function normalizeNoteFields(list) { const seen = new Set(); const result = []; for (const raw of Array.isArray(list) ? list : []) { const key = canonicalNoteField(raw).slice(0, 80); if (!key || seen.has(key)) continue; seen.add(key); result.push(key); if (result.length >= 24) break; } return result; }
  function readObsidianNoteFields() {
    const raw = get(PREFS.obsidianNoteFields, "");
    if (typeof raw === "string" && raw.trim()) {
      try { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) return normalizeNoteFields(parsed); } catch (_) {}
    }
    return [...DEFAULT_OBSIDIAN_NOTE_FIELDS];
  }
  function templateObsidianFields(template) {
    const lines = String(template || "").replace(/\r\n?/g, "\n").split("\n");
    if (!lines.length || lines[0].trim() !== "---") return [];
    const keys = [];
    for (let i = 1; i < lines.length; i++) {
      if (/^(?:---|\.\.\.)\s*$/.test(lines[i])) break;
      const match = lines[i].match(/^[^\s#-][^:]*:/);
      if (match) { const key = canonicalNoteField(lines[i].slice(0, lines[i].indexOf(":"))); if (key && !keys.includes(key)) keys.push(key); }
    }
    return keys;
  }
  function bindObsidian(doc) {
    const vault = doc.getElementById("universal-obsidian-vault");
    const folder = doc.getElementById("universal-obsidian-folder");
    const template = doc.getElementById("universal-obsidian-template");
    const status = doc.getElementById("universal-obsidian-status");
    const browse = doc.getElementById("universal-obsidian-vault-browse");
    const reset = doc.getElementById("universal-obsidian-template-reset");
    const fieldsHost = doc.getElementById("universal-obsidian-note-fields");
    const customField = doc.getElementById("universal-obsidian-note-field-custom");
    const addField = doc.getElementById("universal-obsidian-note-field-add");
    const resetFields = doc.getElementById("universal-obsidian-note-fields-reset");
    const defaultTemplate = Zotero.UniversalPluginRuntime?.getDefaultObsidianTemplate?.() || "";
    const setStatus = (text) => { if (status) status.textContent = text || ""; };
    const renderNoteFields = () => {
      if (!fieldsHost) return;
      const selected = readObsidianNoteFields();
      const candidates = [];
      const push = (key) => { const canonical = canonicalNoteField(key); if (canonical && !candidates.includes(canonical)) candidates.push(canonical); };
      DEFAULT_OBSIDIAN_NOTE_FIELDS.forEach(push);
      templateObsidianFields(template?.value || get(PREFS.obsidianTemplate, defaultTemplate)).forEach(push);
      selected.forEach(push);
      fieldsHost.replaceChildren();
      for (const key of candidates) {
        const label = doc.createElement("label");
        label.className = "up-note-field-option";
        const checkbox = doc.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = selected.includes(key);
        checkbox.dataset.noteField = key;
        const text = doc.createElement("span");
        text.textContent = noteFieldLabel(key);
        checkbox.addEventListener("change", () => {
          const current = readObsidianNoteFields();
          const next = checkbox.checked ? [...current, key] : current.filter((entry) => entry !== key);
          saveNoteFields(next);
        });
        label.append(checkbox, text);
        fieldsHost.append(label);
      }
    };
    const saveNoteFields = (fields) => {
      const clean = normalizeNoteFields(fields);
      const runtime = Zotero.UniversalPluginRuntime;
      if (runtime?.saveObsidianNoteFields) runtime.saveObsidianNoteFields(clean);
      else save(PREFS.obsidianNoteFields, JSON.stringify(clean));
      setStatus("笔记侧栏字段已保存");
      renderNoteFields();
    };
    if (vault) {
      vault.value = get(PREFS.obsidianVaultPath, "");
      vault.addEventListener("change", () => { save(PREFS.obsidianVaultPath, vault.value.trim()); setStatus("已保存"); });
    }
    if (folder) {
      folder.value = get(PREFS.obsidianFolder, "");
      folder.addEventListener("change", () => { save(PREFS.obsidianFolder, folder.value.trim()); setStatus("已保存"); });
    }
    if (template) {
      template.value = get(PREFS.obsidianTemplate, defaultTemplate);
      template.addEventListener("change", () => { save(PREFS.obsidianTemplate, template.value); renderNoteFields(); setStatus("模板已保存"); });
    }
    reset?.addEventListener("click", () => {
      if (!template || !defaultTemplate) return;
      template.value = defaultTemplate;
      save(PREFS.obsidianTemplate, defaultTemplate);
      renderNoteFields();
      setStatus("已恢复默认模板");
    });
    addField?.addEventListener("click", () => {
      const key = canonicalNoteField(customField?.value);
      if (!key) { setStatus("请输入要添加的字段名"); return; }
      const current = readObsidianNoteFields();
      if (current.includes(key)) { setStatus("该字段已显示"); return; }
      if (customField) customField.value = "";
      saveNoteFields([...current, key]);
    });
    resetFields?.addEventListener("click", () => {
      saveNoteFields(DEFAULT_OBSIDIAN_NOTE_FIELDS);
    });
    browse?.addEventListener("click", async () => {
      try {
        setStatus("正在选择 Obsidian 库文件夹…");
        const parent = Zotero.getMainWindow?.() || doc.defaultView
          || Services.wm?.getMostRecentWindow?.("navigator:browser");
        if (!parent) throw new Error("无法获取主窗口");
        let path = "";
        try {
          const { FilePicker } = ChromeUtils.importESModule(
            "chrome://zotero/content/modules/filePicker.mjs");
          const fp = new FilePicker();
          fp.init(parent, "选择 Obsidian 库文件夹", fp.modeGetFolder);
          const result = await fp.show();
          if (result === fp.returnOK) path = fp.file || "";
        } catch (error) {
          const ctx = parent.browsingContext;
          if (!ctx) throw error;
          const picker = Components.classes["@mozilla.org/filepicker;1"]
            .createInstance(Components.interfaces.nsIFilePicker);
          picker.init(ctx, "选择 Obsidian 库文件夹", Components.interfaces.nsIFilePicker.modeGetFolder);
          const result = await new Promise((resolve) => picker.open(resolve));
          if (result === Components.interfaces.nsIFilePicker.returnOK) path = picker.file?.path || "";
        }
        if (!path) { setStatus(""); return; }
        if (vault) vault.value = path;
        save(PREFS.obsidianVaultPath, path);
        setStatus(`已选择：${path}`);
      } catch (error) { setStatus(`选择失败：${error.message || error}`); }
    });
    renderNoteFields();
  }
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
  const PROMPT_SCOPES = Object.freeze({
    reader: { pref: "remarks-column.assistant.prompts", defaults: DEFAULT_ASSISTANT_PROMPTS, label: "阅读界面", hint: "用于阅读器右侧 AI 助手与“选择提示词”下拉" },
    main: { pref: "remarks-column.assistant.prompts.main", defaults: DEFAULT_MAIN_ASSISTANT_PROMPTS, label: "主界面", hint: "用于主界面右侧信息面板中的 AI 多文献分析" }
  });
  function normalizePromptList(list) {
    const seen = new Set();
    const result = [];
    for (let index = 0; index < (Array.isArray(list) ? list.length : 0); index++) {
      const entry = list[index] || {};
      const prompt = String(entry.prompt ?? "").trim().slice(0, 4000);
      if (!prompt) continue;
      let id = String(entry.id || "").trim().slice(0, 80) || `prompt-${index + 1}`;
      while (seen.has(id)) id = `${id}-${index + 1}`;
      seen.add(id);
      const label = String(entry.label || "").trim().slice(0, 60) || prompt.slice(0, 20);
      result.push({ id, label, prompt });
      if (result.length >= 50) break;
    }
    return result;
  }
  function readAssistantPrompts(scope = "reader") {
    const config = PROMPT_SCOPES[scope] || PROMPT_SCOPES.reader;
    const raw = get(config.pref, "");
    if (typeof raw === "string" && raw.trim()) {
      try { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) return normalizePromptList(parsed); } catch (_) {}
    }
    return config.defaults.map((item) => ({ ...item }));
  }
  function bindAssistantPrompts(doc) {
    const host = doc.getElementById("universal-assistant-prompts");
    const status = doc.getElementById("universal-assistant-prompts-status");
    const add = doc.getElementById("universal-assistant-prompt-add");
    const reset = doc.getElementById("universal-assistant-prompts-reset");
    const tabs = [...doc.querySelectorAll("[data-prompt-scope]")];
    const modal = doc.getElementById("universal-prompt-modal");
    const modalTitle = doc.getElementById("universal-prompt-modal-title");
    const modalScope = doc.getElementById("universal-prompt-modal-scope");
    const modalLabel = doc.getElementById("universal-prompt-modal-label");
    const modalText = doc.getElementById("universal-prompt-modal-text");
    const modalSave = doc.getElementById("universal-prompt-modal-save");
    const modalCancel = doc.getElementById("universal-prompt-modal-cancel");
    const modalClose = doc.getElementById("universal-prompt-modal-close");
    const modalStatus = doc.getElementById("universal-assistant-prompt-modal-status");
    if (!host) return;
    let scope = "reader";
    let editing = { mode: "new", id: null };
    const setStatus = (text) => { if (status) status.textContent = text || ""; };
    const setModalStatus = (text) => { if (modalStatus) modalStatus.textContent = text || ""; };
    const persist = (prompts) => {
      const currentScope = PROMPT_SCOPES[scope] || PROMPT_SCOPES.reader;
      const clean = normalizePromptList(prompts);
      const runtime = Zotero.UniversalPluginRuntime;
      if (runtime?.saveAssistantPrompts) runtime.saveAssistantPrompts(scope, clean);
      else save(currentScope.pref, JSON.stringify(clean));
      setStatus(`${currentScope.label}提示词已保存`);
      return clean;
    };
    const closeModal = () => {
      if (modal) modal.hidden = true;
      editing = { mode: "new", id: null };
      setModalStatus("");
    };
    const openModal = (mode, item = null) => {
      const currentScope = PROMPT_SCOPES[scope] || PROMPT_SCOPES.reader;
      editing = { mode, id: item?.id || null };
      if (modalTitle) modalTitle.textContent = mode === "new" ? "新建提示词" : "编辑提示词";
      if (modalScope) modalScope.textContent = `${currentScope.label} · ${currentScope.hint}`;
      if (modalLabel) modalLabel.value = item?.label || "";
      if (modalText) modalText.value = item?.prompt || "";
      setModalStatus(mode === "edit" ? "修改后点击“保存提示词”" : "填写名称与内容后点击“保存提示词”");
      if (modal) modal.hidden = false;
      try { (mode === "new" ? modalLabel : modalText)?.focus?.(); } catch (_) {}
    };
    const saveModal = () => {
      const label = String(modalLabel?.value || "").trim().slice(0, 60);
      const prompt = String(modalText?.value || "").trim().slice(0, 4000);
      if (!prompt) {
        setModalStatus("请填写提示词内容");
        try { modalText?.focus?.(); } catch (_) {}
        return;
      }
      const finalLabel = label || prompt.slice(0, 20);
      const current = readAssistantPrompts(scope);
      if (editing.mode === "new") {
        const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        persist([...current, { id, label: finalLabel, prompt }]);
      } else {
        persist(current.map((item) => item.id === editing.id ? { ...item, label: finalLabel, prompt } : item));
      }
      closeModal();
      render();
    };
    const removeAt = (index) => {
      const prompts = readAssistantPrompts(scope);
      const item = prompts[index];
      if (!item) return;
      let confirmed = true;
      try {
        if (typeof doc.defaultView.confirm === "function") {
          confirmed = doc.defaultView.confirm(`删除${PROMPT_SCOPES[scope].label}提示词“${item.label}”？`);
        }
      } catch (_) { confirmed = true; }
      if (!confirmed) return;
      persist(prompts.filter((_, current) => current !== index));
      render();
    };
    const render = () => {
      const currentScope = PROMPT_SCOPES[scope] || PROMPT_SCOPES.reader;
      for (const tab of tabs) {
        const active = tab.dataset.promptScope === scope;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      }
      const hint = doc.querySelector('[data-role="prompt-scope-hint"]');
      if (hint) hint.textContent = currentScope.hint;
      host.replaceChildren();
      const prompts = readAssistantPrompts(scope);
      if (!prompts.length) {
        const empty = doc.createElement("div");
        empty.className = "up-hint";
        empty.textContent = `暂无${currentScope.label}提示词，可点击“新建提示词”。`;
        host.append(empty);
        return;
      }
      prompts.forEach((item, index) => {
        const row = doc.createElement("div");
        row.className = "universal-prompt-row";
        const info = doc.createElement("button");
        info.type = "button";
        info.className = "universal-prompt-open";
        info.title = "点击在单页表单中编辑提示词";
        const name = doc.createElement("strong");
        name.textContent = item.label;
        const preview = doc.createElement("span");
        preview.className = "universal-prompt-preview";
        preview.textContent = item.prompt.replace(/\s+/g, " ").slice(0, 110);
        info.append(name, preview);
        info.addEventListener("click", () => openModal("edit", item));
        const edit = doc.createElement("button");
        edit.type = "button";
        edit.className = "up-btn universal-prompt-edit";
        edit.textContent = "编辑";
        edit.addEventListener("click", () => openModal("edit", item));
        const remove = doc.createElement("button");
        remove.type = "button";
        remove.className = "up-btn universal-prompt-remove";
        remove.textContent = "删除";
        remove.addEventListener("click", () => removeAt(index));
        row.append(info, edit, remove);
        host.append(row);
      });
    };
    for (const tab of tabs) {
      tab.addEventListener("click", () => {
        const next = tab.dataset.promptScope === "main" ? "main" : "reader";
        if (next === scope) return;
        scope = next;
        setStatus("");
        render();
      });
    }
    add?.addEventListener("click", () => openModal("new"));
    reset?.addEventListener("click", () => {
      const currentScope = PROMPT_SCOPES[scope] || PROMPT_SCOPES.reader;
      persist(currentScope.defaults.map((item) => ({ ...item })));
      render();
    });
    modalSave?.addEventListener("click", saveModal);
    modalCancel?.addEventListener("click", closeModal);
    modalClose?.addEventListener("click", closeModal);
    modal?.addEventListener("click", (event) => { if (event.target === modal) closeModal(); });
    modalText?.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveModal();
      }
    });
    render();
  }
  function bindTranslate(doc) {
    const status = doc.getElementById("universal-translate-status");
    const setStatus = (text) => { if (status) status.textContent = text || ""; };
    const runtime = () => Zotero.UniversalPluginRuntime;
    const FALLBACK_PROVIDERS = [
      { id: "openai", label: "OpenAI", protocol: "openai", apiUrl: "https://api.openai.com/v1", model: "gpt-4o-mini", hint: "OpenAI Chat Completions 兼容协议" },
      { id: "anthropic", label: "Anthropic（Claude）", protocol: "anthropic", apiUrl: "https://api.anthropic.com/v1", model: "claude-sonnet-4-5", hint: "Anthropic Messages 协议，支持思考预算" },
      { id: "gemini", label: "Google Gemini", protocol: "gemini", apiUrl: "https://generativelanguage.googleapis.com/v1beta", model: "gemini-2.5-flash", hint: "Gemini generateContent / 流式 SSE 接口" },
      { id: "ollama", label: "Ollama（本地）", protocol: "ollama", apiUrl: "http://localhost:11434", model: "llama3.1", hint: "本地 Ollama /api/chat，可留空 API 密钥" },
      { id: "custom", label: "自定义 OpenAI 兼容", protocol: "openai", apiUrl: "", model: "", hint: "填写完整的 API 地址（Base URL 或 /chat/completions）" }
    ];
    const providers = () => {
      try { const list = runtime()?.getAIProviders?.(); if (Array.isArray(list) && list.length) return list; } catch (_) {}
      return FALLBACK_PROVIDERS;
    };
    const providerById = (id) => {
      const list = providers();
      return list.find((item) => item.id === id) || list[list.length - 1];
    };
    const fallbackStore = () => {
      const cfg = runtime()?.getTranslateConfig?.() || {};
      const apiUrl = cfg.apiUrl || "https://api.openai.com/v1/chat/completions";
      return {
        activeId: "default",
        profiles: [{
          id: "default", name: "默认配置", provider: cfg.provider || "openai", protocol: cfg.protocol || "openai",
          apiUrl, apiKey: cfg.apiKey || "", model: cfg.model || "gpt-4o-mini",
          temperature: cfg.temperature || "", maxTokens: cfg.maxTokens || "", reasoning: cfg.reasoning || ""
        }]
      };
    };
    let store = { activeId: "", profiles: [] };
    try {
      const loaded = runtime()?.getAIProfiles?.();
      if (loaded && Array.isArray(loaded.profiles) && loaded.profiles.length) store = { activeId: loaded.activeId, profiles: loaded.profiles };
    } catch (_) { store = { activeId: "", profiles: [] }; }
    if (!store.profiles.length) store = fallbackStore();
    if (!store.profiles.some((profile) => profile.id === store.activeId)) store.activeId = store.profiles[0].id;

    const el = {
      profile: doc.getElementById("universal-ai-profile"),
      add: doc.getElementById("universal-ai-profile-add"),
      remove: doc.getElementById("universal-ai-profile-remove"),
      name: doc.getElementById("universal-ai-profile-name"),
      provider: doc.getElementById("universal-ai-provider"),
      url: doc.getElementById("universal-translate-api-url"),
      key: doc.getElementById("universal-translate-api-key"),
      model: doc.getElementById("universal-translate-model"),
      target: doc.getElementById("universal-translate-target"),
      temperature: doc.getElementById("universal-translate-temperature"),
      maxTokens: doc.getElementById("universal-translate-max-tokens"),
      reasoning: doc.getElementById("universal-translate-reasoning"),
      hint: doc.getElementById("universal-ai-protocol-hint"),
      keyToggle: doc.getElementById("universal-translate-key-toggle"),
      test: doc.getElementById("universal-translate-test"),
      webSearchKey: doc.getElementById("universal-ai-web-search-key")
    };
    const activeProfile = () => store.profiles.find((profile) => profile.id === store.activeId) || store.profiles[0];

    const persist = () => {
      if (typeof runtime()?.saveAIProfiles === "function") {
        try {
          const saved = runtime().saveAIProfiles({ profiles: store.profiles, activeId: store.activeId });
          if (saved && Array.isArray(saved.profiles) && saved.profiles.length) {
            store = { activeId: saved.activeId, profiles: saved.profiles };
          }
          return;
        } catch (error) {
          setStatus(`保存失败：${error?.message || error}`);
          return;
        }
      }
      // 兼容旧运行时：直接写旧版单一配置偏好。
      const active = activeProfile();
      save(PREFS.translateApiUrl, active.apiUrl || "");
      save(PREFS.translateApiKey, active.apiKey || "");
      save(PREFS.translateModel, active.model || "");
    };

    const syncHint = () => {
      if (!el.hint) return;
      const active = activeProfile();
      const provider = providerById(active.provider);
      const protocolLabel = { openai: "OpenAI 兼容", anthropic: "Anthropic Messages", gemini: "Gemini", ollama: "Ollama" }[active.protocol || provider.protocol]
        || active.protocol || provider.protocol || "";
      el.hint.textContent = `${provider.label || active.provider || "自定义"} · 协议：${protocolLabel}${provider.hint ? ` · ${provider.hint}` : ""}`;
    };
    const syncForm = () => {
      const active = activeProfile();
      if (!active) return;
      if (el.name) el.name.value = active.name || "";
      if (el.provider) el.provider.value = active.provider || "custom";
      if (el.url) el.url.value = active.apiUrl || "";
      if (el.key) el.key.value = active.apiKey || "";
      if (el.model) el.model.value = active.model || "";
      if (el.temperature) el.temperature.value = active.temperature || "";
      if (el.maxTokens) el.maxTokens.value = active.maxTokens || "";
      if (el.reasoning) el.reasoning.value = active.reasoning || "";
      if (el.target) el.target.value = get(PREFS.translateTarget, "简体中文");
      if (el.webSearchKey) el.webSearchKey.value = get(PREFS.aiWebSearchKey, "");
      syncHint();
    };
    const renderProfiles = () => {
      if (el.profile) {
        el.profile.replaceChildren();
        for (const profile of store.profiles) {
          const option = doc.createElement("option");
          option.value = profile.id;
          option.textContent = profile.name || "未命名配置";
          el.profile.append(option);
        }
        el.profile.value = store.activeId;
      }
      syncForm();
    };
    const renderProviderOptions = () => {
      if (!el.provider) return;
      el.provider.replaceChildren();
      for (const item of providers()) {
        const option = doc.createElement("option");
        option.value = item.id;
        option.textContent = item.label;
        el.provider.append(option);
      }
    };
    const collectForm = () => {
      const active = activeProfile();
      if (!active) return;
      if (el.name) active.name = el.name.value.trim();
      if (el.provider) active.provider = el.provider.value;
      if (el.url) active.apiUrl = el.url.value.trim();
      if (el.key) active.apiKey = el.key.value.trim();
      if (el.model) active.model = el.model.value.trim();
      if (el.temperature) active.temperature = el.temperature.value.trim();
      if (el.maxTokens) active.maxTokens = el.maxTokens.value.trim();
      if (el.reasoning) active.reasoning = el.reasoning.value;
      const provider = providerById(active.provider);
      active.protocol = provider.protocol || active.protocol || "openai";
    };
    const refreshProfileOption = () => {
      if (!el.profile) return;
      const active = activeProfile();
      const option = Array.from(el.profile.options || []).find((item) => item.value === store.activeId);
      if (option) option.textContent = active?.name || "未命名配置";
    };
    const commit = (message = "已保存") => {
      collectForm();
      persist();
      refreshProfileOption();
      syncHint();
      setStatus(message);
    };

    renderProviderOptions();
    renderProfiles();

    if (el.target) {
      el.target.addEventListener("change", () => { save(PREFS.translateTarget, el.target.value.trim()); setStatus("已保存"); });
    }
    if (el.webSearchKey) {
      el.webSearchKey.addEventListener("change", () => { save(PREFS.aiWebSearchKey, el.webSearchKey.value.trim()); setStatus("已保存"); });
    }
    for (const input of [el.name, el.url, el.key, el.model, el.temperature, el.maxTokens]) {
      if (!input) continue;
      input.addEventListener("change", () => commit());
    }
    if (el.reasoning) el.reasoning.addEventListener("change", () => commit());
    if (el.provider) {
      el.provider.addEventListener("change", () => {
        const active = activeProfile();
        const previous = providerById(active.provider);
        const next = providerById(el.provider.value);
        const urlWasPreset = !active.apiUrl || active.apiUrl === previous.apiUrl;
        const modelWasPreset = !active.model || active.model === previous.model;
        active.provider = next.id;
        active.protocol = next.protocol || "openai";
        if (urlWasPreset && next.apiUrl) active.apiUrl = next.apiUrl;
        if (modelWasPreset && next.model) active.model = next.model;
        commit("已切换服务商并保存");
        syncForm();
      });
    }
    if (el.profile) {
      el.profile.addEventListener("change", () => {
        collectForm();
        persist();
        store.activeId = el.profile.value;
        persist();
        syncForm();
        setStatus("已切换当前配置");
      });
    }
    if (el.add) {
      el.add.addEventListener("click", () => {
        collectForm();
        persist();
        const id = `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        const base = providerById("openai");
        store.profiles.push({
          id, name: `配置 ${store.profiles.length + 1}`, provider: base.id, protocol: base.protocol || "openai",
          apiUrl: base.apiUrl || "https://api.openai.com/v1", apiKey: "", model: base.model || "",
          temperature: "", maxTokens: "", reasoning: ""
        });
        store.activeId = id;
        persist();
        renderProfiles();
        setStatus("已新建配置，请填写 API 密钥与模型");
        el.name?.focus?.();
      });
    }
    if (el.remove) {
      el.remove.addEventListener("click", () => {
        if (store.profiles.length <= 1) { setStatus("至少保留一个模型配置"); return; }
        const active = activeProfile();
        let confirmed = true;
        try {
          if (typeof doc.defaultView?.confirm === "function") confirmed = doc.defaultView.confirm(`删除模型配置“${active.name || "未命名配置"}”？`);
        } catch (_) { confirmed = true; }
        if (!confirmed) return;
        store.profiles = store.profiles.filter((profile) => profile.id !== active.id);
        store.activeId = store.profiles[0].id;
        persist();
        renderProfiles();
        setStatus("已删除配置");
      });
    }
    const keyInput = el.key;
    const keyToggle = el.keyToggle;
    if (keyInput && keyToggle) {
      keyToggle.addEventListener("click", () => {
        const revealed = keyInput.type === "text";
        keyInput.type = revealed ? "password" : "text";
        keyToggle.textContent = revealed ? "显示" : "隐藏";
        keyToggle.setAttribute("aria-pressed", String(!revealed));
      });
    }
    if (el.test) {
      el.test.addEventListener("click", async () => {
        collectForm();
        persist();
        refreshProfileOption();
        syncHint();
        el.test.disabled = true;
        setStatus("正在测试…");
        try {
          const url = await runtime()?.testTranslateConnection?.();
          setStatus(`连接成功：${url || "已返回内容"}`);
        } catch (error) {
          setStatus(`连接失败：${error?.message || error}`);
        } finally {
          el.test.disabled = false;
        }
      });
    }
  }
  function bindMemory(doc) {
    const runtime = () => Zotero.UniversalPluginRuntime;
    const el = {
      enabled: doc.getElementById("universal-ai-memory-enabled"),
      user: doc.getElementById("universal-ai-memory-user"),
      agents: doc.getElementById("universal-ai-memory-agents"),
      library: doc.getElementById("universal-ai-memory-library"),
      save: doc.getElementById("universal-ai-memory-save"),
      clear: doc.getElementById("universal-ai-memory-clear"),
      status: doc.getElementById("universal-ai-memory-status")
    };
    const status = (text) => { if (el.status) el.status.textContent = text || ""; };
    const updateCounts = () => {
      for (const key of ["user", "agents", "library"]) {
        const counter = doc.querySelector(`[data-role="memory-count-${key}"]`);
        if (counter && el[key]) counter.textContent = `${el[key].value.length} 字`;
      }
    };
    for (const key of ["user", "agents", "library"]) {
      el[key]?.addEventListener("input", updateCounts);
    }
    const collect = () => ({
      enabled: el.enabled ? Boolean(el.enabled.checked) : true,
      user: el.user?.value || "",
      agents: el.agents?.value || "",
      library: el.library?.value || ""
    });
    const fill = (memory) => {
      if (!memory) return;
      if (el.enabled) el.enabled.checked = memory.enabled !== false;
      for (const key of ["user", "agents", "library"]) {
        if (el[key]) el[key].value = String(memory[key] || "");
      }
      updateCounts();
    };
    const load = async () => {
      try {
        const memory = await runtime()?.getAIMemory?.();
        if (memory) fill(memory);
        else if (el.enabled) el.enabled.checked = get(PREFS.aiMemoryEnabled, true) !== false;
      } catch (_) {
        if (el.enabled) el.enabled.checked = get(PREFS.aiMemoryEnabled, true) !== false;
      }
      updateCounts();
    };
    load();
    if (el.enabled) {
      el.enabled.addEventListener("change", async () => {
        status(el.enabled.checked ? "已启用 AI 记忆" : "已停用 AI 记忆（内容保留）");
        try {
          if (typeof runtime()?.saveAIMemory === "function") await runtime().saveAIMemory(collect());
          else save(PREFS.aiMemoryEnabled, el.enabled.checked);
        } catch (error) { status(`保存失败：${error?.message || error}`); }
      });
    }
    if (el.save) {
      el.save.addEventListener("click", async () => {
        if (typeof runtime()?.saveAIMemory !== "function") { status("当前运行时不支持保存记忆"); return; }
        el.save.disabled = true;
        try {
          const saved = await runtime().saveAIMemory(collect());
          fill(saved);
          status("记忆已保存，下次对话生效");
        } catch (error) {
          status(`保存失败：${error?.message || error}`);
        } finally {
          el.save.disabled = false;
        }
      });
    }
    if (el.clear) {
      el.clear.addEventListener("click", async () => {
        let confirmed = true;
        try {
          if (typeof doc.defaultView?.confirm === "function") confirmed = doc.defaultView.confirm("清空全部 AI 记忆内容（用户偏好 / 助手规则 / 领域背景）？");
        } catch (_) { confirmed = true; }
        if (!confirmed) return;
        for (const key of ["user", "agents", "library"]) if (el[key]) el[key].value = "";
        updateCounts();
        try {
          const saved = await runtime()?.saveAIMemory?.({ ...collect(), user: "", agents: "", library: "" });
          if (saved) fill(saved);
          status("已清空全部记忆");
        } catch (error) {
          status(`清空失败：${error?.message || error}`);
        }
      });
    }
  }
  function bindArchiveCollection(doc) {
    const select = doc.getElementById("universal-archive-collection");
    const refresh = doc.getElementById("universal-archive-collection-refresh");
    if (!select) return;
    const render = () => {
      const currentKey = get(PREFS.archiveCollectionKey, "");
      let currentName = "09_归档";
      try {
        const storedName = Zotero.Prefs.get(PREFS.archiveCollectionName);
        if (storedName !== undefined && storedName !== null) currentName = String(storedName).trim();
      } catch (_) {}
      const mainWindow = Zotero.getMainWindow?.() || doc.defaultView;
      const selected = mainWindow?.ZoteroPane?.getSelectedCollection?.();
      const libraryID = selected?.libraryID || Zotero.Libraries?.userLibraryID;
      let collections = [];
      try { collections = Zotero.Collections.getByLibrary(libraryID, true, false); } catch (_) { collections = []; }
      select.replaceChildren();
      const addOption = (value, label, name = "") => {
        const option = doc.createElement("option");
        option.value = value;
        option.textContent = label;
        option.dataset.name = name;
        select.append(option);
        return option;
      };
      addOption("__none__", "仅标记为已读（不移动文件夹）");
      addOption("__default__", "默认：09_归档（按名称查找）", "09_归档");
      const byKey = new Map(collections.map((collection) => [collection.key, collection]));
      collections
        .slice()
        .sort((a, b) => String(a.name).localeCompare(String(b.name), "zh-CN"))
        .forEach((collection) => addOption(collection.key, collection.name, collection.name));
      if (currentKey && !byKey.has(currentKey)) {
        addOption(currentKey, `当前设置：${currentName || currentKey}`, currentName);
      } else if (!currentKey && currentName && currentName !== "09_归档") {
        addOption(`name:${currentName}`, `当前设置：${currentName}`, currentName);
      }
      select.value = currentKey || (!currentName ? "__none__" : currentName === "09_归档" ? "__default__" : `name:${currentName}`);
    };
    const saveSelection = () => {
      const option = select.selectedOptions?.[0];
      const value = select.value;
      let key = "";
      let name = "";
      if (value === "__default__") name = "09_归档";
      else if (value !== "__none__") {
        key = value.startsWith("name:") ? "" : value;
        name = option?.dataset.name || value.replace(/^name:/, "");
      }
      save(PREFS.archiveCollectionKey, key);
      save(PREFS.archiveCollectionName, name);
    };
    select.addEventListener("change", saveSelection);
    refresh?.addEventListener("click", render);
    render();
  }
  const DEFAULT_SORT_RULES = Object.freeze([{ field: "pinned", direction: "desc" }, { field: "year", direction: "desc" }, { field: "coding", direction: "asc" }]);
  function readSortRules() { try { const rules = JSON.parse(get(PREFS.sortRules, "[]")); const seen = new Set(); const valid = Array.isArray(rules) ? rules.filter((rule) => ["pinned", "year", "coding"].includes(rule?.field) && ["asc", "desc"].includes(rule?.direction) && !seen.has(rule.field) && seen.add(rule.field)) : []; return valid.length ? valid : DEFAULT_SORT_RULES; } catch (error) { return DEFAULT_SORT_RULES; } }
  function renderSortRules(doc) { const host = doc.getElementById("universal-sort-rules"); if (!host) return; const rules = readSortRules(); host.replaceChildren(); [0, 1, 2].forEach((index) => { const row = doc.createElement("div"); row.className = "universal-sort-rule-row"; const priority = doc.createElement("span"); priority.textContent = `第 ${index + 1} 级`; const field = doc.createElement("select"); [["", "不参与"], ["pinned", "置顶"], ["year", "年份"], ["coding", "编号"]].forEach(([value, label]) => { const option = doc.createElement("option"); option.value = value; option.textContent = label; field.append(option); }); const direction = doc.createElement("select"); [["asc", "升序"], ["desc", "降序"]].forEach(([value, label]) => { const option = doc.createElement("option"); option.value = value; option.textContent = label; direction.append(option); }); field.value = rules[index]?.field || ""; direction.value = rules[index]?.direction || "asc"; direction.disabled = !field.value; const update = () => { const next = Array.from(host.querySelectorAll(".universal-sort-rule-row")).map((entry) => ({ field: entry.querySelector("select")?.value || "", direction: entry.querySelectorAll("select")[1]?.value || "asc" })).filter((rule, position, entries) => rule.field && entries.findIndex((entry) => entry.field === rule.field) === position); save(PREFS.sortRules, JSON.stringify(next)); renderSortRules(doc); }; field.addEventListener("change", update); direction.addEventListener("change", update); row.append(priority, field, direction); host.append(row); }); }
  function bindContextMenuManager(doc) {
    const toggle = doc.getElementById("universal-enable-context-menus");
    const open = doc.getElementById("universal-context-menu-open");
    if (open && toggle) {
      open.disabled = !toggle.checked;
      toggle.addEventListener("change", () => { open.disabled = !toggle.checked; });
    }
    open?.addEventListener("click", async () => {
      const runtime = Zotero.UniversalPluginRuntime;
      if (!runtime?.openContextMenuManager) return;
      try { await runtime.openContextMenuManager(); }
      catch (error) { Zotero.logError?.(error); }
    });
  }
  function bindSyncButton(doc, id, action, success, args) { const button = doc.getElementById(id); const status = doc.getElementById("universal-sync-status"); if (!button) return; button.addEventListener("click", async () => { button.disabled = true; if (status) status.textContent = "正在处理…"; try { const result = await Zotero.UniversalPluginRuntime?.[action]?.(args); if (status) status.textContent = result === false ? "文库中尚无同步配置" : success; } catch (error) { if (status) status.textContent = `失败：${error.message || error}`; } finally { button.disabled = false; } }); }
  function bindManageCategories(doc) {
    doc.getElementById("universal-manage-categories")?.addEventListener("click", () => {
      try { Zotero.UniversalPluginRuntime?.openCategoryManager?.(); }
      catch (error) { Zotero.logError?.(error); }
    });
  }
  function bindReaderCache(doc) {
    const button = doc.getElementById("universal-reader-cache-clear");
    const statsEl = doc.getElementById("universal-reader-cache-stats");
    const formatSize = (bytes) => bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
    const refresh = () => {
      if (!statsEl) return;
      const stats = Zotero.UniversalPluginRuntime?.getReadingCacheStats?.();
      if (!stats) { statsEl.textContent = ""; return; }
      statsEl.textContent = stats.files ? `当前缓存 ${stats.files} 个文件（约 ${formatSize(stats.bytes)}，清理不影响 AI 记忆与 Obsidian 备份）` : "当前无阅读解析缓存";
    };
    refresh();
    button?.addEventListener("click", () => {
      let confirmed = true;
      try { if (typeof doc.defaultView?.confirm === "function") confirmed = doc.defaultView.confirm("清理本地 PDF 解析与对照译文缓存？（不会影响 Zotero 笔记、AI 记忆与 Obsidian 备份）"); } catch (_) {}
      if (!confirmed) return;
      try {
        const res = Zotero.UniversalPluginRuntime?.clearReadingCache?.();
        refresh();
        if (statsEl && res) statsEl.textContent = `已清理 ${res.removed || 0} 项缓存`;
      } catch (error) {
        if (statsEl) statsEl.textContent = `清理失败：${error?.message || error}`;
      }
    });
  }
  const FALLBACK_TOOLBAR_BUTTONS = Object.freeze([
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
  function bindToolbarButtons(doc) {
    const host = doc.getElementById("universal-toolbar-buttons");
    if (!host) return;
    const catalog = Zotero.UniversalPluginRuntime?.getToolbarButtonCatalog?.() || FALLBACK_TOOLBAR_BUTTONS;
    const readHidden = () => {
      try {
        const raw = get(PREFS.toolbarHidden, "[]");
        const list = typeof raw === "string" ? JSON.parse(raw) : raw;
        return new Set(Array.isArray(list) ? list : []);
      } catch (_) { return new Set(); }
    };
    const hidden = readHidden();
    host.replaceChildren();
    for (const item of catalog) {
      const label = doc.createElement("label");
      label.className = "up-toggle up-toggle-sm";
      const input = doc.createElement("input");
      input.type = "checkbox";
      input.checked = !hidden.has(item.id);
      input.addEventListener("change", () => {
        const next = readHidden();
        if (input.checked) next.delete(item.id);
        else next.add(item.id);
        save(PREFS.toolbarHidden, JSON.stringify([...next]));
      });
      const text = doc.createElement("span");
      text.textContent = item.label;
      label.append(input, text);
      host.append(label);
    }
  }
  function bindDedupe(doc){
    const enabled=doc.getElementById('universal-dedupe-enabled');if(enabled){enabled.checked=get('remarks-column.dedupe.enabled',false)===true;enabled.addEventListener('change',()=>Zotero.Prefs.set('remarks-column.dedupe.enabled',enabled.checked));}
    for(const [id,pref,fallback]of [['universal-dedupe-action','remarks-column.dedupe.action','ask'],['universal-dedupe-master','remarks-column.dedupe.master','detailed']]){
      const input=doc.getElementById(id);if(!input)continue;input.value=get(pref,fallback);input.addEventListener('change',()=>Zotero.Prefs.set(pref,input.value));
    }
  }
  const STYLE_FEATURE_DESCRIPTIONS = Object.freeze({
    title: "标题增强：译文显示、阅读进度底色、标签与星标装饰",
    journal: "期刊标签：EasyScholar / Garden 分区与评级，点击标签可更新",
    creator: "创作者格式、切片与连接符",
    rating: "五星评级：支持 Extra rate 或星标标签，点击保存",
    status: "状态：使用带颜色的 /状态 标签，点击切换",
    views: "视图组：一键切换列显隐、宽度与排列顺序",
    counts: "分类树：在分类右侧显示分类下条目数",
    publication: "出版物：按优先级读取期刊、会议、学校或出版社"
  });
  function bindLibraryStyle(doc){
    const runtime=Zotero.UniversalPluginRuntime,options=runtime?.libraryStyleOptions?.();if(!options)return;
    const status=doc.getElementById('universal-style-status');if(!status)return;const report=e=>{status.textContent='失败：'+e.message;};
    const enabled=doc.getElementById('universal-style-enabled');enabled.checked=options.get('enabled');enabled.onchange=()=>runtime.configureLibraryStyle('enabled',enabled.checked).catch(report);
    const host=doc.getElementById('universal-style-features');host.replaceChildren();
    for(const [type,label]of Object.entries(options.labels)){
      const row=doc.createElement('div');row.className='up-feature-row';
      const main=doc.createElement('div');main.className='up-feature-main';
      const toggleLabel=doc.createElement('label');toggleLabel.className='up-toggle';
      const toggle=doc.createElement('input');toggle.type='checkbox';toggle.checked=options.get(type+'.enabled');
      const text=doc.createElement('span');text.textContent=label;
      toggleLabel.append(toggle,text);
      main.append(toggleLabel);
      if(STYLE_FEATURE_DESCRIPTIONS[type]){const desc=doc.createElement('span');desc.className='up-feature-desc';desc.textContent=STYLE_FEATURE_DESCRIPTIONS[type];main.append(desc);}
      row.append(main);
      toggle.addEventListener('change',()=>runtime.configureLibraryStyle(type+'.enabled',toggle.checked).catch(report));
      if(options.fields.includes(type)){
        const button=doc.createElement('button');button.type='button';button.className='up-btn';button.textContent='列设置…';
        button.addEventListener('click',()=>runtime.configureLibraryStyle('settings',type).catch(report));row.append(button);
      }
      host.append(row);
    }
    const shortcut=doc.getElementById('universal-style-title-shortcut');shortcut.value=options.get('title.shortcut');shortcut.onchange=()=>runtime.configureLibraryStyle('title.shortcut',shortcut.value).catch(report);
    const storage=doc.getElementById('universal-style-rating-storage');storage.value=options.get('rating.storage');storage.onchange=()=>runtime.configureLibraryStyle('rating.storage',storage.value).catch(report);
    doc.getElementById('universal-style-import').onclick=async event=>{const button=event.currentTarget;button.disabled=true;status.textContent='正在导入显示设置与阅读进度…';try{const result=await runtime.importStylePresentation();status.textContent=`已导入 ${result.settings} 项设置、${result.readingRecords} 条进度。原 Style 设置保留，密钥请单独填写。`;bindLibraryStyle(doc);}catch(e){report(e);}finally{button.disabled=false;}};
  }
  function bindSettingsNav(doc) {
    const nav = doc.querySelector?.(".up-quicknav");
    if (!nav) return;
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const targets = new Map();
    for (const link of links) {
      const id = String(link.getAttribute("href") || "").slice(1);
      const target = id && doc.getElementById(id);
      if (!target) continue;
      targets.set(id, link);
      link.addEventListener("click", (event) => {
        event.preventDefault();
        for (const item of links) item.classList.toggle("active", item === link);
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    if (targets.size && doc.defaultView?.IntersectionObserver) {
      const setActive = (id) => { for (const [key, link] of targets) link.classList.toggle("active", key === id); };
      const observer = new doc.defaultView.IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length) setActive(visible[0].target.id);
      }, { rootMargin: "-4% 0px -74% 0px", threshold: 0 });
      for (const id of targets.keys()) { const target = doc.getElementById(id); if (target) observer.observe(target); }
    }
    const initial = links.find((link) => doc.getElementById(String(link.getAttribute("href") || "").slice(1)));
    if (initial) for (const link of links) link.classList.toggle("active", link === initial);
  }
  function bindThemeAndPet(doc) {
    const mode = doc.getElementById("universal-theme-mode");
    if (mode) {
      mode.value = get(PREFS.themeMode, "dark") === "light" ? "light" : "dark";
      mode.addEventListener("change", () => save(PREFS.themeMode, mode.value));
    }
    const species = doc.getElementById("universal-pet-species");
    if (species) {
      const val = String(get(PREFS.petSpecies, "owl"));
      species.value = ["owl", "cat", "orb"].includes(val) ? val : "owl";
      species.addEventListener("change", () => save(PREFS.petSpecies, species.value));
    }
    const goal = doc.getElementById("universal-pet-goal");
    if (goal) {
      const val = String(get(PREFS.petDailyGoal, 60));
      goal.value = ["30", "45", "60", "90", "120"].includes(val) ? val : "60";
      goal.addEventListener("change", () => save(PREFS.petDailyGoal, Number(goal.value) || 60));
    }
  }
  function init(doc = document) { bindSettingsNav(doc); bindLibraryStyle(doc); bindDedupe(doc); bindThemeAndPet(doc); Object.entries({ "universal-annotation-auto-tags": PREFS.annotationAutoTags, "universal-annotation-auto-tags-highlight": PREFS.annotationAutoTagsHighlight, "universal-annotation-auto-tags-underline": PREFS.annotationAutoTagsUnderline, "universal-annotation-auto-tags-note": PREFS.annotationAutoTagsNote, "universal-annotation-format-text": PREFS.annotationFormatText, "universal-annotation-color-hints": PREFS.annotationColorHints, "universal-enable-remarks": PREFS.remarks, "universal-enable-paragraph": PREFS.paragraph, "universal-enable-tags": PREFS.tags, "universal-enable-workflow-tags": PREFS.workflowTags, "universal-enable-archive": PREFS.archive, "universal-enable-annotations": PREFS.annotations, "universal-enable-context-menus": PREFS.contextMenus, "universal-ai-selection-popup": PREFS.aiSelectionPopup, "universal-ai-note-inline": PREFS.aiNoteInline, "universal-ai-auto-save-qa": PREFS.aiAutoSaveQA, "universal-sort-enabled": PREFS.sortEnabled, "universal-theme-enabled": PREFS.themeEnabled, "universal-theme-motion": PREFS.themeMotion, "universal-pet-enabled": PREFS.petEnabled }).forEach(([id, pref]) => bindCheckbox(doc, id, pref, true)); renderColors(doc); renderSortRules(doc); bindCodingProjects(doc); bindPdfReader(doc); bindObsidian(doc); bindAssistantPrompts(doc); bindTranslate(doc); bindMemory(doc); bindArchiveCollection(doc); bindContextMenuManager(doc); bindManageCategories(doc); bindReaderCache(doc); bindToolbarButtons(doc); doc.getElementById("universal-reset-colors")?.addEventListener("click", () => saveColors(doc, DEFAULT_COLORS)); bindSyncButton(doc, "universal-sync-save", "saveSyncedConfig", "已保存到文库，等待 Zotero 同步"); bindSyncButton(doc, "universal-sync-load", "loadSyncedConfig", "已从文库恢复配置", { force: true }); }
  const api = Object.freeze({ init, PREFS, DEFAULT_COLORS, readCodingProjects });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof Zotero !== "undefined") Zotero.UniversalPluginPrefs = api;
})();
