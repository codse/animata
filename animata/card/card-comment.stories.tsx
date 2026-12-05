import { CardComment } from "@/animata/card/card-comment";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Card Comment",
  component: CardComment,
  argTypes: {},
} satisfies Meta<typeof CardComment>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    commenter: "Anna ",
    replier: "Sumana",
  },
};
