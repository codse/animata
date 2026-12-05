import ProductFeatures from "@/animata/features/product-features";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Features/Product Features",
  component: ProductFeatures,
  argTypes: {},
} satisfies Meta<typeof ProductFeatures>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
