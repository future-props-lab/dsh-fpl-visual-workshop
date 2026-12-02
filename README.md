# FPL 工坊 · DSH FPL

FPL's DeepSeek Harness integration, with the package name `@dsh-plugin-fpl/dsh-fpl` and the local project name `dsh-fpl`. It is intended to connect FPL workshops through their public interfaces, while each application retains its own editing UI, projects and business state.

The current implementation includes the **Visual Workshop adapter** and a standalone **FPL 工坊** sidebar panel with collaboration, workshops and settings tabs. Collaboration embeds DSH's native Conversation content and Composer. The panel reads real projects and image/video model options from the connected workshop, retains connector execution preferences, and uses existing approval and media cards for tools. The shell follows the installed broker plugin's header geometry and DSH theme tokens; line icons are provided by lucide-react.

Current limits: detection reads the existing Visual Workshop connection locator; discovery of all installed apps, application text-model selection, application-side shared preference editing, and cross-workshop orchestration are still pending. Text planning uses the current DSH conversation model. Preferences currently live in the connector's private runtime, and tasks can override them.

## Rename and compatibility — 0.4.0

The former package was `@dsh-plugin-fpl/dsh-fpl-visual-workshop`. Disable it (and any older `@dsh-plugin-fpl/dsh-visual-workshop` connector) before installing the new package; this is a new package identity, not an automatic in-place upgrade. Simultaneous activation is rejected to prevent duplicate tools.

Existing `fpl_visual_*` tool names, media/approval events and routes, the `visual-workshop` application ID, `fpl-visual-workshop` Skill, private connection locator and session-binding directory are unchanged. The saved endpoint, credentials and bindings remain usable. The rename does not migrate project data, start services or install a new desktop plugin.

