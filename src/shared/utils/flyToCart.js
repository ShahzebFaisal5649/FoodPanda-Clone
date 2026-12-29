// A dish photo hops from where it was tapped into the basket.
export function flyToCart(from, image) {
  const cart = [...document.querySelectorAll('[data-cart-target]')].find((el) => el.offsetParent !== null);
  if (!from || !cart || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = from.getBoundingClientRect();
  const b = cart.getBoundingClientRect();
  const dot = document.createElement('img');
  dot.src = image;
  dot.alt = '';
  dot.style.cssText = `position:fixed;z-index:60;left:${a.left + a.width / 2 - 28}px;top:${a.top + a.height / 2 - 28}px;width:56px;height:56px;border-radius:50%;object-fit:cover;border:3px solid #FFD23F;pointer-events:none`;
  document.body.append(dot);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  dot.animate(
    [{ transform: 'none' }, { transform: `translate(${dx * 0.5}px, ${Math.min(dy, 0) - 90}px) scale(1.15) rotate(20deg)`, offset: 0.45 }, { transform: `translate(${dx}px, ${dy}px) scale(.25) rotate(60deg)` }],
    { duration: 650, easing: 'cubic-bezier(.4,0,.4,1)' },
  ).onfinish = () => {
    dot.remove();
    cart.classList.remove('wobble');
    void cart.offsetWidth;
    cart.classList.add('wobble');
  };
}
