"""Bind the original labelled body triangles to a common deformation cage.

Run in the directory containing the HumanForge and Rocketbox exports.
The sample points below are in the donor's A pose, not its in-game pose.
"""

import base64
import json
import sys

import numpy as np
from scipy import sparse
from scipy.spatial import cKDTree

from fit import boundary, cut, source, unit


def refine(p, triangles):
    # Split each face into four, sharing its three edge midpoints with
    # its neighbours. Keep the parent order including the ankle seam.
    n = len(p)
    edges, inverse = np.unique(
        np.sort(
            np.stack([triangles, np.roll(triangles, -1, axis=1)], axis=2).reshape(
                -1, 2
            ),
            axis=1,
        ),
        axis=0,
        return_inverse=True,
    )
    a, b, c = triangles.T
    x, y, z = inverse.reshape(-1, 3).T + n
    return np.vstack([p, p[edges].mean(1)]), np.stack(
        [a, x, z, x, b, y, z, y, c, x, y, z], axis=1
    ).reshape(-1, 3)


def donor(name):
    if name in ("adam", "eve"):
        p, full, _, bones = source(name)
        t = cut()
        # The two morphs share vertex IDs. Use the same IDs as cut(),
        # even where an ankle crosses the plane on one morph only.
        foot = full[source("eve")[0][full, 1].min(1) < 0.085]
        keys = [
            "RightArm",
            "RightForeArm",
            "RightHand",
            "RightUpLeg",
            "RightLeg",
            "RightFoot",
            "Neck",
        ]
    else:
        with open(name + ".high.glb.json") as file:
            data = json.load(file)
        bones = {k: np.array(v) for k, v in data["bones"].items()}
        # Reunite duplicate UV corners before cutting through the cuffs.
        p, inv = np.unique(np.round(data["body"]["p"], 5), axis=0, return_inverse=True)
        t = inv[np.reshape(data["body"]["t"], (-1, 3))]
        full = t
        keys = [
            "R_UpperArm",
            "R_Forearm",
            "R_Hand",
            "R_Thigh",
            "R_Calf",
            "R_Foot",
            "Neck",
        ]
        wrist = bones["R_Hand"]
        q = p.copy()
        q[:, 0] = -abs(q[:, 0])
        keep = (
            (q[:, 0] > -0.36) | ((q - wrist) @ (wrist - bones["R_Forearm"]) < 0)
        ) & (p[:, 1] > 0.097)
        t = t[keep[t].all(1)]
        # Reject accessories (a separate loop of belt on the female avatar).
        graph = sparse.coo_matrix(
            (np.ones(t.size), (t.ravel(), np.roll(t, 1, axis=1).ravel())),
            shape=(len(p), len(p)),
        )
        _, c = sparse.csgraph.connected_components(graph, directed=False)
        t = t[c[t[:, 0]] == np.bincount(c).argmax()]
        foot = full[p[full, 1].min(1) < 0.097]
        p, combined = refine(p, np.vstack([t, foot]))
        t, foot = combined[: 4 * len(t)], combined[4 * len(t) :]
    ids, t = np.unique(t, return_inverse=True)
    t = t.reshape(-1, 3)
    # Include all faces distal to the cut ankle rings, preserving their
    # shared indices on the shins. Do not copy the donor shoes' materials.

    distal = np.setdiff1d(np.unique(foot), ids)
    vertices = np.r_[ids, distal]
    remap = np.zeros(len(p), int)
    remap[vertices] = np.arange(len(vertices))
    assert len(list(boundary(np.vstack([t, remap[foot]])))) == 3
    feet = p[distal].copy()
    side = np.sign(feet[:, 0])
    ref = bones[keys[5]]
    toes = np.array([-0.032, 0.0, 0.14]) if "_" in name else np.array([0.0, 0.0, 0.14])
    front = unit(toes)
    long = feet[:, 2] - ref[2]
    wide = abs(feet[:, 0]) + ref[0]
    z = long * front[2] + wide * abs(front[0])
    x = wide * front[2] - long * abs(front[0])
    # The original player shoes terminate at the ball. Add separated
    # toe pads there. The forge vertices already include individual toes.
    length = 0.16 if "_" in name else 0.206
    v = np.where(z > 0, z * length / z.max(), -z * 0.065 / z.min())
    height = feet[:, 1].copy()
    for d in (-1, 1):
        levels = height[side == d]
        height[side == d] = (levels - levels.min()) / np.ptp(levels)
    width = x * (0.05 / max(np.abs(x)))
    heel = np.clip(height, 0, 1)
    sole = np.stack([side * (0.20 + width + 0.11 * v), -0.079 + 0.098 * heel, v], 1)
    return p[ids], t, np.array([bones[k] for k in keys]), remap[foot], sole


