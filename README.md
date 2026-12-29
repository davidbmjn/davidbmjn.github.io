# davidbmjn.github.io

Personal website of David Baumjohann, live at https://davidbmjn.github.io/. Plain HTML and CSS, published by GitHub Pages on every push to `main`.

The lily in `img/lily.svg` and `img/pattern.svg` is traced from a hand-made print. The fonts Libre Caslon Display and Familjen Grotesk are included under the SIL Open Font License (`fonts/OFL-*.txt`).

`tools/lilies.py` draws the row of lilies on the home page, `tools/charts.py` draws the charts in `fed-challenge.html`. Both write plain SVG.

`archive/` keeps a pattern that is not in use at the moment: the lily mark growing until it merges into solid blue.

`travel.html` holds two private pages, a travel map and an art collection. Its content in `private/` is encrypted in the browser (AES-256-GCM, key from the password with PBKDF2). Source: `tools/travel/`, bundled with `tools/travel/build.sh` into `js/` together with d3-geo and topojson-client (ISC licence). Map data: Natural Earth via world-atlas. Place names: GeoNames, CC BY 4.0.
