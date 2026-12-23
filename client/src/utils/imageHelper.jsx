import React from 'react';
import manifest from './imageManifest.json';

export function getOptimizedImage(url, variant = 'card') {
  if (!url || typeof url !== 'string') {
    return { src: '', srcSet: undefined, width: undefined, height: undefined };
  }
  const entry = manifest[url];
  if (!entry) {
    return { src: url, srcSet: undefined, width: undefined, height: undefined };
  }

  const hasResponsive = entry.sm && entry.sm !== entry.webp && entry.smW && entry.w;
  const srcSet = hasResponsive ? `${entry.sm} ${entry.smW}w, ${entry.webp} ${entry.w}w` : undefined;

  if (variant === 'hero' || variant === 'full') {
    return {
      src: entry.webp,
      srcSet,
      width: entry.w,
      height: entry.h,
    };
  }

  if (variant === 'logo') {
    return {
      src: entry.sm || entry.webp,
      srcSet: undefined,
      width: entry.smW || entry.w,
      height: entry.smH || entry.h,
    };
  }

  // Default: card / thumbnail / gallery (prefer smaller variant + responsive srcset)
  return {
    src: entry.sm || entry.webp,
    srcSet,
    width: entry.smW || entry.w,
    height: entry.smH || entry.h,
  };
}

export function OptimizedImage({
  src,
  alt = '',
  variant = 'card',
  sizes,
  width,
  height,
  loading = 'lazy',
  decoding = 'async',
  fetchPriority,
  className = '',
  ...rest
}) {
  const opt = getOptimizedImage(src, variant);
  if (!opt.src) return null;

  const finalSizes =
    sizes ||
    (variant === 'hero' || variant === 'full'
      ? '100vw'
      : variant === 'logo'
        ? undefined
        : '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px');

  return (
    <img
      src={opt.src}
      srcSet={opt.srcSet}
      sizes={opt.srcSet ? finalSizes : undefined}
      alt={alt}
      width={width || opt.width}
      height={height || opt.height}
      loading={loading}
      decoding={decoding}
      fetchPriority={fetchPriority}
      className={className}
      {...rest}
    />
  );
}

export default OptimizedImage;
