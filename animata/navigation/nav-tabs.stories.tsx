import NavTabs from "@/animata/navigation/nav-tabs";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Navigation/Nav Tabs",
  component: NavTabs,
  argTypes: {},
} satisfies Meta<typeof NavTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    tabs: ["Profile", "Search", "About Us", "Contact Us", "Settings"],
  },
};
