// The Channels, Telegram and email first, shared by Contact and the Footer.
export const channels = [
  { name: "Telegram", handle: "@qtrsb", href: "https://t.me/qtrsb", icon: "telegram" },
  { name: "Email", handle: "hello@opalhq.xyz", href: "mailto:hello@opalhq.xyz", icon: "mail", copy: true },
  { name: "Opal on X", handle: "@opal_hq", href: "https://x.com/opal_hq", icon: "x" },
  { name: "Nitish on X", handle: "@nitish_boht", href: "https://x.com/nitish_boht", icon: "x" },
  { name: "GitHub", handle: "jewl-labs/opal", href: "https://github.com/jewl-labs/opal", icon: "github" },
] as const;

export const direct = channels.slice(0, 2);
