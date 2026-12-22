"""Join the five fingers, fit two grasp shapes and bake the two-handed exchange."""

import numpy as np
from fit import laplacian, ramp, unit
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import minimize
from scipy.sparse import diags
from scipy.sparse.linalg import spsolve
from scipy.spatial.transform import Rotation as Rot


def ease_elbow(p, w, g, animation):
    """Keep the elbow rings on their side of the fold in the glasses pose."""
    i = animation.index[86]
    A = np.einsum("mb,bij->mij", w, animation.rot[i])
    q = np.einsum("mij,mj->mi", A, p) + w @ animation.shift[i] * 1000
    b = unit(
        unit(animation.head[i, 19] - animation.head[i, 18])
        - unit(animation.head[i, 17] - animation.head[i, 18])
    )
    values = (q[g] - animation.head[i, 18] * 1000) @ b
    lower = np.arange(len(g))[:, None]
    sign = np.where(lower <= 31, 1, -1)
    clearance = 4.8 + 2.5 * sign
    wanted = sign * (clearance - values)
    move = 1.7 * sign * np.logaddexp(wanted / 1.7, 0)
    move *= np.clip((45 - lower) / 2.8, 0, 1) * np.clip((np.abs(lower - 31.5) - 0.7) / 2.1, 0, 1)
    move = gaussian_filter1d(move, 0.83, axis=1, mode="wrap")
    move = gaussian_filter1d(move, 0.84, axis=0)
    move[45] = 0
    delta = np.linalg.solve(A[g], (move[:, :, None] * b)[:, :, :, None])[:, :, :, 0]
    p[g] += delta


