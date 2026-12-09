#!/usr/bin/env python3
# fix_scheben.py — автоисправление Scheben OS
# Запускать из корневой папки проекта (где index.html, app.js, apps.js, audio.js)
# Делает резервные копии *.bak перед изменениями.

import os
import re
import sys
import shutil
from pathlib import Path

BACKUP_EXT = ".bak"


def find_file(names):
    for name in names:
        p = Path(name)
        if p.exists():
            return p
    return None


def read_file(path):
    with open(path, "r", encoding="utf-8", newline="") as fp:
        return fp.read()


def write_file(path, content):
    with open(path, "w", encoding="utf-8", newline="") as fp:
        fp.write(content)


def backup(path):
    dst = str(path) + BACKUP_EXT
    shutil.copy2(path, dst)
    return dst


def replace_function(content, func_name, new_func_code):
    """Заменяет function func_name(...) { ... } с учётом баланса скобок."""
    pattern = re.compile(r"function\s+" + re.escape(func_name) + r"\s*\([^)]*\)\s*\{")
    match = pattern.search(content)
    if not match:
        return content, False

    start = match.start()
    i = match.end()
    depth = 1
    in_str = None
    while i < len(content) and depth > 0:
        ch = content[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == in_str:
                in_str = None
        else:
            if ch in ("'", '"', "`"):
                in_str = ch
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
        i += 1

    if depth != 0:
        return content, False

    return content[:start] + new_func_code + content[i:], True


# ---------- index.html ----------

def fix_index_html():
    path = find_file(["index.html", "Index.html", "INDEX.HTML"])
    if not path:
        return "index.html не найден — пропущено"

    content = read_file(path)
    original = content

    script_re = re.compile(
        r'<script\s+src=["\']([^"\']+)["\'][^>]*>\s*</script>',
        re.IGNORECASE,
    )

    audio_tag = apps_tag = app_tag = None
    audio_pos = apps_pos = app_pos = None

    for m in script_re.finditer(content):
        src = m.group(1)
        base = Path(src).name.lower()
        if base == "audio.js":
            audio_tag, audio_pos = m.group(0), m.start()
        elif base == "apps.js":
            apps_tag, apps_pos = m.group(0), m.start()
        elif base == "app.js":
            app_tag, app_pos = m.group(0), m.start()

    missing = []
    if not audio_tag:
        missing.append("audio.js")
    if not apps_tag:
        missing.append("apps.js")
    if not app_tag:
        missing.append("app.js")
    if missing:
        return "index.html: не найдены теги <script> для " + ", ".join(missing)

    positions = [("audio", audio_pos), ("apps", apps_pos), ("app", app_pos)]
    positions.sort(key=lambda x: x[1])
    current_order = [p[0] for p in positions]

    if current_order == ["audio", "apps", "app"]:
        return "index.html: порядок скриптов уже правильный (audio → apps → app)"

    first_pos = min(audio_pos, apps_pos, app_pos)

    removal = sorted(
        [(audio_pos, audio_tag), (apps_pos, apps_tag), (app_pos, app_tag)],
        key=lambda x: x[0],
        reverse=True,
    )
    for pos, tag in removal:
        content = content[:pos] + content[pos + len(tag):]

    new_block = audio_tag + "\n" + apps_tag + "\n" + app_tag
    content = content[:first_pos] + new_block + content[first_pos:]

    if content != original:
        backup(path)
        write_file(path, content)
        return "index.html: порядок был {} → стал audio → apps → app".format(
            " → ".join(current_order)
        )
    return "index.html: без изменений"


# ---------- app.js ----------

NEW_BOOT = """function boot() {
  if (typeof renderHome !== 'function' || typeof state === 'undefined') {
    setTimeout(boot, 30);
    return;
  }
  applyTheme();
  renderHome();
  updateSettingsUI();
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}"""

NEW_APPLY_WALLPAPER = """function applyWallpaper() {
  const scr = $('#phone-screen');
  if (!scr) return;
  cancelAnimationFrame(wallpaperRaf);
  wallpaperRaf = 0;
  scr.querySelectorAll('.wallpaper-layer, .wallpaper-canvas').forEach(el => el.remove());
  const wpId = state.wallpaper || 'wall-1';
  const cssClass = String(wpId).startsWith('wall-') ? wpId : 'wall-' + wpId;
  scr.className = 'phone-screen ' + cssClass;
  const wp = WALLPAPERS.find(w => w.id === wpId);
  if (!wp) return;
  if (wp.type === 'css') {
    const layer = document.createElement('div');
    layer.className = 'wallpaper-layer';
    scr.prepend(layer);
  } else if (wp.type === 'canvas') {
    const canvas = document.createElement('canvas');
    canvas.className = 'wallpaper-canvas';
    scr.prepend(canvas);
    startCanvasWallpaper(canvas, wp.id);
  }
}"""


def fix_app_js():
    path = find_file(["app.js"])
    if not path:
        return "app.js не найден — пропущено"

    content = read_file(path)
    original = content
    changed = []

    # --- boot() ---
    if "DOMContentLoaded" in content and "typeof renderHome !== 'function'" in content:
        pass  # уже пропатчен
    else:
        old_boot_pattern = re.compile(
            r"function\s+boot\s*\(\s*\)\s*\{\s*applyTheme\(\);\s*renderHome\(\);\s*updateSettingsUI\(\);\s*\}\s*boot\(\)\s*;?",
            re.MULTILINE,
        )
        if old_boot_pattern.search(content):
            content = old_boot_pattern.sub(NEW_BOOT, content, count=1)
            changed.append("boot()")
        else:
            content2, ok = replace_function(content, "boot", NEW_BOOT)
            if ok and content2 != content:
                content = content2
                changed.append("boot()")

    # --- applyWallpaper() ---
    if "const wpId = state.wallpaper" in content and "const cssClass = String(wpId)" in content:
        pass  # уже пропатчен
    else:
        if "scr.className = 'phone-screen ' + (state.wallpaper || 'wall-1');" in content:
            content = content.replace(
                "scr.className = 'phone-screen ' + (state.wallpaper || 'wall-1');",
                "const wpId = state.wallpaper || 'wall-1';\n"
                "  const cssClass = String(wpId).startsWith('wall-') ? wpId : 'wall-' + wpId;\n"
                "  scr.className = 'phone-screen ' + cssClass;",
                1,
            )
            content = content.replace(
                "const wp = WALLPAPERS.find(w => w.id === state.wallpaper);",
                "const wp = WALLPAPERS.find(w => w.id === wpId);",
                1,
            )
            if content != original:
                changed.append("applyWallpaper() (inline patch)")
        else:
            content2, ok = replace_function(content, "applyWallpaper", NEW_APPLY_WALLPAPER)
            if ok and content2 != content:
                content = content2
                changed.append("applyWallpaper()")

    if content != original:
        backup(path)
        write_file(path, content)
        return "app.js: " + ", ".join(changed)
    return "app.js: без изменений"


# ---------- apps.js ----------

MIGRATION_BLOCK = """

if (typeof state.wallpaper === 'number') state.wallpaper = 'wall-' + state.wallpaper;
if (!state.wallpaper) state.wallpaper = 'wall-1';
if (!state.iconSize) state.iconSize = 'normal';"""


def fix_apps_js():
    path = find_file(["apps.js"])
    if not path:
        return "apps.js не найден — пропущено"

    content = read_file(path)
    original = content

    if "if (typeof state.wallpaper === 'number')" in content:
        return "apps.js: миграция состояния уже есть"

    marker = "Object.assign(state, saved);"
    pos = content.find(marker)
    if pos == -1:
        return "apps.js: не найден Object.assign(state, saved); — пропущено"

    tail = content[pos:]
    catch_match = re.search(r"\}\s*catch\s*\([^)]*\)\s*\{", tail)
    if not catch_match:
        return "apps.js: не найден catch-блок после Object.assign"

    brace_start = catch_match.end()
    depth = 1
    i = brace_start
    in_str = None
    while i < len(tail) and depth > 0:
        ch = tail[i]
        if in_str:
            if ch == "\\":
                i += 2
                continue
            if ch == in_str:
                in_str = None
        else:
            if ch in ("'", '"', "`"):
                in_str = ch
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
        i += 1

    if depth != 0:
        return "apps.js: не удалось найти конец catch-блока"

    insert_pos = pos + i
    content = content[:insert_pos] + MIGRATION_BLOCK + content[insert_pos:]

    backup(path)
    write_file(path, content)
    return "apps.js: добавлена миграция состояния (wallpaper/iconSize)"


# ---------- main ----------

def main():
    here = Path(__file__).resolve().parent
    os.chdir(here)

    print("=" * 62)
    print(" Scheben OS Fixer")
    print(" Рабочая папка:", here)
    print("=" * 62)

    results = []
    print("\n[1/3] index.html")
    results.append(fix_index_html())
    print("   ", results[-1])

    print("\n[2/3] app.js")
    results.append(fix_app_js())
    print("   ", results[-1])

    print("\n[3/3] apps.js")
    results.append(fix_apps_js())
    print("   ", results[-1])

    print("\n" + "=" * 62)
    if any("без изменений" not in r and "уже" not in r and "не найден" not in r
           and "не удалось" not in r and "пропущено" not in r for r in results):
        print(" Готово. Резервные копии сохранены как *.bak")
    else:
        print(" Изменений не потребовалось (или файлы не найдены).")
    print("=" * 62)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("\nОШИБКА:", e, file=sys.stderr)
        sys.exit(1)