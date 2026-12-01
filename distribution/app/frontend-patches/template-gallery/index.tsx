/*
 *    Wmind template gallery: 50 sample maps in five categories, each usable with any of the ten
 *    map themes. Clicking a card creates a new map from the template and opens it in the editor.
 */
import React, { use } from 'react';
import Dialog from '@mui/material/Dialog';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CloseIcon from '@mui/icons-material/Close';
import { ClientContext } from '../../../classes/provider/client-context';
import TEMPLATE_CATEGORIES, { MapTemplate, TemplateNode } from './templates';

type ThemeLook = {
  id: string;
  name: string;
  canvas: string;
  centralFill: string;
  centralText: string;
  main: string[];
  mainText: string;
  subFill: string;
  subText: string;
};

const THEMES: ThemeLook[] = [
  { id: 'mint', name: '薄荷', canvas: '#E5FAF5', centralFill: '#12343B', centralText: '#FFFFFF', main: ['#30BB9A', '#208E74', '#19A684', '#2AAB8C', '#1CB792', '#1FC9A0'], mainText: '#FFFFFF', subFill: '#FFFFFF', subText: '#208E74' },
  { id: 'prism', name: '夏季', canvas: '#F7F7F7', centralFill: '#FFFFFF', centralText: '#000000', main: ['#9B7BEB', '#E5628C', '#EB5130', '#F3AE3D', '#F8D651', '#A5D945'], mainText: '#000000', subFill: '#E8F8FF', subText: '#000000' },
  { id: 'classic', name: '經典', canvas: '#F2F2F2', centralFill: '#509DC0', centralText: '#FFFFFF', main: ['#E0E5EF'], mainText: '#525C61', subFill: '#FFFFFF', subText: '#525C61' },
  { id: 'ocean', name: '海洋', canvas: '#E1F5FE', centralFill: '#42A5F5', centralText: '#FFFFFF', main: ['#1976D2', '#1565C0', '#0D47A1', '#0277BD', '#0288D1', '#039BE5'], mainText: '#FFFFFF', subFill: '#E3F2FD', subText: '#0D47A1' },
  { id: 'sunrise', name: '日出', canvas: '#FFF3E0', centralFill: '#FF6B35', centralText: '#FFFFFF', main: ['#FF6B35', '#E65100', '#FFA726', '#D84315', '#FF7043', '#BF360C'], mainText: '#FFFFFF', subFill: '#FFFFFF', subText: '#E65100' },
  { id: 'robot', name: '機器人', canvas: '#F2F2F2', centralFill: '#363C56', centralText: '#FFFFFF', main: ['#698396'], mainText: '#FFFFFF', subFill: '#698396', subText: '#FFFFFF' },
  { id: 'sakura', name: '櫻花', canvas: '#FAE5EB', centralFill: '#8B2342', centralText: '#FFFFFF', main: ['#B6355C', '#A62F53', '#8B2342', '#A11E45', '#B2214D', '#C32554'], mainText: '#FFFFFF', subFill: '#FFFFFF', subText: '#8B2342' },
  { id: 'ink', name: '水墨', canvas: '#F0EFEF', centralFill: '#3B3835', centralText: '#FFFFFF', main: ['#7B7570', '#706A65', '#5B5753', '#655F5A', '#706963', '#7B746D'], mainText: '#FFFFFF', subFill: '#FFFFFF', subText: '#5B5753' },
  { id: 'aurora', name: '極光', canvas: '#0F1329', centralFill: '#1B1F3B', centralText: '#F5F5F7', main: ['#F86D70', '#F8A133', '#F7E733', '#5AE88C', '#42DBE7', '#7A78FF'], mainText: '#0F1329', subFill: '#1F2445', subText: '#DCE9FF' },
  { id: 'retro', name: '復古之夜', canvas: '#070012', centralFill: '#1B0036', centralText: '#F8F8FF', main: ['#FF4FD8', '#FF8F5C', '#00F0FF', '#6A5BFF', '#FFC95C', '#4DEB8F'], mainText: '#070012', subFill: '#16002C', subText: '#F3F1FF' },
];
const themeById = (id: string): ThemeLook => THEMES.find((t) => t.id === id) || (THEMES[0] as ThemeLook);

