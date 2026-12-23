"""Rebuild both armholes, fit the skin weights, then correct the folded armpits.

All fitting distances are millimetres. The two 44-point cuff rings retain their
positions and weights. The corrected torso, including deltoids, is a single mesh.
"""

import numpy as np
import torch as th
from fit import edges, laplacian, ramp, unit
from scipy.interpolate import PchipInterpolator
from scipy.optimize import minimize
from scipy.sparse import csr_matrix, diags
from scipy.sparse.linalg import splu, spsolve
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Rot


def bridge(source):
    # One contiguous torso, from under the left armband to under the right pauldron.
    # Preserve the border positions and weights at both sleeves; the hand keys are distal.
    N = 120
    T = source["torso"].reshape(-1, 121, 3)[:, :N] * 1000
    rows = len(T)
    a = np.arange(N * rows).reshape(rows, N)
    P = list(T.reshape(-1, 3))
    W = list(source["torso_weights"].reshape(-1, 121, 60)[:, :N].reshape(-1, 60).astype(float))
    D = list(source["torso_color"].reshape(-1, 121, 4)[:, :N].reshape(-1, 4))
    strength = np.full((rows, N), 50.0)
    weightlock = np.full((rows, N), 30.0)
    faces = []
    for i in range(rows - 1):
        for j in range(N):
            if 83 <= i < 95 and (25 <= j < 35 or 85 <= j < 95):
                continue
            faces.append([a[i, j], a[i, (j + 1) % N], a[i + 1, (j + 1) % N], a[i + 1, j]])
    patches = {}

    ang = np.arange(44) * (2 * np.pi / 44)
    sn = np.sin(ang)
    cs = np.cos(ang)

    # Cross-sections are sculpted in millimetres. Four meridians describe the arm swing.
    def band(x, y, cz, depth, xout, yout, xin, yin):
        v = np.empty((44, 3))
        v[:, 0] = x + (np.maximum(0, sn) * (xout - x) + np.minimum(0, sn) * (x - xin))
        v[:, 1] = y + (np.maximum(0, sn) * (yout - y) + np.minimum(0, sn) * (y - yin))
        v[:, 2] = cz + depth * cs
        return v

    ext = []
    extw = []
    for side, name, bone, first in [(1, "left", 17, 67), (-1, "right", 8, 49)]:
        center = 90 if side == 1 else 30

        def col(j, center=center, side=side):
            return center + side * j

        # Release two short bands beside the axilla and clavicle. Keep the front garment collar unchanged.
        for i in range(71, 101):
            for j in range(-24, 25):
                k = a[i, col(j)]
                rem = ramp(73, 85, i) * ramp(100, 96, i) * ramp(23, 15, abs(j))
                if rem > 0:
                    strength[i, col(j)] = max(0.00004, 0.83 * (1 - rem) ** 4)
                    weightlock[i, col(j)] = max(0.0002, 0.8 * (1 - rem) ** 3)
                    x, y, z = P[k] * [side, 1, 1]
                    ax = ramp(1340, 1376, y) * ramp(1421, 1397, y)
                    x -= ax * ramp(62, 5, abs(z)) * 16
                    if abs(j) >= 5:
                        weight = ramp(76, 89, i) * ramp(99, 94, i) * ramp(24, 17, abs(j))
                        gi = T[i, col(-24 if j < 0 else 24), 0] * side
                        norm = (24 - abs(j)) / 19
                        end = 105 + 6 * ramp(90, 95, i)
                        width = gi + (end - gi) * (1.17 * norm - 0.17 * norm * norm)
                        x += weight * (width - x)
                        strength[i, col(j)] = max(strength[i, col(j)], weight * 0.026)
                    P[k] = np.array([side * x, y, z])
                    W[k][2] += W[k][3] * rem * 0.83
                    W[k][3] *= 1 - rem * 0.83
        # Rim oriented from the anterior fold over the deltoid and back round the armpit.
        rim = np.array(
            [a[i, col(-5)] for i in range(89, 95)]
            + [a[95, col(j)] for j in range(-5, 5)]
            + [a[i, col(5)] for i in range(95, 83, -1)]
            + [a[83, col(j)] for j in range(5, -5, -1)]
            + [a[i, col(-5)] for i in range(83, 89)]
        )
        assert len(set(rim)) == 44
        j0 = (np.arange(44) * side) % 44
        origP = source[name].reshape(-1, 45, 3)[:, j0] * 1000 * [side, 1, 1]
        origC = source[name + "_color"].reshape(-1, 45, 4)[:, j0]

        g = [
            origP[first],
            origP[first + 2],
            band(168, 1352, -7.3, 41.7, 207, 1354, 134, 1349),
            band(160, 1384, -5, 43.2, 201, 1397, 131, 1376),
            band(153, 1411, -3.2, 44.6, 194, 1426, 129, 1392),
            band(145, 1430, -1.1, 45.6, 184, 1451, 126, 1398),
            band(132, 1443, 0, 45.9, 168, 1470, 123, 1401),
            band(117, 1448, 0, 45.5, 147, 1481, 119, 1398),
            band(106, 1445, 1, 45, 117, 1486, 114, 1387),
        ]
        # Let the top flow into the collarbone; the hollow under the arm turns back into the ribs.
        u = [0, 2, 6, 10, 13, 16, 19, 22, 26]
        coords = PchipInterpolator(u, np.array(g), axis=0)(np.arange(27))
        patch = []
        for h, p in enumerate(coords):
            nodes = []
            for j in range(44):
                pos = p[j] * [side, 1, 1]
                f = ramp(12 + sn[j] * 2, 29.5 + sn[j] * 1.9, h)
                w = np.zeros(60)
                w[bone] = 1 - f
                w[2] = f
                if h > 21:
                    w[3] = ramp(21, 32, h) * max(0, sn[j]) * 0.35
                    w[2] -= w[3]
                c = origC[first, j].copy()
                lit = (1 - cs[j]) * 0.024 + 0.014 * abs(sn[j])
                pink = np.array([0.988 - lit * 0.8, 0.963 - lit * 1.8, 0.968 - lit * 1.52, 1])
                c = c * (1 - ramp(0, 14, h)) + pink * ramp(0, 14, h)
                if h == 26:
                    k = rim[j]
                    P[k] = pos
                    D[k] = c
                    W[k] = w
                    strength.flat[k] = 0.002
                    weightlock.flat[k] = 0.001
                else:
                    k = len(P)
                    P.append(pos)
                    D.append(c)
                    W.append(w)
                    ext.append(200 if h == 0 else 0.9 if h < 3 else 0.055 if h < 21 else 0.017)
                    extw.append(30 if h < 6 else 0.028)
                nodes.append(k)
            patch.append(nodes)
            if h:
                for j in range(44):
                    row = patch[-2]
                    b = (j + 1) % 44
                    face = [row[j], row[b], nodes[b], nodes[j]]
                    faces.append(face if side == 1 else face[::-1])
        patches[name] = np.array(patch)

    P = np.array(P)
    D = np.array(D)
    W = np.array(W)
    faces = np.array(faces)
    mask = np.unique(faces)
    remap = np.full(len(P), -1)
    remap[mask] = np.arange(len(mask))
    patches = {n: remap[p] for n, p in patches.items()}
    faces = remap[faces]
    P = P[mask]
    D = D[mask]
    W = W[mask]
    stiff = np.r_[strength.ravel(), ext][mask]
    sw = np.r_[weightlock.ravel(), extw][mask]
    edge, count = edges(faces)
    assert count.max() == 2 and (count == 1).sum() == 2 * N + 88
    L = laplacian(edge, len(P))

    def relax(stiff, positions, scale, first=0.0):
        m = stiff < 5
        H = L.T @ L + diags(stiff * scale) + first * L
        B = (stiff * scale)[m, None] * positions[m] - H[m, :][:, ~m] @ positions[~m]
        positions[m] = spsolve(H[m, :][:, m].tocsc(), B).reshape(positions[m].shape)

    relax(stiff, P, 0.73, 0.025)
    relax(stiff, D, 0.22, 0.09)
    wg = W[:, [2, 3, 8, 17]].copy()
    relax(sw, wg, 0.78, 0.13)
    W[:, [2, 3, 8, 17]] = wg
    for side, n, b in [(1, "left", 17), (-1, "right", 8)]:
        k = patches[n]
        x, y, z = P.T
        arm = np.zeros(len(P))
        arm[k] = ramp(25, 10, np.arange(27))[:, None]
        f = ramp(63, 172, side * x) * ramp(1360, 1430, y) * ramp(95, 47, abs(z)) * ramp(1504, 1473, y)
        f[k] = np.maximum(ramp(63, 172, side * x[k]), arm[k])
        f[k[0:6]] = 1
        wp = 0.56 * f + 0.44 * W[:, b]
        wp[sw > 5] = W[sw > 5, b]
        relax(np.where(sw < 5, 0.025, sw), wp[:, None], 0.85, 0.19)
        wp = np.clip(wp, 0, 1)
        W[:, 2] += W[:, b] - wp
        W[:, b] = wp
        W[W < 0] = 0
    W[W < 0.00025] = 0.0
    W /= W.sum(1, keepdims=True)
    assert (W > 0).sum(1).max() <= 4
    D = np.clip(D, 0, 1)
    return P, W, D, faces, patches, L


