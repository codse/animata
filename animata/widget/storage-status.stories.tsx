import StorageStatus from "@/animata/widget/storage-status";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Storage Status",
  component: StorageStatus,
  argTypes: {},
} satisfies Meta<typeof StorageStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
