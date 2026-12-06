# 欢迎一起复按

先从一题、一条来源或一个具体分歧开始。请在案例校勘 Issue 中说明题号、原表述、建议修改、可核对的来源及其影响。算法实验还应说明所用规则、信息切点、样本分母、弃权和未决处理，保留失败结果。

原题包为冻结版本。不要直接改题意、期限或标签再沿用原题号；实质修订使用新版本并保留派生关系和旧记录。新增内容进入公开清单前，需补齐许可与隐私核对，更新文件哈希，并跑 `npm test` 和 `npm run check`。

修改包内文件会影响 FILES.sha256、manifest.json 和外层 publication-manifest.json。测试报哈希漂移时先核对真实变动，不通过删断言或把材料一律标成 CLEARED 绕过检查。普通文档修正也应同步公开清单的哈希，暂存修改后执行 `npm run check:git`，提交后、推送前执行 `npm run check:release`。后者核对实际 HEAD 提交，不能用暂存区已有修复代替已提交。

代码贡献沿用 AGPL-3.0-only；原创题文与文档贡献按明确约定的 CC BY-SA 4.0。原题、事实来源、转写和解读分别署名。投稿前填写 docs/CONTRIBUTION_PERMISSION.md；他人材料与个人信息的权利不能由你的代码许可一并代授。

请勿公开私人案卷、完整出生资料、联系方式、签名原件、备份、密码或凭据。公共 Issue 适合脱敏校勘；个人、版权及安全问题先联系 WOX00018@gmail.com。


## Contributing

Start with one question, one source, or one reproducible issue. Describe the existing text, the proposed correction, its source, and its effect on interpretation or scoring. Preserve information cutoffs, units, periods, unresolved outcomes, and failed readings. Material changes to frozen questions require a new version with an explicit relationship to the earlier question.

Code contributions use AGPL-3.0-only; original texts and documentation use CC BY-SA 4.0 by explicit agreement. Use docs/CONTRIBUTION_PERMISSION.md for submitted cases. Retain the attribution and rights of third-party materials. Do not upload private case records, full birth details, credentials, signatures, or backups.

Update the affected integrity hashes and run npm test and npm run check. Stage the reviewed files, run npm run check:git, commit, and then run npm run check:release before pushing. These checks are not a complete scan of an arbitrary repository’s old history. Private, security, and copyright reports: WOX00018@gmail.com.
