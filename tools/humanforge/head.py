"""Extract the actual skin and place the animated face landmarks in portrait space.

Run from the folder holding the four JSON exports. Keep the original indexed
triangles, welding UV seams. The single open border surrounds the neck.
"""

import base64
import json
import sys

import numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from scipy.optimize import minimize
from scipy.sparse.csgraph import connected_components

from fit import boundary, source, unit


def extract(name):
    if name in ("adam", "eve"):
        p, t, _, _ = source(name)
        chin, lip, nose, eye, top = (
            [1.508, 1.565, 1.595, 1.628, 1.7414]
            if name == "adam"
            else [1.393, 1.441, 1.466, 1.495, 1.6027]
        )
        keep = (p[:, 1] > (1.498 if name == "adam" else 1.387)) & (abs(p[:, 0]) < 0.11)
        t = t[keep[t].all(1)]
        xscale = 0.110 if name == "adam" else 0.104
        tip = p[:, 2][np.unique(t)].max()
    else:
        with open(name + ".high.glb.json") as f:
            data = json.load(f)
        b = data["bones"]
        p = np.array(data["head"]["p"])
        _, ids, inv = np.unique(p.round(5), axis=0, return_index=True, return_inverse=True)
        p = p[ids]
        t = inv[np.array(data["head"]["t"]).reshape(-1, 3)]
        # Both eyes are separate components. The blink and gaze system
        # supplies sclera, iris and eyelids, including the moving lining.
        edges = np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
        graph = sparse.coo_matrix((np.ones(len(edges)), edges.T), shape=(len(p), len(p)))
        _, labels = connected_components(graph, directed=False)
        t = t[labels[t[:, 0]] == np.bincount(labels).argmax()]
        eye, top = b["LEye"][1], p[:, 1].max()
        chin = eye - (top - eye) * 0.95
        lip = 0.5 * (b["MUpperLip"][1] + b["MBottomLip"][1])
        nose = b["MNose"][1] - 0.005
        xscale = b["LEye"][0] / 0.263
        tip = b["MNose"][2]
    t = t[np.diff(np.sort(t), axis=1).min(1) > 0]
    ids, t = np.unique(t, return_inverse=True)
    t = t.reshape(-1, 3)
    p = p[ids]
    # Piecewise affine registration along the brow, nose and mouth.
    q = p.copy()
    q[:, 0] /= xscale
    q[:, 1] = np.interp(
        p[:, 1],
        [chin - 0.12, chin, lip, nose, eye, top],
        [-1.8, -0.96, -0.498, -0.265, 0.046, 1.0],
    )
    q[:, 2] = 0.897 + (p[:, 2] - tip) / (top - eye)
    return q, t


def area(q, t):
    a, b, c = q[t].transpose(1, 0, 2)
    return np.sum(a * np.cross(b, c), axis=1)


