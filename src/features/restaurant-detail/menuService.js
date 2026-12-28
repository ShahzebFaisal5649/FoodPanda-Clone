import { api } from '../../shared/services/api';
import { forgetCatalogue } from '../restaurants/restaurantService';

const changed = (r) => { forgetCatalogue(); return r; };
export const addReview = (restaurantId, review) => api(`/restaurants/${restaurantId}/reviews`, { method: 'POST', body: review }).then(changed);
export const deleteReview = (id) => api(`/reviews/${id}`, { method: 'DELETE' }).then(changed);
