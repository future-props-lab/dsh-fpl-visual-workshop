# Acceptance — 2026-11-27

Version: connector 0.1.0, macOS, Node 24.22.1, Harness 0.2.2-rc.1.

Passed:

- Clean dependency installation, TypeScript checking, connector build, and tarball packing.
- Connector integration tests: project binding, separate sessions, durable recovery, preview projection, output selection, revision conflict, duplicate registration, loopback restriction and credential file permissions.
- Real Visual Workshop gateway tests: uploaded image becomes an owned node output; plugin-authenticated preview returns a 1024×512 raster; a second account, nonexistent output and invalid credential are rejected. Existing editor conflict tests also pass.
- The packed plugin loaded into an isolated Harness 0.2.2-rc.1 profile. Calls executed through the real Harness native tool pipeline against a real isolated workshop with embedded Core. A deterministic image provider produced bytes, the workshop persisted the generation and node output, Harness saved a 1024×658 JPEG attachment, and selection updated `final_output_id` and canvas revision.

The isolated Harness profile supplies a minimal `dshCore` application-registry fixture; the workshop uses its real embedded Core task/resource runtime. This does not validate the separately installed Core DSH application's dashboard registration. Paid model calls were not made. Browser verification passed: in the tool result’s Trajectory detail, the JPEG thumbnail opens in the built-in image viewer. Reloading the browser and reopening the same persisted result still displays the image. See [the captured viewer](../../docs/harness-preview.png). The default Chat generic card prints the image reference; v0.1 uses the existing Trajectory viewer rather than a custom inline gallery.

Provider preview implementation: Visual Workshop `4dc27f4`. The browser evidence uses only an isolated synthetic image and fixture project.

## Desktop installation — 0.1.1

The actual desktop application runs Harness 0.2.2-rc.5. Its installer correctly rejected 0.1.0's rc.1-only engine range, without a version exemption. An isolated rc.5 runtime then registered all 15 tools and successfully read the already running workshop through its real native tool pipeline. Connector tests now also cover private connection-locator loading and operation without the optional Core application-directory plugin. The provider's connect-agent CLI exports an owner-only credential without reinitializing state; its test checks unchanged owner identity and no token in console output.

The normal desktop plugin manager installed and enabled 0.1.1 and its component displayed Running. A verified private locator connects it to the existing workshop; no profile YAML was edited by hand. No generation or project mutation was performed during desktop installation.

## Media output — 0.2.0

Provider tests: real image and synthetic MP4 uploads, image preview, video poster, full content, byte-range 206/416 and cross-account denial passed (3 pytest tests). Connector typecheck and unit tests cover automatic previews, four-candidate projection, authenticated media grants, Range forwarding and the real toolCallId contract.

An isolated Harness 0.2.2-rc.5 loaded the packed connector and invoked native tools against a real isolated workshop. The main Chat showed durable image and video-poster attachments. Official image lightbox opened. A three-second synthetic H.264 MP4 reached readyState 4, played with paused=false, and its native seek control moved currentTime to 1.532 seconds. Reloading restored both cards and renewed the video URL. Cards remain visible while process/tool activity is collapsed (groupTree turn). No paid generation was used.

Read-only verification of the already running desktop workshop at 19660 returned an existing video's JPEG poster (20618 bytes), and Range bytes=0-31 returned 206 with 32 bytes. Normal desktop plugin management upgraded 0.1.1 to 0.2.0 and reported its component Running.

Not yet covered: restart of the full desktop application, automated theme/viewport matrix, and a real paid generation completion. Browser codec support still applies.

### Desktop confirmation — 0.2.1

The normal desktop plugin manager installed and enabled 0.2.1. In the user's existing session a read-only preview of an existing five-second video produced the inline JPEG poster and native video controls. Clicking Play changed the control to Pause and playback reached 0:05. Additional existing shot previews also produced playable cards. The agent run was stopped after display verification; no canvas edit or generation was requested or observed. Real user media is deliberately excluded from repository screenshots. Final checks: 6 connector tests, TypeScript checking, 4 provider/connection tests and resource validation (55 resources, zero errors).

## Editable approvals — 0.3.0, 2026-11-27

TypeScript checking and 19 tests pass. The added Host tests cover mandatory gating, user-edited parameters, rejection, cancellation, unload, session/project/credential/origin checks, duplicate submissions, revision changes requiring reconfirmation, and future node variants from a synced contract. Five React/JSDOM tests exercise the actual form controls, rejection, edited-value submission, conflict resubmission, rendering a new node kind, and preserving operation IDs during type changes. Existing media tests continue to pass.

The packed plugin was loaded into an isolated Harness 0.2.2-rc.5 profile. Its real native tool pipeline emitted durable approval start/update events and resumed after a decision through the real transport-independent Connection handler. Rejecting produced zero synthetic provider writes; approving produced exactly one write with the edited title. The fixture was an in-memory synthetic provider, not the real workshop; no paid model or real project mutation was involved. The run started no DSH web server. Reproduction driver: `tests/harness-approvals.mjs`; it expects `VISUAL_PACKED_CONNECTOR`, `VISUAL_APPROVAL_FIXTURE`, and `VISUAL_REPORT` inside an isolated `DSH_HOME` profile with the native tool executor and Connection service.

