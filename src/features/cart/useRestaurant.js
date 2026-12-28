import { useQuery } from '@tanstack/react-query';
import { fetchRestaurantById } from '../restaurants/restaurantService';

export function useRestaurant(id) {
  return useQuery({ queryKey: ['restaurant', String(id)], queryFn: () => fetchRestaurantById(id).then((r) => r ?? null), enabled: !!id }).data;
}
