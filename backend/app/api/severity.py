"""Area calculation from user-confirmed leaf and affected-region masks."""
import io
import numpy as np
from PIL import Image, UnidentifiedImageError
from fastapi import APIRouter, File, UploadFile, HTTPException
router = APIRouter(prefix="/api/disease", tags=["Disease area"])

async def read_mask(file):
    data = await file.read(10 * 1024 * 1024 + 1)
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(413, "Mask exceeds 10 MB.")
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format != "PNG" or image.width * image.height > 4_000_000:
                raise ValueError()
            return np.asarray(image.convert("L")) >= 128
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Use a PNG mask of at most 4 megapixels.") from exc

@router.post("/severity")
async def severity(leaf_mask: UploadFile = File(...), affected_mask: UploadFile = File(...)):
    leaf = await read_mask(leaf_mask)
    affected = await read_mask(affected_mask)
    if leaf.shape != affected.shape or not leaf.any() or np.any(affected & ~leaf):
        raise HTTPException(422, "Masks must match in size, contain a leaf, and keep affected pixels inside it.")
    percent = float(100 * affected.sum() / leaf.sum())
    category = "low" if percent < 10 else "moderate" if percent < 30 else "high" if percent < 60 else "very high"
    return {"severity_percent": round(percent, 2), "remaining_leaf_percent": round(100-percent, 2),
            "category": category, "method": "user_confirmed_masks",
            "notice": "Area depends on the supplied masks. Categories are illustrative, not validated clinical thresholds. Confirm the diagnosis with a local extension service."}
