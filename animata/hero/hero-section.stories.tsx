import HeroSection from "@/animata/hero/hero-section";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Hero/Hero Section",
  component: HeroSection,
  argTypes: {},
} satisfies Meta<typeof HeroSection>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    className: "h-[800px]",
  },
};
