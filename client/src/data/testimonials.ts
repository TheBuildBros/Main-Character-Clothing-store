export interface TestimonialItem {
  id: string;
  author: string;
  initials: string;
  role: string;
  rating: number;
  quote: string;
}

/**
 * Sample customer testimonials rendered in the homepage horizontal slider.
 * Replace entries in this array with verified customer reviews when ready.
 */
export const TESTIMONIALS: TestimonialItem[] = [
  {
    id: "rev-1",
    author: "Arjun K.",
    initials: "AK",
    role: "Verified Buyer",
    rating: 5,
    quote:
      "Absolutely love the fit and fabric weight. The drop-shoulder tees hold their structure wash after wash and drape cleanly right out of the box.",
  },
  {
    id: "rev-2",
    author: "Darlene R.",
    initials: "DR",
    role: "Brand Stylist",
    rating: 5,
    quote:
      "A clean balance of contemporary streetwear cuts and sharp tailoring. Main Character Cultr brings a level of curation that is hard to find daily.",
  },
  {
    id: "rev-3",
    author: "Pranav M.",
    initials: "PM",
    role: "Verified Buyer",
    rating: 5,
    quote:
      "Picked up the relaxed denim and an overshirt from the drop. The wash tone looks even better in person and sizing was spot on.",
  },
  {
    id: "rev-4",
    author: "Nikhil V.",
    initials: "NV",
    role: "Coimbatore Studio Visitor",
    rating: 5,
    quote:
      "Tried on three different silhouettes in store before deciding. Heavyweight cottons, neat stitching, and zero stiff collars on the shirts.",
  },
  {
    id: "rev-5",
    author: "Siddharth S.",
    initials: "SS",
    role: "Verified Buyer",
    rating: 5,
    quote:
      "The trousers have quickly become my go-to rotation piece. Easy to pair with sneakers or boots and super comfortable through a long day.",
  },
  {
    id: "rev-6",
    author: "Rohan D.",
    initials: "RD",
    role: "Verified Buyer",
    rating: 5,
    quote:
      "Packaging felt minimal and thoughtful, delivery arrived ahead of schedule, and the hoodie weight is genuinely premium for the price.",
  },
];
