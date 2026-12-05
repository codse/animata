import ShimmerSweep from "@/animata/text/shimmer-sweep";
import { TEXT_ANIMATOR_PRESET_STORY_ARGS } from "@/animata/text/text-animator-preset.stories-shared";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Shimmer Sweep",
  component: ShimmerSweep,
} satisfies Meta<typeof ShimmerSweep>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: TEXT_ANIMATOR_PRESET_STORY_ARGS,
};
