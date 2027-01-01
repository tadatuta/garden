"""Extract and register SOMA-X faces. Run with OPENBLAS_NUM_THREADS=1."""

import base64
import json
import sys
from pathlib import Path

import numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from scipy.optimize import minimize


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def extract(source, low):
    p = source["mean"].astype(float)
    keep = (p[:, 1] >= 146) & (abs(p[:, 0]) < 12)
    keep[source["segment_mouth_bag"]] = False
    keep[source["segment_eye_bags"]] = False
    t = source["triangles_low" if low else "triangles"]
    ids, faces = np.unique(t[keep[t].all(1)], return_inverse=True)
    # Width through the eye centres, then piecewise registration to the
    # chin, mouth, nose tip, eyes and crown of the portrait rig.
    q = p[ids]
    q[:, 0] /= 11.7
    q[:, 1] = np.interp(
        q[:, 1],
        [146, 146.31, 151.1, 154.32, 157.45, 168.4],
        [-1, -0.96, -0.498, -0.265, 0.046, 1],
    )
    q[:, 2] = (q[:, 2] - 4.64) / 11.12
    return q, faces.reshape(-1, 3)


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


def raster(x, y, z, t):
    from scipy.ndimage import gaussian_filter, distance_transform_edt

    # 40 samples per portrait radius. The frontmost triangle wins.
    vertices = np.stack([x * 40, (1 + y) * 40, z], axis=1)
    grid = np.zeros((65, 29))
    for a, b, c in vertices[
        t[(y[t] > -1).all(1) & (y[t] < 0.8).all(1) & (z[t] > 0.08).all(1)]
    ]:
        u, v = b - a, c - a
        det = u[0] * v[1] - u[1] * v[0]
        if abs(det) < 1.0e-8:
            continue
        for j in range(
            max(0, int(min(a[1], b[1], c[1]))), min(65, 1 + int(max(a[1], b[1], c[1])))
        ):
            for i in range(
                max(0, int(min(a[0], b[0], c[0]))),
                min(29, 1 + int(max(a[0], b[0], c[0]))),
            ):
                l = ((i - a[0]) * v[1] - (j - a[1]) * v[0]) / det
                r = (u[0] * (j - a[1]) - u[1] * (i - a[0])) / det
                if l >= -1.0e-5 and r >= -1.0e-5 and l + r <= 1.00001:
                    grid[j, i] = max(grid[j, i], a[2] + l * u[2] + r * v[2])
    nearest = distance_transform_edt(
        grid == 0, return_distances=False, return_indices=True
    )
    return np.round(gaussian_filter(grid[tuple(nearest)], 1) * 255).astype("u1")


def area(q, t):
    a, b, c = q[t].transpose(1, 0, 2)
    return np.sum(a * np.cross(b, c), axis=1)


def chart(q, t):
    # Four cut loops. The eyelids and mouth are supplied separately by
    # the moving rig, so seal the skin underneath before fitting it.
    holes = tuple(boundary(t))
    assert len(holes) == 4
    triangles = t
    rest = q
    for rim in holes:
        fan = np.array([np.roll(rim, -1), rim, [len(rest)] * len(rim)]).T
        triangles = np.vstack([triangles, fan])
        centre = q[rim].mean(0)
        if centre[2] < 0.2:
            centre = [0, -1.15, -0.265]
        rest = np.vstack([rest, centre])
    assert len(triangles) == 2 * len(rest) - 4
    s = unit(rest)
    i, j = np.vstack([triangles[:, [0, 1]], triangles[:, [1, 2]], triangles[:, [2, 0]]]).T
    A = sparse.csr_matrix((np.ones(len(i)), (i, j)), shape=(len(rest), len(rest)))
    assert (A != A.T).nnz == 0
    A = sparse.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
    # Relax eye sockets, conchae and mouth interior before registration.
    # The animated lip ribbon will move over the resulting continuous skin.
    for _ in range(23 if len(q) > 2000 else 12):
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
            dot(i, np.cross(j, k)) - 0.097 * size - (0.00011 if n > 2000 else 0.0004)
        )
        neg = np.minimum(deficit, 0)
        coeff = neg / (0.00005 + size)

        def gradient(i, j, k):
            return (
                2
                * coeff[:, None]
                * (np.cross(j, k) - (0.194 + coeff)[:, None] * (2 * i - j - k))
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
        options=dict(maxiter=700, ftol=1e-13, gtol=1e-10, maxcor=7),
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
    height = 1 + 0.007 * (weights @ residual) / np.asarray(weights.sum(1)).ravel()
    return directions * height[:, None], triangles


def pack(a, kind):
    return base64.b64encode(np.asarray(a, dtype=kind).tobytes()).decode()


def write(source, path):
    with open(path, "w") as out:
        print("// Derived from NVIDIA SOMA-X by tools/soma/head.py", file=out)
        for key, low in [("head", False), ("headLow", True)]:
            q, t = extract(source, low)
            if not low:
                depth = raster(abs(q[:, 0]), q[:, 1], q[:, 2], t)
                print("export const faceDepth = " + json.dumps(pack(depth, "u1")), file=out)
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
            print(key, len(q), "vertices", len(t), "source triangles",
                  len(index) - len(t), "closure triangles")


if __name__ == "__main__":
    write(np.load(Path(sys.argv[1]) / "SOMA_neutral.npz"), sys.argv[2])
