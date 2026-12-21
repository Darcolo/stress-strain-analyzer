# MohrLab — Interactive 2D Stress & Strain Rosette Analyzer

An interactive engineering web application for **2D plane-stress transformation**, **Mohr's circle visualization**, and **strain rosette analysis** (Rectangular $0^\circ/45^\circ/90^\circ$ and Delta $0^\circ/60^\circ/120^\circ$), validated against independent hand calculations.

- **Repository**: `<https://github.com/YOUR_USERNAME/YOUR_REPO>` *(replace with your public GitHub URL)*
- **Live Application**: `<https://YOUR_USERNAME.github.io/YOUR_REPO/>` *(replace after enabling GitHub Pages)*

---

## Features

1. **2D Stress Analysis**
   - Inputs: $\sigma_x, \sigma_y, \tau_{xy}$, arbitrary plane angle $\theta$, and selectable display unit (`MPa`, `kPa`, `GPa`, `ksi`, `psi`).
   - Computes principal stresses ($\sigma_1, \sigma_2$), principal directions ($\theta_{p1}, \theta_{p2}$), maximum in-plane shear stress ($\tau_{\max}$), 3D absolute maximum shear stress ($\tau_{\text{abs,max}}$ with $\sigma_3 = 0$), von Mises stress ($\sigma_{\text{vm}}$), and transformed stresses ($\sigma_{x'}, \sigma_{y'}, \tau_{x'y'}$).
   - **Interactive Mohr's Circle** with strict 1:1 equal aspect ratio, smart off-chart origin indicator when $|\sigma_{\text{avg}}| > 3R$, and pointer dragging to rotate the plane angle $\theta$ directly on the circle.
   - **Synchronized Rotated Stress Element** with mode toggles (*Rotated*, *Principal*, *Max Shear*), dynamic proportional tension/compression/shear arrows, and upright screen-space labels.

2. **Strain Rosette Analysis**
   - Supports **Rectangular ($0^\circ, 45^\circ, 90^\circ$)** and **Delta ($0^\circ, 60^\circ, 120^\circ$)** rosettes.
   - Inputs: three measured strains ($\varepsilon_a, \varepsilon_b, \varepsilon_c$ in $\mu\varepsilon$), Young's modulus $E$ (`GPa`, `MPa`, `ksi`), and Poisson's ratio $\nu$ ($-1 < \nu < 0.5$).
   - Computes Cartesian strains ($\varepsilon_x, \varepsilon_y, \gamma_{xy}$), out-of-plane strain ($\varepsilon_z$), principal strains/directions ($\varepsilon_1, \varepsilon_2, \gamma_{\max}, \theta_{p1}, \theta_{p2}$), and plane-stress principal/Cartesian stresses ($\sigma_1, \sigma_2, \tau_{\max}, \sigma_x, \sigma_y, \tau_{xy}, G, \sigma_{\text{vm}}$).
   - Includes a **Rosette Geometry Diagram**, **Strain Mohr's Circle** with all three gauge points ($a, b, c$) plotted, and a one-click **Send Stress State to 2D Stress Analyzer** bridge.

3. **Validation & Theory**
   - Live comparison tables checking all 4 hand-calculated validation cases against the TypeScript solver within an absolute tolerance of $5 \times 10^{-4}$, with one-click loading into either analyzer.

---

## Sign Conventions & Assumptions

