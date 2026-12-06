// Builds docs/DigiApp_Launcher_Quick_Start.docx (4 pages, same format as the RigPanel Quick Start).
// Usage: node tools/make_quick_start.js      (needs: npm install docx)
// Version and build date come from digiapp/__init__.py, pictures from tools/guide_shots.
// Then save it as docs/DigiApp_Launcher_Quick_Start.pdf - only the PDF goes in git.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, Footer,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType, LevelFormat, PageNumber,
  ExternalHyperlink,
} = require('docx');

const REPO = process.argv[2] || path.join(__dirname, '..');
const OUT = process.argv[3] || path.join(REPO, 'docs', 'DigiApp_Launcher_Quick_Start.docx');
const SHOTS = path.join(REPO, 'tools', 'guide_shots');
const initSrc = fs.readFileSync(path.join(REPO, 'digiapp', '__init__.py'), 'utf8');
const VER = initSrc.match(/__version__ = '([^']+)'/)[1];
const BUILD = initSrc.match(/BUILD_DATE = '([^']+)'/)[1];

const NAVY = '1C3553', RED = '8F131A', GREY = '555555', CAP = '666666', LINE = 'C5CDD6';
const FULL = 10080; // text width, 0.75 in margins on US Letter
const RELEASES = 'https://github.com/HamRadioMadeSimple/DigiApp-Launcher/releases/latest';
const ISSUES = 'https://github.com/HamRadioMadeSimple/DigiApp-Launcher/issues';

// "**bold** plain" -> runs
function runs(text, extra) {
  return text.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(t =>
    t.startsWith('**') ? new TextRun(Object.assign({ text: t.slice(2, -2), bold: true }, extra || {}))
                       : new TextRun(Object.assign({ text: t }, extra || {})));
}
const p = (text, opts) => new Paragraph(Object.assign({ spacing: { after: 120 }, children: runs(text) }, opts || {}));
const h1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const h2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
let listNo = 0;
function steps(items) {
  const ref = 'steps' + (listNo++);
  numberingConfigs.push({ reference: ref, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.',
    alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 360 } } } }] });
  return items.map(t => new Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 60 }, children: runs(t) }));
}
const bullets = items => items.map(t => new Paragraph({ numbering: { reference: 'bullets', level: 0 },
  spacing: { after: 60 }, children: runs(t) }));
const code = lines => lines.map(l => new Paragraph({ shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'EEF2F6' },
  indent: { left: 360 }, children: [new TextRun({ text: l, font: 'Consolas', size: 19 })] }));
function image(file, widthIn, caption) {
  const buf = fs.readFileSync(path.join(SHOTS, file));
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  const out = [new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 60 }, keepNext: true,
    children: [new ImageRun({ type: 'png', data: buf, transformation: { width: widthIn * 96, height: Math.round(widthIn * 96 * h / w) } })] })];
  if (caption) out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: caption, italics: true, color: CAP, size: 18 })] }));
  return out;
}

