import ShootingStars from "@/animata/background/shooting-stars";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Background/Shooting Stars",
  component: ShootingStars,
} satisfies Meta<typeof ShootingStars>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: (
      <div className="flex min-h-96 w-full flex-col items-center justify-center text-center text-zinc-900 dark:text-white">
        <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">Make a wish</h2>
        <p className="mt-3 text-sm text-zinc-600 dark:text-white/60">
          Watch the sky — they keep falling.
        </p>
      </div>
    ),
  },
};
