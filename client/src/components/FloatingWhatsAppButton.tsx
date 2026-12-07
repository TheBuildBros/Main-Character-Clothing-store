const STORE_WHATSAPP_NUMBER = "919597659446";
const DEFAULT_MESSAGE =
  "Hi Main Character Studio, I would like to know more about your collection.";

const WHATSAPP_URL = `https://wa.me/${STORE_WHATSAPP_NUMBER}?text=${encodeURIComponent(
  DEFAULT_MESSAGE
)}`;

/**
 * Fixed floating WhatsApp CTA linking storefront visitors directly to the store WhatsApp chat.
 */
export function FloatingWhatsAppButton() {
  return (
    <div className="fixed right-4 sm:right-7 bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:bottom-7 z-40">
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="group relative w-[52px] h-[52px] sm:w-14 sm:h-14 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] !text-white shadow-[0_10px_28px_rgba(37,211,102,0.38)] hover:shadow-[0_14px_34px_rgba(37,211,102,0.48)] flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
      >
        <span
          aria-hidden="true"
          className="hidden sm:inline-flex items-center whitespace-nowrap pointer-events-none absolute right-full mr-3 px-3.5 py-2 rounded-full bg-[#071430] text-white font-display text-xs font-medium tracking-wide shadow-[0_8px_22px_rgba(7,20,48,0.22)] opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-200"
        >
          Chat on WhatsApp
        </span>

        <svg
          viewBox="0 0 32 32"
          fill="currentColor"
          aria-hidden="true"
          className="w-7 h-7"
        >
          <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.592 4.46 1.716 6.404L3.1 29.06l6.816-1.788A12.74 12.74 0 0 0 16.004 28.8c7.06 0 12.8-5.74 12.8-12.8s-5.74-12.8-12.8-12.8Zm0 23.452a10.62 10.62 0 0 1-5.416-1.484l-.388-.232-4.044 1.06 1.08-3.944-.252-.404a10.614 10.614 0 0 1-1.628-5.648c0-5.876 4.776-10.652 10.648-10.652 5.876 0 10.652 4.776 10.652 10.652 0 5.872-4.776 10.652-10.652 10.652Zm5.844-7.976c-.32-.16-1.896-.936-2.188-1.044-.292-.108-.504-.16-.716.16-.212.32-.824 1.044-1.012 1.256-.184.212-.372.24-.692.08-.32-.16-1.352-.5-2.576-1.592-.952-.848-1.596-1.896-1.784-2.216-.184-.32-.02-.492.14-.652.144-.144.32-.372.48-.56.16-.184.212-.32.32-.532.108-.212.052-.4-.028-.56-.08-.16-.716-1.732-.984-2.372-.256-.62-.52-.536-.716-.544-.184-.012-.4-.012-.612-.012a1.18 1.18 0 0 0-.852.4c-.292.32-1.116 1.092-1.116 2.664 0 1.572 1.144 3.092 1.304 3.304.16.212 2.252 3.44 5.456 4.824.764.328 1.36.524 1.824.672.768.244 1.464.208 2.016.128.616-.092 1.896-.776 2.164-1.524.268-.748.268-1.388.188-1.524-.08-.132-.292-.212-.612-.372Z" />
        </svg>
      </a>
    </div>
  );
}
