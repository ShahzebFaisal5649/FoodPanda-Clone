import { img } from '../../shared/utils/img';

export function AuthLayout({ photo, line, title, note, children }) {
  return (
    <div className="min-h-[calc(100vh-112px)] flex items-center justify-center p-4 py-8" style={{ backgroundColor: 'var(--color-bg-secondary)' }}>
      <div className="w-full max-w-md lg:max-w-4xl lg:grid lg:grid-cols-2 lg:gap-6 lg:items-stretch">
        <div className="relative hidden lg:block overflow-hidden rounded-3xl" aria-hidden="true">
          <img src={img(photo)} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <p className="absolute bottom-4 left-4 right-4 block-butter rounded-[22px] p-5 text-3xl font-extrabold leading-tight" style={{ fontFamily: 'var(--font-display)' }}>{line}</p>
        </div>
        <div className="rise rounded-[28px] border-2 px-6 sm:px-8 py-8" style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-modal)' }}>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm mt-1 mb-6" style={{ color: 'var(--color-text-secondary)' }}>{note}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
