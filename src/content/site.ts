/**
 * All website text and business details live here.
 * Anything in [square brackets] is a placeholder: replace it with the real detail.
 * Placeholders are never shown to Google as facts (see isReal below).
 */

import type { ImageMetadata } from "astro";
/*
 * TEMPORARY AI-MADE PHOTOS (made with Canva's image tool, because the client has not sent photos yet).
 * They only show the kind of work. They are not DN Global's team, showroom or jobs.
 * Replace them with real photos before launch: save the new file over the old one in
 * src/assets/photos/ and update "alt" below.
 */
import photoNew from "../assets/photos/new-acs.jpg";
import photoInstall from "../assets/photos/installation.jpg";
import photoRepair from "../assets/photos/repair.jpg";
import photoService from "../assets/photos/service.jpg";
import photoBefore from "../assets/photos/before.jpg";
import photoAfter from "../assets/photos/after.jpg";

/** True when a value is a real detail, not a [placeholder]. */
export const isReal = (value?: string): value is string => !!value && !/\[.*\]/.test(value);

export const business = {
  name: "DN Global",
  legalName: "DN Global Companies (Pvt) Ltd",
  tagline: "Air conditioning, from sale to service",
  summary: "New ACs, installation, repair and service. Showroom in Colombo, working across Sri Lanka.",
  customers: "homes, offices, shops, hotels and restaurants",

  /** Shown on the site, e.g. "+94 77 123 4567" */
  phone: "075 550 0750",
  /** Country code and number, e.g. "94771234567" (spaces and + are removed automatically) */
  whatsapp: "+94 75 550 0750",
  email: "geshanwishwa999@gmail.com",

  street: "503/b Madagodalanda Rd",
  city: "Colombo",
  country: "Sri Lanka",
  countryCode: "LK",
  postalCode: "10150",

  /** Short version for the top of the page */
  hoursShort: "[days and hours]",
  /** Full opening hours for the showroom */
  hours: [
    { days: "[days]", time: "[opening hours]" },
    { days: "[days]", time: "[opening hours]" },
  ],

  /** Google Maps search for the address. Swap for the business's own Maps link (Share > Copy link) if the pin is off. */
  mapUrl: "https://www.google.com/maps/search/?api=1&query=503%2Fb+Madagodalanda+Rd%2C+Colombo+10150%2C+Sri+Lanka",
  reviewsUrl: "[Google reviews link]",
  reviewsSummary: "[Google rating and number of reviews]",
  warranty: "[Warranty details: how long it lasts and what it covers]",

  defaultWhatsAppMessage: "Hi DN Global, I need help with an AC.",
};

/** Studio credit in the footer */
export const studio = {
  name: "Depthwyn",
  /** Studio website, e.g. "https://depthwyn.com". The credit becomes a link once this is real. */
  url: "https://depthwyn.com/",
};

export type ServiceKey = "new" | "install" | "repair" | "service";

export interface Photo {
  src: ImageMetadata;
  /** Describe what the photo shows, for people who cannot see it */
  alt: string;
  /** Which part of the photo to keep when it is cropped (CSS object-position) */
  focus: string;
  /** Same, for the short, wide crop on phones. Optional. */
  focusPhone?: string;
}

export interface Service {
  key: ServiceKey;
  href: string;
  /** Menu label */
  nav: string;
  /** Label on the slat in the top-of-page effect */
  slat: string;
  name: string;
  line: string;
  price: string;
  priceNote: string;
  wa: string;
  cta: string;
  photo: Photo;
  seo: { title: string; description: string };
  page: {
    h1: string;
    intro: string;
    listTitle: string;
    list: string[];
    listNote: string;
    steps: [string, string][];
  };
}

