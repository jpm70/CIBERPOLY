import tileBgAlert from '../assets/images/tile_bg_alert_1798384876622.jpg';
import tileBgAudit from '../assets/images/tile_bg_audit_1798384879372.jpg';
import tileBgInfra from '../assets/images/tile_bg_infra_1798384875997.jpg';
import tileBgNetwork from '../assets/images/tile_bg_network_1798384874793.jpg';
import tileBgSecurity from '../assets/images/tile_bg_security_1798384876509.jpg';
import tileBgServers from '../assets/images/tile_bg_servers_1798384876273.jpg';

export interface TileArtConfig {
  image: string;
  /** CSS transform scale/offset to crop seamlessly edge-to-edge */
  transformClass: string;
  /** Object-position for per-tile variation */
  objectPosition: string;
  /** Subtle tint layer (hex with alpha via CSS rgba) */
  tint: string;
  /** Background opacity (0.28..0.52) so text & icons pop clearly */
  opacityClass: string;
}

const ART_BASE = {
  network: tileBgNetwork,
  servers: tileBgServers,
  security: tileBgSecurity,
  infra: tileBgInfra,
  alert: tileBgAlert,
  audit: tileBgAudit,
} as const;

export const TILE_ART_BY_ID: Record<number, TileArtConfig> = {
  // Bottom row (0..10)
  0: {
    image: ART_BASE.audit,
    transformClass: 'scale-[1.6]',
    objectPosition: '50% 50%',
    tint: 'rgba(16, 185, 129, 0.22)',
    opacityClass: 'opacity-45',
  },
  1: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.65]',
    objectPosition: '32% 68%',
    tint: 'rgba(139, 90, 43, 0.24)',
    opacityClass: 'opacity-45',
  },
  2: {
    image: ART_BASE.audit,
    transformClass: 'scale-[1.7]',
    objectPosition: '48% 52%',
    tint: 'rgba(34, 211, 238, 0.16)',
    opacityClass: 'opacity-45',
  },
  3: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.7]',
    objectPosition: '70% 35%',
    tint: 'rgba(139, 90, 43, 0.26)',
    opacityClass: 'opacity-45',
  },
  4: {
    image: ART_BASE.alert,
    transformClass: 'scale-[1.5]',
    objectPosition: '50% 42%',
    tint: 'rgba(244, 63, 94, 0.22)',
    opacityClass: 'opacity-48',
  },
  5: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.5]',
    objectPosition: '50% 50%',
    tint: 'rgba(56, 189, 248, 0.18)',
    opacityClass: 'opacity-50',
  },
  6: {
    image: ART_BASE.servers,
    transformClass: 'scale-[1.4]',
    objectPosition: '28% 50%',
    tint: 'rgba(56, 189, 248, 0.22)',
    opacityClass: 'opacity-45',
  },
  7: {
    image: ART_BASE.alert,
    transformClass: 'scale-[1.55]',
    objectPosition: '45% 55%',
    tint: 'rgba(245, 158, 11, 0.20)',
    opacityClass: 'opacity-48',
  },
  8: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.6]',
    objectPosition: '66% 62%',
    tint: 'rgba(56, 189, 248, 0.22)',
    opacityClass: 'opacity-45',
  },
  9: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.45]',
    objectPosition: '36% 42%',
    tint: 'rgba(56, 189, 248, 0.20)',
    opacityClass: 'opacity-45',
  },
  10: {
    image: ART_BASE.alert,
    transformClass: 'scale-[1.45]',
    objectPosition: '50% 50%',
    tint: 'rgba(245, 158, 11, 0.18)',
    opacityClass: 'opacity-38',
  },

  // Left row (11..20)
  11: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.45]',
    objectPosition: '50% 35%',
    tint: 'rgba(236, 72, 153, 0.22)',
    opacityClass: 'opacity-46',
  },
  12: {
    image: ART_BASE.servers,
    transformClass: 'scale-[1.35]',
    objectPosition: '50% 55%',
    tint: 'rgba(56, 189, 248, 0.20)',
    opacityClass: 'opacity-50',
  },
  13: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.55]',
    objectPosition: '65% 50%',
    tint: 'rgba(236, 72, 153, 0.24)',
    opacityClass: 'opacity-46',
  },
  14: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.6]',
    objectPosition: '35% 42%',
    tint: 'rgba(236, 72, 153, 0.22)',
    opacityClass: 'opacity-45',
  },
  15: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.55]',
    objectPosition: '68% 66%',
    tint: 'rgba(148, 163, 184, 0.16)',
    opacityClass: 'opacity-48',
  },
  16: {
    image: ART_BASE.servers,
    transformClass: 'scale-[1.45]',
    objectPosition: '38% 45%',
    tint: 'rgba(249, 115, 22, 0.22)',
    opacityClass: 'opacity-46',
  },
  17: {
    image: ART_BASE.audit,
    transformClass: 'scale-[1.65]',
    objectPosition: '54% 48%',
    tint: 'rgba(34, 211, 238, 0.18)',
    opacityClass: 'opacity-45',
  },
  18: {
    image: ART_BASE.servers,
    transformClass: 'scale-[1.5]',
    objectPosition: '62% 55%',
    tint: 'rgba(249, 115, 22, 0.22)',
    opacityClass: 'opacity-45',
  },
  19: {
    image: ART_BASE.servers,
    transformClass: 'scale-[1.42]',
    objectPosition: '50% 35%',
    tint: 'rgba(249, 115, 22, 0.24)',
    opacityClass: 'opacity-46',
  },
  20: {
    image: ART_BASE.audit,
    transformClass: 'scale-[1.6]',
    objectPosition: '50% 50%',
    tint: 'rgba(34, 211, 238, 0.22)',
    opacityClass: 'opacity-45',
  },

  // Top row (21..30)
  21: {
    image: ART_BASE.servers,
    transformClass: 'scale-[1.48]',
    objectPosition: '42% 62%',
    tint: 'rgba(239, 68, 68, 0.22)',
    opacityClass: 'opacity-45',
  },
  22: {
    image: ART_BASE.alert,
    transformClass: 'scale-[1.55]',
    objectPosition: '55% 45%',
    tint: 'rgba(245, 158, 11, 0.22)',
    opacityClass: 'opacity-48',
  },
  23: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.65]',
    objectPosition: '58% 35%',
    tint: 'rgba(239, 68, 68, 0.22)',
    opacityClass: 'opacity-45',
  },
  24: {
    image: ART_BASE.servers,
    transformClass: 'scale-[1.45]',
    objectPosition: '70% 48%',
    tint: 'rgba(239, 68, 68, 0.22)',
    opacityClass: 'opacity-46',
  },
  25: {
    image: ART_BASE.network,
    transformClass: 'scale-[1.52]',
    objectPosition: '42% 60%',
    tint: 'rgba(203, 213, 225, 0.14)',
    opacityClass: 'opacity-50',
  },
  26: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.48]',
    objectPosition: '44% 58%',
    tint: 'rgba(234, 179, 8, 0.20)',
    opacityClass: 'opacity-46',
  },
  27: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.52]',
    objectPosition: '58% 38%',
    tint: 'rgba(234, 179, 8, 0.22)',
    opacityClass: 'opacity-46',
  },
  28: {
    image: ART_BASE.infra,
    transformClass: 'scale-[1.28]',
    objectPosition: '68% 68%',
    tint: 'rgba(245, 158, 11, 0.20)',
    opacityClass: 'opacity-50',
  },
  29: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.44]',
    objectPosition: '50% 50%',
    tint: 'rgba(234, 179, 8, 0.22)',
    opacityClass: 'opacity-48',
  },
  30: {
    image: ART_BASE.alert,
    transformClass: 'scale-[1.48]',
    objectPosition: '50% 50%',
    tint: 'rgba(244, 63, 94, 0.26)',
    opacityClass: 'opacity-48',
  },

  // Right row (31..39)
  31: {
    image: ART_BASE.infra,
    transformClass: 'scale-[1.28]',
    objectPosition: '28% 34%',
    tint: 'rgba(34, 197, 94, 0.20)',
    opacityClass: 'opacity-50',
  },
  32: {
    image: ART_BASE.infra,
    transformClass: 'scale-[1.35]',
    objectPosition: '70% 65%',
    tint: 'rgba(34, 197, 94, 0.22)',
    opacityClass: 'opacity-48',
  },
  33: {
    image: ART_BASE.audit,
    transformClass: 'scale-[1.68]',
    objectPosition: '50% 54%',
    tint: 'rgba(34, 211, 238, 0.18)',
    opacityClass: 'opacity-45',
  },
  34: {
    image: ART_BASE.infra,
    transformClass: 'scale-[1.3]',
    objectPosition: '52% 40%',
    tint: 'rgba(34, 197, 94, 0.24)',
    opacityClass: 'opacity-48',
  },
  35: {
    image: ART_BASE.infra,
    transformClass: 'scale-[1.26]',
    objectPosition: '36% 28%',
    tint: 'rgba(56, 189, 248, 0.16)',
    opacityClass: 'opacity-52',
  },
  36: {
    image: ART_BASE.alert,
    transformClass: 'scale-[1.52]',
    objectPosition: '46% 52%',
    tint: 'rgba(245, 158, 11, 0.22)',
    opacityClass: 'opacity-48',
  },
  37: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.46]',
    objectPosition: '50% 34%',
    tint: 'rgba(37, 99, 235, 0.26)',
    opacityClass: 'opacity-50',
  },
  38: {
    image: ART_BASE.alert,
    transformClass: 'scale-[1.48]',
    objectPosition: '52% 58%',
    tint: 'rgba(244, 63, 94, 0.26)',
    opacityClass: 'opacity-50',
  },
  39: {
    image: ART_BASE.security,
    transformClass: 'scale-[1.38]',
    objectPosition: '50% 50%',
    tint: 'rgba(37, 99, 235, 0.28)',
    opacityClass: 'opacity-54',
  },
};

export const FALLBACK_TILE_ART: TileArtConfig = TILE_ART_BY_ID[0];
