# The 3D air conditioner

`build.mjs` makes the 3D model of the AC on the Home page. It uses two packages (`three` and `three-mesh-bvh`).
They are only for this folder. The website does not load them.
The shape is our own drawing. It does not copy a real brand or model.

## Make the model again

Only needed if you change the shape:

```bash
cd design/ac-model
npm install      # once
npm run build    # writes src/assets/hero/ac-model.bin
```

## Keep these numbers the same in both files

The flap, the fan and the air vanes turn around points that are also written in `src/scripts/ac-3d.ts`.
If you move one here, change it there too.

| Part | Numbers |
|---|---|
| Flap hinge | y -1.39, z 1.0, opens 1.14 radians |
| Fan centre | y -0.4, z 0.98 |
| Air vanes | one every 0.4875, turning at z 1.25 |

## The still pictures

`src/assets/hero/ac-closed.webp` and `ac-closed-small.webp` (phones) are pictures of this same model.
They show while the 3D loads, and for people who turn on "reduce motion".
If you change the shape or the colour, make these two pictures again so they still match.
