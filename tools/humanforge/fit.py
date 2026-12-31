import numpy as np, json
from scipy import sparse
from scipy.spatial import cKDTree


def source(name):
    d = json.load(open(name + ".json"))
    ids, m, inv = np.unique(d["id"], return_index=True, return_inverse=True)
    p = np.reshape(d["position"], (-1, 3))[m]
    tri = inv[np.reshape(d["faces"], (-1, 3))]
    keys = [b[0].split(":")[1] for b in d["bones"]]
    w = np.zeros((len(p), len(keys)))
    np.add.at(
        w,
        (np.arange(len(p))[:, None], np.reshape(d["skinIndex"], (-1, 4))[m]),
        np.reshape(d["skinWeight"], (-1, 4))[m],
    )
    return (
        p,
        tri,
        dict(zip(keys, w.T)),
        {k: np.array(b[1:]) for k, b in zip(keys, d["bones"])},
    )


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


def cut():
    p, t, w, b = source("eve")
    keep = (
        (p[:, 1] < 1.373)
        & (p[:, 1] > 0.085)
        & (
            (abs(p[:, 0]) < 0.32)
            | (abs(p[:, 0]) * 0.52 - p[:, 1] * 0.54 + p[:, 2] * 0.65 < -0.22)
        )
    )
    t = t[keep[t].all(1)]
    return t


def unit(x):
    return x / np.linalg.norm(x, axis=-1, keepdims=True)


def basis(d, z):
    y = -unit(d)
    x = unit(np.cross(y, z))
    return np.stack([x, y, np.cross(x, y)], axis=1)


