"""Make a paint mask for a pet cut-out: white where the main fur colour is.
Usage: python3 tools/art/make-mask.py base.png mask.png"""
import sys, numpy as np, cv2
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
rgba = np.array(Image.open(src).convert('RGBA'))
hsv = cv2.cvtColor(rgba[..., :3], cv2.COLOR_RGB2HSV).astype(int)
solid = rgba[..., 3] > 200
fur = solid & (hsv[..., 1] > 70) & (hsv[..., 2] > 80)
main = np.bincount(hsv[..., 0][fur], minlength=180).argmax()
d = np.abs(hsv[..., 0] - main); d = np.minimum(d, 180 - d)
m = (fur & (d <= 14)).astype(np.uint8) * 255
m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
m = cv2.GaussianBlur(m, (3, 3), 0)
Image.fromarray(m).save(dst)
print(src, 'main hue', main)
