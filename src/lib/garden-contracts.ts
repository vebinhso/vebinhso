import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { z } from "zod";

// Contracts from 0003_garden_lifecycle.sql and 0004_garden_challenges.sql.
// These migrations are pending in Cloud; keep generated database types intact.
type GardenDatabase = Omit<Database, "public"> & {
  public: Omit<Database["public"], "Functions"> & {
    Functions: Database["public"]["Functions"] & {
      garden_remove_wilted: { Args: { plant: string }; Returns: Json };
      garden_challenge_start: { Args: { kind: string; plant: string | null }; Returns: undefined };
      garden_challenge_answer: { Args: { qid: string; selected: number }; Returns: Json };
      garden_challenge_purchase: { Args: { item: string; plant: string | null }; Returns: Json };
    };
  };
};

// Same authenticated client and RLS; only the pending RPC contract is extended.
// Missing database functions still return errors, never simulated success.
export function gardenRpcClient(client: SupabaseClient<Database>) {
  return client as unknown as SupabaseClient<GardenDatabase>;
}

export const gardenBalanceSchema = z.object({ money: z.number(), garden_spent: z.number() });
export const gardenAnswerSchema = z.object({ correct: z.boolean(), streak: z.number().int(), completed: z.boolean() });