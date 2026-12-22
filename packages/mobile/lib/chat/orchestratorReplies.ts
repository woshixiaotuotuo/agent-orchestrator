import { createContext, useContext, useMemo } from "react";
import { shownDigestReplies, shownReplyText } from "../../../shared/chat/digest-reply";
import { isAutomationSteer } from "./timelineModel";
import type { ConversationItem, ConversationMessage } from "./types";

export function userTurnIds(items: readonly ConversationItem[]): ReadonlySet<string> {
	const isUsers = (item: ConversationItem) => item.kind === "message"
		? item.role === "user" && (item.origin === "human" || (item.origin === "automation" && item.authoredByUser === true))
		: item.detail?.event === "steer" && item.detail.origin !== "automation" && !isAutomationSteer(item.detail);
	return new Set(items.flatMap((item) => (item.turnId && isUsers(item) ? [item.turnId] : [])));
}

export const OrchestratorUserTurns = createContext<ReadonlySet<string> | null>(null);

export function useOrchestratorUserTurns(items: readonly ConversationItem[], orchestrator: boolean): ReadonlySet<string> | null {
	const signature = orchestrator ? [...userTurnIds(items)].join("\n") : null;
	return useMemo(() => (signature === null ? null : new Set(signature ? signature.split("\n") : [])), [signature]);
}

export const orchestratorItems = (items: readonly ConversationItem[], yourTurns: ReadonlySet<string> | null): readonly ConversationItem[] =>
	yourTurns ? shownDigestReplies(items, yourTurns) : items;

export function useShownReplyText(message: Pick<ConversationMessage, "turnId" | "streaming">, written: string): string {
	const yourTurns = useContext(OrchestratorUserTurns);
	if (!yourTurns) return written;
	const yours = message.turnId !== undefined && yourTurns.has(message.turnId);
	return shownReplyText(written, { yours, streaming: message.streaming }) ?? "";
}
