import type { SavedAddress } from "../../mockData";

let deliveryAddress: SavedAddress | undefined;

export function saveSap23DeliveryAddress(address: SavedAddress | undefined) {
  deliveryAddress = address;
}

export function getSap23DeliveryAddress() {
  return deliveryAddress;
}
