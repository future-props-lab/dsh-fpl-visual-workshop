# 视觉工坊创作流程

先调用 fpl_visual_list_projects，再使用 fpl_visual_bind_project 明确绑定用户指定项目。已有会话通过 fpl_visual_binding 恢复项目和任务 ID；绑定失败时先解决账号或服务连接。

读取项目和画布，确认目标节点和 revision。通过 fpl_visual_generation_options 读取可用模型参数，不猜测模型 ID。编辑和生成参数严格遵循工具 Schema，提交前读取当前版本。

生成后保存任务 ID，通过 fpl_visual_task_status 查询同一任务。超时、断线或结果未知时先查询已有任务，不自动重新提交。取消使用当前任务 revision，并再次查询确认结果。

完成后通过 fpl_visual_list_outputs 列出节点候选，调用 fpl_visual_preview_output 展示图片；向用户说明候选 output_id 与用途。用户选定后读取最新画布 revision，调用 fpl_visual_select_output，将 output_id 和 expected_revision 写回工坊，再读取画布确认。

发生版本冲突时重新读取并解释变化，保留用户编辑，不自动覆盖。图片预览和打开链接供查看，业务素材始终由工坊保存。只操作已绑定项目，不修改数据库或读取私有应用文件。
