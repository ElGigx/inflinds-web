import Icon from "./Icon";
import { contactChannels } from "@/lib/contact";

export default function ContactBar() {
  const channels = contactChannels();
  return (
    <ul className="flex items-center gap-1" aria-label="Contacto directo">
      {channels.map((channel) => (
        <li key={channel.key}>
          <a
            href={channel.href}
            target={channel.key === "whatsapp" ? "_blank" : undefined}
            rel={channel.key === "whatsapp" ? "noopener noreferrer" : undefined}
            aria-label={`${channel.label}: ${channel.value}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-2 text-fog-300 transition-colors hover:bg-white/5 hover:text-white xl:px-3"
          >
            <Icon name={channel.icon} className="h-5 w-5" />
            {channel.key === "whatsapp" && (
              <span className="hidden text-sm font-bold xl:inline">WhatsApp</span>
            )}
          </a>
        </li>
      ))}
    </ul>
  );
}