Not yet verified: desktop card rendering, normal desktop plugin-manager upgrade, viewport/theme matrix, and mutation approval against a real provider. Desktop computer-control attachment failed twice with `unknown or expired node_repl continuation`. The user's installed 0.2.1 plugin was not upgraded in this task. `.agent-workbench/verification/design-qa.md` records visual acceptance as blocked; the generated design reference is not implementation evidence.

## Media layout correction — 0.3.1

A user-supplied desktop screenshot exposed a video being rendered twice inside one output card: its attachment thumbnail followed by a full-width player. The client now routes video exclusively to one native player and uses the durable attachment URL as that player's poster. Images continue to use the official gallery. The media card is capped at 640 CSS pixels; the video stage at 560 CSS pixels wide and the smaller of 320 CSS pixels or 45vh high, with contained media. Retry appears only on failure. Outdated ticket requests are aborted and late responses cannot replace the current output.

TypeScript checking and all 23 tests pass, including four new React/JSDOM media regressions: single-player/poster rendering, mixed image/video routing, retry, and output changes with late responses. The 0.3.1 tarball also passed the isolated real Harness approval driver. These verify behavior and packaging, not browser layout or real video playback after this change.

Read-only inspection found the desktop profile still referencing the 0.2.1 tarball. The official `dsh plugin --profile desktop add <0.3.1 tarball>` command refused the upgrade with `profile "desktop" is managed exclusively by the Electron application`. No manual profile edits were made. Installation through the desktop plugin page and a post-fix screenshot remain outstanding.

### Native desktop follow-up — 0.3.1, 2026-11-27 21:30 Asia/Shanghai

The user explicitly authorized the upgrade through the existing DSH plugin page. The normal installer accepted `.local/approvals/dsh-plugin-fpl-dsh-fpl-visual-workshop-0.3.1.tgz`; the detail page showed version 0.3.1 and one running component. No profile files were manually changed. A normal DSH quit/reopen resolved a stale desktop rendering condition; the workshop service was not restarted.

Native screenshots and accessibility controls were inspected through CUA in the existing conversation. Both a historical five-second video and a newly requested preview played to 0:05. Each card showed one bounded player with native controls, a candidate label, workshop link and collapsed media details; the duplicate poster/oversized-player defect was not reproduced. User-media screenshots remain in the conversation tool evidence, not the repository.

A real `fpl_visual_edit_canvas` call proposed a synthetic text node but remained pending at the approval gate. Editing its name updated the impact summary. Switching text to image adapted the fields while retaining the edited name and coordinates. Rejecting showed “已拒绝” with disabled controls and returned “你已拒绝，未执行操作”. A subsequent fresh read confirmed revision 365, 18 nodes and no `node-approval-ui-check-1`. No workshop mutation or generation was approved.

Approval functional checks passed for this edit/type-switch/reject path, but visual acceptance remains open: redundant nested headings and optional-field sections make a minimal card taller than the visible conversation area; rejecting also restores the original proposal fields instead of retaining the locally edited values. See `.agent-workbench/verification/design-qa.md`. Real desktop approve/write, narrow/light-theme states and image lightbox were not exercised in this follow-up.


## 2026-12-02 — dsh-fpl 0.4.0 rename

The local repository path is now `dsh-fpl`, and the package identity is `@dsh-plugin-fpl/dsh-fpl`. Package, Cordis patch and browser module-loader identities were checked against the extracted tarball. Existing visual tool names, application ID, approval/media events and connection storage remain unchanged. The remote repository still uses its previous name.

Passed: `pnpm typecheck`, all 23 tests in `pnpm test`, tarball packing, and the packed-plugin native Harness 0.2.2-rc.5 approval acceptance (`tests/harness-approvals.mjs`). The isolated synthetic provider received zero writes after rejection and exactly one write with the edited title after approval. Evidence is in `.local/rename/`; no paid model or real project was used. Workspace structure validation also passed.

Not covered: installation into the daily desktop profile, automatic replacement of the former package, app discovery, universal sidebar UI, shared configuration or cross-workshop execution. Those UI and orchestration capabilities remain design work. No npm publication or GitHub rename was performed.

## 2026-12-02 — linked desktop development and panel

Added the FPL sidebar entry, collaboration/workshops/settings panel, embedded native Conversation content and Composer, authenticated project/model reads, revision-checked connector preferences, and a native tool for reading those preferences. A polling build watcher publishes complete successful outputs and preserves unchanged artifact timestamps. The installed Desktop's public management API linked both the plugin and the local development HMR patch; the previous connector remains disabled. The existing private connection locator was repaired after the repository move, and authenticated project reads succeeded.

Passed: TypeScript, all 25 tests, actual packed-plugin approval acceptance in isolated rc.5 Harness, and workspace structure check. Native Desktop accessibility inspection confirmed the standalone entry, all three tabs, native composer/model picker, real project list and settings controls. Subsequent source changes appeared in the running panel. The visual shell now follows the reference broker's DSH color tokens, 52px header row, centered segmented navigation, type scale and line icons. Native screenshots returned stale frames, so pixel-level visual acceptance remains unverified.

