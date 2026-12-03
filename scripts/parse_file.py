"""Parse a docx, txt or pdf file and print the result to stdout as a JSON string:

    {"doc": {"fileName": "...", "fileExtension": "pdf|docx|txt", "text": "...",
             "images": {"count": N, "base64": ["...", ...]}}}

Tables found in PDF and docx files are rendered as ASCII tables inside "text".
Images are extracted from PDFs only; for txt and docx the list is empty.

Usage:
    python parse_file.py <filename> <filetype>

Example:
    python parse_file.py Q2_2026_Earnings_Summary.pdf pdf

Files are looked up in ../files/incoming_docs (relative to this script).
"""

import argparse
import base64
import json
import sys
from pathlib import Path

import pymupdf  # PyMuPDF
from docx import Document  # python-docx
from docx.table import Table
from docx.text.paragraph import Paragraph

INCOMING_DIR = Path("/files/incoming_docs")


def parse_txt(path: Path) -> tuple[str, list[str]]:
    for encoding in ("utf-8-sig", "utf-16", "cp1252"):
        try:
            return path.read_text(encoding=encoding), []
        except (UnicodeDecodeError, UnicodeError):
            continue
    return path.read_text(encoding="utf-8", errors="replace"), []


def render_table(rows) -> str:
    """Render a list of rows (lists of cell text) as an ASCII table.

    The first row is treated as the header and separated with '='.
    """
    rows = [[" ".join(str(c or "").split()) for c in row] for row in rows]
    rows = [r for r in rows if any(r)]
    if not rows:
        return ""
    ncols = max(len(r) for r in rows)
    rows = [r + [""] * (ncols - len(r)) for r in rows]
    widths = [max(len(r[i]) for r in rows) for i in range(ncols)]

    def rule(ch):
        return "+" + "+".join(ch * (w + 2) for w in widths) + "+"

    def fmt(row):
        return "| " + " | ".join(c.ljust(w) for c, w in zip(row, widths)) + " |"

    out = [rule("-")]
    for i, row in enumerate(rows):
        out.append(fmt(row))
        out.append(rule("=" if i == 0 and len(rows) > 1 else "-"))
    return "\n".join(out)


def parse_docx(path: Path) -> tuple[str, list[str]]:
    doc = Document(str(path))
    parts = []
    # Iterate body children in order so paragraphs and tables keep document order.
    for child in doc.element.body.iterchildren():
        if child.tag.endswith("}p"):
            parts.append(Paragraph(child, doc).text)
        elif child.tag.endswith("}tbl"):
            table = Table(child, doc)
            parts.append(render_table([[c.text for c in row.cells] for row in table.rows]))
    return "\n".join(parts), []


# ---------------------------------------------------------------------------
# PDF: text + table extraction
# ---------------------------------------------------------------------------


def _inside(bbox, table_bbox) -> bool:
    """True if the centre of bbox lies within table_bbox."""
    cx, cy = (bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2
    return table_bbox[0] <= cx <= table_bbox[2] and table_bbox[1] <= cy <= table_bbox[3]


def parse_pdf(path: Path) -> tuple[str, list[str]]:
    """Extract PDF text and images.

    Returns (text, images): tables are rendered as ASCII tables at their position in
    the text; images is a list of base64 strings (the images' original bytes, one
    entry per distinct embedded image).
    """
    parts = []
    images = []
    seen_xrefs = set()
    with pymupdf.open(str(path)) as pdf:
        for page in pdf:
            for img in page.get_images(full=True):
                xref = img[0]
                if xref in seen_xrefs:  # same image reused on several pages
                    continue
                seen_xrefs.add(xref)
                try:
                    data = pdf.extract_image(xref)["image"]
                except Exception:
                    continue
                images.append(base64.b64encode(data).decode("ascii"))

            try:
                tables = sorted(page.find_tables().tables, key=lambda t: t.bbox[1])
            except Exception:
                tables = []

            for block in page.get_text("blocks", sort=True):
                x0, y0, x1, y1, text, _, block_type = block[:7]
                if block_type != 0 or not text.strip():
                    continue
                if any(_inside((x0, y0, x1, y1), t.bbox) for t in tables):
                    continue  # this text belongs to a table
                # emit tables that start above this block first, to keep reading order
                while tables and tables[0].bbox[1] <= y0:
                    parts.append(render_table(tables.pop(0).extract()))
                parts.append(text.strip())

            for table in tables:  # tables below the last text block
                parts.append(render_table(table.extract()))

    return "\n\n".join(p for p in parts if p), images


PARSERS = {"txt": parse_txt, "docx": parse_docx, "pdf": parse_pdf}


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Parse a docx, txt or pdf file from ../files/incoming_docs and print its text."
    )
    parser.add_argument("filename", help="name of the file inside ../files/incoming_docs")
    parser.add_argument("filetype", type=str.lower, choices=sorted(PARSERS), help="file type")
    args = parser.parse_args()

    path = (INCOMING_DIR / args.filename).resolve()
    if path.parent != INCOMING_DIR:
        print(f"Error: '{args.filename}' must be a file name inside {INCOMING_DIR}", file=sys.stderr)
        return 1
    if not path.is_file():
        print(f"Error: file not found: {path}", file=sys.stderr)
        return 1

    try:
        text, images = PARSERS[args.filetype](path)
    except Exception as exc:  # corrupt file, wrong type, etc.
        print(f"Error: could not parse '{args.filename}' as {args.filetype}: {exc}", file=sys.stderr)
        return 1

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    result = {
        "doc": {
            "fileName": path.name,
            "fileExtension": args.filetype,
            "text": text,
            "images": {"count": len(images), "base64": images},
        }
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
