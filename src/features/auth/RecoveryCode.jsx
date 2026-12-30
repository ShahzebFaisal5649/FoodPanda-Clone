export function RecoveryCode({ code }) {
  return (
    <div className="space-y-3">
      <p className="rounded-2xl border-2 border-dashed p-4 text-center font-mono text-lg font-bold break-all select-all" style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-bg-secondary)' }} data-testid="recovery-code">{code}</p>
      <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>If you forget your password, this code and your email set a new one. It works once and will not be shown again, so keep it somewhere safe.</p>
    </div>
  );
}
