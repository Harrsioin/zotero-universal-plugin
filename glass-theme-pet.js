/* 万能插件 · 液态玻璃主题控制器、左侧红线快捷切换图标与 Zotero 科研宠物 */
var UniversalGlassThemePet = (() => {
  "use strict";

  const HTML_NS = "http://www.w3.org/1999/xhtml";
  const SVG_NS = "http://www.w3.org/2000/svg";
  const STYLE_ID = "up-glass-theme-stylesheet";
  const CONTROLS_ID = "up-glass-toolbar-controls";
  const PET_DOCK_ID = "up-zotero-pet-dock";
  const PET_POPOVER_ID = "up-zotero-pet-popover";

  const DEFAULTS = Object.freeze({
    themeEnabled: true,
    themeMode: "dark",
    motionEnabled: true,
    petEnabled: true,
    petSpecies: "owl",
    petCollapsed: false,
    dailyGoalMinutes: 60
  });

  const GOAL_STEPS = Object.freeze([30, 45, 60, 90, 120]);
  const SPECIES_META = Object.freeze({
    owl: { id: "owl", name: "学者猫头鹰", short: "猫头鹰" },
    cat: { id: "cat", name: "科研橘猫", short: "橘猫" },
    orb: { id: "orb", name: "液态星灵", short: "星灵" }
  });

  const LEVELS = Object.freeze([
    { level: 1, title: "见习书童", minMinutes: 0 },
    { level: 2, title: "文献猎手", minMinutes: 60 },
    { level: 3, title: "精读学者", minMinutes: 300 },
    { level: 4, title: "论文大师", minMinutes: 1200 },
    { level: 5, title: "科研宗师", minMinutes: 3000 }
  ]);

  const DAY_LABELS = Object.freeze(["日", "一", "二", "三", "四", "五", "六"]);

  function pad2(n) { return String(n).padStart(2, "0"); }

  function formatDateKey(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  }

  function normalizeStats(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const daily = {};
    if (src.daily && typeof src.daily === "object") {
      for (const [day, entry] of Object.entries(src.daily)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !entry || typeof entry !== "object") continue;
        const items = Array.isArray(entry.items)
          ? [...new Set(entry.items.map((x) => String(x || "").trim()).filter(Boolean))]
          : [];
        daily[day] = {
          seconds: Math.max(0, Math.round(Number(entry.seconds) || 0)),
          items,
          pages: Math.max(0, Math.round(Number(entry.pages) || 0)),
          annotations: Math.max(0, Math.round(Number(entry.annotations) || 0))
        };
      }
    }
    return { version: 1, daily };
  }

  /** 按 O(1) 增量记录一次阅读心跳，不做任何全库扫描。 */
  function recordReadingTick(stats, { itemKey, deltaSeconds = 10, pageChanged = false, now = new Date() } = {}) {
    const normalized = normalizeStats(stats);
    const key = formatDateKey(now);
    const entry = normalized.daily[key] || { seconds: 0, items: [], pages: 0, annotations: 0 };
    const sec = Math.max(0, Math.round(Number(deltaSeconds) || 0));
    entry.seconds += sec;
    if (itemKey && !entry.items.includes(itemKey)) entry.items.push(itemKey);
    if (pageChanged) entry.pages += 1;
    normalized.daily[key] = entry;
    // 只保留最近 180 天日常明细，保持文件极小（< 5 KB）。
    const days = Object.keys(normalized.daily).sort();
    if (days.length > 180) {
      for (const oldDay of days.slice(0, days.length - 180)) delete normalized.daily[oldDay];
    }
    return normalized;
  }

  function recordAnnotationEvent(stats, { now = new Date() } = {}) {
    const normalized = normalizeStats(stats);
    const key = formatDateKey(now);
    const entry = normalized.daily[key] || { seconds: 0, items: [], pages: 0, annotations: 0 };
    entry.annotations += 1;
    normalized.daily[key] = entry;
    return normalized;
  }

  /** 汇总工作量统计：融合历史 libraryReading 缓存与日常 stats，全程内存 O(N_read) < 0.5ms。 */
  function summarizeWorkload(stats, libraryReading = {}, { dailyGoalMinutes = 60, now = new Date(), activeTitle = "" } = {}) {
    const norm = normalizeStats(stats);
    const todayDate = now instanceof Date ? now : new Date(now);
    const todayKey = formatDateKey(todayDate);
    const today = norm.daily[todayKey] || { seconds: 0, items: [], pages: 0, annotations: 0 };
    const goalMin = Math.max(10, Math.round(Number(dailyGoalMinutes) || 60));

    // 从既有 libraryReading 汇总历史累计篇数与总时长（零 Zotero DB 查询）
    const allPaperKeys = new Set();
    let historySeconds = 0;
    if (libraryReading && typeof libraryReading === "object") {
      for (const [k, rec] of Object.entries(libraryReading)) {
        if (!rec || typeof rec !== "object" || !rec.data) continue;
        let itemSec = 0;
        for (const sec of Object.values(rec.data)) itemSec += Math.max(0, Number(sec) || 0);
        if (itemSec > 0) {
          allPaperKeys.add(k);
          historySeconds += itemSec;
        }
      }
    }
    let dailySecondsSum = 0;
    for (const entry of Object.values(norm.daily)) {
      dailySecondsSum += entry.seconds || 0;
      for (const itemKey of entry.items || []) allPaperKeys.add(itemKey);
    }
    const totalSeconds = Math.max(historySeconds, dailySecondsSum);
    const totalMinutes = Math.round(totalSeconds / 60);
    const totalPapers = allPaperKeys.size;
    const todayMinutes = Math.round(today.seconds / 60);
    const todayPapers = today.items.length;
    const todayAnnotations = today.annotations || 0;
    const goalPercent = Math.min(100, Math.round((today.seconds / (goalMin * 60)) * 100));

    // 连续阅读天数（从今天起倒推，若今天尚未开始但昨天有阅读也保留连续记录）
    let streakDays = 0;
    const cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
    const hasRead = (d) => (norm.daily[formatDateKey(d)]?.seconds || 0) >= 60;
    if (!hasRead(cursor)) cursor.setDate(cursor.getDate() - 1);
    while (streakDays < 180 && hasRead(cursor)) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    // 近 7 日趋势
    const last7Days = [];
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() - offset);
      const dk = formatDateKey(d);
      const e = norm.daily[dk] || { seconds: 0, items: [], pages: 0, annotations: 0 };
      last7Days.push({
        date: dk,
        label: offset === 0 ? "今" : DAY_LABELS[d.getDay()],
        minutes: Math.round((e.seconds || 0) / 60),
        papers: (e.items || []).length,
        isToday: offset === 0
      });
    }

    // 宠物成长等级
    let rank = LEVELS[0];
    for (const item of LEVELS) {
      if (totalMinutes >= item.minMinutes) rank = item;
    }

    // 当前情绪状态与陪伴语
    let mood = "idle";
    let moodLabel = "小憩中";
    let speech = "点开一篇文献，我陪你一起进入心流阅读吧。";
    if (goalPercent >= 100) {
      mood = "goal";
      moodLabel = "已达标";
      speech = `太棒了！今日已完成 ${todayMinutes} 分钟目标，精读 ${todayPapers} 篇文献。`;
    } else if (activeTitle) {
      mood = "reading";
      moodLabel = "阅读中";
      const shortTitle = activeTitle.length > 18 ? activeTitle.slice(0, 18) + "…" : activeTitle;
      speech = `正在精读《${shortTitle}》，今日已专注 ${todayMinutes} 分钟。`;
    } else if (today.seconds > 0) {
      mood = "cozy";
      moodLabel = "精力充沛";
      const remain = Math.max(1, goalMin - todayMinutes);
      speech = `今日已阅读 ${todayPapers} 篇 · ${todayMinutes} 分钟，距目标还差 ${remain} 分钟！`;
    }

    return {
      todayKey,
      todaySeconds: today.seconds,
      todayMinutes,
      todayPapers,
      todayAnnotations,
      totalSeconds,
      totalMinutes,
      totalPapers,
      totalDurationLabel: formatDuration(totalSeconds),
      todayDurationLabel: formatDuration(today.seconds),
      goalMinutes: goalMin,
      goalPercent,
      streakDays,
      last7Days,
      level: rank.level,
      levelTitle: rank.title,
      mood,
      moodLabel,
      speech
    };
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Math.round(Number(seconds) || 0));
    if (s < 60) return s > 0 ? `${s} 秒` : "0 分钟";
    const mins = Math.round(s / 60);
    if (mins < 60) return `${mins} 分钟`;
    const hours = (s / 3600);
    return hours >= 10 ? `${hours.toFixed(0)} 小时` : `${hours.toFixed(1)} 小时`;
  }

  function createEl(doc, tag, className, attrs = {}) {
    const el = doc.createElementNS ? doc.createElementNS(HTML_NS, tag) : doc.createElement(tag);
    if (className) el.className = className;
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null) continue;
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function createSvg(doc, viewBox, children) {
    const svg = doc.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");
    const build = (parent, list) => {
      for (const spec of list) {
        const node = doc.createElementNS(SVG_NS, spec.tag);
        for (const [k, v] of Object.entries(spec)) {
          if (k === "tag" || k === "children") continue;
          node.setAttribute(k, String(v));
        }
        if (spec.children) build(node, spec.children);
        parent.appendChild(node);
      }
    };
    build(svg, children);
    return svg;
  }

  /** 精致矢量图标（遵循 UI/UX Pro Max：严禁 Emoji，使用统一 1.75px 线框 SVG） */
  function makeDropletIcon(doc) {
    return createSvg(doc, "0 0 24 24", [
      { tag: "path", d: "M12 2.8C12 2.8 5.5 9.8 5.5 14.3a6.5 6.5 0 0 0 13 0C18.5 9.8 12 2.8 12 2.8Z", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" },
      { tag: "path", d: "M9.3 14.6a2.8 2.8 0 0 0 2.7 2.6", stroke: "currentColor", "stroke-width": "1.7", "stroke-linecap": "round" }
    ]);
  }

  function makeSunIcon(doc) {
    return createSvg(doc, "0 0 24 24", [
      { tag: "circle", cx: "12", cy: "12", r: "4.2", stroke: "currentColor", "stroke-width": "1.8" },
      { tag: "path", d: "M12 2.5v2.3M12 19.2v2.3M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.3M19.2 12h2.3M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round" }
    ]);
  }

  function makeMoonIcon(doc) {
    return createSvg(doc, "0 0 24 24", [
      { tag: "path", d: "M20.4 14.8A8.3 8.3 0 0 1 9.2 3.6a8.3 8.3 0 1 0 11.2 11.2Z", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" }
    ]);
  }

  function makeChevronIcon(doc, collapsed) {
    return createSvg(doc, "0 0 24 24", [
      { tag: "path", d: collapsed ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" }
    ]);
  }

  /** 三种纯矢量手绘科研宠物（零图片解码开销，仅 6-10 个 SVG 节点） */
  function makePetSvg(doc, species) {
    if (species === "cat") {
      return createSvg(doc, "0 0 40 40", [
        {
          tag: "g", class: "up-pet-body", children: [
            { tag: "path", d: "M10 15 L12 6 L18 12 H22 L28 6 L30 15 C32 18 33 22 32 27 C31 32 26 35 20 35 C14 35 9 32 8 27 C7 22 8 18 10 15 Z", fill: "#fb923c", stroke: "#ea580c", "stroke-width": "1.5" },
            { tag: "ellipse", cx: "20", cy: "27.5", rx: "7.5", ry: "5.2", fill: "#ffedd5" },
            {
              tag: "g", class: "up-pet-eyes", children: [
                { tag: "circle", cx: "15.2", cy: "20.5", r: "2", fill: "#1c1917" },
                { tag: "circle", cx: "24.8", cy: "20.5", r: "2", fill: "#1c1917" },
                { tag: "circle", cx: "15.8", cy: "19.8", r: "0.7", fill: "#ffffff" },
                { tag: "circle", cx: "25.4", cy: "19.8", r: "0.7", fill: "#ffffff" }
              ]
            },
            { tag: "path", d: "M18.6 24.2 Q20 25.8 21.4 24.2", stroke: "#9a3412", "stroke-width": "1.4", "stroke-linecap": "round" },
            { tag: "path", d: "M8 22 H12 M28 22 H32", stroke: "#c2410c", "stroke-width": "1.2", "stroke-linecap": "round" }
          ]
        }
      ]);
    }
    if (species === "orb") {
      return createSvg(doc, "0 0 40 40", [
        {
          tag: "g", class: "up-pet-body", children: [
            { tag: "ellipse", cx: "20", cy: "21", rx: "15", ry: "5.5", stroke: "rgba(96,165,250,0.60)", "stroke-width": "1.4", transform: "rotate(-16 20 21)" },
            { tag: "circle", cx: "20", cy: "20", r: "11.5", fill: "rgba(59,130,246,0.28)", stroke: "#60a5fa", "stroke-width": "1.6" },
            { tag: "circle", cx: "16.5", cy: "15.5", r: "3.2", fill: "rgba(255,255,255,0.52)" },
            {
              tag: "g", class: "up-pet-eyes", children: [
                { tag: "circle", cx: "16.2", cy: "20.5", r: "1.8", fill: "#f0f9ff" },
                { tag: "circle", cx: "23.8", cy: "20.5", r: "1.8", fill: "#f0f9ff" }
              ]
            },
            { tag: "path", d: "M18 24.5 Q20 26.4 22 24.5", stroke: "#f0f9ff", "stroke-width": "1.5", "stroke-linecap": "round" }
          ]
        }
      ]);
    }
    // 默认：学者猫头鹰（圆润萌系 + 蓝框学者眼镜）
    return createSvg(doc, "0 0 40 40", [
      {
        tag: "g", class: "up-pet-body", children: [
          { tag: "path", d: "M10 13 L13 8 L17 11.5 H23 L27 8 L30 13 C32.5 16.5 33 22 31.5 27.5 C30 32.5 25.8 35 20 35 C14.2 35 10 32.5 8.5 27.5 C7 22 7.5 16.5 10 13 Z", fill: "#475569", stroke: "#60a5fa", "stroke-width": "1.4" },
          { tag: "ellipse", cx: "20", cy: "27.5", rx: "7.8", ry: "5.8", fill: "#e0f2fe" },
          { tag: "circle", cx: "14.8", cy: "19.2", r: "4.6", fill: "#f8fafc", stroke: "#3b82f6", "stroke-width": "1.4" },
          { tag: "circle", cx: "25.2", cy: "19.2", r: "4.6", fill: "#f8fafc", stroke: "#3b82f6", "stroke-width": "1.4" },
          { tag: "path", d: "M19.4 19.2 H20.6", stroke: "#3b82f6", "stroke-width": "1.5" },
          {
            tag: "g", class: "up-pet-eyes", children: [
              { tag: "circle", cx: "15", cy: "19.4", r: "1.8", fill: "#0f172a" },
              { tag: "circle", cx: "25", cy: "19.4", r: "1.8", fill: "#0f172a" },
              { tag: "circle", cx: "15.6", cy: "18.8", r: "0.65", fill: "#ffffff" },
              { tag: "circle", cx: "25.6", cy: "18.8", r: "0.65", fill: "#ffffff" }
            ]
          },
          { tag: "polygon", points: "20,21.5 18.2,24.4 21.8,24.4", fill: "#38bdf8" }
        ]
      }
    ]);
  }

  /** 定位图 2 红线所在的左侧分类栏顶部工具栏（兼容 Zotero 7/8/9/10 XUL 与 HTML 布局） */
  function findCollectionsToolbarMount(doc) {
    const exact = doc.getElementById("zotero-collections-toolbar");
    if (exact) {
      const addBtn = exact.querySelector("#zotero-tb-collection-add, #zotero-tb-add-collection, #zotero-tb-new-collection, toolbarbutton, button");
      return { parent: exact, after: addBtn || null };
    }
    const addBtn = doc.getElementById("zotero-tb-collection-add")
      || doc.getElementById("zotero-tb-add-collection")
      || doc.getElementById("zotero-tb-new-collection");
    if (addBtn?.parentElement) return { parent: addBtn.parentElement, after: addBtn };
    const tree = doc.getElementById("zotero-collections-tree");
    const prev = tree?.previousElementSibling;
    if (prev && prev.querySelector?.("toolbarbutton, button")) {
      const firstBtn = prev.querySelector("toolbarbutton, button");
      return { parent: prev, after: firstBtn || null };
    }
    const pane = doc.getElementById("zotero-collections-pane");
    if (pane) {
      const bar = pane.querySelector("toolbar, hbox, .toolbar, [role='toolbar'], [id*='collections-toolbar']");
      if (bar && bar.querySelector?.("toolbarbutton, button")) {
        const firstBtn = bar.querySelector("toolbarbutton, button");
        return { parent: bar, after: firstBtn || null };
      }
      return { parent: pane, before: tree || pane.firstChild };
    }
    return null;
  }

  function findPetMount(doc) {
    const pane = doc.getElementById("zotero-collections-pane");
    if (pane) return pane;
    const tree = doc.getElementById("zotero-collections-tree");
    return tree?.parentElement || null;
  }

  function create(api = {}) {
    const windows = new Map();

    const getConfig = () => {
      const raw = api.getConfig?.() || {};
      const mode = raw.themeMode === "light" ? "light" : "dark";
      const species = SPECIES_META[raw.petSpecies] ? raw.petSpecies : DEFAULTS.petSpecies;
      return {
        themeEnabled: raw.themeEnabled !== undefined ? Boolean(raw.themeEnabled) : DEFAULTS.themeEnabled,
        themeMode: mode,
        motionEnabled: raw.motionEnabled !== undefined ? Boolean(raw.motionEnabled) : DEFAULTS.motionEnabled,
        petEnabled: raw.petEnabled !== undefined ? Boolean(raw.petEnabled) : DEFAULTS.petEnabled,
        petSpecies: species,
        petCollapsed: Boolean(raw.petCollapsed),
        dailyGoalMinutes: GOAL_STEPS.includes(Number(raw.dailyGoalMinutes)) ? Number(raw.dailyGoalMinutes) : Math.max(15, Number(raw.dailyGoalMinutes) || DEFAULTS.dailyGoalMinutes)
      };
    };

    const getSummary = () => {
      const cfg = getConfig();
      const stats = api.getStats?.() || { version: 1, daily: {} };
      const reading = api.getLibraryReading?.() || {};
      const activeTitle = api.getActiveTitle?.() || "";
      return summarizeWorkload(stats, reading, { dailyGoalMinutes: cfg.dailyGoalMinutes, activeTitle });
    };

    function ensureStyle(doc) {
      let style = doc.getElementById(STYLE_ID);
      if (style) return style;
      style = createEl(doc, "style", "", { id: STYLE_ID });
      style.textContent = String(api.css || "");
      (doc.head || doc.documentElement).appendChild(style);
      return style;
    }

    function applyThemeAttributes(doc, cfg) {
      const root = doc.documentElement;
      if (!root) return;
      if (cfg.themeEnabled) {
        root.setAttribute("data-up-glass-theme", cfg.themeMode);
        root.setAttribute("data-up-glass-motion", cfg.motionEnabled ? "on" : "off");
      } else {
        root.removeAttribute("data-up-glass-theme");
        root.removeAttribute("data-up-glass-motion");
      }
    }

    function syncToolbarControls(entry, cfg) {
      const host = entry.controls;
      if (!host) return;
      const toggleBtn = host.querySelector('[data-action="toggle-theme"]');
      const lightBtn = host.querySelector('[data-action="mode-light"]');
      const darkBtn = host.querySelector('[data-action="mode-dark"]');
      if (toggleBtn) {
        toggleBtn.setAttribute("aria-pressed", String(cfg.themeEnabled));
        toggleBtn.title = cfg.themeEnabled ? "液态玻璃主题：已启用（点击关闭）" : "液态玻璃主题：已关闭（点击启用）";
      }
      if (lightBtn) {
        lightBtn.setAttribute("aria-pressed", String(cfg.themeEnabled && cfg.themeMode === "light"));
        lightBtn.title = "浅色液态玻璃主题";
      }
      if (darkBtn) {
        darkBtn.setAttribute("aria-pressed", String(cfg.themeEnabled && cfg.themeMode === "dark"));
        darkBtn.title = "暗色液态玻璃主题";
      }
    }

    function mountToolbarControls(win, entry) {
      const doc = win.document;
      if (entry.controls?.isConnected) return entry.controls;
      const existing = doc.getElementById(CONTROLS_ID);
      if (existing) existing.remove();
      const mount = findCollectionsToolbarMount(doc);
      if (!mount?.parent) return null;

      const wrap = createEl(doc, "div", "up-glass-controls", {
        id: CONTROLS_ID,
        role: "group",
        "aria-label": "液态玻璃主题控制"
      });

      const toggleBtn = createEl(doc, "button", "up-glass-tb-btn", {
        type: "button",
        "data-action": "toggle-theme",
        "aria-label": "启用或关闭液态玻璃主题",
        "aria-pressed": "false"
      });
      toggleBtn.appendChild(makeDropletIcon(doc));

      const sep = createEl(doc, "span", "up-glass-tb-sep", { "aria-hidden": "true" });

      const lightBtn = createEl(doc, "button", "up-glass-tb-btn", {
        type: "button",
        "data-action": "mode-light",
        "aria-label": "浅色液态玻璃主题",
        "aria-pressed": "false"
      });
      lightBtn.appendChild(makeSunIcon(doc));

      const darkBtn = createEl(doc, "button", "up-glass-tb-btn", {
        type: "button",
        "data-action": "mode-dark",
        "aria-label": "暗色液态玻璃主题",
        "aria-pressed": "false"
      });
      darkBtn.appendChild(makeMoonIcon(doc));

      wrap.append(toggleBtn, sep, lightBtn, darkBtn);
      wrap.addEventListener("click", (event) => {
        const btn = event.target?.closest?.("[data-action]");
        if (!btn) return;
        event.stopPropagation();
        const cfg = getConfig();
        const action = btn.getAttribute("data-action");
        if (action === "toggle-theme") {
          api.updateConfig?.({ themeEnabled: !cfg.themeEnabled });
        } else if (action === "mode-light") {
          api.updateConfig?.({ themeEnabled: true, themeMode: "light" });
        } else if (action === "mode-dark") {
          api.updateConfig?.({ themeEnabled: true, themeMode: "dark" });
        }
        refreshAll();
      });

      if (mount.after && mount.after.parentNode === mount.parent) {
        mount.parent.insertBefore(wrap, mount.after.nextSibling);
      } else if (mount.before && mount.before.parentNode === mount.parent) {
        mount.parent.insertBefore(wrap, mount.before);
      } else {
        mount.parent.appendChild(wrap);
      }
      entry.controls = wrap;
      return wrap;
    }

    function updatePetContent(entry, cfg, summary) {
      const dock = entry.petDock;
      if (!dock) return;
      dock.classList.toggle("collapsed", cfg.petCollapsed);
      dock.setAttribute("data-pet-mood", summary.mood);
      const speciesInfo = SPECIES_META[cfg.petSpecies] || SPECIES_META.owl;
      const doc = entry.win.document;

      if (entry.renderedSpecies !== cfg.petSpecies) {
        entry.petAvatar.replaceChildren(makePetSvg(doc, cfg.petSpecies));
        entry.renderedSpecies = cfg.petSpecies;
      }
      entry.petTitle.textContent = `Lv.${summary.level} ${summary.levelTitle}`;
      entry.petStatePill.textContent = summary.moodLabel;
      entry.petSummary.textContent = cfg.petCollapsed
        ? `今日 ${summary.todayPapers} 篇 · ${summary.todayDurationLabel}`
        : `今日 ${summary.todayPapers} 篇 · ${summary.todayDurationLabel} · 目标 ${summary.goalPercent}%`;
      entry.petFill.style.width = `${summary.goalPercent}%`;
      entry.petCollapseBtn.replaceChildren(makeChevronIcon(doc, cfg.petCollapsed));
      entry.petCollapseBtn.title = cfg.petCollapsed ? "展开宠物卡片" : "折叠为单行胶囊";
      entry.petCollapseBtn.setAttribute("aria-label", entry.petCollapseBtn.title);

      // 更新仪表盘内容（仅更新文本/柱高，零重建整个弹窗）
      entry.popName.textContent = `${speciesInfo.name} · Lv.${summary.level}`;
      entry.popSub.textContent = `${summary.levelTitle} · 连续阅读 ${summary.streakDays} 天`;
      entry.popSpeech.textContent = summary.speech;
      entry.kpiTodayPapers.textContent = `${summary.todayPapers} 篇`;
      entry.kpiTodayTime.textContent = summary.todayDurationLabel;
      entry.kpiTotalPapers.textContent = `${summary.totalPapers} 篇`;
      entry.kpiTotalTime.textContent = summary.totalDurationLabel;
      entry.popChartNote.textContent = `今日批注 ${summary.todayAnnotations} 条`;
      entry.popGoalBtn.textContent = `目标 ${summary.goalMinutes} 分钟`;

      for (const btn of entry.popSpeciesBtns) {
        btn.classList.toggle("active", btn.getAttribute("data-species") === cfg.petSpecies);
      }

      const maxMin = Math.max(15, ...summary.last7Days.map((d) => d.minutes));
      summary.last7Days.forEach((day, idx) => {
        const col = entry.popBarCols[idx];
        if (!col) return;
        const pct = day.minutes > 0 ? Math.max(14, Math.round((day.minutes / maxMin) * 100)) : 8;
        col.bar.style.height = `${pct}%`;
        col.bar.classList.toggle("is-today", day.isToday);
        col.bar.title = `${day.date}：${day.minutes} 分钟 · ${day.papers} 篇`;
        col.label.textContent = day.label;
      });
    }

    function mountPetDock(win, entry, cfg) {
      const doc = win.document;
      if (!cfg.petEnabled) {
        if (entry.petDock) {
          entry.petDock.remove();
          entry.petPopover?.remove();
          entry.petDock = null;
          entry.petPopover = null;
          entry.renderedSpecies = null;
        }
        return;
      }
      if (entry.petDock?.isConnected) return;
      doc.getElementById(PET_DOCK_ID)?.remove();
      doc.getElementById(PET_POPOVER_ID)?.remove();
      const host = findPetMount(doc);
      if (!host) return;

      const dock = createEl(doc, "div", "up-pet-dock", { id: PET_DOCK_ID });
      const row = createEl(doc, "div", "up-pet-row", { role: "button", tabindex: "0", "aria-expanded": "false", "aria-label": "查看 Zotero 科研宠物工作量统计" });
      const avatar = createEl(doc, "div", "up-pet-avatar");
      const meta = createEl(doc, "div", "up-pet-meta");
      const head = createEl(doc, "div", "up-pet-head");
      const title = createEl(doc, "span", "up-pet-title");
      const statePill = createEl(doc, "span", "up-pet-state-pill");
      const summaryEl = createEl(doc, "div", "up-pet-summary");
      const track = createEl(doc, "div", "up-pet-progress-track");
      const fill = createEl(doc, "div", "up-pet-progress-fill");
      track.appendChild(fill);
      head.append(title, statePill);
      meta.append(head, summaryEl, track);

      const actions = createEl(doc, "div", "up-pet-actions");
      const collapseBtn = createEl(doc, "button", "up-pet-icon-btn", { type: "button", "data-pet-action": "collapse" });
      actions.appendChild(collapseBtn);
      row.append(avatar, meta, actions);

      // 液态玻璃工作量统计弹窗
      const popover = createEl(doc, "div", "up-pet-popover", { id: PET_POPOVER_ID, role: "dialog", "aria-label": "科研工作量统计", hidden: "hidden" });
      const popHead = createEl(doc, "div", "up-pet-pop-head");
      const popBrand = createEl(doc, "div", "up-pet-pop-brand");
      const popTextWrap = createEl(doc, "div");
      const popName = createEl(doc, "strong");
      const popSub = createEl(doc, "span");
      popTextWrap.append(popName, popSub);
      popBrand.appendChild(popTextWrap);

      const speciesBar = createEl(doc, "div", "up-pet-species-bar", { role: "group", "aria-label": "切换宠物形象" });
      const popSpeciesBtns = Object.values(SPECIES_META).map((sp) => {
        const b = createEl(doc, "button", "up-pet-species-btn", { type: "button", "data-species": sp.id });
        b.textContent = sp.short;
        speciesBar.appendChild(b);
        return b;
      });
      popHead.append(popBrand, speciesBar);

      const popSpeech = createEl(doc, "p", "up-pet-speech");

      const kpis = createEl(doc, "div", "up-pet-kpis");
      const makeKpi = (label) => {
        const box = createEl(doc, "div", "up-pet-kpi");
        const l = createEl(doc, "span", "up-pet-kpi-label");
        l.textContent = label;
        const v = createEl(doc, "span", "up-pet-kpi-val");
        box.append(l, v);
        kpis.appendChild(box);
        return v;
      };
      const kpiTodayPapers = makeKpi("今日阅读");
      const kpiTodayTime = makeKpi("今日时长");
      const kpiTotalPapers = makeKpi("累计精读");
      const kpiTotalTime = makeKpi("累计时长");

      const chartBox = createEl(doc, "div", "up-pet-chart-box");
      const chartHead = createEl(doc, "div", "up-pet-chart-head");
      const chartTitle = createEl(doc, "span");
      chartTitle.textContent = "近 7 日阅读趋势";
      const popChartNote = createEl(doc, "span");
      chartHead.append(chartTitle, popChartNote);
      const barsWrap = createEl(doc, "div", "up-pet-bars");
      const popBarCols = Array.from({ length: 7 }, () => {
        const col = createEl(doc, "div", "up-pet-bar-col");
        const bar = createEl(doc, "div", "up-pet-bar");
        const label = createEl(doc, "span", "up-pet-bar-day");
        col.append(bar, label);
        barsWrap.appendChild(col);
        return { col, bar, label };
      });
      chartBox.append(chartHead, barsWrap);

      const foot = createEl(doc, "div", "up-pet-foot");
      const footHint = createEl(doc, "span");
      footHint.textContent = "零扫描实时统计";
      const popGoalBtn = createEl(doc, "button", "up-pet-goal-btn", { type: "button", title: "点击切换每日阅读目标时长" });
      foot.append(footHint, popGoalBtn);

      popover.append(popHead, popSpeech, kpis, chartBox, foot);
      dock.append(row);
      (doc.body || doc.documentElement).appendChild(popover);

      const positionPopover = () => {
        try {
          const rect = dock.getBoundingClientRect();
          const winH = win.innerHeight || 720;
          const winW = win.innerWidth || 1200;
          const left = Math.max(8, Math.min(rect.left, winW - 280));
          const bottom = Math.max(12, winH - rect.top + 8);
          popover.style.left = `${Math.round(left)}px`;
          popover.style.bottom = `${Math.round(bottom)}px`;
        } catch (_) {
          popover.style.left = "10px";
          popover.style.bottom = "84px";
        }
      };

      const togglePopover = (open) => {
        const next = open === undefined ? popover.hidden : Boolean(open);
        popover.hidden = !next;
        row.setAttribute("aria-expanded", String(next));
        if (next) {
          positionPopover();
          dock.classList.remove("is-bouncing");
          void dock.offsetWidth;
          dock.classList.add("is-bouncing");
          if (entry.bounceTimer) win.clearTimeout(entry.bounceTimer);
          entry.bounceTimer = win.setTimeout(() => { entry.bounceTimer = null; dock.classList.remove("is-bouncing"); }, 400);
          updatePetContent(entry, getConfig(), getSummary());
        }
      };

      row.addEventListener("click", (event) => {
        if (event.target?.closest?.('[data-pet-action="collapse"]')) {
          event.stopPropagation();
          const cur = getConfig();
          api.updateConfig?.({ petCollapsed: !cur.petCollapsed });
          refreshAll();
          return;
        }
        event.stopPropagation();
        togglePopover();
      });

      row.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          togglePopover();
        }
      });

      speciesBar.addEventListener("click", (event) => {
        const btn = event.target?.closest?.("[data-species]");
        if (!btn) return;
        event.stopPropagation();
        api.updateConfig?.({ petSpecies: btn.getAttribute("data-species") });
        refreshAll();
      });

      popGoalBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        const cur = getConfig().dailyGoalMinutes;
        const idx = GOAL_STEPS.indexOf(cur);
        const nextGoal = GOAL_STEPS[(idx + 1) % GOAL_STEPS.length];
        api.updateConfig?.({ dailyGoalMinutes: nextGoal });
        refreshAll();
      });

      host.appendChild(dock);
      Object.assign(entry, {
        petDock: dock,
        petPopover: popover,
        petRow: row,
        petAvatar: avatar,
        petTitle: title,
        petStatePill: statePill,
        petSummary: summaryEl,
        petFill: fill,
        petCollapseBtn: collapseBtn,
        popName,
        popSub,
        popSpeech,
        kpiTodayPapers,
        kpiTodayTime,
        kpiTotalPapers,
        kpiTotalTime,
        popChartNote,
        popGoalBtn,
        popSpeciesBtns,
        popBarCols,
        togglePopover
      });
    }

    function attach(win, options = {}) {
      if (!win?.document) return;
      const isMain = options.main !== false;
      let entry = windows.get(win);
      if (!entry) {
        const doc = win.document;
        const onBlur = () => doc.documentElement?.setAttribute("data-up-glass-idle", "true");
        const onFocus = () => doc.documentElement?.removeAttribute("data-up-glass-idle");
        const onDocClick = (event) => {
          if (!entry.petPopover || entry.petPopover.hidden) return;
          if (!entry.petDock?.contains(event.target) && !entry.petPopover?.contains(event.target)) entry.togglePopover?.(false);
        };
        const onKeyDown = (event) => {
          if (event.key === "Escape" && entry.petPopover && !entry.petPopover.hidden) {
            entry.togglePopover?.(false);
          }
        };
        win.addEventListener("blur", onBlur);
        win.addEventListener("focus", onFocus);
        if (isMain) {
          doc.addEventListener("click", onDocClick);
          doc.addEventListener("keydown", onKeyDown);
        }
        entry = { win, isMain, onBlur, onFocus, onDocClick, onKeyDown, bounceTimer: null };
        windows.set(win, entry);
      } else if (isMain && !entry.isMain) {
        entry.isMain = true;
        win.document.addEventListener("click", entry.onDocClick);
        win.document.addEventListener("keydown", entry.onKeyDown);
      }
      const cfg = getConfig();
      ensureStyle(win.document);
      applyThemeAttributes(win.document, cfg);
      if (entry.isMain) {
        mountToolbarControls(win, entry);
        syncToolbarControls(entry, cfg);
        mountPetDock(win, entry, cfg);
        if (entry.petDock) updatePetContent(entry, cfg, getSummary());
      }
    }

    function attachSubWindow(win) {
      return attach(win, { main: false });
    }

    function detach(win) {
      const entry = windows.get(win);
      if (!entry) return;
      windows.delete(win);
      try {
        if (entry.bounceTimer) win.clearTimeout(entry.bounceTimer);
        win.removeEventListener("blur", entry.onBlur);
        win.removeEventListener("focus", entry.onFocus);
        win.document?.removeEventListener("click", entry.onDocClick);
        win.document?.removeEventListener("keydown", entry.onKeyDown);
        entry.controls?.remove();
        entry.petDock?.remove();
        entry.petPopover?.remove();
        win.document?.getElementById(STYLE_ID)?.remove();
        win.document?.documentElement?.removeAttribute("data-up-glass-theme");
        win.document?.documentElement?.removeAttribute("data-up-glass-motion");
        win.document?.documentElement?.removeAttribute("data-up-glass-idle");
      } catch (_) {}
    }

    function refreshAll() {
      const cfg = getConfig();
      const summary = getSummary();
      for (const [win, entry] of [...windows.entries()]) {
        if (win.closed) { windows.delete(win); continue; }
        ensureStyle(win.document);
        applyThemeAttributes(win.document, cfg);
        if (entry.isMain) {
          mountToolbarControls(win, entry);
          syncToolbarControls(entry, cfg);
          mountPetDock(win, entry, cfg);
          if (entry.petDock) updatePetContent(entry, cfg, summary);
        }
      }
    }

    function stop() {
      for (const win of [...windows.keys()]) detach(win);
    }

    return { attach, attachSubWindow, detach, refreshAll, stop };
  }

  return Object.freeze({
    DEFAULTS,
    GOAL_STEPS,
    SPECIES_META,
    LEVELS,
    formatDateKey,
    formatDuration,
    normalizeStats,
    recordReadingTick,
    recordAnnotationEvent,
    summarizeWorkload,
    create
  });
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = UniversalGlassThemePet;
}
