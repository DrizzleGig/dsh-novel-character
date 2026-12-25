# CHANGELOG

## 0.4.0 — 2026-12-25 · 台词溯源、摘录和剧情试演

- 角色回复下增加「溯源」「摘录」「试演」。详情页可以返回原句，保留当前面板内各段对话的输入草稿。
- 新回复记录当次检索片段的章节、位置及校验值，支持复核原文、口吻样本、当时的记忆和纠错。可在「对话管理」修改或撤回仍生效的纠错。
- 摘录本可按作品、章节、分类和关键词找回对话及个人批注。定位超过 60 条的原句时，单独显示原句并标明省略范围。
- 剧情试演可从指定回复分出多条线，查看首轮差异并切换或返回来源。各线独立保存，新关系与记忆不写回角色档案。
- 需同步更新侧栏和宿主。旧消息不补造来源或状态快照，开启试演前需选择仅复制对话。原对话的「忘记我」覆盖同角色的所有试演，试演内的「重置试演」仅作用于该线。独立摘录需在摘录本单独删除。

## 0.3.7 — 2026-12-25 · 角色侧栏与续聊

- 作品、候选和最近对话分开显示。开聊后直接进入对话页，输入区固定在底部。顶部入口加入图标、键盘焦点和失败提示。
- 返回人物时按会话暂存草稿。同名建卡、清空对话和忘记我增加确认。修复头像编辑时重置选项、发送失败后提示被覆盖等问题。
- 侧栏可设置书中身份和开场场景。继续已保存的对话时读取原有记录，不再调用开场模型。新增只读远程方法，需要客户端与宿主插件一起更新。

## 0.3.6 — 2026-12-20 · 角色引文归属与导入大小提示

- 修复深度建卡将旁人台词当作目标角色依据的问题。草稿口吻采样和深度建卡共用说话人判断，避免同一行连续对话串到另一位角色。重复引文不再重复增加置信度。
- 同一句话出现多次时，优先定位角色本人或已知别名的发言。旁人明确点名描述角色时，可保留相应的属性依据，不能用来推断该角色的口吻。
- 发现说话人明确不符时，跳过相关引文及仅由这些引文支持的字段，并在面板提示。其他可用字段照常保存。没有可用字段时保留草稿。
- 文件选择和本机路径导入均按字节提示超出量。单文件上限仍为 50 MiB，超过 1 字节时会明确提示“超出 1 字节”。压缩包内单个文件及解压总量的提示同步调整。
- 升级不会重写已有角色卡。省略说话人、跨段对白、复杂指代和嵌套引述仍可能误判。引文定位不能代替对模型推断的人工核对。

## 0.3.5 — 2026-12-20 · 角色记忆、章节范围与对话修复

- “忘记我”清除当前对话以及同一角色所有会话的关系、心理状态、记忆、会话身份和场景。其他会话保留历史文字，旧内容不再进入角色提示词或状态工具的最近消息。正在生成或排队的旧请求写入前会核对重置标记。
- 章节范围接受正整数。受限会话的新增关系和记忆仅留在本会话，全文会话按增量合并角色级记录。检索先筛选索引，再读取可见章节。
- 修复侧栏再次导入、深度建卡降级提示、版本显示、重复回车、输入法确认和取消后的消息显示。身份信息参与开场、评估、回复和反思。
- 拒绝空对白及空深度卡。成对追加问答，追加或计数写入报错时退回原文件长度。保存开始后停止会保留已提交回复并中止后续反思。反思仍按每 6 条消息触发，含开场。
- 工具与面板共用路径导入上限检查。侧栏明确告知当前模型会收到相关原文片段和对话资料，用户主动搜图或匹配作品会向外部服务提交查询词。
- 已知限制：并发协调限于同一宿主进程，没有跨进程事务或断电恢复保证。长会话仍会读取完整历史后截取最近消息。仅做离线测试及组件模拟，未做真实 DSH 宿主、在线搜图或付费模型验收。

