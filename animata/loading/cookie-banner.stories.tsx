import CookieBanner from "@/animata/loading/cookie-banner";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Loading/Cookie Banner",
  component: CookieBanner,
  argTypes: {},
} satisfies Meta<typeof CookieBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
