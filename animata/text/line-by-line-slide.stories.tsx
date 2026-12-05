import LineByLineSlide from "@/animata/text/line-by-line-slide";
import { TEXT_ANIMATOR_PRESET_STORY_ARGS } from "@/animata/text/text-animator-preset.stories-shared";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Text/Line-by-Line Slide",
  component: LineByLineSlide,
} satisfies Meta<typeof LineByLineSlide>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: TEXT_ANIMATOR_PRESET_STORY_ARGS,
};
