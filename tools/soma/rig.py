"""Read the native SOMA-X mid mesh in the rig's bind pose, Y up, centimetres."""

from pathlib import Path
import numpy as np
import json


def read(folder):
    folder = Path(folder)
    fields = {}
    with open(folder / "SOMA_template_rig.usda") as f:
        for line in f:
            if " = [" not in line:
                continue
            key, value = line.split(" = [", 1)
            fields.setdefault(key.split()[-1], value.split("]", 1)[0])
            if "skel:joints" in fields:
                break

    def names(field):
        return json.loads("[" + fields[field] + "]")

    def numeric(field, n):
        return np.fromstring(
            fields[field].replace("(", "").replace(")", ""), sep=","
        ).reshape(-1, n)

    paths = names("joints")
    parent = np.array(
        [paths.index(p.rsplit("/", 1)[0]) if "/" in p else -1 for p in paths]
    )
    joints = [p.split("/")[-1] for p in paths]
    bind = numeric("bindTransforms", 16).reshape(-1, 4, 4)
    pos = numeric("points", 3)
    skin = np.array([paths.index(p) for p in names("skel:joints")])
    ids = skin[numeric("primvars:skel:jointIndices", 11).astype(int)]
    weights = numeric("primvars:skel:jointWeights", 11)
    W = np.zeros((len(pos), len(paths)))
    np.add.at(W, (np.arange(len(pos))[:, None], ids), weights)
    assert np.allclose(W.sum(1), 1) and len(pos) == 18056
    return pos, joints, parent, bind[:, 3, :3], W