export const services: Service[] = [
  {
    key: "new",
    href: "/new-acs/",
    nav: "New ACs",
    slat: "New ACs",
    name: "New ACs",
    line: "New ACs for homes, offices, shops and hotels. Ask us which size suits your room.",
    price: "From [price]",
    priceNote: "[What the price includes, for example whether installation is included]",
    wa: "Hi DN Global, I'd like to ask about buying a new AC.",
    cta: "Ask about new ACs",
    photo: { src: photoNew, alt: "An AC shop with new wall-mounted split ACs on display and boxed units stacked on the floor", focus: "35% 50%", focusPhone: "40% 45%" },
    seo: {
      title: "New ACs in Colombo | DN Global",
      description:
        "New air conditioners for homes, offices, shops and hotels. Visit our showroom in Colombo or WhatsApp us, and we'll suggest the right size for your room.",
    },
    page: {
      h1: "New ACs for homes, offices and hotels",
      intro:
        "Visit our showroom in Colombo or send us a WhatsApp message. Tell us about your room and we'll suggest the right AC.",
      listTitle: "Choosing the right AC",
      list: [
        "Room size matters most. An AC that is too small for the room runs all day and still struggles to cool it.",
        "Sun and windows add heat. A room with afternoon sun or large windows may need a bigger AC.",
        "The outdoor unit needs a place with open air around it, such as an outside wall or a balcony.",
      ],
      listNote: "Send us the room size and a photo, and we'll suggest a size.",
      steps: [
        ["Message or visit us", "Send a WhatsApp message, call, or come to the showroom in Colombo."],
        ["Choose your AC", "We help you pick the right type and size for the room."],
        ["We can install it", "Our team can install your new AC at your home, office, shop or hotel."],
      ],
    },
  },
  {
    key: "install",
    href: "/ac-installation/",
    nav: "Installation",
    slat: "Installation",
    name: "AC installation",
    line: "We install your AC at your home, office, shop or hotel.",
    price: "From [price]",
    priceNote: "[What the installation price includes]",
    wa: "Hi DN Global, I need an AC installed.",
    cta: "Ask about installation",
    photo: { src: photoInstall, alt: "A technician on a ladder fitting a new split AC onto its wall bracket in a living room", focus: "52% 50%", focusPhone: "55% 12%" },
    seo: {
      title: "AC installation in Colombo and across Sri Lanka | DN Global",
      description:
        "AC installation at your home, office, shop or hotel. Based in Colombo, working across Sri Lanka. WhatsApp or call DN Global.",
    },
    page: {
      h1: "AC installation at your home, office or hotel",
      intro: "We install your AC at your home, office, shop or hotel, from our showroom in Colombo to across Sri Lanka.",
      listTitle: "Good to know before installation",
      list: [
        "The indoor unit goes high on a solid wall, with space around it so the air can move.",
        "The outdoor unit works best in a shaded spot with open air around it.",
        "Pipes run between the two units, so the closer they are, the neater the job.",
      ],
      listNote: "Not sure where it should go? Send us photos of the room and the outside wall.",
      steps: [
        ["Message or call us", "Tell us about the AC and where you want it."],
        ["We agree a time", "We arrange a day and time that suits you."],
        ["We install it", "A technician installs the AC and checks that it cools."],
      ],
    },
  },
  {
    key: "repair",
    href: "/ac-repair/",
    nav: "Repair",
    slat: "AC repair",
    name: "AC repair",
    line: "Not cooling, leaking or making a noise? Tell us what's wrong.",
    price: "From [price]",
    priceNote: "[How repair pricing works, for example the visit charge and parts]",
    wa: "Hi DN Global, my AC needs a repair.",
    cta: "Ask about a repair",
    photo: { src: photoRepair, alt: "A technician testing the circuit board of an open wall-mounted AC with a multimeter", focus: "62% 45%", focusPhone: "60% 38%" },
    seo: {
      title: "AC repair in Colombo and across Sri Lanka | DN Global",
      description:
        "AC not cooling, leaking or making a noise? Send DN Global a WhatsApp message or call. Based in Colombo, working across Sri Lanka.",
    },
    page: {
      h1: "AC repair in Colombo and across Sri Lanka",
      intro: "Not cooling, leaking or making a noise? Send us a WhatsApp message and tell us what's wrong.",
      listTitle: "Tell us what's happening",
      list: [
        "It's not cooling, or only blows warm air",
        "Water is leaking from the indoor unit",
        "It's making a strange noise",
        "It shows an error code or a blinking light",
        "It won't turn on",
        "It has a bad smell",
      ],
      listNote: "A short video or photo of the problem helps us understand it faster.",
      steps: [
        ["Message or call us", "Tell us the problem. A photo or video helps."],
        ["We agree a time", "We arrange a visit that suits you."],
        ["We fix it", "A technician finds the problem and repairs your AC."],
      ],
    },
  },
  {
    key: "service",
    href: "/ac-service/",
    nav: "Service",
    slat: "AC service",
    name: "AC service",
    line: "Regular cleaning and check-ups for your AC.",
    price: "From [price]",
    priceNote: "[What a service includes, and the price per AC]",
    wa: "Hi DN Global, I'd like to book an AC service.",
    cta: "Book a service",
    photo: { src: photoService, alt: "A technician spraying the cooling coil of an open wall AC, with a cleaning bag catching the water", focus: "58% 40%", focusPhone: "58% 22%" },
    seo: {
      title: "AC service in Colombo and across Sri Lanka | DN Global",
      description:
        "Regular AC cleaning and check-ups for homes, offices, shops and hotels. Book an AC service with DN Global by WhatsApp or phone.",
    },
    page: {
      h1: "AC service: regular cleaning and check-ups",
      intro: "Regular cleaning and check-ups for your AC, at your home, office, shop or hotel.",
      listTitle: "Why regular service helps",
      list: [
        "A clean filter lets cool air flow freely.",
        "Dust on the coils makes the AC work harder, which can raise your electricity bill.",
        "A check-up can catch small problems before they turn into a repair.",
      ],
      listNote: "How often? [Your recommended service interval]",
      steps: [
        ["Message or call us", "Tell us how many ACs you have and where they are."],
        ["We agree a time", "We arrange a day and time that suits you."],
        ["We service it", "A technician cleans and checks your AC."],
      ],
    },
  },
];

