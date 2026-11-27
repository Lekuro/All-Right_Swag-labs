export const ROUTES = {
  login: '/',
  inventory: '/inventory.html',
  product: '/inventory-item.html',
  cart: '/cart.html',
  checkoutInfo: '/checkout-step-one.html',
  checkoutOverview: '/checkout-step-two.html',
  checkoutComplete: '/checkout-complete.html',
} as const;

export const PAGE_TITLES = {
  inventory: 'Products',
} as const;

export const BUTTONS = {
  addToCart: 'Add to cart',
  remove: 'Remove',
} as const;

export const CHECKOUT_FIELDS = {
  firstName: 'First Name',
  lastName: 'Last Name',
  postalCode: 'Postal Code',
} as const;

export const MESSAGES = {
  lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
  usernameRequired: 'Epic sadface: Username is required',
  passwordRequired: 'Epic sadface: Password is required',
  invalidCredentials: 'Epic sadface: Username and password do not match any user in this service',
  loginRequired: (path: string) => `Epic sadface: You can only access '${path}' when you are logged in.`,
  fieldRequired: (field: string) => `Error: ${field} is required`,
  orderComplete: 'Thank you for your order!',
} as const;

export const SORT_OPTIONS = {
  nameAsc: { value: 'az', label: 'Name (A to Z)' },
  nameDesc: { value: 'za', label: 'Name (Z to A)' },
  priceAsc: { value: 'lohi', label: 'Price (low to high)' },
  priceDesc: { value: 'hilo', label: 'Price (high to low)' },
} as const;

export type SortOption = (typeof SORT_OPTIONS)[keyof typeof SORT_OPTIONS];

export const TAX_RATE = 0.08;

export const PRODUCTS = {
  backpack: { name: 'Sauce Labs Backpack', price: 29.99 },
  bikeLight: { name: 'Sauce Labs Bike Light', price: 9.99 },
  boltTShirt: { name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  fleeceJacket: { name: 'Sauce Labs Fleece Jacket', price: 49.99 },
  onesie: { name: 'Sauce Labs Onesie', price: 7.99 },
  redTShirt: { name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 },
} as const;

export type Product = (typeof PRODUCTS)[keyof typeof PRODUCTS];

export const CATALOG: readonly Product[] = Object.values(PRODUCTS);

export const CUSTOMER = { firstName: 'John', lastName: 'Doe', postalCode: '12345' };

export const BLANK_CUSTOMER = { firstName: '   ', lastName: '   ', postalCode: '   ' };

export const WRONG_PASSWORD = 'wrong_password';
