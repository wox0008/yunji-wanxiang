# 体验、应用源码与案例资料

云笈万象有三种交付对象。版本分别核对，不把其中一种叫成另一种。

| 对象 | 用来做什么 | 启动与识别 |
| --- | --- | --- |
| WorkBuddy 临时托管体验 | 无需安装，先试练一案 | 沿用仓库 About 的原 Website 分享入口；不更换分享入口。托管版有独立发布号。 |
| 可运行应用源码 | 本地练习、研究和修改程序 | 包含 index.html、app.mjs、bank.mjs 和 scripts/dev.mjs；Node 22.18+ 下运行 npm run dev。发行清单 scope 为 RUNNABLE_APPLICATION_WITH_REVIEWED_LIBRARY。 |
| 首发精选案例资料 | 阅读、复核题文与评分工具 | 题包 v3.3.0-launch.1，10 案 50 题。清单 scope 为 CURATED_CASE_DATA_ONLY_NOT_APPLICATION；不含完整应用，不能用它启动网站。 |

维护者发布时，应用 ZIP 使用 yunji-wanxiang-app-版本.zip；案例资料 ZIP 使用 yunji-wanxiang-cases-v3.3.0-launch.1.zip。这里只约定名称，实际已上传文件以该次 Release 清单为准，未上传不显示下载按钮。GitHub 自动 Source code 压缩包不替代逐项复核的发行附件。

## 当前核对

2026-11-12 原 WorkBuddy 分享入口可读取应用外壳和 R10.5.9-wb9 版本文件；裸网址返回 403。这是 HTTP 文件核对，不是手机整案验收。本仓库源码已更新至 R10.6.0；本次未更新 WorkBuddy，不能据此宣称托管体验已在线升级。

原分享入口带托管访问参数。沿用已授权的临时体验方式，不把该参数抄进可检索源码、sitemap、截图或公共反馈。当前还没有核实可无参数访问的介绍页；搜索准备脚本应保持未激活。下一次获准发布时，把介绍页放到经确认可公开读取的静态路径，再登记规范网址；无需因此更换原 WorkBuddy 应用分享入口。

完整开发目录仍含待核材料。既有已清范围和未清范围分别保留，发布只使用已核清单。不要用 source:export 的失败结果关闭检查或把所有条目标成已清。

## 对应命令

- npm run dev：运行当前应用源码，不需要安装第三方运行依赖。
- npm run cases:check、npm run cases:export -- /absolute/new-output：检查或导出精选资料。
- npm run github:prepare -- /absolute/new-output：历史保留命令，只准备精选资料仓，不能当作整个应用的发布器；等价新别名为 github:prepare:cases。
- npm run docs:generate：同步使用说明和完整示范。
- npm run prepare:discovery -- https://已核实的公开根路径/：发布前在候选副本写入静态介绍页搜索信息；不接受带查询参数的分享链接。

实际公开后从用户分享入口复验：冷启动、旧标签刷新、题库载入、回退与首页、草稿恢复和手机窄屏。GitHub 仓库元数据与 Topics 另外读回；本地 JSON 文件不会自动更新线上设置。
