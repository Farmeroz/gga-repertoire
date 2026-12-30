import assert from "node:assert/strict";
import { catalogue, browse, groups } from "./model.mjs";
import { parseHTML } from "linkedom";
import { readFileSync } from "node:fs";
const manifest = JSON.parse(
  readFileSync(new URL("module.json", import.meta.url)),
);
assert.equal(manifest.title.charCodeAt(15), 8211);
const skills = {
  a: { name: "Spear", level: 18, type: "DX/A" },
  b: { name: "Riding (Equines)", level: 16 },
  c: { name: "Cooking", level: 10 },
  d: {
    name: "Mounted",
    collapsed: {
      e: {
        name: "Combat Riding (Riding (Equines))",
        type: "Tech/H",
        level: 15,
        points: 0,
      },
      f: {
        name: "Targeted Attack (Spear Thrust/Vitals)",
        type: "TECHNIQUE",
        uuid: "abc",
        level: 14,
        points: 2,
        relativelevel: "Spear-4",
        pageref: "MA68",
        notes: "<script>bad()</script>",
      },
      g: {
        name: "Retain Weapon (Spear)",
        type: "Tech/A",
        points: 1,
        level: 17,
      },
    },
  },
};
const rows = catalogue(skills),
  [s, r, c, t, u, v] = rows;
assert.equal(rows.length, 6);
assert.equal(t.base, r);
assert.equal(u.base, s);
assert.equal(v.base, s);
assert.equal(t.difficulty, "Hard");
assert.equal(v.difficulty, "Average");
assert.equal(u.delta, -4);
assert.equal(u.folder, "Mounted");
assert.equal(browse(rows, {}).length, 5);
assert.deepEqual(browse(rows, { category: "Defences" }), [v]);
assert.deepEqual(browse(rows, { category: "Attacks" }), [u]);
assert.deepEqual(browse(rows, { buy: "Zero" }), [t]);
assert.deepEqual(browse(rows, { sort: "level", reverse: true, base: s.id }), [
  s,
  v,
  u,
]);
assert.equal(groups(browse(rows, {}), { group: "group" }).length, 2);
assert.equal(
  catalogue(skills, { hideBases: true }).filter((x) => x.visible).length,
  3,
);
assert.equal(
  catalogue({ ...skills, z: { name: "Spear", level: 12 } })[4].base,
  null,
);
assert.equal(
  catalogue({ a: { ...u.s, name: "Changed" } }, { stars: [u.id] })[0].star,
  true,
);
assert.equal(
  catalogue(skills, {
    items: { [s.id]: { include: false }, [c.id]: { include: true } },
  }).filter((x) => x.visible).length,
  5,
);
const multi = catalogue(skills, {
  items: { [t.id]: { tags: ["Attacks", "Movement"] } },
});
assert.equal(groups([multi[3]], { group: "category" }).length, 2);
const { document, Event } = parseHTML("<html><body></body></html>");
const flags = {},
  hooks = {},
  mod = {},
  actor = {
    name: "Test",
    uuid: "Actor.test",
    system: { skills },
    isOwner: true,
  };
let rolled, tool, opened;
Object.assign(globalThis, {
  document,
  innerWidth: 1300,
  innerHeight: 950,
  Hooks: { on: (k, f) => (hooks[k] = f), once: (k, f) => (hooks[k] = f) },
  game: {
    user: {
      character: actor,
      getFlag: (_, k) => flags[k],
      setFlag: (_, k, v) => (flags[k] = v),
    },
    modules: { get: () => mod },
    settings: { register() {}, get: () => true },
    keybindings: { register() {} },
  },
  foundry: {
    applications: {
      api: {
        ApplicationV2: class {
          constructor(o) {
            this.position = o.position;
          }
          async render() {
            opened = this;
            this.root = await this._renderHTML();
          }
          maximize() {}
          bringToFront() {}
          close() {}
        },
      },
    },
    utils: { getProperty: (a, k) => k.split(".").reduce((o, x) => o[x], a) },
  },
  GURPS: {
    handleRoll: (ev, a) => (rolled = [ev.currentTarget.dataset.key, a]),
  },
  ui: {
    notifications: {
      warn: (m) => {
        throw Error(m);
      },
    },
  },
});
const { Repertoire } = await import("./main.mjs");
hooks.init();
hooks.ggaToolboxReady({ register: (id, d) => (tool = d) });
await tool.run();
const win = opened,
  root = win.root;
