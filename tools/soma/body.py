"""Retarget SOMA-X to the walking rig, bake the seated pair in panel space.

Run from the project root, passing the folder containing the upstream assets.
Only the geometry routines from the earlier study are reused. No legacy models
or fitted positions are input to either bake.
"""

from pathlib import Path
import json
import sys
import base64
import numpy as np
from scipy import sparse
import rig

sys.path[:0] = ["tools", "tools/humanforge"]
from fit import boundary, unit, basis, ambient
from humanforge.body import guide, attach, encode


def load(folder):
    p, names, _, centres, weights = rig.read(folder)
    mesh = np.load(folder / "SOMA_neutral.npz")
    hands = np.load(folder / "SOMAHand.npz")
    keep = p[:, 1] < 153
    for key in ("right", "left"):
        ids = hands[key + "_vert_ids"]
        keep[ids] = False
        keep[ids[hands[key + "_boundary_loop"]]] = True
    # Preserve the original edge flow and all shared vertices, including
    # those at the web between adjacent toes and along both wrist loops.
    quads = mesh["face_vert_indices"].reshape(-1, 4)
    triangles = mesh["triangles"][np.repeat(keep[quads].all(axis=1), 2)]
    assert sorted(map(len, boundary(triangles))) == [24, 24, 82]
    # Order by block so the lower feet can be placed in the moving ankle frame.
    low = np.repeat((p[triangles.reshape(-1, 6), 1] < 8).any(axis=1), 2)
    ids = np.unique(triangles[~low])
    distal = np.setdiff1d(triangles[low], ids)
    remap = np.empty(len(p), int)
    used = np.r_[ids, distal]
    remap[used] = np.arange(len(used))
    weights = weights[used]
    w = {}
    for i, name in enumerate(names):
        # The game animates each forearm as one rigid bone. Transfer the
        # twist bones to their parent before reducing to two influences.
        joint = name.split("Twist")[0]
        w[joint] = w.get(joint, 0) + weights[:, i]
    p = p[used]
    foot = remap[triangles[low]]
    b = dict(zip(names, centres))
    separate_toes(p, foot, b)
    return p, remap[triangles[~low]], foot, b, w


def separate_toes(p, foot, b):
    # Adjacent toes interpenetrate slightly in the rig's bind pose.
    # Locate the five pads on the connected mesh and spread the toes
    # harmonically into the metatarsals without cutting between them.
    for side, d in [("Right", -1), ("Left", 1)]:
        forward = b[side + "ToeBase"] - b[side + "Foot"]
        axis = basis([0, -1, 0], forward)
        q = (p - b[side + "Foot"]) @ axis
        ids = np.flatnonzero((q[:, 2] > 11) & (p[:, 0] * d > 0) & (p[:, 1] < 6))
        local = q[ids]
        local[:, 0] *= d
        remap = np.full(len(p), -1)
        remap[ids] = np.arange(len(ids))
        faces = remap[foot]
        faces = faces[(faces >= 0).all(1)]

        def graph(t):
            edges = sparse.csr_matrix(
                (np.ones(t.size), (t.ravel(), np.roll(t, 1, axis=1).ravel())),
                shape=(len(ids),) * 2,
            )
            return edges + edges.T

        fixed = local[:, 2] < 12.8
        delta = np.zeros(len(ids))
        for level in (16, 14.8):
            tips = faces[(local[faces, 2] > level).all(1)]
            _, labels = sparse.csgraph.connected_components(graph(tips))
            for a in np.unique(labels[tips]):
                patch = labels == a
                if patch.sum() < 25 or (level < 16 and local[patch, 0].mean() < 4):
                    continue
                i = np.searchsorted([-0.66, 1.27, 2.88, 4.2], local[patch, 0].mean())
                fixed[patch] = True
                delta[patch] = 0.43 * (i - 2)
        lap = sparse.csgraph.laplacian(graph(faces))
        strength = 8.0 * fixed
        stretch = sparse.linalg.spsolve(lap + sparse.diags(strength), delta * strength)
        p[ids] += stretch[:, None] * axis[:, 0] * d


