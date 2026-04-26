"""
Text extraction utilities for supported document formats.
"""
import io


def extract_text(content: bytes, file_ext: str) -> str:
    """Dispatch to the correct parser based on file extension."""
    ext = file_ext.lower().lstrip(".")
    parsers = {
        "pdf": _extract_pdf,
        "docx": _extract_docx,
        "pptx": _extract_pptx,
        "txt": _extract_txt,
        "md": _extract_txt,
    }
    parser = parsers.get(ext)
    if not parser:
        raise ValueError(f"Unsupported file type: {ext}")
    return parser(content)


def _extract_pdf(content: bytes) -> str:
    try:
        import pypdf
        reader = pypdf.PdfReader(io.BytesIO(content))
        text_parts = []
        max_pages = min(len(reader.pages), 50)  # máximo 50 páginas
        for i, page in enumerate(reader.pages[:max_pages]):
            try:
                text = page.extract_text()
                if text and text.strip():
                    text_parts.append(text)
            except Exception:
                continue  # salta páginas con errores (imágenes, etc.)
        if len(reader.pages) > max_pages:
            text_parts.append(f"\n[Documento truncado: se procesaron {max_pages} de {len(reader.pages)} páginas]")
        return "\n\n".join(text_parts)
    except Exception as e:
        raise RuntimeError(f"PDF extraction failed: {e}")


def _extract_docx(content: bytes) -> str:
    try:
        from docx import Document
        doc = Document(io.BytesIO(content))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n\n".join(paragraphs)
    except Exception as e:
        raise RuntimeError(f"DOCX extraction failed: {e}")


def _extract_pptx(content: bytes) -> str:
    try:
        from pptx import Presentation
        prs = Presentation(io.BytesIO(content))
        text_parts = []
        for slide_num, slide in enumerate(prs.slides, 1):
            slide_texts = []
            for shape in slide.shapes:
                if hasattr(shape, "text") and shape.text.strip():
                    slide_texts.append(shape.text.strip())
            if slide_texts:
                text_parts.append(f"[Diapositiva {slide_num}]\n" + "\n".join(slide_texts))
        return "\n\n".join(text_parts)
    except Exception as e:
        raise RuntimeError(f"PPTX extraction failed: {e}")


def _extract_txt(content: bytes) -> str:
    for encoding in ("utf-8", "latin-1", "cp1252"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue
    return content.decode("utf-8", errors="replace")
