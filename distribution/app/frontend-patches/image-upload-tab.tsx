/*
 *    Wmind: upload a picture for a topic. The picture is shrunk in the browser and stored in the
 *    map itself (as the topic's gallery image, "upload:<width>x<height>:<data URL>").
 */
import React, { ReactElement } from 'react';
import Button from '@mui/material/Button';
import NodeProperty from '../../../../classes/model/node-property';

const MAX_WIDTH = 240;
const MAX_HEIGHT = 180;
const MAX_FILE_BYTES = 15 * 1024 * 1024;

const shrink = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('decode'));
      img.onload = () => {
        const scale = Math.min(1, MAX_WIDTH / img.width, MAX_HEIGHT / img.height);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('canvas'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const png = file.type === 'image/png' || file.type === 'image/gif' || file.type === 'image/svg+xml';
        const data = png ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85);
        resolve(`upload:${width}x${height}:${data}`);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

const ImageUploadTab = ({
  iconModel,
  emojiModel,
}: {
  iconModel: NodeProperty<string | undefined>;
  emojiModel: NodeProperty<string | undefined>;
}): ReactElement => {
  const [error, setError] = React.useState<string>();
  const [preview, setPreview] = React.useState<string>();
  const input = React.useRef<HTMLInputElement>(null);

  const onFile = async (file: File | undefined) => {
    setError(undefined);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('請選擇圖片檔（JPG、PNG、GIF、WebP）。');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError('圖片太大，請選擇 15 MB 以下的檔案。');
      return;
    }
    try {
      const value = await shrink(file);
      setPreview(value.slice(value.indexOf(':data:') + 1));
      if (iconModel.setValue) iconModel.setValue(value);
      if (emojiModel.setValue) emojiModel.setValue(undefined);
    } catch {
      setError('無法讀取這張圖片，請換一張試試。');
    }
  };

  return (
    <div
      style={{ padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFile(e.dataTransfer.files[0]);
      }}
    >
      <div style={{ fontSize: 14, opacity: 0.8 }}>選擇或拖曳一張圖片到這裡，會顯示在主題文字上方。</div>
      <input ref={input} type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => onFile(e.target.files?.[0])} />
      <Button variant="contained" onClick={() => input.current?.click()}>
        上傳圖片
      </Button>
      {preview && <img src={preview} alt="" style={{ maxWidth: MAX_WIDTH, maxHeight: MAX_HEIGHT, borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }} />}
      {error && <div style={{ color: '#b7791f', fontSize: 13 }}>{error}</div>}
      <div style={{ fontSize: 12, opacity: 0.6 }}>圖片會縮小到 {MAX_WIDTH}×{MAX_HEIGHT} 以內並存在心智圖中。</div>
    </div>
  );
};

export default ImageUploadTab;
