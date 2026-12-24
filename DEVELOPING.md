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

## Send

`Source/suite-bridge.js` and `Source/JagoSendHost.cs` are copies. Edit them in `Jago-Suite/Suite/shared` and run `node sync-bridge.cjs` there. `Source/suite-send.js` holds what the Workshop itself sends and receives. Check with `node Jago-Suite/Suite/Tests/send-routes.cjs workshop`.
