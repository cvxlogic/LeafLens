"""ResNet50 + Colour-Prior Guided Attention (CPGA) — model definition for inference.

This must stay identical to the training notebook's model with attention="cpga" and amsf=False,
otherwise the trained checkpoint will not load. Do not rename layers or change their order.
"""
import torch
from torch import nn
from torch.nn import functional as F
from torchvision import models

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)


def color_indices(x_norm: torch.Tensor, eps: float = 1e-6) -> torch.Tensor:
    """Fixed colour-index maps (B, 4, H, W) from an ImageNet-normalised batch.

    Channels: ExG (leaf), ExR (browning / rust), Yellowness (chlorosis), Whiteness (mildew).
    """
    mean = torch.tensor(IMAGENET_MEAN, device=x_norm.device).view(1, 3, 1, 1)
    std = torch.tensor(IMAGENET_STD, device=x_norm.device).view(1, 3, 1, 1)
    rgb = (x_norm.float() * std + mean).clamp(0, 1)
    R, G, B = rgb.unbind(1)
    s = R + G + B + eps
    r, g, b = R / s, G / s, B / s
    v = rgb.amax(1)
    sat = (v - rgb.amin(1)) / (v + eps)
    return torch.stack([2 * g - r - b, 1.4 * r - g, (r + g) / 2 - b, v * (1 - sat)], 1)


class ColorPriorNet(nn.Module):
    """4 colour indices -> leaf map L and lesion map D (1/4 resolution)."""

    def __init__(self, hidden: int = 16):
        super().__init__()
        self.net = nn.Sequential(
            nn.Conv2d(4, hidden, 3, 2, 1, bias=False), nn.BatchNorm2d(hidden), nn.ReLU(inplace=True),
            nn.Conv2d(hidden, hidden, 3, 2, 1, bias=False), nn.BatchNorm2d(hidden), nn.ReLU(inplace=True),
            nn.Conv2d(hidden, 2, 1))

    def forward(self, idx: torch.Tensor) -> torch.Tensor:
        return self.net(idx).sigmoid()


class CPGAGate(nn.Module):
    """F' = F * (1 + gamma * sigmoid(Conv1x1([L, D])))"""

    def __init__(self):
        super().__init__()
        self.mix = nn.Conv2d(2, 1, 1)
        self.gamma = nn.Parameter(torch.zeros(1))

    def forward(self, feat: torch.Tensor, prior: torch.Tensor) -> torch.Tensor:
        a = self.mix(F.interpolate(prior, size=feat.shape[-2:], mode="bilinear", align_corners=False)).sigmoid()
        return feat * (1 + self.gamma * a)


class ResNet50CPGA(nn.Module):
    """ResNet50 with CPGA gates after layer2, layer3 and layer4, then GAP -> LayerNorm -> Dropout -> Linear."""

    def __init__(self, num_classes: int, dropout: float = 0.3):
        super().__init__()
        m = models.resnet50(weights=None)          # weights come from the trained checkpoint
        self.stages = nn.ModuleList([
            nn.Sequential(m.conv1, m.bn1, m.relu, m.maxpool, m.layer1, m.layer2),   # 512 x 19 x 19
            m.layer3,                                                               # 1024 x 10 x 10
            m.layer4,                                                               # 2048 x 5 x 5
        ])
        self.color_prior = ColorPriorNet()
        self.gates = nn.ModuleList([CPGAGate() for _ in range(3)])
        self.head = nn.Sequential(nn.LayerNorm(2048), nn.Dropout(dropout), nn.Linear(2048, num_classes))

    def forward(self, x: torch.Tensor, return_maps: bool = False):
        idx = color_indices(x)
        prior = self.color_prior(idx)
        for stage, gate in zip(self.stages, self.gates):
            x = gate(stage(x), prior)
        logits = self.head(x.mean((2, 3)))
        if return_maps:
            return logits, {"indices": idx, "prior": prior}
        return logits
