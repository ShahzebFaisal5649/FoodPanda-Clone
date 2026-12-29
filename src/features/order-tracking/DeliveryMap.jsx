import { StreetMap } from '../../shared/map/StreetMap';
import ROUTES from './routes.json';

/**
 * The delivery on a real street map. Zestrun has no GPS from riders, so the route runs from the
 * kitchen's neighbourhood to a nearby one and the rider's place is estimated from the order time.
 */
export function DeliveryMap({ city, progress, from, seed = 0 }) {
  const { routes } = ROUTES[city] || ROUTES.Islamabad;
  const route = routes[seed % routes.length];
  return (
    <figure className="m-0">
      <StreetMap className="h-80 sm:h-[26rem] rounded-[24px] overflow-hidden" progress={progress}
        options={{ route, from, to: 'Drop-off area' }}
        label={`Street map of ${city || 'the city'}. The rider is about ${Math.round(progress * 100)}% of the way.`} />
      <figcaption className="text-xs mt-2" style={{ color: 'var(--color-text-secondary)' }}>
        Real streets, illustrative trip: the rider&rsquo;s position is estimated from the order time, not tracked by GPS, and the end point is not your address.
      </figcaption>
    </figure>
  );
}
