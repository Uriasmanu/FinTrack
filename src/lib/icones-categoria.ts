const ICONES: Record<string, string> = {
  AlertCircle: "alert-circle-outline",
  ArrowLeftRight: "swap-horizontal-outline",
  Banknote: "cash-outline",
  Beef: "fast-food-outline",
  Car: "car-outline",
  Circle: "ellipse-outline",
  Cookie: "cafe-outline",
  Fuel: "speedometer-outline",
  Gamepad2: "game-controller-outline",
  GraduationCap: "school-outline",
  Heart: "heart-outline",
  Home: "home-outline",
  MoreHorizontal: "ellipsis-horizontal-circle-outline",
  PiggyBank: "wallet-outline",
  ShoppingCart: "cart-outline",
  Sparkles: "sparkles-outline",
  Ticket: "ticket-outline",
  TrendingUp: "trending-up-outline",
  Utensils: "restaurant-outline",
  UtensilsCrossed: "restaurant-outline",
};

const ICONE_PADRAO = "pricetag-outline";

/** Traduz o nome do ícone salvo na categoria (vindo do web) para um glifo do Ionicons. */
export function iconeCategoria(nome: string | undefined): string {
  return (nome && ICONES[nome]) || ICONE_PADRAO;
}
