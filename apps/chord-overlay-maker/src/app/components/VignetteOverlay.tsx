import { FC } from 'react';
import styles from './VignetteOverlay.module.css';

/**
 * VignetteOverlay renders a subtle dark vignette over its parent container.
 * Should be placed as a child of the video container, after overlays.
 */
export type VignetteOverlayProps = {
  className?: string;
};

export const VignetteOverlay: FC<VignetteOverlayProps> = ({ className = '' }) => (
  <div className={`${styles['vignette-overlay']} vignette-overlay ${className}`} aria-hidden="true" />
);
