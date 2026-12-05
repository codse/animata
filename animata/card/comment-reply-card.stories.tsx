import CommentReplyCard from "@/animata/card/comment-reply-card";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Card/Comment Reply Card",
  component: CommentReplyCard,
  argTypes: {},
} satisfies Meta<typeof CommentReplyCard>;

export default meta;
type Story = StoryObj<typeof meta>;

const initialComments = [
  {
    id: 1,
    user: "Mike",
    text: ["Is it just me, or is the font size on this page designed for ants?"],
    time: "13 hours ago",
    avatarColor: "#e8824b",
  },
];

export const Primary: Story = {
  args: { initialComments },
};
