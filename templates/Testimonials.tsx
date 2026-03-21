"use client";

/**
 * Testimonials Template Schema for AI Generation
 * 
 * @example
 * {
 *   title: "What Our Customers Say",
 *   testimonials: [
 *     {
 *       quote: "This product changed my life!",
 *       author: "John Doe",
 *       role: "CEO",
 *       company: "Acme Inc",
 *       rating: 5
 *     }
 *   ],
 *   variant: "cards" | "carousel"
 * }
 */
export interface Testimonial {
  quote: string;
  author: string;
  role?: string;
  company?: string;
  avatar?: string;
  rating?: number;
}

export interface TestimonialsSchema {
  title?: string;
  subtitle?: string;
  testimonials: Testimonial[];
  variant?: "cards" | "carousel";
  accentColor?: string;
}

interface TestimonialsProps extends TestimonialsSchema {}

export function Testimonials({
  title = "What Our Customers Say",
  subtitle,
  testimonials,
  variant = "cards",
  accentColor = "#00d4ff",
}: TestimonialsProps) {
  const renderStars = (rating: number) => {
    return (
      <div className="flex gap-1">
        {[...Array(5)].map((_, i) => (
          <svg
            key={i}
            className={`w-4 h-4 ${i < rating ? "text-yellow-400" : "text-zinc-700"}`}
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        ))}
      </div>
    );
  };

  return (
    <section className="relative py-24 bg-[#0a0a0a] overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,212,255,0.03),transparent_50%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:60px_60px] opacity-[0.03]" />

      <div className="relative max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}
        </div>

        {/* Testimonials grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-8 transition-all duration-300 hover:border-zinc-700"
            >
              {/* Quote icon */}
              <svg
                className="w-8 h-8 mb-4"
                style={{ color: accentColor }}
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
              </svg>

              {/* Rating */}
              {testimonial.rating && (
                <div className="mb-4">
                  {renderStars(testimonial.rating)}
                </div>
              )}

              {/* Quote */}
              <p className="text-zinc-300 text-lg mb-6 leading-relaxed">
                "{testimonial.quote}"
              </p>

              {/* Author */}
              <div className="flex items-center gap-4">
                {testimonial.avatar ? (
                  <img
                    src={testimonial.avatar}
                    alt={testimonial.author}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center text-black font-semibold"
                    style={{ backgroundColor: accentColor }}
                  >
                    {testimonial.author.charAt(0)}
                  </div>
                )}
                <div>
                  <div className="font-medium text-white">{testimonial.author}</div>
                  {(testimonial.role || testimonial.company) && (
                    <div className="text-sm text-zinc-500">
                      {testimonial.role}{testimonial.role && testimonial.company && " at "}{testimonial.company}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Testimonials;