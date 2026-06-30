# Store listing assets

Generated from `assets/icon/icon-master.svg` — do not edit the PNGs directly.
Regenerate everything with:

```bash
node scripts/generate-icons.js
```

## appstore/
- `appstore-icon-1024.png` — 1024×1024, opaque (no alpha channel, App Store
  requirement), square with no baked corners (Apple applies the mask).
  Upload in App Store Connect under App Information → App Icon, or let
  Xcode pick it up from `ios/NaviFile/Images.xcassets/AppIcon.appiconset`.

## playstore/
- `playstore-icon-512.png` — 512×512 hi-res icon for the Play Console
  listing. Full-square artwork; Play applies its own rounding.
- `playstore-feature-graphic-1024x500.png` — 1024×500 feature graphic
  (required for the store listing page).