def guide(bones):
    shoulder, elbow, wrist, hip, knee, ankle, neck = bones
    points = []
    faces = []

    def ring(p):
        points.extend(p)
        return np.arange(len(points) - len(p), len(points))

    def bridge(a, b, skip=()):
        n, m = len(a), len(b)
        i = j = 0
        while i < n or j < m:
            if j == m or (i < n and (i + 0.5) / n < (j + 0.5) / m):
                if i not in skip:
                    faces.append([a[i], a[(i + 1) % n], b[j % m]])
                i += 1
            else:
                if j not in skip:
                    faces.append([a[i % n], b[(j + 1) % m], b[j]])
                j += 1

    # Neutral cage with the same ports as skinCage. Keep medial and lateral
    # seams distinct even on meshes whose trouser legs touch at the groin.
    height = shoulder[1] - hip[1]
    r = height / 0.49
    trunk = []
    phi = np.arange(24) * np.pi / 12
    for j, (h, w, d) in enumerate(
        [
            (0.038, 0.18, 0.129),
            (0.099, 0.165, 0.12),
            (0.155, 0.15, 0.115),
            (0.213, 0.143, 0.108),
            (0.269, 0.15, 0.11),
            (0.341, 0.163, 0.112),
            (0.398, 0.179, 0.116),
            (0.449, 0.182, 0.115),
            (0.481, 0.19, 0.104),
            (0.501, 0.19, 0.097),
            (0.519, 0.186, 0.09),
            (0.532, 0.178, 0.086),
            (0.546, 0.157, 0.078),
            (0.557, 0.13, 0.072),
            (0.571, 0.091, 0.07),
            (0.595, 0.061, 0.055),
            (0.659, 0.051, 0.05),
            (0.717, 0.05, 0.05),
        ]
    ):
        y = hip[1] + height * min(h, 0.52) / 0.49
        if h > 0.52:
            y = (
                shoulder[1]
                + 0.03 * r
                + (neck[1] - shoulder[1] - 0.03 * r) * (h - 0.52) / 0.197
            )
        z = hip[2] + (neck[2] - hip[2]) * min(1, h / 0.55)
        ids = ring(
            np.array([r * w * np.sin(phi), np.full(24, y), z + r * d * np.cos(phi)]).T
        )
        if j:
            bridge(
                trunk[-1], ids, [*range(3, 9), *range(15, 21)] if 7 <= j <= 13 else []
            )
        trunk.append(ids)
    saddle = ring(
        [
            [0, hip[1] + r * y, hip[2] + r * z]
            for y, z in [
                (-0.002, 0.122),
                (-0.068, 0.09),
                (-0.105, 0.036),
                (-0.105, -0.039),
                (-0.055, -0.108),
                (-0.002, -0.129),
            ]
        ]
    )
    offsets = []
    for side in (-1, 1):
        for leg in (True, False):
            start, mid, end = np.array(
                [hip, knee, ankle] if leg else [shoulder, elbow, wrist]
            ) * [-side, 1, 1]
            if leg:
                a = np.r_[
                    trunk[0][(int(side > 0) * 12 - np.arange(13)) % 24],
                    saddle if side > 0 else saddle[::-1],
                ]
                levels = [0.233, 0.415, 0.71, 0.91, 1, 1.117, 1.287, 1.437, 1.69, 2]
                radii = [
                    0.103,
                    0.096,
                    0.078,
                    0.067,
                    0.064,
                    0.059,
                    0.058,
                    0.059,
                    0.049,
                    0.04,
                ]
                n = 16
            else:
                x = 15 if side < 0 else 3
                a = np.array(
                    [
                        *trunk[6][x : x + 6],
                        *[row[x + 6] for row in trunk[6:13]],
                        *trunk[13][x + 6 : x : -1],
                        *[row[x] for row in trunk[13:6:-1]],
                    ]
                )
                levels = [
                    0.158,
                    0.332,
                    0.55,
                    0.845,
                    0.99,
                    1.14,
                    1.28,
                    1.58,
                    1.89,
                    1.97,
                    2,
                ]
                radii = [
                    0.074,
                    0.06,
                    0.052,
                    0.046,
                    0.045,
                    0.046,
                    0.047,
                    0.039,
                    0.028,
                    0.026,
                    0.024,
                ]
                n = 20
            phi = np.arange(n) * 2 * np.pi / n
            z = np.array([0.0, 0.0, 1.0])
            for j, (level, radius) in enumerate(zip(levels, radii)):
                along = unit(
                    (mid - start)
                    if level < 0.95
                    else (end - mid) if level > 1.05 else (end - start)
                )
                x = unit(np.cross(along, z))
                z = unit(np.cross(x, along))
                centre = (
                    start
                    + min(1, level) * (mid - start)
                    + max(0, level - 1) * (end - mid)
                )
                b = ring(
                    centre
                    + radius * r * (np.sin(phi[:, None]) * x + np.cos(phi[:, None]) * z)
                )
                if not j:
                    P = np.array(points)
                    offset = min(
                        range(n),
                        key=lambda k: np.sum(
                            (
                                P[a]
                                - P[
                                    b[
                                        (
                                            k
                                            + np.rint(
                                                np.arange(len(a)) * n / len(a)
                                            ).astype(int)
                                        )
                                        % n
                                    ]
                                ]
                            )
                            ** 2
                        ),
                    )
                    offsets.append(offset)
                    b = np.roll(b, -offset)
                bridge(a, b)
                a = b if j else np.roll(b, offset)
    return np.array(points), np.array(faces), offsets


