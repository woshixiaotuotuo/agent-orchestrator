import { createContext, useContext, useMemo } from "react";
import { shownDigestReplies, shownReplyText } from "../../../shared/chat/digest-reply";
import { isAutomationSteer } from "./timelineModel";
import type { ConversationItem, ConversationMessage } from "./types";

/** The turns the user started or wrote into, where a digest marker is only removed. */
export function userTurnIds(items: readonly ConversationItem[]): ReadonlySet<string> {
	const isUsers = (item: ConversationItem) => item.kind === "message"
		? item.role === "user" && (item.origin === "human" || (item.origin === "automation" && item.authoredByUser === true))
		: item.detail?.event === "steer" && item.detail.origin !== "automation" && !isAutomationSteer(item.detail);
	return new Set(items.flatMap((item) => (item.turnId && isUsers(item) ? [item.turnId] : [])));
}

/** The user's turns in an orchestrator's chat; null in any other chat, where replies show as written. */
export const OrchestratorUserTurns = createContext<ReadonlySet<string> | null>(null);

export function useOrchestratorUserTurns(items: readonly ConversationItem[], orchestrator: boolean): ReadonlySet<string> | null {
	const signature = orchestrator ? [...userTurnIds(items)].join("\n") : null;
	return useMemo(() => (signature === null ? null : new Set(signature ? signature.split("\n") : [])), [signature]);
}

export const orchestratorItems = (items: readonly ConversationItem[], yourTurns: ReadonlySet<string> | null): readonly ConversationItem[] =>
	yourTurns ? shownDigestReplies(items, yourTurns) : items;

/** A reply's text as its chat shows it: applied to text that arrives after its item was read, too. */
export function useShownReplyText(message: Pick<ConversationMessage, "turnId" | "streaming">, written: string): string {
	const yourTurns = useContext(OrchestratorUserTurns);
	if (!yourTurns) return written;
	const yours = message.turnId !== undefined && yourTurns.has(message.turnId);
	return shownReplyText(written, { yours, streaming: message.streaming }) ?? "";
}