def chart(q, t):
    (rim,) = boundary(t)
    # Cap the neck socket inside the posed neck to close a low view.
    top = len(q)
    triangles = np.vstack([t, np.array([np.roll(rim, -1), rim, [top] * len(rim)]).T])
    rest = np.vstack([q, [0, -1.15, -0.265]])
    s = unit(rest)
    i, j = np.vstack([triangles[:, [0, 1]], triangles[:, [1, 2]], triangles[:, [2, 0]]]).T
    A = sparse.csr_matrix((np.ones(len(i)), (i, j)), shape=(len(rest), len(rest)))
    assert (A != A.T).nnz == 0
    A = sparse.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
    # Relax eye sockets, conchae and mouth interior before registration.
    # The animated lip ribbon will move over the resulting continuous skin.
    for _ in range(40):
        s = unit(0.2 * s + 0.8 * (A @ s))

    # Constrain the spherical chart to positive area at every triangle,
    # including all the inner folds. Preserve the resolved parting and
    # high vertex density around the mouth, lids and nose.
    a, b, c = triangles.T
    n = len(s)

    def dot(x, y):
        return np.sum(x * y, axis=-1)

    def norm2(x):
        return dot(x, x)

    def merge(g, key):
        return np.array([np.bincount(key, weights=j, minlength=n) for j in g.T]).T

    def grad(x):
        u = x.reshape(-1, 3)
        z = np.linalg.norm(u, axis=1, keepdims=True)
        p = u / z
        i, j, k = p[triangles].transpose(1, 0, 2)
        size = norm2(i - j) + norm2(j - k) + norm2(k - i)
        deficit = (
            dot(i, np.cross(j, k)) - 0.125 * size - (0.00018 if n > 2000 else 0.000084)
        )
        neg = np.minimum(deficit, 0)
        coeff = neg / (0.00005 + size)

        def gradient(i, j, k):
            return (
                2
                * coeff[:, None]
                * (np.cross(j, k) - (0.25 + coeff)[:, None] * (2 * i - j - k))
            )

        g = (
            merge(gradient(i, j, k), a)
            + merge(gradient(j, k, i), b)
            + merge(gradient(k, i, j), c)
        )
        weight = 5e-6
        g += weight * (p - s)
        h = dot(neg, coeff) + 0.5 * weight * norm2(p - s).sum()
        return h, ((g - p * dot(p, g)[:, None]) / z).ravel()

    result = minimize(
        grad,
        s.ravel(),
        jac=True,
        method="L-BFGS-B",
        options=dict(maxiter=450, ftol=1e-13, gtol=1e-10, maxcor=7),
    )
    directions = unit(result.x.reshape(-1, 3))
    if n < 2000:
        # Modest conformal compression around eyes and mouth, keeping
        # the original connectivity and density along the hair line.
        depth = directions[:, 2].copy()
        shift = 0.185
        directions[:, :2] *= np.sqrt(1 - shift**2)
        directions[:, 2] += shift
        directions /= 1 + shift * depth[:, None]
    assert area(directions, triangles).min() > 1e-6

    # Keep local relief from the original scan in the fitted mesh. Bound
    # the residual on folds that were originally inside the mouth and ear.
    radius = np.linalg.norm(rest, axis=1)
    low = radius.copy()
    for _ in range(6):
        low = 0.4 * low + 0.6 * (A @ low)
    # Average in angular space, as opposing walls of an unfolded mouth
    # share no common edge. Keep the residual narrower than the eyelid.
    tree = cKDTree(directions)
    weights = tree.sparse_distance_matrix(tree, 0.135, output_type="coo_matrix")
    weights.data = np.exp(-0.5 * (weights.data / 0.043) ** 2)
    residual = np.tanh((radius - low) * 13)
    height = 1 + 0.006 * (weights @ residual) / np.asarray(weights.sum(1)).ravel()
    return directions * height[:, None], triangles


def pack(a, kind):
    return base64.b64encode(np.asarray(a, dtype=kind).tobytes()).decode()


def write(path):
    with open(path, "w") as out:
        print(
            "// Generated from HumanForge and Microsoft Rocketbox by tools/humanforge/head.py",
            file=out,
        )
        for key, name in [
            ("forgeM", "adam"),
            ("forgeF", "eve"),
            ("rocketM", "Male_Adult_09"),
            ("rocketF", "Female_Adult_11"),
        ]:
            q, t = extract(name)
            p, index = chart(q, t)
            coords = np.rint(p * 32000)
            assert area(coords / 32000, index).min() > 1e-6
            assert np.array_equal(index[: len(t)], t)
            record = {
                "vertices": pack(coords, "<i2"),
                "faces": pack(index, "<u2"),
                "original": len(t),
            }
            print(
                "export const " + key + " = " + json.dumps(record, separators=(",", ":")),
                file=out,
            )
            print(
                key,
                len(q),
                "vertices",
                len(t),
                "source triangles",
                len(index) - len(t),
                "collar triangles",
            )


if __name__ == "__main__":
    write(sys.argv[1])
