# 万能插件

本目录是 Zotero “万能插件”的维护源码。当前版本提供批注整理、标签管理、置顶排序、归档，以及批量清理标签与笔记。

## 1.0.1：修复阅读解析页“更多 ▾”菜单被裁切与右键表头列识别错误

- **修复解析工具栏 `更多 ▾` 下拉菜单显示不出来**（`reader-study.css` / `reader-study.js`）：
  - 根因：`.uprs-toolbar` 设置了 `overflow-x: auto`，按 CSS 规范隐式触发纵向裁剪，导致位于其内部的绝对定位 `.uprs-more-menu` 只露出顶部 2 像素。
  - 修复：将 `.uprs-more-menu` 改为 `position: fixed; z-index: 9999`，在展开时按 `更多 ▾` 按钮视口坐标动态精确定位在其正下方，并补齐点击空白处与按 `Esc` 自动收起（卸载时对称清理监听）。
- **修复右键点击表头时显示错误列设置（如右键“突出作用”却显示“列设置 (标题)”）**（`library-style.js` / `bootstrap.js`）：
  - 根因：旧版 `mousedown` 捕获未限定在 `.virtualized-table-header` 内（点击正文行的“标题”单元格后会污染表头目标），且插件自定义列的 `dataKey`（含 `@`/`.`）在 Zotero 表头 DOM 类名中被转义导致匹配失败。
  - 修复：严格隔离表头与正文行点击事件；同时监听 `mousedown` / `contextmenu` 与 `pop.triggerNode`；通过 `data-column-key`、转义后类名、列标题与可见列位置精准反查真实列 `dataKey`，彻底杜绝误显“列设置 (标题)”，并让“评级 / 期刊标签 / 出版物 / 创作者 / 标题 / 突出作用”各自准确呈现对应列设置菜单。
- **自动验证**：50 套 `test-*.js` 全部通过（`test-improvements-094.js` 新增 `.uprs-more-menu` `fixed` 定位守卫、正文点击后右键“突出作用”不误显标题列、转义类名“评级”与“出版物”表头识别回归；`test-glass-theme-pet.js` 改用动态当前日期）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-1.0.1.xpi`（54 个运行时文件，348,445 字节，SHA-256 `5ce433ef342433ab3fc08f5a5f91cb7f33ebce40f7e89d5761636fed781fe125`）已逐文件核验。
- **验证边界**：仅改源码并输出候选 XPI，未覆盖本机已安装扩展；安装 `1.0.1.xpi` 重启 Zotero 后请实机点击对照页 `更多 ▾` 与右键不同列头（标题 / 评级 / 突出作用 / 出版物）确认菜单完全准确。

## 1.0.0：真·全局液态玻璃主题（主窗口 + 设置页 + 弹窗实时同步）、选中行细节修复与设置页全宽布局优化

- **升级为真·全局液态玻璃主题（零轮询、零卡顿）**（`bootstrap.js` / `glass-theme-pet.js` / `glass-theme.css`）：
  - 新增 `attachSubWindow(win)` 与基于 `Services.wm.addListener` 的事件驱动窗口监听：每当打开 **Zotero 设置窗口（含左侧原生“常规/账户/导出/引用/高级/插件”导航栏与右侧全部面板）**、**批注总览**、**批量清理**、**分类管理**、**右键菜单管理**或**独立笔记窗口**时，自动注入同一套冰曜蓝暗色 / 雪晶雾浅色液态玻璃主题（不在子窗口挂载主界面红线图标与宠物）。
  - 在主窗口左上角切换主题开关或浅/暗模式时，**所有已打开的 Zotero 窗口与设置页实时联动变色**；关闭主题或卸载插件时全窗口对称清理还原。
- **修复实机截图中的 3 处界面微细节**（`glass-theme.css`）：
  - **浅色模式选中行 `.upl-status` 状态徽章白字看不清**：为浅色/暗色选中行中的状态胶囊单独提供高对比度玻璃底与深钴蓝/纯白字色。
  - **选中行与选中文件夹柔角高亮**：统一 `9px` 圆角内嵌玻璃高光边框，消除生硬直角边缘。
  - **右侧折叠图标栏去多余竖线**：`#zotero-item-pane[collapsed="true"]` 折叠时隐藏冗余内侧边框线，成为纯净悬浮玻璃图标条。
- **设置页全宽布局与液态玻璃升级**（`preferences.css` / `preferences.xhtml`）：
  - 移除原先在 Zotero 设置窗口内部形成“双侧栏挤压”的 164px 左侧导航栏，改造为**顶部悬浮横向磨砂玻璃胶囊导航条（`.up-quicknav`）**，将 100% 宽度归还给下方卡片，彻底消除窄窗口下的表单拥挤。
  - 主题与宠物卡片升级为 3 列平衡下拉布局（`.up-grid-3`），并补全 `:root[data-up-glass-theme="dark"|"light"]` 设置页液态玻璃令牌与卡片毛玻璃质感。
- **自动验证**：50 套 `test-*.js` 全部通过（`test-glass-theme-pet.js` 新增全局多窗口 `attachSubWindow` 实时联动与清理、选中行状态徽章对比度、Zotero 设置窗口适配回归）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-1.0.0.xpi`（54 个运行时文件，346,819 字节，SHA-256 `34acb4e0e2e557503d9050cbf1c5a609d039a34d0ff1e1786eee565e02a7bc7e`）已逐文件核验。
- **验证边界**：仅改源码并输出候选 XPI，未覆盖本机已安装扩展；安装 `1.0.0.xpi` 重启 Zotero 后请实机验收选中行状态徽章可读性、打开 Zotero 设置页确认全局液态玻璃联动与全新全宽悬浮导航布局。

## 0.99.0：冰曜蓝液态玻璃视觉精修、搜索框细节打磨与 AI 侧栏对话优先浓缩重构

- **配色全面升级为学术高级感“冰曜蓝 / 雪晶雾”液态玻璃**（`glass-theme.css` / `glass-theme-pet.js`）：
  - 替换此前饱和度偏高、在浅色模式下显突兀的亮橙色，改为与 Zotero 蓝色图标系高度契合的**暗色深空冰曜蓝（`#0a0e17` + 钴蓝/冰青/星紫极光 + `#60a5fa` 柔光点缀）**与**浅色冰透雪晶蓝（`#e6eef9` + 天蓝/淡紫/冰青极光 + `#2563eb` 点缀）**。
  - 顶部激活标签页（如“我的文库”）改为通透克制的磨砂冰透玻璃胶囊，不再出现刺眼厚重色块；科研宠物眼镜/星环与进度条同步融合冰蓝配色。
- **关键微细节打磨**：
  - **彻底消除顶部搜索框双层椭圆边框**：剥离外层 `search-textbox` / `#zotero-tb-search` 重复边框，仅在内层保留单一精致胶囊环与柔和聚焦光晕。
  - **修复右侧竖排图标栏 AI 图标变实心圆块**：改为 `9px` 圆角微透浅蓝玻璃选中框，清晰保留星芒图标轮廓。
- **AI 侧栏大幅浓缩为对话优先布局（释放约 200px 垂直空间）**（`reader-assistant.js` / `reader-assistant.css`）：
  - 借鉴 Cursor / Claude / Perplexity 等现代 AI 侧栏范式，将原先顶部堆叠的 6 行控件（大块空文献附件框 + 会话行 + 提示词行 + 上下文行 + Agent 行）浓缩为 **1 行精简操作栏**（会话切换 + `＋`新建 + `🗑`删除 + 多文献模式行内 `＋ 文献 (N)` 按钮 + `⚙ 选项` 折叠开关）。
  - **文献附件区按需显示**：未添加文献时完全隐藏占位空框，添加后以紧凑胶囊条展开。
  - **高级设置折叠抽屉（`.upra-options-drawer`）**：提示词库与编辑器、上下文范围、记忆状态、内嵌系统提示词与工具 Agent/权限统一收纳于 `⚙ 选项` 下拉抽屉中，默认折叠把 80% 以上面积留给真正对话内容，点一次即可展开调节。
  - **底部一体化输入卡片（`.upra-composer-box`）**：输入框与底栏（模型切换 + 发送按钮）合并进同一块圆角玻璃输入卡片，更紧凑利落。
- **自动验证**：50 套 `test-*.js` 全部通过（`test-glass-theme-pet.js` 新增搜索框单层边框、冰曜蓝配色与 AI 侧栏默认折叠抽屉回归守卫）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-0.99.0.xpi`（54 个运行时文件，345,230 字节，SHA-256 `14ec925e1e96b40896854e02ca1877f53f05d762d415ea84fa911ba2d90d18e4`）已逐文件核验。
- **验证边界**：仅改源码并输出候选 XPI，未覆盖本机已安装扩展；安装 `0.99.0.xpi` 重启 Zotero 后请实机验收深空冰曜蓝/雪晶雾双主题观感、搜索框单层圆角、右侧 AI 侧栏浓缩布局与 `⚙ 选项` 抽屉展开交互。

## 0.98.2：深度重构暗色/浅色液态玻璃质感并修复全界面未适配区域

- **彻底修复暗色模式 3 处明显未适配区域**（`glass-theme.css`）：
  1. **文献列表白底斑马纹**：全面覆写 `.virtualized-table .row` / `.row.odd` / `.row.even` / `.row .cell` 为纯轻量透明与极淡半透明行底（依然零 `backdrop-filter` 保证万条列表顺滑滚动），彻底消除暗色模式下的白底白字条纹。
  2. **右侧 AI 多文献分析侧栏黑字看不清**：补齐 `--material-text` 变量并对 `.upra-shell.upra-main-dock`、输入框、下拉框、气泡、按钮及右侧原生信息栏/侧边图标栏（`item-pane-sidenav` / `#zotero-item-pane-content`）做完整双色液态玻璃适配，发送按钮与用户气泡采用日落橙高光胶囊。
  3. **顶部标签栏白色横条**：将 `#titlebar` / `#zotero-title-bar` / `#zotero-tabs-wrapper` / `.zotero-tabs` / `.tabs-container` 彻底透明融入极光底布，并将激活标签页升级为悬浮橙色液态玻璃药丸。
- **真正通透的悬浮圆角液态玻璃群岛设计（暗色 + 浅色双升级）**：
  - 将左/中/右三大主面板升级为 **`16px` 圆角悬浮玻璃卡片**，通过透明分割缝隙让丰富的环境极光（暗色：暖琥珀铜 + 深午夜蓝；浅色：冰透天蓝 + 柔暖桃橙 + 雾紫）真正从面板边缘和玻璃背后透出。
  - 每块玻璃面板叠加对角线折射高光层 + 双层内高光描边（`inset 0 1px 0` + `inset 1px 0 0`）+ 悬浮投影，宠物卡片新增悬停液态扫光特效（纯 GPU `transform`，失焦自动暂停）。
- **自动验证**：50 套 `test-*.js` 全部通过（`test-glass-theme-pet.js` 增补 `--material-text`、`.virtualized-table .row.odd`、`.upra-shell.upra-main-dock` 与零行级 `backdrop-filter` 回归守卫）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-0.98.2.xpi`（54 个运行时文件，344,875 字节，SHA-256 `68b60fc2d2ba58e1c288a957caf2781646f0ce5134a5200bf2decd9c9c3ac7de`）已逐文件核验。
- **验证边界**：仅改源码并输出候选 XPI，未覆盖本机已安装扩展；安装 `0.98.2.xpi` 重启 Zotero 后请实机对比暗色与浅色模式下的斑马纹、顶部标签栏、右侧 AI 侧栏清晰度及悬浮圆角玻璃折射层次。

## 0.98.1：修复启动中断（Zotero Notifier 非法类型）与 XUL 液态玻璃挂载加固

- **修复 `0.98.0` 仅加载设置页、主界面功能全部不可用的致命缺陷**：
  - `bootstrap.js` 的 `registerReadingStatsNotifier()` 误向 `Zotero.Notifier.registerObserver` 传入了非法类型 `['annotation']`（Zotero 批注属于 `['item']`），导致在 `Zotero.PreferencePanes.register` 之后抛出 `Invalid type 'annotation'`，中断了后续工具栏、文库列、主题与宠物的全部初始化。现已改为监听 `['item']` 并按 `item.isAnnotation()` 过滤，同时在 `startup()` 中做独立异常隔离。
- **加固真实 Zotero XUL 主窗口适配**：
  - `glass-theme.css` 将主背景选择器修正为直接匹配 `:root[data-up-glass-theme]`（Zotero 主窗口 `<window id="main-window">` 即 `:root`），并补齐暗色液态玻璃下菜单栏、标签栏、分割线与原生工具栏图标的高对比度规则。
  - `glass-theme-pet.js` 改用所有 XUL/HTML 节点通用的 `insertBefore(wrap, after.nextSibling)`，并在 `#zotero-collections-toolbar` 缺失时增加按 `#zotero-collections-tree` 前置工具栏回退定位。