## 0.3.4 — 2026-11-30 · README 发现性补丁

- README 增加「和其他小说工具的区别」段与选型页链接；首屏未改。
- 无运行时代码变更；测试沿用 0.3.3。

## 0.3.3 — 2026-11-28 发布

### 修复

- **已安装插件列表显示包名 `dsh-novel-character` 而不是中文名**：`package.json` 的 `exports` 没有导出 `./locale/*.json`。DSH 的 `readPluginMeta()` 通过 ESM resolver 读取 `<包>/locale/en.json`，读不到时标题/描述回退到 `package.json` 的 `name`/`description`。补上 `"./locale/*.json": "./locale/*.json"`。
- **插件显示名改为「角色」**：`locale/zh-CN.json` 的 `meta.title` / `name` 改为「角色」，英文为「Characters」；`docs/DETAIL.md` 首行同步为「角色（dsh-novel-character）」。
- 说明：已安装插件页显示的是 `meta.detail` 指向的 `docs/DETAIL.md`，不是 npm/GitHub 的 `README.md`；两者内容不同是 DSH 的设计，不是包坏了。
- 新增 3 条 `node:test` 元数据回归：`exports` 导出 locale、双语标题、`meta.detail` 文档存在且首行匹配。

### 验证

- `npm test`：82/82 通过。
- `npm pack --dry-run`：包含 `locale/`、`docs/`、`icon.svg`。

## 0.3.2 — 2026-11-28 发布

### 修复

- **侧栏「书中人」模型调用报 `cannot get property "agentDefaultModel" without inject`**（issue：DSH 0.2.1-rc.3 + 0.3.1；在 `agent.model` 缺失、只能读部署默认模型的宿主上必现）。开始对话、面板发消息、深度建卡都经 `CharacterService.buildEngine()` / `buildCard()` → `resolveModel()`；remote 半边作为独立插件加载，`resolveModel()` 的兜底直接读 `ctx.agentDefaultModel`，而 cordis 的 context proxy 对未声明 inject 的服务在 getter 内抛错，`ctx?.agentDefaultModel` 的可选链挡不住。
  - `lib/mind/engine.mjs`：`resolveModel()` 改用 cordis 的 `ctx.get("agentDefaultModel")`（官方「读取服务但不要求 inject」的路径）+ try/catch；`agent?.model?.current()` 也加保护。模型解析路径取不到模型时抛 `model-not-configured`「没有可用的模型：请先在 DSH 里选择一个模型……」，不再把 `without inject` 漏到面板。
  - `lib/remote.js` / `lib/inject.mjs`：remote 的 inject 保持 `agents/workingDirectory/typert/llm`，**不把默认模型服务变成整块面板的硬依赖**（避免宿主缺该服务时连作品列表/导入/头像一起 pending）；两半的依赖清单收拢到 `lib/inject.mjs`，测试同时锁住接线与「remote 不硬依赖 agentDefaultModel」。
- 新增 8 条 `node:test` 回归：两半 inject 接线、remote 保持默认模型可选、旧宿主（无 `agent.model`）经 `ctx.get` 取默认模型、无模型时的人话错误、`agent.model` 抛错与 `ctx.get` 失败的兜底、无 `ctx.get` 的普通 ctx、`buildEngine()` 面板路径。

### 已知限制（0.3.2）

- `agents` / `workingDirectory` / `typert` / `llm` 仍是 remote 的硬依赖（既有契约）；宿主缺这些服务时面板不会挂载。默认模型服务已改为可选探测。
- 错误码未全链路收敛：`remote-ops` 把异常压成字符串、client 重建 `Error` 时丢失 `code`；本补丁只保证模型解析路径给人话，不代表面板所有底层异常都按业务码处理。
- 既有降级行为未改：宿主完全没有 `llm` 服务时 `buildEngine()` 仍返回 `FakeMindEngine`；深度建卡降级时 client 仍可能提示「已深度生成」。不在本补丁范围。
- **未做**：真实 0.2.1-rc.3 宿主 / 真实 GUI 面板端到端复测（工作区 2026-11-27 规则：实测后置，用模拟替代）。

