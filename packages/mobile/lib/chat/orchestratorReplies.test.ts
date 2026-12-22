import { describe, expect, it } from "vitest";
import { orchestratorItems, userTurnIds } from "./orchestratorReplies";
import type { ConversationItem } from "./types";

const message = (id: string, turnId: string, role: "user" | "assistant", text: string, origin: "human" | "automation" | "provider"): ConversationItem =>
	({ kind: "message", id, turnId, sequence: 1, revision: 0, role, origin, text, streaming: false, createdAt: "2026-12-22T00:00:00Z" });

describe("orchestratorItems", () => {
	it("keeps a streaming reply mounted and counts a relayed prompt as the user's", () => {
		const streaming = { ...message("a", "t1", "assistant", "[d", "provider"), streaming: true } as ConversationItem;
		expect(orchestratorItems([streaming], new Set())).toEqual([streaming]);
		expect([...userTurnIds([message("v", "t2", "user", "[via Grok] Status?", "automation")])]).toEqual(["t2"]);
	});

	it("leaves summary-only replies out of AO's turns and keeps the user's words", () => {
		const items = [
			message("ci", "t1", "user", "CI passed on o/r#28", "automation"),
			message("a", "t1", "assistant", "[digest] Nothing else to do.", "provider"),
			message("b", "t2", "assistant", "[digest] Should I merge it?", "provider"),
			message("ask", "t3", "user", "Status?", "human"),
			message("c", "t3", "assistant", "[digest] All green.", "provider"),
		];
		const shown = orchestratorItems(items, userTurnIds(items));
		expect(shown.map((item) => item.kind === "message" && item.text)).toEqual(["CI passed on o/r#28", "Should I merge it?", "Status?", "All green."]);
	});
});