export const getService = (key: ServiceKey) => services.find((s) => s.key === key)!;

/** Placeholder product cards on the New ACs page. Replace with the real ACs you sell. */
export const products = [
  { type: "[AC type]", detail: "[Brands and sizes]", price: "From [price]" },
  { type: "[AC type]", detail: "[Brands and sizes]", price: "From [price]" },
  { type: "[AC type]", detail: "[Brands and sizes]", price: "From [price]" },
];

export const home = {
  seo: {
    title: "DN Global | AC sales, installation, repair and service in Colombo",
    description:
      "New ACs, AC installation, repair and service for homes, offices, shops and hotels. Showroom in Colombo, working across Sri Lanka. WhatsApp or call us.",
  },
  servicesTitle: "Services and prices",
  servicesIntro: "For homes, offices, shops, hotels and restaurants, across Sri Lanka.",
  proofTitle: "See the difference",
  beforeAfterCaption: "Before and after an AC service",
  /** Example pair (AI-made). Replace with a real before and after from one of your own services. */
  beforePhoto: { src: photoBefore, alt: "Before: an AC with its cover open and both filters clogged with thick dust", focus: "50% 50%" } as Photo,
  afterPhoto: { src: photoAfter, alt: "After: the same AC with both filters washed clean", focus: "50% 50%" } as Photo,
  showroomTitle: "Visit our showroom in Colombo",
  showroomIntro: "See new ACs in person and get advice. Can't visit? We work across Sri Lanka.",
  bandTitle: "Need a new AC, or need yours fixed?",
  bandText: "Send us a WhatsApp message or give us a call.",
};
