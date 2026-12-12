import sys, numpy as np, cv2
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = np.array(Image.open(src).convert('RGB')); h, w = im.shape[:2]
mx, mn = im.max(2), im.min(2)
def comps(m, conn):
    return cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=conn)
def touching(lab, region, minarea=0, st=None):
    ids = np.unique(lab[region]); ids = ids[ids > 0]
    if st is not None: ids = [i for i in ids if st[i, cv2.CC_STAT_AREA] > minarea]
    return np.isin(lab, ids)
grow = lambda m, k: cv2.dilate(m.astype(np.uint8), np.ones((k, k), np.uint8)) > 0
nb, lb, sb, _ = comps(mx < 10, 4)
edge = np.zeros((h, w), bool); edge[[0, -1], :] = True; edge[:, [0, -1]] = True
outside = touching(lb, edge)
nw, lw, sw, _ = comps((mn > 200) & (mx - mn < 30), 4)
ring = touching(lw, grow(outside, 5) & (lw > 0), 1500, sw)
outside |= ring
outside |= touching(lb, grow(ring, 5) & (lb > 0))
# light-grey fringe pixels hugging the ring
fr = grow(outside, 3) & ~outside & (mn > 150) & (mx - mn < 30)
outside |= fr
alpha = np.where(outside, 0, 255).astype(np.uint8)
alpha = cv2.erode(alpha, np.ones((3, 3), np.uint8))
alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
ys, xs = np.where(alpha > 10)
Image.fromarray(np.dstack([im, alpha])[ys.min():ys.max()+1, xs.min():xs.max()+1]).save(dst)