# Use a small set of extreme poses rather than fitting near-duplicates.
left_frames = (
    86,
    536,
    611,
    768,
    783,
    791,
    795,
    878,
    881,
    884,
    885,
    886,
    889,
    903,
    966,
    981,
    989,
    999,
    1506,
    1685,
    1694,
)
right_frames = (86, 611, 768, 776, 779, 781, 783, 787, 807, 881, 981, 1596, 1665)


def lengths(v):
    return th.linalg.vector_norm(v, dim=-1)


def triangles(quads):
    return np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])


def neighbourhood(quads):
    tri = triangles(quads)
    edge = np.sort(np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), axis=1)
    order = np.lexsort(edge.T)
    pairs = np.flatnonzero((edge[order][1:] == edge[order][:-1]).all(1))
    adj = np.stack([order[pairs] % len(tri), order[pairs + 1] % len(tri)], 1)
    return th.tensor(tri), th.tensor(adj), th.tensor(np.unique(edge, axis=0))


def fit_weights(p, w, fa, arm, animation, keys):
    """Fit the rib/arm weights from partial swings before solving the full range."""
    T = th.tensor
    M, X, rest = animation.rot, animation.shift, animation.rest
    sign = 1 if arm == 17 else -1
    use_key = 2 if sign > 0 else 0
    us = np.array([animation.index[i] for i in (left_frames if sign > 0 else right_frames)])
    rot = Rot.from_matrix(M[:, 2].transpose(0, 2, 1) @ M[:, arm]).as_rotvec()
    angles = np.linalg.norm(rot, axis=1)
    # Operate in rib coordinates. Only the blend from ribs to this shoulder may change.
    valid = (sign * p[:, 0] > 48) & (p[:, 1] > 1332) & (p[:, 1] < 1491) & (p[:, 2] < 92) & (p[:, 2] > -70)
    valid &= (w[:, arm] > 0.00005) & (w[:, arm] < 0.99995)
    m = fa[valid[fa].any(1)]
    m = fa[np.isin(fa, np.unique(m)).any(1)]
    ix, ii = np.unique(m, return_inverse=True)
    ii = ii.reshape(-1, 4)
    armw = T(w[ix, arm])
    active = T(np.flatnonzero(valid[ix]))
    points = T(p[ix])
    nw = T(w[ix, 3])
    sw = T(w[ix, 1])

    # rigid basis for ribs to neck/arm
    def motion(k):
        a = M[us, 2].transpose(0, 2, 1)
        b = a @ M[us, k]
        t = np.einsum("nij,nj->ni", a, X[us, k] - X[us, 2]) * 1e3
        return T(b - np.eye(3)), T(t)

    neck, origin = motion(3)
    sp, org = motion(1)

    def apply(mat, tr, p):
        return p @ mat.mT + tr[:, None]

    bare = points + nw[:, None] * apply(neck, origin, points) + sw[:, None] * apply(sp, org, points)
    e = T(edges(ii)[0])
    tri, adj, _ = neighbourhood(ii)
    dist = lengths(points[e[:, 0]] - points[e[:, 1]])

    def cross(x):
        b = x[:, tri[:, 0]]
        return th.linalg.cross(x[:, tri[:, 1]] - b, x[:, tri[:, 2]] - b)

    cross0 = cross(points[None])
    ar0 = lengths(cross0)

    # Distribute stretch while preserving one-ring smoothness.
    def lap_setup():
        neighbors = [set() for _ in ix]
        for a, b in e.numpy():
            neighbors[a].add(b)
            neighbors[b].add(a)
        full = np.where(np.array(list(map(len, neighbors))) == 4)[0]
        return T(full), T(np.array([list(neighbors[j]) for j in full]))

    full, nb = lap_setup()
    param = th.zeros((len(active), 1 + 3 * use_key), requires_grad=True)
    # corrective influence ramps only for high swings
    coeff = np.clip((angles - 0.62) / (angles.max() - 0.62), 0, 1) ** 1.8
    if use_key > 1:
        other = np.clip((-rot[:, 2] * sign + 0.04) / 1.2, 0, 1) * np.clip(angles / 1.15, 0, 1)
        coeff = np.stack([coeff, other], 1)
    else:
        coeff = coeff[:, None]

    def setup():
        weights = armw.index_add(0, active, param[:, 0] * 0.055)
        ww = th.minimum(weights.clamp(min=0), 1 - nw - sw)
        q = bare + delta * ww[:, None]
        if use_key:
            disps = points.new_zeros((len(ix), use_key * 3)).index_add(0, active, param[:, 1:] * 6)
            ds = th.einsum("nk,ikd->nid", scale, disps.view(len(ix), use_key, 3))
            q = (
                q
                + ds
                + ww[:, None] * (ds @ local.mT)
                + nw[:, None] * (ds @ neck.mT)
                + sw[:, None] * (ds @ sp.mT)
            )
        return weights, ww, q

    def evaluate():
        ww0, ww, q = setup()
        el = lengths(q[:, e[:, 0]] - q[:, e[:, 1]]) / dist
        cr = cross(q)
        ar = lengths(cr)
        normals = cr / ar[:, :, None].clamp(min=1e-5)
        bends = 1 - th.sum(normals[:, adj[:, 0]] * normals[:, adj[:, 1]], -1)
        area = ar / ar0
        lap = q[:, full] - q[:, nb].mean(2)
        corners = lap.square().sum(-1)
        c = (
            (el - 1).square().mean() * 1.6
            + th.relu(0.64 - el).square().mean() * 7
            + th.relu(el - 1.45).square().mean() * 12
        )
        c += 0.65 * (
            (area - 1).square().mean()
            + 22 * th.relu(0.55 - area).square().mean()
            + 0.24 * th.relu(0.42 / area.clamp(min=0.0002) - 1).square().mean()
        )
        c += corners.mean() * 0.13 + 0.65 * bends.mean() + 38 * th.relu(bends - 0.04).square().mean()
        c += (param[:, 0] ** 2).mean() * 0.023 + 40 * ((ww - ww0) ** 2).mean()
        if use_key:
            c += 0.025 * param[:, 1:].square().mean()
        return c

    def closure():
        opt.zero_grad()
        c = evaluate()
        c.backward()
        return c

    for fraction in [0.36, 0.55, 0.68, 0.78, 0.87, 0.94, 1]:
        local = T(Rot.from_rotvec(rot[us] * fraction).as_matrix() - np.eye(3))
        offset = -(local @ T(rest[arm] * 1e3))
        delta = apply(local, offset, points)
        scale = T(coeff[us]) * fraction**1.6
        opt = th.optim.LBFGS(
            [param],
            lr=1,
            max_iter=(250 if fraction == 1 else 62),
            history_size=16,
            line_search_fn="strong_wolfe",
            tolerance_change=1e-11,
        )
        opt.step(closure)
    with th.no_grad():
        _, ww, _ = setup()
        ww = ww.numpy()
        w[ix, 2] += w[ix, arm] - ww
        w[ix, arm] = ww
        if use_key:
            for j in range(use_key):
                shift = np.zeros_like(p)
                shift[ix[active.numpy()]] = param[:, 1 + 3 * j : 4 + 3 * j].numpy() * 0.006
                keys[("Lift.L", "Cross.L")[j]] = (shift, coeff[:, j])


