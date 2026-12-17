import os
from PIL import Image, ImageDraw

S = 512
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rounded_rectangle([96, 48, 416, 464], radius=36, fill=(245, 247, 250, 255),
                    outline=(20, 22, 26, 255), width=10)
d.rounded_rectangle([96, 48, 416, 150], radius=36, fill=(0, 128, 128, 255))
d.rectangle([96, 110, 416, 150], fill=(0, 128, 128, 255))
d.rectangle([232, 72, 280, 126], fill=(255, 255, 255, 255))
d.rectangle([214, 90, 298, 108], fill=(255, 255, 255, 255))
for i, y in enumerate(range(190, 420, 46)):
    d.rounded_rectangle([132, y, 380, y + 26], radius=8,
                        fill=(214, 226, 232, 255) if i % 2 == 0 else (232, 238, 242, 255))
d.rounded_rectangle([132, 190, 220, 216], radius=8, fill=(192, 57, 43, 255))

out = os.path.join(os.path.dirname(__file__), '..', 'desktop', 'build')
os.makedirs(out, exist_ok=True)
img.save(os.path.join(out, 'icon.png'))
print('icon written')
