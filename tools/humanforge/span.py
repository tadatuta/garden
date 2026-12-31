"""Cut annular pieces from posed source skins for sculptures with their own axes.

Run from the same source folder as cast.py. The binary attributes hold one
pair of coordinates for each source vertex and the original indexed faces.
"""
from pathlib import Path
import base64
import json
import sys

import numpy as np
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components, shortest_path
from scipy.sparse.linalg import spsolve

from fit import boundary, source
from hand import load as hand_source


def largest(t):
    n = t.max() + 1
    a, b = t.ravel(), np.roll(t, 1, axis=1).ravel()
    graph = coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n))
    _, components = connected_components(graph, directed=False)
    labels = components[t[:, 0]]
    return t[labels == np.bincount(labels).argmax()]


def model(name):
    if name in ("adam", "eve"):
        p, t, _, bones = source(name)
        keys = ("RightArm", "RightForeArm", "RightHand", "RightUpLeg", "RightLeg",
                "RightFoot", "RightToeBase", "Hips", "Neck")
    else:
        m = json.loads(Path(name + ".high.glb.json").read_text())
        p = np.array(m["body"]["p"])
        t = np.array(m["body"]["t"]).reshape(-1, 3)
        bones = m["bones"]
        keys = ("R_UpperArm", "R_Forearm", "R_Hand", "R_Thigh", "R_Calf", "R_Foot",
                "R_Toe0", "Pelvis", "Neck")
        # Weld the GLB's split UV seams. Skip the separate belt.
        _, idx, j = np.unique(np.round(p, 4), axis=0, return_index=True, return_inverse=True)
        p, t = p[idx], j[t]
        t = largest(t[(np.diff(np.sort(t, axis=1)) > 0).all(axis=1)])
    return p, t, [np.array(bones[k]) for k in keys]


def region(p, bones, part):
    shoulder, elbow, wrist, hip, knee, ankle, _, pelvis, neck = bones
    x, y, z = p.T

    def line(a, b):
        d = b - a
        u = (p - a) @ d / (d @ d)
        return u, np.linalg.norm(p - a - u[:, None] * d, axis=1)

    if part < 2:
        s, e, w = (shoulder, elbow, wrist) if part == 0 else (hip, knee, ankle)
        a, d = line(s, e)
        u, q = line(e, w)
        t = np.where((a + u) > 1, 1 + u, a) / 2
        radius = 0.115 if part == 0 else 0.122
        return (np.where(t < 0.5, d, q) < radius) & (x < 0), t
    if part == 2:
        return abs(x) < 0.181, (y - pelvis[1]) / (neck[1] - pelvis[1])
    return (x < 0) & (y < ankle[1] + 0.092), (ankle[1] - y) / 0.112 + 1.3 * (z - ankle[2]) / 0.14


def strip(p, t, bones, part, lo, hi):
    if part == 4:
        mask, axis = np.ones(len(p), dtype=bool), p[:, 1]
    else:
        mask, axis = region(p, bones, part)
    t = largest(t[(mask & (axis >= lo) & (axis <= hi))[t].all(axis=1)])
    # Prune ears at the cut so mapping either rim to one height never
    # flattens a triangle. Keep vertex-to-source correspondence.
    while True:
        rims = sorted(boundary(t), key=lambda ring: axis[ring].mean())
        assert len(rims) == 2
        ears = np.logical_or.reduce([np.isin(t, r).all(axis=1) for r in rims])
        if not ears.any():
            break
        t = t[~ears]
    ids, faces = np.unique(t, return_inverse=True)
    faces = faces.reshape(-1, 3)
    assert np.array_equal(ids[faces], t)
    return p[ids], faces, [np.searchsorted(ids, r) for r in rims]


