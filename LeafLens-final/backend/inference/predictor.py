"""Plant disease predictor: loads the trained ResNet50 + CPGA checkpoint and classifies leaf images.

Usage in Python:
    from predictor import PlantDiseasePredictor
    predictor = PlantDiseasePredictor("models/resnet50_cpga_P8_seed43_best.pth")
    result = predictor.predict("leaf.jpg")          # path, bytes, file object or PIL image

Command line:
    python predictor.py models/resnet50_cpga_P8_seed43_best.pth leaf.jpg
"""
import io
import json
import sys
import time
from pathlib import Path
from typing import BinaryIO, Union

import torch
from PIL import Image, ImageFilter, ImageOps
from torchvision import transforms

from cpga_model import IMAGENET_MEAN, IMAGENET_STD, ResNet50CPGA

ImageInput = Union[str, Path, bytes, BinaryIO, Image.Image]


class AutoContrast:
    def __call__(self, img):
        return ImageOps.autocontrast(img)


class MedianDenoise:
    def __init__(self, size=3):
        self.size = size

    def __call__(self, img):
        return img.filter(ImageFilter.MedianFilter(size=self.size))


def p8_eval_transform(image_size: int = 150):
    """P8 evaluation preprocessing, exactly as used in training."""
    return transforms.Compose([
        AutoContrast(),
        MedianDenoise(size=3),
        transforms.Resize((image_size, image_size)),
        transforms.ToTensor(),
        transforms.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])


class PlantDiseasePredictor:
    def __init__(self, checkpoint_path: Union[str, Path], device: str = None,
                 fix_orientation: bool = True, max_input_side: int = None,
                 low_confidence_threshold: float = 0.5, num_threads: int = None):
        """
        checkpoint_path: the .pth file saved by the training notebook.
        device: "cuda", "cpu" or None (auto).
        fix_orientation: rotate phone photos upright using their EXIF tag.
        max_input_side: if set (e.g. 1024), very large photos are shrunk before P8 to speed up the
            median filter. None = exactly the training preprocessing.
        low_confidence_threshold: below this top-1 probability the result is flagged as uncertain.
        num_threads: CPU threads for PyTorch (None = PyTorch default).
        """
        if num_threads:
            torch.set_num_threads(num_threads)
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        ckpt = torch.load(checkpoint_path, map_location="cpu", weights_only=True)
        if ckpt.get("experiment", "cpga") != "cpga" or ckpt.get("backbone", "resnet50") != "resnet50":
            raise ValueError(f"Checkpoint is for {ckpt.get('backbone')}/{ckpt.get('experiment')}, "
                             "expected resnet50/cpga")
        self.class_names = list(ckpt["class_names"])
        self.image_size = int(ckpt.get("image_size", 150))
        self.model = ResNet50CPGA(num_classes=len(self.class_names))
        self.model.load_state_dict(ckpt["model_state_dict"], strict=True)
        self.model.to(self.device).eval()
        self.transform = p8_eval_transform(self.image_size)
        self.fix_orientation = fix_orientation
        self.max_input_side = max_input_side
        self.low_confidence_threshold = low_confidence_threshold
        self.checkpoint_info = {k: ckpt.get(k) for k in ("experiment", "backbone", "best_epoch", "image_size")}

    # ------------------------------------------------------------------ input handling
    def load_image(self, image: ImageInput) -> Image.Image:
        if isinstance(image, Image.Image):
            img = image
        elif isinstance(image, (bytes, bytearray)):
            img = Image.open(io.BytesIO(image))
        elif isinstance(image, (str, Path)):
            img = Image.open(image)
        else:                                            # file-like object (e.g. an upload stream)
            img = Image.open(image)
        img.load()
        if self.fix_orientation:
            img = ImageOps.exif_transpose(img)
        img = img.convert("RGB")                         # same as training (ImageFolder loader)
        if self.max_input_side and max(img.size) > self.max_input_side:
            img.thumbnail((self.max_input_side, self.max_input_side), Image.BILINEAR)
        return img

    def preprocess(self, image: ImageInput) -> torch.Tensor:
        return self.transform(self.load_image(image))

    # ------------------------------------------------------------------ prediction
    @torch.inference_mode()
    def predict_tensor(self, batch: torch.Tensor) -> torch.Tensor:
        return self.model(batch.to(self.device)).float().softmax(1).cpu()

    def _format(self, probs: torch.Tensor, top_k: int) -> dict:
        k = min(top_k, len(self.class_names))
        p, i = probs.topk(k)
        top = [{"label": self.class_names[j], "probability": round(float(q), 4)} for q, j in zip(p, i)]
        return {
            "prediction": top[0]["label"],
            "confidence": top[0]["probability"],
            "low_confidence": top[0]["probability"] < self.low_confidence_threshold,
            "top_k": top,
        }

    def predict(self, image: ImageInput, top_k: int = 3) -> dict:
        t0 = time.perf_counter()
        x = self.preprocess(image).unsqueeze(0)
        result = self._format(self.predict_tensor(x)[0], top_k)
        result["inference_ms"] = round((time.perf_counter() - t0) * 1000, 1)
        return result

    def predict_batch(self, images, top_k: int = 3) -> list:
        x = torch.stack([self.preprocess(im) for im in images])
        return [self._format(p, top_k) for p in self.predict_tensor(x)]


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python predictor.py <checkpoint.pth> <image> [<image> ...]")
        sys.exit(1)
    predictor = PlantDiseasePredictor(sys.argv[1])
    for path in sys.argv[2:]:
        print(path, json.dumps(predictor.predict(path), indent=2))