def pose(name):
    eve = name == "eve"
    P, _, W, B = source(name)
    ids, T = np.unique(cut(), return_inverse=True)
    T = T.reshape(-1, 3)
    p = P[ids]
    w = {k: a[ids] for k, a in W.items()}
    x, y, z = p.T

    # In atlas, y goes down
    def at(u, v, h):
        return np.array([u, 835 - v, h])

    scale = 102 if eve else 94

    def curve(nodes):
        return np.interp(y, *np.array(nodes).T)

    if eve:
        Y = curve(
            [
                [0.7, 769],
                [0.83, 754],
                [1, 737],
                [1.16, 722],
                [1.29, 712],
                [1.35, 706],
                [1.37, 695],
            ]
        )
        X = curve([[0.8, 309], [1, 309], [1.25, 314], [1.37, 315]])
        mid = curve(
            [
                [0.81, 0.02],
                [0.95, 0.04],
                [1.04, 0.055],
                [1.21, 0.027],
                [1.29, 0.018],
                [1.37, 0.024],
            ]
        )
        yaw = curve([[0.76, -1.16], [0.94, -0.88], [1.23, -0.57], [1.37, -0.51]])
        Z = curve([[0.88, 0], [1.29, 0], [1.37, 3.4]])
        wide = curve([[0.84, 88], [1, 91], [1.2, 93], [1.3, 93], [1.37, 98]])
        depth = curve([[0.81, 106], [0.96, 111], [1.17, 85], [1.26, 99], [1.37, 109]])
    else:
        Y = curve(
            [
                [0.8, 794],
                [0.93, 783],
                [1.1, 767],
                [1.3, 751],
                [1.4, 744],
                [1.47, 737],
                [1.49, 724],
            ]
        )
        X = curve([[0.90, 146], [1.1, 141.8], [1.34, 136], [1.49, 133.4]])
        mid = curve(
            [[0.9, 0.013], [1.096, 0.036], [1.30, 0.026], [1.4, 0.012], [1.49, 0.028]]
        )
        yaw = curve([[0.90, 1.37], [1.07, 1.12], [1.37, 0.74], [1.49, 0.94]])
        Z = curve([[0.9, 0], [1.4, 0], [1.49, 2]])
        wide = curve([[0.91, 91], [1.2, 94], [1.36, 91], [1.49, 78]])
        depth = curve([[0.9, 94], [1.1, 104], [1.3, 96], [1.49, 94]])
    s, c = np.sin(yaw), np.cos(yaw)
    u, v = x * wide, (z - mid) * depth
    q = np.stack([X + c * u + s * v, 835 - Y, Z - s * u + c * v], axis=1)
    if not eve:
        # Rotate the sacrum toward the seat.
        a = np.clip((1.10 - y) * 3.1, 0, 0.63)
        r = q[:, 0] - 145
        h = q[:, 1] - 51
        q[:, 0] = 145 + r * np.cos(a) - h * np.sin(a)
        q[:, 1] = 51 + r * np.sin(a) + h * np.cos(a)
    # Keep the upper abdomen slightly forward in the kneeling pose.
    if eve:
        q[:, 0] -= (
            1.5 * np.exp(-(((y - 0.95) / 0.093) ** 2)) * np.clip((z - 0.06) * 13, 0, 1)
        )
    orig = q.copy()
    pins = np.zeros(len(p))
    target = q.copy()
    for side, d in [("Left", 1), ("Right", -1)]:
        for arm in [True, False]:
            keys = ["Arm", "ForeArm", "Hand"] if arm else ["UpLeg", "Leg", "Foot"]
            src = [B[side + k] for k in keys]
            if arm:
                if eve:
                    dest = (
                        [at(326, 716, 9), at(330, 738, 10), at(329, 765, 11)]
                        if d > 0
                        else [at(300, 716, -11), at(288, 728, -1), at(272, 736, 22)]
                    )
                else:
                    dest = (
                        [at(150.4, 746, -15), at(155, 768, -18), at(172, 780.5, -3.8)]
                        if d > 0
                        else [at(122.5, 747, 13.5), at(122, 769, 13), at(122, 809, 13)]
                    )
                front = (
                    np.array([-0.59, 0, 0.81]) if eve else np.array([0.70, 0, 0.714])
                )
                width = 96 if eve else 91
            else:
                if eve:
                    dest = [
                        at(309 + 3.7 * d, 753, 8.6 * d),
                        at(311 + 3.4 * d, 798 + 2 * d, 7.6 * d),
                        at(346.85, 821, 2) if d > 0 else at(343.55, 814.3, -10),
                    ]
                else:
                    dest = [
                        at(146 + 1.5 * d, 781, -10.5 * d),
                        at(182, 802 - 1 * d, -8 * d),
                        at(216, 830 - 2 * d, 4 - 7 * d),
                    ]
                front = np.array([-0.94, 0, 0.34]) if eve else np.array([0.99, 0, 0.14])
                width = 95 if eve else 90
            cuff = next(
                v
                for v in boundary(T)
                if len(v) == 20
                and np.sign(x[v].mean()) == d
                and (y[v].mean() > 0.5) == arm
            )
            src[2] = p[cuff].mean(0)
            for j in [0, 1]:
                ds = src[j + 1] - src[j]
                dt = dest[j + 1] - dest[j]
                a = basis(ds, [0, 0, 1])
                b = basis(dt, front)
                local = (p - src[j]) @ a
                local[:, 1] *= np.linalg.norm(dt) / np.linalg.norm(ds)
                local[:, [0, 2]] *= width
                pose = dest[j] + local @ b.T
                amount = w[side + keys[j]].copy()
                if j:
                    amount += w[side + keys[2]]
                q += (pose - orig) * amount[:, None]
            # Align each cut plane and preserve the circumference of its socket.
            radial = local[cuff][:, [0, 2]]
            radius = (2.02 if eve else 1.88) if arm else (2.56 if eve else 2.45)
            target[cuff] = dest[-1] + unit(radial) @ b[:, [0, 2]].T * radius
            pins[cuff] = 30
    neck = next(v for v in boundary(T) if len(v) == 48)
    target[neck] = at(315, 692.5, 3.7) if eve else at(133.3, 723, 2.4)
    target[neck] += unit(q[neck] - q[neck].mean(0)) * 4.6
    pins[neck] = 15
    # As-rigid-as-possible relaxation. Hold contacts, allow sliding over elbow and hip.
    edges = np.unique(
        np.sort(np.vstack([T[:, [i, (i + 1) % 3]] for i in range(3)]), axis=1), axis=0
    )
    i, j = edges.T
    n = len(p)
    e = (p[i] - p[j]) * scale
    g = sparse.coo_matrix(
        (
            np.tile([1.0, -1.0], len(i)),
            (np.repeat(np.arange(len(i)), 2), edges.ravel()),
        ),
        shape=(len(i), n),
    ).tocsr()
    strength = 0.52 + pins
    solve = sparse.linalg.factorized((g.T @ g + sparse.diags(strength)).tocsc())
    fit = q * 0.52 + pins[:, None] * target
    for _ in range(10):
        outer = (q[i] - q[j])[:, :, None] * e[:, None, :]
        m = np.zeros((n, 3, 3))
        np.add.at(m, i, outer)
        np.add.at(m, j, outer)
        a, _, b = np.linalg.svd(m)
        a[:, :, 2] *= np.linalg.det(a @ b)[:, None]
        r = a @ b
        q = solve(fit + g.T @ np.einsum("ijk,ik->ij", (r[i] + r[j]) * 0.5, e))
    if not eve:
        # Shift the far elbow back and lift the wrist clear of the thigh.
        q[:, 1] += w["LeftForeArm"] * 1.1 * np.clip((171 - q[:, 0]) / 8, 0, 1)
        # Separate the medial thighs as they turn forward from the seat.
        q[:, 2] += np.tanh(x * 45) * -0.85 * (w["LeftUpLeg"] + w["RightUpLeg"])
    return q, T, p, w