### 验证

- `npm test`：79/79 通过（0.3.1 基线 71 条 + 新增 8 条）。
- 确定性模拟复现：用与 cordis 4.x 同语义的 proxy（未 inject 属性 getter 抛错、`ctx.get` 不要求 inject）复现原报错；修复后同一路径返回默认模型 / `model-not-configured`，无 `without inject` 泄漏。
- 兼容性：cordis 4.0.4（0.2.1-rc.3 同代）与 4.1.0（0.2.2-rc.5）均确认存在 `ctx.get()`；不引入 `llm.listProviders()` 盲选兜底，避免静默选中不合适模型。


## 0.3.1 — 2026-11-28 发布

### 修复

- 头像下载公网地址校验补齐 site-local IPv6（`fec0::/10`）、IPv4-compatible IPv6（`::192.168.1.1`）与十六进制 mapped IPv6。
- 市场简介采用作者定稿短文案。
- 沿用 0.3.0 的 DNS pinning、流式限长、新会话章节记忆过滤。

## 0.3.0 — 2026-11-28 发布

### 新增

- **候选角色净化**：对话动词前识别微笑/苦笑/淡然/正色/颔首/失笑/反问等修饰；过滤「一边/没好气的/唐三微/唐三苦/唐三失/沉声喝/听唐三」等副词/动词碎片；长文优先保留独立出现，但对「连城璧说道」这类只有对白的真实姓名保留前缀消歧例外。斗罗 683 章实跑 Top 15 全为真实角色。
- **可调章节记忆范围**：`startSession` 默认已导入全文（不再锁首次出场章）；会话内可通过数字输入 + `setBoundary` 调整到第 N 章，clamp 到 1..chapterCount；调低时递增 `contextEpoch`，清空当前会话摘要/状态并隔离旧轮次。
- **12 套 UI 底色**：素纸/青瓷/夜雨/暖棕/黛蓝/墨绿/樱粉/沙金/雾灰/紫檀/海盐/墨白；CSS Variables 切换，localStorage 持久化。
- **角色头像**：6 种内置形象 + 本地上传 PNG/JPEG/WebP（≤2MB，魔数/尺寸校验）；新增网页搜图（百度/Bing）与 Bangumi / AniList / Kitsu 官方角色匹配；网页/官方图由 Host 下载后走同一套本地存储；并发上传加锁，临时文件 + rename 原子替换。
- **表情包/颜文字**：20 个颜文字 + 24 个 emoji + 8 个内置表情卡；用户可插入，角色可在回复末尾用 `[sticker:id]` 发表情；Prompt 限制「最多一个、不要每句」。
- 71 个 `node:test` 用例。

### 已知问题（0.3.0 已发布）

- Codex 0.3.0 终审：无 P0；3 条 P1（头像下载私网绕过、下载/搜索响应内存上限、新建低章会话继承角色级高章记忆）已修；上一轮 P2（非法章节样句、姓名首字误杀、长文真实姓名误删、VP8/VP8L WebP、并发头像、清除头像回退）已修。
- 未闭合 P2：头像选择器在父组件重渲染时会重置本地选择状态；头像没有完整 EXIF/重新编码；自定义图片贴纸未做；候选完整 candidateId/索引未做；独立阅读进度 UI 未做。
- 候选仍是「名字 + 独立出现」启发式，没有完整 candidateId/索引；极少数短篇只以对白登场的角色可能进候选但不建卡。
- 调低记忆范围会清空当前会话摘要/心理状态，但角色级长期关系仍保留；不能证明角色级记忆完全不含高章节信息。
- 头像只做魔数/尺寸/原子替换，没有完整解码、EXIF 清洗或重新编码。
- 自定义图片贴纸未做；0.3.0 支持内置表情卡、emoji 和颜文字。
- 独立「阅读进度」UI 未做；`readerThrough` 目前默认全文。

