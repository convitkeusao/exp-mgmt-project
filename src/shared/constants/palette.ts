import {
  Activity,
  Baby,
  Banknote,
  Beer,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Cake,
  Camera,
  Car,
  Cat,
  Clapperboard,
  Coffee,
  CreditCard,
  Dog,
  Droplet,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  Heart,
  HeartPulse,
  House,
  Landmark,
  Luggage,
  MapPin,
  Music,
  Paintbrush,
  Palette as PaletteIcon,
  Phone,
  Pill,
  PiggyBank,
  Plane,
  Receipt,
  Scissors,
  Shirt,
  ShieldAlert,
  ShieldCheck,
  Ship,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Star,
  Stethoscope,
  Store,
  Tag,
  Target,
  Ticket,
  TrainFront,
  TrendingUp,
  TriangleAlert,
  Trophy,
  Truck,
  Tv,
  Umbrella,
  User,
  Users,
  Utensils,
  UtensilsCrossed,
  Wallet,
  Wifi,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';

// Key = giá trị lưu trong cột `icon` của DB (accounts/categories). Value = component vẽ icon đó.
// lucide-react-native đổi tên 1 số icon giữa các version — 'home' map sang `House` (không phải
// `Home`, đã bị đổi tên), 'alert-triangle' map sang `TriangleAlert` (không phải `AlertTriangle`).
export const ICON_MAP: Record<string, LucideIcon> = {
  wallet: Wallet,
  banknote: Banknote,
  'credit-card': CreditCard,
  'piggy-bank': PiggyBank,
  landmark: Landmark,
  receipt: Receipt,
  target: Target,
  'trending-up': TrendingUp,
  'shield-check': ShieldCheck,
  'shield-alert': ShieldAlert,
  'alert-triangle': TriangleAlert,

  utensils: Utensils,
  'utensils-crossed': UtensilsCrossed,
  coffee: Coffee,
  cake: Cake,
  beer: Beer,

  home: House,
  droplet: Droplet,
  zap: Zap,
  wifi: Wifi,
  wrench: Wrench,
  hammer: Hammer,

  car: Car,
  bus: Bus,
  train: TrainFront,
  bike: Bike,
  fuel: Fuel,
  plane: Plane,
  ship: Ship,
  truck: Truck,

  'shopping-basket': ShoppingBasket,
  tag: Tag,
  gift: Gift,
  store: Store,
  shirt: Shirt,

  'heart-pulse': HeartPulse,
  stethoscope: Stethoscope,
  pill: Pill,
  activity: Activity,

  'graduation-cap': GraduationCap,
  'book-open': BookOpen,

  clapperboard: Clapperboard,
  music: Music,
  gamepad: Gamepad2,
  tv: Tv,
  headphones: Headphones,
  ticket: Ticket,
  camera: Camera,

  dumbbell: Dumbbell,
  trophy: Trophy,
  sparkles: Sparkles,
  scissors: Scissors,

  luggage: Luggage,
  'map-pin': MapPin,
  globe: Globe,

  users: Users,
  user: User,
  baby: Baby,
  dog: Dog,
  cat: Cat,
  heart: Heart,

  briefcase: Briefcase,
  building: Building2,

  phone: Phone,
  smartphone: Smartphone,
  star: Star,
  umbrella: Umbrella,
  palette: PaletteIcon,
  paintbrush: Paintbrush,
};

export const ICON_KEYS = Object.keys(ICON_MAP);

export const DEFAULT_ICON = 'wallet';

// Tài khoản/ví chỉ nên chọn trong nhóm icon liên quan tới tiền/ngân hàng — không cho chọn
// hết 69 icon dùng chung cho nhãn chi tiêu (ăn uống, giải trí,...), tránh lạc chủ đề.
export const ACCOUNT_ICON_KEYS = [
  'wallet',
  'banknote',
  'credit-card',
  'piggy-bank',
  'landmark',
  'building',
  'smartphone',
];

export const COLOR_OPTIONS = [
  '#EF4444', // red
  '#F97316', // orange
  '#F59E0B', // amber
  '#EAB308', // yellow
  '#84CC16', // lime
  '#22C55E', // green
  '#10B981', // emerald
  '#14B8A6', // teal
  '#06B6D4', // cyan
  '#0EA5E9', // sky
  '#3B82F6', // blue
  '#6366F1', // indigo
  '#8B5CF6', // violet
  '#A855F7', // purple
  '#D946EF', // fuchsia
  '#EC4899', // pink
  '#F43F5E', // rose
  '#6B7280', // gray
  '#64748B', // slate
  '#78716C', // stone
];

export const DEFAULT_COLOR = COLOR_OPTIONS[10]; // blue

// Bảng màu riêng cho tài khoản/ví — thu gọn còn 1 hàng, ưu tiên màu chủ đạo (teal) làm mặc
// định, tránh xổ ra 20 màu như nhãn chi tiêu gây rối mắt.
export const ACCOUNT_COLOR_OPTIONS = [
  '#0D9488', // teal (màu chủ đạo)
  '#2563EB', // blue
  '#16A34A', // green
  '#D97706', // amber
  '#7C3AED', // violet
  '#DB2777', // pink
  '#4B5563', // gray
];

export const DEFAULT_ACCOUNT_COLOR = ACCOUNT_COLOR_OPTIONS[0]; // teal