# Estimate ambient occlusion from nearby oriented patches before subdivision.
def ambient(q, t):
    a, b, c = q[t].transpose(1, 0, 2)
    n = np.cross(b - a, c - a)
    area = np.linalg.norm(n, axis=1) * 0.5
    g = np.zeros_like(q)
    for k in range(3):
        np.add.at(g, t[:, k], n)
    g = unit(g)
    centers = q[t].mean(1)
    tree = cKDTree(centers)

    def dot(a, b):
        return np.sum(a * b, axis=-1)

    tone = []
    for start in range(0, len(q), 100):
        pos = q[start : start + 100]
        d, ids = tree.query(pos, 400)
        delta = (centers[ids] - pos[:, None]) / np.maximum(0.001, d[:, :, None])
        vis = np.maximum(0, dot(delta, g[start : start + 100, None])) * np.maximum(
            0, dot(-delta, unit(n)[ids])
        )
        tone.extend(np.clip((vis * area[ids] / (d**2 + 0.6)).sum(1) / np.pi, 0, 1))
    return np.array(tone)


# Resample the anterior surface in the portrait rig frame. Discard
# the rear half, reflect both sides and fill small gaps at the eyelids.
def profile(name):
    p, t, _, _ = source(name)
    male = name == "adam"
    x, y, z = p.T
    x = abs(x) / (0.11 if male else 0.104)
    y = np.interp(
        y,
        (
            [1.508, 1.565, 1.595, 1.628, 1.74]
            if male
            else [1.393, 1.441, 1.466, 1.495, 1.603]
        ),
        [-0.97, -0.48, -0.235, 0, 1],
        left=-2,
    )
    z = (z - (0.074 if male else 0.071)) / (0.109 if male else 0.103)
    return raster(x, y, z, t)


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


if __name__ == "__main__":
    import base64, sys

    with open(sys.argv[1], "w") as f:
        print(
            "// HumanForge / MPFB2, CC0. Generated by tools/humanforge/fit.py.", file=f
        )

        def emit(key, data):
            print(
                "export const "
                + key
                + " = '"
                + base64.b64encode(data.tobytes()).decode()
                + "'",
                file=f,
            )

        for name in ["adam", "eve"]:
            q, t, p, w = pose(name)
            if name == "adam":
                emit("triangles", t.astype("<u2"))
            q[:, 0] -= 232
            emit(name, np.round(q * 128).astype("<i2"))
            emit(name + "Shade", np.round(ambient(q, t) * 255).astype("u1"))
            emit(name + "Face", profile(name))
