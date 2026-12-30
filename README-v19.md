# Gem Recut

An owner-private, buildless web app. Only dist is deployed. The earlier lab and its local casebook are accessible at classic.html. No tracking or off-device media analysis.

## Recorded studies

This build contains private crops from the seven-stone study in dist/collection.js. Keep it owner-only. Before any wider sharing replace that dataset with authorized samples and review all media. Images opened through Add stone stay local. The approximate weight for each built-in stone is an editable 0.3 ct. Material names are supplied labels.

The opening view is the recorded aquamarine. Use #inspect/amethyst for First look, #stone/amethyst for its matched comparison, #stone/opal for the recorded opal views, and #practice/amethyst for two simulations. The older #paths/amethyst link now goes to the photographed stone. Play moves just the ideal model in Photo + ideal. Next recorded view selects a new sample. In Models both cuts share a tilt. A starting point can be chosen to illustrate different ray exits. The gold marker is never a finding about a real defect.

First look summarizes recorded RGB, image limits and observations from unenhanced pixels. Only explicit report entries can supply findings on growth or treatment. Opals use a comparison of recorded views. Transparent faceting and optical fitting are disabled. USD is used for every price entry and export. Legacy cases are converted in memory on open with the fixed rates in dist/dollars.js.

Run node tests/reading.cjs for image screening limits and node tests/studio.cjs for the currency migration. The controls harness exercises the private photo tray, including fixed real frames through nine tilt steps.

## Workspace and Playbook

The short path is Inspect, then Notebook. Ideal cut, Compare, Track and Window test live under Inspect. Profiles, 3D scan and Facet angle share Measure. The 3D lab and Recut use the current stone. The quiz is in the footer.

Playbook opens the topic for the current workspace. Use #playbook for the first lesson or #playbook/window for a specific topic. Edit dist/lessons.js for the content and dist/playbook.js for shortcuts. dist/desk.js manages the workspaces and profile steps. Visiting Profiles must preserve the active model. Accepting a new side view replaces trial geometry.

## Matched light study

Open #paths/garnet for two practice stones paused at +5°. The right menu also accepts other transparent, faceted models in the tray. The two models use the same nominal width and camera. The critical angle is calculated separately for each material against air. The first event is measured from the observer into the stone. Follow light reverses that path for display, holding the tilt fixed. A second stone is a temporary comparison and does not replace the matched design in the notebook. Use #ideal/garnet to study the step cut alone against its matched reference.

Open #ideal or choose Ideal cut under Inspect. The original capture or an aligned sequence of recorded samples can be viewed beside a reference. Only the two modeled views share known camera angles. The reference keeps the material index, tint, nominal outline, aspect ratio, facet family, girdle and face-up scale fixed. A matched footprint can require additional material. This reference never changes the scan, recut candidate or pricing inputs.

dist/match.js tests the original and variations in crown height, table span and pavilion depth. Half of the ranking comes from mean upward paths, 30% from the weakest view and 20% from avoiding center leakage. These are instructional preferences. The finalists are compared again with denser grids. dist/twin.js projects the tracked face point, path and recorded crop. The moving renderer subdivides each convex entry polygon at successive intersections and uses average path length per region for tint. Concave hearts use the finite triangle tracer. Each session caches a single lighting setup across 25 views. Changing the light invalidates the cache.

Run node tests/ideal.cjs to check matching, spot registration, light changes and agreement with the standalone ray tracer across all families and outlines.

## Repeat studies

Inspect → Ideal cut → Models or Exit maps shows two rows for the same normalized point at 25 tilts from −12° to +12°. See difference pauses on a resolved change of exit surface, preferring top against bottom near face up. Paused text describes just that ray pair. The five-view design scores cover many points and do not use this selection.

Notebook → Save tray keeps the active stone, its companions, three pins per frame and each valid comparison in this browser. Continue studying reopens the most recently saved stone. Version 2 of the local IndexedDB database adds date and group indexes to the original store. Group changes are transactional. Changes in another tab require reopening the saved copy. Export the tray before clearing browser storage or switching devices.

