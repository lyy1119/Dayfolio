# Dayfolio

一个简单的、问卷式个人每日复盘记录系统。

**日册**把一天当作一页。用月历补记、回看或修改当天的复盘。绿色白字表示已有记录，白底黑字表示空白，蓝色外框标记今天，橙点标记当前选中日期。日期按浏览器当地时间计算，跨午夜时保留正在编辑的页面。

在「模板管理」添加、排序或移除文本框、单选框、复选框、下拉菜单。单选框和复选框可逐题设置选项排版，默认横向且空间不足时自动换行，竖向时每行一个选项。每题可单独勾选「必填」，默认选填。必填文本不能全为空白，必填复选框至少选择一项。历史记录遵循创建时的必填规则。每题有独立标题，选项每行一个。保存模板后，只影响新建记录。每个日期最多一篇，至少填一项后手动保存。首次新建日志直接保存。修改已有日志、保存模板或删除日志时，都要解答一道和不超过 100 的加法题，两分钟有效，删除后无法撤销。

「添加功能块」后选择「说明文本」，可为一组问题添加提示、量表定义或复盘清单。标题可留空，正文可用纯文本或 Markdown，支持标题、列表、引用、强调、代码和链接。模板中即时预览，填写时只读，不占题号。原始 HTML 和图片不渲染。每份模板至少保留一道可填写的问题。

## 运行

Actions 按构建批次保留最近 3 次产物（含本次），所有分支、标签和 PR 共用名额。单份产物最长保留 14 天，Release 附件不受影响。

单用户，无登录。**只向可信的 VPN 设备开放**，能访问服务的人就能查看、修改和删除整个日册。默认监听本机。请勿把数据目录放进静态目录。

本地合并下载包内的系统包和 Web 包也需分别解压。

在 [Actions](https://github.com/lyy1119/Dayfolio/actions/workflows/build.yml) 的成功构建中分别下载对应平台的 pkg 和 web-dist。解开 Actions 外层压缩包，再解开系统包。也可从 Releases 下载系统包和 Dayfolio-版本-web.zip。将前端内容解压到程序旁的 web/dist，确认 web/dist/index.html 存在。Linux 运行 ./app，Windows 运行 app.exe。浏览器打开 http://127.0.0.1:8080 。

```sh
./app -addr 127.0.0.1:8080 -data ./data -web ./web/dist
```

直接通过 VPN 访问时，将监听地址换成服务器的 VPN 地址。直接访问根目录无需设置。通过 AuthDock 挂载到 `/app/dayfolio/` 时，将子域名留空，路径填写 `app/dayfolio`。AuthDock 剥离前缀并设置 `X-Forwarded-Prefix: /app/dayfolio`。默认接受所有来源的合法前缀，可用 `DAYFOLIO_TRUSTED_PROXIES` 限制来源。前缀不可用时按相对路径加载，请保留入口末尾斜杠，详见[部署说明](docs/architecture/deployment.md)。 保留 X-Dayfolio 请求头，静态包仍需要 Go 服务。

## Docker

独立的 Docker multi-arch 任务将 linux/amd64 和 linux/arm64 合并为一个 OCI 镜像，普通构建可下载 docker-multiarch 产物，Release 同时附带 `dayfolio.oci.tar` 和校验和。版本标签构建成功后可用 `docker pull ghcr.io/lyy1119/dayfolio:版本标签`，稳定版本同时更新 `ghcr.io/lyy1119/dayfolio:latest`。将下方运行命令的镜像名换成该地址即可自动选择架构。首次发布前请使用离线包。

Linux 构建产物同时包含对应 CPU 的 Docker 镜像 tar。以下示例使用本地开发包，Actions 产物将 dev 替换为实际版本，ARM64 将 amd64 换成 arm64。以 docker load 输出的镜像名为准。

```sh
docker load -i Dayfolio-dev-docker-amd64.tar
docker run -d --name dayfolio --restart unless-stopped -p 127.0.0.1:8080:8080 -v dayfolio-data:/data dayfolio:dev-amd64
```

容器以 UID/GID 65532 运行。使用目录挂载时需确保该用户可写。详见[构建与部署](docs/architecture/deployment.md)。

## 数据和备份

默认在启动目录下保存 data/template.json 和 data/YYYY/MM/DD.json。第一次保存模板前使用内置题目。每日文件包含当时的完整题目、选项、答案与修订号，月历按目录读取，无需数据库。只允许一个服务进程写同一目录。停服后备份整个 data 或数据卷，恢复时一并还原。内容为明文，请保护备份。

技术栈为 Go、React、Ant Design、TypeScript、Vite。项目基于 [ProjectTemplates](https://github.com/lyy1119/ProjectTemplates) 生成。详见[开发指南](DEVELOPMENT.md)。
