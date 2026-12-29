/** A page heading set on a photograph. The dark wash keeps the text readable. */
export function PhotoBanner({ photo, title, note, children, className = '', position = 'center' }) {
  return (
    <header className={`photo-banner rise ${className}`}>
      <img src={`/photos/${photo}.webp`} alt="" style={{ objectPosition: position }} />
      <div className="photo-banner-body">
        <h1 className="text-4xl sm:text-6xl font-extrabold leading-[1.02] max-w-2xl">{title}</h1>
        {note && <p className="mt-3 max-w-xl font-semibold text-white/90">{note}</p>}
        {children}
      </div>
    </header>
  );
}
