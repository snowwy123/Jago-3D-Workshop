# Developing 3D Workshop

Run `node build.mjs` for the browser page, or `Build.ps1` for the page and the Windows app. Unit tests: `npm test`.

## Interface (0.14)

`Source/index.html` holds the bar, rail, object list, canvas and menus. The app and its modules create their own controls; `Source/shell.js` runs last and places them in the rail, the Object, Light and Camera desks, or a menu. It also sorts object settings into Shape, Finish, Place and Motion, and handles Find. A new heading in the object settings appears under Shape until `PARTS` in `shell.js` says otherwise.

Dragging a number uses `JagoWorkshop.live`: each step is tried on the set as it was, and letting go commits once. Add a field's id to `LIVE` only if its `onchange` works through `commit`.

`Source/style.css` holds this studio's colours and layout. `Source/Look` is a copy of the look shared by every studio. Edit it in `Jago-Suite/Suite/Look` and run `sync.cjs` there.

Browser checks need Playwright and Edge: set `PLAYWRIGHT_PATH`, then run `node Tests/shell-browser.cjs` after interface changes, and the other files in `Tests` for each feature. `Tests/reach.cjs` opens the menu or desk that holds a control.

## Making tools (0.17)

- `forms.js`: the extra solids (one object type, `form`). `outlines.js`: cut-out silhouettes. `finishes.js`: surfaces. Add an entry to the list in the file and it appears in the picture grid.
- Turned forms take `profileSmooth` (a rounded profile between points); new ones have it, saved ones keep their straight segments.
- `reshape.js`: twist, taper, bend, bulge, ripple and rough edges, stored as flat `warp…` settings so any object can use them, and `balloon`, which puffs an outline up. Both must return a closed solid; `Tests/making.test.mjs` checks that.
- `typeface.js` reads TrueType files. Built-in lettering faces are in `Source/Type`; run `node Source/make-typefaces.mjs` after changing them. A person's own font is stored in their project.
- Pictures in the grids and the Studies menu come from `pictures.json`. After changing a form, outline, finish or study: `node build.mjs`, `node Source/make-pictures.cjs`, `node build.mjs`.
- A new object goes to the nearest clear floor (`clearSpot`) and the view steps back only if needed (`keepInView`).

## Moulding, drawn lines and the wall check (0.22)

- `mould.js` turns one or more solids into a distance field, reworks it and meshes it again in the print worker. Add a tool to `mouldTools` and handle its key in `mouldSolid`; the menu, the settings and the picture follow. The result is an ordinary `solid` whose `solidRecipe.mould` keeps the settings, with the originals hidden behind it.
- `sweep.js` is the `sweep` object: a drawn `path` with an outline carried along it. Every outline and end must stay a closed solid; `Tests/sweep.test.mjs` checks them all.
- `wall-check.js` measures the wall behind each triangle of the prepared solid and marks overhangs.
- `node Source/make-pictures.cjs mould` (or `solid`, `finish`, `outline`, `study`) redoes only those pictures.

## Send

`Source/suite-bridge.js` and `Source/JagoSendHost.cs` are copies. Edit them in `Jago-Suite/Suite/shared` and run `node sync-bridge.cjs` there. `Source/suite-send.js` holds what the Workshop itself sends and receives. Check with `node Jago-Suite/Suite/Tests/send-routes.cjs workshop`.

## Land worn by rain (0.25)

`land-maker.js` shapes the ground, `land-carve.js` rains on it (a copy of the one in Pulse and World), and `reliefMesh` closes it into a solid that goes in through the STL importer. Check: Tests/land.cjs.

## Files for other programs (0.27)

- `clip-export.js`: exact MP4 with the Mediabunny copy in `Dependencies`, and USDZ. `realSize` gives plain meshes in metres.
- `bake-surfaces.js`: finishes and patterns only exist in shaders, so GLB, USDZ and OBJ get them unwrapped and painted into one 2048 picture. A new finish with its own colour code must be added to `DRAWN`. Dents of hammered metal are light only and are not carried over.
- `flat-cuts.js`: slices for cutters, and `svgToDXF`, which reads any group whose id starts with cut or score.
- `pegs.js`: runs in the print worker. The two halves are ordinary `solid` objects that share `sources`; `role` tells them apart.
- GLB is in metres since 0.27. Check everything with `Tests/outside-exports.cjs`.

## In a Workscape tab (0.26)

**Source/WorkspaceClient.cs** places the window in a tab and carries out Workscape's commands; it matches Pulse's copy apart from `surface`, which brings a Material surface into an empty set. **Source/session.js** is the page's side: read the set, put one back, say whether it has changed, rest behind another tab. A recording keeps going when its tab is hidden, and the workspace cannot be saved until it stops. Workscape opens copies older than 0.26 in their own window.

## Foam (0.28)

`shared-environment.cjs` is a copy of Pulse's `Source/Web/shared-environment.js`; both record their hash in `shared-environment-sha256.json`. `ocean.foamLook` picks the foam: `water` is the current one, and sets without the field keep the speckled foam they were made with. Foam around objects comes from `water-stage.js`.