The video scanner keeps at most 6 MiB of original pixel cutouts during selection. Uncached regions use the original video decoder. Render caches are ephemeral. Eight optical searches and two still comparisons can be reused across visits, while the 25 animated frames belong only to the active view and lighting setup.

Run node tests/study.cjs to check the 25 point samples, frame pins, input signatures, cache eviction and crop limits.

Run node tests/workspace.cjs to check navigation, local files, IDs and guide keys. Check a replay and tray round trip after any change to the notebook.

## Modules

- vision.js contains segmentation, internal focus and glare metrics, frame matching and patch masks.
- capture.js handles local decoding, sampling, native detail checks and guided profile fitting.
- optics.js implements the mesh, ray intersections, Snell refraction, exit statistics and volume constraints. worker.js runs rendering and search away from the interface when possible.
- bench.js handles the scene, labels, ray probe and frame selection. planner.js compares shapes at constant outline. journal.js implements IndexedDB and round-trip import.

## Regression checks

Run node tests/geometry.cjs for self-contained checks of all shapes and layouts, mesh orientation, containment, refraction and focus scoring. Use tests/fixtures.sh only in a temporary working directory with permission to process the two 1080×1440 reference photos and 512×910 video. Never check in images or computed crops. Run node tests/real.cjs with the fixture directory as its argument.

## Scope

The focus score is relative fine detail in the mask, not optical resolution. Color flags are pixel observations. The separate optical map projects a template under an assumed refractive index. No species, weight, cut grade or treatment is inferred. The convex recut solver constrains every proposed vertex against the original halfspaces with a common scale and free vertical translation. Hearts are concave and intentionally skip this solver. No polishing or defect allowance is included. Do not use layouts as cutting instructions.

## Facet study and video details

The Facets tab uses the nine dot centers on Facet-Card.pdf. The square spans 28 mm. Place a loose flat-table stone table down and keep the pose fixed relative to the card. Match corresponding visible surface junctions in two or three unmirrored tilted views. calibration.js fits a centered square-pixel pinhole camera from the planar homography and refines the pose and focal length by reprojection. The plane through three triangulated points gives a slope relative to the paper. Check the ordered markers before trusting the fit. The method does not model radial distortion, shallow depth of field, refraction or systematic placement error.

Run node tests/calibration.cjs for synthetic projection and rejection tests. The sensitivity band is the central 90% of valid perturbed results, with 72 attempted fits, nominal tap jitter of at least 1.8 analysis pixels, dot jitter of at least 0.4 pixels and principal point shifts around 0.3% of image span. The tool withholds results for unstable geometry. All thresholds are heuristic. No validated phone accuracy is claimed. The first-hit angle test assumes a perpendicular internal ray and air. Measured patches do not alter the full illustrative model. Kept triangles are separate in the OBJ export.

The video shortlist compares interior gradients at two scales and suppresses glared, soft or inconsistent alternatives. The local comparison in area.js uses the same normalized position with an orientation check, not persistent identification of a physical facet. Its 27-case comparison uses three depths, three table spans and three layouts. Their frequencies are not probabilities. The calibration images and Notebook records remain local to the browser. Do not add personal test fixtures to this repository.

## Motion, calibrated sweeps and recut trials

The inspection view accepts a saved motion PNG in addition to the original scanbooks. A replay PNG includes only the displayed frame crops, matching metadata, selection and template settings. The separate image-only export omits the replay data. Editing or re-encoding a replay PNG can strip its optional ancillary chunk. Use the original file.

- tracking.js fits outer silhouette support directions with bounded shifts, angle and scale adjustments. motion.js compares pale or dark coverage on a 52 × 52 grid, shows the matched region on the image, and excludes the selected reference from follow-up counts. The count requires at least 40% of readable cells in that area. Alignment sensitivity shifts that selection one grid cell in eight directions per frame. Side averages refer to the oriented image, and coverage may change with the reference, crop, focus, compression, lighting and angle. Consecutive frames do not provide independent trials.
- solid.js intersects projected silhouette cones with the half space above the metric card. sweep.js handles the capture, trace editor, repeated tip marks and OBJ export. The fit uses 24 support directions per camera to vary location, yaw, size, aspect, crown and pavilion. All three template families are checked over 16 pavilion depths. A close match does not prove the facet arrangement. Systematic scale, pose, tip correspondence and segmentation errors remain possible. Only loose stones with at least three distinct usable directions and constrained dimensions may transfer to Recut.
- decision.js ranks proposed recuts under changes to the starting layout and depth. Thresholds are illustrative. The five-view upward-exit fraction omits absorption, illumination field, Fresnel weights and the observer. It is not an estimate of perceived brightness or price. Photo comparisons use the same nominal width scale, with an idealized template and stylized studio illumination. The original video does not measure the hidden facets.