def wrists(t, p):
    cuffs = [loop for loop in boundary(t) if len(loop) == 24]
    assert len(cuffs) == 2
    return [a.tolist() for a in sorted(cuffs, key=lambda a: p[a, 0].mean())]


def packed(data):
    return base64.b64encode(data.tobytes()).decode()


def crowd(p, t, foot, b, w):
    size = t.max() + 1
    bones = (
        np.array(
            [b["Right" + k] for k in ("Arm", "ForeArm", "Hand", "Leg", "Shin", "Foot")]
            + [b["Neck2"]]
        )
        / 100
    )
    neutral = p[:size] / 100
    g, faces, offsets = guide(bones)
    # Distinguish the inner thighs during the neutral projection. The
    # fitted surface is brought back to its actual pose by nativeBody.
    for points in (neutral, g):
        below = np.clip(bones[3, 1] - points[:, 1], 0, 0.27)
        points[:, 0] += np.tanh(points[:, 0] / 0.024) * below * 0.44
    f, weights = attach(neutral, t, g, faces)
    # Keep the pad of the heel on the ground and point both feet forward.
    # The bind pose has slight external rotation about the shin.
    feet = p[size:] / 100
    side = np.sign(feet[:, 0])
    foot_axis = (b["RightToeBase"] - b["RightFoot"]) * [-1, 0, 1]
    x, _, z = unit(foot_axis)
    wide = np.abs(feet[:, 0]) + bones[5, 0]
    long = feet[:, 2] - bones[5, 2]
    v = wide * x + long * z
    u = wide * z - long * x
    v *= np.where(v < 0, -0.065 / v.min(), 0.206 / v.max())
    u *= 0.052 / max(abs(u))
    height = (feet[:, 1] - feet[:, 1].min()) / np.ptp(feet[:, 1])
    sole = np.stack([side * (0.2 + u + 0.11 * v), -0.079 + 0.098 * height, v], 1)
    # Save the original blend profile in the new bone palette. The cage
    # provides the pose and the final two strongest parent influences.
    palette = {
        "Hips": 1,
        "Spine1": 1,
        "Spine2": 2,
        "Chest": 2,
        "Neck1": 2,
        "Neck2": 3,
        "Head": 3,
    }
    for side, offset in [("Right", 0), ("Left", 3)]:
        palette[side + "Shoulder"] = 2
        for key, start in zip(
            ("Arm", "ForeArm", "Hand", "Leg", "Shin", "Foot"), (13, 14, 15, 19, 20, 21)
        ):
            palette[side + key] = offset + start
    bones = np.zeros((size, 25))
    for key, j in palette.items():
        bones[:, j] += w[key][:size]
    rows = np.arange(size)
    pair = np.argsort(-bones, kind="stable")[:, :2]
    profile = np.c_[pair, np.rint(255 * bones[rows, pair[:, 1]])].astype("u1")
    return dict(
        offsets=offsets,
        wrists=wrists(t, p),
        feet=encode(np.rint(sole * 100000).astype(np.int16)),
        faces=encode(np.vstack([t, foot])),
        bindings=encode(np.c_[f, np.rint(weights[:, 1:] * 65535)]),
        joints=packed(profile),
    )


