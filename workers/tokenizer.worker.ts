/// <reference lib="webworker" />
import { countTokensForModel, type AiModelId } from "@/lib/tools/ai-prompts/engine";
self.onmessage = async (event: MessageEvent<{ id: number; text: string; model: AiModelId; inputPrice: number; outputPrice: number }>) => {
  const { id, text, model, inputPrice, outputPrice } = event.data;
  try { self.postMessage({ id, result: await countTokensForModel(text, model, { inputPricePer1M: inputPrice, outputPricePer1M: outputPrice }) }); }
  catch (error) { self.postMessage({ id, error: error instanceof Error ? error.message : "Could not tokenize this text." }); }
};