def correct(p, w, patches, L, keys, animation):
    """Separate forearm and chest in the most compressed parts of the swing."""
    M, X, F = animation.rot, animation.shift, animation.index

    def solve(k, frame, norm, rampval, key, tol=3.5):
        side = 1 if k == 17 else -1
        n = unit(norm)
        u = unit(np.cross(n, [0, 0, 1]))
        v = np.cross(n, u)
        i = F[frame]
        deformed = p * 0.001 + sum(delta * weight[i] for delta, weight in keys.values())
        out = np.zeros_like(p)
        for j in np.flatnonzero(w.max(0)):
            out += w[:, j, None] * (deformed @ M[i, j].T + X[i, j])
        x = ((out - X[i, 2]) @ M[i, 2]) * 1e3
        region = (p[:, 0] * side > 26) & (p[:, 0] * side < 210) & (p[:, 1] > 1255) & (p[:, 1] < 1499)
        r = patches["left" if k == 17 else "right"]
        step = np.full(len(p), 35.0)
        step[r] = np.arange(27)[:, None]
        arm = np.flatnonzero(region & (step < 17))
        chest = np.flatnonzero(region & (step >= 21))
        uv = x @ np.array([u, v]).T
        dist = cKDTree(uv[arm]).sparse_distance_matrix(cKDTree(uv[chest]), 6.0, output_type="coo_matrix")
        i = arm[dist.row]
        j = chest[dist.col]
        sc = (x[i] - x[j]) @ n
        good = (sc < tol + 3.0) & (sc > -33.0) & (np.linalg.norm(p[i] - p[j], axis=1) > 14.0)
        i = i[good]
        j = j[good]
        gap = tol - 0.065 * dist.data[good] ** 2 - sc[good]
        movable = region & (step > 0)

        idx = np.flatnonzero(movable)
        # Adjustable stiffness prevents opening the seams under the cuffs.
        weight = np.where(step < 22, 1.0, 2.0) + 20 * ramp(5, 0, step) + 2 * ramp(1295, 1260, p[:, 1])
        op = (L.T @ L + 0.025 * (L.T + L) + diags(weight * 0.00047))[movable, :][:, movable].tocsc()
        count = len(gap)
        C = csr_matrix(
            (np.r_[np.ones(count), -np.ones(count)], (np.tile(np.arange(count), 2), np.r_[i, j])),
            shape=(count, len(p)),
        )[:, idx]
        lu = splu(op)

        def loss(q):
            ans = lu.solve(C.T @ q)
            z = C @ ans + 0.8 * q
            return 0.5 * (z @ q) - gap @ q, z - gap

        ans = minimize(
            loss,
            np.zeros(count),
            jac=True,
            method="L-BFGS-B",
            bounds=[(0, None)] * count,
            options={"maxiter": 250, "ftol": 1e-10},
        )
        delta = np.zeros(len(p))
        delta[idx] = lu.solve(C.T @ ans.x)
        j = F[frame]
        m = M[j, 2].T @ M[j]
        lin = np.einsum("nb,bij->nij", w, m)
        disp = np.linalg.solve(lin, delta[:, None, None] * n[:, None])[:, :, 0]
        keys[key] = (disp * 0.001, rampval)

    def angle(bone):
        return Rot.from_matrix(M[:, 2].transpose(0, 2, 1) @ M[:, bone]).as_rotvec().T * 57.29578

    lx, _, lz = angle(17)
    rx, _, rz = angle(8)
    solve(17, 794, [0.55, 0.76, 0.30], ramp(-8, -62, lz) * ramp(-124, -96, lx), "Press.L")
    solve(17, 881, [0.91, 0.34, 0.16], ramp(-8, -42, lz) * ramp(-90, -113, lx), "Fold.L")
    solve(8, 901, [-0.69, 0.61, 0.32], ramp(-4, 30, rz) * ramp(-55, -78, rx), "Press.R", 5.0)
    solve(8, 531, [-1, 0.17, 0.0], ramp(-12, -1, rz) * ramp(-81, -64, rx), "Fold.R")
    solve(8, 1215, [-0.86, 0.47, 0.24], keys["Fold.R"][1], "Jog", 4.0)
    keys["Fold.R"][0][:] += keys.pop("Jog")[0]


