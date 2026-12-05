import StorageWidget from "@/animata/widget/storage-widget";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Storage Widget",
  component: StorageWidget,
  argTypes: {},
} satisfies Meta<typeof StorageWidget>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
