"use client";

import { useEffect } from "react";

export default function GoogleReturnForward() {
  useEffect(() => {
    window.location.replace("/login/" + window.location.search);
  }, []);

  return null;
}
