# Quick Start Guide - Career Guidance Platform

## Your Extraction Flow

```text
PDF (scanned) -> Image -> PaddleOCR -> JSON -> UI
```

This keeps the extraction local and removes the old OCR engine, external parsing API, and image-processing dependency.

## What You Have

1. `ocr_pdf_to_json_extractor.py`
   - Converts a scanned PDF into page images.
   - Runs PaddleOCR on each page.
   - Splits extracted text into career blocks.
   - Saves structured output to `careers_data.json`.

2. `CareerGuidanceUI.jsx`
   - List view with search and filters.
   - Comparison matrix view.
   - Career progression view.
   - Responsive interactive modals.

3. `SETUP_GUIDE.md`
   - Python package installation.
   - Poppler setup for PDF-to-image conversion.
   - PaddleOCR troubleshooting.

4. `IMPLEMENTATION_GUIDE.md`
   - Full architecture and implementation notes.

## Quick Start

### Step 1: Create a Virtual Environment

```bash
python -m venv env
source env/bin/activate
```

On Windows:

```bash
env\Scripts\activate
```

### Step 2: Install Python Packages

```bash
pip install pdf2image paddleocr pillow numpy
```

### Step 3: Install Poppler

Ubuntu/Debian:

```bash
sudo apt-get install poppler-utils
```

macOS:

```bash
brew install poppler
```

Windows:

See `SETUP_GUIDE.md` for the Poppler download link and PATH setup.

### Step 4: Run Extraction

```bash
python ocr_pdf_to_json_extractor.py
```

When prompted:

1. Enter the path to your PDF.
2. Enter the PaddleOCR language code, or press Enter for `en`.
3. Wait for `careers_data.json` to be generated.

## Recommended Settings

Start with the defaults:

```python
dpi=200
lang="en"
thread_count=4
```

Use `dpi=300` for faint scans or small text. It will be slower but usually improves accuracy.

## Testing Your Setup

```bash
python -c "import pdf2image, paddleocr, PIL, numpy; print('All imports OK')"
pdftoppm -v
python -c "from pdf2image import convert_from_path; print(len(convert_from_path('your_pdf.pdf', first_page=1, last_page=1)))"
```

## Expected Output

```json
{
  "metadata": {
    "total_careers": 500,
    "extraction_method": "PDF -> Image -> PaddleOCR -> Local Parser"
  },
  "careers": [
    {
      "id": "agricultural-engineer",
      "title": "Agricultural Engineer",
      "description": "...",
      "personality_traits": [],
      "salary_range": {
        "min": 16000,
        "max": 60000,
        "currency": "INR"
      }
    }
  ]
}
```

## Checklist

```text
PRE-EXTRACTION:
[ ] Python 3.8+ installed
[ ] Virtual environment created
[ ] Python dependencies installed
[ ] Poppler installed
[ ] PDF file ready
[ ] Single-page conversion test passed

EXTRACTION:
[ ] Test with a small PDF subset
[ ] Run full extraction
[ ] Review generated JSON
[ ] Clean missing or corrupted fields

UI:
[ ] Load JSON into the React component
[ ] Test search and filters
[ ] Test comparison and progression views
```

## Common Issues

### "No module named 'paddleocr'"

```bash
pip install paddleocr
```

### "Poppler not found"

Install Poppler and make sure its `bin` directory is available on PATH.

### Low OCR Accuracy

1. Check scan quality.
2. Try `dpi=300`.
3. Use the correct PaddleOCR language code.
4. Review and clean the generated JSON.
