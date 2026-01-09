#!/usr/bin/env node

import { program } from "commander";
import inquirer from "inquirer";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import clipboardy from "clipboardy";
import { fileURLToPath } from "url";

dotenv.config();

// 在ES模块中获取 __dirname 的等效值
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

program
  .version("1.0.0")
  .description(
    "CLI Tool: Automate Figma MCP Configuration and Code Generation"
  );

program
  .command("init")
  .description("Initialize Figma MCP environment in VS Code")
  .action(async () => {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "figmaToken",
        message: "Please enter your Figma Personal Access Token:",
        validate: (input) => (input ? true : "Token cannot be empty"),
      },
      {
        type: "input",
        name: "projectPath",
        message:
          "Please enter the VS Code project root path (or press Enter to use current directory):",
        default: process.cwd(),
      },
    ]);

    const envContent = `FIGMA_PERSONAL_ACCESS_TOKEN="${answers.figmaToken}"`;
    const settingsContent = JSON.stringify(
      {
        mcpServers: {
          "Figma MCP": {
            command: "npx",
            args: [
              "-y",
              "figma-developer-mcp",
              `--figma-api-key=${answers.figmaToken}`,
              "--stdio",
            ],
          },
        },
      },
      null,
      2
    );

    // 写入 .env 文件
    fs.writeFileSync(path.join(answers.projectPath, ".env"), envContent);
    console.log("✅ Created. env file at project root.");

    // 确保 .vscode 目录存在
    const vscodeDir = path.join(answers.projectPath, ".vscode");
    if (!fs.existsSync(vscodeDir)) {
      fs.mkdirSync(vscodeDir, { recursive: true });
    }
    fs.writeFileSync(path.join(vscodeDir, "settings.json"), settingsContent);
    console.log("✅ Updated .vscode/settings.json file");
    console.log(
      "\n🎉 Initialization complete! Please restart VS Code, then use `figma-cli gen` to generate code."
    );
  });

program
  .command("gen")
  .description("Generate frontend code from Figma link using Copilot")
  .action(async () => {
    if (!process.env.FIGMA_PERSONAL_ACCESS_TOKEN) {
      console.error(
        "❌ Error: FIGMA_PERSONAL_ACCESS_TOKEN not found. Please run `figma-cli init` first."
      );
      return;
    }

    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "figmaUrl",
        message:
          'Please paste the Figma design link (obtained via "Copy link to selection"):',
        validate: (input) =>
          input.includes("https://www.figma.com/")
            ? true
            : "The link format seems to be incorrect.",
      },
      {
        type: "list",
        name: "framework",
        message: "Please select the target frontend framework:",
        choices: ["React", "Vue", "HTML/CSS", "Other"],
      },
      {
        type: "input",
        name: "componentName",
        message: "Please enter the component name (e.g., MyComponent):",
        validate: (input) => (input ? true : "Component name cannot be empty"),
      },
      {
        type: "input",
        name: "componentPath",
        message:
          "Please enter the path where the component should be generated (e.g., src/components/MyComponent):",
        default: "src/components",
        validate: (input) => (input ? true : "Component path cannot be empty"),
      },
      {
        type: "confirm",
        name: "createFolder",
        message: "Create a new folder to wrap the generated component?",
        default: true,
      },
    ]);

    // 如果选择创建文件夹，自动调整路径
    let finalPath = answers.componentPath;
    if (answers.createFolder) {
      // 确保路径以组件名文件夹结尾
      if (!finalPath.endsWith(answers.componentName)) {
        finalPath = path.join(finalPath, answers.componentName);
      }
    }
    
    const folderInstruction = answers.createFolder
      ? ` Create a new folder named "${answers.componentName}" to wrap the component.`
      : "";
    const prompt = `"${answers.figmaUrl}", \nConvert this to a ${answers.framework} component named "${answers.componentName}", Componentization and style separation are required.${folderInstruction} Generate the component at: ${finalPath}`
    await clipboardy.write(
      prompt
    );
    console.log("\n🔄 Please follow these steps:\n");
    console.log(
      `1. Ensure VS Code is running and Copilot (Agent mode) is open.`
    );
    // console.log(`2. Paste the design link into the Copilot chat:`);
    console.log(
      "2. The chat content has been copied to the clipboard. Please paste it directly into Copilot chat."
    );
    // console.log(`   ${answers.figmaUrl}`);
    // console.log(
    //   `3. Enter a prompt, for example: “Convert this to a ${answers.framework} component, Componentization and style separation are required.”`
    // );
  });

program.parse(process.argv);
