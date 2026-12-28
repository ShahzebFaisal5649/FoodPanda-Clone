import { useState } from 'react';
import { MapPin } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from '../../shared/components/Modal';
import { Button } from '../../shared/components/Button';
import { useLocationStore } from '../../shared/store/useLocationStore';
import { useAddresses } from '../account/useAddresses';

const CITIES = ['Islamabad', 'Lahore', 'Karachi', 'Rawalpindi'];

export function AddressModal({ isOpen, onClose }) {
  if (!isOpen) return null;
  return <Picker onClose={onClose} />;
}

function Picker({ onClose }) {
  const { city, address, setLocation } = useLocationStore();
  const { addresses } = useAddresses();
  const [line, setLine] = useState(CITIES.includes(address) ? '' : address);
  const [place, setPlace] = useState(city);

  function save(e) {
    e.preventDefault();
    setLocation(place, line.trim() || place);
    toast.success(`Delivering in ${place}`);
    onClose();
  }

  return (
    <Modal isOpen onClose={onClose} title="Where to?" size="sm">
      <div className="p-5 space-y-5">
        <form onSubmit={save} className="space-y-3">
          <label className="block text-sm font-medium">City
            <select className="admin-input w-full mt-1.5" value={place} onChange={(e) => setPlace(e.target.value)}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="block text-sm font-medium">Street address
            <input className="admin-input w-full mt-1.5" value={line} onChange={(e) => setLine(e.target.value.slice(0, 200))} placeholder="House, street, area" />
          </label>
          <Button type="submit" className="w-full">Confirm location</Button>
        </form>
        {addresses.length > 0 && (
          <div>
            <p className="text-sm font-bold mb-2">Saved addresses</p>
            {addresses.map((a) => (
              <button key={a.id} onClick={() => { setLocation(a.city, a.line); onClose(); }} className="w-full flex items-center gap-2 text-left py-2.5 border-t text-sm cursor-pointer" style={{ borderColor: 'var(--color-border)' }}>
                <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--color-brand)' }} />
                <span className="truncate"><strong>{a.label}</strong> {a.line}, {a.city}</span>
              </button>
            ))}
          </div>
        )}
        <p className="text-xs" style={{ color: 'var(--color-text-secondary)' }}>The location picked here is saved on this device.</p>
      </div>
    </Modal>
  );
}
