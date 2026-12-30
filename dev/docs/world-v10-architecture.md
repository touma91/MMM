# がにさすタウン Ver.10.7 — World Engine Architecture

## Purpose

This document records the current Ver.10.7 world-engine boundaries before further extraction. It is a planning artifact; it does not change runtime behavior.

## Runtime loading order

1. `css/style.css`
2. `js/legacy/core.js` — save state, care loop, legacy UI and shared functions
3. `js/legacy/world-v9.js` — migration, plaza UI, building/expansion UI and legacy interaction hooks
4. `js/assets/world-v10-assets-1.js` through `world-v10-assets-7.js` — populate `window.GANISASU_ASSETS`
5. `js/world/geometry.js`, `js/world/navigation.js`, `js/world/data.js` — geometry, navigation and static world data
6. `js/world/ground-renderer.js`, `js/world/object-renderer.js`, `js/world/resident-renderer.js`, `js/world/resident-ai.js` — rendering and resident systems
7. `js/world-v10.js` — current V10 world engine

The V10 engine expects the shared game save as `window.s` (or lexical `s`) and preserves the existing localStorage key `uchino_minna_tchi_v01`.

## Current V10 sections

| Section | Current functions / data | Responsibility |
|---|---|---|
| World data module (`js/world/data.js`) | `WORLD_W`, `WORLD_H`, `CELL`, `sceneObjects`, `props`, `lots`, `buildingMeta`, `facilities` | Static map layout, object placements, buildable plots, facility definitions and building requirements |
| Runtime world state | `world`, `V10`, `builtFacilityList`, `allFacilities`, `getFacility` | Mutable save-backed state and facilities generated from player-built structures |
| Collision and grid construction | `colliders`, `isBlocked`, `buildGrid`, `syncBuiltStructures` | Collision geometry, walkability grid and grid refresh |
| Geometry module (`js/world/geometry.js`) | `pointInPoly`, `distToSegment`, `inRect`, `pointBlockedByShape` | Pure geometry primitives shared by collision checks |
| Navigation module (`js/world/navigation.js`) | `nearestFreeCell`, `cellId`, `findPath`, `MinHeap` | Grid lookup and A* pathfinding; receives grid/resident access through explicit injected dependencies |
| Ground renderer (`js/world/ground-renderer.js`) | `createStonePaverPattern`, `drawStonePath`, `drawPavedLanding`, `traceCentralCourt`, `traceCarouselCourt`, `drawRoadNetwork`, `drawBoundary`, `createGroundLayers` | Procedural terrain, paved paths, roads and boundary layers |
| Object renderer (`js/world/object-renderer.js`) | `drawLot`, `drawBuilt` | Drawing buildable plots and constructed facilities; receives images, world state, building metadata and deterministic seed through its factory |
| World object construction | `makeObjectList`, `buildObjectList`, `seeded` | Assemble scene objects, buildable plots and constructed facilities; retain deterministic seed helper in V10 |
| Resident system (`js/world/resident-ai.js`) | `ensureResident`, `traitValue`, `activityWeight`, `chooseFacility`, `findSlot`, `reconcileReservations`, `planMove`, `startVisit`, `updateQueues`, `completeVisit`, `roomAnchor`, `roomPhaseAdvance`, `moveResident`, `needsTick`, `updateSocial`, `updateWorld`, `getRoomPosition` | Resident initialization, needs, social behavior, path-following, facility reservations/queues, visit lifecycle and cafe/onsen activity phases. Dependencies are injected through a factory. |
| Resident renderer (`js/world/resident-renderer.js`) | `cloneForPose`, `drawSpriteResident`, `drawLabel`, `drawBubble` | Resident sprite poses, activity-specific presentation, name labels and speech bubbles; dependencies are injected through a factory |
| Plaza renderer | `drawGround`, `drawObject`, `drawBenchPart`, `drawObjectBand`, `drawDayNight`, `isResidentOccludedByBuilding`, `drawPlaza`, `drawDebug` | Layered canvas rendering, world/resident depth sorting, building occlusion and debug overlays |
| Interior renderer and interactions | `openInterior`, `drawBathing`, `getRoomPosition`, `drawInterior`, `openBuilding`, `closeInterior`, `tapWorld` | Cafe/onsen interior scenes, occupancy presentation and world taps |
| Persistence and runtime integration | `saveV10`, `tick`, `start`, global bridge functions and `Promise.all(imagePromises)` startup | Save migration, animation loop, asset readiness and compatibility with V9 UI |

## Existing public bridge

The engine currently exposes compatibility hooks on `window`, including:

- `V10`, `V10Debug`
- `v10OpenBuilding`, `v10CloseInterior`, `drawInterior`
- `openBuilding`, `closeInterior`, `v10TapWorld`
- `v10BuildGrid`, `v10FindPath`
- `updateWorldResidents`, `drawPlazaWorld`, `renderPlaza`
- `startPlazaCanvas`, `stopPlazaCanvas`, `save`

These names are compatibility-sensitive. Preserve them until all callers in V9 and the HTML UI have been mapped and tested.

## Recommended extraction order

