type P = { size?: number };
const svg = (size: number, d: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

export const IconToday = ({ size = 24 }: P) =>
  svg(size, <><path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11" /></>);
export const IconHistory = ({ size = 24 }: P) =>
  svg(size, <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>);
export const IconChart = ({ size = 24 }: P) =>
  svg(size, <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>);
export const IconSettings = ({ size = 24 }: P) =>
  svg(size, <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>);
export const IconCheck = ({ size = 24 }: P) => svg(size, <path d="M5 12.5l4.5 4.5L19 7.5" />);
export const IconMusic = ({ size = 22 }: P) =>
  svg(size, <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>);
export const IconArrow =({ size = 20 }: P) => svg(size, <path d="M5 12h14M13 6l6 6-6 6" />);
export const IconBack =({ size = 24 }: P) => svg(size, <path d="M15 18l-6-6 6-6" />);
export const IconChevron = ({ size = 20 }: P) => svg(size, <path d="M9 18l6-6-6-6" />);
export const IconPlus = ({ size = 18 }: P) => svg(size, <path d="M12 5v14M5 12h14" />);
export const IconClose = ({ size = 20 }: P) => svg(size, <path d="M18 6L6 18M6 6l12 12" />);
export const IconSwap = ({ size = 16 }: P) => svg(size, <path d="M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4" />);
export const IconTrash = ({ size = 18 }: P) =>
  svg(size, <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />);
