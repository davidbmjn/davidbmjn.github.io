#!/bin/sh
# Bundles the private pages. The file names contain a hash of the content, so a
# browser can never combine a new page with an old script from its cache.
# Needs: npm i esbuild d3-geo topojson-client (run from the folder with node_modules)
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
npx esbuild "$ROOT/tools/travel/main.js" --bundle --minify --format=esm --target=es2022 --outfile=/tmp/travel.js --alias:d3-geo=./node_modules/d3-geo --alias:topojson-client=./node_modules/topojson-client --log-level=warning
J=$(sha256sum /tmp/travel.js | cut -c1-8); C=$(sha256sum "$ROOT/tools/travel/travel.css" | cut -c1-8)
cp /tmp/travel.js "$ROOT/js/travel-$J.js"; cp "$ROOT/tools/travel/travel.css" "$ROOT/js/travel-$C.css"
sed -i -E "s#js/travel[^\"]*\.js#js/travel-$J.js#; s#(js/)?travel[^\"/]*\.css#js/travel-$C.css#" "$ROOT/travel.html"
# keep the files of the last three builds for pages that are still open
ls -t "$ROOT"/js/travel-*.js | tail -n +4 | xargs -r rm; ls -t "$ROOT"/js/travel-*.css | tail -n +4 | xargs -r rm
grep -o 'js/travel[^"]*' "$ROOT/travel.html"
