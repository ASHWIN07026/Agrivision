"""Conservative color-based proposals for manual review, never disease diagnosis."""
import base64
import io
import numpy as np
from PIL import Image, ImageOps, ImageFilter, ImageDraw, UnidentifiedImageError
from fastapi import APIRouter, File, UploadFile, HTTPException

router = APIRouter(prefix="/api/disease", tags=["Leaf region proposals"])

def _png(image):
    stream = io.BytesIO()
    image.save(stream, format="PNG")
    return "data:image/png;base64," + base64.b64encode(stream.getvalue()).decode("ascii")

@router.post("/segment")
async def segment(file: UploadFile = File(...)):
    data = await file.read(10 * 1024 * 1024 + 1)
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds 10 MB.")
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format not in ("JPEG", "PNG") or image.width * image.height > 4_000_000:
                raise ValueError()
            rgb = ImageOps.exif_transpose(image).convert("RGB")
            rgb.thumbnail((320, 320))
    except (OSError, ValueError, UnidentifiedImageError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Upload a valid JPG or PNG.") from exc
    a = np.asarray(rgb, dtype=np.float32)
    r, g, b = a[:,:,0], a[:,:,1], a[:,:,2]
    green = (g > r * 1.08) & (g > b * 1.12) & (g > 35)
    if green.mean() < .10 or green.mean() > .95:
        return {"status": "unavailable", "notice": "A clear leaf region could not be proposed. Use manually prepared masks."}
    initial = Image.fromarray((green * 255).astype("uint8")).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    padded = ImageOps.expand(initial, border=1, fill=0)
    ImageDraw.floodfill(padded, (0, 0), 128)
    leaf = np.asarray(padded)[1:-1, 1:-1] != 128
    if not leaf.any() or leaf.mean() > .98:
        return {"status": "unavailable", "notice": "Leaf boundaries are uncertain. Use manually prepared masks."}
    interior = np.asarray(Image.fromarray((leaf * 255).astype("uint8")).filter(ImageFilter.MinFilter(5))) > 0
    discolored = interior & (r > g * 1.08) & (g > b * 1.15) & (r > 45)
    return {"status": "review_required", "leaf_mask": _png(Image.fromarray((leaf * 255).astype("uint8"))),
            "discoloration_mask": _png(Image.fromarray((discolored * 255).astype("uint8"))),
            "notice": "Color-based proposals can include soil, shadows and natural discoloration. They do not identify disease. Review and correct both masks before calculating area."}
