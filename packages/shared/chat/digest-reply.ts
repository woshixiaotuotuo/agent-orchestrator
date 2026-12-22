// The daemon's `orchestratorevent.DigestMarker`: a reply that starts with it is for the user's summary.
export const DIGEST_MARKER = "[digest]";

// Matches the daemon's `domain.MentionsQuestion`: a question always reaches the user, however it is marked.
const QUESTION = /？|\?[*_)\]"'”’`」』）】》〉»›]*(?:[”’」』）】》〉»›]|\s|$)/;

export const mentionsQuestion = (reply: string) => QUESTION.test(reply.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1"));

/** The text after a leading digest marker, without the gap after it, which four spaces would make a code block. */
export function withoutDigestMarker(text: string): string {
	const trimmed = text.trimStart();
	return trimmed.slice(0, DIGEST_MARKER.length).toLowerCase() === DIGEST_MARKER ? trimmed.slice(DIGEST_MARKER.length).trimStart() : text;
}

/**
 * What the chat shows of an orchestrator's reply: undefined when it is for the
 * summary only. A turn the user started (`yours`) keeps its words, less the marker.
 */
export function shownReplyText(text: string, { yours, streaming }: { yours: boolean; streaming?: boolean }): string | undefined {
	const start = text.trimStart().toLowerCase();
	// Still arriving: it may turn out to be the marker.
	if (streaming && start.length < DIGEST_MARKER.length && DIGEST_MARKER.startsWith(start)) return start ? undefined : text;
	const rest = withoutDigestMarker(text);
	if (rest === text) return text;
	return yours || mentionsQuestion(rest) ? rest : undefined;
}

type Reply = { kind: string; role?: string; text?: string; streaming?: boolean; turnId?: string };

const stripped = new WeakMap<object, object>();

/**
 * An orchestrator chat's items as it shows them (see shownReplyText). Every
 * turn that `yourTurns` does not name counts as AO's, including one whose
 * opening message is not loaded. The same array comes back when nothing changes,
 * and the same copy for the same item.
 */
export function shownDigestReplies<T extends Reply>(items: readonly T[], yourTurns: ReadonlySet<string>): readonly T[] {
	let changed = false;
	const shown: T[] = [];
	for (const item of items) {
		if (item.kind !== "message" || item.role !== "assistant" || item.text === undefined) {
			shown.push(item);
			continue;
		}
		const text = shownReplyText(item.text, { yours: item.turnId !== undefined && yourTurns.has(item.turnId), streaming: item.streaming });
		if (text === item.text) {
			shown.push(item);
			continue;
		}
		changed = true;
		if (text === undefined) continue;
		let copy = stripped.get(item) as T | undefined;
		if (!copy) stripped.set(item, (copy = { ...item, text }));
		shown.push(copy);
	}
	return changed ? shown : items;
}
