# WebGL glass

Used on the homepage (app tiles, Saluun, Other projects), the contact page tiles and the Saluun FAQ (all languages).
The site itself needs no build step. Only rebuild when a file in this folder changes.

1. Copy `src/components/liquid-glass/` from https://github.com/bilalgursen/liquid-glass
   (commit bd3f621) to `tools/webgl-glass/liquid-glass/`, unmodified. It is not committed.
2. In `tools/webgl-glass/`:
   `npm i --no-save react@19 react-dom@19 @ui-sdk/core@0.1.0-beta.13 @ui-sdk/react@0.1.0-beta.13 esbuild tailwindcss@4 @tailwindcss/cli@4`
3. `./build.sh`, then raise the `?v=` numbers in the pages.

To switch an effect off, remove the `webgl-` lines from the page.
