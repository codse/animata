import type { Meta, StoryObj } from "@storybook/react";
import ProductFeatures from "@/animata/features/product-features";

const meta = {
  title: "Features/Product Features",
  component: ProductFeatures,
  parameters: {
    layout: "centered",
  },
  tags: ["autodocs"],
  argTypes: {},
} satisfies Meta<typeof ProductFeatures>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
