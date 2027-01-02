import Link from "next/link";
import { ChevronRight } from "lucide-react";

const budgets = [
  ["Dưới 300.000đ", "maxPrice=299999"],
  ["300.000đ đến 500.000đ", "minPrice=300000&maxPrice=500000"],
  ["Trên 500.000đ", "minPrice=500001"],
];

export function BudgetLinks() {
  return <nav aria-label="Mức giá mỗi hộp" className="budget-links">
    <h2>Chọn theo giá</h2>
    {budgets.map(([name, query]) => <Link key={query} href={"/products?" + query}>{name}<ChevronRight size={16}/></Link>)}
  </nav>;
}
