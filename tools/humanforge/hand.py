"""Cut the right hand at the carpus and unwrap each digit on its own mesh.
Run next to adam.json, eve.json and the two Rocketbox *.high.glb.json.
"""

import base64
import json
import sys
import numpy as np
from scipy import sparse
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import spsolve
from fit import boundary, source, unit

names = ["adam", "eve", "Male_Adult_09.high.glb", "Female_Adult_11.high.glb"]


def load(name):
    if name in ("adam", "eve"):
        p, t, _, b = source(name)
        fingers = np.array(
            [
                [b[f"RightHand{k}{j}"] for j in (1, 2, 3)]
                for k in ("Thumb", "Index", "Middle", "Ring", "Pinky")
            ]
        )
        wrist = b["RightHand"]
    else:
        with open(name + ".json") as f:
            data = json.load(f)
        p = np.array(data["body"]["p"])
        t = np.array(data["body"]["t"]).reshape(-1, 3)
        b = {k: np.array(v) for k, v in data["bones"].items()}
        fingers = np.array(
            [[b[f"R_Finger{k}{j}"] for j in ("", 1, 2)] for k in range(5)]
        )
        wrist = b["R_Hand"]
        # Merge duplicate texture coordinates along the inner seam.
        _, idx, inv = np.unique(
            np.round(p, 5), axis=0, return_index=True, return_inverse=True
        )
        p, t = p[idx], inv[t]
    y = unit(fingers[2, 0] - wrist)
    x = fingers[4, 0] - fingers[1, 0]
    z = unit(np.cross(x, y))
    matrix = np.stack([np.cross(y, z), y, z]).T
    p = (p - wrist) @ matrix * 1000
    fingers = (fingers - wrist) @ matrix * 1000
    x, y, z = p.T
    keep = (abs(z) < 90) & (y > -25) & (abs(x) < 130)
    t = largest(t[keep[t].all(1)])
    ids, t = np.unique(t, return_inverse=True)
    t = t.reshape(-1, 3)
    assert len(list(boundary(t))) == 1
    return p[ids], t, fingers


def edges(t):
    return np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])


def largest(t):
    e = edges(t)
    g = sparse.csr_matrix((np.ones(len(e)), e.T))
    _, labels = connected_components(g, directed=False)
    labels = labels[t[:, 0]]
    return t[labels == np.bincount(labels).argmax()]


def project(p, f):
    along, dist, radial = [], [], []
    for j, b in enumerate(f):
        y = unit(b[2] - b[0])
        x = unit(np.cross(y, [1, 0, 0] if j == 0 else [0, 0, 1]))
        delta = p - b[0]
        t = delta @ y
        a = delta @ x
        b = delta @ np.cross(x, y)
        along.append(t)
        dist.append(a * a + b * b + np.minimum(0, t) ** 2)
        radial.append(np.stack([a, b]).T)
    part = np.argmin(dist, axis=0)
    return part, np.choose(part, along), np.array(radial)[part, np.arange(len(p))]


