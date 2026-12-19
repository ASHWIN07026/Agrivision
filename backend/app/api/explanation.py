"""Occlusion sensitivity for the existing LiteRT classifier."""
import base64
import io
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError
from fastapi import APIRouter, File, UploadFile, HTTPException
from app.ml.image_preprocessing import resize_rgb
from app.ml.model_loader import get_disease_model, get_disease_classes, get_disease_metadata
from app.services.image_validation import validate_leaf_candidate, ValidatorUnavailable

router = APIRouter(prefix="/api/disease", tags=["Disease explanation"])

@router.post("/explain")
async def explain(file: UploadFile = File(...)):
    model = get_disease_model()
    if model is None:
        raise HTTPException(503, "Disease model unavailable.")
    data = await file.read(10 * 1024 * 1024 + 1)
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds 10 MB.")
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format not in ("JPEG", "PNG") or image.width * image.height > 4_000_000:
                raise ValueError()
            rgb = ImageOps.exif_transpose(image).convert("RGB")
        error = validate_leaf_candidate(rgb)
        if error:
            raise HTTPException(422, error)
        height, width = get_disease_metadata()["input_shape"][:2]
        pixels = resize_rgb(np.asarray(rgb), height, width)
    except ValidatorUnavailable as exc:
        raise HTTPException(503, str(exc)) from exc
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Upload a valid supported leaf image.") from exc
    scores = model.predict(pixels[None])[0]
    if not np.all(np.isfinite(scores)) or len(scores) != len(get_disease_classes()):
        raise HTTPException(500, "Model output unavailable.")
    index = int(np.argmax(scores))
    sensitivity = np.zeros((4, 4), dtype=np.float32)
    fill = pixels.mean(axis=(0, 1))
    for row in range(4):
        for col in range(4):
            masked = pixels.copy()
            y0, y1 = row * height // 4, (row + 1) * height // 4
            x0, x1 = col * width // 4, (col + 1) * width // 4
            masked[y0:y1, x0:x1] = fill
            score = float(model.predict(masked[None])[0][index])
            sensitivity[row, col] = max(0, float(scores[index]) - score) if np.isfinite(score) else 0
    peak = float(sensitivity.max())
    if peak <= 1e-6:
        return {"status": "unavailable", "notice": "Occlusion did not produce a measurable positive score change."}
    mask = Image.fromarray(np.uint8(sensitivity / peak * 150)).resize((width, height), Image.Resampling.BILINEAR)
    overlay = Image.new("RGB", (width, height), (255, 35, 20))
    base = Image.fromarray(np.uint8(np.clip(pixels, 0, 255)))
    output = Image.composite(overlay, base, mask)
    buffer = io.BytesIO()
    output.save(buffer, format="PNG")
    return {"status": "ok", "disease": get_disease_classes()[index], "method": "occlusion_sensitivity",
            "heatmap": "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii"),
            "notice": "Red regions reduced the predicted class score when obscured. This is model sensitivity, not a verified disease boundary."}
