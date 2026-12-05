import ExpenseTracker, { spendingTrackerProps } from "@/animata/widget/expense-tracker";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Expense Tracker",
  component: ExpenseTracker,
  argTypes: {},
} satisfies Meta<typeof ExpenseTracker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: spendingTrackerProps,
};