Run node tests/reconstruction.cjs for a known synthetic six-camera object, ambiguous outlines, rejection of bad tips, alignment and sensitivity, glare, the 27-design trial matrix and the PNG replay container. The real-data checks in tests/real.cjs require the temporary fixture directory as before. Never publish personal scanbooks or images with the test code.

From a recorded motion study, "Test this area in Recut" compares resolved perpendicular rays at the selected positions. At least 75% of positions and at least six rays must be paired. A point staying inside the same normalized outline does not imply the same piece of physical material survives cutting. The ranking only admits alternatives that pass for the selected baseline. The planning defaults require two percentage points of gain in average upward exits, at most two points lost in the weakest view and at most two points more central bottom exits, with 80% of modeled volume retained. A tracked selection adds a further two-point reduction in local bottom exits. If none qualifies, the convex model shows the original cut. All alternatives remain available for comparison.

## Detailed scans, evidence and economics

Inspect takes the crop from the source media after finding a candidate in a smaller preview. Shortlisted video crops can carry a lossless display composite. Four neighboring samples are screened for alignment, focus and overexposure. A local color and luminance check avoids blending across changing reflections. The original crop remains the source for measurements. Use Original, Clear and Compare to audit the display. A clear PNG is for viewing. Use a collection export to carry the study data.

The 3D studio renders different backings, a 25-view rocking sequence and a four-sample HD image. Partial splits retain only the transmitted branch after entry. Color and light are illustrations. Learn compares views at relative positions, offers a quiz and tests a controlled white-dark-white backing sequence. Simulated bottom exits and rays hitting the stripe are separate counts.

Identity and treatments stores user observations, a separate optional macro view, disclosure and report transcription. It performs no automated origin or treatment classification. A matched entry is a user assertion. Study exports may include these private fields.

Recut estimates start with a measured weight, scaled volume and density, or a labeled example. Broad rate and cost examples can be overridden. The calculator applies a 4% finishing allowance to a fitted volume ceiling, holds price per carat constant by default and shows the break-even rate. The uncalibrated estimate is a scenario. Mounted or opaque examples bypass the transparent recut comparison.

Run node tests/studio.cjs to check subpixel registration, rejection of aligned noise, display interpolation, illumination and exit accounting, repeat background observations and economics across materials and shapes.

## Find and verify controls

Each screen has a short instruction and a searchable Button guide. Its descriptions come from dist/help.js. Selecting a result opens the relevant section and focuses the control without activating it. Desktop users can also hover. Keep the control descriptions and Playbook steps in sync when changing labels or behavior.

Use #paths/amethyst for a face-up comparison of a simulated step-cut amethyst with its matched reference. Another ray samples a new point shared by both outlines, favoring a changed exit on the left and a difference between the two paths. The choice is deliberately illustrative. It does not estimate how often a particular outcome occurs. Reset spot returns to the original study point or to the example point for two stones.

Run node tests/controls.cjs from the repository root with jsdom, @napi-rs/canvas and fake-indexeddb available to Node. It builds an in-memory seven-stone example and exercises the workspace, including saved data, modal controls, measurement, comparison, recut scenarios, file contents and exports. It checks all buttons present at initialization outside the dynamic Playbook lists, with additional checks for generated controls. The test supports an optional path to a matching seven-stone study as its first argument. Use only local fixtures. Keep personal media and exports out of source control.

The browser harness substitutes a memory database, video readiness events, file selection, printing and download destinations. Physical iOS camera capture, codecs, printer and save dialogs still require device testing. Run node tests/paths.cjs for ray comparisons across the supported outlines.