def palm(source, animation):
    # One shell from the top of the forearm to all five tips. Each key shares the topology.
    A = np.stack(
        [source["left_" + k].reshape(-1, 45, 3)[:, :44] * 1e3 for k in ["Basis", "Basis", "Touch"]], axis=2
    )
    C = source["left_color"].reshape(-1, 45, 4)[:, :44]
    W = source["left_weights"].reshape(-1, 45, 60)[:, :44]
    X = np.stack([source["nails_" + k] * 1e3 for k in ["Basis", "Grip.L", "Touch"]], axis=1)
    Cd = source["nails_color"].copy()
    Cd[:, :3] *= [1, 0.68 / 0.73, 0.62 / 0.69]
    P = []
    cols = []
    weights = []
    rug = []
    faces = []

    def put(p, c, w, s=0):
        i = len(P)
        P.append(p)
        cols.append(c)
        weights.append(w)
        rug.append(s)
        return i

    def loft(a, b):
        for j in range(len(a)):
            faces.append([a[j - 1], a[j], b[j], b[j - 1]])

    halfs = (2, 3, 2)
    wrist = {}
    thumb = 35
    # The thumb socket crosses the thenar eminence.
    lo = 16
    hi = 21
    start = 14
    for i in range(start, 68):
        for j in range(44):
            if lo < i < hi and thumb < j < thumb + 4:
                continue
            s = 1e4 if i >= 25 else (0.16 if i >= 22 else 0.077)
            if i >= lo - 1 and i <= hi + 1 and thumb - 1 <= j <= thumb + 5:
                s = 0.013
            wrist[i, j] = put(A[i, j], C[i, j], W[i, j], s)
    for i in range(start, 67):
        for j in range(44):
            if lo <= i < hi and thumb <= j < thumb + 4:
                continue
            j2 = (j + 1) % 44
            faces.append([wrist[i, j], wrist[i, j2], wrist[i + 1, j2], wrist[i + 1, j]])
    rim = np.array(
        [wrist[i, thumb] for i in range(lo, hi)]
        + [wrist[hi, j] for j in range(thumb, thumb + 4)]
        + [wrist[i, thumb + 4] for i in range(hi, lo, -1)]
        + [wrist[lo, j] for j in range(thumb + 4, thumb, -1)]
    )
    assert len(rim) == 18
    endings = [20, 20, 20, 20, 16]
    tips = []
    roots = []
    full = np.eye(60)[19]
    for k in range(5):
        last = endings[k]
        order = (np.arange(18) * (1 if k < 4 else -1)) % 18
        v = X[475 * k : 475 * k + 19 * (last + 1)].reshape(-1, 19, 3, 3)[:, order].copy()
        # The thumb rolls over the curled fingers; separate adjacent nail beds.
        progress = np.arange(last + 1) / last
        mid = v.mean(1, keepdims=True)
        if k < 4:
            v[:, :, 1] = mid[:, :, 1] + (v[:, :, 1] - mid[:, :, 1]) * 0.951
            v[:, :, 1, 2] += (k - 1.5) * 0.8
        if k == 0:
            v[:, :, 2, 1] -= 4.9 * np.sin(progress[:, None] * 2.38) ** 3
            v[:, :, 2, 2] -= 3.4 * progress[:, None] ** 2
            v[:, :, 2, 0] -= 1.2 * progress[:, None] ** 2
        if k < 3:
            # Palm-local PIP and nail guides in the Salute pose.
            guide = [
                [
                    [1, -13, -21],
                    [0.6, -21, -21],
                    [-6, -27, -21],
                    [-15, -29, -21],
                    [-23, -25, -20],
                    [-28, -17, -19],
                ],
                [
                    [2, -16, -9],
                    [1, -26, -10],
                    [-7, -34, -10],
                    [-18, -37, -11],
                    [-28, -32, -11],
                    [-33, -21, -10],
                ],
                [[2, -18, 4], [0.5, -28, 3], [-7, -37, 1], [-19, -40, 0], [-31, -34, 0], [-37, -21, 1]],
            ][k]
            q = A[14, :, 2]
            origin = q.mean(0)
            xx = unit(q[11] - origin)
            yy = unit(np.cross(q[0] - origin, xx))
            zz = unit(np.cross(xx, yy))
            B = np.array([xx, yy, zz])
            f = CubicSpline(np.linspace(0, 1, len(guide)), np.array(guide))
            center = origin + f(1 - progress) @ B + (-2.3 if k == 0 else -0.38 if k == 1 else 0.97) * zz
            tang = unit(f(1 - progress, 1) @ B)
            normal = unit(np.cross(tang, zz)) * -1
            second = unit(np.cross(tang, normal))
            ang = np.arange(18) * 2 * np.pi / 18
            radius = np.linalg.norm(v[:, :, 2] - mid[:, :, 2], axis=2).mean(1) * 0.965
            v[:, :, 2] = center[:, None] + radius[:, None, None] * (
                np.sin(ang)[None, :, None] * normal[:, None] + np.cos(ang)[None, :, None] * second[:, None]
            )
        if k == 3:
            v[:, :, 2] += (
                np.array([-2.6, -0.3, 3.8]) * np.clip((progress[:, None, None] - 0.3) / 0.48, 0, 1) ** 1.5
            )
        if k == 4:
            v[:, :, 2] += np.array([-4.8, 2.0, 5.9]) * np.sin(np.linspace(0.44, 2.65, len(v)))[:, None, None]
            v[:, :, 1, 0] -= np.interp(progress, [0, 0.33, 0.66, 1], [13.7, 10.6, 5.6, 1.4])[:, None]
            v[:, :, 1, 1] += np.interp(progress, [0, 0.33, 0.66, 1], [3.7, 1.7, 0.71, 0])[:, None]
            v[:, :, 0, 0] -= np.interp(progress, [0, 0.43, 0.72, 1], [0.3, 2.0, 5.3, 7.2])[:, None]
            v[:, :, 0, 2] += 5.0 * progress[:, None] ** 2
            v[:, :, 0, 1] -= 4.3 * progress[:, None] ** 2
            v[:, :, 1, 0] -= 2.6 * progress[:, None] ** 2
            # Follow the palm roll all the way to the thumb socket.
            center = v[:, :, 2].mean(1)
            center += np.array([-3.0, -4.0, 3.8]) * progress[:, None] ** 1.8
            target = A[18, 37, 2]
            vdir = unit(
                np.gradient(center, axis=0) * (1 - progress[:, None] ** 2)
                + unit(target - center) * 4 * progress[:, None] ** 2
            )
            zero = np.broadcast_to(np.array([-0.45, 0.6, -1.0]), center.shape)
            zero = unit(zero - vdir * (vdir * zero).sum(-1)[:, None])
            tangent = np.cross(vdir, zero)
            radius = np.linalg.norm(v[:, :, 2] - v[:, :, 2].mean(1, keepdims=True), axis=2).mean(1) * 0.951
            ang = np.arange(18) * 2 * np.pi / 18
            v[:, :, 2] = center[:, None] + radius[:, None, None] * (
                np.cos(ang)[None, :, None] * zero[:, None] + np.sin(ang)[None, :, None] * tangent[:, None]
            )
        co = Cd[475 * k : 475 * k + 19 * (last + 1)].reshape(-1, 19, 4)[:, order]
        tip = put(v[0].mean(0), co[0].mean(0), full, 1e4)
        tips.append(tip)
        loops = []
        for i in range(1, last + 1):
            s = 1e4 if i < last - 7 else [1.8, 1.1, 0.5, 0.18, 0.071, 0.026, 0.014, 0.008][i - last + 7]
            loop = []
            for j in range(18):
                if i == last and k in (1, 2, 3) and abs(j - 9) <= halfs[k - 1]:
                    pos = roots[-1][(9 - j) % 18]
                    P[pos] = (P[pos] + v[i, j]) * 0.5
                    cols[pos] = (cols[pos] + co[i, j]) * 0.5
                    loop.append(pos)
                else:
                    loop.append(put(v[i, j], co[i, j], full, s))
            if i == 1:
                for j in range(18):
                    faces.append([tip, loop[j], loop[j - 1]])
            else:
                loft(loops[-1], loop)
            loops.append(loop)
        roots.append(loop)
    # Follow the unused boundary edges of the four adjacent roots.
    links = set()
    for loop in roots[:4]:
        for j in range(18):
            e = (loop[j - 1], loop[j])
            if e[::-1] in links:
                links.remove(e[::-1])
            else:
                links.add(e)
    assert len(links) == 44
    nexts = dict(links)
    ring = [roots[3][0]]
    for _ in range(43):
        ring.append(nexts[ring[-1]])
    assert nexts[ring[-1]] == ring[0] and len(set(ring)) == 44

    def span(ring, b, n, s=0.005):
        here = ring
        for i in range(n):
            alpha = (i + 1) / (n + 1)
            loop = [
                put(
                    P[u] * (1 - alpha) + P[v] * alpha,
                    cols[u] * (1 - alpha) + cols[v] * alpha,
                    weights[u] * (1 - alpha) + weights[v] * alpha,
                    s,
                )
                for u, v in zip(ring, b)
            ]
            loft(here, loop)
            here = loop
        loft(here, b)

    span(ring, [wrist[start, j] for j in range(44)], 6)

    # Align the same column of the thumb in the three poses.
    def cost(i):
        rimpts = np.array(P)[np.roll(rim, i)]
        src = np.array(P)[roots[4]]
        error = np.linalg.norm((rimpts - rimpts.mean(0)) - (src - src.mean(0)), axis=2)
        return np.mean(error)

    span(roots[4], np.roll(rim, np.argmin([cost(j) for j in range(18)])), 5)
    P = np.array(P)
    D = np.array(cols)
    W = np.array(weights)
    s = np.array(rug)
    edges = np.vstack([np.c_[f, np.roll(f, -1)] for f in faces])
    assert len(np.unique(edges, axis=0)) == len(edges)
    ee, c = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    assert sum(c == 1) == 44 and c.max() == 2
    L = laplacian(ee, len(P))

    def adjust(p, w=0.7, first=0.021):
        H = L.T @ L + diags(w * s) + first * L
        m = s < 5
        p[m] = spsolve(H[m, :][:, m].tocsc(), (w * s[m, None]) * p[m] - H[m, :][:, ~m] @ p[~m])

    adjust(P.reshape(-1, 9), 0.54, 0.043)
    adjust(D, 0.31, 0.1)
    ww = W[:, [18, 19, 46]].copy()
    adjust(ww, 0.43, 0.18)
    W[:, [18, 19, 46]] = ww
    W[W < 1e-5] = 0
    W /= W.sum(1)[:, None]
    D = np.clip(D, 0, 1)
    quads = np.array([f for f in faces if len(f) == 4])
    tri = np.array([f for f in faces if len(f) == 3])
    rings = np.array([[wrist[i, j] for j in range(44)] for i in range(22, 68)])
    ease_elbow(P[:, 2], W, rings, animation)
    return P, W, D, quads, tri, tips, roots, L


