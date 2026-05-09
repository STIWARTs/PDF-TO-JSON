# Complete Setup Guide

This guide explains how a new person can rebuild the same working setup from scratch and generate the same kind of `careers_data.json` output.

The working setup was built on Windows with an NVIDIA RTX 3050 4 GB GPU.

## 1. Install System Tools

### Install NVIDIA Driver

Install the latest NVIDIA driver for your GPU.

Verify the GPU is visible:

```powershell
nvidia-smi
```

Expected result:

- Your GPU name should appear.
- CUDA version should be shown.
- GPU memory should be visible.

In this project, the detected GPU was:

```text
NVIDIA GeForce RTX 3050, 4 GB VRAM
Driver CUDA capability: 13.2
```

### Install Poppler

`pdf2image` needs Poppler to convert PDF pages into images.

On Windows:

1. Download Poppler for Windows from:
   `https://github.com/oschwartz10612/poppler-windows/releases/`
2. Extract it somewhere stable, for example:
   `C:\poppler`
3. Add the Poppler `bin` folder to your system `PATH`, for example:
   `C:\poppler\Library\bin`
4. Restart PowerShell.
5. Verify:

```powershell
pdftoppm -v
```

## 2. Install `uv`

This project used `uv` to create a Python 3.12 environment.

Check whether it is already installed:

```powershell
uv --version
```

If not installed, install it from:

```text
https://docs.astral.sh/uv/getting-started/installation/
```

## 3. Clone Or Copy The Project

Place the project files in one folder.

Expected files:

```text
CareerGuidanceUI.jsx
Enginnering.pdf
ocr_pdf_to_json_extractor.py
```

Optional existing docs may also be present:

```text
QUICK_START.md
SETUP_GUIDE.md
IMPLEMENTATION_GUIDE.md
IMPLEMENTATION_PIPELINE.md
README_old.md
```

Open PowerShell in the project folder:

```powershell
cd C:\Users\stiwa\Downloads\Roadmap
```

## 4. Create The Working Python Environment

Do not use Python 3.14 for this project. PaddlePaddle did not provide compatible wheels for Python 3.14 during our setup.

Create a Python 3.12 environment:

```powershell
uv venv ocr-gpu-env --python 3.12
```

This creates:

```text
ocr-gpu-env
```

## 5. Install Paddle GPU Runtime

Install the PaddlePaddle GPU wheel.

This is the command that worked for this project:

```powershell
uv pip install --python .\ocr-gpu-env\Scripts\python.exe paddlepaddle-gpu==3.2.0 --index-url https://www.paddlepaddle.org.cn/packages/stable/cu126/
```

This installs the CUDA 12.6 Paddle runtime and related NVIDIA packages inside the environment.

## 6. Install OCR Dependencies

Install the remaining Python packages:

```powershell
uv pip install --python .\ocr-gpu-env\Scripts\python.exe pdf2image paddleocr pillow numpy
```

## 7. Verify GPU Paddle Works

Run:

```powershell
.\ocr-gpu-env\Scripts\python.exe -c "import paddle; print('compiled cuda:', paddle.device.is_compiled_with_cuda()); print('device:', paddle.device.get_device()); paddle.utils.run_check()"
```

Expected result:

```text
compiled cuda: True
device: gpu:0
PaddlePaddle works well on 1 GPU.
```

You may see a warning similar to:

```text
The installed Paddle is compiled with CUDNN 9.9, but CUDNN version in your machine is 9.5
```

In our setup, this warning appeared, but OCR still completed successfully.

## 8. Verify Python Imports

Run:

```powershell
.\ocr-gpu-env\Scripts\python.exe -c "import pdf2image, paddleocr, PIL, numpy, paddle; print('All imports OK')"
```

Expected:

```text
All imports OK
```

## 9. Prepare The PDF

Use a portrait-oriented scanned PDF for best results.

The current input file is:

```text
Enginnering.pdf
```

Important: the filename currently has a double `n` in `Enginnering`. Use the exact filename in commands unless you rename it.

## 10. Run The Extractor

Run:

```powershell
$env:PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK='True'
@('Enginnering.pdf', '') | .\ocr-gpu-env\Scripts\python.exe ocr_pdf_to_json_extractor.py
```

The first input is the PDF path.

The second input is blank, which means:

```text
lang = en
```

## 11. Expected Script Flow

The script should print steps like:

```text
Checking dependencies...
pdf2image installed
paddleocr installed
numpy installed

Processing: Enginnering.pdf
Converting PDF to images (DPI: 160)...
Converted 98 pages to images
Running PaddleOCR on 98 pages...
Processed page 10/98
...
OCR extraction complete
Split into 39 career blocks
Parsing 39 careers locally...
Extracted 39 careers successfully
Saved 39 careers to careers_data.json
```

