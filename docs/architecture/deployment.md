# 构建、发布与部署

[开发指南](../../DEVELOPMENT.md) · [CI 工作流](../../.github/workflows/build.yml)

```mermaid
flowchart TD
  Ref["main / PR / 手动分支 / v* 标签"] --> Guard["检查引用与计算版本"]
  Guard --> Test["测试"]
  Test --> Build["平台构建"]
  Guard --> Web["Web 静态资源"]
  Web --> Build
  Build --> Art["归档 Actions 产物"]
  Art --> Tag{"合法标签 push?"}
  Tag -->|否| End["仅保留产物"]
  Tag -->|是| Release["生成发布说明、校验和与 Release"]
```

## 构建与恢复（2026-12-28）

普通构建用分支及短 SHA，标签构建使用完整标签。Go 用 main.version，Vite 用 VITE_APP_VERSION。四个平台包只包含 app 或 app.exe，前端单独发布为 Web ZIP。Linux 两个任务额外通过 Buildx 导出独立镜像。web-dist 为独立静态资源。仅推送位于 main 历史上的版本标签才创建 Release，合并 docs/release-notes 下的版本说明与模板，附加 SHA256SUMS.txt。独立 docker 任务合并为双架构 OCI 镜像，校验索引后仅在正式标签流程推送至 GHCR。无自动部署。

本机构建 Linux 镜像示例，以下命令在仓库根目录执行，按需更改架构。Dockerfile 只接受预编译目录作为上下文，确保 data 为空。

```sh
(cd web && npm ci && npm run build)
mkdir -p build/context/data build/context/amd64
CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -o build/context/amd64/app .
cp -R web/dist build/context/web-dist
docker buildx build --platform linux/amd64 --load -t dayfolio:dev-amd64 -f Dockerfile build/context
```

参数、网络、卷和备份见 [README](../../README.md)。升级前停服并备份数据，替换整套程序与静态资源或使用新镜像挂载原卷。访问 /api/health、月历和一篇历史记录确认。需回退时停服、保留现状副本，再恢复旧程序和与之匹配的备份。

## 构建产物清理

Actions 按构建批次保留最近 3 次产物（含本次），所有分支、标签和 PR 共用名额。单份产物最长保留 14 天，Release 附件不受影响。 `cleanup.yml` 在构建开始和结束时分别检查，按启动时间排序，只删除 `build.yml` 已结束批次的旧产物。并行构建期间可能暂时超过 3 批。

## 路径代理验证（2026-12-28）

同一构建可直连或挂载在 `/app/dayfolio`。代理需将该路径及子路径转发给同一 Go 服务，剥离前缀并覆盖客户端传入的 `X-Forwarded-Prefix`，值为 `/app/dayfolio`。根目录代理应删除此头。保留查询参数和业务请求头。入口有无尾斜杠均可。

默认只接受回环地址传来的前缀。若代理通过容器网络或另一台机器连接，请在服务进程设置 `DAYFOLIO_TRUSTED_PROXIES=192.0.2.8`，示例 IP 换成服务端实际看到的代理地址。可用逗号分隔多个 IP 或 CIDR，显式设置会替换默认列表，空值关闭信任。仅添加受控代理，勿信任普通客户端所在的网段。

前缀最多 256 字节，使用斜杠分隔，每段只允许英文字母、数字、点、下划线、波浪号和连字符，不能使用单独的点或双点。缺失、重复、非法或来源不可信时按根目录处理。Go 只在返回入口 HTML 时写入应用目录和资源地址。单独托管 Web Dist 时需由静态服务器完成同样的替换才能支持任意深层链接。

检查挂载目录下的 api/health、月历与模板管理。
