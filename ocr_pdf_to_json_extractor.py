#!/usr/bin/env python3
"""
Career Guidance Scanned PDF to JSON Extractor.

Pipeline:
PDF -> Image -> PaddleOCR -> Structured JSON
"""

import json
import re
from pathlib import Path
from typing import Any, Dict, List, Tuple

from PIL import Image, ImageEnhance, ImageFilter, ImageOps


SECTION_HEADINGS = {
    "PERSONALITY TRAITS",
    "TRAITS PERSONALITY",
    "HOW DO I GET THERE",
    "WHERE WILL YOU WORK",
    "EXPECTED GROWTH PATH",
    "PAY PACKAGE",
    "LOANS SCHOLARSHIPS",
    "LOANS AND SCHOLARSHIPS",
    "INSTITUTES",
    "BEST INSTITUTES",
}


class ScannedPDFCareerExtractor:
    def __init__(self, pdf_path: str, lang: str = "en"):
        self.pdf_path = pdf_path
        self.careers: List[Dict[str, Any]] = []
        self.lang = lang
        from paddleocr import PaddleOCR

        # Initialize PaddleOCR with minimal compatible parameters
        # Newer versions don't support use_angle_cls or show_log
        self.ocr_engine = PaddleOCR(lang=lang)

    def convert_pdf_to_images(self, dpi: int = 160) -> List[Image.Image]:
        """Convert PDF pages to images for OCR processing."""
        print(f"Converting PDF to images (DPI: {dpi})...")
        try:
            import pdf2image

            images = pdf2image.convert_from_path(
                self.pdf_path,
                dpi=dpi,
                fmt="png",
                thread_count=2,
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
                    sorted_lines = self._sort_ocr_lines_by_layout(page_result)
                    if sorted_lines:
                        lines.extend(sorted_lines)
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

    def _sort_ocr_lines_by_layout(self, page_result: Dict[str, Any]) -> List[str]:
        """Sort OCR text by visual regions to reduce multi-column interleaving."""
        rec_texts = page_result.get("rec_texts") or []
        rec_boxes = page_result.get("rec_boxes")
        if not rec_texts:
            return []

        if rec_boxes is None or len(rec_boxes) != len(rec_texts):
            return [str(text) for text in rec_texts if text]

        boxed_lines = []
        max_x = 0.0
        max_y = 0.0

        for order, (text, box) in enumerate(zip(rec_texts, rec_boxes)):
            if not text:
                continue

            coords = [float(value) for value in box]
            if len(coords) >= 4:
                x1, y1, x2, y2 = coords[:4]
            else:
                xs = coords[0::2]
                ys = coords[1::2]
                x1, x2 = min(xs), max(xs)
                y1, y2 = min(ys), max(ys)

            max_x = max(max_x, x2)
            max_y = max(max_y, y2)
            boxed_lines.append(
                {
                    "text": str(text).strip(),
                    "x1": x1,
                    "y1": y1,
                    "x2": x2,
                    "y2": y2,
                    "cx": (x1 + x2) / 2,
                    "order": order,
                }
            )

        if not boxed_lines:
            return []

        top_band = max_y * 0.23
        left_cutoff = max_x * 0.53

        def layout_key(item: Dict[str, Any]) -> Tuple[int, int]:
            if item["y1"] <= top_band:
                zone = 0
            elif item["cx"] <= left_cutoff:
                zone = 1
            else:
                zone = 2
            return zone, item["order"]

        boxed_lines.sort(key=layout_key)
        return [item["text"] for item in boxed_lines if item["text"]]

    def extract_text_with_ocr(self, image: Image.Image) -> str:
        """Extract text from image using PaddleOCR."""
        try:
            import numpy as np

            processed = self.preprocess_image(image)
            image_array = np.array(processed)

            if hasattr(self.ocr_engine, "predict"):
                result = self.ocr_engine.predict(image_array)
            elif hasattr(self.ocr_engine, "ocr"):
                try:
                    result = self.ocr_engine.ocr(image_array, cls=True)
                except TypeError:
                    result = self.ocr_engine.ocr(image_array)
            else:
                raise RuntimeError("Unsupported PaddleOCR engine API")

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

        for page_num, image in enumerate(images, 1):
            text = self.extract_text_with_ocr(image)
            pages_text.append((text, page_num))
            if page_num % 10 == 0:
                print(f"  Processed page {page_num}/{len(images)}")

        print("OCR extraction complete")
        return pages_text

    def split_into_career_blocks(self, pages: List[Tuple[str, int]]) -> List[Tuple[str, int]]:
        """Split OCR text into individual career blocks."""
        career_blocks = []
        current_block: List[str] = []
        current_start_page = 0

        for page_text, page_num in pages:
            lines = self._nonempty_lines(page_text)

            if self._detect_career_title(lines):
                if current_block:
                    career_blocks.append(("\n".join(current_block), current_start_page))
                current_block = [page_text]
                current_start_page = page_num
            else:
                if current_block:
                    current_block.append(page_text)

        if current_block:
            career_blocks.append(("\n".join(current_block), current_start_page))

        print(f"Split into {len(career_blocks)} career blocks")
        return career_blocks

    def _nonempty_lines(self, text: str) -> List[str]:
        return [line.strip() for line in text.splitlines() if line.strip()]

    def _is_heading_word(self, line: str) -> bool:
        return bool(re.fullmatch(r"[A-Z][A-Z&/\-\s]{1,}", line.strip()))

    def _heading_phrase_at(self, lines: List[str], start: int, max_words: int = 4) -> Tuple[str, int]:
        words = []
        idx = start
        while idx < len(lines) and len(words) < max_words and self._is_heading_word(lines[idx]):
            words.append(lines[idx].strip())
            idx += 1

        return " ".join(words), idx - start

    def _is_section_heading_at(self, lines: List[str], start: int) -> bool:
        phrase, _ = self._heading_phrase_at(lines, start)
        return any(phrase.startswith(section) for section in SECTION_HEADINGS)

    def _detect_career_title(self, lines: List[str]) -> str:
        if not lines:
            return ""

        phrase, count = self._heading_phrase_at(lines, 0)
        if not phrase or count == 0:
            return ""

        if any(phrase.startswith(section) for section in SECTION_HEADINGS):
            return ""

        if re.search(r"\b(ENGINEER|ENGINEERING)\b", phrase):
            return phrase.title()

        return ""

    def extract_all_careers(self) -> List[Dict[str, Any]]:
        """Extract all careers from scanned PDF."""
        pages = self.extract_text_from_pdf_with_ocr()
        if not pages:
            return []

        career_blocks = self.split_into_career_blocks(pages)

        print(f"Parsing {len(career_blocks)} careers locally...")

        for idx, (block_text, start_page) in enumerate(career_blocks):
            career = self.parse_career_locally(block_text)

            if career and career.get("title"):
                career["id"] = career.get("title", "unknown").lower().replace(" ", "-")
                career["source_page"] = start_page
                self.careers.append(career)

            if (idx + 1) % 10 == 0:
                print(f"  Processed {idx + 1}/{len(career_blocks)} careers")

        print(f"Extracted {len(self.careers)} careers successfully")
        return self.careers

    def parse_career_locally(self, text: str) -> Dict[str, Any]:
        """Parse career details with local rules."""
        lines = self._nonempty_lines(text)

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

        title, title_line_count = self._heading_phrase_at(lines, 0)
        career["title"] = title.title()

        description_lines = []
        for idx, line in enumerate(lines[title_line_count:], title_line_count):
            if self._is_section_heading_at(lines, idx):
                break
            description_lines.append(line)

        career["description"] = self._clean_joined_text(description_lines)
        career["raw_text"] = self._clean_joined_text(lines)

        self._populate_structured_fields(career)

        return career

    def _populate_structured_fields(self, career: Dict[str, Any]) -> None:
        career["raw_text"] = self._normalize_heading_order(career["raw_text"])
        text = career["raw_text"]

        career["personality_traits"] = self._extract_personality_traits(text)
        career["scholarships"] = self._extract_scholarships(text)
        career["education"]["pathways"] = self._extract_numbered_steps(text)
        career["education"]["degrees"] = self._extract_degrees(text)
        career["education"]["entrance_exams"] = self._extract_entrance_exams(text)
        career["salary_range"].update(self._extract_salary_range(text))
        career["work_environment"] = self._extract_work_environment(text)
        career["career_progression"] = self._extract_growth_path(text)
        career["institutes"] = self._extract_institutes(text)
        career["example_profile"] = self._extract_example_profile(text)
        career["related_careers"] = self._extract_related_careers(text)

    def _section_between(self, text: str, start: str, ends: List[str]) -> str:
        pattern = re.escape(start) + r"\s*(.*?)"
        pattern += r"(?=" + "|".join(re.escape(end) for end in ends) + r"|$)"
        match = re.search(pattern, text, re.IGNORECASE)
        return match.group(1).strip() if match else ""

    def _normalize_heading_order(self, text: str) -> str:
        replacements = {
            "TRAITS PERSONALITY": "PERSONALITY TRAITS",
            "PATHWAY EDUCATIONAL": "EDUCATIONAL PATHWAY",
            "INCOME EXPECTED": "EXPECTED INCOME",
            "PATH GROWTH EXPECTED": "EXPECTED GROWTH PATH",
            "EXPECTED GROWTH PATH": "EXPECTED GROWTH PATH",
            "EXPECTED GROWTH PATH": "EXPECTED GROWTH PATH",
            "INSTITUTES GOVERNMENT": "GOVERNMENT INSTITUTES",
            "INSTITUTES PRIVATE": "PRIVATE INSTITUTES",
        }
        for old, new in replacements.items():
            text = re.sub(re.escape(old), new, text, flags=re.IGNORECASE)
        text = re.sub(r"EXPECTED\s+GROWTH\s+PATH", "EXPECTED GROWTH PATH", text, flags=re.IGNORECASE)
        return text

    def _extract_personality_traits(self, text: str) -> List[str]:
        section = self._section_between(text, "PERSONALITY TRAITS", ["SCHOLARSHIPS", "FEES"])
        if not section:
            return []

        matches = re.findall(
            r"\b(You\s+(?:like|enjoy|are|have|can|prefer|love|want|take|pay)\b.*?)(?=\s+You\s+(?:like|enjoy|are|have|can|prefer|love|want|take|pay)\b|$)",
            section,
            re.IGNORECASE,
        )
        return [self._clean_sentence(item) for item in matches if len(item.strip()) > 8]

    def _extract_scholarships(self, text: str) -> List[str]:
        section = self._section_between(text, "SCHOLARSHIPS", ["LOANS", "EXPECTED INCOME"])
        candidates = re.findall(
            r"([A-Z][A-Za-z&\-\s]+Scholarship(?:\s*-\s*[^.]+|\s+[^.]+)?)",
            section,
        )
        cleaned = []
        for candidate in candidates:
            value = self._clean_sentence(candidate)
            value = re.sub(r"\s+(This|The|About|Visit)\b.*$", "", value).strip()
            if value and value not in cleaned:
                cleaned.append(value)
        return cleaned

    def _extract_numbered_steps(self, text: str) -> List[str]:
        section = self._section_between(text, "EDUCATIONAL PATHWAY", ["LOANS", "EXPECTED INCOME", "WHERE WILL YOU WORK"])
        if not section:
            return []

        steps = re.findall(
            r"(?:^|\s)(\d+\.\s*.*?)(?=\s+\d+\.\s+|\s+For admissions|\s+Please check|$)",
            section,
            re.IGNORECASE,
        )
        return [self._clean_sentence(step) for step in steps if len(step.strip()) > 4]

    def _extract_degrees(self, text: str) -> List[str]:
        degree_patterns = [
            r"\bB\.?\s*Tech\b",
            r"\bB\.?\s+E\.?\b|\bB\.E\.",
            r"\bM\.?\s*Tech\b",
            r"\bM\.?\s+E\.?\b|\bM\.E\.",
            r"\bDiploma\b",
            r"\bBachelor'?s degree\b",
            r"\bMaster'?s degree\b",
        ]
        degrees = []
        for pattern in degree_patterns:
            for match in re.findall(pattern, text, re.IGNORECASE):
                value = self._clean_sentence(match).replace("  ", " ")
                if value and value not in degrees:
                    degrees.append(value)
        return degrees

    def _extract_entrance_exams(self, text: str) -> List[str]:
        known_exams = [
            "JEE Main",
            "JEE Advanced",
            "AME CET",
            "GATE",
            "NEET",
            "BITSAT",
            "VITEEE",
            "SRMJEEE",
            "MHT CET",
            "WBJEE",
        ]
        found = []
        for exam in known_exams:
            if re.search(re.escape(exam), text, re.IGNORECASE):
                found.append(exam)
        return found

    def _extract_salary_range(self, text: str) -> Dict[str, Any]:
        salary_text = self._section_between(text, "EXPECTED INCOME", ["WHERE WILL YOU WORK", "WHERE WILL YOU STUDY"])
        matches = re.findall(r"INR\s*([\d,]+)\s*-\s*([\d,]+)", salary_text or text, re.IGNORECASE)
        if not matches:
            return {"min": None, "max": None, "currency": "INR"}

        low, high = matches[-1]
        try:
            return {
                "min": int(low.replace(",", "")),
                "max": int(high.replace(",", "")),
                "currency": "INR",
            }
        except ValueError:
            return {"min": None, "max": None, "currency": "INR"}

    def _extract_work_environment(self, text: str) -> Dict[str, Any]:
        section = self._section_between(text, "WHERE WILL YOU WORK", ["WHERE WILL YOU STUDY", "GOVERNMENT INSTITUTES"])
        places_match = re.search(
            r"Places\s+of\s+Work:\s*(.*?)(?=Work Environment:|$)",
            section,
            re.IGNORECASE,
        )
        environment_match = re.search(
            r"Work Environment:\s*(.*?)(?=Search keywords|Opportunities|WHERE WILL YOU STUDY|$)",
            section,
            re.IGNORECASE,
        )

        places_text = self._clean_sentence(places_match.group(1)) if places_match else ""
        places_text = re.sub(r"EXPECTED GROWTH PATH.*?(?=\b(?:and|or)?\s*[A-Z]?[a-z]+\.|$)", "", places_text)
        places_text = re.sub(r"\b(?:Graduate|Junior|Senior|Assistant|Trainee|Principal)\b.*$", "", places_text)
        places_text = re.sub(r"\s+", " ", places_text).strip()
        places = [item.strip(" .") for item in re.split(r",|\bor\b", places_text) if len(item.strip()) > 2]
        if places and places[-1].lower() == "research" and "agencies" in section.lower():
            places[-1] = "Research agencies"

        environment = self._clean_sentence(environment_match.group(1)) if environment_match else ""
        environment = re.sub(r"\b[A-Za-z/ ]+→\s*[A-Za-z/ ]+\s+(?=may extend|You can|It is)", "", environment)
        return {
            "places": places,
            "description": environment,
        }

    def _extract_growth_path(self, text: str) -> List[str]:
        section = self._section_between(text, "EXPECTED GROWTH PATH", ["Search keywords", "WHERE WILL YOU STUDY"])
        section = re.sub(r"\s+", " ", section).strip()
        if not section:
            return []

        section = re.sub(r"^.*?\b(?=Graduate|Junior|Assistant|Trainee|Entry|Project|Research)", "", section, flags=re.IGNORECASE)
        section = re.sub(r"Work Environment:.*?work hours", "", section, flags=re.IGNORECASE)
        section = re.sub(r"\s+may extend\b.*$", "", section, flags=re.IGNORECASE)
        section = re.sub(r"\b(Engineer|Officer|Analyst|Scientist|Technologist)\s+([A-Z][A-Za-z/ ]+?(?:Engineer|Officer|Analyst|Scientist|Technologist))\b", r"\1 → \2", section)
        parts = re.split(r"\s*(?:→|->|=>)\s*", section)
        return [self._clean_sentence(part) for part in parts if len(part.strip()) > 2]

    def _extract_institutes(self, text: str) -> Dict[str, List[str]]:
        return {
            "government": self._extract_institute_list(text, "GOVERNMENT INSTITUTES", ["PRIVATE INSTITUTES", "DISTANCE LEARNING", "EXAMPLE FROM THE FIELD"]),
            "private": self._extract_institute_list(text, "PRIVATE INSTITUTES", ["DISTANCE LEARNING", "EXAMPLE FROM THE FIELD", "Information on the institute rankings"]),
            "distance_learning": self._extract_institute_list(text, "DISTANCE LEARNING", ["EXAMPLE FROM THE FIELD", "Information on the institute rankings"]),
        }

    def _extract_institute_list(self, text: str, start: str, ends: List[str]) -> List[str]:
        section = self._section_between(text, start, ends)
        section = re.sub(r"\([^)]*\)", " ", section)
        items = re.findall(r"(?:^|\s)\d+\.\s*(.*?)(?=\s+\d+\.|$)", section)
        return [self._clean_sentence(item) for item in items if len(item.strip()) > 4]

    def _extract_example_profile(self, text: str) -> Dict[str, str]:
        section = self._section_between(text, "EXAMPLE FROM THE FIELD", ["Source:", "*The above information"])
        name = ""
        name_match = re.match(r"([A-Z][A-Za-z.\s]+?),", section)
        if name_match:
            name = self._clean_sentence(name_match.group(1))
        return {
            "name": name,
            "title": "",
            "achievement": self._clean_sentence(section),
        }

    def _extract_related_careers(self, text: str) -> List[str]:
        match = re.search(r"Search keywords\.*\s*\d*\s*(.*?)(?=WHERE WILL YOU STUDY|GOVERNMENT INSTITUTES|$)", text, re.IGNORECASE)
        if not match:
            return []
        return [item.strip(" .") for item in match.group(1).split(",") if len(item.strip()) > 2]

    def _clean_sentence(self, value: str) -> str:
        value = re.sub(r"\s+", " ", value)
        value = re.sub(r"^[•*\-+\s]+", "", value)
        value = re.sub(r"\s+([,.;:])", r"\1", value)
        return value.strip(" -*")

    def _clean_joined_text(self, lines: List[str]) -> str:
        text = " ".join(line.strip() for line in lines if line.strip())
        text = re.sub(r"\s+", " ", text)
        text = text.replace(" - ", "-")
        text = text.replace(" / ", "/")
        text = re.sub(r"\s+([,.;:])", r"\1", text)
        return text.strip()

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
