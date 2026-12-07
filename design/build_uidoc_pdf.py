import argparse
import html
import importlib.util
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
DESIGN_DIR = ROOT / "design"
DOCS_DIR = ROOT / "docs" / "ui-design"
PROTOTYPE = DESIGN_DIR / "ui_prototype.html"
DOCUMENT = DOCS_DIR / "CSE4104-7C-T04_UIDesign.md"
SCREENSHOT_DIR = DESIGN_DIR / "screenshots"
PDF_OUTPUT = DOCS_DIR / "CSE4104-7C-T04_UIDesign.pdf"

SCREENS = [
    ("landing", "01_landing.png", "Landing / Home Page", 430, 920),
    ("login", "02_login.png", "Login Page", 430, 920),
    ("register", "03_registration.png", "Registration Page", 430, 920),
    ("farmer-dashboard", "04_farmer_dashboard.png", "Farmer Dashboard", 430, 920),
    ("profile", "05_profile.png", "User Profile Page", 430, 920),
    ("farm-pond", "06_farm_pond.png", "Farm & Pond Management Page", 430, 920),
    ("esp32-sensor", "07_esp32_sensor.png", "ESP32 Bluetooth Sensor Reading", 430, 920),
    ("manual-ammonia", "08_manual_ammonia.png", "Manual Ammonia Test Kit Entry", 430, 920),
    ("history-charts", "09_history_charts.png", "Historical Readings & Charts", 430, 920),
    ("risk-analysis", "10_risk_analysis.png", "Risk Analysis & Bangla AI", 430, 920),
    ("notifications", "11_notifications.png", "Notifications Screen", 430, 920),
    ("admin-dashboard", "12_admin_dashboard.png", "System Admin Web Dashboard", 1440, 1000),
]

WINDOWS_BROWSERS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]


def module_available(name):
    return importlib.util.find_spec(name) is not None


def find_browser():
    candidates = []
    for name in ("google-chrome", "chrome", "chromium", "chromium-browser", "microsoft-edge", "msedge"):
        found = shutil.which(name)
        if found:
            candidates.append(found)
    candidates.extend(path for path in WINDOWS_BROWSERS if os.path.isfile(path))
    seen = set()
    unique = []
    for path in candidates:
        resolved = str(Path(path).resolve())
        if resolved not in seen:
            seen.add(resolved)
            unique.append(resolved)
    return unique[0] if unique else None


def find_command(name):
    return shutil.which(name)


def print_dependency_report():
    browser = find_browser()
    print("Dependency check")
    print(f"  Repository root: {ROOT}")
    print(f"  Prototype: {PROTOTYPE} {'OK' if PROTOTYPE.is_file() else 'MISSING'}")
    print(f"  Week 05 document: {DOCUMENT} {'OK' if DOCUMENT.is_file() else 'MISSING'}")
    print(f"  Python: {sys.version.split()[0]} OK")
    print(f"  Playwright Python module: {'available' if module_available('playwright') else 'not installed'}")
    print(f"  Browser executable: {browser if browser else 'not found'}")
    for name in ("reportlab", "weasyprint", "fpdf", "markdown"):
        print(f"  {name}: {'available' if module_available(name) else 'not installed'}")
    for name in ("mmdc", "pandoc", "wkhtmltopdf"):
        command = find_command(name)
        print(f"  {name}: {command if command else 'not found'}")
    print("  Supported screenshot steps: Playwright if installed; otherwise Chrome/Edge headless")
    print("  Supported PDF steps: Playwright if installed; otherwise Chrome/Edge headless print-to-PDF")
    print("  Mermaid rendering: available only if mmdc is found; otherwise Mermaid source is preserved")
    print("  No dependency is installed by this script.")


def file_url(path):
    return Path(path).resolve().as_uri()


def screen_url(screen_id):
    return f"{file_url(PROTOTYPE)}?screen={quote(screen_id)}"


def verify_png(path, min_width=300, min_height=500):
    if not path.is_file():
        return False, "screenshot file was not created"
    data = path.read_bytes()
    if len(data) < 24 or not data.startswith(b"\x89PNG\r\n\x1a\n"):
        return False, "file is not a valid PNG"
    width, height = struct.unpack(">II", data[16:24])
    if width < min_width or height < min_height:
        return False, f"unexpected dimensions {width}x{height}"
    if len(data) < 10000:
        return False, f"file is too small ({len(data)} bytes)"
    return True, f"verified PNG {width}x{height} ({len(data)} bytes)"


def verify_pdf(path):
    if not path.is_file():
        return False, "PDF file was not created"
    data = path.read_bytes()
    if len(data) < 1000 or not data.startswith(b"%PDF"):
        return False, "file is not a valid PDF"
    return True, f"verified PDF ({len(data)} bytes)"


