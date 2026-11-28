"use client";

import Link from "next/link";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "btn-primary",
  outline: "btn-outline",
  ghost: "btn-ghost",
};

const SIZES: Record<Size, string> = {
  sm: "min-h-11 px-4 text-[0.8125rem]",
  md: "min-h-11",
  lg: "min-h-12 px-7 text-base",
};

interface BaseProps {
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
}

type ButtonProps = BaseProps & ComponentPropsWithoutRef<"button"> & { href?: undefined };
type LinkProps = BaseProps & { href: string; onClick?: () => void; target?: string; rel?: string };

export function Button(props: ButtonProps | LinkProps) {
  const { variant = "primary", size = "md", className, children, ...rest } = props;
  const classes = cn(VARIANTS[variant], SIZES[size], className);

  if ("href" in props && props.href) {
    const { href, onClick, target, rel } = rest as LinkProps;
    return (
      <Link href={href} onClick={onClick} target={target} rel={rel} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button {...(rest as ButtonProps)} className={classes}>
      {children}
    </button>
  );
}
