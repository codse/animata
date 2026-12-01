import type { Meta, StoryObj } from "@storybook/react";
import CaseStudyCard from "@/animata/card/case-study-card";

const meta = {
  title: "Card/Case Study Card",
  component: CaseStudyCard,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {
    type: {
      control: { type: "select" },
      options: ["content", "simple-image"],
    },
  },
} satisfies Meta<typeof CaseStudyCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    title: "How a small studio doubled its bookings with one weekly report",
    category: "Case study",
    link: "https://github.com/codse/animata",
    type: "content",
    image:
      "https://images.unsplash.com/photo-1675285410608-ddd6bb430b19?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
  },
};

export const Secondary: Story = {
  args: {
    image:
      "https://images.unsplash.com/photo-1675285410608-ddd6bb430b19?q=80&w=800&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    link: "https://github.com/codse/animata",
    type: "simple-image",
  },
};
