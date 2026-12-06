<p align="center"><img src="data/notemark.svg" alt="Notemark logo" width="96"></p>

# Notemark

[![Latest release](https://img.shields.io/github/v/release/forhadkhan/notemark?label=release)](https://github.com/forhadkhan/notemark/releases/latest)
[![License](https://img.shields.io/github/license/forhadkhan/notemark?label=licence)](LICENSE)
[![Documentation](https://img.shields.io/badge/docs-notemark.forhad.me-d9531e)](https://notemark.forhad.me/)

A Notion-style Markdown editor for Linux. The rendered page is the editor: you
type into formatted text, Markdown shortcuts convert as you type, and your notes
stay as plain `.md` files on disk.

No Electron, no accounts, no sync. The application is a single Python file
driving GTK 3 and WebKitGTK, and the installed package is under 250 KB.

[![Download the latest release](https://img.shields.io/badge/Download-latest%20release-2383e2?style=for-the-badge&logo=linux&logoColor=white)](https://github.com/forhadkhan/notemark/releases/latest)

| You are on | Take |
| --- | --- |
| Debian, Ubuntu, Mint, Pop!\_OS, want updates | the [APT repository](#apt-repository-recommended) |
| Debian, Ubuntu, one-off install | `notemark_<version>_all.deb` |
| Anything else, no installation | `Notemark-<version>-x86_64.AppImage` |
| No root access, or prefer a portable tree | `notemark-<version>-linux.tar.gz` |

Commands for each are in [Installation](#installation) below.

![Notemark in page mode, light theme](docs/assets/shots/page-light.webp)

![Notemark in page mode, dark theme](docs/assets/shots/page-dark.webp)

## Features

- **Page mode.** A WYSIWYG editor over Markdown. Headings stay headings while
  you write, and nothing re-renders or shifts under the cursor.
- **Markdown shortcuts.** `# ` for a heading, `- ` for a bullet, `1. ` for a
  numbered item, `[] ` for a task, `> ` for a quote, ` ``` ` for code and `---`
  for a horizontal rule. Enter on an empty line leaves a list, quote or code
  block.
- **Links work like Notion.** Click a link to open it (`Ctrl`+click opens it at
  once). Hover a link, or put the caret in it, for a small popover with open, copy,
  edit and unlink. `Ctrl+K` adds or edits a link, pasting a URL over selected text
  links it, and a bare URL or e-mail address followed by a space becomes a link.
- **Source and split modes.** Edit raw Markdown, or both views side by side with
  two-way synchronisation. The editor can sit left, right, above or below the page.
- **Tabs.** Every file opens in its own tab and keeps its own view, cursor,
  scroll position and undo history. Drag to reorder, middle-click to close, and
  right-click for more. Open a file or move a tab into a new window when you want
  two side by side.
- **CSV and TSV files** open as an editable table: add, delete and move rows and
  columns, sort and filter, paste a block of cells, and switch to the raw text.
- **MDX and frontmatter.** `.mdx` files open in source mode; in page mode their
  imports, exports, JSX components, `{expressions}` and comments are read-only
  blocks and chips, saved back exactly as written. A leading `---` frontmatter
  block (Markdown or MDX) shows as a properties card and is kept byte for byte.
- **Copy** the document text, the file path, or the file itself (to paste it into
  a file manager) from the menu.
- **Settings** (`Ctrl+,`) for the theme, source editor size, default view, split
  layout, the status bar, and reopening your files on the next launch.
- **Light and dark themes.** Follows the desktop colour scheme on first launch,
  and remembers your choice after that.
- **Zoom** from 50 to 300 percent, with the toolbar, keyboard, or Ctrl and the
  scroll wheel.
- **Task checkboxes** are clickable and rewrite the underlying Markdown.
- **HTML export** to a self-contained file with styles inlined.
- Word and character count, an unsaved-changes guard, and registration as a
  handler for `.md` files.

## Installation

Notemark needs Python 3.8 or newer, PyGObject, GTK 3 and WebKitGTK 4.1. Every
mainstream desktop Linux ships these; the Debian package pulls them in
automatically.

### APT repository (recommended)

Add the signed repository once and Notemark updates with the rest of your
system. This works on Debian, Ubuntu, Linux Mint, Pop!\_OS and other derivatives.

```bash
curl -fsSL https://notemark.forhad.me/apt/notemark.gpg | sudo tee /usr/share/keyrings/notemark.gpg > /dev/null
echo "deb [signed-by=/usr/share/keyrings/notemark.gpg] https://notemark.forhad.me/apt stable main" | sudo tee /etc/apt/sources.list.d/notemark.list
sudo apt update && sudo apt install notemark
```

Update later with `sudo apt update && sudo apt upgrade`. To remove it, run
`sudo apt remove notemark` and delete `/etc/apt/sources.list.d/notemark.list`
and `/usr/share/keyrings/notemark.gpg`. The repository is signed with the key
published at `apt/notemark.asc`, and the package is architecture independent, so
it installs on any CPU.

### Debian package

Download `notemark_<version>_all.deb` from the
[latest release](https://github.com/forhadkhan/notemark/releases/latest) and
install it:

```bash
sudo apt install ./notemark_0.3.1_all.deb
```

### AppImage

Download `Notemark-<version>-x86_64.AppImage`, make it executable and run it:

```bash
chmod +x Notemark-0.3.1-x86_64.AppImage
./Notemark-0.3.1-x86_64.AppImage
```

The AppImage carries Notemark itself and uses GTK, WebKitGTK and PyGObject from
the host system. If they are missing it prints the exact package names to
install for your distribution.

### Portable tarball

Download `notemark-<version>-linux.tar.gz` for a build that runs in place or
installs without root:

```bash
tar -xzf notemark-0.3.1-linux.tar.gz
cd notemark-0.3.1
./notemark sample.md          # run without installing
./install.sh                  # or install into ~/.local
sudo ./install.sh /usr/local  # or system-wide
```

Run `./uninstall.sh` with the same prefix to remove it.

### From source

```bash
git clone https://github.com/forhadkhan/notemark.git
cd notemark
make run FILE=sample.md
```

Runtime dependencies, by distribution:

| Distribution   | Command                                                              |
| -------------- | -------------------------------------------------------------------- |
| Debian, Ubuntu | `sudo apt install python3-gi gir1.2-gtk-3.0 gir1.2-webkit2-4.1`       |
| Fedora         | `sudo dnf install python3-gobject gtk3 webkit2gtk4.1`                 |
| Arch           | `sudo pacman -S python-gobject gtk3 webkit2gtk-4.1`                   |
| openSUSE       | `sudo zypper install python3-gobject gtk3 libwebkit2gtk-4_1-0`        |

## Usage

Open files from the toolbar (pick several at once), or pass them on the command
line:

```bash
notemark notes.md data.csv
```

### MDX and frontmatter

An `.mdx` file opens in source mode, since MDX is code as well as prose; switch
to page mode with `Ctrl+1` to write the Markdown parts as usual. Choosing a view
while an MDX file is open does not change the default view for new tabs, and
"Save as" with another extension changes the file type but not the view. In page
mode, `import`/`export` lines, JSX components, `{expressions}` and `<!-- -->`
comments are read-only blocks (or chips, inside a line) and go back into the
file unchanged; a `{`, `}` or `<` you type as text is saved escaped (`\{`). A
frontmatter block at the top of a Markdown or MDX file shows as a card of its
properties and is written back byte for byte. Try it with `sample.mdx`.

### Keyboard shortcuts

| Shortcut                          | Action                                   |
| --------------------------------- | ---------------------------------------- |
| `Ctrl+N` or `Ctrl+T`              | New tab                                  |
| `Ctrl+Shift+N`                    | New window                               |
| `Ctrl+O`, `Ctrl+S`                | Open, save                               |
| `Ctrl+Shift+S`                    | Save as                                  |
| `Ctrl+W`                          | Close tab                                |
| `Ctrl+Tab`, `Ctrl+Shift+Tab`      | Next, previous tab                       |
| `Alt+1` to `Alt+9`                | Go to a tab (9 is the last)              |
| `Ctrl+Shift+C`                    | Copy the file path                       |
| `Ctrl+,`                          | Settings                                 |
| `Ctrl+Z`, `Ctrl+Shift+Z`, `Ctrl+Y` | Undo, redo                              |
| `Ctrl+1`, `Ctrl+2`, `Ctrl+3`      | Page, source, split mode                 |
| `Ctrl+E`                          | Toggle page and source                   |
| `Ctrl+Shift+L`                    | Toggle dark mode                         |
| `Ctrl++`, `Ctrl+-`, `Ctrl+0`      | Zoom in, out, reset                      |
| `Ctrl` and scroll                 | Zoom                                     |
| `Ctrl+B`, `Ctrl+I`, `` Ctrl+` ``  | Bold, italic, inline code                |
| `Ctrl+K`, `Ctrl+Shift+X`          | Add or edit a link, strikethrough        |
| `Tab`, `Shift+Tab`                | Indent, outdent a list item              |
| `Shift+Enter`                     | Line break within a block                |
| Click a link                      | Open it (hover for edit, copy, unlink)   |
| `Ctrl+Q`                          | Quit                                     |

Settings are stored in `~/.config/notemark/settings.json`, and the files that
were open when you quit in `~/.config/notemark/session.json`. Only saved files
are reopened; an untitled tab is not.

## How it works

The window, header bar, file dialogs, zoom, theme and keyboard shortcuts are
GTK 3. The document itself is a WebKitGTK view loading `ui/index.html` from the
installed directory.

In page mode the rendered article is `contenteditable`. Markdown is converted to
HTML by [marked](https://github.com/markedjs/marked) when a file is loaded, and
the edited DOM is converted back to Markdown by
[Turndown](https://github.com/mixmark-io/turndown) on a short debounce, flushed
before every save. A hidden textarea holds the canonical Markdown, which is what
source mode edits directly.

The page is never re-rendered while you type, which is what keeps the cursor and
layout stable.

| Path                | Purpose                                                    |
| ------------------- | ---------------------------------------------------------- |
| `notemark.py`       | GTK application: window, dialogs, settings, zoom, theme     |
| `ui/`               | The editor page: markup, styles and editing logic          |
| `ui/vendor/`        | Bundled marked, Turndown and the Turndown GFM plugin       |
| `data/`             | Desktop entry, icon and the MDX MIME type                   |
| `packaging/`        | Build scripts for the Debian package, AppImage and tarball  |
| `tests/`            | Editor test suite driven through a headless WebKit view     |

## Building

```bash
make deb        # dist/notemark_<version>_all.deb
make appimage   # dist/Notemark-<version>-x86_64.AppImage
make tarball    # dist/notemark-<version>-linux.tar.gz
make dist       # all three
```

Building the Debian package needs `dpkg-deb`. Building the AppImage downloads
`appimagetool` into `build/tools` on first use.

`make install` performs a plain prefix install and honours `PREFIX` and
`DESTDIR`, so distribution packaging can use it directly.

### Publishing the site and the APT repository

`docs/` is the documentation site and `packaging/publish-pages.sh` publishes it
together with the signed APT repository to the `gh-pages` branch, which GitHub
Pages serves. Create the repository signing key once with
`packaging/build-apt-repo.sh --init-key` (it lives in
`~/.config/notemark-apt/gnupg`, outside the repository), then:

```bash
make pages            # build the deb and commit the site to a local gh-pages branch
make pages PUSH=1     # ...and push it
```

Older package versions stay in the pool, so a previous release can still be
installed with `apt install notemark=<version>`.

## Testing

```bash
make test
```

The suite loads the editor into an offscreen WebKit view and drives it the way a
person would, then asserts on the Markdown that comes back out. It covers the
typing shortcuts, list and quote and code block behaviour, checkbox
synchronisation, inline formatting, paste, split-mode synchronisation, HTML
sanitisation, round-trip fidelity and the CSV table. An X display is required; on
a headless machine run `xvfb-run -a python3 tests/test_editor.py`.

`tests/test_keys.py` starts the whole application and presses real keys through
the X server (XTEST), to check the shortcuts end to end: undo and redo, bold and
italic, indent, modes, tabs, zoom and save. Fake key presses go to whatever has
focus, so it runs inside its own private Xvfb server (`xvfb-run`, from the `xvfb`
package) and never on your desktop. It also needs `libXtst`, and skips itself
without them:

```bash
python3 tests/test_keys.py
```

If a test run stops with "GDK is not able to create a GL context", set
`WEBKIT_DISABLE_COMPOSITING_MODE=1` as above.

## Limitations

- A file you only read is never rewritten. Once you edit it in page mode the
  whole document is re-serialised, so alternative syntax is normalised: `*`
  bullets become `-`, setext headings become `#`, and reference links become
  inline links. This suits notes, not round-tripping someone else's carefully
  formatted Markdown.
- Tables render and can be edited cell by cell, but there is no table editing
  interface.
- Typing `**bold**` as literal syntax is escaped rather than converted. Use
  `Ctrl+B` in page mode, or write in source mode.
- The AppImage depends on host GTK and WebKitGTK rather than bundling them.

## Author

Notemark is written and maintained by
[Forhad Khan](https://forhadkhan.com)
([@forhadkhan](https://github.com/forhadkhan) on GitHub). Documentation:
<https://notemark.forhad.me/>. Bug reports and ideas are welcome in
the [issue tracker](https://github.com/forhadkhan/notemark/issues).

## Licence

MIT. See [LICENSE](LICENSE).

Bundled libraries, all MIT licensed, with their licence texts in `ui/vendor`:
[marked](https://github.com/markedjs/marked),
[Turndown](https://github.com/mixmark-io/turndown) and
[turndown-plugin-gfm](https://github.com/mixmark-io/turndown-plugin-gfm).