def chart(p, t, rims):
    # Open an angular seam along a shortest path on the dual graph. Its
    # integer winding lets the linear solve work across the cut without
    # duplicating vertices, even for an elbow bent in the source pose.
    face = {(i, j): k for k, tri in enumerate(t) for i, j in zip(tri, np.roll(tri, -1))}
    for k, ring in enumerate(rims):
        for i, j in zip(ring, np.roll(ring, -1)):
            face[j, i] = len(t) + k
    i, j = np.array(list(face)).T
    h = np.array([face[a, b] for a, b in zip(i, j)])
    q = np.array([face[b, a] for a, b in zip(i, j)])
    edge = np.linalg.norm(p[i] - p[j], axis=1)
    links = coo_matrix((edge, (h, q)), shape=(len(t) + 2,) * 2)
    _, prev = shortest_path(links.tocsr(), indices=len(t), return_predecessors=True)
    step = len(t) + 1
    jumps = np.zeros(len(p))
    path = []
    while step != len(t):
        prev_step = prev[step]
        a = np.flatnonzero((h == step) & (q == prev_step))[0]
        b = np.flatnonzero((h == prev_step) & (q == step))[0]
        path.append((a, b))
        step = prev_step
    weight = edge ** -1.2
    for a, b in path:
        jumps[i[a]] += weight[a]
        jumps[i[b]] -= weight[b]
    adj = coo_matrix((weight, (i, j)), shape=(len(p),) * 2).tocsr()
    laplace = diags(adj.sum(axis=1).A1) - adj
    fixed = np.hstack(rims)
    free = np.setdiff1d(np.arange(len(p)), fixed)
    uv = np.zeros((len(p), 2))
    for k, (rim, start) in enumerate(zip(rims, [j[path[-1][0]], j[path[0][0]]])):
        if k:
            rim = rim[::-1]
        rim = np.roll(rim, -np.flatnonzero(rim == start)[0])
        distance = np.linalg.norm(p[rim] - np.roll(p[rim], 1, axis=0), axis=1)
        distance = 0.6 * distance + 0.4 * distance.mean()
        uv[rim, 0] = (np.cumsum(distance) - distance[0]) / distance.sum()
        uv[rim, 1] = k
    # Positive weights preserve order through the shoulder and the heel.
    rhs = -laplace[free][:, fixed] @ uv[fixed]
    rhs[:, 0] += jumps[free]
    uv[free] = spsolve(laplace[free][:, free], rhs)
    uv[:, 0] %= 1
    return uv


limits = {
    "Male_Adult_09": [(0.1, 0.99), (0.15, 0.99), (0.2, 0.92), (-0.4, 1.9)],
    "Female_Adult_11": [(0.1, 0.99), (0.1, 0.99), (0.109, 0.916), (-0.4, 1.9)],
    "adam": [(0.109, 0.916), (0.109, 0.916), (0.109, 0.916), (-0.4, 1.53)],
    "eve": [(0.1, 0.99), (0.1, 0.99), (0.109, 0.916), (-0.4, 1.53)],
}


def encode(a):
    return base64.b64encode(a.astype("<u2").tobytes()).decode()


def extract(name):
    p, t, bones = model(name)
    hand = name if name in ("adam", "eve") else name + ".high.glb"
    palm, palm_faces, fingers = hand_source(hand)
    # Some sculpts have a continuous sleeve, forearm and hand. The extra
    # patch allows welding that wrist with exactly the same rim stitch.
    bands = limits[name] + [(-25, 0.63 * fingers[2, 0, 1])]
    for part, (lo, hi) in enumerate(bands):
        if part == 4:
            p, t = palm, palm_faces
        v, faces, rims = strip(p, t, bones, part, lo, hi)
        uv = np.rint(chart(v, faces, rims) * 65535)
        u, w = np.moveaxis(uv[faces] / 65535, 2, 0)
        u = (u - u[:, :1] + 0.5) % 1 - 0.5
        w -= w[:, :1].copy()
        area = u[:, 1] * w[:, 2] - u[:, 2] * w[:, 1]
        print(name, part, len(v), len(faces), area.min(), area.sum())
        assert area.min() > 0 and abs(area.sum() - 2) < 1e-7
        yield [encode(uv), encode(faces)]


if __name__ == "__main__":
    data = [list(extract(name)) for name in limits]
    Path(sys.argv[1]).write_text(
        "// Generated by tools/humanforge/span.py. CC0 HumanForge and MIT Microsoft Rocketbox.\n"
        + "export default " + json.dumps(data) + "\n"
    )
