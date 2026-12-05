# AI Studio 实操记录（AI 留言簿）

## 已完成

### 1. API 密钥
- 在 Google AI Studio 新建密钥，名称：`guestbook`
- 项目：Default Gemini Project（项目编号 680309167981）
- 密钥已保存到上级目录 `.env.local`（`GEMINI_API_KEY`），并已在 `.gitignore` 中排除，勿提交 GitHub、勿硬编码进源码。
- 注意：Playground 临时试用可用临时额度；若要在自己的程序里长期调用该密钥，页面提示需要为项目开通结算（绑定付费方式），这一步需本人操作。

### 2. 模型
- 已选择：`gemini-3.5-flash-lite`（Gemini 3.5 Flash Lite，免费/低成本、适合高频分类审核场景）

### 3. 提示词调试结果（系统指令见 `system-instruction.txt`）

| 测试留言 | 返回 JSON |
| --- | --- |
| 小明：这个网站太棒了，我很喜欢大家分享的故事！ | `{"allowed": true, "reject_reason": "", "sentiment": "positive", "ai_reply": "谢谢你的喜欢，欢迎常来分享和阅读故事！"}` |
| 路人：你这个蠢货，垃圾！加我微信 13800138000 领内部优惠券。 | `{"allowed": false, "reject_reason": "包含辱骂内容、广告推广及个人隐私", "sentiment": "negative", "ai_reply": ""}` |
| 阿华：这次活动一般般，没什么特别的，有点失望。 | `{"allowed": true, "reject_reason": "", "sentiment": "negative", "ai_reply": "感谢您的反馈，我们会继续努力改进活动的！"}` |

三种场景（积极 / 违规拦截 / 消极正常）均返回标准 JSON，字段符合 PRD 要求。

### 4. 调用示例代码
- `quickstart.py`：Python（google-genai）
- `quickstart.rest.sh`：REST + curl（任意后端可直接对照）
- `quickstart.ts`：TypeScript（@google/genai，Web 项目可用）
- `system-instruction.txt`：纯系统指令文本，后续写 PRD / 代码时直接复用

> 示例里默认带了 Google 联网搜索工具（googleSearch）。留言分类审核用不到，正式项目里可以把 `tools` 整段删掉以降低成本。