def dot(a, b):
    return (a * b).sum(-1)


def on_triangles(p, vertices, faces, tree, k=20):
    # Closest point on the supporting plane or on one of the edges.
    indices = tree.query(p, k)[1]
    a, b, c = vertices[faces[indices]].transpose(2, 0, 1, 3)
    u, v, r = b - a, c - a, p[:, None] - a
    uu, uv, vv, ru, rv = dot(u, u), dot(u, v), dot(v, v), dot(r, u), dot(r, v)
    det = np.maximum(uu * vv - uv**2, 1e-18)
    x, y = (ru * vv - rv * uv) / det, (rv * uu - ru * uv) / det
    bad = (x < 0) | (y < 0) | (x + y > 1)
    e = np.clip(dot(r - u, v - u) / np.maximum(dot(v - u, v - u), 1e-15), 0, 1)
    xx, yy = 1 - e, e
    dist = dot(
        r - xx[..., None] * u - yy[..., None] * v,
        r - xx[..., None] * u - yy[..., None] * v,
    )
    for edge, coord in ((u, 0), (v, 1)):
        t = np.clip(dot(r, edge) / np.maximum(dot(edge, edge), 1e-15), 0, 1)
        q = r - t[..., None] * edge
        d = dot(q, q)
        xx, yy = np.where(d < dist, t * (1 - coord), xx), np.where(
            d < dist, t * coord, yy
        )
        dist = np.minimum(d, dist)
    x, y = np.where(bad, xx, x), np.where(bad, yy, y)
    d = r - x[..., None] * u - y[..., None] * v
    j = np.arange(len(p)), dot(d, d).argmin(1)
    return faces[indices[j]], np.stack([1 - x[j] - y[j], x[j], y[j]], 1)