def relax(q, source, t, target, pins):
    # Minimise edge strain under local rotations. A free joint can roll
    # inward without collapsing the volume behind the elbow or kneecap.
    edges = np.unique(
        np.sort(np.vstack([t[:, [i, (i + 1) % 3]] for i in range(3)]), axis=1), axis=0
    )
    i, j = edges.T
    e = source[i] - source[j]
    g = sparse.coo_matrix(
        (
            np.tile([1.0, -1.0], len(i)),
            (np.repeat(np.arange(len(i)), 2), edges.ravel()),
        ),
        shape=(len(edges), len(q)),
    ).tocsr()
    strength = 0.35 + pins
    solve = sparse.linalg.factorized((g.T @ g + sparse.diags(strength)).tocsc())
    fit = q * 0.35 + pins[:, None] * target
    for _ in range(10):
        outer = (q[i] - q[j])[:, :, None] * e[:, None, :]
        m = np.zeros((len(q), 3, 3))
        np.add.at(m, i, outer)
        np.add.at(m, j, outer)
        a, _, b = np.linalg.svd(m)
        a[:, :, 2] *= np.linalg.det(a @ b)[:, None]
        r = a @ b
        q = solve(fit + g.T @ np.einsum("ijk,ik->ij", (r[i] + r[j]) * 0.5, e))
    return q


