import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import { useCartStore } from '../cart/store/useCartStore';
import { Modal } from '../../shared/components/Modal';
import { Button } from '../../shared/components/Button';
import { formatCurrency } from '../../shared/utils/formatCurrency';
import toast from 'react-hot-toast';

export function AddItemModal({ item, restaurant, onClose }) {
  // Build initial variant selections
  const [variantSelections, setVariantSelections] = useState(() => {
    const init = {};
    item.variants.forEach((v, i) => {
      if (v.required) init[i] = 0; // default first option
    });
    return init;
  });
  const [selectedAddons, setSelectedAddons] = useState([]);
  const [qty, setQty] = useState(1);

  const addItem = useCartStore(s => s.addItem);

  // Compute price
  const basePrice = item.price;
  const variantDelta = item.variants.reduce((sum, v, i) => {
    const sel = variantSelections[i];
    return sel !== undefined ? sum + (v.options[sel]?.priceDelta || 0) : sum;
  }, 0);
  const addonTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const unitPrice = basePrice + variantDelta + addonTotal;
  const totalPrice = unitPrice * qty;

  // Build variant label for display
  const variantLabel = item.variants
    .map((v, i) => {
      const sel = variantSelections[i];
      return sel !== undefined ? v.options[sel]?.label : null;
    })
    .filter(Boolean)
    .join(', ') || '-';

  const missingRequired = item.variants.some(
    (v, i) => v.required && variantSelections[i] === undefined
  );

  function toggleAddon(addon) {
    setSelectedAddons(prev => {
      const exists = prev.find(a => a.name === addon.name);
      if (exists) return prev.filter(a => a.name !== addon.name);
      return [...prev, addon];
    });
  }

  function handleAdd() {
    if (missingRequired) {
      toast.error('Please select required options');
      return;
    }

    const addonLabel = selectedAddons.length > 0
      ? ` + ${selectedAddons.map(a => a.name).join(', ')}`
      : '';
    const fullLabel = `${variantLabel}${addonLabel}`;

    const result = addItem({
      menuItemId: item.id,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      name: item.name,
      image: item.image,
      price: unitPrice,
      variantLabel: fullLabel,
    });

    if (result === 'cancelled') {
      return;
    }

    // Add qty - 1 more times
    for (let i = 1; i < qty; i++) {
      addItem({
        menuItemId: item.id,
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        name: item.name,
        image: item.image,
        price: unitPrice,
        variantLabel: fullLabel,
      });
    }

    if (result === 'switched') {
      toast('🔄 Cart cleared — new restaurant added', { duration: 3000 });
    } else {
      toast.success(`${item.name} added to cart!`, { duration: 2000 });
    }
    onClose();
  }

  return (
    <Modal isOpen={true} onClose={onClose} title={item.name} size="md">
      <div className="p-5 space-y-5">
        {/* Item image + description */}
        <div className="flex gap-4">
          <img
            src={item.image}
            alt={item.name}
            className="w-24 h-24 rounded-xl object-cover shrink-0"
          />
          <div>
            <p className="text-sm" style={{ color: 'var(--color-text-secondary)' }}>
              {item.description}
            </p>
            <p className="text-base font-bold mt-2" style={{ color: 'var(--color-brand)' }}>
              {formatCurrency(item.price)}
            </p>
          </div>
        </div>

        {/* Variants */}
        {item.variants.map((variant, vi) => (
          <div key={vi}>
            <div className="flex items-center gap-1.5 mb-2">
              <h4 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                {variant.name}
              </h4>
              {variant.required && (
                <span
                  className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                  style={{ backgroundColor: 'var(--color-brand-light)', color: 'var(--color-brand)' }}
                >
                  Required
                </span>
              )}
            </div>
            <div className="space-y-2">
              {variant.options.map((opt, oi) => (
                <label
                  key={oi}
                  className="flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors"
                  style={{
                    backgroundColor: variantSelections[vi] === oi
                      ? 'var(--color-brand-light)'
                      : 'var(--color-bg-secondary)',
                    border: `1.5px solid ${variantSelections[vi] === oi ? 'var(--color-brand)' : 'transparent'}`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`variant-${vi}`}
                      checked={variantSelections[vi] === oi}
                      onChange={() => setVariantSelections(prev => ({ ...prev, [vi]: oi }))}
                      className="accent-brand"
                      style={{ accentColor: 'var(--color-brand)' }}
                    />
                    <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                      {opt.label}
                    </span>
                  </div>
                  {opt.priceDelta !== 0 && (
                    <span className="text-sm font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                      {opt.priceDelta > 0 ? `+${formatCurrency(opt.priceDelta)}` : `-${formatCurrency(Math.abs(opt.priceDelta))}`}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>
        ))}

        {/* Addons */}
        {item.addons.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold mb-2" style={{ color: 'var(--color-text-primary)' }}>
              Add-ons <span style={{ color: 'var(--color-text-muted)' }}>(optional)</span>
            </h4>
            <div className="space-y-2">
              {item.addons.map((addon, ai) => {
                const isChecked = selectedAddons.some(a => a.name === addon.name);
                return (
                  <label
                    key={ai}
                    className="flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors"
                    style={{
                      backgroundColor: isChecked ? 'var(--color-brand-light)' : 'var(--color-bg-secondary)',
                      border: `1.5px solid ${isChecked ? 'var(--color-brand)' : 'transparent'}`,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleAddon(addon)}
                        style={{ accentColor: 'var(--color-brand)' }}
                      />
                      <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>
                        {addon.name}
                      </span>
                    </div>
                    <span className="text-sm font-semibold" style={{ color: 'var(--color-text-secondary)' }}>
                      +{formatCurrency(addon.price)}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {/* Qty + Add to cart */}
        <div
          className="flex items-center justify-between pt-4 border-t"
          style={{ borderColor: 'var(--color-border)' }}
        >
          {/* Qty control */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQty(q => Math.max(1, q - 1))}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
              style={{ backgroundColor: 'var(--color-bg-tertiary)', color: 'var(--color-text-primary)' }}
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-6 text-center text-base font-bold" style={{ color: 'var(--color-text-primary)' }}>
              {qty}
            </span>
            <button
              onClick={() => setQty(q => q + 1)}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
              style={{ backgroundColor: 'var(--color-brand)', color: '#fff' }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <Button
            id="add-to-cart-confirm-btn"
            onClick={handleAdd}
            variant="primary"
            size="md"
          >
            Add • {formatCurrency(totalPrice)}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
