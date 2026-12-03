"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";

export type HomepageCategorySlide = {
  title: string;
  description: string;
  photo: string;
  href: string;
};

type HomepageCategoryCarouselProps = {
  categories: HomepageCategorySlide[];
};

export function HomepageCategoryCarousel({ categories }: HomepageCategoryCarouselProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setViewportWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const cardWidth = Math.min(292, Math.max(218, viewportWidth * 0.29));
  const cardGap = 18;
  const step = cardWidth + cardGap;
  const offset = Math.max(0, (viewportWidth - cardWidth) / 2) - activeIndex * step;
  const transition = reduceMotion ? { duration: 0 } : { type: "spring" as const, stiffness: 170, damping: 24 };

  if (!categories.length) return null;

  const moveTo = (index: number) => {
    setActiveIndex(Math.max(0, Math.min(categories.length - 1, index)));
  };

  return (
    <div className="se-tilted-carousel" dir="rtl">
      <div className="se-tilted-viewport" ref={viewportRef}>
        <motion.div
          className="se-tilted-track"
          animate={{ x: offset }}
          transition={transition}
          style={{ width: categories.length * step - cardGap }}
        >
          {categories.map((category, index) => {
            const distance = index - activeIndex;
            const isActive = index === activeIndex;
            return (
              <motion.div
                className="se-tilted-slide"
                key={category.title}
                animate={{
                  rotateY: reduceMotion ? 0 : distance * -19,
                  scale: isActive ? 1 : 0.88,
                  opacity: Math.abs(distance) > 2 ? 0.38 : isActive ? 1 : 0.72,
                  y: isActive ? 0 : 12,
                }}
                transition={transition}
                style={{ width: cardWidth, flexBasis: cardWidth }}
              >
                <Link
                  href={category.href}
                  className="se-tilted-category-card"
                  onFocus={() => moveTo(index)}
                  onMouseEnter={() => moveTo(index)}
                  onClick={() => moveTo(index)}
                  aria-current={isActive ? "true" : undefined}
                >
                  <div className="se-tilted-category-image" style={{ backgroundImage: `url("${category.photo}")` }}>
                    <span className="se-tilted-category-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="se-tilted-category-open" aria-hidden="true">↗</span>
                  </div>
                  <div className="se-tilted-category-copy">
                    <h3>{category.title}</h3>
                    <p>{category.description}</p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      <div className="se-tilted-controls" aria-label="التنقل بين تصنيفات الخدمات">
        <button type="button" onClick={() => moveTo(activeIndex - 1)} disabled={activeIndex === 0} aria-label="التصنيف السابق">
          <span aria-hidden="true">→</span>
        </button>
        <div className="se-tilted-dots" role="group" aria-label="اختر تصنيفاً">
          {categories.map((category, index) => (
            <button
              key={category.title}
              type="button"
              className={index === activeIndex ? "is-active" : ""}
              onClick={() => moveTo(index)}
              aria-label={`عرض تصنيف ${category.title}`}
              aria-pressed={index === activeIndex}
            />
          ))}
        </div>
        <button type="button" onClick={() => moveTo(activeIndex + 1)} disabled={activeIndex === categories.length - 1} aria-label="التصنيف التالي">
          <span aria-hidden="true">←</span>
        </button>
      </div>
    </div>
  );
}
