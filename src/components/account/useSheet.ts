"use client";

import { useEffect, type RefObject } from "react";
import { keyboardInset } from "@/lib/client/viewport";

const PHONE = "(max-width: 767px)";

export function useSheet(root: RefObject<HTMLElement | null>, open: boolean): void {
  useEffect(() => {
    const page = root.current?.closest<HTMLElement>(".cp");
    if (!open || !page) return;
    const phone = window.matchMedia(PHONE);
    const behind = [...page.querySelectorAll<HTMLElement>(":scope > .top, :scope > .page, :scope > .main-nav")];
    const view = window.visualViewport;
    const hold = () => {
      behind.forEach((node) => (node.inert = phone.matches));
      document.documentElement.style.overflow = phone.matches ? "hidden" : "";
    };
    const fit = () => {
      if (!view) return;
      const { top, bottom } = keyboardInset(window.innerHeight, view.height, view.offsetTop);
      page.style.setProperty("--kb-top", `${top}px`);
      page.style.setProperty("--kb", `${bottom}px`);
    };
    hold();
    fit();
    phone.addEventListener("change", hold);
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    return () => {
      phone.removeEventListener("change", hold);
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      behind.forEach((node) => (node.inert = false));
      document.documentElement.style.overflow = "";
      page.style.removeProperty("--kb-top");
      page.style.removeProperty("--kb");
    };
  }, [root, open]);
}
