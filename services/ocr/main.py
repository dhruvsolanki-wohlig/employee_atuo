from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import easyocr
import numpy as np
from PIL import Image
import io

app = FastAPI(
    title="Wohlig OCR Service",
    description="Extract tabular data from images using EasyOCR",
    version="1.0.0",
)

# CORS — allow calls from the Next.js app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["POST"],
    allow_headers=["*"],
)

# Initialize EasyOCR reader (CPU mode)
reader = easyocr.Reader(["en"], gpu=False)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/extract")
async def extract_table(file: UploadFile = File(...)):
    """Extract tabular data from an uploaded image or scanned PDF page."""
    contents = await file.read()
    image = Image.open(io.BytesIO(contents)).convert("RGB")
    img_array = np.array(image)

    # EasyOCR extraction
    results = reader.readtext(img_array, detail=1, paragraph=False)

    # Group results into rows by Y-coordinate proximity
    rows = group_into_rows(results, y_tolerance=15)

    if not rows:
        return JSONResponse({"headers": [], "rows": []})

    # Infer headers from first row
    headers = [cell["text"] for cell in rows[0]]
    data_rows = []

    for row in rows[1:]:
        obj = {}
        for i, cell in enumerate(row):
            key = headers[i] if i < len(headers) else f"col_{i}"
            obj[key] = cell["text"]
        data_rows.append(obj)

    return JSONResponse({"headers": headers, "rows": data_rows})


def group_into_rows(results, y_tolerance=15):
    """Group text bounding boxes into rows by proximity of Y centroid."""
    annotated = []
    for bbox, text, conf in results:
        y_center = (bbox[0][1] + bbox[2][1]) / 2
        x_center = (bbox[0][0] + bbox[2][0]) / 2
        annotated.append(
            {"text": text, "y": y_center, "x": x_center, "conf": conf}
        )

    annotated.sort(key=lambda r: r["y"])
    rows = []
    current_row = []
    last_y = None

    for item in annotated:
        if last_y is None or abs(item["y"] - last_y) <= y_tolerance:
            current_row.append(item)
        else:
            rows.append(sorted(current_row, key=lambda r: r["x"]))
            current_row = [item]
        last_y = item["y"]

    if current_row:
        rows.append(sorted(current_row, key=lambda r: r["x"]))

    return rows
