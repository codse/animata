import HeroSectionTextHover from "@/animata/hero/hero-section-text-hover";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Hero/Hero Section Text Hover",
  component: HeroSectionTextHover,
  argTypes: {},
} satisfies Meta<typeof HeroSectionTextHover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
