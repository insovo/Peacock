import { ProviderDriverKind } from "@peacock/contracts";

import azure from "../../themes/provider-icons/azure.svg";
import bedrock from "../../themes/provider-icons/bedrock.svg";
import cohere from "../../themes/provider-icons/cohere.svg";
import deepseek from "../../themes/provider-icons/deepseek.svg";
import gemini from "../../themes/provider-icons/gemini.svg";
import google from "../../themes/provider-icons/google.svg";
import kimi from "../../themes/provider-icons/kimi.svg";
import meta from "../../themes/provider-icons/meta.svg";
import minimax from "../../themes/provider-icons/minimax.svg";
import mistral from "../../themes/provider-icons/mistral.svg";
import nvidia from "../../themes/provider-icons/nvidia.svg";
import qwen from "../../themes/provider-icons/qwen.svg";
import zhipu from "../../themes/provider-icons/zhipu.svg";

type ServiceIcon = { readonly name: string } & (
  | { readonly src: string; readonly driver?: never }
  | { readonly driver: ProviderDriverKind; readonly src?: never }
);

const openai = { name: "OpenAI", driver: ProviderDriverKind.make("openai") };
const geminiIcon = { name: "Google Gemini", src: gemini };
const zhipuIcon = { name: "Zhipu AI", src: zhipu };
const qwenIcon = { name: "Alibaba Qwen", src: qwen };
const kimiIcon = { name: "Moonshot AI", src: kimi };
const azureIcon = { name: "Microsoft Azure", src: azure };
const minimaxIcon = { name: "MiniMax", src: minimax };

const serviceIcons = new Map<string, ServiceIcon>([
  ["openai", openai],
  ["openai-codex", openai],
  ["anthropic", { name: "Anthropic", driver: ProviderDriverKind.make("anthropic") }],
  ["xai", { name: "xAI", driver: ProviderDriverKind.make("grok") }],
  ["google", geminiIcon],
  ["google-gemini-cli", geminiIcon],
  ["google-vertex", { name: "Google Cloud", src: google }],
  ["deepseek", { name: "DeepSeek", src: deepseek }],
  ["alibaba", qwenIcon],
  ["alibaba-cn", qwenIcon],
  ["dashscope", qwenIcon],
  ["qwen", qwenIcon],
  ["moonshotai", kimiIcon],
  ["moonshotai-cn", kimiIcon],
  ["kimi-for-coding", kimiIcon],
  ["mistral", { name: "Mistral AI", src: mistral }],
  ["minimax", minimaxIcon],
  ["minimax-cn", minimaxIcon],
  ["zai", zhipuIcon],
  ["zhipuai", zhipuIcon],
  ["cohere", { name: "Cohere", src: cohere }],
  ["meta", { name: "Meta", src: meta }],
  ["nvidia", { name: "NVIDIA", src: nvidia }],
  ["azure", azureIcon],
  ["azure-openai-responses", azureIcon],
  ["amazon-bedrock", { name: "Amazon Bedrock", src: bedrock }],
  ["openrouter", { name: "OpenRouter", driver: ProviderDriverKind.make("openrouter") }],
  ["ollama", { name: "Ollama", driver: ProviderDriverKind.make("ollama") }],
]);

export function providerServiceIcon(service: string) {
  return serviceIcons.get(service);
}

export function resolveProviderServiceIcon(driver: ProviderDriverKind, model: string | undefined) {
  if ((driver !== "opencode" && driver !== "pi") || model === undefined) return undefined;
  const separator = model.indexOf("/");
  if (separator <= 0 || separator === model.length - 1) return undefined;
  return providerServiceIcon(model.slice(0, separator));
}
