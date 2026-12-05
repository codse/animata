import AvatarList from "@/animata/list/avatar-list";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "List/Avatar List",
  component: AvatarList,
  argTypes: {
    size: {
      control: { type: "select" },
      options: ["sm", "md", "lg"],
    },
  },
} satisfies Meta<typeof AvatarList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    size: "md",
  },
};