## 12. Output File

The generated file is:

```text
careers_data.json
```

Each career contains fields like:

```json
{
  "title": "Aeronautical Engineer",
  "description": "...",
  "personality_traits": [],
  "education": {
    "pathways": [],
    "degrees": [],
    "entrance_exams": [],
    "duration_years": null
  },
  "salary_range": {
    "min": 18750,
    "max": 151250,
    "currency": "INR"
  },
  "scholarships": [],
  "work_environment": {
    "places": [],
    "description": ""
  },
  "career_progression": [],
  "institutes": {
    "government": [],
    "private": [],
    "distance_learning": []
  },
  "example_profile": {},
  "related_careers": [],
  "raw_text": "...",
  "source_page": 3
}
```

## 13. Check Output Coverage

Run this after extraction:

```powershell
$data = Get-Content careers_data.json -Raw | ConvertFrom-Json
$careers = @($data.careers)
"Total careers: $($careers.Count)"
"Descriptions: $(@($careers | Where-Object { $_.description }).Count)"
"Traits: $(@($careers | Where-Object { $_.personality_traits.Count -gt 0 }).Count)"
"Education pathways: $(@($careers | Where-Object { $_.education.pathways.Count -gt 0 }).Count)"
"Degrees: $(@($careers | Where-Object { $_.education.degrees.Count -gt 0 }).Count)"
"Entrance exams: $(@($careers | Where-Object { $_.education.entrance_exams.Count -gt 0 }).Count)"
"Salary: $(@($careers | Where-Object { $_.salary_range.min -ne $null }).Count)"
"Scholarships: $(@($careers | Where-Object { $_.scholarships.Count -gt 0 }).Count)"
"Work places: $(@($careers | Where-Object { $_.work_environment.places.Count -gt 0 }).Count)"
"Work descriptions: $(@($careers | Where-Object { $_.work_environment.description }).Count)"
"Growth paths: $(@($careers | Where-Object { $_.career_progression.Count -gt 0 }).Count)"
"Government institutes: $(@($careers | Where-Object { $_.institutes.government.Count -gt 0 }).Count)"
"Private institutes: $(@($careers | Where-Object { $_.institutes.private.Count -gt 0 }).Count)"
```

The latest working result was:

```text
Total careers:         39
Descriptions:          39
Traits:                28
Education pathways:    38
Degrees:               39
Entrance exams:        39
Salary:                37
Scholarships:          39
Work places:           36
Work descriptions:     38
Growth paths:          39
Government institutes: 39
Private institutes:    39
```

## 14. Why The Parser Works This Way

The PDF pages contain multiple visual boxes and columns.

Normal OCR text order can mix content like this:

```text
Scholarships -> Fees -> Education -> Loans -> Expected Income
```

That makes simple line-by-line parsing unreliable.

The script therefore:

1. Uses PaddleOCR to get recognized text and bounding boxes.
2. Sorts OCR lines by visual zones.
3. Keeps top title/description text first.
4. Reads left and right page regions separately.
5. Extracts fields from known headings such as `PERSONALITY TRAITS`, `EDUCATIONAL PATHWAY`, `EXPECTED INCOME`, `WHERE WILL YOU WORK`, and `GOVERNMENT INSTITUTES`.
6. Preserves `raw_text` so any missed field can be recovered later without rerunning OCR.

## 15. Troubleshooting

### No PaddlePaddle Wheel Found

If this happens:

```text
No matching distribution found for paddlepaddle
```

You are probably using an unsupported Python version.

Use Python 3.12:

```powershell
uv venv ocr-gpu-env --python 3.12
```

### GPU Environment Does Not Start

If the environment launcher is blocked by permissions, run the command outside restricted shells or approve execution when prompted.

### OCR Crashes During Full PDF

The RTX 3050 has 4 GB VRAM, so avoid parallel OCR inference.

The script is configured to:

- Use `dpi=160`
- Convert PDF with `thread_count=2`
- Run PaddleOCR page-by-page sequentially

This was stable in the working setup.

### JSON Has Empty Fields

Check:

- Is the PDF portrait-oriented?
- Is OCR reading the page text correctly?
- Are headings in the PDF similar to the known headings?
- Does the field exist inside `raw_text`?

If a value exists in `raw_text` but not in its structured field, the parser needs a new extraction rule.

### Poppler Error

If PDF conversion fails, check:

```powershell
pdftoppm -v
```

If this command is missing, Poppler is not correctly installed or not on `PATH`.

## 16. How To Improve Extraction Further

Possible next improvements:

- Add page image caching so parser changes do not require rerunning OCR.
- Save intermediate OCR output to `ocr_pages.json`.
- Improve field-specific parsing for example profiles and skills.
- Add a confidence report showing which careers have missing fields.
- Add CLI arguments instead of interactive `input()`.

