import { describe, expect, it } from "vitest";
import { gardenAnswerSchema, gardenBalanceSchema } from "./garden-contracts";

describe("garden RPC JSON contracts", () => {
  it("validates balances and rejects missing or nonnumeric balances", () => {
    expect(gardenBalanceSchema.parse({ money: 80, garden_spent: 20 })).toEqual({ money: 80, garden_spent: 20 });
    expect(gardenBalanceSchema.safeParse(undefined).success).toBe(false);
    expect(gardenBalanceSchema.safeParse({ money: "80", garden_spent: 20 }).success).toBe(false);
  });
  it("validates the challenge object and rejects unrelated grading arrays", () => {
    expect(gardenAnswerSchema.parse({ correct: true, streak: 1, completed: true })).toEqual({ correct: true, streak: 1, completed: true });
    expect(gardenAnswerSchema.safeParse([{ correct_indexes: [0], is_correct: true, reward: 1 }]).success).toBe(false);
  });
});