// Wmind page palette (dark teal, mint and amber on a pale green page).
const C = { ink: '#12343B', teal: '#2A9D8A', mint: '#7FD1BF', pale: '#F1F7F4', line: '#D7E9E2', muted: '#5B7471', amber: '#B7791F' };

const GLASS: React.CSSProperties = {
  background: 'rgba(255,255,255,0.55)',
  backdropFilter: 'blur(24px) saturate(180%)',
  WebkitBackdropFilter: 'blur(24px) saturate(180%)',
  border: '1px solid rgba(255,255,255,0.7)',
  boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset, 0 20px 50px rgba(18,52,59,0.10)',
};
const GLASS_DARK: React.CSSProperties = {
  background: 'rgba(18,52,59,0.82)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
  border: '1px solid rgba(127,209,191,0.25)',
  boxShadow: '0 1px 0 rgba(255,255,255,0.12) inset, 0 16px 40px rgba(18,52,59,0.25)',
};
const HOVER_CSS = `.wm-template-card{transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s ease}
.wm-template-card:hover,.wm-template-card:focus-visible{transform:translateY(-4px);box-shadow:0 1px 0 rgba(255,255,255,.8) inset,0 18px 40px rgba(18,52,59,.16)!important;outline:none}`;

const escapeXml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Builds the map XML; positions only seed the layout, which the editor recomputes. */
export const buildMapXml = (tpl: MapTemplate, theme: string): string => {
  let id = 0;
  const topic = (node: TemplateNode, depth: number, order: number, x: number, y: number): string => {
    id += 1;
    const children = node.c || [];
    const attrs =
      depth === 0
        ? `central="true" text="${escapeXml(node.t)}" id="${id}"`
        : `position="${x},${y}" order="${order}" text="${escapeXml(node.t)}" id="${id}"`;
    const note = node.n ? `<note><![CDATA[${node.n}]]></note>` : '';
    const inner = children
      .map((c, i) => {
        if (depth === 0) {
          const mindmap = tpl.layout === 'mindmap';
          const side = mindmap && i % 2 === 1 ? -1 : 1;
          const k = mindmap ? Math.floor(i / 2) : i;
          const rows = mindmap ? Math.ceil(children.length / 2) : children.length;
          return topic(c, 1, i, side * 200, Math.round((k - (rows - 1) / 2) * 110));
        }
        const side = x >= 0 ? 1 : -1;
        return topic(c, depth + 1, i, x + side * 190, y + Math.round((i - (children.length - 1) / 2) * 32));
      })
      .join('');
    return inner || note ? `<topic ${attrs}>${note}${inner}</topic>` : `<topic ${attrs}/>`;
  };
  return `<map name="${escapeXml(tpl.title)}" version="tango" theme="${theme}" layout="${tpl.layout}">${topic(tpl.root, 0, 0, 0, 0)}</map>`;
};

type Box = { x: number; y: number; w: number; h: number; text: string; depth: number; branch: number; parent?: Box };

