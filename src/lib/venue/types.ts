export type Tier = { id: string; name: string; price: number; color: string };

export type Seat = {
  x: number;
  y: number;
  z: number;
  /** rotation around Y so local +Z faces the focal point */
  yaw: number;
  /** bottom of the riser block under this seat */
  floor: number;
  depth: number;
  tier: number;
  section: number;
  row: number;
  num: number;
};

export type VenueKind = "stadium" | "theater" | "arena" | "amphitheater" | "custom";

export type VenueLayout = {
  id: string;
  name: string;
  kind: VenueKind;
  tagline: string;
  tiers: Tier[];
  sections: string[];
  seats: Seat[];
  focal: [number, number, number];
  camera: { position: [number, number, number]; target: [number, number, number] };
  spacing: number;
};