def disk(p, t, part, along, radial, j):
    # Cut on a complete edge loop near the metacarpophalangeal crease.
    # Stop before the thumb web, which is wider than a finger.
    maximum = along[part == j].max()
    for threshold in np.arange(0.36 if not j else 0.04, 0.6, 0.003):
        keep = (part == j) & (along >= threshold * maximum)
        group = largest(t[keep[t].all(1)])
        try:
            (loop,) = boundary(group)
        except (AssertionError, ValueError):
            continue
        ids = np.unique(group)
        if 2 * len(ids) - len(loop) - 2 == len(group):
            break
    else:
        raise ValueError("digit cut")
    # Uniform convex boundary and positive harmonic weights preserve the
    # winding of the long ring strips, including the closed nail cap.
    delta = np.linalg.norm(p[loop] - p[np.roll(loop, 1)], axis=1)
    angles = 2 * np.pi * np.cumsum(delta) / sum(delta)
    # A boundary edge runs in the positive angular direction at the base.
    a, b = (radial[loop] - radial[loop].mean(0)).T
    angles += np.angle(np.sum((b + 1j * a) * np.exp(-1j * angles)))
    xy = np.zeros(len(p), complex)
    xy[loop] = np.exp(1j * angles)
    e = edges(group)
    weights = 1 / np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1)
    A = sparse.csr_matrix((weights, e.T), shape=(len(p),) * 2)
    A += A.T
    A = sparse.diags(np.array(A.sum(1)).ravel()) - A
    free = np.setdiff1d(ids, loop)
    xy[free] = spsolve(A[free][:, free], -(A @ xy)[free])
    # Put the pole at the longest fingertip vertex, then unwrap the disc.
    tip = free[np.argmax(along[free])]
    pole = xy[tip]
    v = (xy[ids] - pole) / (1 - np.conj(pole) * xy[ids])
    r = -np.log(np.clip(abs(v), 1e-12, 1))
    # Convert conformal distance back to the longitudinal distance on
    # this finger. Uniform distances in the cap would flatten the nail.
    levels = np.array([0, 0.14, 0.28, 0.42, 0.56, 0.68, 0.79, 0.88, 0.94, 0.975])
    knots = np.clip(
        (along[ids] - along[loop].mean()) / (maximum - along[loop].mean()), 0, 1
    )
    k = np.array(
        [
            (
                np.median(r[abs(knots - u) < 0.075])
                if (abs(knots - u) < 0.075).any()
                else np.nan
            )
            for u in levels
        ]
    )
    k[0] = 0
    mask = np.isfinite(k) & (k < 22)
    a = np.maximum.accumulate(k[mask])
    a += 0.008 * np.arange(len(a))
    d = np.interp(
        r, np.r_[a, max(r[r < 24].max(), a[-1]) + 0.05], np.r_[levels[mask], 0.998]
    )
    d[r < 1e-6] = 0
    d[r > 24] = 1

    roots = np.isin(ids, loop)
    order = np.argsort(np.where(roots, -1, d))
    return ids[order], group, loop, d[order], np.angle(v)[order]


def palm(p, t, f):
    # The carpus is an annulus. Give its two rims unit winding and
    # interpolate on the periodic domain, using only edges of the skin.
    tri = largest(t[(p[:, 1] < 0.63 * f[2, 0, 1])[t].all(1)])
    low, high = sorted(boundary(tri), key=lambda ids: p[ids, 1].mean())
    ids = np.unique(tri)
    e = edges(tri)
    w = 1 / np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1)
    A = sparse.csr_matrix((w, e.T), shape=(len(p),) * 2)
    A += A.T
    L = sparse.diags(np.array(A.sum(1)).ravel()) - A
    # The wrist centreline lies inside every section, including
    # the sleeve hem on the two clothed donors.
    angle = np.arctan2(p[:, 0] / 1.8, p[:, 2] + 5)
    y = np.zeros(len(p))
    y[high] = 1
    for loop, sign in [(low, 1), (high, -1)]:
        theta = sign * np.arange(len(loop)) * 2 * np.pi / len(loop)
        theta += np.angle(np.exp(1j * (angle[loop] - theta)).sum())
        angle[loop] = np.angle(np.exp(1j * theta))
    free = np.setdiff1d(ids, np.r_[low, high])
    i, j = A.nonzero()
    wraps = np.rint((angle[i] - angle[j]) / (2 * np.pi))
    shift = np.bincount(i, weights=wraps * A.data, minlength=len(p)) * 2 * np.pi
    angle[free] += spsolve(L[free][:, free], (shift - L @ angle)[free])
    y[free] = spsolve(L[free][:, free], -(L @ y)[free])
    order = np.r_[low, np.setdiff1d(ids, low)]
    da = np.angle(np.exp(1j * (angle[tri[:, 1:]] - angle[tri[:, :1]])))
    dy = y[tri[:, 1:]] - y[tri[:, :1]]
    det = da[:, 0] * dy[:, 1] - da[:, 1] * dy[:, 0]
    assert np.all(det >= -1e-6), "folded palm"
    return order, tri, low, y[order], angle[order]