/** A small, static drawing of the template in the chosen theme. */
const Thumbnail = ({ tpl, theme }: { tpl: MapTemplate; theme: ThemeLook }): React.ReactElement => {
  const boxes: Box[] = [];
  const width = (t: string, depth: number) => Math.min(t.length, 9) * (depth === 0 ? 9 : 7) + (depth === 0 ? 18 : 10);
  const leaves = (n: TemplateNode): number => (n.c && n.c.length ? n.c.reduce((s, c) => s + leaves(c), 0) : 1);
  const root: Box = { x: 0, y: 0, w: width(tpl.root.t, 0), h: 22, text: tpl.root.t, depth: 0, branch: 0 };
  boxes.push(root);
  const place = (n: TemplateNode, depth: number, side: number, top: number, parent: Box, branch: number): void => {
    const span = leaves(n) * 16;
    const w = width(n.t, depth);
    const x = side > 0 ? parent.x + parent.w / 2 + 34 + w / 2 : parent.x - parent.w / 2 - 34 - w / 2;
    const box: Box = { x, y: top + span / 2, w, h: depth === 1 ? 14 : 12, text: n.t, depth, branch, parent };
    boxes.push(box);
    let t = top;
    for (const c of n.c || []) {
      place(c, depth + 1, side, t, box, branch);
      t += leaves(c) * 16;
    }
  };
  const kids = tpl.root.c || [];
  const sides = kids.map((_, i) => (tpl.layout === 'mindmap' && i % 2 === 1 ? -1 : 1));
  for (const side of [1, -1]) {
    const group = kids.map((k, i) => ({ k, i })).filter(({ i }) => sides[i] === side);
    const total = group.reduce((s, { k }) => s + leaves(k) * 16 + 6, 0);
    let top = -total / 2;
    for (const { k, i } of group) {
      place(k, 1, side, top, root, i);
      top += leaves(k) * 16 + 6;
    }
  }
  const minX = Math.min(...boxes.map((b) => b.x - b.w / 2)) - 8;
  const maxX = Math.max(...boxes.map((b) => b.x + b.w / 2)) + 8;
  const minY = Math.min(...boxes.map((b) => b.y - b.h / 2)) - 8;
  const maxY = Math.max(...boxes.map((b) => b.y + b.h / 2)) + 8;
  const color = (b: Box) => theme.main[b.branch % theme.main.length];
  return (
    <svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style={{ display: 'block', background: theme.canvas }} aria-hidden="true">
      {boxes
        .filter((b) => b.parent)
        .map((b, i) => {
          const p = b.parent as Box;
          const side = b.x > p.x ? 1 : -1;
          const x1 = p.x + (side * p.w) / 2;
          const x2 = b.x - (side * b.w) / 2;
          const mx = (x1 + x2) / 2;
          return <path key={`l${i}`} d={`M${x1},${p.y} C${mx},${p.y} ${mx},${b.y} ${x2},${b.y}`} fill="none" stroke={color(b)} strokeWidth={b.depth === 1 ? 1.6 : 1} />;
        })}
      {boxes.map((b, i) => {
        const fill = b.depth === 0 ? theme.centralFill : b.depth === 1 ? color(b) : theme.subFill;
        const textColor = b.depth === 0 ? theme.centralText : b.depth === 1 ? theme.mainText : theme.subText;
        const label = b.text.length > 9 ? `${b.text.slice(0, 8)}…` : b.text;
        return (
          <g key={`b${i}`}>
            <rect x={b.x - b.w / 2} y={b.y - b.h / 2} width={b.w} height={b.h} rx={b.h / 3} fill={fill} stroke={b.depth === 0 ? color(b) : b.depth === 1 ? 'none' : color(b)} strokeWidth={0.8} />
            <text x={b.x} y={b.y + (b.depth === 0 ? 3.5 : 2.6)} textAnchor="middle" fontSize={b.depth === 0 ? 10 : 7} fontWeight={b.depth < 2 ? 700 : 400} fill={textColor}>
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

type ChipItem = { id: string; name: string };
const ChipRow = ({ label, items, value, onChange }: { label: string; items: ChipItem[]; value: string; onChange: (id: string) => void }): React.ReactElement => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
    <span style={{ color: C.mint, fontWeight: 700, width: 40 }}>{label}</span>
    {items.map((t) => {
      const active = value === t.id;
      const look = THEMES.find((x) => x.id === t.id);
      return (
        <button
          key={t.id || 'all'}
          type="button"
          onClick={() => onChange(t.id)}
          style={{ cursor: 'pointer', border: `1px solid ${active ? C.mint : 'rgba(255,255,255,0.18)'}`, background: active ? C.mint : 'rgba(255,255,255,0.08)', boxShadow: active ? '0 6px 16px rgba(127,209,191,0.35)' : 'none', transition: 'all .2s ease', color: active ? C.ink : '#fff', borderRadius: 999, padding: '6px 14px', fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          {look && <span style={{ width: 10, height: 10, borderRadius: 5, background: look.main[0], border: `2px solid ${look.canvas}` }} />}
          {t.name}
        </button>
      );
    })}
  </div>
);

type GalleryProps = {
  open: boolean;
  onClose: () => void;
  inline?: boolean;
  /** Opens a newly created map in place; without it the browser goes to the editor page. */
  onOpenMap?: (id: number, title: string) => void;
};

/** The editor of one map inside the right-hand pane, so the sidebar stays in place. */
export const EmbeddedEditor = ({ id, title, onBack }: { id: number; title: string; onBack: () => void }): React.ReactElement => {
  const onFrameLoad = (event: React.SyntheticEvent<HTMLIFrameElement>) => {
    try {
      const path = event.currentTarget.contentWindow?.location.pathname || '';
      // The editor's own back button leads to the map list: return to the pane's previous view.
      if (!/\/c\/maps\/\d+\/(edit|view)/.test(path)) onBack();
    } catch {
      // Cross-origin pages cannot be read; leave the frame as it is.
    }
  };
  return (
    <div style={{ padding: '12px 24px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ ...GLASS, borderRadius: 18, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button type="button" onClick={onBack} style={{ cursor: 'pointer', border: 'none', background: 'transparent', color: C.teal, fontWeight: 800, fontSize: 14 }}>
          ← 返回
        </button>
        <span style={{ flex: 1, color: C.ink, fontWeight: 800, fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
        <a href={`/c/maps/${id}/edit`} style={{ color: C.teal, fontWeight: 700, fontSize: 13, textDecoration: 'none' }}>
          全螢幕開啟 ↗
        </a>
      </div>
      <iframe
        key={id}
        title={title}
        src={`/c/maps/${id}/edit`}
        onLoad={onFrameLoad}
        style={{ width: '100%', height: 'calc(100vh - 150px)', border: 'none', borderRadius: 18, boxShadow: '0 20px 50px rgba(18,52,59,0.12)', background: '#fff' }}
      />
    </div>
  );
};

const TemplateGallery = ({ open, onClose, inline = false, onOpenMap }: GalleryProps): React.ReactElement => {
  const client = use(ClientContext);
  const [style, setStyle] = React.useState<string>('');
  const [category, setCategory] = React.useState<string>('');
  const [busy, setBusy] = React.useState<string>();
  const [error, setError] = React.useState<string>();

  const createFromTemplate = async (tpl: MapTemplate): Promise<void> => {
    if (busy) return;
    setBusy(tpl.title);
    setError(undefined);
    try {
      // Map titles are unique per account: number repeated uses.
      const titles = new Set((await client.fetchAllMaps()).map((m) => m.title));
      let title = tpl.title;
      for (let i = 2; titles.has(title); i++) title = `${tpl.title} (${i})`;
      const theme = style || tpl.theme;
      const mapId = await client.importMap({ title, description: tpl.description, content: buildMapXml(tpl, theme) });
      if (onOpenMap) {
        onOpenMap(mapId, title);
        setBusy(undefined);
      } else {
        window.location.href = `/c/maps/${mapId}/edit`;
      }
    } catch (e) {
      const info = e as { msg?: string };
      setError(info?.msg || '建立失敗，請稍後再試。');
      setBusy(undefined);
    }
  };

  const content = (
    <>
      <div style={{ ...GLASS_DARK, color: '#fff', margin: '16px 24px 0', borderRadius: 24, padding: '18px 28px 16px', position: inline ? 'relative' : 'sticky', top: 16, zIndex: 2 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 24, fontWeight: 800 }}>範例庫</div>
            <div style={{ fontSize: 13, color: C.mint, marginTop: 2 }}>50 張範例 · 10 種風格 · 點一下即建立新的心智圖</div>
          </div>
          {!inline && (
          <Tooltip title="關閉">
            <IconButton onClick={onClose} style={{ color: '#fff' }} aria-label="關閉">
              <CloseIcon />
            </IconButton>
          </Tooltip>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
          <ChipRow
            label="分類"
            items={[{ id: '', name: '全部' }, ...TEMPLATE_CATEGORIES.map((c) => ({ id: c.name, name: c.name }))]}
            value={category}
            onChange={setCategory}
          />
          <ChipRow label="風格" items={[{ id: '', name: '範例預設' }, ...THEMES]} value={style} onChange={setStyle} />
        </div>
      </div>
      <style>{HOVER_CSS}</style>
      {error && <div style={{ margin: '12px 32px 0', padding: 12, borderRadius: 12, background: '#FFF4E5', color: C.amber }}>{error}</div>}
      <div style={{ padding: '8px 32px 48px' }}>
        {TEMPLATE_CATEGORIES.map((cat, ci) => (category && category !== cat.name ? null : (
          <section key={cat.name} style={{ ...GLASS, marginTop: 28, borderRadius: 28, padding: '22px 26px 26px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <span style={{ color: C.teal, fontWeight: 800, letterSpacing: 2, fontSize: 13 }}>SEC.{String(ci + 1).padStart(2, '0')}</span>
              <span style={{ color: C.ink, fontWeight: 800, fontSize: 22 }}>{cat.name}</span>
              <span style={{ color: C.muted, letterSpacing: 2, fontSize: 12 }}>{cat.templates.length} TEMPLATES</span>
              <span style={{ flex: 1 }} />
              <span style={{ color: C.muted, fontSize: 14 }}>{cat.subtitle}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 16 }}>
              {cat.templates.map((tpl) => {
                const look = themeById(style || tpl.theme);
                return (
                  <div
                    key={tpl.title}
                    role="button"
                    tabIndex={0}
                    onClick={() => createFromTemplate(tpl)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && createFromTemplate(tpl)}
                    className="wm-template-card"
                    style={{ cursor: busy ? 'wait' : 'pointer', background: 'rgba(255,255,255,0.72)', border: '1px solid rgba(255,255,255,0.9)', boxShadow: '0 1px 0 rgba(255,255,255,0.8) inset, 0 8px 24px rgba(18,52,59,0.08)', borderRadius: 20, overflow: 'hidden', display: 'flex', flexDirection: 'column', opacity: busy && busy !== tpl.title ? 0.6 : 1 }}
                  >
                    <div style={{ height: 140, margin: 8, borderRadius: 14, overflow: 'hidden', boxShadow: '0 0 0 1px rgba(18,52,59,0.06)' }}>
                      <Thumbnail tpl={tpl} theme={look} />
                    </div>
                    <div style={{ padding: '12px 14px 14px', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                      <div style={{ color: C.teal, fontSize: 11, fontWeight: 800, letterSpacing: 1.5 }}>
                        {cat.tag} · {look.name}
                      </div>
                      <div style={{ color: C.ink, fontSize: 17, fontWeight: 800 }}>{tpl.title}</div>
                      <div style={{ color: C.muted, fontSize: 13, lineHeight: 1.5, flex: 1 }}>{tpl.description}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginTop: 4 }}>
                        <span style={{ color: C.muted }}>{tpl.topics} 個主題</span>
                        <span style={{ color: C.teal, fontWeight: 800, letterSpacing: 1 }}>{busy === tpl.title ? '建立中…' : 'USE →'}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )))}
      </div>
    </>
  );
  if (inline) return <div style={{ paddingBottom: 24 }}>{content}</div>;
  return (
      <Dialog open={open} onClose={onClose} fullScreen slotProps={{ paper: { style: { background: 'radial-gradient(1200px 600px at 10% -10%, #CDEFE5 0%, transparent 60%), radial-gradient(900px 500px at 100% 0%, #FFF1D6 0%, transparent 55%), radial-gradient(1000px 700px at 50% 110%, #D6EEF0 0%, transparent 60%), #F1F7F4' } } }}>
      {content}
    </Dialog>
  );
};

export default TemplateGallery;