def attach(p, t, g, tri):
    # Anchor all five loops by arclength. The angular origin is the closest
    # fit to the donor cuff. Do not slide the wrist over the forearm.
    locked = {}
    ends = list(boundary(tri))
    for loop in boundary(t):
        q = p[loop]
        dest = min(ends, key=lambda a: np.linalg.norm(g[a].mean(0) - q.mean(0)))
        length = np.linalg.norm(q - np.roll(q, 1, 0), axis=1)
        at = (np.cumsum(length) - length[0]) / length.sum() * len(dest)

        def loop_at(start):
            u = at + start
            lo = u.astype(int)
            a, b = dest[lo % len(dest)], dest[(lo + 1) % len(dest)]
            y = u - lo
            return np.stack([a, b, a], 1), np.stack([1 - y, y, y * 0], 1)

        def cost(start):
            f, w = loop_at(start)
            return np.sum((np.einsum("ijk,ij->ik", g[f], w) - q) ** 2)

        start = min(np.arange(0, len(dest), 0.125), key=cost)
        f, w = loop_at(start)
        for i, j in enumerate(loop):
            locked[j] = (f[i], w[i])
    assert len(locked) == sum(map(len, boundary(t)))
    row = np.array(list(locked))
    ff, ww = map(np.array, zip(*locked.values()))
    # Fair the wrinkles of the clothing while preserving the original
    # ordering and connectivity. Relax tangentially on the neutral cage.
    edges = sparse.csr_matrix(
        (np.ones(t.size), (t.ravel(), np.roll(t, 1, axis=1).ravel())),
        shape=(len(p),) * 2,
    )
    edges = edges + edges.T
    lap = sparse.diags(1 / np.asarray(edges.sum(1)).ravel()) @ edges
    tree = cKDTree(g[tri].mean(1))
    q = p.copy()
    for it in range(24):
        f, w = on_triangles(q, g, tri, tree, 36 if it < 2 else 12)
        f[row], w[row] = ff, ww
        q = np.einsum("ijk,ij->ik", g[f], w)
        q += 0.57 * (lap @ q - q)
    return f, w


def encode(a):
    return base64.b64encode(np.asarray(a, dtype="<u2").tobytes()).decode()


def bake(name):
    p, t, bones, foot, sole = donor(name)
    g, tri, offsets = guide(bones)
    # Open both legs for the registration. Without this clearance the
    # nearest point on the other thigh can be closer than the same side
    # on loose trousers. Leave the shared pelvic saddle on the midline.
    if "_" in name:
        for points in (p, g):
            below = np.clip(bones[3, 1] - points[:, 1], 0, 0.25)
            points[:, 0] += np.tanh(points[:, 0] / 0.023) * below * 0.59
    f, w = attach(p, t, g, tri)
    q = np.einsum("ijk,ij->ik", g[f], w)
    a, b, c = q[t].transpose(1, 0, 2)
    normals = np.cross(b - a, c - a)
    N = np.zeros_like(q)
    for j in range(3):
        np.add.at(N, t[:, j], normals)
    print(name, len(t), sum(dot(normals, N[t].sum(1)) <= 0), "folds", flush=True)
    return dict(
        offsets=offsets,
        feet=encode(np.rint(sole * 100000).astype(np.int16)),
        faces=encode(np.vstack([t, foot])),
        bindings=encode(np.c_[f, np.rint(w[:, 1:] * 65535)]),
    )


if __name__ == "__main__":
    fields = [
        ("forgeM", "adam"),
        ("forgeF", "eve"),
        ("rocketM", "Male_Adult_09"),
        ("rocketF", "Female_Adult_11"),
    ]
    with open(sys.argv[1], "w") as out:
        out.write(
            "// Generated by tools/humanforge/body.py. CC0 HumanForge and MIT Microsoft Rocketbox.\n"
        )
        for key, name in fields:
            out.write(
                "export const "
                + key
                + " = "
                + json.dumps(bake(name), separators=(",", ":"))
                + "\n"
            )