assert.equal(root.querySelectorAll("[data-key]").length, 5);
const click = (q) => {
  const el = root.querySelector(q);
  assert.ok(el, q);
  el.click();
};
click('[data-key="system.skills.d.collapsed.f"]');
assert.deepEqual(rolled, [u.key, actor]);
click('[data-id="' + u.id + '"] [data-act=star]');
click("[data-act=fav]");
assert.equal(root.querySelectorAll("[data-key]").length, 1);

const host = document.createElement("section");
host.append(root);
const pages = [],
  external = [];
let escaped = 0;
host.addEventListener("click", () => escaped++);
GURPS.modules = { Pdf: { handlePdf: (ref) => pages.push(ref) } };
globalThis.window = { open: (url) => external.push(url) };
function checkBook(area) {
  const el = root.querySelector(area + ' [data-page-ref="MA68"]');
  assert.ok(el);
  const before = escaped,
    count = pages.length;
  el.click();
  assert.equal(escaped, before, "Book click reached the outer Foundry handler");
  assert.equal(el.localName, "button");
  assert.equal(el.hasAttribute("href"), false);
  assert.deepEqual(pages.slice(count), ["MA68"]);
  assert.equal(external.length, 0);
}
checkBook("aside");

assert.equal(root.querySelector("script"), null);
click("[data-act=manage]");
assert.equal(root.querySelectorAll("[data-key]").length, 6);
click('[data-id="' + c.id + '"] [data-act=detail]');
function change(q, val) {
  const el = root.querySelector(q);
  Object.defineProperty(el, "value", { value: val });
  el.dispatchEvent(new Event("change", { bubbles: true }));
}
change("[data-field=include]", "yes");
click("[data-act=manage]");
click("[data-act=all]");
assert.equal(root.querySelectorAll("[data-key]").length, 6);
click('[data-id="' + s.id + '"] [data-act=detail]');
change("[data-field=include]", "no");
assert.equal(root.querySelectorAll("[data-key]").length, 5);
assert.equal(root.querySelector('[data-key="system.skills.a"]'), null);
change("[data-field=view]", "Table");
checkBook(".Table");
click("[data-act=sort-level]");
assert.equal(win.p.sort, "level");
change("[data-field=view]", "Cards");
assert.ok(root.querySelector(".Cards"));

checkBook(".Cards");
const { pageLinks } = await import("./references.mjs");
const box = document.createElement("div");
box.innerHTML = pageLinks("https://example.org/rules");
root.append(box);
const prior = escaped;
box.querySelector("[data-page-ref]").click();
assert.equal(escaped, prior);
assert.deepEqual(external, ["https://example.org/rules"]);
console.log("Book references and web links passed single-click checks.");
await win.close();
await win.queue;
assert.deepEqual(new Repertoire(actor).p.stars, [u.id]);
assert.deepEqual(new Repertoire({ ...actor, uuid: "Actor.other" }).p.stars, []);
assert.equal(skills.a.include, undefined);
console.log(
  "Catalogue, filters, nested imports, DOM, GGA roll routing, Toolbox, and persistence passed.",
);
const controls = { tokens: { tools: {} } };
hooks.getSceneControlButtons(controls);
assert.equal(controls.tokens.tools[manifest.id].title, "Repertoire");
mod.active = true;
game.settings.settings = new Set(["gga-toolbox.layout"]);
game.settings.get = (_, k) => (k === "layout" ? { toolbar: "only" } : true);
const hidden = { tokens: { tools: {} } };
hooks.getSceneControlButtons(hidden);
assert.deepEqual(hidden.tokens.tools, {});
const again = catalogue(
  { one: skills.a, two: { ...u.s, name: "Updated (Spear)" } },
  { stars: [u.id] },
);
assert.equal(again[1].star, true);
assert.equal(again[1].base, again[0]);
assert.deepEqual(browse(rows, { stars: [v.id, u.id], q: "Vitals" }), [u]);
assert.deepEqual(browse(rows, { fav: true }), []);
console.log("Toolbar suppression and reimport checks passed.");
