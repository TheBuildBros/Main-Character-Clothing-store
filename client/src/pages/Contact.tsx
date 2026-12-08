import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { ScrollReveal } from "@/components/MotionPrimitives";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";

const STUDIO_WHATSAPP_BOOKING_URL = `https://wa.me/919597659446?text=${encodeURIComponent(
  "Hi Main Character Studio, I'd like to book a private fitting at the Bengaluru studio."
)}`;

export default function Contact() {
  useMeta({
    title: "Contact and studio | MainCharacterCulture",
    description:
      "Reach out to MainCharacterCulture for sizing help, orders, or a studio visit. Send a message and our team will reply when you need us.",
  });

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Appointment");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submitMutation = trpc.contact.submit.useMutation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setError("Please fill in your name, email, and message.");
      return;
    }
    if (trimmedName.length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Enter a valid email address.");
      return;
    }
    if (trimmedMessage.length < 5) {
      setError("Please enter a slightly more detailed message.");
      return;
    }

    try {
      await submitMutation.mutateAsync({
        name: trimmedName,
        email: trimmedEmail,
        topic,
        message: trimmedMessage,
      });
      setSubmitted(true);
    } catch (err: any) {
      setError(
        err?.message?.split("\n")[0] ||
          "Could not send your message right now. Please try WhatsApp or try again."
      );
    }
  };

  return (
    <div className="catalog-page max-w-6xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span> CONTACT
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-3 text-[var(--text)]">
            Contact &amp; Studio
          </h1>
          <p className="text-[15px] text-[var(--muted)] max-w-xl leading-relaxed">
            Questions about sizing, orders, or booking a private fitting at our Bengaluru
            studio.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Studio Details */}
        <ScrollReveal className="lg:col-span-5">
          <div className="rounded-xl p-7 sm:p-9 bg-gradient-to-br from-[#002b99] via-[#0057ff] to-[#0094ff] text-white border border-white/15 space-y-6">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">
                Bengaluru Studio
              </h2>
              <p className="text-sm text-white/80 mt-2 leading-relaxed">
                Step inside to try silhouettes in person, explore seasonal drops, and
                consult on fit and fabric.
              </p>
            </div>

            <div className="space-y-4 text-sm text-white/90 pt-4 border-t border-white/15">
              <div className="flex items-start gap-3">
                <MapPin size={17} className="text-[#7fb0ff] shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-display font-semibold text-white">
                    Location
                  </strong>
                  <span>Indiranagar, Bengaluru, India</span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock size={17} className="text-[#7fb0ff] shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-display font-semibold text-white">
                    Hours
                  </strong>
                  <span>By appointment · Monday to Saturday</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://maps.google.com/?q=Indiranagar+Bengaluru"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white !text-[#0b1220] hover:bg-[#eef3ff] font-display text-sm font-medium transition-colors"
              >
                <span>Open in Maps</span>
                <ArrowUpRight size={15} />
              </a>
              <a
                href={STUDIO_WHATSAPP_BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] !text-white font-display text-sm font-medium transition-colors"
              >
                <MessageCircle size={15} aria-hidden="true" />
                <span>Book via WhatsApp</span>
              </a>
            </div>
          </div>
        </ScrollReveal>

        {/* Inquiry Form */}
        <ScrollReveal delay={0.08} className="lg:col-span-7">
          <div className="glass-card p-6 sm:p-9">
            {submitted ? (
              <div className="py-8 text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-br from-[#0047ff] to-[#00aeff] text-white flex items-center justify-center shadow-lg">
                  <CheckCircle2 size={26} />
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold">
                  Message received.
                </h2>
                <p className="text-sm text-[var(--muted)] max-w-md mx-auto">
                  Thanks, {name.trim()}. Our studio team will reply to {email.trim()}{" "}
                  shortly.
                </p>
                <div className="pt-2 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    className="button-primary"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                    }}
                  >
                    Send another note
                  </button>
                  <Link href="/collections" className="text-link px-4">
                    Browse collection <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="auth-form" noValidate>
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                    Send an inquiry
                  </h2>
                </div>

                {error && (
                  <p className="form-alert error" role="alert">
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="form-field">
                    <label htmlFor="contact-name" className="field-label">
                      Your name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav"
                      className="field-input"
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="contact-email" className="field-label">
                      Email address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="field-input"
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label htmlFor="contact-topic" className="field-label">
                    Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="field-input"
                  >
                    <option value="Appointment">Bengaluru studio appointment</option>
                    <option value="Sizing">Fit &amp; sizing guidance</option>
                    <option value="Order">Order &amp; shipping support</option>
                    <option value="Press">Press &amp; collaborations</option>
                  </select>
                </div>

                <div className="form-field">
                  <label htmlFor="contact-message" className="field-label">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what piece or fit you are looking for..."
                    className="field-input py-3 h-auto min-h-[116px] resize-y"
                  />
                </div>

                <motion.button
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="button-primary auth-submit"
                >
                  <span>
                    {submitMutation.isPending ? "Sending..." : "Send message"}
                  </span>
                  <ArrowRight size={16} />
                </motion.button>
              </form>
            )}
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
