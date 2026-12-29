## 下载与安装

从 Release {{VERSION}} 选择适配平台的压缩包，并与 SHA256SUMS.txt 核对。

- Docker：`dayfolio.oci.tar` 包含 linux/amd64 和 linux/arm64 镜像。
- Linux：解压 tar.gz，在解压目录运行 ./app。
- Windows：解压 ZIP，在解压目录运行 app.exe。
- 非 Docker 部署另下载 Dayfolio-{{VERSION}}-web.zip，解压到程序同级的 web/dist，确保 web/dist/index.html 存在。Docker 已内置前端。

配置、启动、备份与更新方式请参阅此版本的 README 与部署文档。涉及不兼容迁移时，请先备份数据再升级。
