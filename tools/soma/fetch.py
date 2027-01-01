"""Fetch only native assets from the pinned NVIDIA release, checking its manifest."""

from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
import sys

REVISION = "75acbe89a5082d2d36f1150bde8fb7d7b8d77f42"
FILES = {
    "SOMAHand.npz": "233e9225c1da05c6a3dd98107b9f027f2366e3b972bbe67e0d164e5d28619fff",
    "SOMA_neutral.npz": "5829af4a5333abdba5ad449360b868faacee99d395971e62f35c0e7169432b63",
    "SOMA_template_rig.usda": "a952cb7bdf4ccd801e355d53122d395b985b69d0d9181439edad5081bb171856",
}


def fetch(folder):
    folder.mkdir(parents=True, exist_ok=True)
    for file, expected in FILES.items():
        path = folder / file
        if path.exists() and sha256(path.read_bytes()).hexdigest() == expected:
            continue
        url = f"https://huggingface.co/nvidia/SOMA-X/resolve/{REVISION}/{file}"
        with urlopen(url, timeout=120) as stream:
            data = stream.read()
        if sha256(data).hexdigest() != expected:
            raise ValueError(f"Bad checksum for {file}")
        path.write_bytes(data)


if __name__ == "__main__":
    fetch(Path(sys.argv[1]))
