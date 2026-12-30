import {
  catalogue,
  browse,
  groups,
  categories,
  defaults,
  esc as e,
} from "./model.mjs";
import { pageLinks, openPage } from "./references.mjs";
const ID = "gga-repertoire",
  icon = "fa-solid fa-book-open-reader";
const btn = (a, l, on = false, title = "") =>
  `<button type="button" data-act="${a}" class="${on ? "active" : ""}" title="${e(title)}">${l}</button>`;
const pick = (k, v, opts, label) =>
  `<select aria-label="${label}" title="${label}" data-field="${k}">${opts
    .map((o) => {
      let [id, l] = Array.isArray(o) ? o : [o, o];
      return `<option value="${e(id)}" ${v === id ? "selected" : ""}>${e(l)}</option>`;
    })
    .join("")}</select>`;
const check = (k, v, l) =>
  `<label><input type="checkbox" data-field="${k}" ${v ? "checked" : ""}>${l}</label>`;
const sorts = [
  ["name", "Name"],
  ["level", "Level"],
  ["delta", "Relative"],
  ["points", "Points"],
  ["order", "Sheet order"],
  ["custom", "Favourite order"],
];
const initial = {
  stars: [],
  items: {},
  group: "group",
  sort: "name",
  view: "Compact",
  closed: [],
};
const windows = new Map();
const warn = (err) => ui.notifications.warn(err.message || String(err));
export class Repertoire extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = {
    tag: "section",
    classes: ["repertoire"],
    window: { title: "Repertoire", icon, resizable: true },
    position: { width: 980, height: 680 },
  };
  constructor(actor) {
    const key = "prefs" + actor.uuid.replace(/\./g, "_");
    const p = {
      ...structuredClone(initial),
      ...JSON.parse(game.user.getFlag(ID, key) || "{}"),
    };
    const position = {
      width: Math.min(p.width || 980, innerWidth),
      height: Math.min(p.height || 680, innerHeight),
    };
    if (Number.isFinite(p.left) && Number.isFinite(p.top))
      Object.assign(position, {
        left: Math.max(0, Math.min(p.left, innerWidth - position.width)),
        top: Math.max(0, Math.min(p.top, innerHeight - position.height)),
      });
    super({ id: ID + "-" + key, position });
    this.actorDoc = actor;
    this.prefKey = key;
    this.p = p;
    this.queue = Promise.resolve();
  }
  save() {
    const { manage, q, ...prefs } = this.p;
    const data = JSON.stringify(prefs);
    return (this.queue = this.queue
      .then(() => game.user.setFlag(ID, this.prefKey, data))
      .catch(warn));
  }
  async close(options) {
    const { width, height, left, top } = this.position;
    Object.assign(this.p, { width, height, left, top });
    windows.delete(this.actorDoc.uuid);
    this.save();
    return super.close(options);
  }
  _replaceHTML(root, content) {
    content.replaceChildren(root);
  }
  async _renderHTML() {
    const root = document.createElement("div");
    root.className = "rep-root";
    this.paint(root);
    return root;
  }
  paint(root) {
    const p = this.p,
      a = this.actorDoc;
    if (!a.isOwner) {
      root.textContent = "Ownership required.";
      return;
    }
    const scroll = root.querySelector("main")?.scrollTop || 0;
    const rows = catalogue(a.system.skills, p, p.dictionary),
      list = browse(rows, p),
      parts = groups(list, p);
    const r = list.find((x) => x.id === p.selected) || list[0];
    p.selected = r?.id;
    const bases = rows
      .filter((x) => !x.tech)
      .sort((x, y) => x.name.localeCompare(y.name));
    const opt = (x) => [
      x.id,
      x.name +
        " (" +
        x.level +
        ")" +
        (x.folder === "Unfiled" ? "" : " / " + x.folder),
    ];
    const view = p.manage ? "Compact" : p.view;
    const row = (
      x,
    ) => `<div class="rep-row ${x === r && !p.hidden ? "selected" : ""}" data-id="${x.id}">
 ${btn("star", x.star ? "&#9733;" : "&#9734;", x.star, "Toggle favourite")}
 ${btn("detail", e(x.name) + (x.tech ? "" : " <small>" + (x.linked ? "Base" : "Skill") + "</small>") + (view === "Cards" ? "<small>" + e(x.tags.join(" / ")) + "</small>" : ""))}
 <button type="button" data-key="${e(x.key)}" data-name="${e(x.name)}" title="Roll with GGA" ${x.level > 0 ? "" : "disabled"}>${x.level || "&ndash;"}</button>
 ${p.manage ? `<span>${x.tech ? "Technique" : x.visible ? "Included" : "Hidden"}</span>` : view === "Compact" ? "" : `<span>${e(x.relative) || "&ndash;"}</span><span>${x.points ?? "&ndash;"} pt</span><span>${x.ref ? pageLinks(x.ref) : ""}</span>`}</div>`;
    root.innerHTML = `<header><strong>${e(a.name)}</strong><span>${list.length} ${p.manage ? "sheet entries" : "shown"}</span>
 ${btn("manage", p.manage ? "Done" : "Manage skills", p.manage)}${btn("macro", "Create shortcut")}${btn("sheet", "Sheet")}${btn("hide", p.hidden ? "Show details" : "Hide details")}</header>
 <nav><input type="search" placeholder="Search skills, notes, or references" value="${e(p.q)}">
 ${p.manage ? check("hideBases", !p.hideBases, "Include linked base skills by default") : btn("all", "All", !p.fav && !p.category) + btn("fav", "&#9733; Favourites", p.fav) + [...categories, "Skills"].map((c) => btn(c, c, p.category === c)).join("")}</nav>
 ${
   p.manage
     ? ""
     : `<nav>${pick("base", p.base, [["", "All skills"], ...bases.filter((x) => x.linked || x.visible).map(opt)], "Filter by skill")}
 ${pick(
   "buy",
   p.buy,
   [
     ["", "All points"],
     ["Paid", "Purchased"],
     ["Zero", "0 points"],
   ],
   "Points invested",
 )}
 ${pick(
   "group",
   p.group,
   [
     ["", "No grouping"],
     ["group", "Base skill"],
     ["category", "Category"],
     ["difficulty", "Difficulty"],
     ["book", "Book"],
     ["folder", "Folder"],
   ],
   "Group by",
 )}
 ${pick("sort", p.sort, sorts, "Sort by")}${btn("reverse", p.reverse ? "&darr;" : "&uarr;", false, "Reverse order")}
 ${check("pin", p.pin, "Pin stars")}${pick("view", p.view, ["Compact", "Cards", "Table"], "View")}${btn("reset", "Reset filters")}</nav>`
 }
 <div class="rep-body"><main class="${view} ${p.manage ? "manage" : ""}">
 ${
   view === "Table"
     ? '<div class="rep-row headings"><span></span>' +
       sorts
         .slice(0, 4)
         .map(([k, l]) => btn("sort-" + k, l))
         .join("") +
       "<span>Reference</span></div>"
     : ""
 }
 ${
   parts
     .map(([label, entries], i) => {
       const closed = label && p.closed.includes(label) && !p.q;
       return (
         (label
           ? btn(
               "group-" + i,
               (closed ? "&#9656; " : "&#9662; ") +
                 e(label) +
                 " &middot; " +
                 entries.length,
             )
           : "") +
         (closed
           ? ""
           : '<div class="entries">' + entries.map(row).join("") + "</div>")
       );
     })
     .join("") ||
   "<p>No matches. Try clearing filters or use Manage skills to identify a Technique.</p>"
 }</main>
 ${
   p.hidden
     ? ""
     : `<aside>${r ? this.details(r, bases, opt) : ""}<details><summary>Category rules</summary><p>Comma-separated names for all matching Techniques on this character.</p>${Object.entries(
         defaults,
       )
         .map(
           ([c, v]) =>
             `<label>${c}<textarea data-field="dict-${c}">${e(p.dictionary?.[c] ?? v)}</textarea></label>`,
         )
         .join("")}${btn("defaults", "Restore rules")}</details></aside>`
 }</div>`;
    const redraw = () => this.paint(root);
    const commit = () => {
      this.save();
      redraw();
    };
    root.querySelector("main").scrollTop = scroll;
    const search = root.querySelector("input[type=search]");
    search.oninput = () => {
      p.q = search.value;
      const pos = search.selectionStart;
      redraw();
      const next = root.querySelector("input[type=search]");
      next.focus();
      next.setSelectionRange(pos, pos);
    };
    root.querySelectorAll("[data-key]").forEach(
      (b) =>
        (b.onclick = async (ev) => {
          try {
            if (!a.isOwner) throw Error("Ownership required.");
            const item = foundry.utils.getProperty(a, b.dataset.key);
            if (item?.name !== b.dataset.name || !(item.level > 0)) {
              redraw();
              throw Error("The sheet changed. Please select the entry again.");
            }
            await GURPS.handleRoll(ev, a);
          } catch (err) {
            warn(err);
          }
        }),
    );
    root.onchange = (ev) => {
      const el = ev.target,
        k = el.dataset.field;
      if (!k) return;
      const v = el.type === "checkbox" ? el.checked : el.value;
      if (k.startsWith("dict-")) {
        p.dictionary = { ...defaults, ...p.dictionary, [k.slice(5)]: v };
        this.save();
        redraw();
        const details = root.querySelector("details");
        if (details) details.open = true;
        return;
      }
      if (k === "hideBases") p.hideBases = !v;
      else if (["baseLink", "kind", "include", "tags"].includes(k)) {
        const o = (p.items[r.id] ??= {});
        if (k === "tags")
          o.tags = [...root.querySelectorAll("[data-field=tags]:checked")].map(
            (el) => el.value,
          );
        else if (k === "include")
          o.include = v === "" ? undefined : v === "yes";
        else if (k === "baseLink") o.base = v === "auto" ? undefined : v;
        else o.kind = v;
      } else p[k] = v;
      commit();
    };
    root.onclick = async (ev) => {
      const b = ev.target.closest("[data-act],[data-page-ref]");
      if (!b) return;
      ev.preventDefault();
      try {
        if (b.dataset.pageRef) {
          ev.stopPropagation();
          return await openPage(b.dataset.pageRef);
        }
        const k = b.dataset.act,
          id = b.closest("[data-id]")?.dataset.id || r?.id;
        if (k === "sheet") return await a.sheet.render(true);
        if (k === "macro") {
          const m = await Macro.create({
            name: "Repertoire - " + a.name,
            type: "script",
            img: "icons/svg/book.svg",
            command:
              'game.modules.get("gga-repertoire").api.open(' +
              JSON.stringify(a.uuid) +
              ")",
          });
          if (m)
            ui.notifications.info("Repertoire shortcut created in Macros.");
          return;
        }
        if (k === "star")
          p.stars = p.stars.includes(id)
            ? p.stars.filter((i) => i !== id)
            : [...p.stars, id];
        if (k === "up" || k === "down") {
          const i = p.stars.indexOf(id),
            j = i + (k === "up" ? -1 : 1);
          if (j >= 0 && j < p.stars.length)
            [p.stars[i], p.stars[j]] = [p.stars[j], p.stars[i]];
          Object.assign(p, { sort: "custom", reverse: false });
        }
        if (k === "detail") {
          p.selected = id;
          p.hidden = false;
        }
        if (k === "manage") {
          p.manage = !p.manage;
          p.hidden = false;
          p.q = "";
        }
        if (k === "hide") p.hidden = !p.hidden;
        if (k === "defaults") delete p.dictionary;
        if (k === "clear") delete p.items[id];
        if (k === "all" || k === "reset")
          Object.assign(p, {
            category: "",
            fav: false,
            base: "",
            buy: "",
            q: "",
            closed: [],
          });
        if (["fav", "reverse"].includes(k)) p[k] = !p[k];
        if ([...categories, "Skills"].includes(k))
          p.category = p.category === k ? "" : k;
        if (k.startsWith("sort-")) {
          const s = k.slice(5);
          p.reverse = p.sort === s ? !p.reverse : false;
          p.sort = s;
        }
        if (k.startsWith("group-")) {
          const l = parts[+k.slice(6)][0];
          p.closed = p.closed.includes(l)
            ? p.closed.filter((x) => x !== l)
            : [...p.closed, l];
        }
        commit();
      } catch (err) {
        warn(err);
      }
    };
  }
  details(r, bases, opt) {
    const o = r.override,
      s = r.s;
    const data = [
      ["Base skill", r.base ? r.base.name + " " + r.base.level : ""],
      ["Difficulty", r.difficulty],
      ["Relative", r.relative],
      ["Points", r.points],
      [
        "Default",
        typeof s.default === "string" ? s.default : s.default?.modifier,
      ],
      ["Maximum", s.maxLevel ?? s.limit?.modifier?.maximum],
      ["Folder", r.folder],
    ];
    if (Number.isFinite(s.maxLevel) && r.level)
      data.push(["Room to improve", Math.max(0, s.maxLevel - r.level)]);
    return `<h3>${e(r.name)}</h3><p>${e(r.tags.join(" / "))} &middot; Level ${r.level || "?"}</p>
 ${r.star ? btn("up", "Move up") + btn("down", "Move down") : ""}
 <dl>${data
   .filter(([, v]) => v !== "" && v != null)
   .map(([l, v]) => "<dt>" + l + "</dt><dd>" + e(v) + "</dd>")
   .join("")}</dl>
 ${pageLinks(r.ref)}<p class="notes">${e(s.notes)}</p>
 ${["otf", "checkotf", "duringotf", "passotf", "failotf"]
   .filter((k) => s[k])
   .map((k) => "<p>" + k + " " + e(s[k]) + "</p>")
   .join("")}
 <hr><label>Entry type ${pick(
   "kind",
   o.kind,
   [
     ["", "Automatic"],
     ["tech", "Technique"],
     ["skill", "Skill"],
   ],
   "Entry type",
 )}</label>
 ${
   r.tech
     ? `<label>Base skill ${pick("baseLink", o.base ?? "auto", [["auto", "Automatic"], ["", "Unlinked"], ...bases.map(opt)], "Base skill")}</label>
 ${categories.map((c) => `<label><input type="checkbox" data-field="tags" value="${c}" ${r.tags.includes(c) ? "checked" : ""}>${c}</label>`).join("")}`
     : pick(
         "include",
         o.include == null ? "" : o.include ? "yes" : "no",
         [
           ["", "Automatic"],
           ["yes", "Always include"],
           ["no", "Hide"],
         ],
         "Skill visibility",
       )
 }
 ${btn("clear", "Reset entry")}<hr>`;
  }
}
async function open(uuid) {
  try {
    const tokens = globalThis.canvas?.tokens?.controlled || [];
    if (!uuid && tokens.length > 1)
      throw Error("Select one token for Repertoire.");
    const a = uuid
      ? await fromUuid(uuid)
      : tokens[0]?.actor || game.user.character || GURPS.LastActor;
    if (!a?.isOwner || !a.system?.skills)
      throw Error("Select a character you own.");
    let win = windows.get(a.uuid);
    if (!win) {
      win = new Repertoire(a);
      windows.set(a.uuid, win);
    }
    await win.render({ force: true });
    await win.maximize();
    win.bringToFront();
  } catch (err) {
    warn(err);
  }
}
Hooks.once("init", () => {
  game.modules.get(ID).api = { open };
  game.keybindings.register(ID, "open", {
    name: "Open Repertoire",
    editable: [{ key: "KeyR", modifiers: ["Alt"] }],
    onDown: () => {
      open();
      return true;
    },
  });
  game.settings.register(ID, "toolbar", {
    name: "Show Repertoire in Token Controls",
    scope: "user",
    type: Boolean,
    config: true,
    default: true,
    onChange: () => ui.controls.render({ reset: true }),
  });
});
Hooks.on("ggaToolboxReady", (api) =>
  api.register(ID, {
    key: "open",
    label: "Repertoire",
    group: "Character",
    icon,
    description: "Browse and roll Techniques",
    run: () => open(),
  }),
);
Hooks.on("getSceneControlButtons", (c) => {
  // Toolbox supplies its own button for pinned, dynamically registered tools.
  if (
    game.modules.get("gga-toolbox")?.active &&
    game.settings.settings?.has("gga-toolbox.layout")
  ) {
    const layout = game.settings.get("gga-toolbox", "layout");
    if (layout?.toolbar && layout.toolbar !== "all") return;
  }
  if (c.tokens?.tools && game.settings.get(ID, "toolbar"))
    c.tokens.tools[ID] = {
      name: ID,
      title: "Repertoire",
      icon,
      order: 91,
      button: true,
      visible: true,
      onChange: () => open(),
    };
});
Hooks.on("updateActor", (a) => {
  const w = windows.get(a.uuid);
  if (w?.rendered) w.render({ force: false });
});
Hooks.on("deleteActor", (a) => windows.get(a.uuid)?.close());
