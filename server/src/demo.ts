import type { DecisionRequest } from "../../shared/types.ts";

export const demoUser = (): string => process.env.DEMO_USER ?? "dhruva.secondthought.eth";

// Judge mode only works for the demo account. Any other account asking for it gets the real market.
export const isDemoUser = (name: string): boolean => name === demoUser();
export const isDemoCalm = (req: Pick<DecisionRequest, "demoCalm" | "userEnsName">): boolean => !!req.demoCalm && isDemoUser(req.userEnsName);

// Gate for POST /demo/friend: unknown request 404, any account but the demo account 403, a closed request 400.
export function demoFriendGate(d: { ensName: string; decision: { decision: string; outcome?: unknown } } | undefined): { status: number; error: string } | undefined {
  if (!d) return { status: 404, error: "unknown requestId" };
  if (!isDemoUser(d.ensName)) return { status: 403, error: "Demo friend only answers for the demo account." };
  if (d.decision.decision !== "NEEDS_APPROVAL" || d.decision.outcome) return { status: 400, error: "That request is not open." };
}
