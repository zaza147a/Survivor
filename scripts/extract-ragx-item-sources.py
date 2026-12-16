"""Read only the indexed item BMPs using libarchive's multi-volume RAR5 reader."""
import argparse
import ctypes as c
from ctypes.util import find_library
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory


def read_members(paths, wanted):
    lib = c.CDLL(find_library("archive") or "libarchive.so.13")
    pointer, string = c.c_void_p, c.c_char_p

    def bind(name, result, *arguments):
        function = getattr(lib, "archive_" + name)
        function.argtypes = arguments
        function.restype = result
        return function

    reader = bind("read_new", pointer)()
    if not reader:
        raise MemoryError("Cannot allocate archive reader")
    release = bind("read_free", c.c_int, pointer)
    error = bind("error_string", string, pointer)

    def check(status):
        if status < 0:
            raise ValueError(error(reader))
        return status

    try:
        check(bind("read_support_format_rar5", c.c_int, pointer)(reader))
        files = (string * (len(paths) + 1))(*(bytes(p) for p in paths), None)
        start = bind("read_open_filenames", c.c_int, pointer, c.POINTER(string), c.c_size_t)
        check(start(reader, files, 10240))
        advance = bind("read_next_header", c.c_int, pointer, c.POINTER(pointer))
        pathname = bind("entry_pathname_utf8", string, pointer)
        read = bind("read_data", c.c_ssize_t, pointer, pointer, c.c_size_t)
        entry = pointer()
        found = set()
        while check(advance(reader, c.byref(entry))) != 1:
            member = (pathname(entry) or b"").decode().replace(chr(92), "/")
            if member not in wanted:
                continue
            if member in found:
                raise ValueError(f"Duplicate member {member}")
            found.add(member)
            data = c.create_string_buffer(1024 * 1024)
            size = check(read(reader, data, len(data)))
            raw = data.raw[:size]
            if hashlib.sha256(raw).hexdigest() != wanted[member]:
                raise ValueError(f"Invalid source {member}")
            yield member, raw
        if found != set(wanted):
            raise ValueError(f"Missing sources {sorted(set(wanted) - found)}")
    finally:
        release(reader)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("volumes", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Choose a new output directory")
    index = json.loads(Path(__file__).with_name("survivor-ragx-items.json").read_text())
    paths = []
    for row in index["volumes"]:
        path = args.volumes / row["file"]
        with path.open("rb") as stream:
            if (path.stat().st_size != row["size"]
                    or hashlib.file_digest(stream, "sha256").hexdigest() != row["oid"]):
                raise ValueError(f"Wrong volume or unresolved Git LFS pointer {path.name}")
        paths.append(path)
    wanted = {}
    for item in index["items"].values():
        stem = bytes.fromhex(item["resourceHex"]).decode("gbk")
        for kind in ("item", "collection"):
            wanted[f"texture/蜡历牢磐其捞胶/{kind}/{stem}.bmp"] = item[kind]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=args.output.parent) as temp:
        for member, raw in read_members(paths, wanted):
            target = Path(temp) / member
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes(raw)
        Path(temp).rename(args.output)
    print(f"Verified {len(paths)} volumes and {len(wanted)} BMPs")


if __name__ == "__main__":
    main()
