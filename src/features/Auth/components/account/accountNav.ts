// src/features/Auth/components/account/accountNav.ts
import { User, ShoppingBag, MapPin, Bell, List } from "lucide-react";

export const ACCOUNT_NAV_ITEMS = [
  { label: "Overview", href: "/buyer/account/overview", icon: List },
  { label: "Orders", href: "/buyer/account/orders", icon: ShoppingBag },
  { label: "Addresses", href: "/buyer/account/addresses", icon: MapPin },
  { label: "Profile", href: "/buyer/account/profile", icon: User },
  { label: "Notifications", href: "/buyer/account/notifications", icon: Bell },
] as const;