def portrait(p, t, b, w, eve):
    # Fit the shoulders, iliac crest, lower ribs and cervical spine
    # independently. The pelvis is seen in profile, the chest in three
    # quarters. Coordinates are atlas u,v and depth from the panel.
    def at(u, v, z):
        return np.array([u, 835 - v, z])

    x, y, z = p.T
    levels = [75, 91.5, 105, 121, 133, 141, 145, 153]

    def curve(*v):
        return np.interp(y, levels, v)

    if eve:
        yaw = curve(-1.23, -1.14, -0.89, -0.66, -0.57, -0.55, -0.53, -0.52)
        X = curve(308, 309, 309, 311, 312, 313, 314, 315)
        Y = curve(770, 755, 741, 726, 717, 710, 706, 694)
        Z = curve(0, 0, 0, 1, 1, 1, 2, 3.5)
        width = curve(1.01, 1.03, 0.89, 0.88, 0.88, 0.86, 0.79, 0.8)
        depth = curve(1.04, 1.14, 1.06, 0.95, 0.91, 0.88, 0.84, 0.82)
    else:
        yaw = curve(1.42, 1.37, 1.13, 0.91, 0.76, 0.71, 0.79, 0.94)
        X = curve(147, 146, 144, 140, 137, 136, 134.6, 133.4)
        Y = curve(796, 782, 769, 756, 746, 740, 736, 724)
        Z = curve(0, 0, 0, 0, 0, 0, 1, 2.4)
        width = curve(0.94, 0.94, 0.90, 0.94, 0.94, 0.89, 0.79, 0.79)
        depth = curve(0.85, 0.96, 0.971, 0.98, 0.99, 0.97, 0.86, 0.82)
    mid = curve(-2.7, -4.8, -3.4, -3.5, -5.1, -5.6, -4.9, -2.1)
    s, c = np.sin(yaw), np.cos(yaw)
    u, v = x * width, (z - mid) * depth
    if eve:
        # Small, high paired contours below the clavicles. Keep the
        # sternum and axillary fold in place as the breast projects.
        v += (
            4.05
            * np.exp(-(((np.abs(x) - 7.6) / 4.32) ** 2) - ((y - 126.7) / 4.48) ** 2)
            * np.clip(v / 7, 0, 1)
        )
    orig = np.stack([X + c * u + s * v, 835 - Y, Z - s * u + c * v], 1)
    if not eve:
        # Posterior pelvic tilt, with the sacrum carrying the weight.
        a = np.clip((109 - y) * 0.027, 0, 0.65)
        r, h = orig[:, 0] - 145, orig[:, 1] - 51
        orig[:, 0] = 145 + r * np.cos(a) - h * np.sin(a)
        orig[:, 1] = 51 + r * np.sin(a) + h * np.cos(a)
    q = orig.copy()
    pins = np.zeros(len(p))
    target = q.copy()
    for side, d in [("Right", -1), ("Left", 1)]:
        for arm in (True, False):
            keys = ["Arm", "ForeArm", "Hand"] if arm else ["Leg", "Shin", "Foot"]
            src = [b[side + k] for k in keys]
            if arm:
                cuff = np.array(wrists(t, p)[int(d > 0)])
                src[2] = p[cuff].mean(0)
                if eve:
                    dst = (
                        [at(325, 715, 9), at(330, 738, 10), at(329, 765, 11)]
                        if d > 0
                        else [at(300, 715, -10), at(288, 728, -1), at(272, 736, 22)]
                    )
                else:
                    dst = (
                        [
                            at(149.4, 745, -14),
                            at(155, 768, -17),
                            at(171.98, 780.34, -3.8),
                        ]
                        if d > 0
                        else [at(124, 745, 13.5), at(122, 769, 13), at(122, 809, 13)]
                    )
                front = (
                    np.array([-0.55, 0, 0.835]) if eve else np.array([0.70, 0, 0.714])
                )
                width = 0.8 if eve else 0.875
            else:
                if eve:
                    dst = [
                        at(309 + 3.7 * d, 753, 9.0 * d),
                        at(311 + 3.4 * d, 797 + 2 * d, 8 * d),
                        at(346.8, 820, 2) if d > 0 else at(343.55, 814, -10),
                    ]
                else:
                    dst = [
                        at(146 + 1.5 * d, 781, -10.5 * d),
                        at(182, 802 - d, -8 * d),
                        at(216.5 + 1.5 * d, 827 - 2 * d, 4 - 7 * d),
                    ]
                front = (
                    np.array([-0.98, 0, 0.19]) if eve else np.array([0.992, 0, 0.13])
                )
                width = 0.96 if eve else 0.91
            for j in [0, 1]:
                ds = src[j + 1] - src[j]
                dt = dst[j + 1] - dst[j]
                a = basis(ds, [0, 0, 1])
                frame = basis(dt, front)
                local = (p - src[j]) @ a
                local[:, 1] *= np.linalg.norm(dt) / np.linalg.norm(ds)
                local[:, [0, 2]] *= width
                pose = dst[j] + local @ frame.T
                weight = w[side + keys[j]].copy()
                if j and arm:
                    weight += w[side + "Hand"]
                q += (pose - orig) * weight[:, None]
            if arm:
                radial = local[cuff][:, [0, 2]]
                target[cuff] = dst[-1] + unit(radial) @ frame[:, [0, 2]].T * (
                    2.03 if eve else 1.93
                )
                pins[cuff] = 40
            else:
                # Orient the entire foot, including metatarsals and toe
                # pads, from the native ankle and ball of the foot.
                forward = b[side + "ToeBase"] - src[2]
                a = basis([0, -1, 0], forward)
                if eve:
                    axis = (
                        np.array([-0.24, -0.81, 0.49])
                        if d > 0
                        else np.array([-0.63, -0.73, -0.27])
                    )
                    lateral = unit(np.cross([-1, 0, 0.74 if d > 0 else -0.24], axis))
                else:
                    axis = np.array([0.963, 0.317 if d > 0 else 0.17, -d * 0.17])
                    lateral = unit(np.cross([0, 1, 0.36 if d < 0 else -0.22], axis))
                frame = np.stack(
                    [lateral, np.cross(unit(axis), lateral), unit(axis)], 1
                )
                foot = dst[2] + ((p - src[2]) @ a * [0.83, 0.77, 0.84]) @ frame.T
                weight = w[side + "Foot"] + w[side + "ToeBase"]
                q += (foot - orig) * weight[:, None]
    neck = next(v for v in boundary(t) if len(v) == 82)
    target[neck] = at(315, 692.5, 3.7) if eve else at(133.3, 723, 2.4)
    target[neck] += unit(q[neck] - q[neck].mean(0)) * 4.6
    pins[neck] = 10
    q = relax(q, p * 0.92, t, target, pins)
    # Smooth the compressed ankle folds after plantar flexion.
    edge = sparse.csr_matrix(
        (np.ones(t.size), (t.ravel(), np.roll(t, 1, axis=1).ravel())),
        shape=(len(q),) * 2,
    )
    lap = sparse.diags(1.0 / np.asarray(edge.sum(1)).ravel()) @ edge
    gain = 0.69 * np.exp(-(((y - 6.7) / 5.0) ** 2)) * np.clip((-z + 3) / 6, 0, 1)
    for _ in range(8):
        q += gain[:, None] * (lap @ q - q)
    return q