def axis_profile(side, xyz, animation, frame, center):
    return (xyz - animation.rest[side] * 1000 - center[side]) @ frame[side].T


def radius(x):
    return np.linalg.norm(x[..., [0, 2]], axis=-1)


def grasp(source, animation, B, W, T, roots, lap, frame, center):
    """Build closed and pre-contact finger shapes in the grip coordinate system."""
    M, P, X, F, rest = animation.rot, animation.head, animation.shift, animation.index, animation.rest
    U = frame[L]
    right = axis_profile(R, source["armour"] * 1000, animation, frame, center)
    offsets = axis_profile(L, B, animation, frame, center)
    left, closed = offsets[:, 0], offsets[:, 1]

    def finger(k):
        last = 20 if k < 4 else 16
        loops = np.arange(T[k] + 1, T[k] + 1 + 18 * (last - 1)).reshape(last - 1, 18)
        return np.vstack([loops, roots[k]])

    # The first 339 palm vertices and all fingers can move. Keep the forearm fixed.
    moving = np.r_[0:339, T[0] : len(B)]
    fingers = np.array([np.r_[T[k], finger(k).ravel()] for k in range(4)])
    thumb = np.r_[T[4], finger(4).ravel()]

    def rowmap(k):
        i = F[k]
        rot = M[i, L] @ U.T
        t = P[i, L] * 1000 + M[i, L] @ center[L]
        base = rest[L] * 1000 + center[L]
        rotation = np.zeros((len(B), 3, 3))
        z = np.zeros((len(B), 3))
        for bone in np.flatnonzero(W.max(0)):
            rotation += W[:, bone, None, None] * (rot.T @ M[i, bone] @ U.T)
            z += W[:, bone, None] * (rot.T @ (M[i, bone] @ base + X[i, bone] * 1000 - t))
        return rotation, z

    def learn_closed():
        key = [
            538,
            540,
            547,
            554,
            565,
            573,
            588,
            611,
            748,
            767,
            779,
            782,
            789,
            805,
            855,
            870,
            881,
            915,
            980,
            990,
            1001,
            1067,
            1180,
            1249,
        ]
        matrices, offsets = zip(*(rowmap(k) for k in key))
        maps = np.array(matrices)
        p = np.array(offsets) + np.einsum("fnij,nj->fni", maps, closed)
        # The longitudinal wrinkle from the metacarpals joins the padded inner palm.
        # Fit the same inward face to the wrap for every distinct wrist bend.
        xy = p[:, :, [0, 2]]
        orient = xy.mean(0)
        orient[:, 1] -= 3.3 * ramp(-9, 2, orient[:, 0]) * ramp(9, -1, orient[:, 1])
        orient /= np.linalg.norm(orient, axis=1, keepdims=True)
        dist = (xy * orient[None]).sum(-1)
        dirs = np.einsum("fnij,ni->fnj", maps[:, :, [0, 2], :], orient)
        # Push the inside onto the shaft, preserving the curvature away from the palm.
        penalty = np.ones(len(B)) * 0.0015
        penalty[:369] = 0.002
        penalty[3791:4076] = 0.002
        op = (lap.T @ lap + 0.029 * (lap.T + lap) + diags(penalty))[moving, :][:, moving]
        gap = 16.48 - dist[:, moving]
        jac = dirs[:, moving]
        sel = np.where(gap.max(0) > -5.0)[0]
        gap = gap[:, sel]
        jac = jac[:, sel]
        ix = np.arange(len(sel))

        def criterion(x):
            x = x.reshape(-1, 3)
            f = op @ x
            value = (f * x).sum() / 2
            depth = gap - np.einsum("fnj,nj->fn", jac, x[sel])
            i = depth.argmax(0)
            shift = np.maximum(0, depth[i, ix])
            value += 1.75 * (shift @ shift)
            f[sel] -= 3.5 * jac[i, ix] * shift[:, None]
            return value, f.ravel()

        res = minimize(
            criterion,
            np.zeros(3 * len(moving)),
            method="L-BFGS-B",
            jac=True,
            options={"gtol": 0.00006, "maxiter": 500, "ftol": 0.000000001},
        )
        out = closed.copy()
        out[moving] += res.x.reshape(-1, 3)
        return out

    def plan(key):
        # Keep a round thenar web while the four fingers stretch past the grip.
        d = np.zeros(len(B)) + 0.001
        d[:307] = 0.14
        d[4084:] = 0.09
        target = key.copy()
        for k in range(4):
            indices = fingers[k]
            t = np.repeat(np.arange(0, 21), [1] + [18] * 20) / 20.0
            c = 0.84 - 0.16 * ramp(0.0, 0.7, t)
            a = left[indices] * c[:, None] + key[indices] * (1 - c[:, None])
            a[:, 2] -= (13 if k == 0 else 6) * ramp(1, 0.14, t)
            target[indices] = a
            d[indices] = 0.08 + 12 * ramp(0.97, 0.53, t)
        t = np.repeat(np.arange(0, 17), [1] + [18] * 16) / 16.0
        v = key[thumb]
        pivot = np.array([21, 0, 8])
        rotate = Rot.from_rotvec(np.c_[0 * t, 0.84 * ramp(1, 0.27, t), 0 * t]).as_matrix()
        target[thumb] = np.einsum("nij,nj->ni", rotate, v - pivot) + pivot
        d[thumb] = 0.11 + 6 * ramp(0.95, 0.38, t)
        base = lap.T @ lap + 0.04 * (lap.T + lap) + diags(d)
        start = key.copy()
        start[moving] += spsolve(base[moving, :][:, moving].tocsc(), (d[:, None] * (target - key))[moving])
        return start

    def right_open():
        # Knuckle plates stay over their matching finger as the cuff opens.
        pre = right[:, 0] * 0.80 + right[:, 1] * 0.20
        first = int(source["thumb_start"])
        y = right[first:, 1].copy()
        pivot = np.array([27, 0, 4])
        weight = ramp(51, 8, y[:, 0])
        angle = weight * 1.10
        rot = Rot.from_rotvec(np.c_[0 * angle, angle, 0 * angle]).as_matrix()
        pre[first:] = np.einsum("nij,nj->ni", rot, y - pivot) + pivot
        pre[first:, 0] += 7.8 * ramp(49, 21, y[:, 0])
        pre[:first, 2] -= 6.1 + 2 * ramp(-7, -27, pre[:first, 1])
        return pre

    key = learn_closed()
    pre = plan(key)
    openR = right_open()
    # Roll the pad across the fingers after computing the open position.
    t = np.repeat(np.arange(17), [1] + [18] * 16)
    coverage = ramp(14, 2, t)
    basis = np.array([13, -23, 12])
    rot = Rot.from_rotvec(np.c_[t * 0, -0.05 * coverage, -0.17 * coverage]).as_matrix()
    key[thumb] = np.einsum("nij,nj->ni", rot, key[thumb] - basis) + basis
    key[thumb, 2] -= 1.85 * ramp(13, 3, t) + 0.3 * ramp(9, 3, t)
    gripR = right[:, 1].copy()
    radial = radius(gripR)
    shift = 3.22 * ramp(25, 12, radial)
    gripR *= 1 + np.c_[shift, shift * 0, shift] / radial[:, None]

    def original(side, xyz):
        return (xyz @ frame[side] + rest[side] * 1000 + center[side]) * 0.001

    return {
        "grip_l": original(L, key),
        "open_l": original(L, pre),
        "open_r": original(R, openR),
        "grip_r": original(R, gripR),
    }


