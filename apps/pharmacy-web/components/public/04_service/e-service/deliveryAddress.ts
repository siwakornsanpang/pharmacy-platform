import type { SavedAddress } from "./mockData";

const deliveryAddresses = new Map<string, SavedAddress>();

export function saveDeliveryAddress(slug: string, address: SavedAddress | undefined) {
  if (address) deliveryAddresses.set(slug, address);
  else deliveryAddresses.delete(slug);
}

export function getDeliveryAddress(slug: string) {
  return deliveryAddresses.get(slug);
}
