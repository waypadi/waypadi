import type { GeoPoint } from '@/lib/api/types';

type GoogleMapsPreviewProps = {
  title: string;
  origin?: GeoPoint;
  destination?: GeoPoint;
  marker?: GeoPoint;
};

function coordinates(point: GeoPoint): string {
  const [longitude, latitude] = point.coordinates;
  return `${latitude},${longitude}`;
}

export function GoogleMapsPreview({
  title,
  origin,
  destination,
  marker,
}: GoogleMapsPreviewProps) {
  const apiKey = process.env.NEXT_PUBLIC_MAPS_API_KEY;
  const directionsUrl =
    origin && destination
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(
          coordinates(origin),
        )}&destination=${encodeURIComponent(
          coordinates(destination),
        )}&travelmode=driving`
      : null;
  const placeUrl = marker
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        coordinates(marker),
      )}`
    : null;
  const embedUrl =
    apiKey && marker
      ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
          apiKey,
        )}&q=${encodeURIComponent(coordinates(marker))}`
      : apiKey && directionsUrl && origin && destination
        ? `https://www.google.com/maps/embed/v1/directions?key=${encodeURIComponent(
            apiKey,
          )}&origin=${encodeURIComponent(
            coordinates(origin),
          )}&destination=${encodeURIComponent(
            coordinates(destination),
          )}&mode=driving`
        : null;
  const externalUrl = placeUrl ?? directionsUrl;

  return (
    <section
      aria-label={title}
      className="overflow-hidden rounded-xl border border-[#eee4d6] bg-[#fbf7ef]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <h2 className="m-0 text-[10px] font-bold uppercase tracking-[1px] text-[#715a3f]">
          {title}
        </h2>
        {externalUrl ? (
          <a
            className="text-[10px] font-bold text-[#8a5a1c] underline"
            href={externalUrl}
            rel="noreferrer"
            target="_blank"
          >
            Open in Google Maps
          </a>
        ) : null}
      </div>
      {embedUrl ? (
        <iframe
          allowFullScreen
          className="block h-56 w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          src={embedUrl}
          title={title}
        />
      ) : (
        <p className="m-0 border-t border-[#eee4d6] px-3 py-3 text-[10px] leading-[1.6] text-[#8a7b67]">
          {externalUrl
            ? 'Embedded map preview needs a referrer-restricted NEXT_PUBLIC_MAPS_API_KEY.'
            : 'Choose both locations to preview the route.'}
        </p>
      )}
    </section>
  );
}
