// Applies Wmind's frontend changes to the upstream wisemapping-frontend checkout.
// Usage: node apply.cjs <frontend-root> <patches-dir>
const fs = require('fs');
const path = require('path');

const [root, dir] = process.argv.slice(2);
const edit = (file, pairs) => {
  const full = path.join(root, file);
  let text = fs.readFileSync(full, 'utf8');
  for (const [from, to] of pairs) {
    if (!text.includes(from)) {
      console.error(`apply: text not found in ${file}: ${from}`);
      process.exit(1);
    }
    text = text.split(from).join(to);
  }
  fs.writeFileSync(full, text);
};

// Markdown import (.md / .markdown) through the OPML importer.
const importDir = 'packages/mindplot/src/components/import';
fs.copyFileSync(path.join(dir, 'MarkdownImporter.ts'), path.join(root, importDir, 'MarkdownImporter.ts'));
edit(`${importDir}/TextImporterFactory.ts`, [
  ["import OPMLImporter from './OPMLImporter';", "import OPMLImporter from './OPMLImporter';\nimport MarkdownImporter from './MarkdownImporter';"],
  ["      case 'opml':\n        return new OPMLImporter(mapAsString);", "      case 'opml':\n        return new OPMLImporter(mapAsString);\n      case 'md':\n      case 'markdown':\n        return new MarkdownImporter(mapAsString);"],
]);
const dialog = 'packages/webapp/src/components/maps-page/action-dispatcher/import-dialog/index.tsx';
edit(dialog, [
  ["['wxml', 'mm', 'mmx', 'xmind', 'mmap', 'opml']", "['wxml', 'mm', 'mmx', 'xmind', 'mmap', 'opml', 'md', 'markdown']"],
  ['accept=".wxml,.mm,.mmx,.xmind,.mmap,.opml"', 'accept=".wxml,.mm,.mmx,.xmind,.mmap,.opml,.md,.markdown"'],
]);

// Mention Markdown wherever the supported formats are listed, in every language.
const formats = [
  ['MindManager, and OPML', 'MindManager, OPML, and Markdown'],
  ['MindManager 和 OPML', 'MindManager、OPML 和 Markdown'],
  ['MindManager 與 OPML', 'MindManager、OPML 與 Markdown'],
  ['MindManager 和OPML', 'MindManager、OPML 和 Markdown'],
];
const langFiles = [];
for (const d of ['packages/webapp/lang', 'packages/webapp/src/compiled-lang']) {
  for (const f of fs.readdirSync(path.join(root, d))) if (f.endsWith('.json')) langFiles.push(path.join(root, d, f));
}
langFiles.push(path.join(root, dialog));
for (const f of langFiles) {
  let text = fs.readFileSync(f, 'utf8');
  for (const [from, to] of formats) text = text.split(from).join(to);
  fs.writeFileSync(f, text);
}
console.log('apply: Markdown import added');

