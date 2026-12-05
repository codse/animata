import { TEXT_ANIMATOR_PRESET_STORY_ARGS } from "@/animata/text/text-animator-preset.stories-shared";
import TopDownLetters from "@/animata/text/top-down-letters";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Top-Down Letters",
  component: TopDownLetters,
} satisfies Meta<typeof TopDownLetters>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: TEXT_ANIMATOR_PRESET_STORY_ARGS,
};
