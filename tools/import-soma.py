"""Repack NVIDIA SOMA-X v0027 (Apache-2.0) into the Eden runtime format."""
import hashlib
import json
from pathlib import Path
import struct
import sys

import numpy as np


def source(file, digest):
    data = (Path(sys.argv[1]) / file).read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f'Unexpected SOMA-X revision for {file}')
    return data.decode()


usd = source("SOMA_template_rig.usda",
             "a952cb7bdf4ccd801e355d53122d395b985b69d0d9181439edad5081bb171856")
procedure = json.loads(source("SOMA_procedural_transforms.json",
                              "9853e19ab51625ffaa7d9e7ccf0e443272c2740837604e6bacd66604e8edf509"))
fields = {}
for line in usd.splitlines():
    if " = [" in line:
        key, value = line.split(" = [", 1)
        name = key.split()[-1]
        fields.setdefault(name, value.split("]")[0])
        if name == "skel:joints":
            break


def numbers(field, dtype="<f4"):
    return np.fromstring(fields[field].replace('(', '').replace(')', ''), dtype=dtype, sep=',')


paths = json.loads('[' + fields['joints'] + ']')
palette = json.loads('[' + fields['skel:joints'] + ']')
mapping = np.array([paths.index(p) for p in palette], dtype='u1')
xyz = numbers("points").reshape(-1, 3)
weights = numbers("primvars:skel:jointWeights").reshape(len(xyz), -1)
ids = mapping[numbers("primvars:skel:jointIndices", int)].reshape(weights.shape)
assert np.allclose(weights.sum(axis=1), 1) and np.all(weights >= 0)
assert np.all(numbers('faceVertexCounts') == 4)
quads = numbers('faceVertexIndices', '<u2').reshape(-1, 4)
faces = quads[:, [0, 1, 2, 0, 2, 3]]
header = json.dumps(dict(names=[p.split('/')[-1] for p in paths],
                         parents=[paths.index(p.rsplit('/', 1)[0]) if '/' in p else -1 for p in paths],
                         bind=numbers('bindTransforms').tolist(), procedure=procedure,
                         count=len(xyz), slots=weights.shape[1]), separators=(',', ':')).encode()
header += b' ' * (-len(header) % 4)
with Path('public/genesis/soma.bin').open('wb') as out:
    out.write(struct.pack('<I', len(header)))
    out.write(header)
    for data in (xyz, weights, ids, faces):
        out.write(data.tobytes())
print(len(paths), weights.shape, len(faces)*2)