1. **Completed: pure geometry helpers** — `js/world/geometry.js` contains collision predicates and shape-distance helpers.
2. **Completed: navigation** — `js/world/navigation.js` owns free-cell lookup and A* pathfinding. Its factory receives grid, resident and rebuild access explicitly; V10 retains the existing call sites through local adapters.
3. **Completed: static world data** — `js/world/data.js` owns dimensions, scene objects, props, buildable plots, building requirements and facility definitions. Mutable save-backed state and facilities generated from player-built structures remain in the V10 runtime.
4. **Completed: resident system extraction** — `js/world/resident-ai.js` owns resident initialization, needs, social behavior, path-following, facility selection/reservations/queues, visit lifecycle and room activity phases. Its runtime dependencies are supplied through a factory; V10 keeps stable local bindings for existing call sites.
5. **Completed: ground and object rendering** — ground layers and buildable/building drawing are separated; V10 retains scene composition and depth sorting.
6. **Completed: resident sprite rendering** — `js/world/resident-renderer.js` owns outdoor resident sprites, pose adaptation, labels and speech bubbles; V10 retains depth ordering and building occlusion.
7. **Next: interior rendering** — consider extracting cafe/onsen room drawing while retaining shared room state and render context.
8. **Finally: runtime facade** — keep the existing `window.*` bridge stable and make it delegate to the extracted modules.

## Safety constraints

- Do not change the localStorage key or saved-data schema during extraction.
- Do not rename or remove existing `window.*` bridge functions without mapping every caller.
- Preserve script load order and wait for all image promises before the first render.
- Keep the legacy V9 UI and V10 engine integration working.
- Extract one bounded area at a time; compare behavior and run the mobile smoke checks after each change.
- Do not merge the development branch into `main` until the full smoke checklist passes.

## Manual smoke checklist

- Fresh load: care screen renders and no JavaScript error appears.
- Reload: name, growth state, inventory and plaza residents persist.
- Plaza: map, buildings, resident sprites and labels render.
- Simulation: residents move without walking through solid obstacles.
- Facilities: cafe and onsen entry, queueing, room phases and exit work.
- Navigation: zoom/pan and tap interactions remain usable on iPhone.
- Persistence: a save made after a visit survives reload.


## Development philosophy: maintainability before lightweighting

The primary engineering objective is efficient future development and safe iteration, not minimizing file size, asset size, draw calls or runtime cost at any expense.

Priority order:

1. **Maintainability** — each feature has a clear home, readable boundaries and documented dependencies.
2. **Extensibility** — adding residents, facilities, activities, events and visual assets should not require risky edits across unrelated systems.
3. **Reliability** — preserve current behavior, save compatibility and mobile interaction; validate each change.
4. **Visual and gameplay quality** — preserve or improve image quality, animation, scene density, layering and resident behavior.
5. **Performance optimization** — optimize only when a measured issue exists, and never trade away visual/gameplay quality without an explicit decision.

Do not downscale or remove image assets, reduce scene density, simplify animation, reduce rendering quality, or remove visual effects merely to make the project smaller or faster. Prefer clear module boundaries, explicit interfaces, small focused changes, tests and documentation. A larger but understandable implementation is preferable to compressed or overly abstract code that is hard to modify.

When performance work is needed, profile first, identify the actual bottleneck, and choose a targeted change that preserves output quality. Record any unavoidable trade-off and obtain approval before accepting a visible quality regression.

## Module design rules

- Split by responsibility and change reason, not arbitrary line count.
- Keep shared state and public interfaces explicit; avoid hidden cross-module globals where practical.
- Keep the current global bridge and save schema stable during the refactor.
- Avoid premature abstraction: extract a module when it has a coherent responsibility and a manageable dependency surface.
- Add or update focused tests/checklists for each extracted module.
- Make one logically bounded change per commit so regressions can be located and reverted easily.


### Resident system interface

The resident module is loaded after world data and navigation, before the V10 runtime. V10 creates it with explicit dependencies for save state, world state, time/clamping helpers, facility lookups, navigation, collision checks and persistence. The returned API preserves the existing V10 integration points: `ensureResident`, `reconcileReservations`, `planMove`, `roomAnchor`, `roomPhaseAdvance`, `updateWorld` and `getRoomPosition`. This keeps rendering and debug tools working while the resident behavior implementation lives in its own module.


### Ground rendering module

- `js/world/ground-renderer.js` owns deterministic ground-layer generation: grass texture and turf detail, paved paths and forecourts, and the perimeter boundary.
- `js/world-v10.js` supplies world dimensions, loaded image assets, and the deterministic seed function, then uses the module's `createGroundLayers()` result for the plaza canvases.


### Object rendering module

- `js/world/object-renderer.js` owns drawing for buildable lots and constructed facilities (`drawLot` and `drawBuilt`).
- `js/world-v10.js` continues to own ordinary scene-object sprite drawing (`drawObject`), depth-band rendering (`drawObjectBand`), world-object list construction, depth sorting, resident occlusion decisions, and the special split rendering of benches. These responsibilities stay together because they coordinate resident/object overlap behavior.


### Resident rendering module

- `js/world/resident-renderer.js` owns outdoor resident pose adaptation, sprite drawing, name labels and speech bubbles.
- V10 injects facility lookup, time, coordinate clamping and world dimensions. The plaza renderer retains resident/object depth sorting and building occlusion because those depend on the complete world-object list.
- Interior-specific cafe/onsen character poses remain with the interior renderer for now; they share room-phase positioning and are a separate extraction target.
