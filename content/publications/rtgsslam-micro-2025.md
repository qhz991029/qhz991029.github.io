---
id: rtgsslam-micro-2025
title: "RTGS: Real-Time 3D Gaussian Splatting SLAM via Multi-Level Redundancy Reduction"
authors:
  - Leshu Li
  - Jiayin Qin
  - Jie Peng
  - Zishen Wan
  - Huaizhi Qu
  - Ye Han
  - Pingqing Zheng
  - Hongsen Zhang
  - Yu Cao
  - Tianlong Chen
  - Yang (Katie) Zhao
venue: MICRO
venueType: conference
year: 2025
status: published
coFirstAuthors:
  - Leshu Li
  - Jiayin Qin
links:
  paper: "https://doi.org/10.1145/3725843.3756099"
  code: "https://github.com/UMN-ZhaoLab/RTGS"
---

3D Gaussian Splatting based SLAM systems can largely benefit from state-of-the-art rendering efficiency and accuracy, but have not yet been broadly adopted in resource-constrained edge devices due to insufficient speed. Addressing this, the work identifies notable redundancies across the SLAM pipeline for acceleration. It introduces an algorithm-hardware co-design framework that comprehensively reduces these redundancies for real-time 3DGS-SLAM on edge. On the algorithm side, it removes redundant Gaussians and pixels by reusing existing computations. On the hardware side, it introduces streaming, scheduling, and buffer designs that reduce imbalance and memory access overhead. Integrated into an edge GPU, the resulting system achieves real-time performance on multiple datasets and algorithms with substantial energy-efficiency gains and negligible quality loss.
