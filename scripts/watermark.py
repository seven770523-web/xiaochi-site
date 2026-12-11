"""幫網站圖片加「小漆學長」浮水印。

從 _原始圖片/ 讀原圖，輸出到 assets/（覆蓋網站用的版本），原圖永遠不動。
用法：python scripts/watermark.py
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC, DST = ROOT / "_原始圖片", ROOT / "assets"
FONT = "C:/Windows/Fonts/msjhbd.ttc"
TEXT = "小漆學長"


def tiled_layer(size, text, font_px, opacity, angle=-28, color=(255, 255, 255)):
    """整張斜向平鋪的文字層。"""
    w, h = size
    diag = int(math.hypot(w, h)) + font_px * 4
    layer = Image.new("RGBA", (diag, diag), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    font = ImageFont.truetype(FONT, font_px)
    tw = d.textlength(text, font=font)
    step_x, step_y = int(tw + font_px * 2.2), int(font_px * 3.2)
    for row, y in enumerate(range(0, diag, step_y)):
        off = (row % 2) * step_x // 2
        for x in range(-step_x + off, diag, step_x):
            d.text((x, y), text, font=font, fill=color + (opacity,))
    layer = layer.rotate(angle, resample=Image.BICUBIC)
    left, top = (diag - w) // 2, (diag - h) // 2
    return layer.crop((left, top, left + w, top + h))


def corner_mark(img, text, font_px, opacity):
    """右下角一行清楚的署名。"""
    d = ImageDraw.Draw(img)
    font = ImageFont.truetype(FONT, font_px)
    tw = d.textlength(text, font=font)
    x, y = img.width - tw - font_px * 0.8, img.height - font_px * 1.8
    d.text((x + 1, y + 1), text, font=font, fill=(0, 0, 0, opacity // 2))
    d.text((x, y), text, font=font, fill=(255, 255, 255, opacity))


def mark_cutout(src, dst, opacity=34):
    """去背人像：浮水印只出現在人身上（跟著透明度遮罩）。"""
    im = Image.open(src).convert("RGBA")
    layer = tiled_layer(im.size, TEXT, max(18, im.width // 9), opacity)
    a = im.getchannel("A")
    la = layer.getchannel("A")
    layer.putalpha(Image.composite(la, Image.new("L", im.size, 0), a))
    out = Image.alpha_composite(im, layer)
    save(out, dst)


def mark_flat(src, dst, opacity=40):
    """一般圖片（證書）：斜向平鋪＋右下角署名。"""
    im = Image.open(src).convert("RGBA")
    fp = max(22, im.width // 14)
    out = Image.alpha_composite(im, tiled_layer(im.size, TEXT + "・僅供網站展示", fp, opacity, color=(120, 120, 120)))
    corner_mark(out, "© 小漆學長", max(18, im.width // 40), 200)
    save(out, dst)


def save(img, dst):
    if dst.suffix == ".webp":
        img.save(dst, "WEBP", quality=86, method=6)
    else:
        img.save(dst, optimize=True)
    print("ok", dst.relative_to(ROOT), img.size)


if __name__ == "__main__":
    for p in sorted((SRC / "me").glob("*.webp")):
        mark_cutout(p, DST / "me" / p.name)
    mark_cutout(SRC / "portrait-retouched-transparent.png", DST / "portrait-retouched-transparent.png")
    mark_flat(SRC / "fchfp-chi-visible.png", DST / "fchfp-chi-visible.png")
