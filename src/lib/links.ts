import { business, isReal } from "../content/site";

/** WhatsApp link with a message already typed. Works without a number too (the visitor picks a contact). */
export function waHref(message: string = business.defaultWhatsAppMessage): string {
  const number = isReal(business.whatsapp) ? business.whatsapp.replace(/\D/g, "") : "";
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/** Phone link. Until the real number is added, it goes to the contact page. */
export function telHref(): string {
  return isReal(business.phone) ? `tel:${business.phone.replace(/[^\d+]/g, "")}` : "/contact/#call";
}

export function mailHref(): string {
  return isReal(business.email) ? `mailto:${business.email}` : "/contact/#email";
}
