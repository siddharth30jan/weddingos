import { apiRequest } from "../api/http";
import type { CreateWeddingInput, Wedding, WeddingService } from "./types";

export type { CreateWeddingInput, Wedding } from "./types";

export const weddingService: WeddingService = {
  async create(input: CreateWeddingInput) {
    const { wedding } = await apiRequest<{ wedding: Wedding }>("POST", "/weddings", input);
    return wedding;
  },
  async setActive(weddingId: string) {
    await apiRequest<{ weddingId: string }>("POST", "/weddings/active", { weddingId });
  },
};
