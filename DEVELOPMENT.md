# Dayfolio 开发指南

部署、备份和首次运行见 [README](README.md)。本文仅作开发入口与导航，专题存于 docs。

## 项目地图

| 开发任务 | 先读 |
| --- | --- |
| 模块、依赖方向、运行时边界、数据流 | [系统架构与源码索引](docs/architecture/overview.md) |
| 构建、发布、部署与恢复 | [发布与部署](docs/architecture/deployment.md) |
| 抽象、职责、依赖决策 | [设计原则](docs/development/principles.md) |
| 文件组织、测试、提交 | [源码组织与维护](docs/development/coding-standards.md) |
| Agent 工作方式 | [AGENTS](AGENTS.md) |

## 从源码运行

Go 1.26+、Node.js 24。在根目录运行 go run . -data ./build/dev-data，在 web 目录运行 npm ci 和 npm run dev。访问 Vite 输出的本地地址，开发代理将 /api/ 转至 127.0.0.1:8080。


## 验证与发布

`go vet ./...` and `go test ./...`. In `web` run `npm ci`, `npm test --if-present` and `npm run build`.

- 修复缺陷前尽量复现，补上能在旧实现失败的回归用例。
- 记录验证条件、结果和未覆盖边界；接口和存储改动核对兼容性。
- 修改运行行为同步 README；结构与数据流变化同步专题，按节标注最近核实日期，只更新核对过的部分。

发行规则见[发布与部署](docs/architecture/deployment.md)。新版本先添加 `docs/release-notes/vX.Y.Z.md`，随代码合入 main；仅在明确要求发布时打标签。

## 已知边界

单进程、手动保存。无用户认证和离线写入。默认跨平台构建为 64 位。
