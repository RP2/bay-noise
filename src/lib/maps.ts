export interface MapLinks {
  apple: string;
  google: string;
}

export function mapsQuery(address: string | null, city: string | null): string | null {
  const parts = [address, city]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(", ") : null;
}

export function mapLinks(address: string | null, city: string | null): MapLinks | null {
  const query = mapsQuery(address, city);
  if (!query) return null;
  const encoded = encodeURIComponent(query);
  return {
    apple: `https://maps.apple.com/?q=${encoded}`,
    google: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
  };
}