const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border };
const margins = { top: 60, bottom: 60, left: 100, right: 100 };
function table(widths, header, rows) {
  const cell = (t, w, head) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders, margins,
    shading: head ? { type: ShadingType.CLEAR, color: 'auto', fill: NAVY } : undefined,
    children: [new Paragraph({ children: head ? [new TextRun({ text: t, bold: true, color: 'FFFFFF', size: 19 })] : runs(t) })] });
  return new Table({ width: { size: FULL, type: WidthType.DXA }, columnWidths: widths, rows: [
    new TableRow({ tableHeader: true, cantSplit: true, children: header.map((t, i) => cell(t, widths[i], true)) }),
    ...rows.map(r => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, widths[i], false)) })),
  ] });
}
function callout(text) {
  const b = { style: BorderStyle.SINGLE, size: 6, color: 'E0B84E' };
  return [new Paragraph({ spacing: { after: 60 }, children: [] }),
    new Table({ width: { size: FULL, type: WidthType.DXA }, columnWidths: [FULL], rows: [new TableRow({ children: [
      new TableCell({ width: { size: FULL, type: WidthType.DXA }, borders: { top: b, bottom: b, left: b, right: b },
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFF6DD' }, margins: { top: 100, bottom: 100, left: 140, right: 140 },
        children: [new Paragraph({ children: runs(text) })] })] })] }),
    new Paragraph({ spacing: { after: 60 }, children: [] })];
}
function sideBySide(left, right) {
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const nb = { top: none, bottom: none, left: none, right: none };
  const L = 6880, R = FULL - L;
  return new Table({ width: { size: FULL, type: WidthType.DXA }, columnWidths: [L, R], borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows: [new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: L, type: WidthType.DXA }, borders: nb, margins: { top: 0, bottom: 0, left: 0, right: 200 }, children: left }),
      new TableCell({ width: { size: R, type: WidthType.DXA }, borders: nb, margins: { top: 0, bottom: 0, left: 100, right: 0 }, children: right }),
    ] })] });
}
const link = (url, label) => new ExternalHyperlink({ link: url, children: [new TextRun({ text: label, style: 'Hyperlink' })] });

const numberingConfigs = [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•',
  alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 360 } } } }] }];

