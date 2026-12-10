#!/bin/sh
# Rebuilds assets/webgl-glass.js, assets/webgl-faq.js and assets/webgl-faq.css. See README.md.
set -e
cd "$(dirname "$0")"
for pair in entry:webgl-glass faq:webgl-faq; do
  npx esbuild "${pair%:*}.tsx" --bundle --minify --format=iife --jsx=automatic \
    --define:process.env.NODE_ENV='"production"' --legal-comments=eof \
    --banner:js='/*! Third-party licences: see webgl-glass.LICENSE.txt */' \
    --outfile="../../assets/${pair#*:}.js"
done
npx @tailwindcss/cli -i faq.css -o ../../assets/webgl-faq.css --minify
