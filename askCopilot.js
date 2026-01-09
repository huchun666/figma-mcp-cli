// 注意：这段代码需要在VS Code扩展环境中运行
// const vscode = require("vscode");
import vscode from "vscode";

async function askCopilot(prompt) {
  // 获取可用的语言模型（通常是Copilot）
  const lm = await vscode.lm.selectChatModels({
    vendor: "github",
    family: "copilot",
  });
  if (lm.length === 0) {
    vscode.window.showErrorMessage("未找到可用的Copilot模型。");
    return;
  }
  const chatModel = lm[0];

  // 创建对话消息
  const messages = [vscode.LanguageModelChatMessage.User(prompt)];

  try {
    // 发起请求并获取响应流
    const response = await chatModel.sendRequest(messages, {});
    let fullResponse = "";
    for await (const fragment of response.text) {
      fullResponse += fragment;
    }
    return fullResponse;
  } catch (error) {
    vscode.window.showErrorMessage(`Copilot请求失败: ${error.message}`);
    return null;
  }
}

// 使用示例：将Figma文本发送给Copilot并请求生成代码
(async () => {
  const figmaText = await getFigmaTextContent(
    "YOUR_FILE_KEY",
    "0:1,0:2",
    "YOUR_ACCESS_TOKEN"
  );
  if (figmaText) {
    const prompt = `请根据以下Figma设计稿中的文本信息，生成一个React组件的JSX代码，使用Tailwind CSS样式。设计稿信息如下：\n${figmaText}`;
    const code = await askCopilot(prompt);
    if (code) {
      // 将生成的代码写入文件
      const fs = require("fs");
      fs.writeFileSync("./GeneratedComponent.jsx", code);
      vscode.window.showInformationMessage("组件代码已生成！");
    }
  }
})();
