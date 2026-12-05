import ShoppingList from "@/animata/widget/shopping-list";
import type { Meta, StoryObj } from "@/types/demo";

const meta = {
  title: "Widget/Shopping List",
  component: ShoppingList,
} satisfies Meta<typeof ShoppingList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const GroceryRun: Story = {
  name: "Grocery run",
  args: {
    title: "Shopping list",
  },
};

export const Primary = GroceryRun;
