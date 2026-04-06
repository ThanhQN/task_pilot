"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, padding: "2rem", background: "#f4efe6" }}>
        <Card style={{ margin: "10vh auto", maxWidth: 640 }}>
          <h1>Something went off course.</h1>
          <p>
            Task Pilot hit an unexpected issue. You can try again without losing your saved data.
          </p>
          <Button onClick={reset}>Reload this view</Button>
        </Card>
      </body>
    </html>
  );
}
