export const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const categories = ["Attacks", "Defences", "Movement", "Other"];
export const defaults = {
  Attacks:
    "Kicking, Back Kick, Elbow Strike, Feint, Disarming, Arm Lock, Sweep, Targeted Attack, Dual-Weapon Attack, Counterattack, Spinning Kick, Knee Strike, Uppercut, Choke Hold, Head Butt, Jump Kick, Reverse Grip Strike, Aggressive Parry",
  Defences:
    "Retain Weapon, Enhanced Parry, Aggressive Parry, Acrobatic Stand, Roll with Blow, Ground Fighting, Timed Defense, Timed Defence, Cross Parry, Armed Interdiction",
  Movement:
    "Acrobatic Stand, Breakfall, Ground Fighting, Jump Kick, Flying Leap",
};
const norm = (v) =>
  String(v ?? "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
export function catalogue(skills, p = {}, dictionary = defaults) {
  const rows = [],
    counts = new Map();
  function walk(obj, path, folder = "") {
    for (const [k, s] of Object.entries(obj || {})) {
      if (!s || typeof s !== "object") continue;
      const key = path + "." + k,
        name = String(s.name || "").trim(),
        type = norm(s.type),
        children = [s.contains, s.collapsed];
      const container =
        /container|folder/.test(type) ||
        (!Number(s.level) &&
          !s.relativelevel &&
          children.some((c) => Object.keys(c || {}).length));
      if (name && !container) {
        const token = s.uuid ? "u:" + s.uuid : "n:" + norm(name),
          num = counts.get(token) || 0;
        counts.set(token, num + 1);
        const id = encodeURIComponent(token + "#" + num).replaceAll(".", "%2E"),
          override = p.items?.[id] || {};
        const automatic =
          /^(technique|tech|t)(?:$|[ /(:-])/.test(type) ||
          /^q[\w-]{15,}$/.test(s.uuid || "");
        const tech = override.kind ? override.kind === "tech" : automatic;
        const ref = String(s.pageref || s.pageRefText || s.reference || "");
        const relative = String(s.relativelevel ?? "");
        const difficulty = String(
          s.difficulty ||
            (/(?:^|[ /:(-])(h|hard)\)?$/.test(type)
              ? "Hard"
              : /(?:^|[ /:(-])(a|average)\)?$/.test(type)
                ? "Average"
                : "Unknown"),
        );
        rows.push({
          id,
          key,
          name,
          s,
          tech,
          override,
          folder: folder || "Unfiled",
          order: rows.length,
          ref,
          book: ref.split(/[:\d]/)[0].trim() || "Unknown",
          relative,
          delta: Number(
            relative.match(/[+-]\d+$/)?.[0] ?? (relative ? "0" : NaN),
          ),
          level: Number(s.level) || 0,
          points: s.points == null || s.points === "" ? null : Number(s.points),
          difficulty,
          star: (p.stars || []).includes(id),
        });
      }
      for (const [i, c] of children.entries())
        walk(
          c,
          key + (i ? ".collapsed" : ".contains"),
          [folder, name].filter(Boolean).join(" / "),
        );
    }
  }
  walk(skills, "system.skills");
  const bases = rows.filter((r) => !r.tech);
  for (const t of rows.filter((r) => r.tech)) {
    const name = norm(t.name),
      explicit = norm(t.s.default?.name || t.s.baseSkill);
    let candidates = bases.filter((b) => {
      const n = norm(b.name);
      return explicit
        ? n === explicit
        : name.endsWith("(" + n + ")") ||
            name.endsWith(" [" + n + "]") ||
            name.endsWith(" - " + n);
    });
    if (
      !explicit &&
      !candidates.length &&
      name.startsWith("targeted attack (")
    ) {
      const attack = name.slice("targeted attack (".length);
      candidates = bases.filter(
        (b) =>
          attack.startsWith(norm(b.name) + " ") ||
          attack.startsWith(norm(b.name) + "/"),
      );
    }
    t.base =
      t.override.base !== undefined
        ? bases.find((b) => b.id === t.override.base)
        : candidates.length === 1
          ? candidates[0]
          : null;
    if (t.base) t.base.linked = true;
    const tags = categories.filter((c) =>
      String(dictionary[c] || "")
        .split(",")
        .map(norm)
        .some(
          (v) =>
            v &&
            (name === v ||
              name.startsWith(v + " (") ||
              name.startsWith(v + " [") ||
              name.startsWith(v + " - ")),
        ),
    );
    t.tags = t.override.tags?.length
      ? t.override.tags
      : tags.length
        ? tags
        : ["Other"];
  }
  for (const r of rows) {
    r.visible =
      r.tech || (r.override.include ?? (r.linked && !p.hideBases)) || false;
    r.baseId = r.tech ? r.base?.id : r.id;
    r.group = r.tech ? r.base?.name || "Unlinked Techniques" : r.name;
    r.tags ??= ["Skills"];
  }
  return rows;
}
export function browse(rows, p) {
  const q = norm(p.q);
  const out = rows
    .filter((r) => p.manage || r.visible)
    .filter(
      (r) =>
        !q ||
        norm(
          [r.name, r.group, r.folder, r.ref, r.s.notes, ...r.tags].join(" "),
        ).includes(q),
    );
  if (p.manage) return out;
  const list = out.filter(
    (r) =>
      (!p.fav || r.star) &&
      (!p.category || r.tags.includes(p.category)) &&
      (!p.base || r.baseId === p.base) &&
      (!p.buy || (p.buy === "Paid" ? r.points > 0 : r.points === 0)),
  );
  const field = p.sort || "name";
  return list.sort((a, b) => {
    if (p.pin && a.star !== b.star) return a.star ? -1 : 1;
    const value = (r) =>
      field === "custom"
        ? r.star
          ? p.stars.indexOf(r.id)
          : Infinity
        : r[field];
    const x = value(a),
      y = value(b),
      missing = (v) => v == null || Number.isNaN(v);
    if (missing(x) !== missing(y)) return missing(x) ? 1 : -1;
    return (
      (typeof x === "string" ? x.localeCompare(y) : x - y) *
        (p.reverse ? -1 : 1) || a.name.localeCompare(b.name)
    );
  });
}
export function groups(list, p) {
  const map = new Map();
  for (const r of list) {
    const labels =
      p.manage || !p.group
        ? [""]
        : p.group === "category"
          ? p.category
            ? [p.category]
            : r.tags
          : [r[p.group]];
    for (const label of labels) {
      if (!map.has(label)) map.set(label, []);
      map.get(label).push(r);
    }
  }
  return [...map].sort(([a], [b]) => a.localeCompare(b));
}