// Three extra palette themes (Mint, Sakura, Ink), for ten themes in total.
const NEW_THEMES = [
  { id: 'mint', en: 'Mint', zh: '薄荷', enDesc: 'Fresh mint-green palette with light/dark variants. Calm and clear, matching the Wmind look.', zhDesc: '清新的薄荷綠配色，支援淺色與深色模式，沉穩清晰，與 Wmind 介面一致。' },
  { id: 'sakura', en: 'Sakura', zh: '櫻花', enDesc: 'Soft cherry-blossom pink palette with light/dark variants. Gentle colors for notes and creative work.', zhDesc: '柔和的櫻花粉配色，支援淺色與深色模式，適合筆記與創意發想。' },
  { id: 'ink', en: 'Ink', zh: '水墨', enDesc: 'Monochrome ink-wash palette with a serif font. Quiet and focused, great for reading notes and printing.', zhDesc: '黑白水墨配色搭配襯線字體，安靜專注，適合閱讀摘要與列印。' },
];
const themeDir = 'packages/mindplot/src/components/theme';
for (const t of NEW_THEMES) {
  for (const v of ['default', 'light', 'dark']) {
    fs.copyFileSync(path.join(dir, 'themes', `${t.id}-${v}.json`), path.join(root, themeDir, 'styles', `${t.id}-${v}.json`));
  }
}
const ids = NEW_THEMES.map((t) => t.id);
edit('packages/mindplot/src/components/model/ThemeType.ts', [
  ["  'retro',\n] as const;", `  'retro',\n${ids.map((i) => `  '${i}',`).join('\n')}\n] as const;`],
]);
edit(`${themeDir}/ThemeFactory.ts`, [
  ["import RetroTheme from './RetroTheme';", "import RetroTheme from './RetroTheme';\nimport PaletteTheme from './PaletteTheme';"],
  ["      case 'retro':\n        result = new RetroTheme(variant);\n        break;",
    `      case 'retro':\n        result = new RetroTheme(variant);\n        break;\n${ids.map((i) => `      case '${i}':`).join('\n')}\n        result = new PaletteTheme(actualId, variant);\n        break;`],
]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
edit(`${themeDir}/ThemeStyle.ts`, [
  ["import retroDark from './styles/retro-dark.json';",
    "import retroDark from './styles/retro-dark.json';\n" +
    ids.flatMap((i) => ['default', 'light', 'dark'].map((v) => `import ${i}${cap(v)} from './styles/${i}-${v}.json';`)).join('\n')],
  ["  'retro-dark.json': retroDark,\n",
    "  'retro-dark.json': retroDark,\n" +
    ids.flatMap((i) => ['default', 'light', 'dark'].map((v) => `  '${i}-${v}.json': ${i}${cap(v)},\n`)).join('')],
]);
const editorPane = 'packages/editor/src/components/action-widget/pane/theme-editor/index.tsx';
const entries = NEW_THEMES.map((t) => `      {
        id: '${t.id}' as ThemeType,
        name: intl.formatMessage({ id: 'theme.${t.id}.name', defaultMessage: '${t.en}' }),
        description: intl.formatMessage({
          id: 'theme.${t.id}.description',
          defaultMessage: '${t.enDesc}',
        }),
      },
`).join('');
edit(editorPane, [["    ],\n    [intl],", `${entries}    ],\n    [intl],`]]);
// The editor build recompiles compiled-lang from lang, so the source lang files get the strings too.
for (const [lang, key] of [['en', 'en'], ['zh', 'zh'], ['zh-CN', 'zh']]) {
  const text = (t, field) => (key === 'en' ? t[`en${field}`] : t[`zh${field}`]);
  const src = path.join(root, 'packages/editor/lang', `${lang}.json`);
  const srcData = JSON.parse(fs.readFileSync(src, 'utf8'));
  const compiled = path.join(root, 'packages/editor/src/compiled-lang', `${lang}.json`);
  const compiledData = JSON.parse(fs.readFileSync(compiled, 'utf8'));
  for (const t of NEW_THEMES) {
    for (const [suffix, field] of [['name', ''], ['description', 'Desc']]) {
      const value = text(t, field);
      srcData[`theme.${t.id}.${suffix}`] = { defaultMessage: value };
      compiledData[`theme.${t.id}.${suffix}`] = [{ type: 0, value }];
    }
  }
  fs.writeFileSync(src, JSON.stringify(srcData, null, 2));
  fs.writeFileSync(compiled, JSON.stringify(compiledData, null, 2));
}
console.log(`apply: themes added (${ids.join(', ')})`);

// Template gallery ("範例庫"): 50 sample maps, each usable with any of the ten themes.
const galleryDir = 'packages/webapp/src/components/maps-page/template-gallery';
fs.mkdirSync(path.join(root, galleryDir), { recursive: true });
fs.copyFileSync(path.join(dir, 'template-gallery', 'index.tsx'), path.join(root, galleryDir, 'index.tsx'));
require('child_process').execFileSync(process.execPath, [
  path.join(dir, 'templates', 'build-templates.cjs'),
  path.join(dir, 'templates', 'templates.txt'),
  path.join(root, galleryDir, 'templates.ts'),
], { stdio: 'inherit' });
const mapsPage = 'packages/webapp/src/components/maps-page/index.tsx';
edit(mapsPage, [
  ["import SmartToyTwoTone from '@mui/icons-material/SmartToyTwoTone';",
    "import SmartToyTwoTone from '@mui/icons-material/SmartToyTwoTone';\nimport TemplateGallery, { EmbeddedEditor } from './template-gallery';"],
  ["  const [activeDialog, setActiveDialog] = React.useState<ActionType | undefined>(undefined);",
    "  const [activeDialog, setActiveDialog] = React.useState<ActionType | undefined>(undefined);\n  const [galleryOpen, setGalleryOpen] = React.useState(false);\n  const [embeddedMap, setEmbeddedMap] = React.useState<{ id: number; title: string }>();"],
  ["      onLabelDelete={setLabelToDelete}\n    />\n  );",
    "      onLabelDelete={setLabelToDelete}\n      templatesActive={galleryOpen}\n      onTemplatesClick={() => {\n        setGalleryOpen(true);\n        setEmbeddedMap(undefined);\n        if (mobileDrawerOpen) setMobileDrawerOpen(false);\n      }}\n    />\n  );"],
  ["          <section\n            aria-label={intl.formatMessage({ id: 'common.maps-list', defaultMessage: 'Maps list' })}\n          >\n            <MapsList filter={filter} />",
    `          <section
            aria-label={intl.formatMessage({ id: 'common.maps-list', defaultMessage: 'Maps list' })}
            onClickCapture={(event) => {
              // Maps open in this pane, next to the sidebar, unless opened in a new tab.
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              const link = (event.target as HTMLElement).closest('a[href]');
              const match = link?.getAttribute('href')?.match(/^\\/c\\/maps\\/(\\d+)\\/edit$/);
              if (!link || !match) return;
              event.preventDefault();
              event.stopPropagation();
              setEmbeddedMap({ id: Number(match[1]), title: link.textContent || '' });
            }}
          >
            {embeddedMap ? (
              <EmbeddedEditor
                id={embeddedMap.id}
                title={embeddedMap.title}
                onBack={() => {
                  setEmbeddedMap(undefined);
                  queryClient.invalidateQueries({ queryKey: ['maps'] });
                }}
              />
            ) : galleryOpen ? (
              <TemplateGallery
                inline
                open
                onClose={() => setGalleryOpen(false)}
                onOpenMap={(id, title) => setEmbeddedMap({ id, title })}
              />
            ) : (
              <MapsList filter={filter} />
            )}`],
  ["    setFilter(filter);\n", "    setFilter(filter);\n    setGalleryOpen(false);\n    setEmbeddedMap(undefined);\n"],
]);

// Light mode by default (the OS dark setting no longer switches it; the toggle still does).
edit('packages/webapp/src/contexts/ThemeContext.tsx', [
  ["    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {\n      return 'dark';\n    }\n", ''],
  ["        window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;", '        false;'],
  ["        setMode(e.matches ? 'dark' : 'light');", "        setMode(e.matches ? 'light' : 'light');"],
]);

// Apple-like rounded glass look on the light theme: translucent blurred panels, larger radii.
const muiTheme = 'packages/webapp/src/theme/index.ts';
edit(muiTheme, [
  ["            borderRadius: '9px',\n            fontSize: '14px',", "            borderRadius: '12px',\n            fontSize: '14px',"],
  ["            borderRadius: '9px',\n            padding: '6px 20px 6px 20px',", "            borderRadius: '12px',\n            padding: '6px 20px 6px 20px',"],
  ["            backgroundColor: `${theme.palette.background.paper} !important`,\n            color: `${theme.palette.text.primary} !important`,\n            boxShadow:",
    "            backgroundColor: isLight ? 'rgba(255,255,255,0.62) !important' : `${theme.palette.background.paper} !important`,\n            backdropFilter: 'blur(24px) saturate(180%)',\n            WebkitBackdropFilter: 'blur(24px) saturate(180%)',\n            color: `${theme.palette.text.primary} !important`,\n            boxShadow:"],
  ["      MuiToolbar: {\n        styleOverrides: {\n          root: ({ theme }) => ({\n            backgroundColor: theme.palette.background.paper,",
    "      MuiToolbar: {\n        styleOverrides: {\n          root: ({ theme }) => ({\n            backgroundColor: isLight ? 'transparent' : theme.palette.background.paper,"],
  ["          body: {\n            transition: 'background-color 0.3s ease-in-out, color 0.3s ease-in-out',\n          },",
    `          body: {
            transition: 'background-color 0.3s ease-in-out, color 0.3s ease-in-out',
            ...(isLight
              ? {
                  background:
                    'radial-gradient(1200px 600px at 0% -10%, #CDEFE5 0%, transparent 60%), radial-gradient(900px 500px at 100% 0%, #FFF1D6 0%, transparent 55%), radial-gradient(1000px 700px at 50% 110%, #D6EEF0 0%, transparent 60%), #F1F7F4',
                  backgroundAttachment: 'fixed',
                }
              : {}),
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: isLight
            ? {
                backgroundColor: 'rgba(255,255,255,0.72)',
                backgroundImage: 'none',
                backdropFilter: 'blur(20px) saturate(180%)',
                WebkitBackdropFilter: 'blur(20px) saturate(180%)',
              }
            : {},
          rounded: { borderRadius: 18 },`],
]);
const drawerNav = 'packages/webapp/src/components/maps-page/drawer-nav';
edit(`${drawerNav}/index.tsx`, [
  ["import StyleListItem from './filter-list-item';",
    "import StyleListItem from './filter-list-item';\nimport ListItemIcon from '@mui/material/ListItemIcon';\nimport ListItemText from '@mui/material/ListItemText';\nimport DashboardCustomizeTwoTone from '@mui/icons-material/DashboardCustomizeTwoTone';\nimport { FilterItemRoot, FilterListItemButton } from './styled';"],
  ["  onLabelDelete: (id: number) => void;\n}", "  onLabelDelete: (id: number) => void;\n  /** Opens the template gallery. */\n  onTemplatesClick?: () => void;\n  /** True while the template gallery is shown. */\n  templatesActive?: boolean;\n}"],
  ["  onLabelDelete,\n}: DrawerNavProps)", "  onLabelDelete,\n  onTemplatesClick,\n  templatesActive = false,\n}: DrawerNavProps)"],
  ["              active={activeFilter}\n", "              {...(templatesActive ? {} : { active: activeFilter })}\n"],
  ["      <List component=\"nav\">\n", `      <List component="nav">
        {onTemplatesClick && (
          <FilterItemRoot>
            <FilterListItemButton selected={templatesActive} onClick={onTemplatesClick}>
              <ListItemIcon>
                <DashboardCustomizeTwoTone htmlColor={mode === 'dark' ? '#7fd1bf' : '#12343b'} />
              </ListItemIcon>
              <ListItemText primary="範例庫" />
            </FilterListItemButton>
          </FilterItemRoot>
        )}
`],
]);
edit(`${drawerNav}/styled.ts`, [
  ["export const UserEmail = styled(Typography)(({ theme }) => ({\n  color: theme.palette.text.secondary,",
    "export const UserEmail = styled(Typography)(({ theme }) => ({\n  color: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.75)' : 'rgba(18,52,59,0.78)',"],
]);
// Version shown at the bottom of the sidebar, e.g. "Wmind v1.0.42 · 6e6fba7 · 2026-12-01".
const version = process.env.WMIND_VERSION || 'dev';
const commit = (process.env.WMIND_COMMIT || 'local').slice(0, 7);
const built = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(root, 'packages/webapp/src/wmind-version.ts'),
  `export const WMIND_VERSION = ${JSON.stringify(`Wmind v${version} · ${commit} · ${built}`)};\n`);
