---
title: Word Space
summary: 20,000 English Words as glowing Orbs in 3D, placed by their Embeddings, that split up when zooming in, with Similarity Search, Word Arithmetic and live k-means Clustering.
order: 5
demo: wordspace
repo: https://github.com/Topxic/showcases
tags: [WebGPU, word-embeddings, PCA, UMAP, k-means]
poster: /posters/wordspace.png
---
The words are arranged by the three directions in which their embeddings differ most (PCA). A UMAP layout, which keeps similar words close together, is one click away. From afar, the most common word of a region stands for all words around it, as an orb that glows brighter the more it holds and splits up on the way in. A click compares a word with all others.

The Combine tab calculates with meanings: `cake + chocolate` lands among the desserts, `king - man + woman` next to queen, and `paris > tokyo` finds a path of words from one to the other. `cake, coffee, music` shows the plane through three words and the words closest to it.

Embeddings: [spaCy en_core_web_lg](https://spacy.io/models/en#en_core_web_lg) (MIT). Word frequencies: [wordfreq](https://pypi.org/project/wordfreq/) (CC BY-SA 4.0).