def verify_dom(dom, screen_id, title):
    escaped_id = re.escape(screen_id)
    active_pattern = rf'data-screen="{escaped_id}"[^>]*data-screen-ready="true"'
    if not re.search(active_pattern, dom):
        return False, f"screen {screen_id} was not rendered as ready"
    if f'data-active-screen="{screen_id}"' not in dom:
        return False, f"active screen marker for {screen_id} was not found"
    if html.escape(title) not in dom and title not in dom:
        return False, f"expected title '{title}' was not found"
    return True, "DOM verified"


def browser_common_args(profile_dir):
    return [
        "--headless=new",
        "--disable-gpu",
        "--no-first-run",
        "--no-default-browser-check",
        "--hide-scrollbars",
        f"--user-data-dir={profile_dir}",
    ]


def chrome_dom_check(browser, screen_id, title, profile_dir):
    command = [browser] + browser_common_args(profile_dir)
    command.extend(["--virtual-time-budget=2000", "--dump-dom", screen_url(screen_id)])
    result = subprocess.run(command, capture_output=True, text=True, errors="replace", timeout=60)
    if result.returncode != 0:
        return False, f"DOM check failed: {result.stderr.strip()[:300]}"
    return verify_dom(result.stdout, screen_id, title)


def chrome_screenshot(browser, screen_id, output, width, height, profile_dir):
    command = [browser] + browser_common_args(profile_dir)
    command.extend([
        "--virtual-time-budget=2000",
        f"--window-size={width},{height}",
        f"--screenshot={output}",
        screen_url(screen_id),
    ])
    result = subprocess.run(command, capture_output=True, text=True, errors="replace", timeout=60)
    if result.returncode != 0:
        return False, f"screenshot command failed: {result.stderr.strip()[:300]}"
    return True, "screenshot command completed"


def capture_with_playwright(output_dir, force, selected):
    from playwright.sync_api import sync_playwright

    results = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        for screen_id, filename, title, width, height in selected:
            output = output_dir / filename
            if output.exists() and not force:
                results.append((screen_id, True, f"skipped existing {output}"))
                continue
            page = browser.new_page(viewport={"width": width, "height": height})
            page.goto(screen_url(screen_id), wait_until="load")
            page.wait_for_selector(f'[data-screen="{screen_id}"][data-screen-ready="true"]', timeout=10000)
            active = page.evaluate("document.documentElement.dataset.activeScreen")
            if active != screen_id:
                page.close()
                results.append((screen_id, False, f"active screen was {active}"))
                continue
            page.screenshot(path=str(output), full_page=True)
            ok, message = verify_png(output)
            page.close()
            results.append((screen_id, ok, message))
        browser.close()
    return results


def capture_with_browser(browser, output_dir, force, selected):
    results = []
    with tempfile.TemporaryDirectory(prefix="shrimguard-shots-") as temp_dir:
        for index, (screen_id, filename, title, width, height) in enumerate(selected):
            output = output_dir / filename
            if output.exists() and not force:
                results.append((screen_id, True, f"skipped existing {output}"))
                continue
            profile_dir = os.path.join(temp_dir, f"profile-{index}")
            ok, message = chrome_dom_check(browser, screen_id, title, profile_dir)
            if not ok:
                results.append((screen_id, False, message))
                continue
            ok, message = chrome_screenshot(browser, screen_id, output, width, height, profile_dir)
            if not ok:
                results.append((screen_id, False, message))
                continue
            ok, message = verify_png(output)
            results.append((screen_id, ok, message))
    return results


def generate_screenshots(force, only=None):
    if not PROTOTYPE.is_file():
        print(f"ERROR: prototype not found: {PROTOTYPE}")
        return 2
    selected = [screen for screen in SCREENS if not only or screen[0] in only]
    if not selected:
        print("ERROR: no matching screens selected")
        return 2
    SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
    if module_available("playwright"):
        print("Using Playwright for screenshots.")
        results = capture_with_playwright(SCREENSHOT_DIR, force, selected)
    else:
        browser = find_browser()
        if not browser:
            print("ERROR: Playwright is not installed and no Chrome/Edge executable was found.")
            print("No screenshots were generated. Install nothing; provide a browser or Playwright first.")
            return 2
        print(f"Playwright unavailable. Using headless browser: {browser}")
        results = capture_with_browser(browser, SCREENSHOT_DIR, force, selected)
    failures = 0
    for screen_id, ok, message in results:
        status = "OK" if ok else "FAIL"
        print(f"  {status} {screen_id}: {message}")
        if not ok:
            failures += 1
    print(f"Screenshot summary: {len(results) - failures} verified/skipped, {failures} failed.")
    return 0 if failures == 0 else 1


