# Paralax Bento Site — Rearrangeable Edition

A static one-page implementation of the cosmic bento-grid mockup with persistent drag-and-drop card ordering.

![Paralax desktop preview with chrome lettering, a dark starfield, and six illustrated cards](preview.png)

The demo uses sample destinations and business metrics. The Apple Music card links out and its player controls are decorative.

## Run locally

Open `index.html` directly, or serve the folder:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Rearrange the blocks

1. Select **Arrange** in the header.
2. Drag any block into a new position. On a keyboard, focus a block and use the arrow keys.
3. Select **Done** when finished.

The chosen order is saved in the browser with `localStorage`, so it remains after refresh. Select **Reset** while arranging to restore the original composition.

## Customize links

Edit the `href` values in `index.html` for Company, Personal Site, Instagram / Threads, Pinterest, Apple Music, and the contact email.

## Notes

- No framework or build step is required.
- The animated starfield, pointer parallax, and reorder logic are in `script.js`.
- Card layout and responsive styling are in `styles.css`.
- Stylized heading PNGs were derived from the approved visual mockup to preserve its metallic wordmark treatment.
