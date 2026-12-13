"""產生佔位 App 圖示（T8 會換成正式圖示）。

用法：python3 scripts/generate_icons.py（需要 Pillow）
"""

from pathlib import Path

from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parent.parent / "public"
TEAL = (15, 118, 110, 255)
WHITE = (255, 255, 255, 255)


def draw_icon(size: int, *, maskable: bool = False, rounded: bool = False) -> Image.Image:
    img = Image.new("RGBA", (size, size), TEAL if not rounded else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=size * 0.22, fill=TEAL)
    # maskable 圖示需把主體放在中央 80% 安全區內
    pad = size * (0.26 if maskable else 0.2)
    left, top, right, bottom = pad, pad, size - pad, size - pad
    # 簡化的帳本：白色方塊 + 三條橫線
    d.rounded_rectangle([left, top, right, bottom], radius=size * 0.06, fill=WHITE)
    line_w = max(2, round(size * 0.045))
    for i in range(3):
        y = top + (bottom - top) * (0.3 + i * 0.2)
        d.rounded_rectangle(
            [left + size * 0.1, y - line_w / 2, right - size * 0.1, y + line_w / 2],
            radius=line_w / 2,
            fill=TEAL,
        )
    return img


def main() -> None:
    PUBLIC.mkdir(exist_ok=True)
    draw_icon(192).save(PUBLIC / "pwa-192x192.png")
    draw_icon(512).save(PUBLIC / "pwa-512x512.png")
    draw_icon(512, maskable=True).save(PUBLIC / "maskable-icon-512x512.png")
    # iOS 會自己裁圓角，apple-touch-icon 不可透明
    draw_icon(180).convert("RGB").save(PUBLIC / "apple-touch-icon.png")
    draw_icon(64).convert("RGB").save(PUBLIC / "favicon-64.png")


if __name__ == "__main__":
    main()
