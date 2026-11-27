# Acceptance — 2026-11-27

Version: connector 0.1.0, macOS, Node 24.22.1, Harness 0.2.2-rc.1.

Passed:

- Clean dependency installation, TypeScript checking, connector build, and tarball packing.
- Connector integration tests: project binding, separate sessions, durable recovery, preview projection, output selection, revision conflict, duplicate registration, loopback restriction and credential file permissions.
- Real Visual Workshop gateway tests: uploaded image becomes an owned node output; plugin-authenticated preview returns a 1024×512 raster; a second account, nonexistent output and invalid credential are rejected. Existing editor conflict tests also pass.
- The packed plugin loaded into an isolated Harness 0.2.2-rc.1 profile. Calls executed through the real Harness native tool pipeline against a real isolated workshop with embedded Core. A deterministic image provider produced bytes, the workshop persisted the generation and node output, Harness saved a 1024×658 JPEG attachment, and selection updated `final_output_id` and canvas revision.

The isolated Harness profile supplies a minimal `dshCore` application-registry fixture; the workshop uses its real embedded Core task/resource runtime. This does not validate the separately installed Core DSH application's dashboard registration. Paid model calls were not made. Browser verification passed: in the tool result’s Trajectory detail, the JPEG thumbnail opens in the built-in image viewer. Reloading the browser and reopening the same persisted result still displays the image. See [the captured viewer](harness-preview.png). The default Chat generic card prints the image reference; v0.1 uses the existing Trajectory viewer rather than a custom inline gallery.

Provider preview implementation: Visual Workshop `4dc27f4`. The browser evidence uses only an isolated synthetic image and fixture project.
