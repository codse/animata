import BlurOutUp from "@/animata/text/blur-out-up";
import { TEXT_ANIMATOR_PRESET_STORY_ARGS } from "@/animata/text/text-animator-preset.stories-shared";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Blur Out Up",
  component: BlurOutUp,
} satisfies Meta<typeof BlurOutUp>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: TEXT_ANIMATOR_PRESET_STORY_ARGS,
};