def fit_crossed_arm(p, w, fa, patches, keys, animation):
    """Use progressive contact constraints as the left arm crosses the ribs."""
    M, X, F, rest = animation.rot, animation.shift, animation.index, animation.rest
    r = patches["left"]
    steps = np.full(len(p), 35)
    steps[r] = np.arange(27)[:, None]
    support = (
        (p[:, 0] > 39)
        & (p[:, 0] < 183)
        & (p[:, 1] > 1290)
        & (p[:, 1] < 1494)
        & (p[:, 2] > -60)
        & (p[:, 2] < 147)
        & (steps > 0)
    )
    support &= (steps < 30) | (p[:, 1] > 1360)
    mask = support[fa].any(1)
    ids, quads = np.unique(fa[mask], return_inverse=True)
    quads = quads.reshape(-1, 4)
    rows = steps[ids]
    body = p[ids]
    T = th.tensor
    tri, adj, e = neighbourhood(quads)
    tris = tri.numpy()
    sel = T(np.where(support[ids])[0])

    def cross(q):
        a = q[:, tri[:, 0]]
        return th.linalg.cross(q[:, tri[:, 1]] - a, q[:, tri[:, 2]] - a)

    def unit(x):
        return x / np.maximum(np.linalg.norm(x, axis=-1, keepdims=True), 1e-6)

    dist = lengths(T(body)[e[:, 0]] - T(body)[e[:, 1]])
    rest_area = lengths(cross(T(body)[None]))
    armw = w[ids]
    test = [786, 789, 791, 794, 798, 802, 806, 876, 879, 881, 981, 985]
    ix = np.array([F[i] for i in test])
    poses = M[ix, 2].transpose(0, 2, 1)[:, None] @ M[ix]
    base = M[ix, 2].transpose(0, 2, 1)
    offset = np.einsum("nij,nbj->nbi", base, X[ix] - X[ix, 2, None, :]) * 1000
    angle = Rot.from_matrix(poses[:, 17]).as_rotvec()
    weights = np.stack([keys[n][1][ix] for n in ("Press.L", "Fold.L")], axis=1)
    template = np.stack([keys[k][0][ids] * 1000 for k in ("Press.L", "Fold.L")])
    assert weights.max() > 0.9
    active = np.flatnonzero(armw.max(0) > 0)
    param = th.zeros((2, len(sel), 3), requires_grad=True)

    # Begin with an uncrossed arm, let nearby skin slide, then progressively introduce adduction.
    def run(fraction):
        v = angle.copy()
        v[:, 2] = angle[:, 2] * fraction + 0.10 * (1 - fraction)
        v[:, 0] = angle[:, 0] * (0.87 + 0.13 * fraction)
        poses[:, 17] = Rot.from_rotvec(v).as_matrix()
        offset[:, 17] = np.einsum("nij,j->ni", np.eye(3) - poses[:, 17], rest[17] * 1e3)
        mats = T(np.einsum("mb,nbij->nmij", armw[:, active], poses[:, active], optimize=True))
        org = T(np.einsum("mb,nbi->nmi", armw[:, active], offset[:, active], optimize=True))
        ref = body + sum(
            keys[key][1][ix, None, None]
            * (fraction if key == "Cross.L" else (0.78 + 0.22 * fraction))
            * keys[key][0][ids]
            * 1e3
            for key in ("Lift.L", "Cross.L")
        )
        influence = T(weights) * fraction
        start = T(ref) + th.einsum("nk,kij->nij", influence, T(template))
        return mats, org, start, influence

    def apply():
        add = th.einsum("nk,kij->nij", mix, param)
        full = q0.index_add(1, sel, add)
        return org + (mats @ full[:, :, :, None])[:, :, :, 0]

    aidx = np.where((rows < 18) & (body[:, 2] > -52))[0]
    bidx = np.where(rows >= 16)[0]

    def clearance(q):
        pairs = []
        normal = np.zeros_like(q)
        for f, y in enumerate(q):
            cr = np.cross(y[tris[:, 1]] - y[tris[:, 0]], y[tris[:, 2]] - y[tris[:, 0]])
            for k in range(3):
                np.add.at(normal[f], tris[:, k], cr)
            t = cKDTree(y[aidx]).sparse_distance_matrix(cKDTree(y[bidx]), 11, output_type="coo_matrix")
            a, b = aidx[t.row], bidx[t.col]
            keep = (rows[b] - rows[a] >= 4) & (np.linalg.norm(body[a] - body[b], axis=1) > 15)
            a, b = a[keep], b[keep]
            pairs.append(np.c_[np.full(len(a), f), a, b])
        f, a, b = np.concatenate(pairs).T
        d = q[f, a] - q[f, b]
        normal = unit(normal)
        n1, n2 = normal[f, a], normal[f, b]
        n = unit(n2 - n1)
        d0 = np.sum(n * d, axis=1)
        keep = (np.sum(n1 * n2, axis=1) < 0.25) & (d0 > -0.5)
        depth = np.sqrt(np.maximum((d * d).sum(1) - d0 * d0, 0))
        keep &= depth < 7.8
        return (
            T(f[keep]),
            T(a[keep]),
            T(b[keep]),
            T(n[keep]),
            T(np.maximum(0.5, 4.9 - 0.057 * depth[keep] ** 2)),
        )

    def loss():
        q = apply()
        cr = cross(q)
        ar = lengths(cr)
        normals = cr / ar[:, :, None].clamp(min=1.0e-6)
        el = lengths(q[:, e[:, 0]] - q[:, e[:, 1]]) / dist
        area = ar / rest_area
        bend = 1 - th.sum(normals[:, adj[:, 0]] * normals[:, adj[:, 1]], -1)
        reg = param.square().mean() * 0.0014
        c = (
            reg
            + 1.2 * (el - 1).square().mean()
            + 8 * th.relu(0.58 - el).square().mean()
            + 4 * th.relu(el - 1.5).square().mean()
        )
        c += (
            0.46 * (area - 1).square().mean()
            + 5 * th.relu(0.49 - area).square().mean()
            + 0.022 * th.relu(0.3 / area.clamp(min=0.00005) - 1).square().mean()
        )
        c += 1.2 * bend.mean() + 12 * th.relu(bend - 0.065).square().mean()
        f, a, b, n, h = col
        if len(f):
            gap = (n * (q[f, a] - q[f, b])).sum(-1)
            c = c + 0.36 * th.relu(h - gap).square().sum() / (len(ix) * 600)
        return c

    def closure():
        opt.zero_grad()
        c = loss()
        c.backward()
        return c

    mats, org, q0, mix = run(0)
    prev = apply().detach().numpy()
    for fraction in np.linspace(0.1, 1.0, 17):
        col = clearance(prev)
        mats, org, q0, mix = run(fraction)
        opt = th.optim.LBFGS(
            [param],
            lr=1,
            max_iter=70 if fraction < 1 else 135,
            history_size=22,
            line_search_fn="strong_wolfe",
            tolerance_change=1e-10,
        )
        opt.step(closure)
        prev = apply().detach().numpy()
    for j, k in enumerate(("Press.L", "Fold.L")):
        keys[k][0][ids[sel]] = (template[j, sel] + param[j].detach().numpy()) * 0.001


def shoulders(source, animation):
    th.set_num_threads(1)
    th.set_default_dtype(th.float64)
    p, w, color, faces, patches, operator = bridge(source)
    keys = {}
    for arm in [17, 8]:
        fit_weights(p, w, faces, arm, animation, keys)
    w[w < 1e-6] = 0
    w /= w.sum(1, keepdims=True)
    correct(p, w, patches, operator, keys, animation)
    fit_crossed_arm(p, w, faces, patches, keys, animation)
    result = {"body": p * 0.001, "skin": w, "body_colors": color, "body_quads": faces}
    for name, (delta, values) in keys.items():
        result[name] = p * 0.001 + delta
        result[name + "_value"] = values
    return result
