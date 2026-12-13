import {
  Add01Icon,
  ArrowLeft02Icon,
  ArrowRight01Icon,
  ArrowRight02Icon,
  ArrowUpRight01Icon,
  BlockchainIcon,
  BookOpen01Icon,
  Cancel01Icon,
  CheckmarkBadge01Icon,
  CommandLineIcon,
  Copy01Icon,
  File01Icon,
  Github01Icon,
  HashtagIcon,
  LaptopIcon,
  Link01Icon,
  Mail01Icon,
  Menu01Icon,
  Moon02Icon,
  NewTwitterIcon,
  RssIcon,
  Search01Icon,
  SourceCodeIcon,
  Sun03Icon,
  TelegramIcon,
  Tick02Icon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons";

const icons = {
  "right-arrow": ArrowRight02Icon,
  "right-caret": ArrowRight01Icon,
  add: Add01Icon,
  bars: Menu01Icon,
  blockchain: BlockchainIcon,
  book: BookOpen01Icon,
  "checkmark-badge": CheckmarkBadge01Icon,
  close: Cancel01Icon,
  copy: Copy01Icon,
  external: ArrowUpRight01Icon,
  file: File01Icon,
  github: Github01Icon,
  hashtag: HashtagIcon,
  laptop: LaptopIcon,
  link: Link01Icon,
  magnifier: Search01Icon,
  mail: Mail01Icon,
  moon: Moon02Icon,
  rss: RssIcon,
  "source-code": SourceCodeIcon,
  sun: Sun03Icon,
  telegram: TelegramIcon,
  terminal: CommandLineIcon,
  tick: Tick02Icon,
  wallet: Wallet01Icon,
  x: NewTwitterIcon,
"left-arrow": ArrowLeft02Icon,
};

export type IconName = keyof typeof icons;

export const strokeAttributes = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": "1.5",
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
};

export function iconPaths(name: IconName) {
  return icons[name].map(([, attrs]) => attrs.d);
}
