# 一起完善云笈万象

欢迎来试断一案、核一条出处、修一个问题。贡献者可以使用同道代称。首次投稿可用 Issue，也可将文字或案笺发到 [WOX00018@gmail.com](mailto:WOX00018@gmail.com)。维护者协助整理成题包，技术格式可以在后续补齐。

## 从一个小贡献开始

| 你擅长什么 | 第一份贡献 | 请带上 |
| --- | --- | --- |
| 研习与断盘 | 一条依据、一次失验或题意分歧 | 题号、资料切点、原断与是否已知结果 |
| 教学与共修 | 一期共修的流程反馈 | 具体卡点；只提交获准公开的案笺 |
| 文献校勘 | 一条引文或一个版本差异 | 书名、版本、页码或固定链接；区分原文和解释 |
| 开发 | 修复一个可复现的问题 | 最小复现、预期/实际结果、聚焦验证与兼容影响 |

`good first issue` 应标在真实、范围小、可独立完成的问题上。仓库未公开时，可先通过项目邮箱提交脱敏描述。

只校一条内容，可用 [校勘表单](https://github.com/wox0008/yunji-wanxiang/issues/new?template=source-correction.yml)，不用填写完整占例。[三个可认领的小任务](docs/FIRST_CONTRIBUTIONS.md) · [两周同道试练](docs/PRACTITIONER_TRIAL.md)。

## 贡献一案

复制 [投稿模板](docs/CASE_TEMPLATE.md)，写清当时的问事、已知事实、时间口径、原盘、原断及反馈。事后重算、已知结局和原始占例分别注明。请保留失验与未决信息，并说明允许公开的部分和许可。

案例作者、命题人、资料整理者、解读者和校勘者各自署名。原案引用和本项目改写分别记录。采纳时维护者会回复所做处理与对应版本。投稿者保留自己的著作权，按该贡献对应的许可证提供公开使用授权。引用材料沿用原有归属。

## 报告手感或缺陷

请写清设备与浏览器、从哪个入口开始、操作步骤、期待结果和实际结果。可用虚构文字复现草稿问题。截图中的账号、私密案情和备份内容请先处理。[隐私或安全问题](SECURITY.md) 通过邮件联系。

## 修改代码

运行 `npm run dev` 和 `npm test`。测试只使用随测试编写的样例与隔离临时目录。新增行为应包含能发现对应错误的聚焦测试。提交说明写出触发问题、修改后的行为及验证结果。

请保留题目版本、原断和旧备份的可读性。排盘改动附原法口径、计算版本和可复按的对照例。同题合参保留各法独断、资料不足和相悖意见。涉及第三方引擎时补齐来源与许可证。

数据保存、导入或异步流程改动，同时按 [数据接续与回归验证](docs/TESTING.md) 检查失败、取消与刷新后的接续。

## 审阅与许可

维护者每周集中整理反馈，目标在七天内给出首次回应。较大的改动可先开 Issue 说明使用场景。代码贡献采用 AGPL-3.0-only，自有文档与获准开放的自编题文采用 CC BY-SA 4.0。第三方材料须写明出处和再分发依据。

题包核对依据 [来源政策](docs/SOURCE_POLICY.md)。最终公开清单由维护者审核，`check:publication` 负责核对文件与状态，材料权利的判断由实际审核人记录。

涉及新案、原盘、原断、图片或投稿，先填写 docs/CONTRIBUTION_PERMISSION.md 的来源、公开范围与脱敏记录。请勿把私人案卷或授权原件发到公开 Issue。代码贡献沿用 AGPL-3.0-only；内容贡献按明确约定的内容许可，不能把别人的材料一并改标为 WOX 原创。

## English quick start

Contribute a case, source correction, shared-study feedback or a reproducible issue. Include the case identifier, information cutoff, edition/source and proposed change. State whether you knew the outcome, and share only material you may publish. For code, preserve original readings, case identity and backup compatibility. The default test suite includes introduction links and navigation checks.
