/**
 * user-snippet
 *
 * Gives the agent a tool to hand the user a code snippet to run manually,
 * for the cases where the agent itself cannot run it (permission issues,
 * the target machine is elsewhere, needs an interactive TTY, etc.).
 *
 * The snippet is shown in a custom TUI view with syntax highlighting.
 * Press `c` to copy it to the clipboard, `enter`/`esc`/`q` to dismiss.
 *
 * In non-TUI modes the snippet is returned as plain text (no clipboard).
 */

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { copyToClipboard, DynamicBorder, highlightCode } from "@earendil-works/pi-coding-agent";
import { Type } from "typebox";
import { Container, Key, Text, matchesKey, truncateToWidth, type Component } from "@earendil-works/pi-tui";

const Params = Type.Object({
	code: Type.String({ description: "The code snippet for the user to run. Provide it exactly as it should be executed." }),
	language: Type.String({
		description: 'Language/shell for syntax highlighting, e.g. "bash", "python", "powershell", "sql". Defaults to "bash".',
		default: "bash",
	}),
	reason: Type.String({
		description: "Short note on WHY the user must run this themselves (e.g. 'runs on the remote DB host', 'needs sudo TTY'). Shown above the snippet.",
		default: "",
	}),
});

type SnippetResult = { copied: boolean };

export default function userSnippet(pi: ExtensionAPI) {
	pi.registerTool({
		name: "user_snippet",
		label: "User Snippet",
		description:
			"Hand the user a code snippet to run manually. Use this whenever you would otherwise paste a command in chat that the user has to execute themselves — e.g. the command must run on a different machine, needs privileges/TTY you don't have, or is intentionally user-run. Do NOT use this for commands you can run yourself via the bash tool.",
		promptSnippet: "hand the user a snippet to run manually (c copies it)",
		promptGuidelines: [
			"Use user_snippet to hand the user a command/snippet they must run themselves (different machine, needs privileges/TTY, or otherwise outside this agent). For anything you can run via bash yourself, use bash instead.",
		],
		parameters: Params,
		async execute(_toolCallId, params, _signal, _onUpdate, ctx) {
			const code = params.code;
			const lang = params.language || "bash";
			const reason = params.reason || "";

			// Non-interactive fallback: just return the snippet as text.
			if (ctx.mode !== "tui") {
				return {
					content: [{
						type: "text",
						text: `Snippet for you to run${reason ? ` (${reason})` : ""}:\n\n\`\`\`${lang}\n${code}\n\`\`\`\n\n(Copy it manually — clipboard copy needs TUI mode.)`,
					}],
					details: { copied: false, language: lang } as Record<string, unknown>,
				};
			}

			const result = await ctx.ui.custom<SnippetResult | null>((tui, theme, _kb, done) => {
				const highlighted = highlightCode(code, lang);
				let copied = false;
				let hint = theme.fg("dim", "  c copy to clipboard • enter/esc/q done");

				const codeBlock: Component = {
					render: (w: number) => {
						const inner = Math.max(0, w - 2); // 1-char left/right pad
						return ["", ...highlighted.map((ln) => ` ${truncateToWidth(ln, inner)}`), ""];
					},
					invalidate: () => {},
				};

				const hintText = new Text(hint, 1, 0);
				const container = new Container();
				container.addChild(new DynamicBorder((s: string) => theme.fg("accent", s)));
				if (reason) container.addChild(new Text(theme.fg("muted", ` ${reason}`), 1, 0));
				container.addChild(codeBlock);
				container.addChild(hintText);
				container.addChild(new DynamicBorder((s: string) => theme.fg("accent", s)));

				return {
					render: (w: number) => container.render(w),
					invalidate: () => container.invalidate(),
					handleInput: (data: string) => {
						if (matchesKey(data, "c")) {
							// Fire-and-forget; handleInput is sync per the Component contract.
							copyToClipboard(code)
								.then(() => {
									copied = true;
									hintText.setText(theme.fg("success", "  Copied to clipboard! enter/esc/q to close"));
									tui.requestRender();
								})
								.catch(() => {
									hintText.setText(theme.fg("warning", "  Clipboard copy failed — copy manually"));
									tui.requestRender();
								});
						} else if (matchesKey(data, Key.enter) || matchesKey(data, Key.escape) || matchesKey(data, "q")) {
							done({ copied });
						}
					},
				};
			});

			const copied = result?.copied === true;
			return {
				content: [{
					type: "text",
					text: copied
						? "Snippet shown to user and copied to their clipboard."
						: "Snippet shown to user (not copied to clipboard).",
				}],
				details: { copied, language: lang } as Record<string, unknown>,
			};
		},
	});
}