### Sign Conventions (Hibbeler, *Mechanics of Materials*)
- **Coordinate Axes**: Right-handed $+x$ right, $+y$ up.
- **Normal Stress ($\sigma$) / Strain ($\varepsilon$)**: Positive in tension (outward), negative in compression (inward).
- **Shear Stress ($\tau_{xy}$)**: Positive upward ($+y$) on the $+x$ face and rightward ($+x$) on the $+y$ face (arrowheads meet at upper-right and lower-left corners).
- **Plane Angle ($\theta$)**: Positive counterclockwise (CCW) from $+x$ to $+x'$. Canonical principal and element angles are reported in $(-90^\circ, +90^\circ]$ (note that $\theta$ and $\theta \pm 180^\circ$ represent the same physical plane; some textbooks report $\theta_{p1} + 180^\circ$ when $\sigma_x < \sigma_y$).
- **Mohr's Circle**: Horizontal axis $\sigma$ (or $\varepsilon$) positive right; vertical axis $\tau$ (or $\gamma/2$) **positive downward**. Reference $+x$ face is $A(\sigma_x, +\tau_{xy})$ and $+y$ face is $B(\sigma_y, -\tau_{xy})$. A physical CCW rotation $+\theta$ maps to a CCW rotation $+2\theta$ on Mohr's circle.
- **Strain Rosettes**: Gauge $a$ lies along $+x$ ($0^\circ$); gauge angles are measured CCW from $+x$.

### Assumptions & Limitations
- **Plane Stress**: $\sigma_z = \tau_{xz} = \tau_{yz} = 0$ (thin plates / free surfaces). Out-of-plane normal strain $\varepsilon_z = -\frac{\nu}{1-\nu}(\varepsilon_x + \varepsilon_y)$ is non-zero.
- **Material Model**: Homogeneous, isotropic, linear elastic ($E > 0$, $-1 < \nu < 0.5$).
- **Small-Strain Theory**: Engineering shear strain $\gamma_{xy} = 2\varepsilon_{xy}$, static loading.

---

## Governing Equations

### 2D Stress Transformation
$$\sigma_{\text{avg}} = \frac{\sigma_x + \sigma_y}{2}, \quad \Delta\sigma = \frac{\sigma_x - \sigma_y}{2}, \quad R = \sqrt{\Delta\sigma^2 + \tau_{xy}^2}$$

$$\sigma_{1,2} = \sigma_{\text{avg}} \pm R, \quad \tau_{\max,\text{in-plane}} = R, \quad \theta_{p1} = \frac{1}{2}\operatorname{atan2}(\tau_{xy}, \Delta\sigma) \in (-90^\circ, 90^\circ]$$

$$\sigma_{x'} = \sigma_{\text{avg}} + \Delta\sigma\cos(2\theta) + \tau_{xy}\sin(2\theta), \quad \sigma_{y'} = \sigma_{\text{avg}} - \Delta\sigma\cos(2\theta) - \tau_{xy}\sin(2\theta)$$

$$\tau_{x'y'} = -\Delta\sigma\sin(2\theta) + \tau_{xy}\cos(2\theta)$$

### Strain Rosette Inversion
- **Rectangular ($0^\circ, 45^\circ, 90^\circ$)**:
  $$\varepsilon_x = \varepsilon_a, \quad \varepsilon_y = \varepsilon_c, \quad \gamma_{xy} = 2\varepsilon_b - \varepsilon_a - \varepsilon_c$$
- **Delta ($0^\circ, 60^\circ, 120^\circ$)**:
  $$\varepsilon_x = \varepsilon_a, \quad \varepsilon_y = \frac{2\varepsilon_b + 2\varepsilon_c - \varepsilon_a}{3}, \quad \gamma_{xy} = \frac{2}{\sqrt{3}}(\varepsilon_b - \varepsilon_c)$$

### Principal Strains & Plane-Stress Hooke's Law
$$\varepsilon_{\text{avg}} = \frac{\varepsilon_x + \varepsilon_y}{2}, \quad R_\varepsilon = \sqrt{\left(\frac{\varepsilon_x - \varepsilon_y}{2}\right)^2 + \left(\frac{\gamma_{xy}}{2}\right)^2}, \quad \varepsilon_{1,2} = \varepsilon_{\text{avg}} \pm R_\varepsilon, \quad \gamma_{\max} = 2R_\varepsilon$$

$$\theta_{p1} = \frac{1}{2}\operatorname{atan2}(\gamma_{xy}, \varepsilon_x - \varepsilon_y), \quad \sigma_1 = \frac{E}{1-\nu^2}(\varepsilon_1 + \nu\varepsilon_2), \quad \sigma_2 = \frac{E}{1-\nu^2}(\varepsilon_2 + \nu\varepsilon_1)$$

