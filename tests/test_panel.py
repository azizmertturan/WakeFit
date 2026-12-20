"""Panelin görüntü işleme hattını kamera ve sunucu olmadan sına."""
import base64
from pathlib import Path
import sys
import unittest

import cv2 as cv
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "desktop"))
from server import process


def frame(mask):
    return dict(status="live", points=[], mask=base64.b64encode(mask).decode("ascii"),
                kind=1, goal=3, reps=0, angle="", ratio=4 / 3)


class MaskTests(unittest.TestCase):
    def setUp(self):
        self.mask = np.zeros((60, 80), dtype=np.uint8)

    def test_noise_is_removed(self):
        self.mask[20, 20] = 255
        result = process(frame(self.mask))
        self.assertEqual((result["regions"], result["motion"]), (0, 0))

    def test_two_blobs_hole_and_png(self):
        self.mask[5:15, 5:15] = 255
        self.mask[30:40, 50:60] = 255
        self.mask[10, 10] = 0
        result = process(frame(self.mask))
        self.assertEqual(result["regions"], 2)
        # 2 x (100 - 4 köşe) / 4800
        self.assertEqual(result["motion"], 4.0)
        png = np.frombuffer(base64.b64decode(result["image"]), np.uint8)
        image = cv.imdecode(png, cv.IMREAD_COLOR)
        self.assertEqual(image.shape, (60, 80, 3))
        self.assertTrue(np.all(image[10, 10] == 255))
        self.assertTrue(np.all(image[0, 0] == 0))

    def test_threshold(self):
        for level, area in ((127, 0), (128, 100)):
            self.mask.fill(level)
            self.assertEqual(process(frame(self.mask))["motion"], area)

    def test_bad_dimensions(self):
        with self.assertRaises(ValueError):
            process(frame(self.mask[:, :40].copy()))

    def test_invalid_pose(self):
        for points in ([[0, 0, 1]], [[float("nan"), .2, .9]] * 33):
            with self.assertRaises(ValueError):
                process(dict(frame(self.mask), points=points))


if __name__ == "__main__":
    unittest.main()
