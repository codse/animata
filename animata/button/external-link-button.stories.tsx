import ExternalLinkButton from "@/animata/button/external-link-button";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Button/External link",
  component: ExternalLinkButton,
  argTypes: {},
} satisfies Meta<typeof ExternalLinkButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    text: "Open Link",
  },
};
