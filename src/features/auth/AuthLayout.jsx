import { img } from '../../shared/utils/img';

export function AuthLayout({ photo, line, title, note, children }) {
  return (
    <div className="min-h-[calc(100vh-112px)] flex items-center justify-center p-4 py-8" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      <div className="w-full max-w-md lg:max-w-4xl lg:grid lg:grid-cols-2 lg:gap-6 lg:items-stretch">
        <div className="relative hidden lg:block overflow-hidden rounded-3xl" aria-hidden="true">
          <img src={img(photo)} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0" style={{ background: 'rgba(24,16,11,.64)' }} />
          <p className="absolute bottom-6 left-6 right-6 text-3xl font-extrabold text-white">{line}</p>
        </div>
        <div className="rise rounded-2xl border px-6 sm:px-8 py-8" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-modal)' }}>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm mt-1 mb-6" style={{ color: 'var(--color-text-secondary)' }}>{note}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
