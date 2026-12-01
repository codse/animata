import type { Meta, StoryObj } from "@storybook/react";
import BoidsEcosystem from "@/animata/background/boids-ecosystem";

const meta = {
  title: "Background/Boids Ecosystem",
  component: BoidsEcosystem,
  parameters: { layout: "centered" },
  tags: ["autodocs"],
  argTypes: {
    count: { control: { type: "number", min: 20, max: 400, step: 10 } },
    cursorRadius: { control: { type: "number", min: 20, max: 260, step: 10 } },
    background: { control: { type: "color" } },
  },
} satisfies Meta<typeof BoidsEcosystem>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    count: 140,
    cursorRadius: 110,
    // Theme colors come from the wrapper's custom properties below.
    background: "var(--boids-bg)",
    palette: ["var(--boid-1)", "var(--boid-2)", "var(--boid-3)", "var(--boid-4)"],
  },
  render: (args) => (
    <div className="full-content h-96 w-full [--boid-1:#57534e] [--boid-2:#d97706] [--boid-3:#2563eb] [--boid-4:#e11d48] [--boids-bg:#f4f2ed] dark:[--boid-1:#f5f5f4] dark:[--boid-2:#fde68a] dark:[--boid-3:#93c5fd] dark:[--boid-4:#fca5a5] dark:[--boids-bg:#0b0b12]">
      <BoidsEcosystem {...args}>
        <h3 className="pointer-events-none text-center text-xl font-semibold tracking-tight text-zinc-800/90 dark:text-white/90">
          Move your cursor — watch the flock part.
        </h3>
      </BoidsEcosystem>
    </div>
  ),
};
