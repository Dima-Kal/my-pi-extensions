# my-pi-extensions

Personal pi extensions. Each subdir in `extensions/` is one extension.

## Install

Symlink each extension into pi's global extensions dir. From repo root:

```bash
ln -sf "$(pwd)/extensions/user-snippet.ts" ~/.pi/agent/extensions/user-snippet.ts
```

Then in pi: `/reload` (or restart).

## Uninstall

```bash
rm ~/.pi/agent/extensions/user-snippet.ts
```

## Extensions

### user-snippet

Tool `user_snippet` — hands user a code snippet to run manually (perm/TTY/remote-machine cases). TUI view with syntax highlighting, `c` copies to clipboard, `enter`/`esc`/`q` dismiss. Non-TUI → plain text.

**Clipboard note:** requires OSC 52-capable terminal (kitty, alacritty, iTerm2, WezTerm, **Ghostty**) over SSH, or local clipboard tools (`pbcopy`/`wl-copy`/`xclip`). macOS Terminal.app does NOT support OSC 52.