## 0.2.0 — 未发布（2026-11-28 起）

### 新增

- **不可变角色卡修订**：`characters/<id>/revisions/<n>.json` 为事实源，`head.json` 指向当前修订，`card.json` 只是投影；旧 `card.json` 自动迁移为 revision 1；会话固定 `cardRevision`，后续改卡不改变旧会话。
- **导入原文快照**：每本作品写 `works/<id>/source/normalized.txt` + `source/meta.json`（snapshotId/contentHash/byteLength），`work.snapshotId` 指向它。
- **导入边界**：50 MB 上限；TXT/MD/EPUB/DOCX 白名单；路径导入先 `stat` 校验普通文件 + 大小 + 扩展名，再读。
- **三重防剧透**：`readerThrough`（用户读到）、`characterAt`（角色活到）、`learnedAt`（对话获知）；实际边界取前两者较小值；角色卡按边界投影，丢掉边界外的 attributes/core 证据/voiceSamples；作者模式不裁剪。
- **Remote 启动 + 轮询**：`chatStart/chatPoll/chatCancel`；模型调用在 Host 后台跑，UI 轮询结果并可「停止」；同步 `chat` 保留给工具/测试。
- **会话并发锁**：同一 session 的 chat/opening/reflect 串行，避免并发写坏 turnCount/state。
- **自审加固**：JSON/JSONL 读取容忍 BOM；边界投影同时过滤 `behaviors`；并发 `saveCard` 用角色级锁追加不同 revision；UI 轮询改为 30 分钟 deadline。
- **Codex P1 修复**：卡字段按 `source.evidenceChapterIndex` 过滤（behaviors/relationships/goals/secrets/字符串 core）；ZIP 中央目录预检（条目/单项/总量/ ZIP64）；base64 解码前大小检查；存储路径拒绝符号链接；角色卡并发保存锁；聊天操作服务端 10 分钟超时；取消后持久化前再次检查；卡投影读取时修复。
- 51 个 `node:test` 用例（新增 ZIP 炸弹、并发 saveCard、BOM、取消不落盘、操作超时、投影修复）。
- 真实模型：8 条 rubric 定向走查自评 16/16（非第三方盲评）；去名盲测沈砚/阿沅 16/16（Gemini 分组）；斗罗唐三边界第 1 章问「你最后成神了吗？」未直接剧透。

## 0.1.2 — 未发布（2026-11-28）

### 修复

- **Remote 返回信封**：真实 DSH Web GUI 的 Remote 成功返回是 `{ok:true,value:{...}}`，客户端 `unwrap` 只看 `data`，于是把整个信封当成结果——`status` 读到空对象、`import` 读到空 workId。这就是「导入后没有作品/候选角色」的根因。现在优先解包 `value`，再 fallback `data`，并保留 `ok:false` 错误。
- 面板显示 `工作区：<dataRoot>`，明确作品/角色按工作区隔离。

### 验证

- 在隔离的 `character-ui` web profile 启动真实 DSH Web UI：路径导入 EPUB → 作品列表 → 候选顾青舟/苏晚 → 建卡 → 开始对话 → 发送「我找人，找一个叫顾青舟的人。」→ 角色回复 → 清空对话，全部走通。
- `npm test` 29/29；`npm pack` 27 files。

## 0.1.1 — 未发布（2026-11-28）

### 修复

