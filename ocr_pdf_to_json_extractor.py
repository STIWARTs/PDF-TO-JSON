#!/usr/bin/env python3
"""
Career Guidance Scanned PDF to JSON Extractor.

Pipeline:
PDF -> Image -> PaddleOCR -> Structured JSON
"""

import json
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Any, Dict, List, Tuple

from PIL import Image, ImageEnhance, ImageFilter, ImageOps


class ScannedPDFCareerExtractor:
    def __init__(self, pdf_path: str, lang: str = "en"):
        self.pdf_path = pdf_path
        self.careers: List[Dict[str, Any]] = []
        self.lang = lang
        from paddleocr import PaddleOCR

        try:
            self.ocr_engine = PaddleOCR(
                use_angle_cls=True,
                lang=lang,
                show_log=False,
            )
        except TypeError:
            self.ocr_engine = PaddleOCR(
                use_angle_cls=True,
                lang=lang,
            )

    def convert_pdf_to_images(self, dpi: int = 200) -> List[Image.Image]:
        """Convert PDF pages to images for OCR processing."""
        print(f"Converting PDF to images (DPI: {dpi})...")
        try:
            import pdf2image

            images = pdf2image.convert_from_path(
                self.pdf_path,
                dpi=dpi,
                fmt="png",
                thread_count=4,
            )
            print(f"Converted {len(images)} pages to images")
            return images
        except Exception as e:
            print(f"Error converting PDF: {e}")
            print("Make sure Poppler is installed:")
            print("  Ubuntu: sudo apt-get install poppler-utils")
            print("  macOS: brew install poppler")
            print("  Windows: Download from https://github.com/oschwartz10612/poppler-windows/releases/")
            return []

    def preprocess_image(self, image: Image.Image) -> Image.Image:
        """Light preprocessing with Pillow only."""
        image = image.convert("L")
        image = ImageOps.autocontrast(image)
        image = ImageEnhance.Contrast(image).enhance(1.4)
        image = image.filter(ImageFilter.SHARPEN)
        return image.convert("RGB")

    def _flatten_paddleocr_result(self, result: Any) -> str:
        """Normalize PaddleOCR result shapes across package versions."""
        lines: List[str] = []

        if not result:
            return ""

        if isinstance(result, list):
            for page_result in result:
                if isinstance(page_result, dict):
                    rec_texts = page_result.get("rec_texts")
                    if rec_texts:
                        lines.extend(str(text) for text in rec_texts if text)
                    continue

                if not page_result:
                    continue

                for item in page_result:
                    if isinstance(item, dict):
                        text = item.get("text") or item.get("rec_text")
                        if text:
                            lines.append(str(text))
                    elif isinstance(item, (list, tuple)) and len(item) >= 2:
                        text_info = item[1]
                        if isinstance(text_info, (list, tuple)) and text_info:
                            lines.append(str(text_info[0]))

        return "\n".join(line.strip() for line in lines if line and line.strip())

    def extract_text_with_ocr(self, image: Image.Image) -> str:
        """Extract text from image using PaddleOCR."""
        try:
            import numpy as np

            processed = self.preprocess_image(image)
            image_array = np.array(processed)

            if hasattr(self.ocr_engine, "ocr"):
                result = self.ocr_engine.ocr(image_array, cls=True)
            else:
                result = self.ocr_engine.predict(image_array)

            return self._flatten_paddleocr_result(result)
        except Exception as e:
            print(f"OCR error: {e}")
            return ""

    def extract_text_from_pdf_with_ocr(self) -> List[Tuple[str, int]]:
        """Extract all text from PDF using PaddleOCR."""
        images = self.convert_pdf_to_images()
        if not images:
            return []

        print(f"Running PaddleOCR on {len(images)} pages...")
        pages_text: List[Tuple[str, int]] = []

        with ThreadPoolExecutor(max_workers=4) as executor:
            futures = [
                (executor.submit(self.extract_text_with_ocr, img), page_num)
                for page_num, img in enumerate(images, 1)
            ]

            for future, page_num in futures:
                text = future.result()
                pages_text.append((text, page_num))
                if page_num % 10 == 0:
                    print(f"  Processed page {page_num}/{len(images)}")

        print("OCR extraction complete")
        return pages_text

    def split_into_career_blocks(self, pages: List[Tuple[str, int]]) -> List[Tuple[str, int]]:
        """Split OCR text into individual career blocks."""
        all_text = "\n".join([text for text, _ in pages])

        career_blocks = []
        current_block = []

        lines = all_text.split("\n")

        for line in lines:
            stripped = line.strip()

            if (
                stripped.isupper()
                and 5 < len(stripped) < 100
                and re.match(r"^[A-Z\s]+$", stripped)
            ):
                if current_block:
                    career_blocks.append("\n".join(current_block))
                current_block = [line]
            else:
                current_block.append(line)

        if current_block:
            career_blocks.append("\n".join(current_block))

        print(f"Split into {len(career_blocks)} career blocks")
        return [(block, i) for i, block in enumerate(career_blocks)]

    def extract_all_careers(self) -> List[Dict[str, Any]]:
        """Extract all careers from scanned PDF."""
        pages = self.extract_text_from_pdf_with_ocr()
        if not pages:
            return []

        career_blocks = self.split_into_career_blocks(pages)

        print(f"Parsing {len(career_blocks)} careers locally...")

        for block_text, idx in career_blocks:
            career = self.parse_career_locally(block_text)

            if career and career.get("title"):
                career["id"] = career.get("title", "unknown").lower().replace(" ", "-")
                self.careers.append(career)

            if (idx + 1) % 10 == 0:
                print(f"  Processed {idx + 1}/{len(career_blocks)} careers")

        print(f"Extracted {len(self.careers)} careers successfully")
        return self.careers

    def parse_career_locally(self, text: str) -> Dict[str, Any]:
        """Parse career details with local rules."""
        lines = text.split("\n")

        career = {
            "title": "",
            "description": "",
            "personality_traits": [],
            "education": {
                "pathways": [],
                "degrees": [],
                "entrance_exams": [],
                "duration_years": None,
            },
            "salary_range": {"min": None, "max": None, "currency": "INR"},
            "scholarships": [],
            "work_environment": {"places": [], "description": ""},
            "career_progression": [],
            "institutes": {"government": [], "private": [], "distance_learning": []},
            "example_profile": {"name": "", "title": "", "achievement": ""},
            "skills_required": [],
            "related_careers": [],
        }

        for line in lines[:5]:
            stripped = line.strip()
            if stripped.isupper() and len(stripped) > 5:
                career["title"] = stripped
                break

        description_lines = [
            line.strip()
            for line in lines[1:8]
            if line.strip() and not line.strip().isupper()
        ]
        career["description"] = " ".join(description_lines[:3])

        salary_match = re.search(r"INR\s*([\d,]+)\s*-\s*([\d,]+)", text, re.IGNORECASE)
        if salary_match:
            try:
                career["salary_range"]["min"] = int(salary_match.group(1).replace(",", ""))
                career["salary_range"]["max"] = int(salary_match.group(2).replace(",", ""))
            except ValueError:
                pass

        for line in lines:
            stripped = line.strip()
            if stripped.startswith("-"):
                content = stripped.lstrip("-").strip()
                if content:
                    career["personality_traits"].append(content)

        return career

    def save_to_json(self, output_path: str):
        """Save extracted careers to JSON file."""
        output = {
            "metadata": {
                "total_careers": len(self.careers),
                "version": "1.0",
                "source": "Career Guidance Book PDF (OCR Extracted)",
                "extraction_method": "PDF -> Image -> PaddleOCR -> Local Parser",
                "extraction_date": "2026-05-09",
            },
            "careers": self.careers,
        }

        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, ensure_ascii=False, indent=2)

        print(f"\nSaved {len(self.careers)} careers to {output_path}")
        return output


