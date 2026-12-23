// src/features/Addresses/types.ts

export interface Address {
  id: string;
  label: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  deliveryInstructions?: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddressPayload {
  label: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  deliveryInstructions?: string;
  isDefault: boolean;
}