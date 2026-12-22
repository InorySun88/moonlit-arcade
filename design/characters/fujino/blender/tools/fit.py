# /// script
# requires-python = ">=3.12"
# dependencies = ["numpy==2.5.3", "scipy==1.18.1", "torch==2.14.1"]
# ///
"""Compute the mesh and rig corrections outside Blender using the project Python."""

import sys
from pathlib import Path

import numpy as np
from scipy.sparse import csr_matrix, diags, eye
from scipy.spatial.transform import Rotation


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def ramp(a, b, t):
    u = np.clip((t - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def laplacian(edges, n):
    i, j = edges.T
    graph = csr_matrix((np.ones(2 * len(i)), (np.r_[i, j], np.r_[j, i])), shape=(n, n))
    return eye(n) - diags(1.0 / np.asarray(graph.sum(1)).ravel()) @ graph


def edges(faces):
    pairs = np.stack([faces, np.roll(faces, -1, axis=1)], axis=2).reshape(-1, 2)
    return np.unique(np.sort(pairs, axis=1), axis=0, return_counts=True)


class Motion:
    def __init__(self, source):
        self.frames = source["times"].astype(int)
        self.index = {t: i for i, t in enumerate(self.frames)}
        self.pose = source["pose"]
        self.rest = source["rest"]
        self.parents = source["parents"]
        self.rot, self.head, self.shift = self.world(self.pose)

    def world(self, pose):
        matrix = Rotation.from_quat(pose[:, :, 3:7].reshape(-1, 4)).as_matrix().reshape(len(pose), -1, 3, 3)
        matrix *= pose[:, :, 7, None, None]
        head = pose[:, :, :3].copy()
        for j, k in enumerate(self.parents):
            if k < 0:
                continue
            matrix[:, j] = matrix[:, k] @ matrix[:, j]
            head[:, j] = head[:, k] + np.einsum("nij,nj->ni", matrix[:, k], head[:, j])
        return matrix, head, head - np.einsum("nkij,kj->nki", matrix, self.rest)


def main():
    from fit_hands import hands
    from fit_shoulders import shoulders

    with np.load(Path(sys.argv[1]), allow_pickle=False) as source:
        motion = Motion(source)
        body = shoulders(source, motion)
        hand = hands(source, motion)
    np.savez(Path(sys.argv[2]), **body, **hand)


if __name__ == "__main__":
    main()
