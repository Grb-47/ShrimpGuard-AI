"""Generate the verified Week 06 backend progress PDF with Chrome/Edge.

Reuses the standard-library helpers in ``build_uidoc_pdf.py`` so no dependency
installation is required.
"""

import argparse
import tempfile
from pathlib import Path

from build_uidoc_pdf import (
    find_browser,
    markdown_to_html,
    module_available,
    pdf_with_browser,
    pdf_with_playwright,
)

ROOT = Path(__file__).resolve().parent.parent
DOCUMENT = ROOT / "docs" / "week06" / "CSE4104-7C-T04_BackendProgress.md"
PDF_OUTPUT = DOCUMENT.with_suffix(".pdf")


def generate(force):
    if not DOCUMENT.is_file():
        print(f"ERROR: Week 06 report not found: {DOCUMENT}")
        return 2

    screenshots_dir = DOCUMENT.parent / "screenshots"
    images = []
    if screenshots_dir.is_dir():
        images = [p for p in screenshots_dir.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}]
    if not images:
        print("NOTE: No screenshot images found in docs/week06/screenshots/. PDF will include pending-capture labels only.")

    PDF_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    rendered = markdown_to_html(
        DOCUMENT.read_text(encoding="utf-8"),
        DOCUMENT.parent.resolve().as_uri(),
    )
    rendered = rendered.replace(
        "<title>ShrimpGuard AI Week 05 UI Design</title>",
        "<title>ShrimpGuard AI Week 06 Backend Progress</title>",
    )

    with tempfile.TemporaryDirectory(prefix="shrimguard-week06-") as temp_dir:
        html_path = Path(temp_dir) / "week06_rendered.html"
        html_path.write_text(rendered, encoding="utf-8")

        if module_available("playwright"):
            print("Using Playwright for PDF generation.")
            ok, message = pdf_with_playwright(html_path, PDF_OUTPUT, force)
        else:
            browser = find_browser()
            if not browser:
                print("ERROR: Playwright is not installed and no Chrome/Edge executable was found.")
                return 2
            print(f"Playwright unavailable. Using headless browser: {browser}")
            ok, message = pdf_with_browser(browser, html_path, PDF_OUTPUT, force)

    print(f"  {'OK' if ok else 'FAIL'} PDF: {message}")
    if ok:
        print(f"  Canonical PDF location: {PDF_OUTPUT}")
    return 0 if ok else 1


def main():
    parser = argparse.ArgumentParser(description="Generate the Week 06 backend progress PDF.")
    parser.add_argument("--force", action="store_true", help="Overwrite an existing PDF")
    args = parser.parse_args()
    return generate(args.force)


if __name__ == "__main__":
    raise SystemExit(main())