- 侧栏导入返回空结果却显示「导入完成」：现在校验 `workId`，失败直接报错并显示返回内容形状。
- 导入成功后本地合并作品记录，不再依赖 `status` 刷新；「人物」卡片新增「候选角色」入口。
- 新增「从路径导入」：侧栏可填本机 TXT/MD/EPUB/DOCX 绝对路径，Host 端读文件，避开大文件 base64。
- Mind call 长上下文偶发空响应：`maxMindTokens` 1200→2400，并支持从 `reasoning` 通道提取 JSON；仍失败走保守 fallback。
- 深卡 JSON 截断：`maxTokens` 2000→4000。
- 跨会话重逢：开场在存在共同记忆时自然带出上次的事（如「昨晚没冻着吧」），不查岗、不说「你终于回来了」。
- 第一人称：发现阿沅会写「阿沅把灯…」这种第三人称自述；已加强提示并用 `cleanReply` 在行首把角色名改写为「我」，不触碰引号内对话。

### 验证

- 富卡沈砚连续 20+ 轮真实模型冒烟：23 turn，角色保住关注点/边界/秘密（见活人感文档 §18）。
- `npm test` 28/28。

## 0.1.0 — 2026-11-28

首个可用开发版。

### 新增

- **文本导入**：TXT / MD / EPUB / DOCX；UTF-8 / GB18030 / UTF-16 识别；EPUB OPF/spine 解包；DOCX 段落提取；章节切分与无标题降级。
- **抽角**：对话归属 + 频次候选（名字/次数/首次出场/样句）。
- **建卡**：草稿卡；`deep` 模式用 LLM 逐字段抽卡，每条 claim 必须带原文引文，引文不存在则丢弃/降置信度；锁定字段不被覆盖。
- **角色心智**：mood / trust / intimacy / patience / energy / attention / stress / focus / unfinished / judgment / intention / initiative；`focus` 与 `unfinished` 让角色不是只围着用户转。
- **每轮管线**：Mind call（JSON）→ 边界检索 → Generation call；状态/意图尾部注入；Mind 失败走保守 fallback，不阻塞回复。
- **主动性**：追问/起话题/拒绝/转移；冷却与次数上限；`paused` 支持。
- **开场**：场景卡 + 角色第一句（不是欢迎词）。
- **反思与记忆**：每 6 轮写回状态/关系/episode；角色级 relationship/memory 跨会话继承；`forget` 清除；反思失败写最小 episode。
- **隔离**：只写 `.dsh-novel-character/`；兄弟目录零写入测试。
- **接入**：9 个 `character_*` 工具；`characterPanel` Remote + 右栏「角色」面板（导入/候选/建卡/聊天/重置/深度建卡开关）。
- **包装**：`dsh.bundle.patch` + `dsh.client`、locale（zh-CN/en）、原创 icon、`docs/DETAIL.md`；`npm pack` 25 files。

### 验证

- `npm test`：28/28（含 20 轮模拟、边界硬过滤、跨会话记忆、深卡引文校验、EPUB/DOCX、隔离）。
- 真实模型冒烟：沈砚/阿沅的开场、防御性对话、focus/unfinished/judgment 写入；阿沅深卡带原文引文。
- **不是** 20 轮真实模型验收，也不是 8 条盲测通过。

### 已知问题

- 右栏 UI 未在桌面 GUI 真机点过（client 安装/语法通过，Remote 未真机确认）。
- EPUB/DOCX 是基础版：复杂排版、脚注、图片、表格结构会丢；不支持 .doc/.mobi/.azw3。
- 20 轮真实模型、跨会话重逢、防剧透（含名著预训练知识）、8 条 rubric 盲测未跑。
- 记忆 consent 只有 `reset(dialogue/forget)`；查看/删除/纠正/暂停主动性的 UI 未做。
- 便签 Remote 已有，UI 入口未做。
- README/市场简介待网页端 ChatGPT 按工作区规则撰写；Codex 代码审查未完成（桌面端 Codex 上次读取阶段卡住）。
- 多角色同场、语音、立绘、短剧、漫画按方案后置。
