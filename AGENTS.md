# AGENTS.md

本仓库维护 DSH 视觉工坊连接器、操作 Skill 和结果展示；业务状态由 visual-workshop 持有。

- 只通过提供方公开接口与包集成，不读取业务数据库或私有源码。契约更新运行 `pnpm contracts:sync -- /path/to/visual-workshop`。
- 默认在 main 工作，保留已有改动；提交、推送和公开发布按用户授权执行。
- 默认只连接已运行服务。卸载插件不停止工坊；结果未知时查询原任务，不自动重新生成。
- 修改前读取 revision，冲突时保留用户编辑；凭据不得进入会话或发布包。
- 验证运行 `pnpm typecheck`、`pnpm test` 和实际插件包隔离 Harness 验收；未覆盖的验收明确记录。
