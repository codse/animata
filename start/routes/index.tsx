import { createFileRoute, Link } from "@tanstack/react-router";

// Placeholder until the home page moves over.
export const Route = createFileRoute("/")({
  component: () => (
    <main className="p-8">
      <Link to="/components">Components</Link>
    </main>
  ),
});
