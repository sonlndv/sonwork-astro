# Horizon terrain plates

The lake uses full-resolution 3400 × 446 WebP plates at every size. Only the unused horizontal margins are cleared; the surviving RGBA samples and the dimensions are unchanged. The smaller preview images, existing PNG fallbacks and static scene are unchanged. No resize can require a second set of plates.

For canvas width `w`, the painter stretches layer `i` to width `W = max(w * (1.17 + .075*i), depth * .46 * 3.91)` and places it at `x = -(W-w)*o`, with `o = .24 + .062*i`. For `r = W/w`, the visible normalized source interval is `[o*(1-1/r), o+(1-o)/r]`. As `r` rises, its left bound rises and its right bound falls. The widest source crop is therefore at the minimum ratio, regardless of theme, height, DPR, or resize direction.

| Plate | Minimum ratio | Widest crop in source pixels | Cleared columns |
| --- | ---: | --- | --- |
| Summits | 1.17 | 118.56–3024.55 | 0–99 and 3040–3399 |
| Woodland | 1.245 | 202.06–2932.98 | 0–179 and 2950–3399 |

At the supported 320 CSS px and minimum narrow render density 1.5, the maximum source step is 6.06 px. Each cut leaves more than two steps of untouched source beyond the widest crop. If the painter's geometry or sampling changes, recheck the bounds and compare rendered terrain and reflections before regenerating.

The previous raw WebPs are moved, not re-encoded, to `public/_astro/` so the original hashed URLs still return the original bytes in both builds. The new scene-only plates have separate names. Regenerate the plates from these originals with ImageMagick and lossless WebP:

```sh
clear_margins() {
  magick "$1" \
    -region "${3}x446+0+0" -channel RGBA -evaluate set 0 +channel +region \
    -region "${4}x446+$((3400-$4))+0" -channel RGBA -evaluate set 0 +channel +region \
    -strip -define webp:lossless=true -define webp:method=6 -define webp:exact=true -quality 100 "$2"
}
clear_margins public/_astro/summits.DBrnOR9K.webp src/assets/summits-plate.webp 100 360
clear_margins public/_astro/woodland.KFNCQyDm.webp src/assets/woodland-plate.webp 180 450
```
