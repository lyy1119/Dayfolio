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
- GET template 和 GET day/YYYY-MM-DD 返回 rev、blocks 和 answers。每个 block 有 title、kind、options。kind 取 text、radio、check、select 或 note。note 的 content 为只读 Markdown 正文，标题可空，选项和对应答案必须为 []。answers 为按题目顺序排列的字符串数组列表，空答案为 []，未建记录和模板为 null。
- PUT template 提交 rev 和 blocks。PUT day/YYYY-MM-DD 提交 rev 和 answers，服务端决定题目。新建时校验当前模板版本，编辑时校验原记录版本。版本冲突返回 409，先自行复制未保存内容再刷新。
- POST day/YYYY-MM-DD/challenge 返回两个加数。DELETE day/YYYY-MM-DD 提交 rev 和数值 sum，成功返回 204。每日期最新挑战有效，重启后失效。

页面切换忽略过期读取。服务端进程内加锁，同目录临时文件写入并同步后重命名。遇到损坏文件拒绝覆盖。更改存储格式时须先增加兼容读取和回归测试。