edit(`${drawerNav}/index.tsx`, [
  ["import StyleListItem from './filter-list-item';", "import StyleListItem from './filter-list-item';\nimport { WMIND_VERSION } from '../../../wmind-version';"],
  ["      </LogoBox>\n", "      </LogoBox>\n      {drawerOpen && (\n        <Box sx={{ px: 2, mt: '-6px', mb: 1, fontSize: '11px', letterSpacing: '0.3px', whiteSpace: 'nowrap', color: mode === 'dark' ? 'rgba(255,255,255,0.65)' : 'rgba(18,52,59,0.7)' }}>\n          {WMIND_VERSION}\n        </Box>\n      )}\n"],
]);

// Relative dates ("3 分鐘前") in Traditional Chinese for both Chinese UI locales.
edit('packages/webapp/src/classes/app-i18n/messages.ts', [
  ["() => import('dayjs/locale/zh'),", "() => import('dayjs/locale/zh-tw'),"],
  ["() => import('dayjs/locale/zh-cn'),", "() => import('dayjs/locale/zh-tw'),"],
]);
edit('packages/webapp/src/classes/app-i18n/dates.ts', [
  ["dayjs(value).locale(locale)", "dayjs(value).locale(locale === 'zh' || locale === 'zh-CN' ? 'zh-tw' : locale)"],
]);
console.log('apply: template gallery, light default and glass look added');

