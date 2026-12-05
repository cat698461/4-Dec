// To run this code you need to install the following dependencies:
// npm install @google/genai mime
// npm install -D @types/node

import {
  GoogleGenAI,
  ThinkingLevel,
} from '@google/genai';

async function main() {
  const ai = new GoogleGenAI({
    apiKey: process.env['GEMINI_API_KEY'],
  });
  // 注意：分类/审核场景不需要联网搜索，下面的 googleSearch 工具可删除。
  const tools = [
    {
      googleSearch: {
      },
    },
  ];
  const config = {
    thinkingConfig: {
      thinkingLevel: ThinkingLevel.MINIMAL,
    },
    audioTranscriptionConfig: {
    },
    tools,
    systemInstruction: [
      {
        text: `你是留言簿的内容审核与回复助手。用户会给你一条访客留言（昵称 + 留言内容）。请完成以下任务，并且只输出一个 JSON 对象，不要输出多余文字、注释或 Markdown 代码块。\n\n字段说明：\n- allowed：布尔值。若留言包含辱骂/人身攻击、垃圾广告/推广、或泄露个人隐私信息（手机号、住址、身份证号等），则为 false；否则为 true。\n- reject_reason：字符串。allowed 为 false 时，用简短中文说明拒绝原因（如“包含辱骂内容”“疑似广告推广”“泄露个人隐私”）；allowed 为 true 时为空字符串 \"\"。\n- sentiment：字符串，取值只能是 \"positive\"（积极）、\"neutral\"（中立）、\"negative\"（消极）之一。\n- ai_reply：字符串。allowed 为 true 时，生成一条不超过 30 个汉字的友好简短回复；allowed 为 false 时为空字符串 \"\"。\n\n输出格式示例：\n{\"allowed\": true, \"reject_reason\": \"\", \"sentiment\": \"positive\", \"ai_reply\": \"谢谢你的留言，欢迎常来！\"}`,
      },
    ],
  };
  const model = 'gemini-3.5-flash-lite';
  const contents = [
    {
      role: 'user',
      parts: [
        {
          text: `INSERT_INPUT_HERE`,
        },
      ],
    },
  ];

  const response = await ai.models.generateContentStream({
    model,
    config,
    contents,
  });
  for await (const chunk of response) {
    if (chunk.text) {
      console.log(chunk.text);
    }
  }
}

main();
