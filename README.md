# DSH FPL Visual Workshop

An experimental DeepSeek Harness connector for a running local Visual Workshop. It binds a conversation to a project, calls the workshop's public editing and generation APIs, displays candidate images as durable Harness attachments, and selects an output on the workshop canvas.

## Requirements

- macOS, Node.js 22+, DeepSeek Harness **0.2.2-rc.1**.
- FPL Core's DSH plugin **0.5.0**, installed separately and providing `dshCore`. This package does not download or start Core.
- A running Visual Workshop containing the agent output-preview endpoint described in [the provider contract](docs/provider-preview.md). Use Visual Workshop commit `4dc27f4` or later; unmodified 0.3.0 does not include that endpoint.
- The existing workshop account and private `plugin.json` credential. No account or token is included in this repository.

## Install and connect

Build with `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm pack`. Install the resulting tarball through Harness plugin management. Disable the previous `@dsh-plugin-fpl/dsh-visual-workshop` connector before enabling this package; duplicate tool registration is rejected.

Configure `endpoint` (default `http://127.0.0.1:9360`) and, when needed, `credentialFile` pointing to the workshop's owner-readable `plugin.json`. Without an explicit file the connector uses the existing FPL unified-storage locator. Only HTTP loopback endpoints are accepted. Start the workshop before calling its tools.

The connector never installs, starts, or stops the workshop. Disabling it leaves the application and its tasks running. Project/task bindings are stored in a private connector directory, keyed by Harness session and credential identity; `bindingDirectory` overrides this location. Credential rotation requires rebinding.

## Workflow

1. List projects with `fpl_visual_list_projects` and bind with `fpl_visual_bind_project`.
2. Read the canvas and available generation options. Modify using the current revision.
3. Submit generation, retain its task ID, and query the same task until settled.
4. List node outputs and call `fpl_visual_preview_output` for each candidate.
   In Harness 0.2.2-rc.1, open the tool result’s **View / Trajectory** detail and click the thumbnail to inspect the image. The default Chat card shows the attachment reference; a custom inline gallery is not included.
5. Tell the agent which output to use. It rereads the current canvas revision, invokes `fpl_visual_select_output`, and verifies the update.

The bundled Skill teaches this workflow. `fpl_visual_binding` restores retained project and task IDs. Binding does not infer the user's current UI selection. Unknown generation outcomes must be reconciled by querying existing tasks, never by automatically resubmitting. Videos, interactive candidate buttons, automatic UI-selection transfer, and code artifact import are outside v0.1.

## Development and verification

Run `pnpm typecheck`, `pnpm test`, and `pnpm pack`. Tests require permission to bind a temporary loopback socket. To refresh generated tool schemas, run `pnpm contracts:sync -- /absolute/path/to/visual-workshop`; this reads only provider-owned HTTP contracts and curated tool declarations. Runtime operation never depends on that checkout.

See [acceptance evidence and limitations](docs/acceptance.md). Core is a required runtime service rather than an npm dependency because its package is not currently available in the public npm registry. Source is publicly inspectable; no open-source license grant is made by this initial repository.