def refine_legs(p, t):
    # Bisect the long edges of the thighs, shins and ankles in both
    # figures. Share each new vertex and preserve all three open rims.
    edges, inv = np.unique(
        np.sort(np.stack([t, np.roll(t, -1, axis=1)], axis=2).reshape(-1, 2), axis=1),
        axis=0,
        return_inverse=True,
    )
    a, b = p[edges].transpose(1, 0, 2)
    active = (
        (np.maximum(a[:, 1], b[:, 1]) < 101)
        & (np.maximum(abs(a[:, 0]), abs(b[:, 0])) < 24)
        & (np.linalg.norm(a - b, axis=1) > 1.14)
    )
    mid = np.full(len(edges), -1)
    mid[active] = np.arange(active.sum()) + len(p)
    pairs = edges[active]
    faces = []
    for tri, ids in zip(t, mid[inv.reshape(-1, 3)]):
        count = (ids >= 0).sum()
        if not count:
            faces.append(tri)
            continue
        k = (
            0
            if count == 3
            else np.argmax(ids) if count == 1 else (np.argmin(ids) + 1) % 3
        )
        a, b, c = np.roll(tri, -k)
        ab, bc, ca = np.roll(ids, -k)
        if count == 1:
            faces.extend([[a, ab, c], [ab, b, c]])
        elif count == 2:
            faces.extend([[a, ab, c], [ab, bc, c], [ab, b, bc]])
        else:
            faces.extend([[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]])
    faces = np.array(faces)
    n = len(p) + len(pairs)
    edge = sparse.csr_matrix(
        (np.ones(faces.size), (faces.ravel(), np.roll(faces, 1, axis=1).ravel())),
        shape=(n, n),
    )
    lap = sparse.diags(1 / np.maximum(1, np.asarray(edge.sum(1)).ravel())) @ edge
    coords = np.vstack([p, p[pairs].mean(1)])
    gain = np.clip((104 - coords[:, 1]) / 8, 0, 1) * np.clip(
        (26 - np.abs(coords[:, 0])) / 6, 0, 1
    )
    gain *= np.clip((coords[:, 1] - 1) / 3, 0, 1)

    def apply(q):
        q = np.vstack([q, q[pairs].mean(1)])
        for step in [0.56, -0.32, 0.56, -0.32, 0.52, 0.35]:
            q += step * gain[:, None] * (lap @ q - q)
        return q

    return faces, apply


def creation(p, t, foot, b, w):
    t = np.vstack([t, foot])
    faces, apply = refine_legs(p, t)
    data = dict(triangles=encode(faces), wrists=wrists(t, p))
    data["toes"] = [
        np.flatnonzero((w[side + "ToeBase"] > 0.98) & (p[:, 2] > 5)).tolist()
        for side in ("Right", "Left")
    ]
    for name in ["adam", "eve"]:
        q = apply(portrait(p, t, b, w, name == "eve"))
        q[:, 0] -= 232
        data[name] = packed(np.rint(q * 128).astype("<i2"))
        data[name + "Shade"] = packed(np.rint(ambient(q, faces) * 255).astype("u1"))
    return data


def write(path, fields):
    with path.open("w") as out:
        out.write(
            "// Derived from NVIDIA SOMA-X. Apache-2.0. Generated by tools/soma/body.py.\n"
        )
        for key, data in fields.items():
            out.write(
                "export const "
                + key
                + " = "
                + json.dumps(data, separators=(",", ":"))
                + "\n"
            )


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    dest = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("src/world")
    model = load(folder)
    write(dest / "somaBodyData.js", creation(*model))
    write(dest / "nativeBodyData.js", {"soma": crowd(*model)})
