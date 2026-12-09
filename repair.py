#!/usr/bin/env python3
# fix_scheben.py — Scheben OS Fixer v2
# Положи рядом с index.html / apps.js / app.js / audio.js

import re
import shutil
from pathlib import Path


def find(name):
    p = Path(name)
    return p if p.exists() else None


def read(p):
    return p.read_text(encoding="utf-8")


def write(p, c):
    p.write_text(c, encoding="utf-8")


def backup(p):
    shutil.copy2(p, str(p) + ".bak")


SCRIPT_RE = re.compile(r"<script\b([^>]*)>\s*</script>", re.IGNORECASE | re.DOTALL)
SRC_RE = re.compile(r"""src\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
ID_RE = re.compile(r"""id\s*=\s*["']([^"']+)["']""", re.IGNORECASE)


def find_scripts(html):
    out = []
    for m in SCRIPT_RE.finditer(html):
        attrs = m.group(1)
        src_m = SRC_RE.search(attrs)
        if not src_m:
            continue
        src = src_m.group(1).split("?")[0].split("#")[0]
        out.append({
            "tag": m.group(0),
            "start": m.start(),
            "end": m.end(),
            "attrs": attrs,
            "src": src,
            "base": Path(src).name.lower(),
        })
    return out


def reorder_html(html):
    wanted = ["audio.js", "apps.js", "app.js"]
    notes = []

    entries = find_scripts(html)
    by_base = {}
    for e in entries:
        if e["base"] in wanted and e["base"] not in by_base:
            by_base[e["base"]] = e

    missing = [w for w in wanted if w not in by_base]
    if missing:
        close = html.rfind("</body>")
        if close == -1:
            close = len(html)
        add = "".join(f'\n<script src="{w}"></script>' for w in missing)
        html = html[:close] + add + html[close:]
        notes.append(f"добавлены отсутствующие: {', '.join(missing)}")
        entries = find_scripts(html)
        by_base = {}
        for e in entries:
            if e["base"] in wanted and e["base"] not in by_base:
                by_base[e["base"]] = e
        if any(w not in by_base for w in wanted):
            return html, "не удалось добавить все скрипты"

    ordered = sorted(wanted, key=lambda w: by_base[w]["start"])
    if ordered == wanted:
        notes.append("порядок уже правильный (audio → apps → app)")
        return html, "; ".join(notes)

    first_pos = min(by_base[w]["start"] for w in wanted)

    to_remove = sorted([by_base[w] for w in wanted], key=lambda x: x["start"], reverse=True)
    for e in to_remove:
        html = html[:e["start"]] + html[e["end"]:]

    block = ""
    for w in wanted:
        attrs = by_base[w]["attrs"].strip()
        block += (f"<script {attrs}></script>\n" if attrs else f'<script src="{w}"></script>\n')

    html = html[:first_pos] + block + html[first_pos:]
    notes.append(f"порядок был {' → '.join(ordered)} → стал audio → apps → app")
    return html, "; ".join(notes)


def check_containers(html):
    ids = set()
    for m in ID_RE.finditer(html):
        ids.add(m.group(1))
    required = ["app-pages", "page-dots", "phone-dock", "phone-screen"]
    return [r for r in required if r not in ids]


SELF_BOOT = """

/* ===== SCHEBEN SELF-BOOT (auto) ===== */
(function () {
  function schebenBoot() {
    try { if (typeof renderHome === "function") renderHome(); }
    catch (e) { console.error("[scheben] renderHome error:", e); }
    try { if (typeof updateSettingsUI === "function") updateSettingsUI(); }
    catch (e) {}
    try { if (typeof applyTheme === "function") applyTheme(); }
    catch (e) {}
    try {
      var el = document.getElementById("app-pages");
      if (el && !el.children.length) {
        console.warn(
          "[scheben] #app-pages is empty. Проверь: 1) в index.html есть <div id=\\"app-pages\\"></div>; " +
          "2) в Network все скрипты загружены; 3) в Console нет других ошибок выше."
        );
      }
    } catch (e) {}
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schebenBoot);
  } else {
    schebenBoot();
  }
})();
"""


def ensure_self_boot(apps_path):
    content = read(apps_path)
    if "SCHEBEN SELF-BOOT" in content:
        return "уже есть"
    backup(apps_path)
    write(apps_path, content + SELF_BOOT)
    return "добавлена"


def main():
    print("=" * 64)
    print(" Scheben OS Fixer v2")
    print("=" * 64)

    html = find("index.html")
    apps = find("apps.js")

    if html:
        original = read(html)
        new_html, msg = reorder_html(original)
        print(f"\n[index.html] {msg}")
        if new_html != original:
            backup(html)
            write(html, new_html)
            print("  резервная копия: index.html.bak")
        missing = check_containers(new_html)
        if missing:
            print("  ВНИМАНИЕ: в HTML нет контейнеров:")
            for m in missing:
                print(f"     <div id=\"{m}\"></div>")
            print("  Без них renderHome() молча выйдет и ничего не покажет.")
    else:
        print("[index.html] НЕ НАЙДЕН — положи скрипт рядом с index.html")

    if apps:
        msg = ensure_self_boot(apps)
        print(f"\n[apps.js] самозагрузка: {msg}")
        if msg == "добавлена":
            print("  резервная копия: apps.js.bak")
    else:
        print("[apps.js] НЕ НАЙДЕН")

    print("\n" + "=" * 64)
    print(" Готово. Открой DevTools (F12) → Console и перезагрузи страницу.")
    print(" Если приложения не появились — скинь, что в Console.")
    print("=" * 64)


if __name__ == "__main__":
    main()