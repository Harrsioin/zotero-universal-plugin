(() => {
  const LABELS = {
    "Color": "颜色", "Opacity": "不透明度", "Tags": "显示标签", "Emoji": "Emoji 星标", "Translate": "显示标题译文",
    "Format": "作者格式", "Slices": "作者切片", "Join": "连接符", "Fields": "字段优先级",
    "Selected Star": "选中星标", "Unselected Star": "未选中星标", "Padding": "间距",
    "Source": "数据来源", "API Key (EasyScholar)": "API Key（EasyScholar）", "API Key (Garden)": "API Key（Garden）",
    "Fields (EasyScholar)": "字段（EasyScholar）", "Fields (Garden)": "字段（Garden）",
    "Aliases": "别名", "Map": "映射", "Rank Colors": "分级颜色", "Default Color": "默认颜色",
    "Text Color": "文字颜色", "Sort By": "排序字段", "Margin": "外边距",
    "Name": "名称", "Position": "位置", "Content": "备注说明", "Shortcut": "快捷键", "Current": "记录当前列布局"
  };
  function init(win) {
    const args = win.arguments[0], doc = win.document, controls = new Map();
    doc.title = args.title;
    doc.documentElement.setAttribute("title", args.title);
    const html = (tag) => doc.createElementNS("http://www.w3.org/1999/xhtml", tag);
    const title = doc.getElementById("title");
    if (title) title.textContent = args.title;
    const fields = doc.getElementById("fields");
    for (const spec of args.inputs) {
      const type = spec.type || "text";
      const row = html("label");
      row.className = "up-field-row" + (type === "checkbox" ? " is-checkbox" : "") + (type === "range" ? " is-range" : "");
      const label = html("span");
      label.className = "up-field-label";
      label.textContent = LABELS[spec.label] || spec.label;
      if (LABELS[spec.label]) label.title = spec.label;
      const control = html(type === "textarea" ? "textarea" : type === "select" ? "select" : "input");
      if (control.localName === "input") control.type = type;
      control.className = "up-control";
      if (type === "select") {
        for (const value of spec.options || []) {
          const option = html("option");
          option.value = value;
          option.textContent = value;
          control.append(option);
        }
      }
      if (type === "number" || type === "range") for (const key of ["min", "max", "step"]) if (spec[key] !== undefined) control[key] = spec[key];
      if (type === "checkbox") control.checked = !!args.values[spec.key];
      else control.value = args.values[spec.key] ?? "";
      control.dataset.key = spec.key;
      control.setAttribute("aria-label", spec.label);
      controls.set(spec.key, control);
      row.append(label, control);
      if (type === "range") {
        const readout = html("span");
        readout.className = "up-range-value";
        const sync = () => { readout.textContent = control.value; };
        control.addEventListener("input", sync);
        sync();
        row.append(readout);
      }
      if (spec.default !== undefined) {
        const reset = html("button");
        reset.type = "button";
        reset.className = "up-reset";
        reset.textContent = "↶";
        reset.title = "恢复默认";
        reset.setAttribute("aria-label", "恢复 " + spec.label + " 默认值");
        reset.addEventListener("click", () => {
          if (type === "checkbox") control.checked = spec.default;
          else control.value = spec.default;
          control.dispatchEvent(new win.Event("input"));
        });
        row.append(reset);
      }
      fields.append(row);
    }
    fields.addEventListener("submit", (e) => e.preventDefault());
    const cancel = doc.getElementById("cancel");
    if (cancel) cancel.addEventListener("click", () => win.close());
    const set = doc.getElementById("set");
    if (set) set.addEventListener("click", async () => {
      set.disabled = true;
      const errorNode = doc.getElementById("error");
      if (errorNode) errorNode.textContent = "";
      try {
        const data = {};
        for (const [key, control] of controls) {
          if (typeof control.checkValidity === "function" && !control.checkValidity()) throw Error("请检查 " + control.getAttribute("aria-label"));
          data[key] = control.type === "checkbox" ? control.checked : control.value;
        }
        await args.save(data);
        win.close();
      } catch (e) {
        if (errorNode) errorNode.textContent = e.message;
      } finally { set.disabled = false; }
    });
    win.addEventListener("keydown", (e) => { if (e.key === "Escape") win.close(); });
  }
  if (typeof module !== "undefined") module.exports = { init };
  if (typeof window !== "undefined") window.addEventListener("DOMContentLoaded", () => init(window), { once: true });
})();
