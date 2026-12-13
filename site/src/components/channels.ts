const telegram = { name: "Telegram", handle: "@qtrsb", href: "https://t.me/qtrsb", icon: "telegram" } as const;
const email = { name: "Email", handle: "hello@opalhq.xyz", href: "mailto:hello@opalhq.xyz", icon: "mail", copy: true } as const;
const opal = { name: "Opal on X", handle: "@opal_hq", href: "https://x.com/opal_hq", icon: "x" } as const;
const nitish = { name: "Nitish on X", handle: "@nitish_boht", href: "https://x.com/nitish_boht", icon: "x" } as const;
const github = { name: "GitHub", handle: "jewl-labs/opal", href: "https://github.com/jewl-labs/opal", icon: "github" } as const;

export const direct = [email, telegram];
export const channels = [telegram, email, opal, nitish, github];
export const footerGroups = [
  { label: "Opal", links: [opal, email, telegram, github] },
  { label: "Nitish", links: [nitish] },
];