def inline_markdown(text):
    escaped = html.escape(text)
    escaped = re.sub(r"`([^`]+)`", r"<code>\1</code>", escaped)
    escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
    escaped = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', escaped)
    return escaped


def split_row(line):
    return [cell.strip() for cell in line.strip().strip("|").split("|")]


def markdown_to_html(markdown_text, base_href):
    lines = markdown_text.splitlines()
    parts = []
    index = 0
    while index < len(lines):
        line = lines[index]
        stripped = line.strip()
        if not stripped:
            index += 1
            continue
        if stripped.startswith("```"):
            code_lines = []
            index += 1
            while index < len(lines) and not lines[index].strip().startswith("```"):
                code_lines.append(lines[index])
                index += 1
            index += 1
            parts.append("<pre><code>" + html.escape("\n".join(code_lines)) + "</code></pre>")
            continue
        if stripped.startswith("|") and index + 1 < len(lines) and re.match(r"^\s*\|?\s*:?-{3,}", lines[index + 1]):
            headers = split_row(stripped)
            index += 2
            rows = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                rows.append(split_row(lines[index]))
                index += 1
            table = ["<table>", "<thead><tr>"]
            table.extend(f"<th>{inline_markdown(cell)}</th>" for cell in headers)
            table.append("</tr></thead><tbody>")
            for row in rows:
                table.append("<tr>")
                table.extend(f"<td>{inline_markdown(cell)}</td>" for cell in row)
                table.append("</tr>")
            table.append("</tbody></table>")
            parts.append("".join(table))
            continue
        heading = re.match(r"^(#{1,6})\s+(.*)$", stripped)
        if heading:
            level = len(heading.group(1))
            parts.append(f"<h{level}>{inline_markdown(heading.group(2))}</h{level}>")
            index += 1
            continue
        if re.match(r"^-{3,}$", stripped):
            parts.append("<hr>")
            index += 1
            continue
        image = re.match(r"^!\[([^\]]*)\]\(([^)]+)\)$", stripped)
        if image:
            caption = image.group(1).strip()
            source = image.group(2).strip()
            figure = [
                '<figure class="screenshot">',
                f'<img src="{html.escape(source, quote=True)}" alt="{html.escape(caption, quote=True)}">',
            ]
            if caption:
                figure.append(f"<figcaption>{inline_markdown(caption)}</figcaption>")
            figure.append("</figure>")
            parts.append("".join(figure))
            index += 1
            continue
        if stripped.startswith("> "):
            quote_lines = []
            while index < len(lines) and lines[index].strip().startswith(">"):
                quote_lines.append(lines[index].strip().lstrip(">").strip())
                index += 1
            parts.append("<blockquote>" + inline_markdown(" ".join(quote_lines)) + "</blockquote>")
            continue
        if stripped.startswith("- "):
            items = []
            while index < len(lines) and lines[index].strip().startswith("- "):
                items.append(lines[index].strip()[2:])
                index += 1
            parts.append("<ul>" + "".join(f"<li>{inline_markdown(item)}</li>" for item in items) + "</ul>")
            continue
        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while index < len(lines) and re.match(r"^\d+\.\s+", lines[index].strip()):
                items.append(re.sub(r"^\d+\.\s+", "", lines[index].strip()))
                index += 1
            parts.append("<ol>" + "".join(f"<li>{inline_markdown(item)}</li>" for item in items) + "</ol>")
            continue
        paragraph = []
        while index < len(lines) and lines[index].strip() and not lines[index].strip().startswith(("```", "|", ">", "- ")) and not re.match(r"^(#{1,6})\s+", lines[index].strip()):
            paragraph.append(lines[index].strip())
            index += 1
        parts.append("<p>" + inline_markdown(" ".join(paragraph)) + "</p>")
    css = """
    @page { size: A4; margin: 16mm; }
    body { font-family: "Segoe UI", "Noto Sans Bengali", sans-serif; color: #172522; font-size: 10.5pt; line-height: 1.45; }
    h1 { color: #073f3a; font-size: 20pt; margin: 18pt 0 10pt; page-break-before: always; }
    h1:first-child { page-break-before: auto; }
    h2 { color: #075c53; font-size: 15pt; margin-top: 14pt; }
    h3, h4 { color: #073f3a; }
    table { border-collapse: collapse; width: 100%; margin: 8pt 0; font-size: 8.5pt; }
    th, td { border: 1px solid #c9d8d4; padding: 5pt; text-align: left; vertical-align: top; }
    th { background: #eef7f4; }
    pre { background: #f4f7f6; border: 1px solid #d9e7e2; padding: 8pt; white-space: pre-wrap; font-size: 8pt; }
    code { font-family: Consolas, monospace; }
    blockquote { border-left: 3px solid #08796d; padding-left: 10pt; color: #4a5d58; }
    a { color: #075c53; }
    hr { border: 0; border-top: 1px solid #d9e7e2; margin: 12pt 0; }
    figure.screenshot { margin: 10pt 0 14pt; text-align: center; page-break-inside: avoid; }
    figure.screenshot img { max-width: 100%; max-height: 150mm; width: auto; height: auto; border: 1px solid #c9d8d4; border-radius: 4px; }
    figure.screenshot figcaption { font-size: 8.5pt; color: #4a5d58; margin-top: 4pt; font-style: italic; }
    """
    return (
        "<!doctype html><html><head><meta charset='utf-8'>"
        f"<base href='{html.escape(base_href, quote=True)}/'>"
        f"<title>ShrimpGuard AI Week 05 UI Design</title><style>{css}</style></head><body>"
        + "".join(parts)
        + "</body></html>"
    )