- **自动验证**：50 套 `test-*.js` 全部通过（`test-glass-theme-pet.js` 新增对 `bootstrap.js` 全部 `Notifier.registerObserver` 类型白名单静态守卫与无 ID 工具栏回退挂载回归）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-0.98.1.xpi`（54 个运行时文件，342,869 字节，SHA-256 `4cb20d4bcb5fbbc620f24038cd008b8b625b7c4fd03b221c92cbd8b031b8d955`）已逐文件核验。
- **验证边界**：仅改源码并输出候选 XPI，未覆盖本机已安装扩展；安装 `0.98.1.xpi` 重启 Zotero 后请实机验收主工具栏按钮恢复、左侧红线三图标、暗色/浅色液态玻璃切换与左下角科研宠物。

## 0.98.0：液态玻璃主题（浅色/暗色 + 零卡顿动态特效）与 Zotero 科研宠物工作量统计

- **液态玻璃风格主题与 GPU 零卡顿微动效**（新增 `glass-theme.css` / `glass-theme-pet.js`）：
  - **双外观液态玻璃**：暗色液态玻璃采用暖琥珀光晕 + 深烟熏半透明玻璃卡片 + 镜面高光描边 + 日落橙激活胶囊；浅色液态玻璃采用清透晶雾 + 暖桃/淡蓝环境光晕 + 白色内高光边缘，并完整同步覆写 Zotero 原生主题令牌（`--material-*` / `--fill-*` / `--accent-blue` / `color-scheme`），确保树状列表、信息面板、标签栏与菜单高对比度（≥ 4.5:1）自然融合。
  - **严格零卡顿性能铁律**：仅在顶层外框与浮层使用轻量 `backdrop-filter: blur(12px)`，**绝不对虚拟滚动列表行（`#zotero-items-tree .row` / `#zotero-collections-tree .row`）和 PDF 画布（`.page` / `.canvasWrapper`）施加模糊滤镜**；动态光泽与按钮微弹只动画化 `transform` / `opacity`，并在窗口失焦（`data-up-glass-idle="true"`）、关闭动效或系统 `prefers-reduced-motion: reduce` 时自动暂停。
- **左侧分类栏顶部红线区快捷控制组**：
  - 在 `#zotero-collections-toolbar` 左侧“新建分类”图标右侧注入极紧凑矢量图标胶囊（全 SVG，零 Emoji），包含 **1 个主题启用/关闭开关图标** + **浅色（太阳）与暗色（月亮）2 个独立切换图标**；点击浅色或暗色图标会自动开启主题并即时切换，关闭主题时彻底卸载主题属性恢复 Zotero 原生界面。
- **Zotero 科研宠物与实时工作量仪表盘**：
  - 挂载于左侧分类栏底部（支持一键折叠为单行胶囊），内置 3 种纯矢量手绘宠物形象（**学者猫头鹰 / 科研橘猫 / 液态星灵**），带纯 CSS 轻量呼吸/眨眼与点击回弹动画，并根据阅读状态与今日目标自动切换情绪（小憩中 / 阅读中 / 精力充沛 / 已达标）与成长等级（`Lv.1`–`Lv.5`）。
  - 点击宠物弹出 `position: fixed` 液态玻璃工作量仪表盘（不被窄侧栏裁切），展示**今日阅读篇数、今日专注时长、累计精读篇数、累计时长、今日批注数、连续阅读天数与近 7 日阅读趋势柱状图**，并可直接切换宠物形象与每日阅读目标（30/45/60/90/120 分钟）。
  - **零全库扫描、零新增轮询**：复用既有单一定时器（窗口聚焦阅读器时 10 秒增量记账，60 秒合并落盘 `universal-plugin-reading-stats.json`），首次加载直接融合既有 `universal-plugin-reading-time.json` 历史缓存，批注数由 `annotation` 事件 O(1) 递增。
- **设置页与跨设备同步**：
  - `preferences.xhtml` / `preferences.js` 新增“液态玻璃主题与科研宠物”卡片（主题开关、外观模式、动态微交互开关、宠物开关、宠物形象、每日目标），所有非敏感偏好纳入 `SYNC_CONFIG_PREFS`。
- **自动验证**：50 套 `test-*.js` 全部通过（新增 `test-glass-theme-pet.js` 覆盖零卡顿 CSS 守卫、红线位置挂载与开关/浅暗切换、失焦暂停、工作量增量融合、宠物仪表盘交互与对称清理）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-0.98.0.xpi`（54 个运行时文件，342,562 字节，SHA-256 `0356643953ea375be11104cb7303bddbba1b31e349d83c924a98bf6eadc6789d`）已逐文件核验。
- **验证边界**：仅改源码并输出候选 XPI，未覆盖本机已安装扩展；安装 `0.98.0.xpi` 重启 Zotero 后请实机验收左侧红线区三图标位置、暗色/浅色液态玻璃切换流畅度、大列表滚动帧率及宠物工作量统计展示。

## 0.97.0：Zotero 元数据引导的通用 PDF 精准解析（v12）

- **Zotero 条目元数据引导去噪（跨出版社通用）**：
  - `bootstrap.js` 新增 `buildStudySourceMeta(parent, attachment)`，将 Zotero 已有书目元数据（完整标题、作者姓氏列表、期刊名）注入单篇阅读与“批量解析”流程，无需硬编码特定出版社模板即可精准识别并剔除第 2 页起的作者姓氏页眉（如 `KERRIGAN` / `N. A. Kerrigan` / `Smith et al.`）、期刊名页眉/页脚（如 `Sociologia Ruralis. 2025;65:e12512.`）与运行短标题页眉，同时降低奇偶页交替页眉的重复剔除阈值（`≥25%` 且至少 2 页）并直接过滤页首/页底孤立页码。
- **完整多行大标题合并**：
  - `reader-study.js`（`PARSER_VERSION = 12`）放宽大字号标题续行长度上限（从旧版 30 字符提升至 120 字符，总长上限 240 字符）并支持左对齐与居中对齐，同时修复首页分段递归时把短标题区字号误当成正文字号的缺陷，确保任意多行论文标题完整合并不再截断；在 `readingContent` 中对紧邻大字号续行做二次兜底合并。
- **左侧作者单位 / 通讯栏隔离与跨页摘要无缝衔接**：
  - 扩展首页非对称版式识别：覆盖 Wiley / Oxford / SAGE 等“左窄作者单位与 `Correspondence` 通讯栏 + 右宽 `Abstract` 摘要栏”版式，整体隔离通讯地址与邮箱，不让其混入摘要上方；同时支持 `1 | INTRODUCTION` 竖线分隔章节标题。
  - 修复跨页摘要（Abstract）在去除第 2 页页眉作者姓氏与孤立页码后的段落续接判定（在续句合并前传递 `role = "abstract"`），使跨页摘要无缝合并为完整一段。
- **旧缓存自动质检与自愈**：
  - `parseQualityIssues(paragraphs, meta)` 新增标题截断比对（与 Zotero 元数据标题对比）、首页 `Correspondence`/邮箱泄漏与孤立作者姓氏段检测，打开旧版已污染缓存时自动备份、按 v12 重解析并迁移已有译文。
- **自动验证**：49 套 `test-*.js` 全部通过（`test-improvements-094.js` 新增 Wiley 多行大标题 >30 字符 + 左侧 `Correspondence` 栏 + 第 2 页 `KERRIGAN` 页眉/页码 + 跨页摘要无缝合并 + `1 | INTRODUCTION` + 质检自愈回归）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-0.97.0.xpi`（52 个运行时文件，324,724 字节，SHA-256 `7e0a073d1307d2706cfb1cd4625a8fed70c0a449ed2218ff236411b1a8e56d2e`）已逐文件核验。
- **验证边界**：仅修改源码并构建候选 XPI，未覆盖本机已安装扩展；安装 `0.97.0.xpi` 重启 Zotero 后请用 Wiley（*Sociologia Ruralis*）及多期刊 PDF 实机验收标题完整性、通讯栏隔离与跨页摘要合并效果。

## 0.96.0：丝滑划词高亮与点击改色 / 编辑批注 / 删除高亮

- **丝滑划词体验**：拖动划选文字期间暂停高频选区扫描与弹窗重算，松手一瞬间在选区正上方平滑弹出 8 色高亮栏；点击颜色圆点 **0ms 乐观着色**并立刻清除蓝底选区收起弹窗，后台异步写入 Zotero 原生批注（失败自动回滚）。
- **点击已高亮句子就近管理（改色 / 编辑批注 / 删除）**：
  - `reader-study.js` 新增 `.uprs-mark-popover`：点击任意已高亮句子即就近弹出 8 色圆点（一键改色）、批注输入框（回显已有批注，回车或点击“保存”更新）、“定位”与红色“删除”按钮（0ms 消色并同步删除 Zotero 原生批注）。
  - `bootstrap.js` 新增 `updateStudyAnnotation` 与 `deleteStudyAnnotation`（`Zotero.Items.eraseTx` + `reader.setAnnotations` 实时同步左侧 PDF）。
- **清除纯译文高亮的干扰气泡**：自动附带译文但无用户手写批注的高亮不再显示 `💬` 与遮挡正文的浏览器原生悬浮框；有用户批注的高亮改用极简彩色圆点标识。
- **自动验证**：49 套 `test-*.js` 全部通过（`test-improvements-094.js` 新增点击已高亮句子弹出管理条→改色→保存批注→删除高亮全链路回归）；全部 `.js`/JSON/`.xhtml`/`.css` 校验通过；`dist/zotero-universal-plugin-0.96.0.xpi`（52 个运行时文件，322,118 字节，SHA-256 `a5e6a91dab8c73ea28fbbdfdd7cd67f1eca8c4f4bad0629d95ea8c9bd40e568b`）已逐文件核验。
- **验证边界**：仅改源码并构建候选 XPI，未覆盖本机已安装扩展；安装 `0.96.0.xpi` 重启 Zotero 后请实机验收划词松手弹出、点击高亮改色/写批注/删除与左侧 PDF 同步。

## 0.95.0：精准单栏解析（v10）、自动条目级 Markdown 持久化、Zotero 护眼排版与悬浮高亮批注

- **解析引擎升级至 `PARSER_VERSION = 10`（纯本地零外部依赖）**：
  - **出版社封面与页脚精准过滤**：自动识别并跳过 Taylor & Francis / Routledge / JSTOR / ProQuest / ResearchGate 首页封面页；全面过滤 Open Access / Creative Commons 版权声明、作者旧单位/通讯地址/基金/收稿声明；支持基于 PDF.js 绘图短横线分隔符的页底脚注识别，且不解析脚注与参考文献，确保跨页未完句子在去除页脚后自动无缝衔接为完整段落。
  - **旧脏缓存自动自愈**：`parseQualityIssues` 新增版权/作者单位页脚泄漏检测，打开曾被旧版解析污染的文献时自动备份旧缓存并升级重解析、迁移已有译文。
- **结构化 Markdown 自动保存到条目（省 Token + 免重解析 + 全局检索）**：
  - `reader-records.js` 新增 `markdown()` 与 `parseMarkdown()`，把摘要、章节标题、正文、标准 GFM 表格、图注与公式导出为精简 Markdown（彻底排除脚注与参考文献）。
  - `bootstrap.js` 新增 `saveParsedMarkdown` / `readParsedMarkdown`：阅读器首次解析、更新匹配、AI 校验与主工具栏“批量解析”完成后，自动在父条目下维护**唯一一份** `【解析Markdown】<标题>`（`parsed-<key>.md`，原地更新不堆版本，并触发 Zotero 全文索引），跨设备无需重复解析且直接支撑 AI 与 Zotero 全局搜索。
  - `reader-assistant.js` 新增 `formatParagraphForAI()`，将标题、表格（标准 Markdown 表格）、公式与图片以精简 Markdown 传入 AI 上下文，降低 Token 消耗并提升复杂表格理解准确度。
- **Zotero 原生紧凑排版、护眼模式与悬浮高亮批注**：
  - `reader-study.css` / `reader-study.js`：将“定位原文 / 翻译本段”改为段落右上角悬浮动作条，彻底消除段间大块留白；字号与行高收紧至舒适阅读节奏（默认 `16px / 1.68`）；自动识别 Zotero 阅读器当前护眼背景色（护眼绿 / 暖纸 / 深色 / 浅色）并提供工具栏一键主题切换。
  - **悬浮选区高亮条**：选中重排/译文文字后在选区正上方/下方就近弹出 Zotero 风格 8 色圆点高亮条 + 批注输入框（回车保存）+ `✦ AI` 提问 + `复制`，高亮渲染增强并带批注指示标识。
  - **精简默认配置与工具栏**：移除设置页多余的自动化开关（Markdown 保存与异常自动 AI 校验默认生效），把“滚动同步”收纳至“更多 ▾”，让顶部工具栏单行更清爽。
