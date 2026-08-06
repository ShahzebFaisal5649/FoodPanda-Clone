import { useState } from 'react';
import { MapPin, Navigation, Landmark } from 'lucide-react';
import { Modal } from '../../shared/components/Modal';
import { Button } from '../../shared/components/Button';
import { useLocationStore } from '../../shared/store/useLocationStore';
import toast from 'react-hot-toast';

const POPULAR_LOCATIONS = [
  { city: 'Islamabad', address: 'Blue Area, Islamabad' },
  { city: 'Islamabad', address: 'F-7 Markaz, Islamabad' },
  { city: 'Lahore', address: 'Gulberg III, Lahore' },
  { city: 'Lahore', address: 'DHA Phase 5, Lahore' },
  { city: 'Karachi', address: 'Clifton Block 8, Karachi' },
  { city: 'Karachi', address: 'PECHS Block 2, Karachi' },
  { city: 'Rawalpindi', address: 'Saddar, Rawalpindi' },
];

export function AddressModal({ isOpen, onClose }) {
  const { city, address, setLocation } = useLocationStore();
  const [inputAddress, setInputAddress] = useState(address || '');
  const [selectedCity, setSelectedCity] = useState(city || 'Islamabad');
  const [locating, setLocating] = useState(false);

  function handleSave(e) {
    if (e) e.preventDefault();
    if (!inputAddress.trim()) {
      toast.error('Please enter a valid address');
      return;
    }
    // Guess city based on input or default to current
    let guessedCity = selectedCity;
    const lower = inputAddress.toLowerCase();
    if (lower.includes('lahore')) guessedCity = 'Lahore';
    else if (lower.includes('karachi')) guessedCity = 'Karachi';
    else if (lower.includes('islamabad')) guessedCity = 'Islamabad';
    else if (lower.includes('rawalpindi')) guessedCity = 'Rawalpindi';
    else if (lower.includes('peshawar')) guessedCity = 'Peshawar';
    else if (lower.includes('quetta')) guessedCity = 'Quetta';

    setLocation(guessedCity, inputAddress.trim());
    toast.success(`Address updated to ${guessedCity}`);
    onClose();
  }

  function handleLocateMe() {
    setLocating(true);
    // Simulate GPS locating
    setTimeout(() => {
      const simulatedAddresses = [
        { city: 'Islamabad', address: 'Sector F-10/3, Street 12, Islamabad' },
        { city: 'Lahore', address: 'MM Alam Road, Gulberg V, Lahore' },
        { city: 'Karachi', address: 'DHA Phase 6, Khayaban-e-Ittehad, Karachi' },
      ];
      const pick = simulatedAddresses[Math.floor(Math.random() * simulatedAddresses.length)];
      setInputAddress(pick.address);
      setSelectedCity(pick.city);
      setLocating(false);
      toast.success('Location simulated successfully! 📍');
    }, 1200);
  }

  function handlePillClick(loc) {
    setInputAddress(loc.address);
    setSelectedCity(loc.city);
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Select Delivery Location"
      size="sm"
    >
      <div className="p-5 space-y-5">
        {/* Address Input */}
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>
              Delivery Address
            </label>
            <div className="relative">
              <MapPin className="absolute left-3 top-3.5 w-4 h-4" style={{ color: 'var(--color-brand)' }} />
              <input
                type="text"
                value={inputAddress}
                onChange={e => setInputAddress(e.target.value)}
                placeholder="Enter your street name, area, or city"
                className="w-full pl-9 pr-4 py-3 rounded-xl text-sm focus:outline-none"
                style={{
                  backgroundColor: 'var(--color-bg-secondary)',
                  border: '1.5px solid var(--color-border)',
                  color: 'var(--color-text-primary)',
                }}
              />
            </div>
          </div>

          {/* Locate Me */}
          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold border-2 transition-all hover:opacity-90 disabled:opacity-50"
            style={{
              borderColor: 'var(--color-brand)',
              color: 'var(--color-brand)',
              backgroundColor: 'var(--color-brand-light)',
            }}
          >
            <Navigation className={`w-4 h-4 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Locating...' : 'Locate Me (Simulate GPS)'}
          </button>
        </form>

        {/* Popular Locations */}
        <div>
          <div className="flex items-center gap-1.5 mb-2.5">
            <Landmark className="w-3.5 h-3.5" style={{ color: 'var(--color-text-muted)' }} />
            <span className="text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--color-text-secondary)' }}>
              Popular Locations
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {POPULAR_LOCATIONS.map((loc, idx) => {
              const isActive = inputAddress === loc.address;
              return (
                <button
                  key={idx}
                  onClick={() => handlePillClick(loc)}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium transition-all"
                  style={{
                    backgroundColor: isActive ? 'var(--color-brand)' : 'var(--color-bg-secondary)',
                    color: isActive ? '#fff' : 'var(--color-text-primary)',
                    border: `1.5px solid ${isActive ? 'var(--color-brand)' : 'var(--color-border)'}`,
                  }}
                >
                  {loc.address}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <Button
            onClick={() => handleSave()}
            className="w-full"
            size="md"
          >
            Confirm Location
          </Button>
        </div>
      </div>
    </Modal>
  );
}
