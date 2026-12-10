# WebGL glass on the homepage app tiles

The site itself needs no build step. Only rebuild when `entry.tsx` changes.

1. Copy `src/components/liquid-glass/` from https://github.com/bilalgursen/liquid-glass
   (commit bd3f621) to `tools/webgl-glass/liquid-glass/`, unmodified.
2. In an empty folder outside the repository: `npm i react@19 react-dom@19 esbuild`.
3. Build, with `NODE_PATH` pointing at that folder's `node_modules`:

       esbuild tools/webgl-glass/entry.tsx --bundle --minify --format=iife --jsx=automatic \
         --define:process.env.NODE_ENV='"production"' --legal-comments=eof \
         --banner:js='/*! Includes Liquid Glass (MIT), see webgl-glass.LICENSE.txt */' \
         --outfile=assets/webgl-glass.js

To switch the effect off, remove the two `webgl-glass` lines from `index.html`.