def regrip(source, animation, frame, center):
    """Keep the sword path, solve the two wrists, then smooth elbow poles and cuff roll."""
    poses = animation.pose
    M, P, F, frames = animation.rot, animation.head, animation.index, animation.frames
    grip = source["grip_l"]
    rg = source["grip_r"]

    def draw_frame(f):
        # Reuse the 96-frame draw path in reverse over 104 recovery frames.
        return f if f < 1000 else 501 + (1145 - f) * 96 / 104.0

    def spline(points):
        pts = np.array(points)
        curve = CubicSpline(pts[:, 0], pts[:, 1:], bc_type="clamped")
        return lambda t: curve(np.clip(t, pts[0, 0], pts[-1, 0]))

    left_path = spline(
        [
            [523, 0, 0, 0],
            [525, -8, -7, 5],
            [527, -24, -28, 15],
            [528, -28, -35, 40],
            [529, -29, -35, 75],
            [530, -23, -26, 71],
            [531, -14, -12, 53],
            [532, -8, -6, 35],
            [533, -4, -1.5, 18],
            [534, -1, 0, 5.7],
            [535.5, 0, 0, 0],
        ]
    )
    right_path = spline(
        [
            [546, 0, 0, 0],
            [549, -25, 0, 0],
            [552, -78, 8, -4],
            [554, -95, 38, 7],
            [556, -91, 70, 21],
            [558, -76, 72, 35],
            [560, -51, 57, 42],
            [562, -30, 40, 29],
            [564, -12, 22, 16],
            [566, -2, 9, 5],
            [568, 0, 1, 0],
            [569, 0, 0, 0],
        ]
    )

    def weights(t):
        close = ramp(532.5, 537.1, t)
        ready = ramp(519.2, 529.0, t)
        lower = ramp(542, 546, t)
        g = 1 - ramp(534.9, 541.5, t) * (1 - ramp(560, 569, t))
        back = 1 - lower * (1 - ramp(551, 557, t))
        return (close, ready * (1 - close), g, back * (1 - g))

    def between(d0, d1):
        a, b = unit(d0), unit(d1)
        return Rot.from_quat(np.r_[np.cross(a, b), 1 + a @ b]).as_matrix()

    def arc(A, w):
        return Rot.from_rotvec(Rot.from_matrix(A).as_rotvec() * w).as_matrix()

    def rotate(x):
        return Rot.from_quat(x[3:7]).as_matrix()

    def change(q, j, rotation):
        v = Rot.from_matrix(rotation).as_quat()
        q[j, 3:7] = v * np.sign(q[j, 3:7] @ v)

    def ik(f, q, side, step, pole=0.0, roll=0.0):
        i = F[f]
        a = side - 2
        b = side - 1
        elbow, cuff = (44, 46) if side == L else (37, 39)
        re = frame[side]
        hand = M[i, side]
        world0 = hand @ re.T
        center0 = P[i, side] + hand @ center[side] * 0.001
        target = world0 @ re
        origin = center0 - world0 @ step * 0.001 - target @ center[side] * 0.001
        shoulder = P[i, a]
        joint = P[i, b]
        w = P[i, side]
        u = joint - shoulder
        v = w - joint
        axis = origin - shoulder
        d = np.linalg.norm(axis)
        upper, lower = np.linalg.norm(u), np.linalg.norm(v)
        assert abs(upper - lower) < d < upper + lower, (f, side, d)
        n = unit(axis)
        dist = (upper * upper + d * d - lower * lower) / (2 * d)
        prior = unit(w - shoulder)
        p = between(prior, n) @ unit(u - (u @ prior) * prior)
        p = Rot.from_rotvec(n * np.deg2rad(pole)).apply(p)
        du = n * dist + p * np.sqrt(upper * upper - dist * dist)
        dv = axis - du
        ma = between(u, du) @ M[i, a]
        mb = Rot.from_rotvec(unit(dv) * np.deg2rad(roll)).as_matrix() @ between(v, dv) @ M[i, b]
        mc = target
        change(q, a, rotate(q[a]) @ M[i, a].T @ ma)
        change(q, b, ma.T @ mb)
        change(q, side, mb.T @ mc)
        delta = ma.T @ mb @ M[i, b].T @ M[i, a]
        change(q, elbow, arc(delta, 0.5) @ rotate(q[elbow]))
        delta = mb.T @ mc @ M[i, side].T @ M[i, b]
        change(q, cuff, arc(delta, 0.5 if side == L else 0.28) @ rotate(q[cuff]))
        if side == R:
            q[S, :3] = mc.T @ (P[i, S] - origin)
            change(q, S, mc.T @ M[i, S])

    dst = poses.copy()
    G = np.c_[grip, grip * 0, rg, rg * 0]
    for f in [*range(518, 571), *range(1071, 1129)]:
        t = draw_frame(f)
        i = F[f]
        if t < 519 or t >= 569:
            continue
        G[i] = weights(t)
        if t < 535.5 and t > 523:
            ik(f, dst[i], L, left_path(t))
        if t > 546 and t < 569:
            ik(f, dst[i], R, right_path(t))
    m, p, _ = animation.world(dst)
    for sl in [slice(F[544], F[569]), slice(F[1071], F[1100])]:
        smooth = gaussian_filter1d(p[sl, R], 1.5, axis=0)
        for ii, i in enumerate(range(sl.start, sl.stop)):
            f = frames[i]
            t = draw_frame(f)
            w = ramp(549, 553, t) * ramp(561, 557, t)
            if not w:
                continue
            step = right_path(t) - w * 1000 * frame[R] @ M[i, R].T @ (smooth[ii] - p[i, R])
            dst[i] = poses[i]
            ik(f, dst[i], R, step)
    m, p, _ = animation.world(dst)
    for side, start, end in [(R, 548, 566), (L, 525, 534)]:
        elbow = side - 1
        arm = side - 2
        smooth = gaussian_filter1d(p[:, elbow], 1.61, axis=0)
        rot = gaussian_filter1d(m[:, elbow], 1.5, axis=0)
        for i, f in enumerate(frames):
            if f < 515 or f > 1130:
                continue
            t = draw_frame(f)
            if not start < t < end:
                continue
            w = ramp(start, min(start + 3, (start + end) / 2), t) * ramp(
                end, max(end - 3, (start + end) / 2), t
            )
            n = unit(p[i, side] - p[i, arm])

            def direction(v, axis=n):
                return unit(v - axis * (v @ axis))

            p0 = direction(p[i, elbow] - p[i, arm])
            p1 = direction(smooth[i] - p[i, arm])
            pole = np.arctan2(n @ np.cross(p0, p1), p0 @ p1) * w * 180 / np.pi
            u = p[i, elbow] - p[i, arm]
            newElbow = p[i, arm] + Rot.from_rotvec(n * np.deg2rad(pole)).apply(u)
            fore = p[i, side] - newElbow
            match = between(p[i, side] - p[i, elbow], fore) @ m[i, elbow]
            roll = (Rot.from_matrix(rot[i] @ match.T).as_rotvec() @ unit(fore)) * w * 180 / np.pi
            step = 1000 * frame[side] @ M[i, side].T @ (P[i, side] - p[i, side])
            dst[i] = poses[i]
            ik(f, dst[i], side, step, pole=pole, roll=roll)
    return dst, G


L, R, S = 19, 10, 35


def hands(source, animation):
    p, w, color, quads, tri, tips, roots, lap = palm(source, animation)
    # In Guard the sword frame is rigid relative to either palm.
    i = animation.index[611]
    basis = animation.rot[i, S].T @ animation.rot[i, L]
    frame = {L: basis, R: basis * [-1, 1, -1]}
    center = {L: np.array([-16.7, -65.2, 11.5]), R: np.array([16.7, -65.2, 11.5])}
    shapes = grasp(source, animation, p, w, tips, roots, lap, frame, center)
    pose, weights = regrip(source, animation, frame, center)
    return dict(
        hand=p[:, 0] * 0.001,
        hand_weights=w,
        hand_colors=color,
        hand_quads=quads,
        hand_tris=tri,
        touch=p[:, 2] * 0.001,
        pose=pose,
        weights=weights,
        **shapes,
    )
