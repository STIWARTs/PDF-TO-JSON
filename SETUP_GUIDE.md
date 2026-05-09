# PaddleOCR Career Guidance PDF Extraction - Setup Guide

## Pipeline

```text
PDF -> Image -> PaddleOCR -> Local Parser -> JSON
```

## Installation Steps

### 1. Install Python Dependencies

```bash
pip install pdf2image paddleocr pillow numpy
```

### 2. Install System Dependencies

`pdf2image` needs Poppler to convert PDF pages into images.

#### Ubuntu/Debian

```bash
sudo apt-get update
sudo apt-get install poppler-utils
```

#### macOS

```bash
brew install poppler
```

#### Windows

1. Download Poppler from https://github.com/oschwartz10612/poppler-windows/releases/
2. Extract it.
3. Add the Poppler `bin` folder to your PATH.

PaddleOCR is installed through `pip`; no separate OCR executable path is required.

## Running the Extraction

```bash
python ocr_pdf_to_json_extractor.py
```

Follow the prompts:

1. Enter the path to your PDF file.
2. Enter the PaddleOCR language code, or press Enter for `en`.
3. Wait for processing to complete.

## Output

The script creates:

- `careers_data.json` - Complete structured data for all detected careers.

## Performance Tips

For a 500-page PDF:

- Start with `dpi=200` for a faster first pass.
- Increase to `dpi=300` if scans are faint or accuracy is low.
- The script uses 4 workers for page OCR.
- Test on a small PDF subset before running the full book.

Improve OCR accuracy:

1. Use clean scans with straight pages and strong contrast.
2. Use the correct PaddleOCR language code, such as `en`.
3. Increase DPI if text is small.
4. Review the JSON after extraction and clean any OCR mistakes.

## Troubleshooting

### "No module named 'paddleocr'"

```bash
pip install paddleocr
```

### "pdf2image: pdftoppm not found"

Install Poppler for your operating system and make sure it is on PATH.

### Low OCR Accuracy

1. Check PDF quality.
2. Try `dpi=300`.
3. Make sure the PaddleOCR language code matches the document.
4. Review and clean the generated JSON.

## JSON Output Structure

```json
{
  "metadata": {
    "total_careers": 500,
    "extraction_method": "PDF -> Image -> PaddleOCR -> Local Parser"
  },
  "careers": [
    {
      "id": "career-title",
      "title": "Career Title",
      "description": "...",
      "personality_traits": ["trait1", "trait2"],
      "education": {
        "pathways": [],
        "degrees": [],
        "entrance_exams": [],
        "duration_years": 4
      },
      "salary_range": {
        "min": 25000,
        "max": 100000,
        "currency": "INR"
      },
      "scholarships": [],
      "work_environment": {},
      "career_progression": [],
      "institutes": {},
      "example_profile": {},
      "skills_required": [],
      "related_careers": []
    }
  ]
}
```

## Next Steps After Extraction

1. Validate the extracted JSON.
2. Clean OCR errors where needed.
3. Load the JSON into the React UI.
4. Deploy or integrate the UI into your application.
