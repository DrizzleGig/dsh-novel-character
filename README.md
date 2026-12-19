# dsh-novel-character

[![npm version](https://img.shields.io/npm/v/dsh-novel-character.svg)](https://www.npmjs.com/package/dsh-novel-character)
[![License: MIT](https://img.shields.io/npm/l/dsh-novel-character.svg)](https://github.com/DrizzleGig/dsh-novel-character/blob/main/LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/DrizzleGig/dsh-novel-character.svg?style=social)](https://github.com/DrizzleGig/dsh-novel-character/stargazers)

在 DeepSeek Harness（DSH）里打开「角色」，导入小说，选一位书中人开始聊天。你可以把角色的记忆限定在读到的章节，也可以让角色在不同会话间记住你们的约定。

> 当前版本 **0.3.6** · [更新记录](CHANGELOG.md)

## 安装与更新

在 DSH 的插件管理中查找 `dsh-novel-character`。使用命令行时，请指定实际使用的配置。例如，下方命令将 0.3.6 安装到 Web 配置中。

```bash
dsh plugin --profile web add --save-exact --registry=https://registry.npmjs.org dsh-novel-character@0.3.6
```

启用插件后，在右侧栏打开「角色」。面板顶部的「书中人 v0.3.6」可用来确认已加载的版本。**升级不会自动改写旧角色卡**。如果旧卡曾引用错人，可从候选角色重新建卡。新卡有独立的角色 ID，旧卡的对话和记忆不会自动转到新卡。

## 功能

### 1. 从小说中建立角色

支持粘贴正文、选择 TXT / MD / EPUB / DOCX 文件或输入本机路径。单个文件上限为 **50 MiB（52,428,800 字节）**，超出时会提示具体多了多少字节。解码或提取出的正文按 UTF-8 计算，也受这一上限约束。

选择候选人物即可在本机建草稿卡。勾选「深度建卡」后，模型会根据原文片段提取身份、性格、动机和人物关系。插件会核对模型给出的引文，区分说话人的台词和旁人对角色的描述。

例如，沈砚说「这药不对」，这句话不能单独证明阿沅的身份。沈砚说「阿沅是药铺掌柜」，这句明确点名的描述可用于核对阿沅的身份，但不会当作阿沅的口吻样本。

如果引文的说话人明确不符，插件会跳过这条引文和仅由它支持的字段，并在面板提示原因。其余可用字段会保留。如果没有可用字段，草稿仍会保留。

### 2. 有延续性的角色对话

选择角色即可开始聊天。

角色会结合自己的原文背景、语言习惯、心理状态和双方关系回应用户。聊天时每累计 6 条消息触发一次反思，整理值得保留的信息。开场、你的每条消息和角色的每次回复各计 1 条。

全文范围下，角色关系和记忆可以跨会话继承。限制到较早章节时，新关系和记忆只保存在当前会话，避免覆盖全文范围的记录。

### 3. 可调整的阅读边界

插件记录三个位置。原文检索取读者进度和角色位置中较早的一项。

- `readerThrough`：读者已经阅读到的位置。
- `characterAt`：角色当前所处的故事位置。
- `learnedAt`：记录角色学习进度，当前不参与原文检索上限计算。

默认范围为已导入的全文。开始对话前可输入正整数章号，聊天中也可以调整并点击「应用」。调低章号后，已有消息仍可查看，新对话上下文不再使用此前的消息。

原文检索会执行硬过滤，避免直接检索到超出设定范围的内容。但这不代表能够绝对防止剧透，尤其需要注意角色自身已有知识与用户设定之间的边界。

### 4. 其他功能

- 可切换底色主题，选择内置形象、上传本地头像，或通过网页搜图、Bangumi / AniList / Kitsu 匹配角色。
- 支持颜文字、emoji 和内置表情卡。
- 本地保存原文快照和角色卡的修订记录。
- 生成过程中可点「停止」。已保存的问答会保留，尚未完成的记忆整理会停止。

## 使用

1. 在 DSH 右侧面板打开「角色」，或使用 `character_*` 系列工具。
2. 导入 TXT、MD、EPUB、DOCX 文件，或指定本机文件路径。
3. 如需模型提取更多字段，先勾选「深度建卡」，再点候选人物的名字建卡。
4. 在「人物」里设置角色记忆到第几章。
5. 选择角色进入聊天，根据需要调整记忆到第 N 章。
6. 需要换书时，点击「导入另一本」，可粘贴文本、选择文件或输入本机路径。

## 数据与隐私

插件将数据保存在本机工作区的以下目录中。

```
.dsh-novel-character/
```

角色档案、对话相关记忆、原文快照及其他插件数据均由插件在该目录中管理。

- 选择网页搜图或作品匹配时，查询词会发送给百度、Bing、Bangumi、AniList 或 Kitsu 等对应服务。加载网络图片需要访问图片来源。
- 不使用 AI 生成角色立绘。
- 头像上传和表情资源均在本地使用。
- 不修改小说正文。
- 不读取或写入其他小说插件的数据目录。
- 导入和草稿建卡在本机完成。深度建卡、开场、聊天和反思会按需向 DSH 当前配置的模型发送原文片段、角色资料、对话或记忆。使用远程模型时，这些内容会离开本机。
- 「清空对话」清除当前会话的消息与摘要，保留关系记忆。「忘记我」还会重置同一角色所有会话的关系、记忆、心理状态、用户身份和场景。其他会话的历史文字保留，后续角色对话不再使用。重置无法撤回已发给模型的内容。

## 已知限制

- 引文核对依赖常见的说话人标记、姓名和已知别名。省略说话人、跨段对白和嵌套引述仍可能误判。找到原句也不能保证模型对人物的推断正确。
- EPUB 和 DOCX 当前采用基础解析能力，复杂排版、特殊结构及部分格式可能无法完整处理。
- 防剧透依赖阅读位置、角色位置和已知信息边界的配置，不能承诺绝对防剧透。
- 多角色同场对话、语音交互和短剧模式暂不支持，列入后续规划。
- 角色的语言和行为表现受原文资料、角色档案及模型能力影响，不保证完全还原原著人物。
- 暂不支持上传自定义贴纸。角色可用 `[sticker:id]` 发送内置表情卡。

## 和其他小说工具的区别

- character 管角色卡与角色对话；persona 管人设圣经、全书最高约束和人设驱动写法。
- 通常先有稳定人设，再做角色对话；character 不写正文，也不替代 persona。
- **选型页**：<https://drizzlegig.github.io/dsh-novel-kit/>

## 共同作者

[@DrizzleGig](https://github.com/DrizzleGig)、[@MiyueWinter](https://github.com/MiyueWinter)

## 喜欢它？

如果「书中人」帮你在阅读之外和喜欢的人物聊了起来，欢迎在 [GitHub](https://github.com/DrizzleGig/dsh-novel-character) 点 ⭐，也欢迎提 [Issue](https://github.com/DrizzleGig/dsh-novel-character/issues) 或 [PR](https://github.com/DrizzleGig/dsh-novel-character/pulls)。

## 许可证

MIT License，见 [LICENSE](LICENSE)。第三方依赖见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。角色与原文版权归原作者或权利人。使用远程模型前，请确认你有权向所选服务发送相关内容。
