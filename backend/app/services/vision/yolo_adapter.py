import os
import io
from typing import Optional
from backend.app.core.config import settings
from backend.app.schemas.recognition import BoundingBox
from backend.app.services.vision.base import ProductDetectorAdapter, DetectionResult, VisionAdapterError

class YOLOProductDetectorAdapter(ProductDetectorAdapter):
    """
    Modular YOLO Product Detection Adapter.
    Note: Generic COCO YOLO weights cannot recognize commercial retail brands or SKUs.
    This adapter only activates live YOLO inference when a custom retail-trained
    weights file is configured via YOLO_MODEL_PATH and the ultralytics package is installed.
    """

    def __init__(self, model_path: Optional[str] = None):
        self.model_path = model_path if model_path is not None else settings.YOLO_MODEL_PATH
        self._model = None
        self._runtime_available = self._check_ultralytics()

    def _check_ultralytics(self) -> bool:
        try:
            import importlib.util
            return importlib.util.find_spec("ultralytics") is not None
        except Exception:
            return False

    def is_available(self) -> bool:
        if not self.model_path or not os.path.isfile(self.model_path):
            return False
        return self._runtime_available

    def get_status_message(self) -> str:
        if not self.model_path:
            return "Trained retail YOLO weights not configured (YOLO_MODEL_PATH unset). Placeholder active."
        if not os.path.isfile(self.model_path):
            return f"Configured YOLO weights file not found at '{self.model_path}'. Placeholder active."
        if not self._runtime_available:
            return "YOLO runtime ('ultralytics') not installed. Placeholder active."
        return f"Trained retail YOLO model ready ({os.path.basename(self.model_path)})."

    def _load_model(self):
        if self._model is None and self.is_available():
            from ultralytics import YOLO  # type: ignore
            self._model = YOLO(self.model_path)
        return self._model

    def detect(self, image_bytes: bytes, content_type: str) -> DetectionResult:
        if not self.is_available():
            return DetectionResult(
                available=False,
                provider_name="yolo_placeholder",
                is_simulated=True,
                boxes=[],
                status_message=self.get_status_message(),
            )

        try:
            from PIL import Image  # type: ignore
            model = self._load_model()
            image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
            results = model.predict(image, verbose=False)

            boxes = []
            top_label = None
            top_conf = 0.0

            for res in results:
                names = res.names or {}
                for box in res.boxes:
                    conf = float(box.conf[0])
                    cls_idx = int(box.cls[0])
                    label = str(names.get(cls_idx, f"class_{cls_idx}"))
                    xyxy = [float(v) for v in box.xyxy[0].tolist()]
                    boxes.append(
                        BoundingBox(
                            label=label,
                            confidence=round(conf, 4),
                            x1=xyxy[0],
                            y1=xyxy[1],
                            x2=xyxy[2],
                            y2=xyxy[3],
                        )
                    )
                    if conf > top_conf:
                        top_conf = conf
                        top_label = label

            return DetectionResult(
                available=True,
                provider_name="yolo_trained_retail",
                is_simulated=False,
                boxes=boxes,
                top_label=top_label,
                top_confidence=round(top_conf, 4) if top_label else None,
                status_message=f"Detected {len(boxes)} object(s) using trained YOLO model.",
            )
        except Exception as exc:
            raise VisionAdapterError(f"YOLO inference failed: {exc}", status_code=503)
