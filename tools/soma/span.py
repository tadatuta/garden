"""Export continuous patches of SOMA-X skin for the individually rigged figures.

From project root run
    python tools/soma/span.py research/atlasrig src/world/nativeSpanData.js
"""

import base64
import json
import sys
from pathlib import Path

import numpy as np
from rig import read
from scipy.sparse import coo_matrix, diags
from scipy.sparse.csgraph import connected_components, shortest_path
from scipy.sparse.linalg import spsolve


def boundary(t):
    e = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    _, ii, n = np.unique(
        np.sort(e, axis=1), axis=0, return_index=True, return_counts=True
    )
    edges = dict(e[ii[n == 1]])
    while edges:
        a = next(iter(edges))
        path = []
        while a in edges:
            path.append(a)
            a = edges.pop(a)
        assert path[0] == a
        yield np.array(path)


def largest(t):
    n = t.max() + 1
    a, b = t.ravel(), np.roll(t, 1, axis=1).ravel()
    graph = coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n))
    _, components = connected_components(graph, directed=False)
    labels = components[t[:, 0]]
    return t[labels == np.bincount(labels).argmax()]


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
    weight = edge**-1.2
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


def region(p, part, get):
    x, y, z = p.T

    def line(a, b):
        d = b - a
        u = (p - a) @ d / (d @ d)
        return u, np.linalg.norm(p - a - u[:, None] * d, axis=1)

    if part < 2:
        start, middle, end = [
            get("Right" + k)
            for k in (("Arm", "ForeArm", "Hand"), ("Leg", "Shin", "Foot"))[part]
        ]
        a, d = line(start, middle)
        b, e = line(middle, end)
        upper = a + b < 1
        radius = np.where(upper, d, e)
        return (x < 0) & (radius < 13), np.where(upper, a, 1 + b) * 0.5
    if part == 2:
        return abs(x) < 20, (y - get("Hips")[1]) / (get("Neck1")[1] - get("Hips")[1])
    if part == 3:
        a = get("RightFoot")
        return (x < 0) & (y < a[1] + 9), (a[1] - y) / 11 + 1.3 * (z - a[2]) / 14
    a = get("RightHand")
    b = get("RightHandMiddle2")
    u, d = line(a, b)
    return (x < 0) & (d < 7), u


def strip(p, t, part, lo, hi, get):
    m, ax = region(p, part, get)
    t = largest(t[(m & (ax >= lo) & (ax <= hi))[t].all(1)])
    while True:
        rims = sorted(boundary(t), key=lambda ring: ax[ring].mean())
        assert len(rims) == 2, list(map(len, rims))
        ears = np.logical_or.reduce([np.isin(t, r).all(axis=1) for r in rims])
        if not ears.any():
            break
        t = t[~ears]
    idx, faces = np.unique(t, return_inverse=True)
    return idx, faces.reshape(-1, 3), [np.searchsorted(idx, r) for r in rims]


def relief(p, uv, part):
    # Separate anatomy from overall width and length. Around each station
    # fit a local ellipse and its first derivative (the cage supplies both).
    # What remains captures the asymmetric crest of the shin, ulna, etc.
    a = uv[:, 0] * (2 * np.pi)
    basis = np.column_stack((np.ones(len(a)), np.cos(a), np.sin(a)))
    result = np.empty(len(a))
    z = np.array([0, 0, 1] if part != 3 else [0, 1, 0])
    front = np.zeros(2)
    width = [0.09, 0.08, 0.105, 0.135, 0.13][part]
    for i, (_, v) in enumerate(uv):
        d = (uv[:, 1] - v) / width
        w = np.exp(-d * d)[:, None]
        design = np.hstack((basis, basis * d[:, None]))
        coeff = np.linalg.lstsq(design * w, p * w, rcond=None)[0]
        fit = basis[i] @ coeff[:3]
        radial = fit - coeff[0]
        result[i] = (p[i] - fit) @ radial / (radial @ radial)
        front += (coeff[1:3] @ z) * np.exp(-(((v - 0.5) / 0.22) ** 2))
    uv[:, 0] = (uv[:, 0] - np.arctan2(*front[::-1]) / (2 * np.pi)) % 1
    # Fade toward the cuff, where contact points are fixed by the pose.
    gain = np.sin(np.pi * uv[:, 1])
    return np.rint(127 * gain * np.tanh(result / 0.09))


def encode(a, dtype="<u2"):
    return base64.b64encode(a.astype(dtype).tobytes()).decode()


def extract(p, t, get, weights, names):
    cuts = [(0.17, 0.96), (0.12, 0.96), (0.02, 0.8), (-0.3, 1.52), (-0.25, 0.59)]
    # Four shorter patches for split rigs. The upper arm, forearm, thigh
    # and shin can rotate independently or disappear into a long sleeve.
    pieces = list(enumerate(cuts)) + [
        (0, (0.17, 0.53)),
        (0, (0.47, 0.96)),
        (1, (0.12, 0.53)),
        (1, (0.47, 0.96)),
    ]
    for part, (lo, hi) in pieces:
        idx, faces, rims = strip(p, t, part, lo, hi, get)
        v = p[idx]
        uv = chart(v, faces, rims)
        # Locate the elbow or knee by the actual blend between the two
        # groups of twist joints. Match it to the authored hinge even when
        # the proximal and distal bands have unequal arc lengths.
        if part < 2 and lo < 0.3 and hi > 0.7:
            prefix = ("RightForeArm", "RightShin")[part]
            distal = [k for k, name in enumerate(names) if name.startswith(prefix)]
            w = weights[idx][:, distal].sum(axis=1).clip(0, 1)
            hinge = np.average(uv[:, 1], weights=w * (1 - w))
            assert 0.32 < hinge < 0.67
            uv[:, 1] = np.interp(uv[:, 1], [0, hinge, 1], [0, 0.5, 1])
        depth = relief(v, uv, part)
        uv = np.rint(uv * 65535)
        u, w = np.moveaxis(uv[faces] / 65535, 2, 0)
        u = (u - u[:, :1] + 0.5) % 1 - 0.5
        w -= w[:, :1].copy()
        area = u[:, 1] * w[:, 2] - u[:, 2] * w[:, 1]
        print(
            part,
            len(idx),
            list(map(len, rims)),
            round(area.min(), 8),
            round(area.sum(), 5),
            depth.std().round(2),
        )
        assert area.min() > 0 and abs(area.sum() - 2) < 1e-7
        yield [encode(uv), encode(faces), encode(depth, "i1")]


if __name__ == "__main__":
    p, names, _, joints, weights = read(sys.argv[1])
    get = dict(zip(names, joints)).__getitem__
    s = np.load(Path(sys.argv[1]) / "SOMA_neutral.npz")
    lod = s["lod_mid_to_low"]
    data = [
        list(extract(p[lod], s["triangles_low"], get, weights[lod], names)),
        list(extract(p, s["triangles"], get, weights, names)),
    ]
    Path(sys.argv[2]).write_text(
        "// Generated by tools/soma/span.py from NVIDIA SOMA-X. Apache 2.0.\n"
        + "export default "
        + json.dumps(data)
        + "\n"
    )
