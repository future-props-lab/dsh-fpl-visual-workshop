# 旧 DSH FPL 连接器兼容入口

本项目现在是 `@dsh-plugin-fpl/dsh-visual-workshop` 的兼容外观；实现由视觉创作应用的 `src/connector/` 维护。视觉、剪辑、演示、思绪各有独立 DSH 插件，本项目不再作为多个应用的聚合插件。

## 迁移到独立视觉插件

1. 保存当前插件的显式 `endpoint`、`credentialFile`、`connectionFile` 和 `bindingDirectory` 配置。
2. 停用旧 `dsh-fpl` 及历史视觉连接器，保持应用服务和已提交任务运行。
3. 启用新的视觉应用插件，并沿用这些配置。默认私有连接登记与绑定目录不变，不复制业务数据。
4. 使用 `fpl_visual_binding` 核对原项目、任务 ID 和输出展示回执；状态不明的任务先查询原任务。

工具名、审批事件、媒体路径和旧绑定文件格式保持兼容。相同 Harness 会话与凭据身份可直接恢复绑定；凭据轮换后需要显式重新绑定。禁止同时启用两个视觉连接器，以免工具和审批通道重复登记。旧插件停用不关闭应用。

独立插件通过 Core 公开生命周期能力按需启动应用。此兼容外观仍只连接已运行应用；旧包的安装本身不会转移宿主配置、会话或安装服务。当前源码和本地 tarball 尚未正式发布。

## 开发

实现、契约生成和增强交互构建都在视觉应用仓库；此项目的 `src/*.ts` 仅重导出公开 `enhanced/*` 出口。`contracts:sync` 将命令交给视觉应用生成器，避免覆盖兼容外观或恢复第二份实现。

开发时在同级目录准备 `visual-workshop`，按该仓库说明选好 Core 并安装依赖，先在视觉仓库运行 `pnpm build:connector`。再回到本仓库执行下面的命令。

```sh
pnpm install --frozen-lockfile
pnpm peers check
pnpm peers check --lockfile-only
pnpm typecheck
pnpm test
```

`pnpm-workspace.yaml` 仅在开发时将视觉 peer 解析到相邻工作树。发布清单只声明公开版本范围，兼容包通过视觉插件的公开出口加载实现。更新增强交互后先重新构建视觉连接器。组件测试和浏览器构建使用同一套打包选项，React 由 DSH 宿主提供。运行时仍需满足视觉包和宿主的 peer 版本。发布前另用隔离 Harness 验证实际包。历史行为记录见[验收说明](.agent-workbench/verification/acceptance.md)。
