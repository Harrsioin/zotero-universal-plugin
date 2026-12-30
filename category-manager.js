(function () {
  "use strict";
  let payload = null;
  let categories = [];
  const $ = (id) => document.getElementById(id);

  function element(name, className, text) {
    const node = document.createElement(name);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function render() {
    const host = $("category-list");
    host.replaceChildren();
    categories.forEach((category, index) => {
      const row = element("div", "category-row");
      const name = document.createElement("input");
      name.type = "text";
      name.maxLength = 40;
      name.value = category.name;
      name.setAttribute("aria-label", `分类 ${index + 1} 名称`);
      name.addEventListener("input", () => { category.name = name.value; });

      const color = document.createElement("input");
      color.type = "color";
      color.value = category.color;
      color.setAttribute("aria-label", `分类 ${index + 1} 颜色`);
      color.addEventListener("input", () => { category.color = color.value; });

      const remove = element("button", "category-button category-delete", "删除");
      remove.type = "button";
      remove.addEventListener("click", () => {
        categories.splice(index, 1);
        render();
        $("category-status").textContent = "已移除，保存后生效";
      });
      row.append(name, color, remove);
      host.append(row);
    });
    $("category-empty").hidden = categories.length > 0;
  }

  function validate() {
    const seen = new Set();
    for (let index = 0; index < categories.length; index++) {
      const category = categories[index];
      category.name = String(category.name || "").replace(/[\r\n]+/g, " ").trim();
      if (!category.name) {
        $("category-status").textContent = `第 ${index + 1} 个分类名称为空`;
        return null;
      }
      if (category.name.length > 40) {
        $("category-status").textContent = `第 ${index + 1} 个分类名称超过 40 个字符`;
        return null;
      }
      if (seen.has(category.name)) {
        $("category-status").textContent = `分类名称重复：${category.name}`;
        return null;
      }
      if (!/^#[0-9a-f]{6}$/i.test(category.color)) {
        $("category-status").textContent = `第 ${index + 1} 个分类颜色无效`;
        return null;
      }
      seen.add(category.name);
    }
    return categories.map((category) => {
      const aliases = [...(category.aliases || [])];
      if (category.originalName && category.originalName !== category.name) aliases.push(category.originalName);
      return {
        name: category.name,
        color: category.color,
        aliases: [...new Set(aliases.filter((alias) => alias && alias !== category.name))]
      };
    });
  }

  function init() {
    payload = window.arguments?.[0];
    categories = (Array.isArray(payload?.categories) ? payload.categories : []).map((category) => ({
      name: String(category.name || ""),
      color: category.color || "#D9EAF7",
      aliases: [...(category.aliases || [])],
      originalName: String(category.name || "")
    }));
    $("category-add")?.addEventListener("click", () => {
      categories.push({
        name: "",
        color: payload?.getNextColor?.(categories) || "#D9EAF7",
        aliases: [],
        originalName: ""
      });
      render();
      const inputs = $("category-list").querySelectorAll("input[type=text]");
      inputs[inputs.length - 1]?.focus();
    });
    $("category-save")?.addEventListener("click", () => {
      const result = validate();
      if (!result) return;
      try {
        if (payload?.save?.(result) === false) return;
        $("category-status").textContent = "已保存";
        window.close();
      } catch (error) {
        $("category-status").textContent = `保存失败：${error.message || error}`;
      }
    });
    $("category-close")?.addEventListener("click", () => window.close());
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") window.close();
    });
    render();
  }

  if (document.readyState === "complete") init();
  else document.addEventListener("DOMContentLoaded", init, { once: true });
})();
