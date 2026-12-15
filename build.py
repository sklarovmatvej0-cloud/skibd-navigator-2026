import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
APP_DIR = ROOT / "app"
DIST_DIR = ROOT / "dist"
DIST_DIR.mkdir(parents=True, exist_ok=True)


def load_json(name: str):
    return json.loads((DATA_DIR / name).read_text(encoding="utf-8"))


def main():
    assets = load_json("assets.json")
    data_bundle = {
        "departments": load_json("departments.json"),
        "programs": load_json("programs.json"),
        "admissions": load_json("admissions.json"),
        "calendar": load_json("calendar.json"),
        "faq": load_json("faq.json"),
        "stickers": load_json("stickers.json"),
        "portal": load_json("portal.json"),
    }

    template = (APP_DIR / "index.html").read_text(encoding="utf-8")
    styles = (APP_DIR / "styles.css").read_text(encoding="utf-8")
    bridge_js = (APP_DIR / "platform-bridge.js").read_text(encoding="utf-8")
    app_js = (APP_DIR / "app.js").read_text(encoding="utf-8")

    data_json_str = json.dumps(data_bundle, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")

    # 1. Build single-file autonomous distribution
    out_html = template
    out_html = out_html.replace(
        "<!-- {{FAVICON_TAG}} -->",
        f'<link rel="icon" type="image/png" sizes="128x128" href="{assets["favicon"]}" />',
    )
    out_html = out_html.replace(
        "<!-- {{LOGO_BGIIK_IMG}} -->",
        f'<img alt="Логотип БГИИК" src="{assets["bgiik"]}" />',
    )
    out_html = out_html.replace(
        "<!-- {{LOGO_SKIBD_IMG}} -->",
        f'<img alt="Логотип факультета СКИБД БГИИК" src="{assets["skibd"]}" />',
    )
    out_html = out_html.replace("<!-- {{STYLES_BLOCK}} -->", f"<style>\n{styles}\n</style>")
    out_html = out_html.replace(
        "<!-- {{DATA_BUNDLE_SCRIPT}} -->",
        f"<script>window.SKIBD_DATA = {data_json_str};</script>",
    )
    out_html = out_html.replace("<!-- {{BRIDGE_SCRIPT}} -->", f"<script>\n{bridge_js}\n</script>")
    out_html = out_html.replace("<!-- {{APP_SCRIPT}} -->", f"<script>\n{app_js}\n</script>")

    dist_file = DIST_DIR / "SKIBD_Navigator_2026-27.html"
    dist_file.write_text(out_html, encoding="utf-8")
    root_index = ROOT / "index.html"
    root_index.write_text(out_html, encoding="utf-8")
    print(f"Built autonomous HTML: {dist_file} & {root_index} ({dist_file.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