The GitHub repository currently remains at [future-props-lab/dsh-fpl-visual-workshop](https://github.com/future-props-lab/dsh-fpl-visual-workshop); the package repository URL intentionally continues to point to that existing source until the remote repository is renamed.

## Requirements

- macOS, Node.js 22+, DeepSeek Harness **0.2.2-rc.5**.
- Visual Workshop uses its configured Core execution runtime. The separate FPL Core DSH plugin is optional: when loaded, it adds the workshop to its application directory; native tools work without it.
- A running Visual Workshop containing the agent output-preview endpoint described in [the provider contract](docs/provider-preview.md). Use a provider exposing the `/media`, `/preview`, and `/content` output endpoints; older providers show a readable preview failure.
- The existing workshop account and private `plugin.json` credential. No account or token is included in this repository.

## Install and connect

Build with `pnpm install --frozen-lockfile`, `pnpm build`, then `pnpm pack`. Install the resulting tarball through Harness plugin management. Disable the previous `@dsh-plugin-fpl/dsh-visual-workshop` connector before enabling this package; duplicate tool registration is rejected.

Configure `endpoint` (fallback `http://127.0.0.1:9360`) and, when needed, `credentialFile` pointing to the workshop's owner-readable `plugin.json`. Without an explicit file the connector uses the existing FPL unified-storage locator. Only HTTP loopback endpoints are accepted. Start the workshop before calling its tools.

The connector never installs, starts, or stops the workshop. Disabling it leaves the application and its tasks running. Project/task bindings are stored in a private connector directory, keyed by Harness session and credential identity; `bindingDirectory` overrides this location. Credential rotation requires rebinding.

## Workflow

1. List projects with `fpl_visual_list_projects` and bind with `fpl_visual_bind_project`.
2. Read the canvas and available generation options. Mutation calls show an editable approval card in the existing DSH conversation. Change parameters in the card, then approve or reject. No write occurs before approval.
3. Approve generation, retain its task ID, and query the same task until settled.
4. Reading outputs or listing candidates automatically adds inline media cards, including image lightboxes and click-to-play video with seeking. Four candidates appear initially; “查看更多候选” reveals more. `fpl_visual_preview_output` explicitly displays a chosen image or video. Cards remain visible when tool activity is collapsed and recover on refresh.
5. Tell the agent which output to use. It rereads the current canvas revision, invokes `fpl_visual_select_output`, and verifies the update.

The bundled Skill teaches this workflow. `fpl_visual_binding` restores retained project and task IDs. Binding does not infer the user's current UI selection. Unknown generation outcomes must be reconciled by querying existing tasks, never by automatically resubmitting. Playback does not imply the agent inspected video frames. Automatic UI-selection transfer and code artifact import remain outside this connector.

## Development and verification

Run `pnpm typecheck`, `pnpm test`, and `pnpm pack`. Tests require permission to bind a temporary loopback socket. To refresh generated tool schemas, run `pnpm contracts:sync -- /absolute/path/to/visual-workshop`; this reads only provider-owned HTTP contracts and curated tool declarations. Runtime operation never depends on that checkout.

See [acceptance evidence and limitations](docs/acceptance.md). The optional Core application-directory integration uses the runtime service, without an npm dependency. Source is publicly inspectable; no open-source license grant is made by this initial repository.

## Editable mutation approvals — 0.3.0

Every provider tool whose method is not GET/HEAD/OPTIONS goes through the mandatory card gate, including future synced write tools. Current coverage includes project creation, canvas operations, generation submission/cancellation, and final-output selection. The gate uses DSH's existing authenticated owner-only Connection; it starts no web service. Missing UI transport, rejection, cancellation and expired requests never authorize a write. Ordinary page refresh can recover a live pending card; Host restart or plugin unload invalidates it.

The user approves the final edited arguments. The server validates them against the provider contract, checks session/project/credential ownership, preserves the operation scope, refreshes the revision, and requires reconfirmation on conflict. A fresh request ID belongs to each canvas proposal. Concurrent clicks execute at most once. The tool resumes in the same Harness call and emits durable approval lifecycle events. An uncertain execution is not retried automatically.

Form fields and node kinds come from the synced input and canvas output JSON Schemas. `contracts:sync` picks up new node union variants, enums and fields; the renderer supports scalar controls, optional/nested objects and arrays, with a JSON fallback for unconstrained shapes. There is no separate hard-coded node-kind capability list. See [the extension contract](docs/approvals.md) for custom field editors and limitations. The source image is a design target; desktop visual acceptance is tracked separately in `design-qa.md`.

## Connect an already running desktop workshop

With a current Visual Workshop checkout, export its existing plugin credential without restarting or reinitializing data:

```sh
PYTHONPATH=python .runtime/venv/bin/python -m fpl_visual.cli connect-agent --state-root /path/to/existing-state --port 19660 --output /private/path/plugin.json
```

Then in this connector checkout run `pnpm configure -- --endpoint http://127.0.0.1:19660 --credential-file /private/path/plugin.json` before enabling the plugin. The command verifies authentication and stores only an endpoint and credential-file locator in `~/Library/Application Support/DSH-FPL-Runtime/connectors/visual-connection.json` with owner-only permissions. Explicit plugin configuration takes precedence; no machine paths or credentials are baked into the tarball. `connectionFile` can override the locator path.

## Media transport and SDK

The provider publishes `./output-media`, a typed adapter around caller-owned authenticated transport, with `describe`, `preview`, and streaming `content` methods. `contracts:sync` synchronizes its source, declarations and media OpenAPI. DSH uses authenticated owner-only Connection routes; video tickets expire after ten minutes and are renewed when a history card mounts or the user reloads it. Workshop credentials never enter result metadata or playback URLs. Browser codec support determines playable video formats; MP4/H.264 is verified.

Videos use one bounded native player with the attachment as its poster, rather than displaying the poster again as a separate image. Media cards have a 640px maximum width; video stages are capped at 560px wide and `min(320px, 45vh)` high with contained framing. Images retain the official gallery/lightbox. Failed video loads offer a retry without resubmitting generation.


## Desktop linked development

Build once with `pnpm build`, then keep `pnpm dev` running in this directory. The watcher polls source fingerprints every 500 ms, serializes builds, and keeps the process available after a build failure. Publish only successful complete outputs; unchanged artifacts retain their modification time so UI edits do not restart Host tools.

The Desktop plugin manager accepts `link:/absolute/path/to/dsh-fpl`. Keep the former connector disabled. Run `node scripts/prepare-dev.mjs` and link the sibling `dev` package to enable a narrow Host watch root for this checkout. The generated dev patch is machine-specific and ignored by Git. Disable the development bundle to remove that watch override. Client updates use DSH's artifact HMR; Host updates dispose and reload the plugin. A pending approval invalidated by a Host reload requires a fresh confirmation; existing application tasks must be queried by their retained IDs.

This workspace's `scripts/desktop-plugin.mjs` uses the public desktop management API from the runtime extracted by `scripts/desktop_harness_runtime.py` in the parent workspace. It does not use the ordinary npm CLI for the reserved desktop profile. The already installed app's existing profile, sessions and connection identity are retained.

### 从桌面应用引用对象

协作页的“唤醒应用”前置已运行的视觉工坊桌面窗口；项目列表的“在应用中打开”在该窗口定位项目。输入框旁“从应用选取”启动工坊原有选择器，点击节点/素材对象后将稳定对象引用加入 DSH 原生草稿。引用可移除，不自动发送；输入框忙时保留结果，支持稍后加入。退出会话会取消选取。

需要支持 `/v1/visual-workshop/interaction` 的视觉工坊服务与工作区热开发桌面外壳；初次升级外壳需重开桌面进程。未运行桌面不回退打开浏览器。当前不包含桌面冷启动及其他工坊的选择器适配。