def pack(values):
    return base64.b64encode(np.asarray(values, dtype="<u2").tobytes()).decode()


def relief(p, h, a):
    # Remove only the smooth elliptical envelope that the pose controls
    # will supply. Retain individual nail beds, tendons and pad contours
    # in the source vertices, fading to zero at mating edges and the pole.
    uv = np.stack([np.sin(a), np.cos(a)], axis=1)
    result = np.zeros(len(p))
    for j, t in enumerate(h):
        if t < 0.015 or t > 0.995:
            continue
        dy = h - t
        w = np.exp(-0.5 * (dy / 0.105) ** 2)[:, None]
        basis = np.column_stack([np.ones(len(p)), dy, uv, dy[:, None] * uv])
        coeff = np.linalg.lstsq(w * basis, w * p, rcond=1e-5)[0]
        r = uv[j] @ coeff[2:4]
        delta = p[j] - coeff[0] - r
        ratio = np.dot(delta, r) / max(np.dot(r, r), 1e-6)
        fade = min(1, t / 0.15, (1 - t) / 0.085)
        result[j] = fade * np.tanh(ratio / 0.165)
    return base64.b64encode(np.round(127 * result).astype("i1").tobytes()).decode()


def generate(name):
    p, t, f = load(name)
    parts = project(p, f)
    fields = [disk(p, t, *parts, i) for i in range(5)] + [palm(p, t, f)]
    result = []
    for ids, tri, loop, h, a in fields:
        # Preserve triangle order and winding, reindex to the patch.
        local = np.zeros(len(p), int)
        local[ids] = np.arange(len(ids))
        assert (ids[local[tri]] == tri).all()
        result.append(
            [
                len(loop),
                pack(np.round(np.stack([h, a / (2 * np.pi) % 1], axis=-1) * 65535)),
                pack(local[tri]),
                relief(p[ids], h, a),
            ]
        )
    if name in ("adam", "eve"):
        # Preserve the complete webbing and opposition of the thumb on
        # the Creation hands. One cut at the wrist, no new triangles.
        (wrist,) = boundary(t)
        fingers = np.concatenate([i[0] for i in fields[:5]])
        palm_ids = np.r_[wrist, np.setdiff1d(np.arange(len(p)), np.r_[wrist, fingers])]
        ids = np.r_[palm_ids, fingers]
        assert len(np.unique(ids)) == len(ids) == len(p)
        local[ids] = np.arange(len(ids))
        assert (ids[local[t]] == t).all()
        x, y, z = p[palm_ids].T
        u = np.interp(
            y,
            [-16, -8, 0, 18, 42, 66, 85, 108],
            [0, 0.145, 0.27, 0.37, 0.51, 0.66, 0.79, 0.94],
        )
        u[: len(wrist)] = 0
        a = np.arctan2((x - 4 * u) / (1.4 + 1.25 * u), z + np.maximum(0, y * 0.12))
        uv = np.stack([u, a / (2 * np.pi) % 1], axis=-1)
        lengths = [len(wrist), len(palm_ids)] + [len(v[0]) for v in fields[:5]]
        result.append([lengths, pack(np.round(uv * 65535)), pack(local[t])])
    return result


if __name__ == "__main__":
    with open(sys.argv[1], "w") as output:
        print(
            "// Generated by tools/humanforge/hand.py. CC0 HumanForge and MIT Microsoft Rocketbox.",
            file=output,
        )
        print("export const hands = [", file=output)
        for name in names:
            print(
                "  " + json.dumps(generate(name), separators=(",", ":")) + ",",
                file=output,
            )
        print("]", file=output)
