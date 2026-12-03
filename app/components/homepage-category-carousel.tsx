"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import styles from "./homepage-category-carousel.module.css";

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
  const pointerStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const draggedRef = useRef(false);
  const suppressClickRef = useRef(false);
  const lastWheelAtRef = useRef(0);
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

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    draggedRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStartRef.current;
    if (!start || start.pointerId !== event.pointerId) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (!draggedRef.current && Math.abs(deltaX) > 10 && Math.abs(deltaX) > Math.abs(deltaY)) {
      draggedRef.current = true;
    }
    if (draggedRef.current && Math.abs(deltaX) >= 58) {
      moveTo(activeIndex + (deltaX < 0 ? 1 : -1));
      pointerStartRef.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    }
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartRef.current?.pointerId !== event.pointerId) return;
    if (draggedRef.current) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 350);
    }
    pointerStartRef.current = null;
    draggedRef.current = false;
  };

  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.shiftKey
      ? (event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY) ? event.deltaY : event.deltaX)
      : 0;

    if (Math.abs(delta) < 12) return;
    event.preventDefault();

    const now = Date.now();
    if (now - lastWheelAtRef.current < 420) return;
    lastWheelAtRef.current = now;
    moveTo(activeIndex + (delta > 0 ? 1 : -1));
  };

  return (
    <div className={styles.carousel} dir="rtl">
      <div
        className={styles.viewport}
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onWheel={handleWheel}
        onClickCapture={(event) => {
          if (suppressClickRef.current) {
            event.preventDefault();
            event.stopPropagation();
            suppressClickRef.current = false;
          }
        }}
      >
        <motion.div
          className={styles.track}
          animate={{ x: offset }}
          transition={transition}
          style={{ width: categories.length * step - cardGap }}
        >
          {categories.map((category, index) => {
            const distance = index - activeIndex;
            const isActive = index === activeIndex;
            return (
              <motion.div
                className={styles.slide}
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
                  className={styles.card}
                  onFocus={() => moveTo(index)}
                  onClick={() => moveTo(index)}
                  aria-current={isActive ? "true" : undefined}
                  draggable={false}
                >
                  <div className={styles.image} style={{ backgroundImage: `url("${category.photo}")` }}>
                    <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
                    <span className={styles.open} aria-hidden="true">↗</span>
                  </div>
                  <div className={styles.copy}>
                    <h3>{category.title}</h3>
                    <p>{category.description}</p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      <div className={styles.controls} aria-label="التنقل بين تصنيفات الخدمات">
        <button type="button" onClick={() => moveTo(activeIndex - 1)} disabled={activeIndex === 0} aria-label="التصنيف السابق">
          <span aria-hidden="true">→</span>
        </button>
        <div className={styles.dots} role="group" aria-label="اختر تصنيفاً">
          {categories.map((category, index) => (
            <button
              key={category.title}
              type="button"
              className={index === activeIndex ? styles.active : ""}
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
