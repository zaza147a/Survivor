"""Run with the same RAGX environment as export-survivor-capsule.py."""
import io
import json
import runpy
import tempfile
import unittest
import zipfile
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]
exporter = runpy.run_path(str(root / "scripts/export-survivor-capsule.py"))
supplement = exporter["supplement"]


def bundle(entries):
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, "w") as archive:
        for name, content in entries:
            archive.writestr(name, content)
    stream.seek(0)
    return stream


class SupplementTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dest = Path(folder.name)
        self.catalog = self.dest / "catalog.json"
        self.before = b'{"420199":{"resource":"Ghost_Fire_TW"}}'
        self.catalog.write_bytes(self.before)
        bmp = io.BytesIO()
        Image.new("RGB", (24,24), "red").save(bmp, "BMP")
        self.bmp = bmp.getvalue()

    def test_merge(self):
        art = "data/texture/유저인터페이스/collection/Ghost_Fire_TW.bmp"
        supplement(self.dest, bundle([(art, self.bmp)]))
        original = (self.dest/"420199_art.png").read_bytes()
        supplement(self.dest, bundle([("420199.bmp", self.bmp)]))
        self.assertEqual(original, (self.dest/"420199_art.png").read_bytes())
        row = json.loads(self.catalog.read_bytes())["420199"]
        self.assertEqual(row["item"], row["collection"])
        self.assertTrue((self.dest/"420199.png").is_file())

    def test_reject_before_writing(self):
        for entries in [
            [("packed/420199.bmp.bin", b"packed")],
            [("../420199.bmp", self.bmp)],
            [("420199.bmp", b"invalid")],
            [("420199.bmp", self.bmp), ("420199_m.act", b"AC")],
            [("420199.bmp", self.bmp), ("420199.BMP", self.bmp)],
        ]:
            with self.assertRaises(ValueError):
                supplement(self.dest, bundle(entries))
            self.assertEqual(self.before, self.catalog.read_bytes())
            self.assertEqual([self.catalog], list(self.dest.iterdir()))


if __name__ == "__main__":
    unittest.main()