- **自动验证**：49 套 `test-*.js` 全部通过（`test-improvements-094.js` 新增 T&F 左摘要/右关键词与 `Introduction` 顺序、小写批注颜色校验、副主编与页脚过滤、跨页续句衔接、未翻译对照段划词高亮、Zotero 内部护眼绿主题同步、Markdown 表格导出/回读与 AI Markdown 上下文回归）；全部 `.js` 语法、`manifest.json`、全部 `.xhtml` XML 与 `.css` 括号平衡通过；`dist/zotero-universal-plugin-0.95.0.xpi`（52 个运行时文件，319,927 字节，SHA-256 `51e8f948bb4112f02eba49545680da450eceaec261dd6a8fb0fd9ace6ffa54d4`）已逐文件字节核验。
- **验证边界**：仅修改源码并打包候选 XPI，未覆盖本机已安装 Zotero 扩展，真实阅读器护眼色自动检测、悬浮批注弹窗定位与多期刊 PDF 解析效果需安装 `0.95.0.xpi` 重启 Zotero 后实机验收。

## 0.94.0：全面清理死代码并系统完善四大模块功能

- **死代码清理与生命周期对称性**：删除孤立未使用的 `full-translate.xhtml/.js/.css` 及 `bootstrap.js` 中不再使用的旧全文翻译弹窗、旧分类子菜单、旧备注行 DOM 注入等死代码；移除无效偏好观察键（保留 Zotero 清单必填的 `applications.zotero.update_url` 占位字段）；统一窗口卸载与插件关闭清理逻辑（`cleanupWindowFeatures`），补齐工具栏按钮、样式、分隔线、弹窗与独立追踪的 4 个自带右键菜单项的对称卸载。
- **AI 协议层与行内助手完善**：
  - `ai-client.js`：统一 `developer` 角色映射、Anthropic/Gemini `toolChoice:"required"`、Gemini `thinkingConfig` 与 Ollama `think`；OpenAI 推理模型自动省略 `temperature` 并使用 `max_completion_tokens`；修复流式尾字节 `decoder.decode()` 冲洗并增加流式空闲/首字节超时；本地接口免密钥校验一致化，不再发送空 `Authorization: Bearer ` 头。
  - `reader-inline-ask.js`：注入论文标题/摘要上下文与 AI 长期记忆，增加思考过程提示、自动聚焦、Esc 关闭、标题栏拖拽、随内容增长自动防出界重夹紧、兼容 Array/DOMRect 选区坐标，以及“转入侧栏继续聊”衔接按钮。
  - `note-inline-write.js`：修复“插入到下方”覆盖原选区富文本/引用的数据丢失缺陷（改为折叠克隆选区到末尾再插入）；修复行内代码反引号被斜体/粗体误伤；增加记忆注入、并发锁、思考过程提示、Markdown 渲染预览与“重试”按钮；修复延迟加载 iframe 及阅读器内笔记编辑器的挂载，并将 `MutationObserver` 收窄至信息面板容器。
- **AI 侧栏、本地工具 Agent 与 Obsidian 集成完善**：
  - `assistant-agent.js` / `reader-assistant.js`：多步文本间增加段落分隔，耗尽 `maxSteps` 后追加最终 `toolChoice:"none"` 总结轮并汇总返回 `usage`；修复“总结当前页面”路由误进全文总结、中英文停用词检索、多文献上下文均分预算、流式切标签/切会话串台；新增内联模型档案切换下拉、Token 用量与“记忆✓”状态标识、单条消息操作栏（复制/存笔记/重试）、会话删除、按批次精准撤销（`undoBatchId`）以及阅读器“笔记”页签“✦ AI 提取”一键填充 YAML 字段；问答自动存笔记改为可配置（`remarks-column.ai.autoSaveQA`），Agent 已写入笔记时自动去重；主界面 Agent 无附带文献时亦可直接调用文献库工具。
  - Agent 工具集与 Obsidian：新增 `list_collections`、`obsidian_read`、`obsidian_write`；未配置 Tavily Key 时动态隐藏 `web_search`/`web_read`；增加只读库写保护与安全回收站调用（`Zotero.Items.trashTx`）；修复 `paper_read` 按章节读取的字数统计错误与 `loadAgentPaper` 附件识别；Obsidian `.bak` 备份迁移到 profile 的 `universal-plugin-reading/obsidian-backups/` 避免污染库目录，已有同名笔记时增加覆写确认。
- **对照阅读器与版面解析完善**：
  - `reader-layout.js` / `reader-sentences.js` / `reader-study.js`：PDF.js 绘图指令表改为动态读取；支持居中表题与两列表格；同步 `reviewPrompt` 与 `review()` 表格校验规则；修复英文句间拼接空格、宽容跨句原生高亮匹配、奇数引号误转换、双栏首页页脚误删、中文“附录/附表”与中文编号标题、短尾页继承文档分栏先验、`assetBox` 纵横比与缓存恢复；工具栏新增“翻译本页”与“更多 ▾”折叠菜单；句选浮动栏扩展 8 色高亮并支持连续多句合并为一条原生批注；点句定位与译文保存滚动解耦；初始化目录写入不再强开原生侧栏且默认保护 PDF 原生目录；自动生成 HTML 译文附件与自动 AI 排版校验改为可开关（默认关闭），`destroy()` 完整清理样式。
