export const CONTACT = {
  email: "info@inflinds.com",
  whatsappDigits: "573227147635",
  phoneDigits: "",
  whatsappText: "Hola, quiero saber cómo funciona Inflinds.",
};

export type SocialNetwork = {
  key: "facebook" | "instagram" | "x";
  label: string;
  handle: string;
  href: string;
};

export const SOCIALS: SocialNetwork[] = [
  {
    key: "facebook",
    label: "Facebook",
    handle: "Inflinds",
    href: "https://www.facebook.com/Inflinds",
  },
  {
    key: "instagram",
    label: "Instagram",
    handle: "inflindscol",
    href: "https://www.instagram.com/inflindscol/",
  },
  {
    key: "x",
    label: "X",
    handle: "inflinds",
    href: "https://x.com/inflinds",
  },
];

export type ContactChannel = {
  key: "whatsapp" | "email" | "phone";
  label: string;
  value: string;
  href: string;
  icon: string;
};

const grouped = (digits: string) => {
  const national = digits.startsWith("57") ? digits.slice(2) : digits;
  return national.length === 10
    ? `+57 ${national.slice(0, 3)} ${national.slice(3, 6)} ${national.slice(6)}`
    : `+${digits}`;
};

export function contactChannels(): ContactChannel[] {
  const channels: ContactChannel[] = [];
  if (CONTACT.whatsappDigits) {
    channels.push({
      key: "whatsapp",
      label: "WhatsApp",
      value: grouped(CONTACT.whatsappDigits),
      href: `https://wa.me/${CONTACT.whatsappDigits}?text=${encodeURIComponent(CONTACT.whatsappText)}`,
      icon: "chat",
    });
  }
  channels.push({
    key: "email",
    label: "Correo",
    value: CONTACT.email,
    href: `mailto:${CONTACT.email}`,
    icon: "mail",
  });
  if (CONTACT.phoneDigits) {
    channels.push({
      key: "phone",
      label: "Teléfono",
      value: grouped(CONTACT.phoneDigits),
      href: `tel:+${CONTACT.phoneDigits}`,
      icon: "phone",
    });
  }
  return channels;
}
