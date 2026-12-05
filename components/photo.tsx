/** Fotka z privátního úložiště přes krátkodobou presigned URL. */
export function Photo({ url, alt, className = "" }: { url: string; alt: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- presigned URL platí 5 minut, optimalizace obrázků by ji obešla
  return <img src={url} alt={alt} loading="lazy" className={`bg-emerald-50 object-cover ${className}`} />;
}
