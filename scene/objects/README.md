# Tiny objects

Original Sculta models and isometric renders for cards, empty states, and headers.
Monochrome, transparent, and drawn to stay legible at 48–96 px on the near-black UI.

| Name  | Source              | Render                  | GLB                         |
| ----- | ------------------- | ----------------------- | --------------------------- |
| rig   | `rig.sculta`        | `rig-512.png`, `rig-256.png`   | `public/assets/objects/rig.glb`   |
| cpu   | `cpu.sculta`        | `cpu-512.png`, `cpu-256.png`   | `public/assets/objects/cpu.glb`   |
| gpu   | `gpu.sculta`        | `gpu-512.png`, `gpu-256.png`   | `public/assets/objects/gpu.glb`   |
| asic  | `asic.sculta`       | `asic-512.png`, `asic-256.png` | `public/assets/objects/asic.glb`  |

Every object also has a white-on-transparent `*-mask.png` for `mask-image`.

## Rebuild

From `web/` (needs Bun, `bunx sculta-3d`, and `sharp`):

```sh
bun scene/objects/build.ts
```

The script renders each model at 1024 px with Sculta's `iso` studio view, keys out
the light background (including the enclosed openings in the open rig frame),
crops to the object, lifts the shadows for the dark UI, and writes 512/256 px
transparent PNGs plus the masks and GLB. Rebuild after changing a `.sculta` file.

Preview the set in a browser:

```sh
python3 -m http.server 4321 --directory .   # from web/
open http://localhost:4321/scene/objects/preview.html?base=/public
```

## Use

```tsx
import { TinyObject } from "@/components/objects";

<TinyObject name="gpu" size={64} className="opacity-80" />;
```

The component is decorative: it sets an empty `alt` and `aria-hidden`. It picks
the 256 px asset below 192 px and the 512 px asset at or above it.

## Blending and masks

The `-512.png` / `-256.png` renders carry straight alpha and drop directly onto
any surface. On the dark UI they read as silver on near-black; do not add a
gradient behind them. For a flat silhouette, use the mask:

```css
.silhouette {
  width: 64px;
  height: 64px;
  background: currentColor;
  mask-image: url("/assets/objects/rig-mask.png");
  mask-size: contain;
  mask-repeat: no-repeat;
  mask-position: center;
}
```

To reuse a cutout as a mask, `filter: brightness(0) invert(1)` turns the render
into a white silhouette. `mix-blend-mode: screen` works on the cutouts over dark
surfaces, but plain alpha is the intended path.