// Upload a picture for a topic: stored as its gallery image "upload:<w>x<h>:<data URL>".
const pickerDir = 'packages/editor/src/components/action-widget/pane/topic-image-picker';
fs.copyFileSync(path.join(dir, 'image-upload-tab.tsx'), path.join(root, pickerDir, 'upload-tab.tsx'));
edit(`${pickerDir}/index.tsx`, [
  ["import TopicImageTab from './image-icon-tab';", "import TopicImageTab from './image-icon-tab';\nimport ImageUploadTab from './upload-tab';\nimport CloudUploadIcon from '@mui/icons-material/CloudUpload';"],
  [`          <Tab
            icon={<SentimentSatisfiedAltIcon />}`, `          <Tab icon={<CloudUploadIcon />} label="上傳圖片" iconPosition="start" />
          <Tab
            icon={<SentimentSatisfiedAltIcon />}`],
  ["        {tabValue === 1 && (\n          <PickerEmojiArea>", `        {tabValue === 1 && (
          <PickerScrollArea>
            <ImageUploadTab iconModel={iconsGalleryModel} emojiModel={emojiModel} />
          </PickerScrollArea>
        )}
        {tabValue === 2 && (
          <PickerEmojiArea>`],
]);
const svgFeature = 'packages/mindplot/src/components/ImageSVGFeature.ts';
edit(svgFeature, [
  ["class ImageSVGFeature {", `// Pictures uploaded by the user: "upload:<width>x<height>:<data URL>".
const UPLOADED_SIZES = new WeakMap<object, SizeType>();
const parseUpload = (name: string): { size: SizeType; href: string } | undefined => {
  const match = /^upload:(\\d+)x(\\d+):(data:image\\/.+)$/s.exec(name);
  return match ? { size: { width: Number(match[1]), height: Number(match[2]) }, href: match[3] as string } : undefined;
};

class ImageSVGFeature {`],
  ["    return shape instanceof Text ? shape.measure() : { width: ICON_SIZE, height: ICON_SIZE };",
    "    const uploaded = UPLOADED_SIZES.get(shape);\n    if (uploaded) return uploaded;\n    return shape instanceof Text ? shape.measure() : { width: ICON_SIZE, height: ICON_SIZE };"],
  ["    // A Text element for a Material Icons glyph, an Image for a brand icon\n    const text = BRAND_ICON_PATHS[galleryIconName]",
    "    // A Text element for a Material Icons glyph, an Image for a brand icon or an uploaded picture\n    const upload = parseUpload(galleryIconName);\n    const text = upload\n      ? this.createUploadedImage(upload.href, upload.size)\n      : BRAND_ICON_PATHS[galleryIconName]"],
  ["  private createBrandIcon(): Image {", `  private createUploadedImage(href: string, size: SizeType): Image {
    const image = new Image();
    image.setSize(size.width, size.height);
    image.setHref(href);
    UPLOADED_SIZES.set(image, size);
    return image;
  }

  private createBrandIcon(): Image {`],
  ["    // Standard icon size\n    const svgHeight = ICON_SIZE;", "    // Standard icon size, or the uploaded picture's own\n    const svgHeight = ImageSVGFeature.iconSize(svgText).height;"],
]);
const tango = 'packages/mindplot/src/components/persistence/XMLSerializerTango.ts';
edit(tango, [
  ["      parentTopic.setAttribute('imageGallery', imageGalleryIconName.toLowerCase());",
    "      parentTopic.setAttribute('imageGallery', imageGalleryIconName.startsWith('upload:') ? imageGalleryIconName : imageGalleryIconName.toLowerCase());"],
  ["      topic.setImageGalleryIconName(imageGalleryIcon.toLowerCase());",
    "      topic.setImageGalleryIconName(imageGalleryIcon.startsWith('upload:') ? imageGalleryIcon : imageGalleryIcon.toLowerCase());"],
]);
console.log('apply: topic picture upload added');

