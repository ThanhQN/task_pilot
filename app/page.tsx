import { AppShell } from "@/components/layout/AppShell";
import { AppStateProvider } from "@/state/app-state";

export default function HomePage() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}