- **文库列、去重、批注总览、批量清理、排序、设置页与同步完善**：
  - `library-style.js`：状态切换保护 `/pinned` 与 `/pinned-parent`；期刊排序 `dataProvider` 仅查缓存且高影响因子（IF>100）排序键防负数溢出；`textColor:"auto"` 改为真实亮度对比计算；全局快捷键跳过输入控件并兼容 macOS Cmd；顶层分类计数优先走 SQL；列设置弹窗与视图组全中文化；工作流状态标签自动补齐颜色；阅读时间缓存改为脏标记 60 秒合并落盘。
  - `dedupe.js`：支持中文短标题（≥6 字）与单字段作者名；候选搜索补强标题前缀与原始 ISBN；询问弹窗停留期间暂停 `recent` 计时并展示标题/年份/附件与笔记数。
  - `annotation-overview` / `batch-cleanup` / `category-manager` / `context-menu-manager`：批注总览收录全类型批注（高亮/下划线/便签/图片/手写）并清洗 HTML 评论，新增关键词搜索、类型筛选、含子文件夹、自定义颜色名与 Markdown 导出；批量清理保留英文多词标签内空格、允许未点解析直接提交、增加删除确认与单事务批量写入；分类管理连续添加分配不同预设色，点击突出作用列按点击行精准定位并清理异列残留表头菜单；右键菜单管理开关关闭时立即还原，复选框局部更新不跳滚动条，“全部显示”合并批处理并按弹出菜单局部刷新；文献编码取号优先走 SQL；自定义排序新增可暂停开关（`remarks-column.sort.enabled`）以便随时恢复原生列排序。
  - 设置页与跨设备同步：依据桌面应用壳层视觉规范升级 [preferences.xhtml](file:///D:/02_科研空间/codex/codex操作配置/zotero-remarks-column-repair/preferences.xhtml) / [preferences.css](file:///D:/02_科研空间/codex/codex操作配置/zotero-remarks-column-repair/preferences.css)（修复“推理强度”因 XUL 命名空间缺少 `html:option` 前缀导致的下拉空白、修复 `input[type="number"]` 漏配样式导致的输入框错位、修复“AI 提示词库”按钮固定高度导致的文字竖向裁切、AI 卡片拆分为“基础连接”与“对话参数与联网搜索（可选）”并补充行内说明、阅读器设置改为左右两栏并把“文件夹与批注”改为紧凑通栏消除大块留白）；新增主工具栏按钮显隐自定义（`remarks-column.toolbar.hidden`）、阅读解析缓存统计与安全清理（保留 `memory/` 与 `obsidian-backups/`）、“管理突出作用分类…”入口、编码项目唯一默认别称与实时校验提示；扩展 `SYNC_CONFIG_PREFS` 纳入非敏感偏好（仍严格排除所有密钥、本机路径与 Obsidian 模板），并增加 `updatedAt` 时间戳防旧覆盖保护（手动“从文库恢复”强制生效）。
- **自动验证**：49 套 `test-*.js` 全部通过（含新增 `test-improvements-094.js` 回归与 `test-preferences-ui.js` 新 UI 回归）；全部 `.js` 语法、`manifest.json`、全部 `.xhtml` XML 结构与全部 `.css` 括号平衡检查通过；`dist/zotero-universal-plugin-0.94.0.xpi`（52 个运行时文件，310,485 字节，SHA-256 `0b4ae3356086e8495c35508fdc1b7b74370e92cabdacee301c482c7087a89582`）已逐文件字节核验。
- **验证边界**：仅修改源码目录并构建候选 `.xpi`，未覆盖本机已安装的 Zotero 扩展目录，亦未在运行中的 Zotero 客户端内做实机点击或真实外部 AI 网络请求验收；各项 UI 交互、快捷键、PDF 选区/笔记编辑器写入及跨设备同步需安装 `0.94.0.xpi` 并完全重启 Zotero 后逐项确认。

## 0.93.0：PDF 选区提问与笔记编辑器行内写作

- **PDF 选区弹窗入口**：通过 `Zotero.Reader.registerEventListener("renderTextSelectionPopup", …)` 在选区弹窗中追加“✦ AI 提问”和“＋ 引用到侧栏”两个按钮（`AI_SELECTION_POPUP_PREF="remarks-column.ai.selectionPopup"`，默认开启）。点“AI 提问”在阅读器 iframe 内弹出内联面板（`reader-inline-ask.js` / `inline-assist.css`）；点“引用到侧栏”打开右侧 AI 侧栏并把选中文字以 `> 引用` 形式追加到输入框（`reader-assistant.js` 新增 `appendQuote`）。选区提问保存为条目笔记时上下文标记为“根据选区”。
- **选区提问面板**：显示页码与选中文字预览、快捷“解释 / 翻译（目标语言）/ 总结”、自定义问题输入（Ctrl+Enter 发送）、流式显示回答（40ms 节流 + 光标；完成后按 Markdown 渲染）、停止生成、复制、保存为条目子笔记（`saveReaderAssistantQANote`）与“打开设置”提示；`openSelectionAsk` 同一阅读器文档只保留一个面板，Esc/× 关闭并中止请求。
- **笔记编辑器行内写作**：`note-inline-write.js` 在 Zotero 笔记编辑器 iframe 内监听 `selectionchange/mouseup/keyup`，选中文字时显示浮动工具栏“改写 / 扩写 / 校对 / 提问”（`AI_NOTE_INLINE_PREF="remarks-column.ai.noteInline"`，默认开启）；生成使用流式回答，预览区显示结果，可“替换选中”“插入到下方”“复制”“停止生成”，并带“打开设置”提示。写入通过 `note-editor` 的 `EditorInstance._postMessage({ action:"insertHTML", pos:"selection", html })`（回退 `execCommand`），写入前恢复保存的选区并延迟 30ms 等待编辑器同步；可 Ctrl+Z 撤销。HTML 转换（`textToNoteHTML`）支持段落/换行/无序与有序列表/粗体/斜体/代码并转义原始 HTML；插入到下方会保留原选中文字后再附结果。支持库窗口的 `note-editor` 与独立笔记窗口（`Services.wm` 监听 + MutationObserver / iframe load 重挂）。
- **设置页**：AI 卡片新增两个开关：`universal-ai-selection-popup`（PDF 选区弹窗显示 AI 提问/引用到侧栏）与 `universal-ai-note-inline`（笔记编辑器选区显示 AI 行内写作工具栏），保存到本机偏好。
- **自动验证**：48 套 `test-*.js` 全部通过。新增 `test-inline-assist.js`：`reader-inline-ask.js`（快捷键提示、流式/思考、完成 Markdown 渲染、复制、保存笔记、自定义提问、停止、未配置提示、关闭移除）、`note-inline-write.js`（选中显示工具栏、改写/扩写/校对/提问、流式预览、替换/插入到下方通过 `insertHTML`（`pos:"selection"`）写入、复制、停止、未配置、停用开关、HTML 转换与转义、销毁清理）以及 bootstrap VM 集成（选区弹窗追加按钮→点击打开面板）；`test-preferences-ui.js` 增补新开关与 PREFS 断言；版本断言升至 0.93.0。JS 语法、manifest JSON、CSS 校验通过。
- **验证边界**：未在运行中的 Zotero 实机安装验收 0.93.0：真实阅读器选区弹窗按钮布局、iframe 内面板定位、`renderTextSelectionPopup` 事件 `params.rect` 定位、笔记编辑器 iframe 的 DOM/选区访问（Xray 包装）与 `_postMessage({action:"insertHTML",pos:"selection"})` 的真实写入与 ProseMirror 选区恢复、独立笔记窗口监听均需安装后确认；未对真实外部 AI 服务发请求。若阅读器/笔记 iframe 的选区 API 在真实环境中表现不同，请反馈现象与报错日志。

## 0.92.0：AI 长期记忆与文献库搜索按需片段（阶段三轻量版）

- **AI 长期记忆（本机文件）**：在 profile 的 `universal-plugin-reading/memory/` 保存 `user.md`（用户偏好，≤4000 字）、`AGENTS.md`（助手工作规则，≤4000 字）、`library.md`（领域背景，≤5000 字），开关 `remarks-column.ai.memoryEnabled`（默认启用）。`readAIMemory`/`saveAIMemory` 读写三份文件并截断上限；`composeAssistantMemoryText` 汇总为带“如与本轮指令冲突以本轮指令为准”说明的【长期记忆】系统段（总长上限 10000 字符），`getAssistantMemoryText` 停用或全空时返回空。阅读器与主界面 AI 助手（普通流式对话与工具 Agent）发送前通过 `api.memory()` 读取并附加到系统提示末尾（`buildChatMessages` / `buildMultiPaperMessages` 新增 `memory` 输入）。
- **设置页“AI 记忆”卡片**：AI 与助手分组新增 `#up-sec-memory`（侧栏导航同步加入“AI 记忆”），包含启用开关、三个带字数统计的文本框（用户偏好/助手工作规则/领域背景）、保存与清空按钮及状态提示；`bindMemory` 通过运行时 `getAIMemory`/`saveAIMemory` 读写并即时反馈。
- **文献库搜索按需片段**：`library_search` 现在为命中的前 8 条文献按需附带 `↳ 正文/全文/批注/笔记：…` 命中片段（约 180 字，围绕首个命中词）：优先使用本插件结构化解析缓存的段落（`readCachedReaderStudyData`），其次 Zotero 全文缓存（`Zotero.FullText.getItemCacheFile`），再回退到批注文本与子笔记；`snippets:false` 可关闭。不建立常驻全库索引、不后台扫描，只在搜索命中条目时临时读取。
- **自动验证**：47 套 `test-*.js` 全部通过。新增 `test-ai-memory.js`（bootstrap VM + 内存文件系统：默认空/启用、保存截断与落盘、停用保留内容、组合文本标签与冲突说明、`pickAgentSnippet` 截断、单篇/多文献消息构造注入与不注入）；`test-assistant-tools.js` 增补命中片段断言（批注片段、无批注时回退笔记片段、`snippets:false` 关闭片段）；`test-preferences-ui.js` 增补记忆卡片控件与绑定断言；版本断言升至 0.92.0。JS 语法、manifest JSON、CSS 校验通过。
- **验证边界**：未在运行中的 Zotero 实机安装验收 0.92.0；记忆文件读写以内存文件替身验证，真实 profile 目录创建/写入与设置页异步加载需安装后确认；`library_search` 的“正文/全文”片段依赖真实解析缓存或 Zotero 全文缓存（需已解析/索引 PDF），批注/笔记片段已由 VM 回归覆盖；未新增常驻索引与后台任务。

## 0.91.0：本地工具 Agent（阶段二：多步工具调用、权限确认与撤销）

- **模型层工具调用（`ai-client.js`）**：四种协议均支持 `tools` 工具调用——OpenAI 兼容（`tools`/`tool_choice`、`assistant.tool_calls` + `role:"tool"` 消息，流式 `delta.tool_calls` 分片累积）、Anthropic（`tools[].input_schema`、`tool_use`/`tool_result` 块、流式 `content_block_start`+`input_json_delta`）、Gemini（`functionDeclarations` 剥离不支持的 schema 字段、`functionCall`/`functionResponse`）、Ollama（`tools`/`tool_calls`、`tool` 消息 + `tool_name`）；`chat()` 返回新增 `toolCalls:[{id,name,arguments}]`。
- **Agent 运行层（新增 `assistant-agent.js`）**：多步循环（请求 → 解析工具调用 → 权限检查 → 执行 → 回填工具结果 → 继续），默认最多 6 轮/上限 12 轮；权限模式 `safe`（所有写入/危险操作均需确认）、`auto`（仅危险操作确认）、`yolo`（全部免确认）；工具失败/未知工具/用户拒绝均以工具结果回传模型；流式文本与思考过程透传；支持 `onController` 中止、`onEvent`（step / tool-call / tool-result）事件、撤销函数登记。
- **内置工具（`bootstrap.js`）**：只读：`paper_read`（大纲/关键词检索/章节/页/批注/全文，复用解析结果与页码）、`library_search`（`quicksearch-everything`：标题/作者/全文/笔记/批注/标签）、`library_read`（元数据、标签、分类、摘要、子笔记/批注/附件摘要）、`reader_open`（在阅读器中打开并跳页）、`web_search`/`web_read`（Tavily，需在设置页填写网页搜索 API Key）。写入（默认需确认，记录撤销快照）：`note_write`（Markdown 渲染为条目子笔记）、`apply_tags`、`update_metadata`、`move_to_collection`（add/remove/move）、`trash_items`（危险操作）。`runAssistantAgent` 统一驱动，`undoLastAssistantAgentAction` 按窗口撤销最近一次写入（撤销栈最多 10 批）。
- **AI 助手界面（`reader-assistant.js` / `.css`）**：阅读器与主界面 AI 面板新增“工具 Agent”开关与权限下拉（保存到会话状态）；开启后发送走 Agent 循环，回答中实时/最终显示可折叠“工具调用”卡片（工具中文名 + 读取/写入/危险标记、状态图标、参数摘要、结果预览），每轮结束仍保存问答笔记；有可撤销写入时显示“撤销本次写入”按钮并回显撤销结果；工具卡片随消息持久化（仅摘要）。`callAIResult` 返回完整结果，带工具调用时 OpenAI 兼容也走模型层；`callAIChat` 继续返回文本。
- **设置页**：AI 卡片新增“网页搜索 Key（Tavily API Key，可选）”输入（`remarks-column.ai.webSearchKey`）。
- **自动验证**：46 套 `test-*.js` 全部通过。新增 `test-assistant-agent.js`（权限判定、多步循环、确认/拒绝、未知工具/异常、最大步数、中止）；`test-assistant-tools.js`（VM 集成：library_search/library_read、apply_tags/update_metadata/move_to_collection/trash_items 与撤销、note_write Markdown 渲染与撤销、runAssistantAgent 流式 tool_call→执行→回填→最终回答、safe 模式确认拒绝、yolo 写入与 undoLastAssistantAgentAction）；`test-ai-client.js` 增补四协议工具请求体与流式/非流式 `tool_calls` 解析、bootstrap 工具列表与 `callAIResult` 带 tools 走模型层断言；`test-reader-assistant.js` 增补 Agent 开关持久化、工具卡片实时/最终渲染、撤销按钮、关闭后回退普通对话回归；版本断言升至 0.91.0。JS 语法、manifest JSON、CSS 校验通过。
- **验证边界**：未在运行中的 Zotero 实机安装验收本版 Agent 工具调用/确认框/撤销；`note_write` 等写入工具通过 Zotero 对象替身验证，真实 Zotero 数据模型行为（如字段合法性、saveTx、reader 上下文）需安装 0.91.0 后确认；`web_search`/`web_read` 需 Tavily Key 与联网，未对真实服务验证；`reader_open`、`paper_read` 阅读器上下文需在真实阅读器中验收；`safe` 模式的确认框在真实 Zotero 中通过 `Services.prompt.confirm` 弹出纯文本提示；阶段二中暂未包含 `import_identifiers`、批量库作业与外部 CLI 运行时。

## 0.90.0：AI 模型层（多模型配置/多协议）与流式对话

- **统一模型层 `ai-client.js`**：新增独立模型层脚本（懒加载），提供多模型配置档案（`remarks-column.ai.profiles` + 激活元数据 `remarks-column.ai.active`，并把当前激活档案镜像回旧版 `translate.apiUrl/apiKey/model` 偏好，旧安装自动迁移为“默认配置”）。内置服务商预设：OpenAI、DeepSeek、OpenCode Go、Anthropic（Claude）、Google Gemini、通义千问、智谱 GLM、Kimi/Moonshot、SiliconFlow、Ollama（本地）与自定义 OpenAI 兼容；协议适配覆盖 OpenAI Chat Completions、Anthropic Messages、Gemini generateContent、Ollama `/api/chat`。每个档案可配置 API 地址、密钥、模型、Temperature、最大输出 Token 与推理强度（OpenAI 兼容发 `reasoning_effort` / DeepSeek 发 `thinking.enabled`，Anthropic 映射为 `thinking.budget_tokens` 并自动提高 `max_tokens`）。支持 SSE/NDJSON 流式解析（`fetch` + `ReadableStream`，自动回退同内容 JSON 响应）、说明文本与思考内容分离、usage 汇总、超时、错误详情格式化、通过 `onController` 暴露跨 realm 安全的中止函数。
- **bootstrap 接入**：`getTranslateConfig()` 在旧字段基础上附加 `provider/protocol/reasoning/temperature/maxTokens/profileName`；`isTranslateConfigured` 对 Ollama 允许空密钥；新增 `getAIClientTools/getAIProfiles/saveAIProfiles/getAIProviders/callAIChat/detectAIProviderFromUrl`，并暴露到 `PREFERENCES_RUNTIME` 与模块导出。`callAIChat` 对 OpenAI 兼容非流式继续走原有 `Zotero.HTTP.request` 路径，流式或 Anthropic/Gemini/Ollama 走模型层；无 `fetch` 时 OpenAI 流式自动回退旧路径整段返回。`callTranslateAPI` 对非 OpenAI 协议委托模型层（非流式）；阅读器/主界面 AI 助手的 `chat` 回调统一改为 `callAIChat`，全文翻译、标题翻译、AI 解析校验保持原行为。
- **流式对话（`reader-assistant.js` / `reader-assistant.css`）**：发送后先插入占位助手气泡（“正在思考…”），生成中通过 `onDelta` 增量更新纯文本（40ms 节流，气泡显示闪烁光标）、通过 `onReasoning` 实时显示可折叠“思考过程”；完成后移除流式状态并整体按 Markdown 渲染（含表格、公式外的既有语法与 `setRichHTML`），回答保存条目笔记逻辑不变。发送按钮在生成中变为 ■ 停止：`stopRequest` 调用模型层中止函数、保留已生成的部分内容（无内容时显示“已停止生成”并标记停止样式）、不保存问答笔记，迟到响应/异常不会覆盖已停止消息。销毁面板时同步中止请求。
- **设置页**：AI 卡片增加“模型配置”选择与新建/删除、配置名称、服务商/协议选择、Temperature、最大输出 Token、推理强度，以及协议说明提示；切换服务商时自动带入该预设的默认地址/模型，旧版字段 ID 全部保留，`bindTranslate` 改为通过运行时 `getAIProfiles/saveAIProfiles/getAIProviders` 读写档案（旧运行时可回退旧偏好）。
- **自动验证**：44 套 `test-*.js` 全部通过。新增 `test-ai-client.js`：档案迁移/保存/旧偏好镜像/去重、服务商识别、四协议端点与请求体、OpenAI/Anthropic/Gemini/Ollama 流式分片解析（含分片跨事件、`[DONE]`、NDJSON、思考内容与 usage）、非流式 JSON 回退、401 错误与 `onController` 中止、bootstrap `callAIChat` 流式/非流式/无 fetch 回退集成；`test-reader-assistant.js` 新增流式占位、增量与思考过程渲染、完成 Markdown 渲染、停止中止与迟到异常隔离回归；`test-preferences-ui.js` 新增设置控件与绑定断言。JS 语法、manifest JSON、CSS 括号平衡通过。
- **验证边界**：未在运行中的 Zotero 完成 0.90.0 包安装后的实机流式对话/设置页操作验收；流式依赖 Zotero 主窗口 `fetch`/`ReadableStream`/`AbortController`（已按 llm-for-zotero 采用的同类机制实现，并在 Node 中用真实 `ReadableStream` 验证），真实 Zotero 环境的流式首字/停止/设置页交互需安装 0.90.0 后确认；Anthropic/Gemini/Ollama 协议按各官方接口格式实现，未对真实外部服务发请求验证。

## 0.89.0：修复主界面 AI 页签点击后无内容（XHTML 文档面板模板丢失表单控件）

- **根因（Zotero 10.0.11 实机诊断）**：主窗口是 `application/xhtml+xml` 文档；chrome 中 `doc.implementation.createHTMLDocument("")` 得到的伪 HTML 文档在 `innerHTML` 解析时会丢弃 `<select>`/`<button>`/`<input>` 等表单控件（实测只剩 div/span/textarea 等）。主界面面板模板因此缺少会话下拉、提示词下拉、上下文下拉、发送/新建会话/提示词库/关闭等按钮与输入框，`create()` 在 `conversationEl.addEventListener` 处抛错（`reader-assistant.js:1773`），点击 AI 页签只注入样式并留下隐藏的残缺面板，界面上什么都不显示；0.87.0 之前主界面面板实际上也一直缺这些控件。另外 XHTML 文档的 `innerHTML` 按 XML 片段解析，AI 回答 Markdown 中的 `<br>`/`<hr>` 会报语法错误。
- **修复**：`reader-assistant.js` 新增 `createTemplateDocument(doc)`：非 HTML 文档优先用 `DOMParser().parseFromString("<!doctype html>…", "text/html")` 得到真正的 HTML 文档来构造面板模板（失败才退回 `createHTMLDocument`）；新增 `setRichHTML(doc, element, html)`：非 HTML 文档的 Markdown 气泡改用 DOMParser 解析后 `importNode` 导入节点，HTML 文档仍直接 `innerHTML`；创建面板前清理同 ID 残留面板避免重复 ID；会话下拉、输入框、宽度拖动条等事件绑定加空值保护。
- **实机验证**：通过 Zotero 工具 → 开发者 → Run JavaScript 在主窗口隔离作用域加载工作区 `reader-assistant.js`（未覆盖已安装扩展）：面板挂载到 `#zotero-item-pane`，`display:flex`、320×987（357px 信息面板减 37px 图标列），含 3 个 select、13 个 button、3 个 textarea；show 后 `#zotero-item-pane` 带 `upra-ai-active`、原生内容 `visibility:hidden`；close 恢复、再 show 正常；带表格/`<hr>`/`<br>` 的 Markdown 回答在 XHTML 文档中正常渲染；诊断面板、样式与事件已清理，未向外部 AI 发送请求。
- **验证边界**：43 套 `test-*.js` 全部通过（`test-reader-assistant.js` 新增：非 HTML 文档经 DOMParser 解析模板的计数断言、XML 文档面板保留全部 select/button/textarea 控件断言、XML 文档 Markdown `<hr>`/`<br>`/表格渲染回归）；JS 语法、manifest JSON 通过。已在运行中的 Zotero 10.0.11 实机验证主界面面板创建/显示/关闭，但使用隔离作用域加载而非安装 0.89.0 包本身；完整页签点击路径、发送/附件/保存笔记按钮的实机交互需安装 0.89.0 重启后确认。

## 0.88.0：主界面 AI 成为信息面板内的 AI 页签（修复折叠/开关信息侧栏后的重叠与挤压）

- **AI 页签进入信息面板图标列**：主窗口 `#zotero-view-item-sidenav` 图标列末尾追加“AI 多文献分析”页签按钮（`universal-plugin-main-ai-tab`，20px `ai-pane.svg`，沿用原生 sidenav `.btn` 的 28px 尺寸、悬停、自定义图标变量与主题色），随窗口加载出现；Zotero 重建图标列后由 `MutationObserver` 自动补回。点击（或键盘 Enter/Space）激活 AI 视图；信息面板处于折叠状态时先自动展开。
- **AI 视图替换原生内容而非覆盖**：激活时 `#zotero-item-pane` 加 `upra-ai-active`，原生 `#zotero-item-pane-content` 以 `visibility:hidden` 隐藏（保留布局占位，供 Zotero 滚动/折叠/布局计算），AI 面板（`upra-main-dock`）占据信息面板内容区（左 0、右让出 37px 图标列、`overflow:hidden`），不再与原生内容或页签重叠。点击信息面板任意原生/插件页签（`.btn[data-pane]`）、面板 × 按钮或工具栏 ✦ 按钮即退出 AI 视图并恢复原生内容；再次点击 AI 页签或 ✦ 复用同一会话。
- **折叠修复**：信息面板折叠为 37px 图标列时（`#zotero-item-pane[collapsed="true"]`），AI 面板 `display:none` 随内容区一起隐藏，不再像 0.87.0 那样被压成 0 宽、把附件区/上下文等控件竖排溢出到图标列和文库列表上；重新展开后若 AI 仍激活则恢复显示；堆叠布局下方仍让出 37px。
- **工作流不变**：工具栏 ✦ 按钮、0/单选/多选文献、添加选中文献为附件、主界面独立提示词库、上下文模式、内嵌提示词、输入框高度、问答保存条目笔记、状态保存 `assistant-main.json` 与关闭后复用会话全部保留。
- **验证边界**：43 套 `test-*.js` 全部通过（`test-reader-assistant.js` 新增 Zotero 10 风格信息面板 DOM 的 AI 页签创建/点击激活/原生页签退出/折叠展开/重建补回/键盘激活/卸载清理回归与 CSS 规则断言，并更新内嵌面板 `upra-ai-active` 断言）；根目录 JS 语法、manifest JSON、CSS 括号平衡通过。未在运行中的 Zotero 实机安装验收新页签与折叠布局；停靠依赖 Zotero 10 主窗口 `#zotero-item-pane` 与 `#zotero-view-item-sidenav`，缺少 sidenav 时页签不出现但工具栏 ✦ 仍可打开面板。

## 0.87.0：主界面 AI 内嵌右侧信息面板、阅读/主界面提示词分开配置、提示词单页编辑

- **主界面 AI 移入右侧信息面板**：不再使用主窗口浮动面板；AI 多文献分析以停靠形式嵌入 `#zotero-item-pane`（右手边原生信息面板内容区，右侧保留 37px 原生 sidenav 图标列），覆盖信息面板原内容区并可随时关闭。点击主工具栏 ✦ 按钮可打开/隐藏该停靠面板；信息面板折叠时会自动展开；面板打开期间无选中条目、单选或多选文献均可正常使用，不会因切换到消息/批量提示状态而消失。附件标签、添加选中文献、主界面提示词下拉、上下文模式、内嵌提示词、输入框高度、问答保存条目笔记等交互与阅读器侧栏一致；关闭后再次打开复用同一会话。
- **阅读界面/主界面提示词分开配置**：本机偏好拆为 `remarks-column.assistant.prompts`（阅读器右侧 AI 助手）与 `remarks-column.assistant.prompts.main`（主界面 AI 多文献分析）；主界面独立默认提示词为“对比所选文献 / 归纳共同结论 / 比较研究方法 / 提炼研究空白”。两个侧栏分别读写自己的提示词库，互不覆盖；`getAssistantPrompts/setAssistantPrompts` 兼容旧调用并支持 `"reader"|"main"`。
- **设置页提示词改为紧凑列表 + 单页弹窗**：提示词库卡片新增“阅读界面 / 主界面”切换标签；下方不再直接摆放大段提示词 textarea，而是紧凑条目（名称 + 单行摘要 + 编辑 + 删除）。点击条目或“编辑”打开覆盖式单页弹窗，只有名称输入与大幅提示词内容框、保存/取消按钮（Ctrl+S 可保存）；“新建提示词”同样打开空白单页，保存后写回当前标签对应范围的偏好；“删除”带确认；“恢复默认提示词”只恢复当前范围。
- **验证边界**：43 套 `test-*.js` 全部通过（新增/更新测试：bootstrap 主界面停靠挂载到 `#zotero-item-pane`、切换隐藏/复用同一面板、XUL/XML 导入、主界面独立提示词下拉、阅读/主界面提示词偏好互不覆盖、设置页双标签与弹窗控件）；JS 语法、JSON、XHTML 校验通过，jsdom 初始化设置页验证标签切换、弹窗编辑保存及两个范围分别持久化。未在运行中的 Zotero 实机点击验收停靠面板覆盖位置/尺寸与弹窗视觉，需安装重启后确认。
## 0.86.0：主界面 AI 侧栏在 XUL 文档中打开

- **根因**：Zotero 主窗口是 XUL/XML 文档，直接用 `panel.innerHTML = ...` 写入含 HTML 空元素/布尔属性的面板模板会触发 XML 解析失败（或 XUL 根元素没有 `style` API），导致 `create()` 在挂载前抛错，所以点击主界面 ✦ 按钮仍无面板出现。
- **修复**：非 `text/html` 文档中先在 `document.implementation.createHTMLDocument("")` 用 HTML 解析器生成样式与面板模板，再 `doc.importNode(panel, true)` 导入 XUL 文档并挂载到 `#zotero-pane`；面板宽度、顶部间距等 CSS 变量同时写到面板自身与可用根元素，XUL 根无 `style` 时不再报错；打开标记在无 `body` 时写到 `documentElement` 属性；工具栏命令增加异常日志。
- **验证边界**：43 套 `test-*.js` 全部通过；`test-reader-assistant.js` 新增真实 `application/xml` 的 XUL 窗口（无 `body`）回归：导入后面板挂载到 `#zotero-pane`、HTML 命名空间正确、样式与控件可查询、面板自身 CSS 变量生效、关闭/销毁清理正常。未在运行中的 Zotero 实机点击验收，需安装重启后确认。
## 0.85.0：主界面 AI 侧栏、阅读器工具栏与视图组功能修复

- **主界面 AI 侧栏点击无反应修复**：Zotero 10 主窗口是 XUL 文档、没有 `document.body`。`openMainAssistant` 改为检查 `documentElement`；AI 面板挂载到 `#zotero-pane`（文库标签页容器）而非 `body`；在非 HTML 文档中用 `createElementNS(XHTML)` 创建面板节点、把宽度/顶部变量与打开标记写到根元素或属性，避免 `doc.body` 为空导致点击抛错。主界面点击 ✦ 按钮即可打开右侧多文献 AI 面板。
- **阅读器插件功能不显示修复**：`ensureReaderToolbarButtons` 不再要求事件发生时已能在文档中查询到 `.toolbar/.custom-sections`，只要 Zotero 提供 `append()` 就无条件把翻译、AI、笔记三个按钮注入 React 自定义区域（官方事件路径）；同时以全局 `MutationObserver` 观察阅读器文档，初次渲染后 120/500/1500ms 再补查，事件 `doc` 缺失时回退 `reader._iframeWindow.document`，并隔离目录缓存注入等异常，确保进入阅读器时三个入口稳定可见、点击可打开对应面板。
- **视图组 / 列视图加载失败修复**：报错 `cssRules[styleIndex] is undefined` 源于旧 `applyView` 先直接改写列对象并调用 `VirtualizedTable._columns.onResize`，而样式规则索引表未重建或与新的列集合不一致。现改为只调用 `_storeColumnPrefs(prefs)` 写入列偏好（含 hidden/ordinal/width），再由 Zotero 原生 `_resetColumns()` 重建列集合与样式表并刷新，避免对过期 `_columnStyleMap` 写 `style`。
- **验证边界**：43 套 `test-*.js` 全部通过（新增主窗口无 body 时 AI 面板挂载测试、无 `.toolbar` 时通过 `append()` 注入三个阅读器按钮测试、视图组应用只触发 `_resetColumns` 测试）；根目录 JS 语法、JSON、XHTML 校验通过。未在运行中的 Zotero 实机安装验收点击/布局，需安装重启后确认。
## 0.84.0：英文加粗/斜体标题与附录表格识别、AI 解析兜底、设置页侧栏导航

- **解析策略**：先由确定性版面解析器保留原文与坐标完成表格/标题识别；解析完成后运行结构质量检查（标题占比异常、标题内容异常、章节标题并入正文、表格缺少单元格、作者单位混入正文）。检测到异常且已配置 AI 接口时，自动调用共享 AI 做结构校验（只通过单元 ID 分组、不改写文字、核对每个 ID 恰好一次，失败保留原解析）；未配置接口时提示可手动点击“AI 解析校验”。正常解析不会自动发送全文。
- **AI 提示词加强**：`reviewPrompt` 与 `AI正文排版提示词.md` 同步更新，明确加粗/斜体/全大写短行（INTRODUCTION、BACKGROUND AND RATIONALE、METHODS、Methodological approach、Festival co-design 等）必须独立标为 heading、不得并入正文；表格/图/公式单元整体保留，表格文本不得标为 heading；排除作者、带数字上标单位（1Eurac Research…）、邮箱、页眉页脚、基金、收稿日期与参考文献。阅读面板按钮更名为“AI 解析校验”。
- **英文标题识别（parserVersion 9）**：`textItems` 识别每行全部字体是否加粗/斜体，新增同字号加粗章节标题、斜体小标题与附录标题识别；避免全大写/加粗/斜体行被并入后续正文。中文编号/引号内逗号/跨行标题规则保留，并继续排除图表题注误判。
- **表格识别修复**：表题支持 `Appendix 1` / 附录 / 附表 / Supplementary Table 等前缀；合并相邻双线表框，正确区分表头分隔线与顶线；有逐行横线的表格直接以横线作为行边界并保留表头行（支持 Appendix 1 这类 4 列表格）；三线表按首列换行锚点推断行并过滤括号/小写续行，修复 Table 1 仅剩表题、单元格为空的问题；表格行包含表头后渲染器可正确输出 `<thead>`/首行表头。附录/补充材料在参考文献之后不再被 `excluded` 状态误删。
- **附录页与单位过滤**：当某页中位字号明显大于全篇正文字号（如附录用 12pt、正文 9pt）时改用本页字号，避免整页文字被当成标题；“1Eurac Research, 2Department…” 一类数字上标作者单位块从正文剔除。旧缓存若含中文或质量检查发现异常，升级后自动备份并重解析；其余正常旧缓存继续复用。
- **设置页继续优化**：顶部横幅增加“即时生效”标签；左侧新增吸顶分组导航（AI 与助手 / 阅读与笔记 / 文库与整理 / 同步与配置）与滚动高亮（scrollspy），右侧为卡片内容区；窄窗口自动折叠为顶部横向胶囊导航。卡片增加分组圆点标识、悬停边框过渡与更紧凑间距，AI 提示文案精简。
- **验证边界**：43 套 `test-*.js` 全部通过（新增英文加粗/斜体标题、附录双线表与行边界、质量检查与自动 AI 兜底、可疑旧缓存自动重解析、设置页侧栏导航断言；jsdom 初始化设置页确认 4 分组、13 卡片、12 导航链接与滚动高亮）。另用 Node 加载 Zotero PDF.js 实测用户截图同篇 16 页英文 PDF：89 段、20 个标题（含 INTRODUCTION、BACKGROUND AND RATIONALE、METHODS、Methodological approach 与斜体 Festival co-design/Festival co-production/Harvesting）、2 个表格（Table 1 为 13×3、Appendix 1 为 10×4，均含表头与单元格）、3 个 figure，质量检查无异常，作者单位未泄漏，第 16 页附录 2 不再整页误判标题。未安装覆盖当前扩展，未在真实 Zotero 中实机验收新设置页布局与 AI 自动兜底交互；AI 输出质量仍取决于所配置模型。
## 0.83.0：设置页布局优化与功能分区

- **分组卡片布局**：设置页改为 4 个功能分组（AI 与助手 / 阅读与笔记 / 文库与整理 / 同步与配置），顶部快捷导航吸顶显示；卡片采用两列自适应网格，宽卡片（AI、提示词库、Obsidian、外部阅读器、文库列）占满整行，短卡片两两并排，减少纵向滚动与半空行。
- **精简说明文字**：移除顶部说明、长篇功能说明面板与重复提示，只保留每张卡片一句简短说明和必要的操作提示（如占位符列表、去重/归档注意事项、OpenCode Go 与批量解析一行提示）；所有设置分区、控件 ID、默认值与绑定逻辑保持不变。
- **关键区域重排**：AI 接口改为 2×2 紧凑表单；提示词库由纵向大卡片改为两列网格，每个提示词压缩为“名称 + 删除”一行与内容输入框；Obsidian 拆为左右两栏（左：库路径/子目录/模板/占位符，右：侧栏 YAML 字段、自定义字段与恢复按钮）；外部阅读器改为三列卡片并采用标签在上、输入框与浏览按钮同行的紧凑布局；Style 功能列表与主页开关改为两列；阅读器颜色编辑器、去重、排序、编码、右键菜单与跨设备同步均采用紧凑卡片。
- **验证边界**：43 套 `test-*.js` 全部通过（更新 `test-preferences-ui.js` 校验四分组、两列网格、无大段说明面板，全部原有控件 ID 与绑定保留）；根目录 JS 语法、JSON/XHTML 校验通过，并在 jsdom 中初始化设置页确认提示词 4 行、笔记字段 5 项、阅读器 3 张卡片、排序 3 行与 13 张卡片正常渲染。未在真实 Zotero 中实机验收新布局，窄窗口下的折行与滚动需安装后确认。
## 0.82.0：中文论文识别修复、AI 表格渲染与提示词库、解析后自动对照与图片放大

- **中文解析修复（parserVersion 8）**：读取 PDF.js 字符实际字体名与粗体信息，新增中文编号标题识别（允许引号内逗号，如“多方筹措，量力而行”）、常见中文标题词、跨行标题合并（同字体/左对齐的续行并入上一标题），并排除“图/表”题注被字体规则误判为标题。正文大小改为按整篇文献字数加权估计，避免参考文献页小字较多时把正文行误判为标题或拆散段落。新增中文空格与格式规范化：去除中文与中文/数字/英文之间的多余空格、千分位空格（5 818 → 5818）、中文标点邻近空格；中文段落内英文直引号成对转为中文弯引号；跨行/跨栏拼接改用中英文混排规则。页脚元数据（收稿日期、基金项目、作者简介、第一作者、中图分类号、文献标识码、文章编号、DOI 等）与页面底部小字脚注从正文剔除，中文摘要/关键词标记角色，参考文献标题兼容中文冒号。中文旧缓存（parserVersion<8 且含中文）打开时自动备份并重新解析、尽量迁移已有译文；英文旧缓存仍按原规则提示手动“更新匹配”。
- **AI 回答支持 Markdown 表格**：`renderMarkdown` 支持 GFM 管道表格（表头、分隔行 `:---:` 对齐、行内加粗/代码/链接），输出可横向滚动的 `.upra-table-wrap` 表格并做安全转义；修复 AI 回答把表格原样显示为竖线文本的问题。
- **提示词库替代快捷卡片**：删除 AI 侧栏顶部“总结当前页面 / 解释核心概念”快捷卡片，改为“选择提示词”下拉 + 发送、新建、修改、删除按钮；支持侧栏内直接编辑提示词名称与内容。提示词库保存在本机偏好 `remarks-column.assistant.prompts`，阅读器侧栏、主界面多文献侧栏和设置页共用；设置 → 万能插件 → AI 与全文翻译新增“AI 提示词库”面板，可新建、修改、删除与恢复默认。默认包含总结本文内容、总结当前页面、解释核心概念、分析研究方法；选择“总结本文内容”类提示词时上下文会覆盖摘要与全文均匀抽样段落。
- **解析后自动展示对照页**：阅读面板默认模式改为“对照”，打开已解析/新解析的论文后直接展示左侧原文与右侧阅读内容。
- **图片识别更精确并可点击放大**：修正矢量图边界计算与“图/表”题注合成（合并同一行“图 + 编号 + 中文标题”，优先处理中文题注、把下方英文 `Fig./Table` 题注并入图区，避免英文题注先占用图形框），扩大候选形状范围并纳入图内文字标签；新增 `assetBox` 仅裁切图形主体（不含题注）用于生成预览并纳入图片缓存键，图形/题注整体框仍用于定位原文。点击图表预览图打开全屏放大层，支持点击切换原始尺寸/适应窗口、点击空白或 Esc 关闭。
- **验证边界**：43 套 `test-*.js` 全部通过（新增 `test-reader-chinese.js` 覆盖中文标题/折行/空格/引号/元数据/脚注/整篇正文字号与矢量图边界；扩展 `test-reader-assistant.js` 覆盖 Markdown 表格与提示词增删改查；`test-reader-layout.js` 验证默认对照与点击放大；`test-reader-parse-cache.js` 验证中文旧缓存自动重解析；`test-obsidian.js`/`test-preferences-ui.js` 验证提示词偏好与设置控件）。另以 Node 加载 Zotero 自带 PDF.js 对用户截图同篇 11 页中文 PDF 实测新解析：标题 14 个（含 4.1 引号逗号标题与跨行标题）、矢量图 1 个且裁切框覆盖完整图形、元数据/脚注泄漏 0、中文空格/直引号问题 0。未安装覆盖当前 Zotero 扩展，未做真实 UI 布局与设置页交互验收。
## 0.81.0：工具栏图标常驻、笔记侧栏 YAML 字段表单、AI 上下文/提示词/输入框高度、主界面多文献 AI

- **阅读器工具栏图标消失修复**：不再把按钮从 Zotero 原生自定义区域搬到 React 管理的中间工具区；按钮始终通过 `renderToolbar` 的 `append()` 放入 `.toolbar .end .custom-sections`，并为每个阅读器文档安装 `MutationObserver`，工具栏重渲染或节点被清空时自动补回翻译、AI、笔记三个图标（关闭标签/插件卸载时释放观察器）。
- **笔记侧栏改为 YAML 字段表单**：仍按 Obsidian 固定模板生成完整笔记，侧栏不再显示整篇 Markdown 编辑器，而是只显示所选 YAML 字段的输入框（默认为研究问题、方法数据、核心结论、我的判断、标签 `tags`）。编辑字段后自动保存并导入 Obsidian，只替换对应字段行，保留模板正文、其他 YAML 字段和原有写法；多行内容写为块标量，标签写为行内列表，缺失字段在填写时插入 frontmatter。支持恢复模板（按模板重新生成整篇）与手动保存。
- **设置页自主选择笔记字段**：设置 → 万能插件 → Obsidian 文献笔记新增字段勾选列表，自动列出默认五项、当前模板 YAML 中检测到的字段以及已选字段；支持添加自定义字段、恢复默认字段，保存在本机偏好 `remarks-column.obsidian.noteFields`，无需改代码即可调整右侧笔记侧栏。
- **阅读器 AI 侧栏增强**：输入框上方新增可拖动的小横条，可上下调节输入框高度（方向键微调、双击恢复默认，高度随会话状态保存）；新增上下文来源选择“根据本篇 PDF / 根据划线 / 不依据文献”，划线模式读取 PDF 高亮/下划线批注及批注评论；“提示词”按钮展开内嵌提示词输入框，内容作为系统提示合并到请求。每次成功回答写入对应文献条目的 Zotero 子笔记（问题 + Markdown 答案 + 上下文/模型/来源），侧栏气泡下方显示保存结果。
- **主界面 AI 多文献分析侧栏**：文库工具栏新增 `ai.svg` 图标按钮，在主窗口右侧打开可调宽度的 AI 面板。先在文库中选中多篇文献，再点“添加选中文献”，文献以附件标签（chips）列出并可移除，不会写入或占用输入框；提问时组合各文献元数据与按问题检索的正文片段（或划线），回答同时保存为每个附加条目的子笔记。会话、附件与提示词设置保存在 profile 的 `universal-plugin-reading/assistant-main.json`。
- **验证边界**：42 套 `test-*.js` 全部通过（扩展 `test-reader-assistant.js` 覆盖工具栏观察器/自定义区域、YAML 字段读写、上下文模式、内嵌提示词、输入框高度、主界面附件与问答笔记；扩充 `test-reader-study-adapter.js`、`test-obsidian.js`、`test-preferences-ui.js`）；根目录 JS 语法、JSON/XHTML 校验通过。未安装覆盖当前 Zotero 扩展；工具栏图标恢复、设置页字段勾选、笔记表单写入 Obsidian、主界面多文献侧栏与条目笔记需安装重启后在真实 Zotero 10.0.11 中验收，未向外部 AI 发送测试请求。

## 0.80.0：阅读器目录、右侧 AI 助手与笔记、条目右键翻译标题、分类计数修复

- **解析目录注入 Zotero 原生“目录”**：阅读面板解析完成后由 `buildReaderOutline` 从解析数据生成章节树（过滤摘要/关键词/作者/图注/正文句子等非标题，合并折行标题，按编号或层级还原缩进），并把归一化坐标换算为 PDF 原生矩形后写入阅读器原生目录（`view.setOutline` + `_updateState`）。打开已解析 PDF 时自动从最新缓存恢复目录；阅读面板工具栏新增“目录”按钮，可随时重新显示并切到左侧目录，点击章节直接跳转。仅处理缓存中已有解析数据的论文，不额外解析或轮询。
- **右侧 AI 助手（Agent）**：阅读器工具栏新增 AI 按钮，在阅读器右侧打开可拖拽宽度、可切换标签的面板，与译文/原文/对照视图并排适配。AI 共用“设置 → 万能插件 → AI 与全文翻译”的 API 地址、密钥、模型与目标语言；提供“总结当前页面”“解释核心概念”快捷卡片，以及自由提问、引用选中文字、对话下拉与新建会话。回答基于当前论文的标题/作者/摘要与解析正文按问题检索相关段落，越界或缺少配置会提示去设置页；当前页跟随 PDF 当前页或重排模式下可见段落所在页。支持 Markdown 展示、停止请求；每个附件的对话保存在 profile 的 `universal-plugin-reading/assistant-*.json`，不会自动发送论文内容。
- **右侧“笔记”标签**：与工具栏 Obsidian 联动笔记使用同一 vault、文件夹与固定模板（`{{title}}`、`{{authors}}`、`{{abstract}}` 等占位符），右侧直接编辑并自动保存/导入到 Obsidian，新建或续写已有笔记；支持手动“保存并导入”（Ctrl+S）、恢复模板与自动导入开关，不创建也不依赖 Zotero 原生笔记。
- **条目右键“翻译标题（AI）”**：条目右键菜单新增“翻译标题（AI）”，对所选普通文献调用与标题翻译相同的 AI 配置，把结果写入 Extra 的 `titleTranslation` 并显示在标题列；该入口同时登记到右键菜单管理器，可单独显隐。
- **分类条目数修复**：Zotero 10 分类树实际绘制调用挂载后 `VirtualizedTree` 的 `_jsWindow.renderItem`，旧补丁只改实例属性 `collectionsView.renderItem` 并以错误的 `this` 调用 `getRow`，导致数量不显示。现同时补丁 `tree._renderItem` 与宿主 `renderItem`、用闭包视图调用 `getRow(index)`，树尚未就绪时重试，已存在原生计数时不重复追加；卸载时恢复原方法。
- **验证边界**：42 套 `test-*.js` 全部通过（新增 `test-reader-assistant.js` 覆盖目录树的过滤/层级/折行合并、右键菜单登记、上下文检索与消息构造、jsdom 下 AI/笔记面板交互，并扩充 `test-library-style-runtime.js` 的虚拟化分类树与 `test-obsidian.js` 的读写接口）；根目录 JS 语法、JSON/XHTML 校验通过。未安装或覆盖当前 Zotero 扩展，目录注入、右侧面板布局、右键菜单与分类计数需安装重启后在真实 Zotero 10.0.11 中验收。

## 0.79.0：设置页美化、批量预解析、OpenCode Go 与标题翻译联动

- **设置页美化**：设置主页改为顶部渐变横幅、快捷分区导航和卡片式分区，统一下拉框、输入框、按钮与提示样式；勾选项改为开关控件，并跟随 Zotero 明暗主题。文库列的 8 项功能由脚本渲染成带说明的列表行；所有原控件 ID、默认值和绑定逻辑保持不变。列设置弹窗同步美化为带头部说明、中文标签、滑块数值显示与单项恢复默认的布局。
- **主工具栏“批量解析”**：原主工具栏翻译图标入口改为“批量解析”（`parse.svg`）。可多选含 PDF 的文献或 PDF 附件，逐篇在隐藏预览中借 PDF.js 解析并写入与阅读面板相同的 `profile/universal-plugin-reading` 缓存；已有同 PDF、同目标语言的有效缓存（包括旧 `parserVersion`，与面板复用规则一致）直接跳过；PDF 变化时先备份旧缓存再覆盖，并从条目下历史存档迁移仍能完整匹配的译文。显示进度窗口，解析中再次点击按钮可停止；不打开阅读标签、不创建笔记或修改 PDF。
- **阅读面板清理**：根据“自动保存”的要求，移除阅读面板中的“存档解析/译文”按钮；翻译完成、单段更新与 AI 排版校验后的自动存档逻辑保留。阅读面板的“全文翻译”按钮与四视图继续保留。
- **OpenCode Go 适配**：`normalizeTranslateApiUrl` 识别 `https://opencode.ai/zen/go/v1` → `/v1/chat/completions`、`https://opencode.ai/inference/go` → `/openai/v1/chat/completions`、`https://opencode.ai/zen/go` → `/v1/chat/completions`，并保留其他接口原有补全规则。对 `opencode.ai`（及提示缺少会话头的代理地址）自动附加稳定的 `x-opencode-session: ses_…`（同一篇文献/同一批题名的多批请求共用会话 ID，便于路由与提示缓存）和专用 `User-Agent: zotero-universal-plugin/<版本>`；解析 401/400 的 JSON 错误详情并显示，兼容数组形式 `content`。设置页增加密钥显示/隐藏按钮和 OpenCode Go 填写说明。
- **共享 AI 配置与标题翻译**：设置分区更名为“AI 与全文翻译”，明确同一份 API 地址、密钥、模型和目标语言供全文翻译、标题翻译、AI 排版校验及后续 AI 功能使用，并通过 `Zotero.UniversalPluginRuntime.ai` 暴露共享调用入口（`getConfig`、`isConfigured`、`chat`、`translateText`、`translateTitles`）。标题列头右键新增“翻译选中条目标题（AI）”；按标题翻译快捷键切到译文显示时，会为所选且缺少 `titleTranslation` 的条目调用同一 AI 配置翻译并写入 Extra 的 `titleTranslation`（保留其他 Extra 行），结果直接显示在标题列，与 Style 的 `titleTranslation` 数据兼容。已有译文默认跳过，`force` 可强制重译；接口失败或返回无法对齐时不写入、保留原数据。
- **卡顿减负**：文库列模块缓存各资料库的标签颜色映射；文库/群组等重型条目计数加入 60 秒缓存；分类计数与分类树刷新合并为 350ms 防抖，并忽略子笔记、批注、子附件的增删及标签/一般设置变更，避免保存译文存档、划线或归档时反复整树刷新与全库枚举；标题列仅在启用 Emoji 星标时计算评级。批量解析逐篇串行并让出主线程。以上为低风险减负，不宣称彻底消除所有长帧。
- **验证与边界**：41 套自动测试全部通过，新增 `test-ai-opencode.js`、`test-batch-parse.js`、`test-preferences-ui.js` 并扩展 `test-library-style-runtime.js`。设置页通过静态浏览器预览确认布局与原有脚本渲染无报错；未在正式安装的 Zotero 中覆盖安装并重启验收，隐藏预览批量解析与标题翻译菜单/快捷键仍须在实机按下方入口核对；未使用用户 OpenCode 密钥发送真实论文或翻译请求，仅以无效密钥探测确认 OpenCode Go 路径与 `x-opencode-session` 必需性。
- **真实 UI 验收入口**：从文件安装并完全重启后：① 打开“设置 → 万能插件”，检查新布局、开关、快捷导航与各分区，右键列头打开列设置检查滑块与中文标签；② 在文库多选若干含 PDF 的文献点工具栏“批量解析”，观察进度窗口，解析完成后打开其中一篇 PDF 点“对照”，应直接读取已保存解析且面板不再显示“存档解析/译文”；③ 在“AI 与全文翻译”点“测试连接”，确认为 OpenCode Go 成功；④ 选中若干缺少标题译文的文献按快捷键 `Ctrl + Alt + T`（或标题列头右键“翻译选中条目标题（AI）”），确认 Extra 新增 `titleTranslation` 且标题列显示译文。
- **包**：`dist/zotero-universal-plugin-0.79.0.xpi`，46 文件，185822 字节，SHA-256 `24f4690017eb60a1638e55190b2a42e3446162a9177cbbafd6c46fd225f255f2`。本轮未覆盖正式安装；0.78.0 包保留回滚，批量解析覆写旧缓存前保留 `.pre-0.79.0.bak`。

## 0.78.0：译文滚动与 Style 列功能

- 阅读层取消按滚动临时展开段落的 `content-visibility`，改为稳定段落布局和独立绘制边界。正文高度变化只使定位锚点失效，不再重写 PDF 布局；未变化的批注不重复擦除、绘制；图表 PNG 改为异步编码，保留既有磁盘预览格式。阅读标签打开时合并隐藏文库的重复行绘制，数据与选择状态继续由原生更新，返回文库一次补画，不丢弃通知。默认独立滚动仍保持关闭联动，不需要重新解析或重译。
- 设置 → 万能插件 → **文库列与视图（Style 功能）**：标题列、期刊标签列、创作者列、评级列、状态列、视图组、分类下条目数、出版物列，共八项。总开关默认关闭，避免与现有 Style 重复。先点“导入 Style 显示设置与进度”，停用 Style 后再启用这里；不卸载 Style，不修改它的偏好或存储。正式安装前保留 0.77.0 回滚包。
- 标题、创作者、出版物增强原生列；期刊标签、评级、状态注册为可在原生列选择器中勾选的列。**右键对应列名 → 列设置**，支持 Set、Cancel 和逐项恢复默认。标题：Color、Opacity、Tags、Emoji、Translate；创作者：Format、Slices、Join；出版物：Fields；评级：Selected Star、Unselected Star、Padding。标题翻译快捷键可在设置页修改，默认 Ctrl + Alt + T；0.78.0 仅切换已有 `titleTranslation`，0.79.0 起切换为译文时会用共享 AI 配置翻译所选缺失标题。
- 期刊标签支持 EasyScholar / Garden、各自 API Key、Fields、Aliases、Map、Rank Colors、Default Color、Text Color、Sort By、Opacity、Margin、Padding；需在列设置填写自己的密钥。按来源和别名保存本机缓存，缺失期刊异步查询，点击标签主动更新，失败请求延后重试；没有密钥不请求。不自动复制 Style 的账户信息或密钥。
- 评级读取 Extra 的 `rate` 或未染色的 ⭐ 标签，支持两种保存位置。点相同等级清空；原有 DOI、Extra、一般标签和染色星标保留。状态按原生有色 `/状态` 标签显示，点击或键盘打开菜单，可选择、清除、创建及应用到选中条目；写入使用 `saveTx()`，不可编辑文库不写入。
- 视图组在任一列头右键中新增、应用、更新、删除，保存名称、顺序、说明、快捷键，以及列显隐、宽度和排列；工具栏圆点快速切换。导入时转换 Style 的列键，保留已缺失插件的设置，并消除列顺序冲突。分类计数异步缓存，含子分类计数遵循 Zotero 原生“递归显示子分类”设置，不在每次绘制中重查文库。
- 显示设置、评级和状态沿用已有数据；导入按钮读取 Style 可用的阅读进度与本地期刊缓存，保存到本插件自己的 profile JSON。阅读进度每 10 秒记录一次当前页；窗口失去焦点不记录，静止超过 60 秒停止累计，不触发后台文库刷新。打开文库时再绘制进度。解析、译文、批注及旧存档保持兼容。
- 本版采用独立实现，未打包 Style 的原始脚本、付费模块或遥测。原生菜单与窗口已在 Zotero 10.0.11 隔离加载验收；模型接口和实际期刊服务未用个人密钥请求，更多期刊自定义评级与其他 Zotero 版本仍须按实际结果核对。不能据局部测试保证所有论文和整个软件始终零卡顿。
- 包：`dist/zotero-universal-plugin-0.78.0.xpi`，生成后从文件安装并完全重启。**本轮没有覆盖正式安装。** 详细行为和性能证据见 [核对记录](Style功能移植核对-0.78.0.md) 与工作记录。

## 复制条目链接

- 在 Zotero 主界面选中一篇普通文献，点击顶部工具栏的“复制条目链接”按钮。
- 剪贴板内容为 `[条目题名](zotero://select/...)` Markdown 链接；粘贴到 Obsidian 后可点击返回 Zotero 中的对应条目。
- 一次只处理一个普通文献条目，不复制批注、笔记正文或其他元数据；个人文库与群组文库分别生成对应链接。

## 生成 Obsidian 文献笔记

- 在“设置 → 万能插件 → Obsidian 文献笔记”中配置 Obsidian 库文件夹、笔记子目录和模板。库文件夹必须是已存在的绝对路径；子目录留空时保存到库根目录。
- 选中一篇普通文献，点击工具栏的“生成 Obsidian 文献笔记”按钮。插件直接写入 UTF-8 Markdown 文件，不要求 Obsidian 已启动。
- 默认模板包含题名、作者、年份、出处、DOI、原文链接、Zotero 返回链接、摘要、标签、Zotero 子笔记和“我的思考”分区。支持 `{{title}}`、`{{authors}}`、`{{year}}`、`{{publication}}`、`{{doi}}`、`{{url}}`、`{{abstract}}`、`{{tags}}`、`{{zoteroLink}}`、`{{zoteroNotes}}`、`{{itemKey}}`、`{{created}}` 等占位符。
- 文件名使用“题名 + Zotero key”，避免同名文献互相覆盖。重复点击会更新同一文件；覆盖前自动保存 `.bak` 备份。若目标文件不是本插件生成的，则自动改用 `-2`、`-3` 等后缀，避免覆盖用户笔记。
- 文件写入成功后，条目自动添加 `#Obsidian已笔记` 标签。标签保存失败时会明确提示，文件不会回滚。
- 文件检查、目录创建、写入与备份直接使用 XPCOM `nsIFile` 和原生文件流，避免 Zotero 10 的 `pathToFile()` 封装吞掉底层路径异常；中文库路径与题名均按原路径处理。构造 `nsIFile` 时显式请求接口，确保 `exists()`、`isDirectory()` 等方法可用。
- Obsidian 路径与模板只保存在本机，不进入跨设备同步配置。

## 连续正文重排、译文批注与条目存档（0.77.0）

- 解析结果、段落坐标和图表预览均保存到本机。重开直接读取原有解析，即使插件/解析器升级也不会自动重解析；只有首次打开、PDF 文件变化或点击“更新匹配”时解析。旧解析不因升级被丢弃，界面会提示可手动更新。阅读器中间的双栏图标打开阅读面板，默认采用**单栏译文、独立滚动**。原文、对照、重排仍可切换；双栏的“滚动同步”默认关闭，需要时手动开启。关闭同步时，阅读、选择与保存译文批注不带动原 PDF 跳页；“定位原文”和切回原文才主动定位。
- 滚动不自动请求 AI 对齐，也不反复提取 PDF 字符坐标；已有批注通过原文引用文字、页码与区域快速回显。原文字符坐标只在主动批注/定位时核对。独立滚动由浏览器按视口绘制段落；图片预留显示比例，优先读取磁盘预览缓存；首次预览在停止滚动后生成，离开屏幕后取消尚未开始的任务；翻译只更新有变化的段落。字号和分栏宽度仍可调整。
- 译文阅读文档与 Zotero PDF 的鼠标选区事件隔离，避免拖选被宿主清除。重排只显示连续原文，译文在“译文/对照”中阅读；不再显示原 PDF 分页标签或段末翻译按钮。仅保留“高亮”，开启后拖选原文或译文，或选中文字后用浮动工具条保存高亮与评论；批注仍通过 Zotero 原生 API 写入同一 PDF 附件，评论在原生批注侧栏管理，不在重排正文末尾追加译文或评论卡片。已有原生下划线在重排内以高亮回显，原 PDF 的批注类型不改动。已建立句子对应的译文直接使用缓存；旧译文缺少对应时，只在主动批注或点击“重试对齐”时调用当前配置的 AI。界面显示处理或失败原因，保留原译文。
- 解析保留标题、摘要、关键词与正文图表公式，排除作者/单位、联系方式、出版信息与参考文献；逐行先按基线还原，整行分离通讯作者、邮箱、出版日期与版权页脚，避免只删邮箱却留下姓名碎片；随后按缩进、行尾宽度、类型、栏位和标点判断段落边界，连续段落跨栏/跨页接续并保留逐行 parts 原文坐标；正文句子可越过中途插入的图表继续，图表作为完整块保留；冒号、分号和缩写不强制结束句子。过滤边缘作者/卷期页眉及重复边缘文字，统计报告中的数学字体不单独抽成公式或标题。摘要和关键词侧栏分别聚段，带明确页眉特征的期刊标志不进入重排。复杂跨页表格、扫描 OCR 与无编号公式仍需核对原版；图表/公式原版预览与表格行列保留。
- 翻译完成或主动停止后，在当前文献父条目下保存独立的 **HTML 译文存档**；也可用“存档解析/译文”保存只有原文和版面坐标、尚未翻译的解析。存档包含原文、已有译文、句子对应和版面坐标，可离线直接阅读；表格可读，图片/公式通过原文页链接核对。完整图像未嵌入历史 HTML。相同内容不重复生成附件，内容更新时另存新版本，旧文件不覆盖；没有父条目的独立 PDF 会提示先建立父条目。
- 本机阅读缓存仍保存于 profile/universal-plugin-reading。缓存缺失或损坏时，插件可从同一 PDF、同一语言的条目存档恢复，不重复调用翻译；损坏缓存覆盖前备份为 .pre-0.77.0.bak。版本升级后点击 **更新匹配**：先保留旧存档，重新解析当前版面，再从当前缓存和历史记录按完整段落、拼接段落或已保存的句子对应复用译文，不调用重译。不能完整匹配的内容仍可在历史 HTML 中阅读，不把部分译文猜配给新句子。
- 条目下的 HTML 是历史存档；继续批注与更新匹配时，打开原 PDF 的插件阅读面板。存档使用 Zotero 管理的附件目录与原生导入 API，不直接改数据库文件或覆盖 PDF。只导出白名单阅读字段，不包含接口密钥、Cookie 或批注私密配置。
- “AI 排版校验”保持手动触发：先保存旧解析，再按相邻页和长度分批发送原始行/区域单元及坐标，附前后段落上下文；AI 只返回按 ID 组织的段落与明确的非正文排除清单，不直接重写正文。每个 ID 必须恰好出现一次，漏项、重复、图表拆散或非法接续均拒绝；原文/坐标本地拼接，已有译文仅在完整匹配时复用。排除清单写入缓存及后续存档。旧解析器版本必须先“更新匹配”，避免把旧版错序文字直接送给 AI；不会隐式重解析 PDF。实际提示词见 [AI正文排版提示词.md](AI正文排版提示词.md)。失败保留旧排版。全文翻译仍须点击并使用当前 OpenAI 兼容配置。阅读和更新匹配本身不重新翻译。
- 既往版本已在隔离作用域验证中文拖选、原生写入回滚及实际译文存档读回；本版重点验证旧解析/图像缓存、增量去重和启动刷新合并。去重尚未在用户现有文库执行真实合并；正式安装后仍应验收批注永久保存、重开与新增重复条目处理。安装包为 dist/zotero-universal-plugin-0.77.0.xpi，安装后完全退出并重启 Zotero。

## 增量自动去重与启动（0.76.0）

- 设置 → 万能插件 → 自动去重，默认关闭。启用后仅检查新添加的普通文献，默认“始终询问”；支持保留新导入、保留已有、保留全部、始终询问四种处理，以及最早添加、最新添加、最近修改、最详细四种主条目规则。“保留新/已有”先限定主条目候选范围，再按规则选择；询问窗口显示本组数量。没有移植 Zoplicate 的原生重复条目标签计数视图。
- 按相同 DOI/ISBN，或足够长的相同题名、同年份与首位作者组合严格核对；不同 DOI 不合并。只在同文库、同类型且可编辑的普通文献间调用 Zotero 原生合并，保留附件、笔记、标签与文件夹关系；不遍历既有全库、不监控 PDF 内容。严格规则可能漏掉题录差异较大的重复。保留全部/取消不写入。已有 Zoplicate 时关闭其自动合并，避免两个插件同时处理新增条目。
- 新增通知仅排队，延后搜索和合并并逐组让出线程；修改标签等无关字段不重查。关闭插件清理排队任务。此设置仅在本机生效，不经隐藏配置笔记跨设备自动启用。
- 启动阶段先注册必要入口，界面功能延后初始化，配置文库读取继续延后；合并同一窗口尚未执行的初始化任务。批量恢复偏好只应用一次，未改变的配置不重建，连续设置变更合并刷新。未进行正式安装重启的全应用启动耗时对比，不能据此保证所有插件/论文均无卡顿。

## PDF 跨页批注合并

- 插件不再判断、裁剪或过滤连续选区。分别在第一页正文末尾和下一页正文开头建立普通高亮或下划线，因此页眉、作者及出版信息从一开始就不会进入批注。
- 在阅读器左侧批注列表中同时选中两条批注，右键选择“合并为一条跨页批注”。合并仅支持同一 PDF、相邻两页、相同类型且相同颜色的两条单页文字批注。
- 合并后保留前一页批注，并将后一页矩形写入 `position.nextPageRects`；两页正文文字按页序连接，标签取并集，非重复评论依次保留。后一页原批注被删除，因此列表最终只剩一条跨页批注。
- 合并是用户主动触发的写入操作，不扫描其他批注，也不处理未选中的非正文内容。位置不符合条件时停止并显示原因，不修改任一原批注。

## 用其他阅读器打开 PDF

- 在“设置 → 万能插件 → 外部 PDF 阅读器”中可配置三个阅读器，每个槽位独立保存显示名称、程序完整路径和启动参数（`@pdf` 代表 PDF 文件路径，默认 `@pdf`）；可用“浏览…”选择 exe。
- 选中一篇文献后，工具栏按配置顺序显示对应软件图标，点击哪个图标就用哪个软件打开 PDF。图标优先读取应用程序自身图标；无法读取时回退为通用外部打开图标。三个槽位全部配置后不再显示通用图标，未配置满三个时保留系统“打开方式”入口。
- 右键条目的“用其他阅读器打开 PDF”始终调用系统“打开方式”；Windows 可选择任意阅读器并设为默认，其他平台用系统默认程序打开。
- 旧版的单阅读器程序路径与参数会自动迁移到阅读器 1，原有配置不会丢失。程序路径只保存在本机，不参与跨设备同步。
- 示例：`C:\Program Files\SumatraPDF\SumatraPDF.exe`，参数 `@pdf`；或 Foxit，`--new-window @pdf`。exe 路径含空格时设置页可直接“浏览”选择，无需手动加引号。
- 仅打开本地已下载的 PDF 附件；不影响 Zotero 内的批注与元数据。建议外部阅读器不要直接修改 PDF 文件，以免与 Zotero 批注错位。

## 归档为已读

- 在“设置 → 万能插件 → 主页与文献”中启用“归档为已读”，并可选择“归档目标文件夹”。下拉列表列出当前资料库的文件夹，支持嵌套文件夹；配置按文件夹 key 精确定位，旧版按名称保存的配置仍可兼容。
- 点击顶部归档按钮或条目右键“归档为已读”时，先把选中文献标记为 `/Done`，再移动到所选文件夹，并从原文件夹移除。若目标就是当前文件夹，则只标记状态。
- 选择“仅标记为已读（不移动文件夹）”时，只添加 `/Done` 标签，不改变条目所属文件夹。默认目标仍为 `09_归档`；当前资料库不存在该文件夹时，可在设置页改选实际文件夹或选择仅标记。

## 批量管理标签与笔记

选中若干条目后点击顶部工具栏的批量管理按钮，弹窗只处理弹窗打开那一刻选中的条目及其子笔记，不影响其他条目。三个功能区上下固定排列，可整体滚动：

- 「添加标签」区：多行输入框支持分号、逗号、中文标点、换行或空格分隔，点“加入预览”或回车加入待添加列表；也可直接点选“已有标签”快速加入。点“添加到选中条目”批量写入，自动跳过已有同名标签。
- 「批量删除标签」区：列出选中条目上的全部标签及出现次数，支持搜索、全选当前结果和批量移除；未选中的条目不受影响，无引用的标签由 Zotero 自动回收。
- 「批量删除笔记」区：列出选中条目的子笔记（含已在回收站的，后者只展示不重复处理），支持搜索笔记内容或来源文献，确认后移入回收站，可随时恢复；不做物理擦除。
- 三个板块均常驻显示，不再使用顶部分页；内容区纵向滚动，各列表在固定高度内独立滚动，避免相互挤压。
- 添加、删除标签和删除笔记后，弹窗数据与侧栏标签计数会自动刷新；选择状态在搜索切换时保留。

## 突出作用分类管理

- 右键“突出作用”列表头 → **突出作用列设置 → 管理分类…**，打开独立弹窗。
- 弹窗内可直接新增分类、修改名称、选择颜色、删除分类，点击“保存”一次生效。
- 重命名会自动保留旧名称作为别名，已有条目仍能正确显示；删除分类不会擦除条目数据。

## 右键菜单管理

- 在“设置 → 万能插件 → 右键菜单管理”中可打开或关闭“启用右键菜单管理”。关闭后恢复所有菜单和分隔线的原始状态，并隐藏“右键菜单管理…”入口；已保存的勾选规则保留，重新启用后继续生效。
- 启用后，在条目右键菜单底部点击“右键菜单管理…”，或在设置页点“打开右键菜单管理…”。设置页只保留入口，功能勾选在独立弹窗中完成；该入口在功能启用期间始终保留，避免隐藏全部菜单后无法恢复。
- 隐藏菜单项后会自动折叠因此产生的首尾、连续和多余分隔线；恢复菜单显示时分隔线同步恢复。
- 插件隐藏使用独立标记与样式，不改写 Zotero 原生 `hidden` 状态；已有规则继续生效，不会因资料库、收藏夹、订阅或回收站场景切换而失效。
- 尊重 Zotero 每次重建菜单时设置的原生显隐状态（`hidden="true/false"`）。资料库、收藏夹、订阅等场景专属功能不会因恢复显示而被强行塞回其他场景，避免出现“只有图标、没有文字”的空白菜单项。
- 弹窗左侧按「条目 / 文件夹 / 回收站 / 标签 / 工具 / 阅读器批注」分类，右侧逐项勾选。只列出当前场景可见的功能；已被本插件隐藏的条目仍会保留在列表中，方便单独恢复。回收站专属的“还原条目”“从文献库中删除”“清空回收站…”统一归入「回收站」，不再混入普通条目或文件夹场景。
- 每项显示来源标签：`Zotero 默认`、`万能插件` 或已识别的具体插件名；第三方菜单未留下可验证标识时显示「第三方插件（未标识）」，不会误标为默认功能。
- 支持按功能名、场景或插件名搜索，也可筛选 Zotero 默认、插件或万能插件来源。“本类全部显示”只恢复当前场景，“全部显示”恢复所有场景。
- 可分别控制本插件的条目右键功能、文件夹“批注总览”和阅读器批注右键功能。条目右键入口包括批量管理标签与笔记、复制 PDF、复制条目链接；原归档、外部阅读器打开继续保留。
- 可扫描并管理 Zotero 原生菜单及其他插件的条目、文件夹、标签和工具菜单。点“刷新列表”重新读取当前菜单；其他插件的动态菜单需先在 Zotero 中实际打开一次才会出现。
- 勾选仅控制显示，不禁用、不卸载、不删除其他插件，也不改变对方设置。无 ID 的菜单按“菜单位置 + 名称 + 同名序号”识别；升级或重装对方插件后如标识变化，需重新设置。
- 总功能开关仍优先：例如关闭“批注总览”后，单独勾选其菜单也不会重新启用功能。
- 显示规则保存在本机，并纳入万能插件的跨设备同步配置。

## 工具栏图标

- 插件内置功能图标统一采用 [Lucide](https://lucide.dev) 线性图标（24px 网格、2px 圆角描边，显示为 16px），适配 Zotero 明暗主题；外部 PDF 阅读器按钮优先显示所配置软件自身的应用程序图标。
- 功能映射：归档→`archive`、复制 PDF→`copy`、复制条目链接→`link`、置顶→`pin`、编码→`code-xml`、排序→`arrow-down-up`、批量管理/清理→`eraser`、Obsidian 文献笔记→Obsidian 官方标志、对照翻译→`languages`、通用外部打开→`external-link`。
- 图标来源：Lucide 官方仓库（ISC License；部分源自 Feather，MIT License）；Obsidian 标志来自 Simple Icons（CC0）。完整许可保存在 `LICENSE-lucide.txt`，并随 XPI 分发。

## 验证与交付

先运行 JavaScript 语法检查，再用 `for f in test-*.js; do node "$f" || exit 1; done` 逐个执行每个测试文件（注意：`node a.js b.js` 只会执行第一个文件），再打包根目录文件为 XPI。静态检查不等于 Zotero 真实 UI 验收；安装后需完全退出 Zotero（含托盘）再启动，并实际验证批量管理弹窗的三页功能。
