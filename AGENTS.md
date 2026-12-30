# 万能插件维护规则

- 修改前阅读本文件、README.md 和工作记录.md。
- 只对本目录源码改动；实际扩展安装位置是外部状态，未经用户明确要求不得覆盖。
- 综述功能只处理当前普通文件夹中用户明确选择的材料，不新增全库扫描、持续轮询或 PDF 滚动监听。
- Zotero 数据库、附件目录与同步配置均由 Zotero 管理；通过公开插件 API 和用户触发的 `saveTx()` 写入独立笔记。
- 每次功能变动后，记录目标、改动、验证、边界和实际 UI 验收入口。
- 云端发布仓库为 `https://github.com/Harrsioin/zotero-universal-plugin.git`；每次更新安装包后，通过 `python build-xpi.py` 自动构建校验并推送最新 `.xpi` 与源码到 `origin main`（仅本地试编时传 `--no-push`）。
