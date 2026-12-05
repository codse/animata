import GithubCardSkew from "@/animata/card/github-card-skew";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Github Card Skew",
  component: GithubCardSkew,
  argTypes: {},
} satisfies Meta<typeof GithubCardSkew>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {},
};
