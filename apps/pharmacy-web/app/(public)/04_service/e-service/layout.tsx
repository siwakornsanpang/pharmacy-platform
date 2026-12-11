import type { ReactNode } from "react";

export default function EServiceLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <link rel="stylesheet" href="/fonts/id-card/faces.css" precedence="default" />
      <span data-e-service-route="" hidden />
      {children}
    </>
  );
}
