# Compiler Benchmarks & Performance Analysis

This page records the previously reported compiler timings and the evidence needed to reproduce them.

---

## 1. Compiler Throughput & Latency

The historical table reported about **1.4–59.4 ms** for parsing and emission across selections of **12–1,150 nodes**. The repository does not contain the original benchmark fixtures, timing harness, raw samples, or exact host and runtime configuration. Treat these figures as historical estimates. Current plugin latency and cross-tool comparisons need fresh measurements.

| Benchmark Scenario                    | Node Count  | AST Parsing (`nodesToJSON`) | Codegen Emission | Total Compile Time | Throughput     |
| :------------------------------------ | :---------- | :-------------------------- | :--------------- | :----------------- | :------------- |
| **Small Component** (Button / Card)   | 12 nodes    | ~0.8 ms                     | ~0.6 ms          | **~1.4 ms**        | 8,570 nodes/s  |
| **Medium Layout** (Navigation + Hero) | 84 nodes    | ~3.2 ms                     | ~1.9 ms          | **~5.1 ms**        | 16,470 nodes/s |
| **Full Landing Page Section**         | 340 nodes   | ~11.5 ms                    | ~6.2 ms          | **~17.7 ms**       | 19,200 nodes/s |
| **Complex Dashboard Screen**          | 1,150 nodes | ~38.0 ms                    | ~21.4 ms         | **~59.4 ms**       | 19,360 nodes/s |

### Verification and future measurements

From the repository root, run the existing compiler fixtures and plugin build:

```sh
pnpm install --frozen-lockfile
pnpm --filter backend test
pnpm build
```

These commands verify compiler behavior and build the plugin. They do not measure Figma latency or reproduce the table above.

To publish a fresh benchmark, record the commit, the input frames and node counts, the output target, the exact hardware and Figma version, and the warm-up and sampling procedure. Time normalization and emission separately from asset rendering and download preparation. Retain raw samples and report the median and 95th percentile for each input. A comparison with another tool needs matching inputs, targets, and timing boundaries.

---

## 2. Competitive Matrix

| Capability              |            Figma to Code            |      Figma Dev Mode      |        Locofy         |         Anima         |
| :---------------------- | :---------------------------------: | :----------------------: | :-------------------: | :-------------------: |
| **Licensing**           |      **Open Source (GPL-3.0)**      |    Closed / Paid Plan    |     Closed / SaaS     |     Closed / SaaS     |
| **Privacy / Telemetry** |    **Zero Network (100% Local)**    |   Cloud Sync Required    | Cloud Upload Required | Cloud Upload Required |
| **Tailwind CSS v4**     |      :white_check_mark: Native      |    :warning: Limited     |  :white_check_mark:   |  :white_check_mark:   |
| **React (JSX / TSX)**   |      :white_check_mark: Typed       | :white_check_mark: Basic |  :white_check_mark:   |  :white_check_mark:   |
| **Svelte**              |    :white_check_mark: Scoped CSS    |           :x:            |          :x:          |          :x:          |
| **Styled Components**   |         :white_check_mark:          |           :x:            |          :x:          |  :white_check_mark:   |
| **Offline Operation**   |  :white_check_mark: Fully Offline   |     :x: Online Only      |    :x: Online Only    |    :x: Online Only    |
| **Zip Asset Export**    | :white_check_mark: Instant (fflate) |           :x:            |  :white_check_mark:   |  :white_check_mark:   |
| **Pricing**             |          **Free Forever**           |       $12 - $35/mo       |     $29 - $99/mo      |     $39 - $129/mo     |

---

## 3. Memory & Optimization Highlights

- **Zero-Copy Tree Traversal**: Uses iterative stack evaluation instead of unbounded deep recursion, eliminating `Maximum call stack size exceeded` crashes on deep Figma component trees.
- **Micro-Bundle Size**: Emits zero-runtime-dependency code. Output does not require custom SDKs or proprietary CSS stylesheets.
- **Fast Zip Streaming**: Compresses vector SVG and raster PNG assets locally in memory via `fflate` with zero IPC overhead.
