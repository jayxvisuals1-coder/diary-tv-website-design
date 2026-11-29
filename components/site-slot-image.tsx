import type { PublicSiteImage } from '@/lib/api'

type SiteSlotImageProps = {
  image?: PublicSiteImage
  className: string
  placeholderClassName: string
  label: string
  loading?: 'lazy' | 'eager'
}

export function SiteSlotImage({
  image,
  className,
  placeholderClassName,
  label,
  loading = 'lazy',
}: SiteSlotImageProps) {
  if (!image?.url) {
    return (
      <div className={`${placeholderClassName} site-image-placeholder`} role="img" aria-label={label}>
        <span>Image unavailable</span>
      </div>
    )
  }

  return <img className={className} src={image.url} alt={image.alt || label} loading={loading} />
}
