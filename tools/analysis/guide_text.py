"""Print the text of both reference PDFs, page by page (run from the workspace root)."""
import pymupdf

for path in ["reference/Guide Weeding new final.pdf", "reference/Reference assets Weeding guide.pdf"]:
    doc = pymupdf.open(path)
    print("=" * 30, path, "pages:", doc.page_count)
    for i, page in enumerate(doc):
        print(f"--- page {i + 1} size {page.rect.width:.0f}x{page.rect.height:.0f}")
        print(page.get_text())
        imgs = page.get_images(full=True)
        print("images:", [(im[0], im[2], im[3]) for im in imgs])
