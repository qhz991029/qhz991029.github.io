---
id: align-vae-submission
title: "Align-VAE: Aligning Attention and Geometry in VecSet VAEs for 3D Reconstruction"
authors:
  - Huaizhi Qu
  - Mingxin Yang
  - Xintong Han
  - Fangneng Zhan
  - Chunchao Guo
venue: ICLR 2027
venueType: conference
year: 2027
status: accepted
isFirstAuthor: true
specialBadges:
  - First Author
featuredImage: "/papers/align-vae/media/cover.webp"
links:
  projectPage: "/papers/align-vae/"
  paper: "https://arxiv.org/pdf/2610.14734"
---

VecSet variational autoencoders encode a 3D shape as a set of tokens, each tied to a point on the surface. We find that the decoder often attends to tokens far from the geometry it needs to reconstruct. Align-VAE gives the decoder shared tokens for global information and uses spatial distance to guide attention toward nearby points. It also aligns the encoder and decoder inputs and trains the model to predict a surface consistent with its normals. On the ABO dataset, Align-VAE reduces Chamfer distance by 26.6% without increasing the size of the shape representation.
