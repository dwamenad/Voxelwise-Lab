#!/usr/bin/env python3
"""Render three matched registration views from a completed capstone FEAT run."""

import argparse
from pathlib import Path

import nibabel as nib
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import binary_erosion, binary_fill_holes, shift


def normalized(image):
    values = image.get_fdata()
    return np.clip(values / np.percentile(values[values > 0], 99), 0, 1)


def render(registration, destination):
    anatomy_image = nib.as_closest_canonical(nib.load(registration / "highres.nii.gz"))
    functional_image = nib.as_closest_canonical(nib.load(registration / "example_func2highres.nii.gz"))
    if anatomy_image.shape != functional_image.shape or not np.allclose(
        anatomy_image.affine, functional_image.affine, atol=1e-3
    ):
        raise ValueError("The anatomical and registered functional images must share a voxel grid.")

    anatomy, functional = map(normalized, (anatomy_image, functional_image))
    overlap = np.argwhere((anatomy > 0.2) & (functional > 0.15))
    if not len(overlap):
        raise ValueError("No functional coverage overlaps the anatomy.")
    cuts = np.round(overlap.mean(axis=0)).astype(int)
    for state, displacement in (("expected", (0, 0, 0)), ("artifact", (18, -14, 8))):
        overlay = shift(functional, displacement, order=0, mode="constant", prefilter=False)
        canvas = Image.new("RGB", (960, 300), "#0c131b")
        draw = ImageDraw.Draw(canvas)
        font = ImageFont.load_default(size=18)
        for axis, plane in enumerate(("Sagittal", "Coronal", "Axial")):
            a = np.rot90(np.take(anatomy, cuts[axis], axis))
            f = np.rot90(np.take(overlay, cuts[axis], axis))
            mask = binary_fill_holes(f > 0.17)
            outline = mask & ~binary_erosion(mask)
            gray = np.repeat(a[..., None] * 217, 3, axis=2)
            rgb = gray * (1 - 0.32 * f[..., None]) + f[..., None] * [89, 33, 7]
            rgb[outline] = [245, 143, 64]
            panel = Image.fromarray(np.asarray(np.clip(rgb, 0, 255), dtype=np.uint8))
            panel.thumbnail((295, 260), Image.Resampling.LANCZOS)
            canvas.paste(panel, (axis * 320 + (320 - panel.width) // 2, 27 + (260 - panel.height) // 2))
            draw.text((axis * 320 + 18, 8), plane, fill="#e5eaf0", font=font)
            if axis:
                draw.line((axis * 320, 6, axis * 320, 291), fill="#34404c")
        canvas.save(destination / f"feat-capstone-registration-{state}.webp", quality=88)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("feat_output", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    render(args.feat_output / "reg", args.destination)