// Topic links (URL icon) are drawn after the text; the other icons stay before it.
edit('packages/mindplot/src/components/Topic.ts', [
  ["  private _iconsGroup!: IconGroup;", "  private _iconsGroup!: IconGroup;\n\n  // The link icon, drawn on the right of the text.\n  private _linkGroup: IconGroup | undefined;"],
  ["      const iconGroup = this.getIconGroup();\n      if (iconGroup) {\n        iconGroup.moveToFront();\n      }",
    "      const iconGroup = this.getIconGroup();\n      if (iconGroup) {\n        iconGroup.moveToFront();\n      }\n      if (this._linkGroup) {\n        this._linkGroup.moveToFront();\n      }"],
  ["  private getIconGroup(): IconGroup | undefined {", `  private hasLinkFeature(): boolean {
    return this.getModel()
      .getFeatures()
      .some((f) => f.getType() === 'link');
  }

  private getOrBuildLinkGroup(): IconGroup {
    if (!this._linkGroup) {
      const textHeight = this.getTextFontHeight();
      const result = new IconGroup(this.getId(), textHeight * ICON_SCALING_FACTOR, this.getDesigner());
      this.getModel()
        .getFeatures()
        .filter((f) => f.getType() === 'link')
        .forEach((f) => {
          result.addIcon(TopicFeatureFactory.createIcon(this, f, this.isReadOnly()), !this.isReadOnly());
        });
      result.appendTo(this.get2DElement());
      this._linkGroup = result;
    }
    return this._linkGroup;
  }

  private getIconGroup(): IconGroup | undefined {`],
  ["    featuresModel.forEach((f) => {\n      const icon = TopicFeatureFactory.createIcon(this, f, this.isReadOnly());",
    "    featuresModel.forEach((f) => {\n      if (f.getType() === 'link') return; // drawn after the text\n      const icon = TopicFeatureFactory.createIcon(this, f, this.isReadOnly());"],
  ["  addFeature(featureModel: FeatureModel): Icon {\n    const iconGroup = this.getOrBuildIconGroup();",
    "  addFeature(featureModel: FeatureModel): Icon {\n    const iconGroup =\n      featureModel.getType() === 'link' ? this.getOrBuildLinkGroup() : this.getOrBuildIconGroup();"],
  ["    const iconGroup = this.getIconGroup();\n    if (iconGroup) {\n      iconGroup.removeIconByModel(featureModel);\n    }",
    "    const iconGroup = featureModel.getType() === 'link' ? this._linkGroup : this.getIconGroup();\n    if (iconGroup) {\n      iconGroup.removeIconByModel(featureModel);\n    }"],
  ["      const iconGroupWith = iconGroup.getSize().width;\n      let topicWith = iconGroupWith + 2 * textIconSpacing + textWidth + padding * 2;",
    `      const iconGroupWith = iconGroup.getSize().width;
      const linkGroup = this._linkGroup || (this.hasLinkFeature() ? this.getOrBuildLinkGroup() : undefined);
      if (linkGroup) {
        linkGroup.seIconSize(iconHeight, iconHeight);
      }
      const linkGroupWidth = linkGroup ? linkGroup.getSize().width : 0;
      let topicWith =
        iconGroupWith + 2 * textIconSpacing + textWidth + padding * 2 + (linkGroupWidth ? linkGroupWidth + textIconSpacing : 0);`],
  ["      // Update relationship lines\n      this._relationships.forEach((r) => r.redraw());",
    `      if (linkGroup) {
        linkGroup.setPosition(
          padding + iconGroupWith + textIconSpacing + textWidth + textIconSpacing,
          positioning.iconY,
        );
      }

      // Update relationship lines
      this._relationships.forEach((r) => r.redraw());`],
]);
console.log('apply: link icon after the text');