const iconBuf = fs.readFileSync(path.join(REPO, 'icon.png'));
const children = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new ImageRun({ type: 'png', data: iconBuf, transformation: { width: 90, height: 90 } })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'DigiApp Launcher', bold: true, color: NAVY, size: 56 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Quick Start Guide', bold: true, color: RED, size: 32 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 },
    children: [new TextRun({ text: `Version ${VER} for Windows and Linux • Build ${BUILD}`, color: GREY, size: 20 })] }),
  p('DigiApp Launcher opens your digital-mode radio programs in order - Flrig first, then JS8Call or Fldigi, then maps, messaging and logging - waiting between each one so every program is ready before the next one starts. **Close Open Apps** shuts them all down again, in reverse order.'),
  p('**Key feature - one click:** click the gold DigiApp Launcher icon on the taskbar (Windows) or panel (Linux) and your default profile opens. Right-click it for your other profiles, Close Open Apps, and Edit apps and profiles.'),

  h1('1. What you need'),
  table([2200, 3940, 3940], ['', 'Windows', 'Linux'], [
    ['System', 'Windows 10 or 11', 'Ubuntu 16.04 or newer, Linux Mint, Debian, Fedora, Arch, openSUSE, Raspberry Pi OS'],
    ['**Extra software**', 'None', 'Tk for Python, wmctrl and xdotool (the installer offers to add them)'],
    ['File', `DigiAppLauncher-${VER}-Setup.exe`, `DigiApp-Launcher-${VER}-Linux.tar.gz`],
    ['**Your settings**', '%APPDATA%\\DigiApp Launcher', '~/.config/digiapp-launcher'],
  ]),
  new Paragraph({ spacing: { before: 120, after: 120 }, children: [new TextRun('Download from '),
    link(RELEASES, 'github.com/HamRadioMadeSimple/DigiApp-Launcher/releases/latest'), new TextRun('.')] }),
  ...callout('**Put rig control first.** Programs open from the top of the list down. Give Flrig (or your rig control program) about 15 seconds to connect to the radio before the next program starts.'),

  h1('2. Install'),
  h2('Windows'),
  ...steps([
    `Double-click DigiAppLauncher-${VER}-Setup.exe.`,
    'If Windows says "Windows protected your PC", click **More info**, then **Run anyway** (the program isn\'t code-signed).',
    'Click **Yes**, then **Next** through the screens. Leave both desktop icon boxes ticked.',
    'Leave **Open DigiApp Launcher to set up your apps** ticked and click **Finish**.',
  ]),
  p(`No install? Unzip DigiApp-Launcher-${VER}-Windows-Portable.zip to a folder you'll keep, open DigiAppLauncher.exe and click the gold **Desktop Icon** button.`, { spacing: { before: 60, after: 120 } }),
  h2('Linux'),
  p('Save the file in your Downloads folder (don\'t unpack it), open a terminal (Ctrl+Alt+T) and paste these three lines:'),
  ...code([
    'F="$(ls -t ~/Downloads/DigiApp-Launcher-*-Linux*.tar.gz | head -n 1)"',
    'tar -xzf "$F" -C ~/Downloads',
    'bash ~/Downloads/"$(tar -tzf "$F" | head -n 1 | cut -d/ -f1)"/update_linux.sh',
  ]),
  p('Press **Enter** to install any missing packages (type your password), **Enter** to skip drag-and-drop support (or type y to add it), and **Enter** to open DigiApp Launcher. It installs into ~/Applications/DigiApp-Launcher and adds a gold icon to the menu, desktop and panel (if the desktop icon says "untrusted", right-click it > Allow Launching). To update later, paste the same lines with the new file - your profiles are kept.', { spacing: { before: 120, after: 120 } }),

  h1('3. Set up your first profile'),
  p('The editor opens with one empty profile, **My Profile**.'),
  ...image('editor.png', 5.9, 'The DigiApp Launcher editor (Windows, dark theme)'),
  p('For each of your programs:'),
  ...steps([
    'Click **+ Add App** > **Pick from installed apps...** and double-click the program. (Or **Browse for a program...**, or drag the program\'s desktop icon onto the list.)',
    'Use **Move Up** / **Move Down** to put the programs in order - rig control first.',
    'Set its row:',
  ]),
  new Paragraph({ spacing: { after: 60 }, children: [] }),
  table([2200, 7880], ['Column', 'Set'], [
    ['**Open**', 'Green tick = opens with the profile. Untick to leave it out without removing it'],
    ['App', 'The name shown in messages - click to change it'],
    ['Program location', 'Where the program is; double-click to browse. A **red** row means it can\'t be found'],
    ['Options', 'Extra settings for the program - most people leave it empty'],
    ['**Wait (sec)**', 'Seconds to wait before the next program opens (15 for rig control is a good start)'],
    ['**Minimize**', 'Blue tick = the program starts minimized to the taskbar'],
  ]),
  p('There\'s no Save button - every change is saved as you make it.', { spacing: { before: 120, after: 120 } }),

  h1('4. Pin the gold icon'),
  sideBySide([
    h2('Windows'),
    ...steps([
      'Right-click the gold **DigiApp Launcher** icon on the desktop > **Show more options** > **Pin to taskbar**.',
      'Click the taskbar icon to open your default profile; right-click it for everything else.',
    ]),
    ...image('desktop_icons.png', 1.1, 'Launch icon and Edit icon (with the pencil)'),
    h2('Linux'),
    p('On Linux Mint, Ubuntu and other GNOME desktops the installer puts the icon on the panel or dock for you. On KDE, XFCE and MATE it prints the one step to pin it.'),
    p('Linux Mint: if right-clicking the panel icon doesn\'t list your profiles yet, press **Ctrl+Alt+Esc** once.'),
  ], image('taskbar_menu_arrows.png', 2.3, 'Right-click the gold icon (Windows shown; the Linux panel is the same)')),

  h1('5. The main things'),
  table([3000, 7080], ['Use', 'To'], [
    ['**Click the gold icon**', 'Open your default profile, one program at a time, with a countdown between each'],
    ['**Right-click the icon**', 'Pick another profile, Close Open Apps, or Edit apps and profiles'],
    ['DigiApp Launcher - Edit icon', 'The gold icon with a pencil: open the editor without starting anything'],
    ['LAUNCH / STOP', 'In the editor: open the profile you\'re looking at / halt the sequence (programs already open stay open)'],
    ['New Profile / Clone', 'Start an empty profile / copy this one to make a variation'],
    ['**★ Set as Default**', 'Make this profile the one a plain click opens'],
    ['Remove App (or Delete key)', 'Take the selected program out of this profile - it never deletes the program itself'],
    ['**Find Missing Apps**', 'Find the programs for red rows, in every profile'],
    ['Skip apps that are already open', 'Tick it (recommended) so programs already running aren\'t opened twice'],
    ['Light Theme / Dark Theme','Switch the look; your choice is remembered'],
  ]),

  h1('6. Closing your programs'),
  p('Right-click the gold icon > **Close Open Apps** (or click **CLOSE APPS** in the editor). It closes the profile you launched last, in reverse order, so rig control closes last.'),
  ...bullets([
    'Each program is closed the normal way, like clicking its X, so it can save its settings.',
    'If a program asks "Save changes?" or "Confirm quit?", it\'s brought to the front and DigiApp Launcher waits up to a minute for your answer - it never clicks for you.',
    'Programs that hide in the system tray when their window closes (Kleopatra, LocalSend) are stopped about 10 seconds later - on Windows only once they\'re idle, so nothing is cut off while saving.',
    'If a program still won\'t close, you\'re asked whether to force it closed or leave it open.',
  ]),
  p('**Tip:** open your programs with DigiApp Launcher. It recognises the programs it started itself most reliably.', { spacing: { before: 120, after: 120 } }),

  h1('7. If something\'s wrong'),
  table([3700, 6380], ['Problem', 'What to do'], [
    ['Windows: "Windows protected your PC"', 'Click **More info** > **Run anyway**'],
    ['A program opens before the radio is ready', 'Increase **Wait (sec)** on the program before it (usually rig control)'],
    ['A row is **red**', 'Double-click its location to browse for the program, or click **Find Missing Apps**'],
    ['Right-click shows no profiles', 'Windows: open the editor once; if still missing, unpin the icon, click **Desktop Icon** and pin the new icon. Linux Mint: press **Ctrl+Alt+Esc**'],
    ['Linux: Minimize doesn\'t work', 'Install wmctrl and xdotool. On Wayland (Ubuntu 22.04+, Fedora, KDE), log in with the **Xorg / X11** session'],
    ['Windows: a program won\'t close', 'It\'s probably running as administrator - turn that off in its shortcut Properties > Compatibility'],
    ['Close Open Apps says "Not running", but it\'s open', 'Close it yourself this time, then open it with DigiApp Launcher from now on'],
  ]),
  new Paragraph({ spacing: { before: 120, after: 120 }, children: [
    ...runs('When asking for help, give the **version** shown in the editor\'s title bar and attach **close-log.txt** from your settings folder (section 1). Report problems at '),
    link(ISSUES, 'github.com/HamRadioMadeSimple/DigiApp-Launcher/issues'),
    ...runs('. The full guide, **DigiApp-Launcher-Guide.pdf**, covers everything in more detail.')] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240 }, children: [new TextRun({ text: '73 and enjoy DigiApp Launcher!', italics: true })] }),
];

const doc = new Document({
  creator: 'KW3KW', title: 'DigiApp Launcher Quick Start Guide',
  styles: {
    default: { document: { run: { font: 'Calibri', size: 21 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: 'Calibri', size: 30, bold: true, color: NAVY }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: 'Calibri', size: 24, bold: true, color: RED }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 1 } },
      { id: 'FooterText', name: 'Footer Text', basedOn: 'Normal', run: { size: 16, color: '888888' } },
    ],
    characterStyles: [{ id: 'Hyperlink', name: 'Hyperlink', run: { color: '0563C1', underline: { type: 'single' } } }],
  },
  numbering: { config: numberingConfigs },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
    footers: { default: new Footer({ children: [new Paragraph({ style: 'FooterText', alignment: AlignmentType.CENTER, children: [
      new TextRun({ text: 'DigiApp Launcher Quick Start • Page ', color: '888888', size: 16 }),
      new TextRun({ children: [PageNumber.CURRENT], color: '888888', size: 16 })] })] }) },
    children,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('wrote', OUT); });