---

## Independent Hand Calculations & Validation

### Stress Case 1 — General Biaxial Stress with Positive Shear (3-4-5 Circle)
**Inputs**: $\sigma_x = 80\text{ MPa}$, $\sigma_y = 20\text{ MPa}$, $\tau_{xy} = +40\text{ MPa}$, $\theta = +30^\circ$.
1. $\sigma_{\text{avg}} = (80 + 20)/2 = 50\text{ MPa}$; $\Delta\sigma = (80 - 20)/2 = 30\text{ MPa}$.
2. $R = \sqrt{30^2 + 40^2} = 50\text{ MPa} \implies \sigma_1 = 50 + 50 = 100\text{ MPa}$, $\sigma_2 = 50 - 50 = 0\text{ MPa}$, $\tau_{\max} = 50\text{ MPa}$.
3. Quadrant I (`Δσ > 0, τxy > 0`): $\theta_{p1} = \frac{1}{2}\arctan(40/30) = \frac{1}{2}(53.1301^\circ) = 26.5651^\circ$; $\theta_{p2} = 26.5651^\circ - 90^\circ = -63.4349^\circ$.
4. At $\theta = 30^\circ$ ($2\theta = 60^\circ$, $\cos 60^\circ = 0.5$, $\sin 60^\circ = \frac{\sqrt{3}}{2} \approx 0.8660254$):
   - $\sigma_{x'} = 50 + 30(0.5) + 40(0.8660254) = 99.6410\text{ MPa}$
   - $\sigma_{y'} = 50 - 15 - 34.6410 = 0.3590\text{ MPa}$
   - $\tau_{x'y'} = -30(0.8660254) + 40(0.5) = -5.9808\text{ MPa}$

### Stress Case 2 — Mixed Tension-Compression & Negative Shear (5-12-13 Circle)
**Inputs**: $\sigma_x = -40\text{ MPa}$, $\sigma_y = 80\text{ MPa}$, $\tau_{xy} = -25\text{ MPa}$, $\theta = -20^\circ$.
1. $\sigma_{\text{avg}} = (-40 + 80)/2 = 20\text{ MPa}$; $\Delta\sigma = (-40 - 80)/2 = -60\text{ MPa}$.
2. $R = \sqrt{(-60)^2 + (-25)^2} = 65\text{ MPa} \implies \sigma_1 = 85\text{ MPa}$, $\sigma_2 = -45\text{ MPa}$, $\tau_{\max} = 65\text{ MPa}$.
3. Quadrant III (`Δσ = -60 < 0, τxy = -25 < 0`): $\operatorname{atan2}(-25, -60) = -157.3801^\circ \implies \theta_{p1} = -78.6901^\circ$; $\theta_{p2} = +11.3099^\circ$. *(Note: $-78.6901^\circ$ is physically identical to $+101.3099^\circ$.)*
4. At $\theta = -20^\circ$ ($2\theta = -40^\circ$, $\cos(-40^\circ) = 0.7660444$, $\sin(-40^\circ) = -0.6427876$):
   - $\sigma_{x'} = 20 + (-60)(0.7660444) + (-25)(-0.6427876) = -9.8930\text{ MPa}$
   - $\sigma_{y'} = 20 - (-45.9627 + 16.0697) = 49.8930\text{ MPa}$
   - $\tau_{x'y'} = -(-60)(-0.6427876) + (-25)(0.7660444) = -57.7184\text{ MPa}$

### Rosette Case 1 — Rectangular ($0^\circ, 45^\circ, 90^\circ$) on Structural Steel
**Inputs**: $\varepsilon_a = 400\ \mu\varepsilon$, $\varepsilon_b = 500\ \mu\varepsilon$, $\varepsilon_c = -200\ \mu\varepsilon$, $E = 200\text{ GPa}$, $\nu = 0.30$.
1. $\varepsilon_x = 400\ \mu\varepsilon$, $\varepsilon_y = -200\ \mu\varepsilon$, $\gamma_{xy} = 2(500) - 400 - (-200) = 800\ \mu\text{rad}$.
2. $\varepsilon_{\text{avg}} = 100\ \mu\varepsilon$, $R_\varepsilon = \sqrt{300^2 + 400^2} = 500\ \mu\varepsilon \implies \varepsilon_1 = 600\ \mu\varepsilon$, $\varepsilon_2 = -400\ \mu\varepsilon$.
3. $\theta_{p1} = \frac{1}{2}\operatorname{atan2}(800, 600) = 26.5651^\circ$.
4. Hooke's law ($\frac{E}{1-\nu^2} = \frac{200{,}000}{0.91} = 219{,}780.22\text{ MPa}$):
   - $\sigma_1 = 219{,}780.22 \times (600 + 0.30(-400))\times 10^{-6} = 105.4945\text{ MPa}$
   - $\sigma_2 = 219{,}780.22 \times (-400 + 0.30(600))\times 10^{-6} = -48.3516\text{ MPa}$
   - $\tau_{\max} = (105.4945 - (-48.3516))/2 = 76.9231\text{ MPa}$

### Rosette Case 2 — Delta ($0^\circ, 60^\circ, 120^\circ$) on Aluminum 6061 ($\varepsilon_x = \varepsilon_y$ Edge Case)
**Inputs**: $\varepsilon_a = 300\ \mu\varepsilon$, $\varepsilon_b = 50\ \mu\varepsilon$, $\varepsilon_c = 550\ \mu\varepsilon$, $E = 70\text{ GPa}$, $\nu = 0.33$.
1. $\varepsilon_x = 300\ \mu\varepsilon$, $\varepsilon_y = (100 + 1100 - 300)/3 = 300\ \mu\varepsilon$, $\gamma_{xy} = \frac{2}{\sqrt{3}}(50 - 550) = -577.3503\ \mu\text{rad}$.
2. $\varepsilon_{\text{avg}} = 300\ \mu\varepsilon$, $\Delta\varepsilon = 0$, $R_\varepsilon = |\gamma_{xy}/2| = 288.6751\ \mu\varepsilon \implies \varepsilon_1 = 588.6751\ \mu\varepsilon$, $\varepsilon_2 = 11.3249\ \mu\varepsilon$.
3. $\theta_{p1} = \frac{1}{2}\operatorname{atan2}(-577.3503, 0) = -45.0000^\circ$.
4. Hooke's law ($\frac{E}{1-\nu^2} = \frac{70{,}000}{0.8911} = 78{,}554.60\text{ MPa}$):
   - $\sigma_1 = 78{,}554.60 \times (588.6751 + 0.33(11.3249))\times 10^{-6} = 46.5367\text{ MPa}$
   - $\sigma_2 = 78{,}554.60 \times (11.3249 + 0.33(588.6751))\times 10^{-6} = 16.1499\text{ MPa}$
   - $\tau_{\max} = (46.5367 - 16.1499)/2 = 15.1934\text{ MPa}$

### Summary Comparison Table (Expected vs. Computed)

All values below are verified automatically in [`src/math/__tests__/mechanics.test.ts`](src/math/__tests__/mechanics.test.ts) and live in the **Validation & Theory** tab against an absolute tolerance of $5 \times 10^{-4}$.

#### 2D Stress Validation Cases

| Case | Quantity | Hand Calculation (Expected) | App Output (Computed) | \|Error\| | Status |
| :--- | :--- | ---: | ---: | ---: | :---: |
| Stress Case 1 | $\sigma_1$ (MPa) | 100.0000 | 100.0000 | $< 10^{-4}$ | PASS |
| Stress Case 1 | $\sigma_2$ (MPa) | 0.0000 | 0.0000 | $< 10^{-4}$ | PASS |
| Stress Case 1 | $\tau_{\max}$ (MPa) | 50.0000 | 50.0000 | $< 10^{-4}$ | PASS |
| Stress Case 1 | $\theta_{p1}$ (°) | 26.5651 | 26.5651 | $< 10^{-4}$ | PASS |
| Stress Case 1 | $\sigma_{x'}$ (MPa) | 99.6410 | 99.6410 | $< 10^{-4}$ | PASS |
| Stress Case 1 | $\sigma_{y'}$ (MPa) | 0.3590 | 0.3590 | $< 10^{-4}$ | PASS |
| Stress Case 1 | $\tau_{x'y'}$ (MPa) | -5.9808 | -5.9808 | $< 10^{-4}$ | PASS |
| Stress Case 2 | $\sigma_1$ (MPa) | 85.0000 | 85.0000 | $< 10^{-4}$ | PASS |
| Stress Case 2 | $\sigma_2$ (MPa) | -45.0000 | -45.0000 | $< 10^{-4}$ | PASS |
| Stress Case 2 | $\tau_{\max}$ (MPa) | 65.0000 | 65.0000 | $< 10^{-4}$ | PASS |
| Stress Case 2 | $\theta_{p1}$ (°) | -78.6901 | -78.6901 | $< 10^{-4}$ | PASS |
| Stress Case 2 | $\sigma_{x'}$ (MPa) | -9.8930 | -9.8930 | $< 10^{-4}$ | PASS |
| Stress Case 2 | $\sigma_{y'}$ (MPa) | 49.8930 | 49.8930 | $< 10^{-4}$ | PASS |
| Stress Case 2 | $\tau_{x'y'}$ (MPa) | -57.7184 | -57.7184 | $< 10^{-4}$ | PASS |

#### Strain Rosette Validation Cases

| Case | Quantity | Hand Calculation (Expected) | App Output (Computed) | \|Error\| | Status |
| :--- | :--- | ---: | ---: | ---: | :---: |
| Rect Case 1 | $\varepsilon_x$ ($\mu\varepsilon$) | 400.0000 | 400.0000 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\varepsilon_y$ ($\mu\varepsilon$) | -200.0000 | -200.0000 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\gamma_{xy}$ ($\mu\text{rad}$) | 800.0000 | 800.0000 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\varepsilon_1$ ($\mu\varepsilon$) | 600.0000 | 600.0000 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\varepsilon_2$ ($\mu\varepsilon$) | -400.0000 | -400.0000 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\theta_{p1}$ (°) | 26.5651 | 26.5651 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\sigma_1$ (MPa) | 105.4945 | 105.4945 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\sigma_2$ (MPa) | -48.3516 | -48.3516 | $< 10^{-4}$ | PASS |
| Rect Case 1 | $\tau_{\max}$ (MPa) | 76.9231 | 76.9231 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\varepsilon_x$ ($\mu\varepsilon$) | 300.0000 | 300.0000 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\varepsilon_y$ ($\mu\varepsilon$) | 300.0000 | 300.0000 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\gamma_{xy}$ ($\mu\text{rad}$) | -577.3503 | -577.3503 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\varepsilon_1$ ($\mu\varepsilon$) | 588.6751 | 588.6751 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\varepsilon_2$ ($\mu\varepsilon$) | 11.3249 | 11.3249 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\theta_{p1}$ (°) | -45.0000 | -45.0000 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\sigma_1$ (MPa) | 46.5367 | 46.5367 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\sigma_2$ (MPa) | 16.1499 | 16.1499 | $< 10^{-4}$ | PASS |
| Delta Case 2 | $\tau_{\max}$ (MPa) | 15.1934 | 15.1934 | $< 10^{-4}$ | PASS |

---

## Local Development & GitHub Pages Deployment

```bash
npm install
npm run dev      # Local dev server
npm test         # Run unit, geometry, and UI smoke tests
npm run build    # Type-check and build production bundle to dist/
```

To deploy to **GitHub Pages**:
1. Push this repository to a public GitHub repository on branch `main`.
2. In your GitHub repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` automatically runs `tsc --noEmit`, `npm test`, `npm run build`, and publishes `dist/`.
