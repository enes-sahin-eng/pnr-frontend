"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

interface SlideData {
  subtitle: string;
  title: string;
  description: string;
  button: string;
  link: string;
}

interface HeroSliderProps {
  slides: SlideData[];
  lang: string;
}

const images = [
  "/images/slider_1.jpg",
  "/images/slider_2.jpg",
  "/images/slider_3.jpg",
  "/images/hero.jpg",
];

export default function HeroSlider({ slides, lang }: HeroSliderProps) {
  const [current, setCurrent] = useState(0);

  // Foolproof auto-play
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nextSlide = () => {
    setCurrent((prev) => (prev + 1) % images.length);
  };

  const prevSlide = () => {
    setCurrent((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <div className="px-4 py-6 w-full bg-[var(--color-brand-cream)]">
      <section className="relative max-w-[1400px] mx-auto w-full h-[75vh] min-h-[600px] flex items-center justify-center overflow-hidden rounded-3xl shadow-xl group">
        {/* Images Layer */}
        {images.map((imgSrc, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-all duration-[1500ms] ease-out ${
              index === current
                ? "opacity-100 z-0 scale-100"
                : "opacity-0 -z-10 scale-110"
            }`}
          >
            <Image
              src={imgSrc}
              alt={slides[index % slides.length]?.title || "PNR Çanta"}
              fill
              priority={index === 0}
              unoptimized
              className="object-cover"
            />
            {/* Subtle Gradient Overlay to ensure text readability */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/30 to-transparent" />
          </div>
        ))}

        {/* Content Layer */}
        <div className="relative z-10 h-full text-left text-white px-4 md:px-12 max-w-7xl w-full mx-auto pointer-events-none">
          {images.map((_, index) => {
            const slide = slides[index % slides.length];
            if (!slide) return null;
            return (
              <div
                key={index}
                className={`transition-all duration-1000 ease-out delay-100 absolute inset-0 flex flex-col justify-center px-12 md:px-24 max-w-7xl w-full mx-auto transform ${
                  index === current
                    ? "opacity-100 translate-x-0 blur-none"
                    : "opacity-0 translate-x-12 blur-sm"
                }`}
              >
                <div
                  className={
                    index === current
                      ? "pointer-events-auto"
                      : "pointer-events-none"
                  }
                >
                  <span className="inline-block px-4 py-1 border border-[#d4af37] text-[#d4af37] font-semibold tracking-widest text-xs uppercase mb-6 backdrop-blur-md bg-black/20 rounded-full">
                    {slide.subtitle}
                  </span>
                  <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-4 drop-shadow-xl max-w-2xl">
                    {slide.title}
                  </h1>
                  <p className="text-lg md:text-xl mb-10 max-w-xl text-gray-200 drop-shadow-md">
                    {slide.description}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Link
                      href={`/${lang}/${slide.link}`}
                      className="btn-primary w-full sm:w-auto text-center font-bold px-10 py-4 shadow-[0_0_20px_rgba(142,6,6,0.4)]"
                      title={slide.button}
                    >
                      {slide.button}
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Arrows */}
        <button
          onClick={prevSlide}
          className="absolute left-4 z-50 p-3 rounded-full bg-black/40 text-white backdrop-blur-md border border-white/20 transition-all duration-300 hover:bg-black/60 hover:scale-110"
          aria-label="Previous slide"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-6 h-6 pointer-events-none"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 19.5L8.25 12l7.5-7.5"
            />
          </svg>
        </button>

        <button
          onClick={nextSlide}
          className="absolute right-4 z-50 p-3 rounded-full bg-black/40 text-white backdrop-blur-md border border-white/20 transition-all duration-300 hover:bg-black/60 hover:scale-110"
          aria-label="Next slide"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-6 h-6 pointer-events-none"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.25 4.5l7.5 7.5-7.5 7.5"
            />
          </svg>
        </button>

        {/* Dots Indicator */}
        <div className="absolute bottom-6 left-0 right-0 z-50 flex justify-center gap-3">
          {images.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrent(index)}
              className={`transition-all duration-300 rounded-full ${
                index === current
                  ? "w-8 h-2 bg-[#d4af37]"
                  : "w-2 h-2 bg-white/50 hover:bg-white/80"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
