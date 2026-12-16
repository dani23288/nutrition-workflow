import { GoogleGenAI } from "@google/genai";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Environment } from "../environment.types";
import { extractionErrors, providerException } from "./extraction.errors";
import { instructions, responseJsonSchema } from "./gemini.consts";
import type { MealInput } from "../../../shared/meal/meal.types";

@Injectable()
export class GeminiClient {
  private readonly client?: GoogleGenAI;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(config: ConfigService<Environment, true>) {
    this.model = config.get("GEMINI_MODEL", { infer: true });
    this.timeoutMs = config.get("GEMINI_TIMEOUT_MS", { infer: true });
    const apiKey = config.get("GEMINI_API_KEY", { infer: true });

    // Keep health checks available before a developer configures Gemini.
    if (apiKey) {
      this.client = new GoogleGenAI({
        apiKey,
        // Each submission gets one attempt against the free quota.
        httpOptions: { retryOptions: { attempts: 1 } },
      });
    }
  }

  ensureConfigured() {
    if (!this.client) throw extractionErrors.missingKey();
  }

  async generate(input: MealInput) {
    this.ensureConfigured();

    const signal = AbortSignal.timeout(this.timeoutMs);
    let response;
    try {
      response = await this.client!.models.generateContent({
        model: this.model,
        contents: [{ role: "user", parts: [input] }],
        config: {
          systemInstruction: instructions,
          responseMimeType: "application/json",
          responseJsonSchema,
          abortSignal: signal,
        },
      });
    } catch (error) {
      throw providerException(error, signal.aborted);
    }

    return response.text ?? "";
  }
}