Remaining scope: generic installed-app discovery, application-side shared preferences and text-model selection, paired before/after media UI, and cross-workshop execution are not implemented. Preferences currently belong to this connector; its image/video choices are read from the workshop's live public catalog. No paid generation or production project mutation was submitted during Desktop verification. The existing mutation approval and media tool workflows remain covered by tests.


## 2026-12-02 — compact layout and custom model picker

Normalized the sidebar icon to a fixed 16px box and shared line weight, reduced project rows to 52px, translated project types, added project search, and constrained the settings form width. Replaced panel native selects with a styled searchable listbox supporting selected marks, arrow keys, Enter, Escape, Tab and outside dismissal. Type checking and the existing 25 tests passed; a new focused picker interaction test also passed. The real frontend components were rendered with explicit sample data in a local browser, where both the expanded picker and compact project list were inspected. Native app interaction returned noWindowsAvailable / invalidUIElement during this round, so these visual checks were component previews rather than a new native desktop acceptance.

## 2026-12-02 — horizontal object references

FPL collaboration now projects native workshop quotes into a single horizontal rail above the native text editor. Titles truncate with full text on hover; removal delegates to the original quote control. Native quotes remain the only draft/serialization source and are restored visually when the rail unmounts. Other conversations and unknown quote markup keep their original presentation.

The 4px scroll thumb is absolutely overlaid on the rail, present only with actual horizontal overflow, and visible on hover, keyboard focus or active scrolling. ResizeObserver updates overflow after width/content changes. Trackpad scrolling, vertical-wheel translation at scrollable positions, keyboard and thumb dragging are supported. No scrollbar row is reserved.

Passed: typecheck, all 31 tests, and actual packed-plugin isolated Harness acceptance (rejection made zero writes; approval made one edited synthetic write). The browser preview used the real component with explicit sample data: 990px viewport / 1528px scroll width, thumb opacity 0 at rest, absolute positioning, scrollLeft 538 after End, and composer height unchanged at 220px. Removing references down to three removed the scrollbar and preserved the message text and height. Native Desktop accessibility inspection confirmed the new reference rail, both pre-existing quotes, individual remove buttons, and the separate native text field after refreshing the official development link. Native screenshot/AX refresh was inconsistent, so detailed pixel and pointer-scroll acceptance used the component browser preview, not a reliable fresh desktop screenshot. No real generation or project write was performed.

Compatibility limit: rc.5 exposes quote insertion but not a public external quote-render/removal slot. The presentation adapter uses the distributed composer's semantic DOM markers (`data-composer-quote`, `data-quote-preview-text`, native remove button); it does not read Lexical internals, rewrite stored drafts or move editor nodes. If the expected markup is absent, the original quote remains visible. This adapter must be rechecked when upgrading DSH.

## 2026-12-02 — panel window drag region

The FPL header reserved the macOS titlebar clearance but omitted DSH's `data-window-drag` ownership marker. With the sidebar collapsed, the custom panel therefore supplied no window drag row. The shared header now declares that marker; its segmented navigation declares `data-window-drag-exclude` so the whole control cluster remains interactive. This applies to all three FPL tabs and uses the installed Harness window-region contract.

Passed: `pnpm typecheck`, all 31 tests in `pnpm test`, and the newly packed plugin's real isolated rc.5 Harness approval acceptance (zero writes after rejection, one edited synthetic write after approval). The tests required an unsandboxed run for their loopback fixtures; sandboxed runs crashed in Node's native callback scope. Evidence: `.local/window-drag/report.json`. The built client contains both window-region markers. Native AX and screenshots were readable, but pointer actions returned `noWindowsAvailable`, so actual window movement and post-fix navigation clicks remain unverified.

## Selected-object thumbnails (2026-12-02)

The reference rail reads expanded references from the public session `useInput` draft selector, including restored quotes, and resolves exact object IDs through an owner-only preview proxy. The provider's additive node-preview endpoint mirrors saved canvas media: current image/video, then image/video generation references. Text, missing media, offline reads and image decoding failures retain the type icon. Previews use bounded JPEG responses and local object URLs that are revoked on removal/session teardown; no provider tokens or arbitrary media URLs enter the composer. The 38px preview retains the 54px single-row card and overlay scrollbar.

Validated: 33 connector tests, TypeScript checking, 4 provider preview tests (including cross-owner denial), and browser rendering of six 38px sample thumbnails in the actual component. Real authenticated image-output read returned a valid JPEG. The actual packed-plugin isolated Harness acceptance passed. After an idle-checked backend reload that retained the desktop window, the selected video node with no output returned its real reference-image JPEG (97,024 bytes). Desktop development link refreshed. Native AX/screenshots were inconsistent and did not establish a final loaded-thumbnail screenshot; browser component evidence and real authenticated provider reads are separate checks, not a claim of native visual acceptance.