def main():
    """Main execution."""
    print("=" * 60)
    print("  CAREER GUIDANCE PDF TO JSON EXTRACTOR")
    print("  PDF -> Image -> PaddleOCR -> JSON")
    print("=" * 60)

    print("\nChecking dependencies...")
    try:
        import pdf2image  # noqa: F401

        print("  pdf2image installed")
    except ImportError:
        print("  pdf2image not found. Install: pip install pdf2image")
        return

    try:
        import paddleocr  # noqa: F401

        print("  paddleocr installed")
    except ImportError:
        print("  paddleocr not found. Install: pip install paddleocr")
        return

    try:
        import numpy  # noqa: F401

        print("  numpy installed")
    except ImportError:
        print("  numpy not found. Install: pip install numpy")
        return

    print("\nInput file:")
    pdf_file = input("Enter PDF file path: ").strip()

    if not Path(pdf_file).exists():
        print(f"File not found: {pdf_file}")
        return

    lang = input("\nPaddleOCR language code (default: en): ").strip() or "en"

    print(f"\nProcessing: {pdf_file}")
    extractor = ScannedPDFCareerExtractor(pdf_file, lang=lang)
    careers = extractor.extract_all_careers()

    if careers:
        output_file = "careers_data.json"
        extractor.save_to_json(output_file)

        print("\nExtraction complete")
        print("Sample first career:")
        print(json.dumps(careers[0], indent=2, ensure_ascii=False)[:800] + "...")
    else:
        print("No careers extracted. Please check the PDF and try again.")


if __name__ == "__main__":
    main()
