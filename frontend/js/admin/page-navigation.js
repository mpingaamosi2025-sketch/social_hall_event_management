const routes = {
  Dashboard: './dashboard.html',
  'Social Halls': './halls.html',
  Reservations: './reservations.html',
  'Events Management': './modules.html?module=events',
  Customers: './modules.html?module=customers',
  'Payments & Transactions': './modules.html?module=payments',
  'Reports & Analytics': './modules.html?module=reports',
  'Staff & Users': './modules.html?module=staff',
  Settings: './modules.html?module=settings'
};

export function pageRoute(page) {
  return routes[page] || null;
}

export function navigateToPage(page) {
  const route = pageRoute(page);
  if (!route) return false;
  window.location.href = route;
  return true;
}
