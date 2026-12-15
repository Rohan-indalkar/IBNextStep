export default function UploadProgress({ percent }) {
  if (percent == null) return null;
  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ height: 8, background: '#eee', borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ width: `${percent}%`, height: '100%', background: 'var(--color-primary)', transition: 'width .2s' }} />
      </div>
      <div style={{ fontSize: 12, marginTop: 6 }}>{Math.round(percent)}% uploaded</div>
    </div>
  );
}
