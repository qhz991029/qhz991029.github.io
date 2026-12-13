---
id: from-features-to-geometry-eccv-2026-submission
title: "Rethinking Geometric Depth in Monocular 3D Object Detection: A Projection-Consistent Reformulation"
authors:
  - Zhihao Zhang
  - Abhinav Kumar
  - Huaizhi Qu
  - Tianlong Chen
  - Xiaoming Liu
venue: NeurIPS
venueType: conference
year: 2026
status: accepted
links:
  paper: "https://neurips.cc/virtual/2026/loc/atlanta/poster/152569"
  code: "https://github.com/alanzhangcs/MonoPCA"
---

Monocular 3D detectors often estimate depth from the height of a 2D bounding box. Even with accurate measurements, this calculation gives the distance to the visible front surface of an object and underestimates the distance to its center. MonoPCA corrects this bias using the object's size and orientation. During training, a vision foundation model teaches a lightweight detector to estimate these attributes more accurately, with no extra computation at inference.