def pdf_with_playwright(html_path, output, force):
    from playwright.sync_api import sync_playwright

    if output.exists() and not force:
        return True, f"skipped existing {output}"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page()
        page.goto(file_url(html_path), wait_until="load")
        page.pdf(path=str(output), format="A4", print_background=True)
        browser.close()
    return verify_pdf(output)


def pdf_with_browser(browser, html_path, output, force):
    if output.exists() and not force:
        return True, f"skipped existing {output}"
    with tempfile.TemporaryDirectory(prefix="shrimguard-pdf-") as temp_dir:
        command = [browser] + browser_common_args(os.path.join(temp_dir, "profile"))
        command.extend([
            "--virtual-time-budget=3000",
            "--no-pdf-header-footer",
            f"--print-to-pdf={output}",
            file_url(html_path),
        ])
        result = subprocess.run(command, capture_output=True, text=True, errors="replace", timeout=120)
    if result.returncode != 0:
        return False, f"PDF command failed: {result.stderr.strip()[:300]}"
    return verify_pdf(output)


def generate_pdf(force):
    if not DOCUMENT.is_file():
        print(f"ERROR: Week 05 document not found: {DOCUMENT}")
        return 2
    DOCS_DIR.mkdir(parents=True, exist_ok=True)
    rendered_html = markdown_to_html(DOCUMENT.read_text(encoding="utf-8"), DOCUMENT.parent.resolve().as_uri())
    with tempfile.TemporaryDirectory(prefix="shrimguard-doc-") as temp_dir:
        html_path = Path(temp_dir) / "CSE4104-7C-T04_UIDesign_rendered.html"
        html_path.write_text(rendered_html, encoding="utf-8")
        if module_available("playwright"):
            print("Using Playwright for PDF generation.")
            ok, message = pdf_with_playwright(html_path, PDF_OUTPUT, force)
        else:
            browser = find_browser()
            if not browser:
                print("ERROR: Playwright is not installed and no Chrome/Edge executable was found.")
                print("No PDF was generated. Install nothing; provide a browser or Playwright first.")
                return 2
            print(f"Playwright unavailable. Using headless browser: {browser}")
            ok, message = pdf_with_browser(browser, html_path, PDF_OUTPUT, force)
    print(f"  {'OK' if ok else 'FAIL'} PDF: {message}")
    if ok:
        print(f"  Canonical PDF location: {PDF_OUTPUT}")
    return 0 if ok else 1


def parse_args():
    parser = argparse.ArgumentParser(description="Check dependencies and generate verified Week 05 screenshots/PDF without installing packages.")
    parser.add_argument("--check", action="store_true", help="Print dependency and supported-step report")
    parser.add_argument("--screens", action="store_true", help="Capture and verify the 12 prototype screenshots")
    parser.add_argument("--pdf", action="store_true", help="Generate and verify the Week 05 PDF")
    parser.add_argument("--all", action="store_true", help="Capture screenshots and generate the PDF")
    parser.add_argument("--force", action="store_true", help="Overwrite existing generated files")
    parser.add_argument("--only", help="Comma-separated screen IDs for screenshot capture")
    return parser.parse_args()


def main():
    args = parse_args()
    print_dependency_report()
    if not (args.check or args.screens or args.pdf or args.all):
        return 0
    exit_code = 0
    only = None
    if args.only:
        only = {item.strip() for item in args.only.split(",") if item.strip()}
    if args.screens or args.all:
        print("\nScreenshot generation")
        exit_code = max(exit_code, generate_screenshots(args.force, only))
    if args.pdf or args.all:
        print("\nPDF generation")
        exit_code = max(exit_code, generate_pdf(args.force))
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
