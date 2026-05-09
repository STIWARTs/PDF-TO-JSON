

<p align="center">
  <img src="s1.png" width="32%" />
  <img src="s2.png" width="32%" />
  <img src="s3.png" width="32%" />
</p>

Tested on : https://dsel.education.gov.in/careers/index.html -> vol 2 pdf (page 23-120)

This project converts a scanned career guidance PDF into structured JSON data that can be used by a React UI or any other application.

The current pipeline is:

```text
Scanned PDF -> Page Images -> PaddleOCR -> Column-aware Parser -> careers_data.json
```

## What This Project Does

- Reads a scanned PDF career book.
- Converts every page into an image.
- Runs OCR using PaddleOCR.
- Uses OCR box coordinates to reduce multi-column text mixing.
- Extracts structured career data into JSON.
- Generates fields such as title, description, personality traits, education path, salary, scholarships, work environment, growth path, institutes, and example profile.

## Project Files

| File | Purpose |
| --- | --- |
| `ocr_pdf_to_json_extractor.py` | Main OCR and parsing script |
| `Enginnering.pdf` | Input PDF used for extraction |
| `careers_data.json` | Generated structured output |
| `CareerGuidanceUI.jsx` | React UI component for viewing/searching career data |
| `COMPLETE_SETUP_GUIDE.md` | Full setup guide for a new machine/person |
| `QUICK_START.md` | Short legacy quick-start notes |
| `SETUP_GUIDE.md` | Legacy dependency setup notes |
| `IMPLEMENTATION_GUIDE.md` | Legacy architecture notes |
| `README_old.md` | Previous README backup |

## Current Output Quality

The latest run generated:

```text
Total careers:         39
Descriptions:          39
Personality traits:    28
Education pathways:    38
Degrees:               39
Entrance exams:        39
Salary ranges:         37
Scholarships:          39
Work places:           36
Work descriptions:     38
Growth paths:          39
Government institutes: 39
Private institutes:    39
```

Some values still depend on OCR quality and page layout. The script keeps a `raw_text` field for every career so missing or imperfect structured fields can still be recovered.

## Requirements

This project was tested on Windows with:

- Python 3.12
- PaddleOCR 3.5
- PaddlePaddle GPU 3.2.0
- NVIDIA RTX 3050 4 GB
- CUDA 12.6 runtime from Paddle wheel
- Poppler for PDF-to-image conversion
- `uv` for creating the working Python environment

The original `env` folder used Python 3.14, but PaddlePaddle did not provide compatible wheels for Python 3.14. The working setup uses `ocr-gpu-env` with Python 3.12.

## How To Run

Open PowerShell in the project folder:

```powershell
cd C:\Users\stiwa\Downloads\Roadmap
```

Run the extractor:

```powershell
$env:PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK='True'
@('Enginnering.pdf', '') | .\ocr-gpu-env\Scripts\python.exe ocr_pdf_to_json_extractor.py
```

The second empty input uses the default PaddleOCR language, `en`.

After the script finishes, it writes:

```text
careers_data.json
```

## Expected Runtime

On the RTX 3050 4 GB setup, the full 98-page PDF run takes around 4-6 minutes.

The script intentionally runs OCR sequentially instead of using multiple OCR threads. This avoids GPU memory crashes on 4 GB VRAM cards.

## Validate The Output

Check that JSON was generated:

```powershell
Get-Item careers_data.json
```

Check field coverage:

```powershell
$data = Get-Content careers_data.json -Raw | ConvertFrom-Json
$careers = @($data.careers)
"Total: $($careers.Count)"
"Descriptions: $(@($careers | Where-Object { $_.description }).Count)"
"Traits: $(@($careers | Where-Object { $_.personality_traits.Count -gt 0 }).Count)"
"Education: $(@($careers | Where-Object { $_.education.pathways.Count -gt 0 }).Count)"
"Salary: $(@($careers | Where-Object { $_.salary_range.min -ne $null }).Count)"
"Institutes: $(@($careers | Where-Object { $_.institutes.government.Count -gt 0 }).Count)"
```

## Using The React UI

This project now includes a built-in modern React + Vite application to visualize the extracted career data.

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)

### Setup & Run
To run the web interface locally, open a new terminal in the project directory (`C:\Users\stiwa\Downloads\Roadmap`) and follow these steps:

1. **Install Dependencies:**
   ```powershell
   npm install
   ```

2. **Start the Development Server:**
   ```powershell
   npm run dev
   ```

3. **View the Application:**
   Open your browser and navigate to the URL provided in the terminal (usually `http://localhost:5173/` or `http://localhost:5174/`).

The UI uses Tailwind CSS v4 and automatically loads the data from `careers_data.json`.

## Notes

- Keep the PDF in portrait orientation for best extraction.
- Multi-column pages are handled by coordinate-aware OCR sorting, but complex page layouts can still create noisy fields.
- `raw_text` is intentionally preserved for every career so the data can be re-parsed later without rerunning OCR.

