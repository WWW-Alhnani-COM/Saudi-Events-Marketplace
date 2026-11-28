import type { ReactNode } from "react";

type SectionHeadingProps = {
  title: string;
  description?: string;
  children?: ReactNode;
  align?: "center" | "start";
};

export function SectionHeading({
  title,
  description,
  children,
  align = "center",
}: SectionHeadingProps) {
  return (
    <div className={`section-heading section-heading-${align}`}>
      <h2>{title}</h2>
      {description ? <p>{description}</p> : null}
      {children}
    </div>
  );
}
