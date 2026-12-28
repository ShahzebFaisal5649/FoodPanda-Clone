import { api } from '../../shared/services/api';

export const fetchProducts = () => api('/products').then((d) => d.products);
export const fetchShops = () => api('/shops').then((d) => d.shops);
export const fetchPromos = () => api('/promos').then((d) => d.promos);
