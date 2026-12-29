# 系统架构与源码索引

[开发指南](../../DEVELOPMENT.md) · [维护规范](../development/coding-standards.md)

## 请求路径（2026-12-28）

| 模块 | 实现 |
| --- | --- |
| 页面状态、切日确认、保存和删除 | web/main.tsx |
| 月历、模板和题型 | web/Calendar.tsx、web/Fields.tsx |
| API 类型与日期 | web/model.ts |
| 静态缓存 | web/public/sw.js |
| 参数与静态服务 | main.go |
| 路由、修订号和删除确认 | api.go |
| 校验、JSON 与原子替换 | storage.go |
| 接口及跨模板回归 | api_test.go |

## API（2026-12-28）

所有路径以 /api/ 开头，写请求附 X-Dayfolio 值 1。无登录和跨域授权。错误为纯文本，写入正文上限 8 MiB。

- GET health 返回版本。GET month/YYYY-MM 返回排序后的日期字符串数组，只读取该月目录的合法日期文件名。
- GET template 和 GET day/YYYY-MM-DD 返回 rev、blocks 和 answers。radio 和 check 支持 vertical 布尔字段，缺省为横排，true 为竖排，随日志快照保存。每个 block 有 title、kind、options。可填写项的 required 默认为 false，开启后必须提供至少一个非空答案。kind 取 text、radio、check、select 或 note。note 的 content 为只读 Markdown 正文，标题可空，选项和对应答案必须为 []。answers 为按题目顺序排列的字符串数组列表，空答案为 []，未建记录和模板为 null。
- PUT template 提交 rev 和 blocks。PUT day/YYYY-MM-DD 提交 rev 和 answers，服务端决定题目。新建时校验当前模板版本，编辑时校验原记录版本。版本冲突返回 409，先自行复制未保存内容再刷新。
- POST day/YYYY-MM-DD/challenge 返回两个加数。DELETE day/YYYY-MM-DD 提交 rev 和数值 sum，成功返回 204。修改已有日志或保存模板前，向 day/YYYY-MM-DD/edit-challenge 或 template/edit-challenge 发送 POST，PUT 时带上 sum。新建日志无需确认。每个资源只有最新算式有效，绑定操作和修订号，两分钟过期，成功后或重启即失效。

页面切换忽略过期读取。服务端进程内加锁，同目录临时文件写入并同步后重命名。遇到损坏文件拒绝覆盖。更改存储格式时须先增加兼容读取和回归测试。

## 挂载路径与离线缓存（2026-12-28）

Go 根据通过路径校验和来源策略的 `X-Forwarded-Prefix` 生成入口 HTML 中的 `app-base` 和静态资源地址。前端统一从该标记解析应用内路径，缺少有效前缀时，Go 根据上游路径深度返回相对地址。Markdown 中的作者链接保留浏览器原有解析语义。Manifest 的 start_url 与 scope 相对清单目录解析，省略 id 以沿用各自的启动地址。Worker 按注册作用域隔离缓存，只处理本目录的入口、静态资源与图标。认证跳转和 API 响应不写入缓存。升级时仅根目录安装会清理旧的 dayfolio-shell-v1。
